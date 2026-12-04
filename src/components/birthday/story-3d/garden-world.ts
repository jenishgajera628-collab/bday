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
  const rollingHills =
    (Math.sin(x * 0.14) * Math.cos(z * 0.16) * 1.15 +
      Math.sin((x + z) * 0.09) * 0.65 +
      Math.max(0, Math.abs(z) - 9) * 0.12) *
    roadFlatten;
  return rollingHills;
}

export interface GardenWorldHandle {
  group: THREE.Group;
  heroButterflyPos: THREE.Vector3;
  update: (
    elapsed: number,
    delta: number,
    options?: {
      butterflyFocus?: THREE.Vector3;
      heroButterflyTarget?: THREE.Vector3;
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

  // 1. Fresh Warm Morning Garden Sky Dome (pastel azure -> rose peach -> golden sunrise)
  const skyGeo = track(new THREE.SphereGeometry(95, 36, 24));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uZenith: { value: new THREE.Color("#295182") },
        uMid: { value: new THREE.Color("#e89ab2") },
        uHorizon: { value: new THREE.Color("#ffdca3") },
        uSunDir: { value: new THREE.Vector3(0.42, 0.28, -0.86).normalize() },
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
  group.add(skyDome);

  // Soft 3D Warm Morning Sunlight Shafts
  const sunbeamGeo = track(new THREE.ConeGeometry(7.8, 36, 20, 1, true));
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
  const sunbeams: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const beam = new THREE.Mesh(sunbeamGeo, sunbeamMat);
    beam.position.set(-5 + i * 6.5, 9.2, -10 - i * 2);
    beam.rotation.set(0.32, 0, -0.32 + i * 0.08);
    group.add(beam);
    sunbeams.push(beam);
  }

  // 2. Soft Moving Morning Clouds
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3eb,
      emissive: 0xf7b9b0,
      emissiveIntensity: 0.2,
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
    { x: 22, y: 11.8, z: -26, s: 1.35, speed: 0.26 },
    { x: -6, y: 13.5, z: -42, s: 2.1, speed: 0.16 },
    { x: 14, y: 15.0, z: -38, s: 1.7, speed: 0.19 },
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

  // 3. Fresh Green Meadow Terrain
  const grassTex = track(createGrassTexture(maxAnisotropy));
  const terrainGeo = track(new THREE.PlaneGeometry(110, 110, 96, 96));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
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
  terrain.receiveShadow = true;
  group.add(terrain);

  // 4. Winding Garden Pathway Ribbon
  const pathTex = track(createPathTexture(maxAnisotropy));
  const pathSegments = 120;
  const pathWidth = 2.45;
  const pathPositions: number[] = [];
  const pathUvs: number[] = [];
  const pathIndices: number[] = [];

  for (let i = 0; i <= pathSegments; i++) {
    const t = i / pathSegments;
    const x = THREE.MathUtils.lerp(-30, 30, t);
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
    pathUvs.push(0, t * 14, 1, t * 14);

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
  const stoneCount = 46;
  const stoneInst = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCount);
  stoneInst.receiveShadow = true;
  for (let i = 0; i < stoneCount; i++) {
    const t = i / (stoneCount - 1);
    const x = THREE.MathUtils.lerp(-22, 22, t);
    const side = i % 2 === 0 ? 1 : -1;
    const z = pathCenterZ(x) + side * (1.28 + (i % 3) * 0.09);
    const y = groundHeightAt(x, z) + 0.03;
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0, i * 1.1, 0);
    _dummy.scale.set(1.15, 0.42, 0.9);
    _dummy.updateMatrix();
    stoneInst.setMatrixAt(i, _dummy.matrix);
  }
  stoneInst.computeBoundingSphere();
  group.add(stoneInst);

  // Distant Misty Hillside Ridge for Atmospheric Depth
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
  ];
  for (const [bx, bz, bs] of bushCoords) {
    const bMesh = new THREE.Mesh(bushGeo, bushMat);
    bMesh.position.set(bx, groundHeightAt(bx, bz) + 0.25 * bs, bz);
    bMesh.scale.set(1.25 * bs, 0.85 * bs, 1.05 * bs);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);
  }

  // 5. Trees with Gently Swaying Branches & Blossom Canopies (including shade tree near parked bicycle at x=-3.2)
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
    [-3.1, -3.55, 1.24, true], // Shade tree beside the parked bicycle!
    [2.4, -6.1, 1.18, false],
    [7.8, 5.8, 1.15, true],
    [13.4, -5.8, 1.22, true],
    [17.8, 5.4, 1.14, false],
    [-15.8, 5.5, 1.1, false],
    [-2.8, -11.5, 1.35, false],
    [5.8, -12.8, 1.38, true],
    [18.5, -10.5, 1.28, false],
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

  // 6. Instanced 3D Swaying Grass Blades + Multi-color Wildflowers
  const grassBladeCount = isMobile ? 520 : 960;
  const bladeGeo = track(new THREE.ConeGeometry(0.045, 0.34, 4));
  bladeGeo.translate(0, 0.17, 0);
  const bladeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.02 }),
  );
  const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, grassBladeCount);
  const grassBases: Array<{ x: number; y: number; z: number; s: number; rot: number }> = [];

  for (let i = 0; i < grassBladeCount; i++) {
    const x = (Math.random() - 0.5) * 38;
    const side = i % 2 === 0 ? 1 : -1;
    const offset = 1.45 + Math.pow(Math.random(), 0.75) * 9.5;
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

  // Multi-part Instanced 3D Wildflowers along both sides of the winding path
  const flowerCount = isMobile ? 130 : 230;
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
    // Concentrate extra blooms around x = -9.8 (where the boy pauses to admire the flowers in Scene 1)
    const x =
      i < 22
        ? -9.8 + (Math.random() - 0.5) * 2.1
        : THREE.MathUtils.lerp(-20, 20, i / flowerCount) + (Math.random() - 0.5) * 0.9;
    const side = i < 22 ? 1 : i % 2 === 0 ? 1 : -1;
    const dist = i < 22 ? 1.4 + Math.random() * 1.4 : 1.48 + Math.random() * 4.8;
    const z = pathCenterZ(x) + side * dist;
    const y = groundHeightAt(x, z);
    const s = i < 22 ? 1.05 + Math.random() * 0.35 : 0.78 + Math.random() * 0.52;
    flowerBases.push({ x, y, z, s, phase: i * 0.41 });

    _color.setHex(flowerColors[i % flowerColors.length]!);
    bloomInst.setColorAt(i, _color);
  }
  stemInst.frustumCulled = false;
  bloomInst.frustumCulled = false;
  centerInst.frustumCulled = false;
  group.add(stemInst, bloomInst, centerInst);

  // 7. Ambient Butterflies + Glowing Hero Magical Butterfly (Scene 2 companion!)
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
  const butterflyCount = isMobile ? 7 : 11;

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

    const bx = THREE.MathUtils.lerp(-13, 14, i / Math.max(1, butterflyCount - 1));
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

  const update: GardenWorldHandle["update"] = (elapsed, delta, options) => {
    const dt = Math.min(delta, 0.05);
    const butterflyFocus = options?.butterflyFocus;
    const heroButterflyTarget = options?.heroButterflyTarget;

    // Drift morning clouds smoothly
    for (const c of clouds) {
      c.node.position.x = ((c.baseX + elapsed * c.speed + 35) % 70) - 35;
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

    // Animated ambient butterflies (with 2-3 gliding alongside the character)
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

    // Falling petals
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i]!;
      p.x += (p.vx + Math.sin(elapsed * 1.4 + i) * 0.22) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(elapsed * 1.1 + i) * 0.15) * dt;
      p.rx += dt * 1.2;
      p.ry += dt * 1.6;
      if (p.y < -0.2) {
        p.y = 7.5 + Math.random() * 2.5;
        p.x = (Math.random() - 0.5) * 32;
        p.z = (Math.random() - 0.5) * 18;
      }
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      petalInst.setMatrixAt(i, _dummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    // Sparkle drift
    const sparkAttr = sparkGeo.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      const phase = sparkPhases[i]!;
      const sy = sparkAttr.getY(i) + dt * 0.22;
      const sx = sparkAttr.getX(i) + Math.sin(elapsed * 0.9 + phase) * dt * 0.14;
      sparkAttr.setXY(i, sx, sy > 7.2 ? 0.35 : sy);
    }
    sparkAttr.needsUpdate = true;

    // Gentle morning sunbeam breathing
    for (let i = 0; i < sunbeams.length; i++) {
      const beam = sunbeams[i]!;
      beam.rotation.z = -0.32 + i * 0.08 + Math.sin(elapsed * 0.35 + i) * 0.03;
    }
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, heroButterflyPos, update, dispose };
}
