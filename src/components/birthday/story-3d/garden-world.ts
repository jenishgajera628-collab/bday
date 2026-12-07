import * as THREE from "three";

import {
  createBarkTexture,
  createGrassTexture,
  createParticleGlowTexture,
  createPathTexture,
} from "./textures";

// Pre-allocated scratch helpers for zero-GC animation updates
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _prevHeroPos = new THREE.Vector3();

// Smooth curving pathway centerline X -> Z and rolling hill terrain height
export function pathCenterZ(x: number): number {
  return Math.sin(x * 0.19) * 1.45 + Math.cos(x * 0.08) * 0.45;
}

export function groundHeightAt(x: number, z: number): number {
  const distFromPath = Math.abs(z - pathCenterZ(x));
  const roadFlatten = THREE.MathUtils.smoothstep(distFromPath, 1.35, 5.2);
  const societyFade = 1 - THREE.MathUtils.smoothstep(x, 46.5, 54.5);
  const rollingHills =
    (Math.sin(x * 0.14) * Math.cos(z * 0.16) * 1.15 +
      Math.sin((x + z) * 0.09) * 0.65 +
      Math.max(0, Math.abs(z) - 9) * 0.12) *
    roadFlatten *
    societyFade;
  return rollingHills;
}

export const MEETING_CLEARING_X = 36.2;

export interface GardenWorldHandle {
  group: THREE.Group;
  heroButterflyPos: THREE.Vector3;
  setGoldenHour: (amount: number) => void;
  update: (
    elapsed: number,
    delta: number,
    options?: {
      butterflyFocus?: THREE.Vector3;
      heroButterflyTarget?: THREE.Vector3;
      focusX?: number;
    },
  ) => void;
  dispose: () => void;
}

type ButterflyAgent = {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  center: THREE.Vector3;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  flapSpeed: number;
};

type TreeSwing = {
  canopy: THREE.Group;
  phase: number;
  amp: number;
};

type PetalAgent = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
};

export function createGardenWorld(maxAnisotropy: number, isMobile: boolean): GardenWorldHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Fresh Warm Morning -> Golden Hour Garden Sky Dome
  const morningZenith = new THREE.Color("#295182");
  const morningMid = new THREE.Color("#e89ab2");
  const morningHorizon = new THREE.Color("#ffdca3");
  const goldenZenith = new THREE.Color("#3b3773");
  const goldenMid = new THREE.Color("#f08d9e");
  const goldenHorizon = new THREE.Color("#ffc37b");
  const morningCloudEmissive = new THREE.Color(0xf7b9b0);
  const goldenCloudEmissive = new THREE.Color(0xff9e74);
  const morningSunbeamColor = new THREE.Color(0xffe2a8);
  const goldenSunbeamColor = new THREE.Color(0xffca7a);

  const skyGeo = track(new THREE.SphereGeometry(125, 36, 24));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uZenith: { value: morningZenith.clone() },
        uMid: { value: morningMid.clone() },
        uHorizon: { value: morningHorizon.clone() },
        uSunDir: { value: new THREE.Vector3(0.46, 0.24, -0.84).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          float horizonBand = smoothstep(0.42, 0.65, h);
          float zenithBand = smoothstep(0.58, 0.94, h);
          vec3 sky = mix(uHorizon, uMid, horizonBand);
          sky = mix(sky, uZenith, zenithBand);
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float sunCore = smoothstep(0.996, 0.9996, sunDot);
          float sunHalo = pow(sunDot, 12.0) * 0.56 + pow(sunDot, 4.0) * 0.24;
          sky += vec3(1.0, 0.88, 0.68) * sunHalo;
          sky += vec3(1.0, 0.98, 0.92) * sunCore * 1.15;
          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.x = 14;
  group.add(skyDome);

  // Soft 3D Warm Morning & Golden-Hour Sunlight Shafts
  const sunbeamGeo = track(new THREE.ConeGeometry(8.2, 38, 20, 1, true));
  const sunbeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffe2a8,
      transparent: true,
      opacity: 0.065,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const sunbeams: Array<{ mesh: THREE.Mesh; baseOffsetX: number; index: number }> = [];
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(sunbeamGeo, sunbeamMat);
    const offsetX = -10 + i * 7.2;
    beam.position.set(offsetX, 9.2, -10 - (i % 3) * 2.2);
    beam.rotation.set(0.32, 0, -0.32 + i * 0.06);
    group.add(beam);
    sunbeams.push({ mesh: beam, baseOffsetX: offsetX, index: i });
  }

  // 2. Soft Moving Morning & Golden-Hour Clouds
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3eb,
      emissive: 0xf7b9b0,
      emissiveIntensity: 0.22,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const cloudSphereGeo = track(new THREE.IcosahedronGeometry(1, 2));
  const clouds: Array<{ node: THREE.Group; baseX: number; speed: number }> = [];
  const cloudConfigs = [
    { x: -18, y: 12.5, z: -28, s: 1.5, speed: 0.28 },
    { x: 4, y: 14.2, z: -34, s: 1.85, speed: 0.21 },
    { x: 24, y: 11.8, z: -26, s: 1.45, speed: 0.26 },
    { x: 42, y: 13.8, z: -32, s: 1.9, speed: 0.22 },
    { x: -6, y: 13.5, z: -42, s: 2.1, speed: 0.16 },
    { x: 16, y: 15.0, z: -38, s: 1.7, speed: 0.19 },
    { x: 54, y: 12.4, z: -30, s: 1.65, speed: 0.24 },
  ];
  const cloudPuffs: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.55],
    [-1.4, -0.25, 0.2, 1.15],
    [1.45, -0.2, -0.1, 1.2],
    [0.55, 0.55, 0.15, 1.0],
    [-0.65, 0.42, -0.15, 0.95],
  ];
  for (const cfg of cloudConfigs) {
    const cGroup = new THREE.Group();
    for (const [px, py, pz, pr] of cloudPuffs) {
      const puff = new THREE.Mesh(cloudSphereGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(pr * 1.25, pr * 0.78, pr * 0.92);
      cGroup.add(puff);
    }
    cGroup.position.set(cfg.x, cfg.y, cfg.z);
    cGroup.scale.setScalar(cfg.s);
    group.add(cGroup);
    clouds.push({ node: cGroup, baseX: cfg.x, speed: cfg.speed });
  }

  // 3. Extended Fresh Green Meadow Terrain (covering x = -56 .. +84)
  const grassTex = track(createGrassTexture(maxAnisotropy));
  const terrainShiftX = 14;
  const terrainGeo = track(new THREE.PlaneGeometry(142, 110, 120, 96));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i) + terrainShiftX;
    const vz = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(vx, vz));
  }
  terrainGeo.computeVertexNormals();
  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.86,
      metalness: 0.02,
      color: 0xe6f8d5,
    }),
  );
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.position.x = terrainShiftX;
  terrain.receiveShadow = true;
  group.add(terrain);

  // 4. Extended Winding Garden Pathway Ribbon (x = -30 .. +58)
  const pathTex = track(createPathTexture(maxAnisotropy));
  const pathSegments = 180;
  const pathWidth = 2.48;
  const pathPositions: number[] = [];
  const pathUvs: number[] = [];
  const pathIndices: number[] = [];

  for (let i = 0; i <= pathSegments; i++) {
    const t = i / pathSegments;
    const x = THREE.MathUtils.lerp(-30, 52.2, t);
    const cz = pathCenterZ(x);
    const dx = 0.1;
    const dz = pathCenterZ(x + dx) - cz;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;

    const lx = x + nx * (pathWidth * 0.5);
    const lz = cz + nz * (pathWidth * 0.5);
    const rx = x - nx * (pathWidth * 0.5);
    const rz = cz - nz * (pathWidth * 0.5);

    pathPositions.push(lx, groundHeightAt(lx, lz) + 0.035, lz);
    pathPositions.push(rx, groundHeightAt(rx, rz) + 0.035, rz);
    pathUvs.push(0, t * 22, 1, t * 22);

    if (i < pathSegments) {
      const base = i * 2;
      pathIndices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }
  const pathGeo = track(new THREE.BufferGeometry());
  pathGeo.setAttribute("position", new THREE.Float32BufferAttribute(pathPositions, 3));
  pathGeo.setAttribute("uv", new THREE.Float32BufferAttribute(pathUvs, 2));
  pathGeo.setIndex(pathIndices);
  pathGeo.computeVertexNormals();

  const pathMat = track(
    new THREE.MeshStandardMaterial({
      map: pathTex,
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const pathMesh = new THREE.Mesh(pathGeo, pathMat);
  pathMesh.receiveShadow = true;
  group.add(pathMesh);

  // Charming Stepping Stones bordering pathway
  const stoneGeo = track(new THREE.DodecahedronGeometry(0.18, 1));
  const stoneMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc5b2a8, roughness: 0.82, metalness: 0.05 }),
  );
  const stoneCount = 76;
  const stoneInst = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCount);
  stoneInst.receiveShadow = true;
  for (let i = 0; i < stoneCount; i++) {
    const t = i / (stoneCount - 1);
    const x = THREE.MathUtils.lerp(-22, 50.8, t);
    const side = i % 2 === 0 ? 1 : -1;
    const z = pathCenterZ(x) + side * (1.3 + (i % 3) * 0.09);
    const y = groundHeightAt(x, z) + 0.03;
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, i * 1.1, 0);
    _dummy.scale.set(1.15, 0.42, 0.9);
    _dummy.updateMatrix();
    stoneInst.setMatrixAt(i, _dummy.matrix);
  }
  stoneInst.computeBoundingSphere();
  group.add(stoneInst);

  // Romantic Meeting Clearing Plaza & Floral Archway around x = 36.2 (where Yuku waits!)
  const clearingZ = pathCenterZ(MEETING_CLEARING_X);
  const clearingY = groundHeightAt(MEETING_CLEARING_X, clearingZ);
  const clearingPadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdcbca8,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const clearingPad = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.2, 3.45, 0.06, 32)),
    clearingPadMat,
  );
  clearingPad.position.set(MEETING_CLEARING_X + 0.15, clearingY + 0.018, clearingZ + 0.25);
  clearingPad.receiveShadow = true;
  group.add(clearingPad);

  // Floral Rose Gazebo Arch beside the clearing (frames the two-shot romantically)
  const archGroup = new THREE.Group();
  archGroup.position.set(MEETING_CLEARING_X + 0.45, clearingY, clearingZ - 2.35);
  archGroup.rotation.y = -0.18;
  const archGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xebd19c,
      metalness: 0.65,
      roughness: 0.28,
      clearcoat: 0.4,
    }),
  );
  const archPillarGeo = track(new THREE.CylinderGeometry(0.055, 0.068, 2.35, 12));
  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(archPillarGeo, archGoldMat);
    pillar.position.set(s * 1.32, 1.17, 0);
    pillar.castShadow = true;
    archGroup.add(pillar);
  }
  const archCurve = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.32, 0.055, 10, 28, Math.PI)),
    archGoldMat,
  );
  archCurve.position.set(0, 2.34, 0);
  archCurve.castShadow = true;
  archGroup.add(archCurve);

  // Lush Rose Clusters & Warm Fairy Glow Bulbs draped along the Archway
  const archLeafMat = track(new THREE.MeshStandardMaterial({ color: 0x3b7647, roughness: 0.78 }));
  const archRoseColors = [0xff85a8, 0xffbfd3, 0xff6b94, 0xffe4ec];
  const archRoseMats = archRoseColors.map((hex) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: 0x4b1025,
        emissiveIntensity: 0.2,
        roughness: 0.4,
      }),
    ),
  );
  const archBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff2cf,
      emissive: 0xffc978,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    }),
  );
  const archLeafGeo = track(new THREE.IcosahedronGeometry(0.18, 1));
  const archRoseGeo = track(new THREE.DodecahedronGeometry(0.11, 1));
  const archBulbGeo = track(new THREE.SphereGeometry(0.045, 8, 8));

  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const ax = Math.cos(a) * 1.32;
    const ay = 2.34 + Math.sin(a) * 1.32;

    const leafPuff = new THREE.Mesh(archLeafGeo, archLeafMat);
    leafPuff.position.set(ax, ay, (i % 2 === 0 ? 1 : -1) * 0.06);
    leafPuff.scale.set(1.1, 0.85, 0.9);
    archGroup.add(leafPuff);

    const roseMesh = new THREE.Mesh(archRoseGeo, archRoseMats[i % archRoseMats.length]!);
    roseMesh.position.set(ax * 0.97, ay + 0.05, 0.11);
    archGroup.add(roseMesh);

    if (i % 2 === 1) {
      const bulb = new THREE.Mesh(archBulbGeo, archBulbMat);
      bulb.position.set(ax * 0.95, ay - 0.11, 0.05);
      archGroup.add(bulb);
    }
  }
  const archWarmLight = new THREE.PointLight(0xffcb8c, 1.35, 9.5, 2);
  archWarmLight.position.set(0, 2.85, 0.7);
  archGroup.add(archWarmLight);
  group.add(archGroup);

  // Distant Misty Hillside Ridge for Atmospheric Depth across the entire horizon
  const ridgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b5848,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const ridgeSpecs: Array<[number, number, number, number, number]> = [
    [-24, -36, 16, 6.2, 10],
    [2, -40, 22, 7.6, 12],
    [28, -35, 18, 5.8, 10],
    [52, -38, 22, 7.0, 12],
  ];
  for (const [rx, rz, rw, rh, rd] of ridgeSpecs) {
    const ridgeGeo = track(new THREE.SphereGeometry(1, 20, 12));
    ridgeGeo.scale(rw, rh, rd);
    const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridge.position.set(rx, -0.6, rz);
    group.add(ridge);
  }

  // Lush Flowering Bushes bordering garden clearings
  const bushGeo = track(new THREE.IcosahedronGeometry(0.65, 2));
  const bushMat = track(new THREE.MeshStandardMaterial({ color: 0x33693f, roughness: 0.82 }));
  const bushCoords: Array<[number, number, number]> = [
    [-11.8, 2.8, 1.05],
    [-9.2, -3.1, 0.95],
    [-4.5, 3.2, 1.1],
    [1.8, -3.4, 1.0],
    [6.5, 3.3, 1.15],
    [12.2, -3.2, 1.05],
    [19.5, 3.4, 1.1],
    [26.2, -3.5, 1.05],
    [32.5, 3.6, 1.12],
    [40.4, -3.5, 1.08],
    [47.2, 3.3, 1.12],
    [49.8, -3.4, 1.06],
  ];
  for (const [bx, bz, bs] of bushCoords) {
    const zWorld = pathCenterZ(bx) + bz;
    const bMesh = new THREE.Mesh(bushGeo, bushMat);
    bMesh.position.set(bx, groundHeightAt(bx, zWorld) + 0.25 * bs, zWorld);
    bMesh.scale.set(1.25 * bs, 0.85 * bs, 1.05 * bs);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);
  }

  // 5. Trees with Gently Swaying Branches & Blossom Canopies
  const barkTex = track(createBarkTexture(maxAnisotropy));
  const trunkMat = track(
    new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9, metalness: 0.02 }),
  );
  const leafPalette = [0x3d7a4a, 0x4e8e56, 0x64a362, 0xf2a5bc];
  const leafMats = leafPalette.map((hex) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.76,
        metalness: 0.02,
      }),
    ),
  );
  const trunkGeo = track(new THREE.CylinderGeometry(0.16, 0.28, 2.8, 10));
  trunkGeo.translate(0, 1.4, 0);
  const branchGeo = track(new THREE.CylinderGeometry(0.06, 0.11, 1.35, 8));
  branchGeo.translate(0, 0.67, 0);
  const foliageGeo = track(new THREE.IcosahedronGeometry(1.0, 2));

  const treeCoords: Array<[number, number, number, boolean]> = [
    [-13.5, -5.6, 1.12, true],
    [-8.4, 5.2, 1.05, true],
    [-3.1, -3.55, 1.24, true], // Shade tree beside parked bicycle
    [2.4, -6.1, 1.18, false],
    [7.8, 5.8, 1.15, true],
    [13.4, -5.8, 1.22, true],
    [17.8, 5.4, 1.14, false],
    [23.2, -5.8, 1.2, true],
    [28.6, 5.6, 1.16, true],
    [33.8, -6.4, 1.24, true],
    [39.8, 5.8, 1.18, true], // Blossom tree framing Yuku's meeting clearing
    [45.6, -5.6, 1.22, false],
    [49.8, 5.6, 1.18, true],
    [50.4, -5.8, 1.16, true],
    [-15.8, 5.5, 1.1, false],
    [-2.8, -11.5, 1.35, false],
    [5.8, -12.8, 1.38, true],
    [18.5, -10.5, 1.28, false],
    [31.5, -11.8, 1.34, true],
    [44.2, -12.0, 1.32, true],
    [-17.8, -10.2, 1.32, true],
  ];

  const treeSwings: TreeSwing[] = [];
  treeCoords.forEach(([tx, tz, scale, hasBlossom], idx) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const canopy = new THREE.Group();
    canopy.position.set(0, 2.45, 0);

    for (let b = 0; b < 3; b++) {
      const branch = new THREE.Mesh(branchGeo, trunkMat);
      const angle = (b * Math.PI * 2) / 3 + idx * 0.4;
      branch.rotation.set(Math.cos(angle) * 0.55, angle, Math.sin(angle) * 0.55);
      branch.castShadow = true;
      canopy.add(branch);
    }

    const puffs: Array<[number, number, number, number, number]> = [
      [0, 1.25, 0, 1.35, 0],
      [-0.85, 0.8, 0.55, 1.0, 1],
      [0.88, 0.9, -0.45, 1.05, 2],
      [0.15, 0.72, 0.92, 0.92, hasBlossom ? 3 : 1],
      [-0.3, 1.65, -0.35, 0.88, hasBlossom ? 3 : 2],
    ];
    for (const [px, py, pz, pr, matIdx] of puffs) {
      const puff = new THREE.Mesh(foliageGeo, leafMats[matIdx]!);
      puff.position.set(px, py, pz);
      puff.scale.set(pr * 1.08, pr * 0.9, pr);
      puff.castShadow = true;
      puff.receiveShadow = true;
      canopy.add(puff);
    }

    tree.add(canopy);
    tree.position.set(tx, groundHeightAt(tx, tz) - 0.08, tz);
    tree.scale.setScalar(scale);
    tree.rotation.y = idx * 0.95;
    group.add(tree);

    treeSwings.push({ canopy, phase: idx * 0.85, amp: 0.032 + (idx % 3) * 0.008 });
  });

  // 6. Instanced 3D Swaying Grass Blades + Multi-color Wildflowers (extending to x = 56)
  const grassBladeCount = isMobile ? 760 : 1380;
  const bladeGeo = track(new THREE.ConeGeometry(0.045, 0.34, 4));
  bladeGeo.translate(0, 0.17, 0);
  const bladeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.02 }),
  );
  const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, grassBladeCount);
  const grassBases: Array<{ x: number; y: number; z: number; s: number; rot: number }> = [];

  for (let i = 0; i < grassBladeCount; i++) {
    const x = THREE.MathUtils.lerp(-20, 50.5, Math.random());
    const side = i % 2 === 0 ? 1 : -1;
    const offset = 1.48 + Math.pow(Math.random(), 0.75) * 9.5;
    const z = pathCenterZ(x) + side * offset;
    const y = groundHeightAt(x, z);
    const s = 0.75 + Math.random() * 0.75;
    const rot = Math.random() * Math.PI * 2;
    grassBases.push({ x, y, z, s, rot });

    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, rot, 0);
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    grassInst.setMatrixAt(i, _dummy.matrix);

    _color.setHSL(
      0.28 + Math.random() * 0.05,
      0.48 + Math.random() * 0.14,
      0.36 + Math.random() * 0.14,
    );
    grassInst.setColorAt(i, _color);
  }
  grassInst.frustumCulled = false;
  group.add(grassInst);

  // Multi-part Instanced 3D Wildflowers along the entire winding path + dense floral clearing around Yuku
  const flowerCount = isMobile ? 190 : 340;
  const stemGeo = track(new THREE.CylinderGeometry(0.015, 0.022, 0.32, 5));
  stemGeo.translate(0, 0.16, 0);
  const stemMat = track(new THREE.MeshStandardMaterial({ color: 0x3b7a44, roughness: 0.75 }));
  const bloomGeo = track(new THREE.DodecahedronGeometry(0.115, 0));
  bloomGeo.scale(1.15, 0.55, 1.15);
  const bloomMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      emissive: 0x451226,
      emissiveIntensity: 0.16,
    }),
  );
  const centerGeo = track(new THREE.SphereGeometry(0.042, 8, 8));
  const centerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    }),
  );

  const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);
  const bloomInst = new THREE.InstancedMesh(bloomGeo, bloomMat, flowerCount);
  const centerInst = new THREE.InstancedMesh(centerGeo, centerMat, flowerCount);
  const flowerColors = [0xff8fab, 0xffb3c6, 0xffd6e0, 0xfde28a, 0xd8b4f8, 0xff758f];
  const flowerBases: Array<{ x: number; y: number; z: number; s: number; phase: number }> = [];

  for (let i = 0; i < flowerCount; i++) {
    let x = 0;
    let side = 1;
    let dist = 2.0;
    let s = 1.0;

    if (i < 22) {
      // Scene 1 flower spot
      x = -9.8 + (Math.random() - 0.5) * 2.1;
      side = 1;
      dist = 1.45 + Math.random() * 1.4;
      s = 1.05 + Math.random() * 0.35;
    } else if (i < 60) {
      // Extra lush floral ring framing Yuku's golden-hour meeting clearing
      const angle = ((i - 22) / 38) * Math.PI * 2;
      const rad = 2.95 + Math.random() * 1.45;
      x = MEETING_CLEARING_X + Math.cos(angle) * rad;
      const zRing = clearingZ + Math.sin(angle) * rad;
      const yRing = groundHeightAt(x, zRing);
      s = 1.02 + Math.random() * 0.38;
      flowerBases.push({ x, y: yRing, z: zRing, s, phase: i * 0.41 });
      _color.setHex(flowerColors[i % flowerColors.length]!);
      bloomInst.setColorAt(i, _color);
      continue;
    } else {
      x =
        THREE.MathUtils.lerp(-20, 50.5, (i - 60) / (flowerCount - 60)) +
        (Math.random() - 0.5) * 1.1;
      side = i % 2 === 0 ? 1 : -1;
      dist = 1.5 + Math.random() * 4.8;
      s = 0.78 + Math.random() * 0.52;
    }

    const z = pathCenterZ(x) + side * dist;
    const y = groundHeightAt(x, z);
    flowerBases.push({ x, y, z, s, phase: i * 0.41 });

    _color.setHex(flowerColors[i % flowerColors.length]!);
    bloomInst.setColorAt(i, _color);
  }
  stemInst.frustumCulled = false;
  bloomInst.frustumCulled = false;
  centerInst.frustumCulled = false;
  group.add(stemInst, bloomInst, centerInst);

  // 7. Ambient Butterflies + Glowing Hero Magical Butterfly
  const bodyGeo = track(new THREE.CapsuleGeometry(0.018, 0.09, 4, 6));
  bodyGeo.rotateX(Math.PI / 2);
  const bodyMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2232, roughness: 0.6 }));

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.09, 0.11, 0.2, 0.08, 0.16, -0.02);
  wingShape.bezierCurveTo(0.18, -0.1, 0.07, -0.14, 0, -0.04);
  wingShape.closePath();
  const wingGeo = track(new THREE.ShapeGeometry(wingShape, 8));
  wingGeo.rotateX(-Math.PI / 2);

  const butterflyColors = [0xff8fab, 0xffd166, 0xf7b2d9, 0xffa69e, 0xe0aaff];
  const butterflies: ButterflyAgent[] = [];
  const butterflyCount = isMobile ? 9 : 15;

  for (let i = 0; i < butterflyCount; i++) {
    const bRoot = new THREE.Group();
    const thorax = new THREE.Mesh(bodyGeo, bodyMat);
    bRoot.add(thorax);

    const wMat = track(
      new THREE.MeshStandardMaterial({
        color: butterflyColors[i % butterflyColors.length]!,
        emissive: butterflyColors[i % butterflyColors.length]!,
        emissiveIntensity: 0.24,
        roughness: 0.35,
        side: THREE.DoubleSide,
      }),
    );

    const rightWing = new THREE.Mesh(wingGeo, wMat);
    const leftWing = new THREE.Mesh(wingGeo, wMat);
    leftWing.scale.x = -1;
    bRoot.add(rightWing, leftWing);

    const bx = THREE.MathUtils.lerp(-13, 52, i / Math.max(1, butterflyCount - 1));
    const bz = pathCenterZ(bx) + (i % 2 === 0 ? -1.8 : 2.1) + (Math.random() - 0.5) * 1.4;
    const by = groundHeightAt(bx, bz) + 0.9 + (i % 3) * 0.42;

    group.add(bRoot);
    butterflies.push({
      root: bRoot,
      leftWing,
      rightWing,
      center: new THREE.Vector3(bx, by, bz),
      radiusX: 0.8 + (i % 3) * 0.45,
      radiusZ: 0.65 + (i % 2) * 0.55,
      speed: 0.85 + (i % 4) * 0.22,
      phase: i * 1.17,
      flapSpeed: 10.5 + (i % 3) * 2.2,
    });
  }

  // Dedicated Luminous Hero Magical Butterfly (orbits boy's face/shoulder/head in Scene 2!)
  const glowTex = track(createParticleGlowTexture());
  const heroButterflyRoot = new THREE.Group();
  heroButterflyRoot.scale.setScalar(1.38);
  const heroWingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xff8fbd,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      side: THREE.DoubleSide,
    }),
  );
  const heroBody = new THREE.Mesh(bodyGeo, bodyMat);
  const heroRightWing = new THREE.Mesh(wingGeo, heroWingMat);
  const heroLeftWing = new THREE.Mesh(wingGeo, heroWingMat);
  heroLeftWing.scale.x = -1;
  const heroHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffd2a8,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  heroHalo.scale.set(0.65, 0.65, 1);
  heroButterflyRoot.add(heroBody, heroRightWing, heroLeftWing, heroHalo);
  heroButterflyRoot.position.set(-10.5, 1.5, pathCenterZ(-10.5) + 1.2);
  group.add(heroButterflyRoot);

  const heroButterflyPos = new THREE.Vector3(-10.5, 1.5, pathCenterZ(-10.5) + 1.2);

  // 8. Falling Rose/Sakura Petals
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, -0.05);
  petalShape.bezierCurveTo(0.05, -0.02, 0.06, 0.05, 0, 0.07);
  petalShape.bezierCurveTo(-0.06, 0.05, -0.05, -0.02, 0, -0.05);
  const petalGeo = track(new THREE.ShapeGeometry(petalShape, 6));
  const petalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffb3c6,
      emissive: 0xff758f,
      emissiveIntensity: 0.16,
      roughness: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  const petalCount = isMobile ? 75 : 130;
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petals: PetalAgent[] = [];
  for (let i = 0; i < petalCount; i++) {
    petals.push({
      x: (Math.random() - 0.5) * 32,
      y: 0.5 + Math.random() * 8.5,
      z: (Math.random() - 0.5) * 18,
      vx: 0.18 + Math.random() * 0.25,
      vy: -(0.32 + Math.random() * 0.28),
      vz: (Math.random() - 0.5) * 0.24,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      scale: 0.75 + Math.random() * 0.7,
    });
  }
  petalInst.frustumCulled = false;
  group.add(petalInst);

  // 9. Glowing Morning Dust & Sparkle Particles
  const sparkCount = isMobile ? 110 : 210;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkColors = new Float32Array(sparkCount * 3);
  const sparkPhases = new Float32Array(sparkCount);

  for (let i = 0; i < sparkCount; i++) {
    sparkPositions[i * 3] = (Math.random() - 0.5) * 34;
    sparkPositions[i * 3 + 1] = 0.4 + Math.random() * 6.5;
    sparkPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    sparkPhases[i] = Math.random() * Math.PI * 2;

    const c = i % 2 === 0 ? _color.setHex(0xffe5a8) : _color.setHex(0xffb5cc);
    sparkColors[i * 3] = c.r;
    sparkColors[i * 3 + 1] = c.g;
    sparkColors[i * 3 + 2] = c.b;
  }

  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
  sparkGeo.setAttribute("color", new THREE.BufferAttribute(sparkColors, 3));
  const sparkMat = track(
    new THREE.PointsMaterial({
      size: 0.22,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  const setGoldenHour: GardenWorldHandle["setGoldenHour"] = (amount) => {
    const g = THREE.MathUtils.clamp(amount, 0, 1);
    (skyMat.uniforms["uZenith"]!.value as THREE.Color).copy(morningZenith).lerp(goldenZenith, g);
    (skyMat.uniforms["uMid"]!.value as THREE.Color).copy(morningMid).lerp(goldenMid, g);
    (skyMat.uniforms["uHorizon"]!.value as THREE.Color).copy(morningHorizon).lerp(goldenHorizon, g);
    cloudMat.emissive.copy(morningCloudEmissive).lerp(goldenCloudEmissive, g);
    cloudMat.emissiveIntensity = THREE.MathUtils.lerp(0.22, 0.38, g);
    sunbeamMat.color.copy(morningSunbeamColor).lerp(goldenSunbeamColor, g);
    sunbeamMat.opacity = THREE.MathUtils.lerp(0.065, 0.135, g);
    archWarmLight.intensity = THREE.MathUtils.lerp(1.1, 2.4, g);
  };

  const update: GardenWorldHandle["update"] = (elapsed, delta, options) => {
    const dt = Math.min(delta, 0.05);
    const butterflyFocus = options?.butterflyFocus;
    const heroButterflyTarget = options?.heroButterflyTarget;
    const focusX = options?.focusX ?? 0;

    // Keep sky dome centered horizontally near camera/ride focus on long society rides
    skyDome.position.x = 14 + focusX * 0.85;

    // Drift morning/golden clouds smoothly relative to active world focus
    for (const c of clouds) {
      c.node.position.x = focusX + (((c.baseX + elapsed * c.speed + 40) % 80) - 40);
    }

    // Sway tree canopies gently
    for (const t of treeSwings) {
      t.canopy.rotation.z = Math.sin(elapsed * 1.15 + t.phase) * t.amp;
      t.canopy.rotation.x = Math.cos(elapsed * 0.85 + t.phase) * (t.amp * 0.7);
    }

    // Gentle wind ripple on grass blades & flowers
    for (let i = 0; i < grassBases.length; i++) {
      const b = grassBases[i]!;
      const sway = Math.sin(elapsed * 2.1 + b.x * 0.4 + b.z * 0.3) * 0.16;
      _dummy.position.set(b.x, b.y, b.z);
      _dummy.rotation.set(sway, b.rot, sway * 0.6);
      _dummy.scale.set(b.s, b.s, b.s);
      _dummy.updateMatrix();
      grassInst.setMatrixAt(i, _dummy.matrix);
    }
    grassInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < flowerBases.length; i++) {
      const f = flowerBases[i]!;
      const sway = Math.sin(elapsed * 1.85 + f.phase) * 0.1;
      _dummy.position.set(f.x, f.y, f.z);
      _dummy.rotation.set(sway, f.phase, sway * 0.7);
      _dummy.scale.set(f.s, f.s, f.s);
      _dummy.updateMatrix();
      stemInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(f.x + sway * 0.08, f.y + 0.32 * f.s, f.z);
      _dummy.rotation.set(sway * 1.2, f.phase, sway * 0.8);
      _dummy.scale.set(f.s, f.s, f.s);
      _dummy.updateMatrix();
      bloomInst.setMatrixAt(i, _dummy.matrix);
      centerInst.setMatrixAt(i, _dummy.matrix);
    }
    stemInst.instanceMatrix.needsUpdate = true;
    bloomInst.instanceMatrix.needsUpdate = true;
    centerInst.instanceMatrix.needsUpdate = true;

    // Animated ambient butterflies (with 3 fluttering nearby the character/couple)
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i]!;
      const angle = elapsed * b.speed + b.phase;
      let targetX = b.center.x + Math.sin(angle) * b.radiusX;
      let targetZ = b.center.z + Math.sin(angle * 2) * b.radiusZ * 0.65;
      let targetY = b.center.y + Math.sin(angle * 2.4) * 0.32;

      if (butterflyFocus && i < 3) {
        targetX = butterflyFocus.x + Math.cos(angle + i * 2.1) * (1.35 + i * 0.35);
        targetZ = butterflyFocus.z + Math.sin(angle + i * 2.1) * (1.05 + i * 0.25);
        targetY = butterflyFocus.y + 1.18 + Math.sin(angle * 2.6) * 0.35;
      }

      const dx = targetX - b.root.position.x;
      const dz = targetZ - b.root.position.z;
      b.root.position.set(targetX, targetY, targetZ);
      if (Math.abs(dx) + Math.abs(dz) > 0.0001) {
        b.root.rotation.y = Math.atan2(dx, dz);
      }

      const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.85;
      b.rightWing.rotation.z = flap + 0.25;
      b.leftWing.rotation.z = -(flap + 0.25);
    }

    // Hero Magical Butterfly update
    _prevHeroPos.copy(heroButterflyRoot.position);
    if (heroButterflyTarget) {
      heroButterflyRoot.position.lerp(heroButterflyTarget, 1 - Math.exp(-5.8 * dt));
    } else {
      heroButterflyRoot.position.set(
        -9.2 + Math.sin(elapsed * 0.9) * 1.4,
        1.4 + Math.sin(elapsed * 2.1) * 0.25,
        pathCenterZ(-9.2) + Math.cos(elapsed * 1.1) * 1.1,
      );
    }
    heroButterflyPos.copy(heroButterflyRoot.position);
    const hdx = heroButterflyRoot.position.x - _prevHeroPos.x;
    const hdz = heroButterflyRoot.position.z - _prevHeroPos.z;
    if (Math.abs(hdx) + Math.abs(hdz) > 0.0002) {
      heroButterflyRoot.rotation.y = Math.atan2(hdx, hdz);
    }
    const heroFlap = Math.sin(elapsed * 14.5) * 0.9;
    heroRightWing.rotation.z = heroFlap + 0.22;
    heroLeftWing.rotation.z = -(heroFlap + 0.22);

    // Falling petals (kept lush in a 32m window around focusX)
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i]!;
      p.x += (p.vx + Math.sin(elapsed * 1.4 + i) * 0.22) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(elapsed * 1.1 + i) * 0.15) * dt;
      p.rx += dt * 1.2;
      p.ry += dt * 1.6;
      if (p.y < -0.2 || Math.abs(p.x - focusX) > 20) {
        p.y = 6.5 + Math.random() * 2.8;
        p.x = focusX + (Math.random() - 0.5) * 30;
        p.z = pathCenterZ(p.x) + (Math.random() - 0.5) * 16;
      }
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      petalInst.setMatrixAt(i, _dummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    // Sparkle drift (kept dense around focusX)
    const sparkAttr = sparkGeo.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      const phase = sparkPhases[i]!;
      let sx = sparkAttr.getX(i) + Math.sin(elapsed * 0.9 + phase) * dt * 0.14;
      let sy = sparkAttr.getY(i) + dt * 0.22;
      let sz = sparkAttr.getZ(i);
      if (sy > 7.2) sy = 0.35;
      if (Math.abs(sx - focusX) > 20) {
        sx = focusX + (Math.random() - 0.5) * 32;
        sz = pathCenterZ(sx) + (Math.random() - 0.5) * 18;
      }
      sparkAttr.setXYZ(i, sx, sy, sz);
    }
    sparkAttr.needsUpdate = true;

    // Gentle morning/golden-hour sunbeam breathing aligned with active focus
    for (const beam of sunbeams) {
      beam.mesh.position.x = focusX + beam.baseOffsetX;
      beam.mesh.rotation.z =
        -0.32 + beam.index * 0.06 + Math.sin(elapsed * 0.35 + beam.index) * 0.03;
    }
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, heroButterflyPos, setGoldenHour, update, dispose };
}
