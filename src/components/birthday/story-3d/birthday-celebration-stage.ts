import * as THREE from "three";

import {
  configureColorTexture,
  createParticleGlowTexture,
  loadStandalonePortraitTexture,
} from "./textures";

export interface BirthdayCelebrationStageHandle {
  group: THREE.Group;
  startRevealSequence: () => void;
  getRevealState: () => { elapsed: number; complete: boolean };
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

const REVEAL_TOTAL_SEC = 4.0;

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

const _dummy = new THREE.Object3D();

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const w = width / 2;
  const h = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w + radius, -h);
  shape.lineTo(w - radius, -h);
  shape.quadraticCurveTo(w, -h, w, -h + radius);
  shape.lineTo(w, h - radius);
  shape.quadraticCurveTo(w, h, w - radius, h);
  shape.lineTo(-w + radius, h);
  shape.quadraticCurveTo(-w, h, -w, h - radius);
  shape.lineTo(-w, -h + radius);
  shape.quadraticCurveTo(-w, -h, -w + radius, -h);
  return shape;
}

function createHeartGeometry(scale: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.22 * scale);
  shape.bezierCurveTo(0, 0.34 * scale, -0.18 * scale, 0.42 * scale, -0.32 * scale, 0.28 * scale);
  shape.bezierCurveTo(-0.46 * scale, 0.14 * scale, -0.36 * scale, -0.12 * scale, 0, -0.34 * scale);
  shape.bezierCurveTo(
    0.36 * scale,
    -0.12 * scale,
    0.46 * scale,
    0.14 * scale,
    0.32 * scale,
    0.28 * scale,
  );
  shape.bezierCurveTo(0.18 * scale, 0.42 * scale, 0, 0.34 * scale, 0, 0.22 * scale);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1 * scale,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.03 * scale,
    bevelThickness: 0.03 * scale,
  });
  geo.center();
  return geo;
}

function createBirthdayBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 256);
  bgGrad.addColorStop(0, "#3b0f28");
  bgGrad.addColorStop(0.5, "#5c173d");
  bgGrad.addColorStop(1, "#3b0f28");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle top & bottom champagne gold filigree lines
  ctx.strokeStyle = "rgba(246, 214, 146, 0.72)";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 984, 216);

  ctx.strokeStyle = "rgba(255, 174, 208, 0.42)";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 960, 192);

  // Kicker ornament
  ctx.fillStyle = "#f9dfb2";
  ctx.font = "italic 600 30px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("♡  Celebration Inside My Mind  ♡", 512, 74);

  // Main celebratory headline
  ctx.shadowColor = "rgba(255, 176, 210, 0.65)";
  ctx.shadowBlur = 18;
  const textGrad = ctx.createLinearGradient(160, 120, 860, 200);
  textGrad.addColorStop(0, "#fff4db");
  textGrad.addColorStop(0.5, "#f7d48b");
  textGrad.addColorStop(1, "#ffe4f0");
  ctx.fillStyle = textGrad;
  ctx.font = "700 66px Georgia, 'Times New Roman', serif";
  ctx.fillText("HAPPY BIRTHDAY YUKU", 512, 152);

  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy);
  return texture;
}

type BalloonAgent = {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  bobSpeed: number;
  bobAmp: number;
  phase: number;
};

type FallingItem = {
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

export function createBirthdayCelebrationStage(
  yukuWelcomePhotoSrc: string,
  maxAnisotropy: number,
  isMobile: boolean,
): BirthdayCelebrationStageHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const glowTex = track(createParticleGlowTexture());

  // =========================================================================
  // 1. DREAMY PINK & LAVENDER TWILIGHT SKY DOME + GLOWING MOON + STARS
  // =========================================================================
  const skyGeo = track(new THREE.SphereGeometry(82, 36, 24));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uTime;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 cHorizon = vec3(0.76, 0.34, 0.54);
          vec3 cMid     = vec3(0.39, 0.16, 0.45);
          vec3 cZenith  = vec3(0.11, 0.04, 0.18);

          vec3 sky = mix(cHorizon, cMid, smoothstep(0.45, 0.68, h));
          sky = mix(sky, cZenith, smoothstep(0.64, 0.94, h));

          float wave = 0.5 + 0.5 * sin(d.x * 5.0 + uTime * 0.25) * cos(d.z * 4.0 - uTime * 0.18);
          sky += vec3(0.28, 0.12, 0.24) * wave * smoothstep(0.44, 0.72, h) * (1.0 - smoothstep(0.72, 0.96, h)) * 0.45;
          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Luminous Dreamy Full Moon + Soft Glow Halo
  const moonGroup = new THREE.Group();
  moonGroup.position.set(5.4, 7.6, -24.0);
  group.add(moonGroup);

  const moonMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff6e8,
    }),
  );
  const moonDisc = new THREE.Mesh(track(new THREE.SphereGeometry(1.42, 24, 20)), moonMat);
  moonGroup.add(moonDisc);

  const moonHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf4c4ff,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(9.5, 9.5, 1);
  moonGroup.add(moonHalo);

  // Soft Twinkling Sky Stars
  const starCount = isMobile ? 110 : 210;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42; // upper dome
    const r = 64;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r * 0.68 + 2.0;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xfff2e0,
      size: 0.42,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const starPoints = new THREE.Points(starGeo, starMat);
  group.add(starPoints);

  // =========================================================================
  // 2. LUXURY CELEBRATION PAVILION, GARDEN MEADOW & GLOWING PATHWAY
  // =========================================================================
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4d58d,
      metalness: 0.86,
      roughness: 0.2,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
    }),
  );
  const marbleFloorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x2c1122,
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    }),
  );
  const roseVelvetMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x6f1e40,
      roughness: 0.68,
      metalness: 0.08,
    }),
  );
  const lawnMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b3324,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const pathStoneMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7e6dc,
      emissive: 0xffa6c9,
      emissiveIntensity: 0.26,
      roughness: 0.28,
      clearcoat: 0.45,
    }),
  );

  // Wide enchanted garden lawn
  const lawnDisk = new THREE.Mesh(track(new THREE.CircleGeometry(42, 48)), lawnMat);
  lawnDisk.rotation.x = -Math.PI / 2;
  lawnDisk.position.y = -1.66;
  lawnDisk.receiveShadow = true;
  group.add(lawnDisk);

  // Main Celebration Dais & Glowing Champagne-Gold Rim
  const stageDisk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.8, 5.15, 0.28, 56)),
    marbleFloorMat,
  );
  stageDisk.position.set(0, -1.56, 0.1);
  stageDisk.receiveShadow = true;
  group.add(stageDisk);

  const stageGoldRim = new THREE.Mesh(track(new THREE.TorusGeometry(4.85, 0.06, 14, 72)), goldMat);
  stageGoldRim.rotation.x = Math.PI / 2;
  stageGoldRim.position.set(0, -1.41, 0.1);
  group.add(stageGoldRim);

  const stageRunner = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.15, 3.3, 0.05, 48)),
    roseVelvetMat,
  );
  stageRunner.position.set(0, -1.4, 0.1);
  stageRunner.receiveShadow = true;
  group.add(stageRunner);

  // Soft Glowing Garden Pathway leading toward the pavilion
  const pathwayMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x521d38,
      emissive: 0x8f335c,
      emissiveIntensity: 0.22,
      roughness: 0.35,
      clearcoat: 0.4,
    }),
  );
  const pathwayBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.08, 7.6)), pathwayMat);
  pathwayBase.position.set(0, -1.62, 6.4);
  pathwayBase.receiveShadow = true;
  group.add(pathwayBase);

  const stepGeo = track(new THREE.CylinderGeometry(0.68, 0.72, 0.055, 24));
  stepGeo.scale(1.18, 1, 0.56);
  for (let s = 0; s < 6; s++) {
    const stone = new THREE.Mesh(stepGeo, pathStoneMat);
    stone.position.set(Math.sin(s * 0.7) * 0.14, -1.57, 3.55 + s * 1.15);
    stone.receiveShadow = true;
    group.add(stone);
  }

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.08, 7.6)), goldMat);
    curb.position.set(side * 1.1, -1.59, 6.4);
    group.add(curb);
  }

  // =========================================================================
  // 3. SCULPTED 3D PINK & WHITE ROSE GARDEN + SIDE FLORAL URNS
  // =========================================================================
  const foliageMat = track(new THREE.MeshStandardMaterial({ color: 0x224c2d, roughness: 0.78 }));
  const pinkRoseMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff6b9e,
      emissive: 0x450b21,
      emissiveIntensity: 0.25,
      roughness: 0.38,
      clearcoat: 0.28,
    }),
  );
  const blushRoseMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffb3cb,
      emissive: 0x471226,
      emissiveIntensity: 0.2,
      roughness: 0.36,
      clearcoat: 0.28,
    }),
  );
  const whiteRoseMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff7f2,
      emissive: 0x3b222c,
      emissiveIntensity: 0.15,
      roughness: 0.34,
      clearcoat: 0.35,
    }),
  );

  const outerPetalGeo = track(new THREE.SphereGeometry(0.11, 10, 8));
  outerPetalGeo.scale(1.1, 0.75, 0.45);
  const innerBudGeo = track(new THREE.SphereGeometry(0.065, 10, 8));
  const leafGeo = track(new THREE.SphereGeometry(0.09, 8, 6));
  leafGeo.scale(1.25, 0.28, 0.65);

  const buildRoseHead = (mat: THREE.Material, scale = 1): THREE.Group => {
    const rGroup = new THREE.Group();
    const bud = new THREE.Mesh(innerBudGeo, mat);
    bud.position.y = 0.04;
    rGroup.add(bud);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(outerPetalGeo, mat);
      petal.position.set(Math.cos(a) * 0.065, 0.02, Math.sin(a) * 0.065);
      petal.rotation.y = -a + Math.PI * 0.5;
      petal.rotation.x = 0.32;
      rGroup.add(petal);
    }
    for (let l = 0; l < 3; l++) {
      const la = (l / 3) * Math.PI * 2 + 0.4;
      const leaf = new THREE.Mesh(leafGeo, foliageMat);
      leaf.position.set(Math.cos(la) * 0.1, -0.04, Math.sin(la) * 0.1);
      leaf.rotation.y = -la;
      rGroup.add(leaf);
    }
    rGroup.scale.setScalar(scale);
    return rGroup;
  };

  const gardenGroup = new THREE.Group();
  group.add(gardenGroup);

  // Ornate Floral Urns flanking both sides of the Pavilion
  const urnBaseGeo = track(new THREE.CylinderGeometry(0.32, 0.22, 0.52, 18));
  const urnBowlGeo = track(new THREE.CylinderGeometry(0.46, 0.24, 0.4, 20));
  const bushGeo = track(new THREE.SphereGeometry(0.42, 12, 10));
  const roseMats = [pinkRoseMat, whiteRoseMat, blushRoseMat];

  for (const side of [-1, 1]) {
    const urnWrap = new THREE.Group();
    urnWrap.position.set(side * 3.15, -1.42, 1.35);

    const urnBase = new THREE.Mesh(urnBaseGeo, goldMat);
    urnBase.position.y = 0.26;
    urnBase.castShadow = true;
    const urnBowl = new THREE.Mesh(urnBowlGeo, goldMat);
    urnBowl.position.y = 0.66;
    urnBowl.castShadow = true;
    const greenery = new THREE.Mesh(bushGeo, foliageMat);
    greenery.position.y = 0.92;
    greenery.scale.set(1.15, 0.85, 1.15);
    urnWrap.add(urnBase, urnBowl, greenery);

    for (let r = 0; r < 9; r++) {
      const a = (r / 9) * Math.PI * 2;
      const rad = r === 0 ? 0 : 0.28 + (r % 2) * 0.12;
      const rose = buildRoseHead(roseMats[r % roseMats.length]!, 1.12);
      rose.position.set(
        Math.cos(a) * rad,
        1.14 + (r === 0 ? 0.16 : (r % 2) * 0.08),
        Math.sin(a) * rad,
      );
      rose.rotation.set(Math.sin(a) * 0.25, a, Math.cos(a) * 0.25);
      urnWrap.add(rose);
    }
    gardenGroup.add(urnWrap);
  }

  // Sweeping left & right garden flowerbeds filled with pink & white roses
  const moundGeo = track(new THREE.SphereGeometry(0.85, 14, 10));
  moundGeo.scale(1.6, 0.42, 1.1);
  const flowerBedCoords: Array<[number, number, number]> = [
    [-4.35, -1.58, 1.6],
    [-4.95, -1.58, 0.1],
    [-4.35, -1.58, -1.55],
    [-2.55, -1.58, 3.85],
    [-2.45, -1.58, 5.45],
    [4.35, -1.58, 1.6],
    [4.95, -1.58, 0.1],
    [4.35, -1.58, -1.55],
    [2.55, -1.58, 3.85],
    [2.45, -1.58, 5.45],
  ];

  flowerBedCoords.forEach(([fx, fy, fz], bedIdx) => {
    const bed = new THREE.Group();
    bed.position.set(fx, fy, fz);
    const mound = new THREE.Mesh(moundGeo, foliageMat);
    mound.receiveShadow = true;
    bed.add(mound);

    const perBed = isMobile ? 4 : 6;
    for (let k = 0; k < perBed; k++) {
      const a = (k / perBed) * Math.PI * 2 + bedIdx * 0.5;
      const rad = 0.28 + (k % 2) * 0.36;
      const rose = buildRoseHead(roseMats[(bedIdx + k) % roseMats.length]!, 1.18);
      rose.position.set(Math.cos(a) * rad * 1.25, 0.34, Math.sin(a) * rad * 0.85);
      bed.add(rose);
    }
    gardenGroup.add(bed);
  });

  // =========================================================================
  // 4. GRAND FLORAL ARCHWAY, BIRTHDAY LETTERING, HANGING FAIRY & HEART LIGHTS
  // =========================================================================
  const archGroup = new THREE.Group();
  archGroup.position.set(0, -1.4, -1.68);
  group.add(archGroup);

  const archCurve = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.45, 0.095, 16, 56, Math.PI)),
    goldMat,
  );
  archCurve.position.set(0, 2.55, 0);
  archCurve.castShadow = true;
  archGroup.add(archCurve);

  const innerArchCurve = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.22, 0.04, 12, 56, Math.PI)),
    goldMat,
  );
  innerArchCurve.position.set(0, 2.55, 0.04);
  archGroup.add(innerArchCurve);

  const pillarGeo = track(new THREE.CylinderGeometry(0.09, 0.115, 2.6, 16));
  pillarGeo.translate(0, 1.3, 0);
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(pillarGeo, goldMat);
    pillar.position.set(side * 3.45, 0, 0);
    pillar.castShadow = true;
    archGroup.add(pillar);
  }

  // Roses climbing along the archway
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    const rx = Math.cos(a) * 3.45;
    const ry = 2.55 + Math.sin(a) * 3.45;
    if (i % 2 === 0 || i <= 2 || i >= 12) {
      const rose = buildRoseHead(roseMats[i % roseMats.length]!, 1.18);
      rose.position.set(rx, ry, 0.14);
      rose.rotation.x = 0.35;
      archGroup.add(rose);
    }
  }

  // Large Decorative 3D Birthday Lettering Plaque crowning the Floral Arch
  const bannerPlaqueGroup = new THREE.Group();
  bannerPlaqueGroup.position.set(0, 5.25, 0.28);
  archGroup.add(bannerPlaqueGroup);

  const bannerTex = track(createBirthdayBannerTexture(maxAnisotropy));
  const bannerW = 3.72;
  const bannerH = 0.88;
  const bannerFrameShape = createRoundedRectShape(bannerW + 0.18, bannerH + 0.18, 0.16);
  const bannerFrameGeo = track(
    new THREE.ExtrudeGeometry(bannerFrameShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    }),
  );
  bannerFrameGeo.center();
  const bannerBackMesh = new THREE.Mesh(bannerFrameGeo, goldMat);
  bannerPlaqueGroup.add(bannerBackMesh);

  const bannerFaceMat = track(
    new THREE.MeshBasicMaterial({
      map: bannerTex,
    }),
  );
  const bannerFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(bannerW, bannerH)),
    bannerFaceMat,
  );
  bannerFace.position.z = 0.072;
  bannerPlaqueGroup.add(bannerFace);

  // Soft Fairy-Light Pearls along the Grand Arch + Overhead Catenary String Lights
  const fairyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff4d6,
      emissive: 0xffcf78,
      emissiveIntensity: 1.65,
      roughness: 0.15,
    }),
  );
  const fairyBulbGeo = track(new THREE.SphereGeometry(0.058, 10, 8));
  const fairyBulbs: THREE.Mesh[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    const bulb = new THREE.Mesh(fairyBulbGeo, fairyMat);
    bulb.position.set(Math.cos(a) * 3.22, 2.55 + Math.sin(a) * 3.22, 0.1);
    archGroup.add(bulb);
    fairyBulbs.push(bulb);
  }

  // Hanging Side Fairy-Light Posts & Sweeping String Garlands
  const postPoleGeo = track(new THREE.CylinderGeometry(0.038, 0.052, 4.1, 10));
  postPoleGeo.translate(0, 2.05, 0);
  const sidePostCoords: Array<[number, number]> = [
    [-4.35, 1.55],
    [4.35, 1.55],
  ];
  for (const [px, pz] of sidePostCoords) {
    const pole = new THREE.Mesh(postPoleGeo, goldMat);
    pole.position.set(px, -1.62, pz);
    group.add(pole);
  }

  // Catenary Fairy Bulbs connecting side posts -> arch shoulders
  for (const side of [-1, 1]) {
    const pStart = new THREE.Vector3(side * 4.35, 2.45, 1.55);
    const pEnd = new THREE.Vector3(side * 3.45, 1.95, -1.68);
    const pMid = new THREE.Vector3(side * 4.05, 1.68, -0.05);
    const stringCurve = new THREE.QuadraticBezierCurve3(pStart, pMid, pEnd);
    const cordGeo = track(new THREE.TubeGeometry(stringCurve, 18, 0.012, 6, false));
    group.add(new THREE.Mesh(cordGeo, goldMat));
    for (let k = 1; k <= 6; k++) {
      const pt = stringCurve.getPoint(k / 7);
      const bulb = new THREE.Mesh(fairyBulbGeo, fairyMat);
      bulb.position.copy(pt);
      bulb.position.y -= 0.06;
      group.add(bulb);
      fairyBulbs.push(bulb);
    }
  }

  // Hanging Glowing Heart Lights from the Archway + Pathway Heart Lantern Stakes
  const glowingHeartLightGeo = track(createHeartGeometry(0.45));
  const glowingHeartLightMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff70a6,
      emissive: 0xff3b80,
      emissiveIntensity: 1.5,
      roughness: 0.16,
      clearcoat: 1.0,
    }),
  );
  const hangingHeartLights: THREE.Mesh[] = [];
  const hangAngles = [Math.PI * 0.18, Math.PI * 0.3, Math.PI * 0.7, Math.PI * 0.82];
  for (const a of hangAngles) {
    const hx = Math.cos(a) * 3.18;
    const hy = 2.55 + Math.sin(a) * 3.18 - 0.36;
    const cord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 6)), goldMat);
    cord.position.set(hx, hy + 0.18, 0.06);
    archGroup.add(cord);

    const hLight = new THREE.Mesh(glowingHeartLightGeo, glowingHeartLightMat);
    hLight.position.set(hx, hy, 0.06);
    archGroup.add(hLight);
    hangingHeartLights.push(hLight);
  }

  const stakeGeo = track(new THREE.CylinderGeometry(0.02, 0.025, 0.65, 8));
  stakeGeo.translate(0, 0.32, 0);
  const pathLanterns: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    for (let l = 0; l < 4; l++) {
      const lz = 3.2 + l * 1.45;
      const stake = new THREE.Mesh(stakeGeo, goldMat);
      stake.position.set(side * 1.38, -1.64, lz);
      group.add(stake);

      const hLantern = new THREE.Mesh(glowingHeartLightGeo, glowingHeartLightMat);
      hLantern.position.set(side * 1.38, -0.92, lz);
      hLantern.scale.setScalar(0.75);
      group.add(hLantern);
      pathLanterns.push(hLantern);
    }
  }

  // =========================================================================
  // 5. LARGE FLOATING 3D GLOWING PORTRAIT FRAME (Exact Yuku photo1 Hero)
  // =========================================================================
  const portraitWrap = new THREE.Group();
  portraitWrap.position.set(-1.02, 0.92, 0.35);
  portraitWrap.rotation.y = 0.13;
  group.add(portraitWrap);

  const frameW = 2.04;
  const frameH = 2.58;
  const goldBezelShape = createRoundedRectShape(frameW + 0.26, frameH + 0.26, 0.16);
  const goldBezelGeo = track(
    new THREE.ExtrudeGeometry(goldBezelShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    }),
  );
  goldBezelGeo.center();
  const goldBezelMesh = new THREE.Mesh(goldBezelGeo, goldMat);
  goldBezelMesh.castShadow = true;
  portraitWrap.add(goldBezelMesh);

  // Inner Rose-Pink Velvet Accent Trim around portrait mat
  const roseTrimShape = createRoundedRectShape(frameW + 0.14, frameH + 0.14, 0.11);
  const roseTrimGeo = track(
    new THREE.ExtrudeGeometry(roseTrimShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    }),
  );
  roseTrimGeo.center();
  const roseTrimMesh = new THREE.Mesh(roseTrimGeo, pinkRoseMat);
  roseTrimMesh.position.z = 0.068;
  portraitWrap.add(roseTrimMesh);

  const innerMatShape = createRoundedRectShape(frameW + 0.06, frameH + 0.06, 0.08);
  const innerMatGeo = track(
    new THREE.ExtrudeGeometry(innerMatShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.01,
      bevelThickness: 0.01,
    }),
  );
  innerMatGeo.center();
  const creamMatMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfff9f1, roughness: 0.4, metalness: 0.02 }),
  );
  const innerMatMesh = new THREE.Mesh(innerMatGeo, creamMatMat);
  innerMatMesh.position.z = 0.088;
  portraitWrap.add(innerMatMesh);

  const portraitFaceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const portraitFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(frameW * 0.96, frameH * 0.96)),
    portraitFaceMat,
  );
  portraitFace.position.z = 0.115;
  portraitWrap.add(portraitFace);

  void loadStandalonePortraitTexture(yukuWelcomePhotoSrc, maxAnisotropy, {
    width: isMobile ? 512 : 768,
    height: isMobile ? 648 : 972,
    focalY: 0.28,
  }).then((tex) => {
    track(tex);
    portraitFaceMat.map = tex;
    portraitFaceMat.needsUpdate = true;
  });

  // Rose floral corner accents on Yukti's Portrait Frame
  const topCornerRose = buildRoseHead(pinkRoseMat, 1.15);
  topCornerRose.position.set(-frameW * 0.49, frameH * 0.49, 0.14);
  topCornerRose.rotation.x = 0.35;
  const botCornerRose = buildRoseHead(whiteRoseMat, 1.05);
  botCornerRose.position.set(frameW * 0.49, -frameH * 0.49, 0.14);
  botCornerRose.rotation.x = 0.35;
  portraitWrap.add(topCornerRose, botCornerRose);

  const portraitHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8fbd,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const portraitHalo = new THREE.Sprite(portraitHaloMat);
  portraitHalo.position.z = -0.22;
  portraitHalo.scale.set(4.8, 5.4, 1);
  portraitWrap.add(portraitHalo);

  // Subtle Rotating Heart Particles orbiting right around Yukti's Portrait Frame
  const frameHeartGeo = track(createHeartGeometry(0.24));
  const frameHearts: Array<{ mesh: THREE.Mesh; angle: number; radiusX: number; radiusY: number }> =
    [];
  const frameHeartTotal = isMobile ? 8 : 12;
  for (let i = 0; i < frameHeartTotal; i++) {
    const hMesh = new THREE.Mesh(frameHeartGeo, i % 3 === 0 ? goldMat : glowingHeartLightMat);
    portraitWrap.add(hMesh);
    frameHearts.push({
      mesh: hMesh,
      angle: (i / frameHeartTotal) * Math.PI * 2,
      radiusX: 1.48 + (i % 2) * 0.14,
      radiusY: 1.72 + (i % 2) * 0.14,
    });
  }

  // =========================================================================
  // 6. PREMIUM BIRTHDAY TABLE + MULTI-LAYER CAKE + GIFT BOXES WITH RIBBONS
  // =========================================================================
  const tableAndCakeGroup = new THREE.Group();
  tableAndCakeGroup.position.set(1.42, -1.4, 0.62);
  group.add(tableAndCakeGroup);

  // Birthday Table (fluted gold base + scalloped blush silk tablecloth)
  const tableBaseFoot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.42, 0.62, 0.14, 24)),
    goldMat,
  );
  tableBaseFoot.position.y = 0.07;
  tableBaseFoot.castShadow = true;

  const tableColumn = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.18, 0.78, 18)),
    goldMat,
  );
  tableColumn.position.y = 0.52;
  tableColumn.castShadow = true;

  const tableclothMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffd7e6,
      roughness: 0.45,
      clearcoat: 0.25,
    }),
  );
  const tableTop = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.18, 1.28, 0.18, 36)),
    tableclothMat,
  );
  tableTop.position.y = 0.94;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const tableGoldTrim = new THREE.Mesh(track(new THREE.TorusGeometry(1.22, 0.03, 10, 48)), goldMat);
  tableGoldTrim.rotation.x = Math.PI / 2;
  tableGoldTrim.position.y = 0.87;
  tableAndCakeGroup.add(tableBaseFoot, tableColumn, tableTop, tableGoldTrim);

  // Small decorative roses & gold votive candles on table edge
  for (const side of [-1, 1]) {
    const tableRose = buildRoseHead(side < 0 ? pinkRoseMat : whiteRoseMat, 0.85);
    tableRose.position.set(side * 0.88, 1.06, 0.34);
    tableAndCakeGroup.add(tableRose);
  }

  // Cake Stand & Multi-Layer 3-Tier Cake resting on the Birthday Table (y = 1.03)
  const cakeGroup = new THREE.Group();
  cakeGroup.position.set(0, 1.03, 0);
  tableAndCakeGroup.add(cakeGroup);

  const standPedestal = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.24, 0.24, 20)),
    goldMat,
  );
  standPedestal.position.y = 0.12;
  standPedestal.castShadow = true;
  const standPlate = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.84, 0.78, 0.06, 32)),
    goldMat,
  );
  standPlate.position.y = 0.26;
  standPlate.castShadow = true;
  standPlate.receiveShadow = true;
  cakeGroup.add(standPedestal, standPlate);

  const cakeCreamMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff2e8,
      roughness: 0.4,
      clearcoat: 0.24,
    }),
  );
  const pinkIcingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff82aa,
      roughness: 0.3,
      clearcoat: 0.48,
    }),
  );

  // Tier 1
  const tier1 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.68, 0.7, 0.42, 32)),
    cakeCreamMat,
  );
  tier1.position.y = 0.5;
  tier1.castShadow = true;
  const tier1Ribbon = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.69, 0.028, 10, 36)),
    pinkIcingMat,
  );
  tier1Ribbon.rotation.x = Math.PI / 2;
  tier1Ribbon.position.y = 0.32;
  cakeGroup.add(tier1, tier1Ribbon);

  // Tier 2
  const tier2 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.5, 0.52, 0.38, 28)),
    pinkIcingMat,
  );
  tier2.position.y = 0.9;
  tier2.castShadow = true;
  const tier2Trim = new THREE.Mesh(track(new THREE.TorusGeometry(0.51, 0.024, 10, 32)), goldMat);
  tier2Trim.rotation.x = Math.PI / 2;
  tier2Trim.position.y = 0.73;
  cakeGroup.add(tier2, tier2Trim);

  // Tier 3
  const tier3 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.32, 0.34, 0.32, 24)),
    cakeCreamMat,
  );
  tier3.position.y = 1.25;
  tier3.castShadow = true;
  cakeGroup.add(tier3);

  // 7 Glowing Flickering Candles
  const candleStickGeo = track(new THREE.CylinderGeometry(0.016, 0.018, 0.22, 10));
  const candleMat = track(new THREE.MeshStandardMaterial({ color: 0xffb3c8, roughness: 0.35 }));
  const flameGeo = track(new THREE.ConeGeometry(0.026, 0.08, 10));
  flameGeo.translate(0, 0.04, 0);
  const flameMat = track(new THREE.MeshBasicMaterial({ color: 0xffe285 }));
  const flames: Array<{ mesh: THREE.Mesh; halo: THREE.Sprite; phase: number }> = [];

  for (let i = 0; i < 7; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const radius = i === 0 ? 0 : 0.2;
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;

    const candle = new THREE.Mesh(candleStickGeo, candleMat);
    candle.position.set(cx, 1.52, cz);
    cakeGroup.add(candle);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(cx, 1.63, cz);
    cakeGroup.add(flame);

    const fHalo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffc864,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    fHalo.scale.set(0.26, 0.32, 1);
    fHalo.position.set(cx, 1.68, cz);
    cakeGroup.add(fHalo);

    flames.push({ mesh: flame, halo: fHalo, phase: i * 1.1 });
  }

  // Birthday Gift Boxes with Champagne-Gold Ribbons & Looped Bows
  const giftsGroup = new THREE.Group();
  group.add(giftsGroup);

  const giftBoxColors = [0xff82aa, 0xfff5ec, 0xd4a4ff, 0xffb0c8, 0xf7e1cc];
  const giftMats = giftBoxColors.map((hex) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.34,
        clearcoat: 0.42,
      }),
    ),
  );
  const giftBowLoopGeo = track(new THREE.TorusGeometry(0.075, 0.018, 8, 16));
  const giftSpecs: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    ry: number;
    matIdx: number;
  }> = [
    { x: 0.56, z: 1.48, w: 0.52, h: 0.42, d: 0.52, ry: 0.25, matIdx: 0 },
    { x: 2.38, z: 1.25, w: 0.46, h: 0.54, d: 0.46, ry: -0.35, matIdx: 1 },
    { x: 1.98, z: 1.68, w: 0.38, h: 0.32, d: 0.38, ry: 0.48, matIdx: 2 },
    { x: -2.28, z: 1.18, w: 0.54, h: 0.44, d: 0.48, ry: 0.3, matIdx: 3 },
    { x: -1.85, z: 1.56, w: 0.38, h: 0.34, d: 0.38, ry: -0.4, matIdx: 4 },
  ];

  const giftBoxes: THREE.Group[] = [];
  giftSpecs.forEach((spec) => {
    const gBox = new THREE.Group();
    const boxMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.w, spec.h, spec.d)),
      giftMats[spec.matIdx]!,
    );
    boxMesh.position.y = spec.h * 0.5;
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;

    const lidMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.w + 0.04, 0.075, spec.d + 0.04)),
      giftMats[spec.matIdx]!,
    );
    lidMesh.position.y = spec.h + 0.01;
    lidMesh.castShadow = true;

    const ribbonA = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.w + 0.052, spec.h + 0.06, 0.065)),
      goldMat,
    );
    ribbonA.position.y = spec.h * 0.5 + 0.01;
    const ribbonB = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.065, spec.h + 0.06, spec.d + 0.052)),
      goldMat,
    );
    ribbonB.position.y = spec.h * 0.5 + 0.01;

    const bowL = new THREE.Mesh(giftBowLoopGeo, goldMat);
    bowL.position.set(-0.065, spec.h + 0.09, 0);
    bowL.rotation.z = 0.45;
    const bowR = new THREE.Mesh(giftBowLoopGeo, goldMat);
    bowR.position.set(0.065, spec.h + 0.09, 0);
    bowR.rotation.z = -0.45;

    gBox.add(boxMesh, lidMesh, ribbonA, ribbonB, bowL, bowR);
    gBox.position.set(spec.x, -1.4, spec.z);
    gBox.rotation.y = spec.ry;
    giftsGroup.add(gBox);
    giftBoxes.push(gBox);
  });

  // Warm Celebration Lights
  const cakeWarmLight = new THREE.PointLight(0xffcb78, 3.6, 11, 1.6);
  cakeWarmLight.position.set(1.38, 1.35, 0.85);
  group.add(cakeWarmLight);

  const stageRoseLight = new THREE.PointLight(0xff7aa8, 3.8, 16, 1.5);
  stageRoseLight.position.set(-1.15, 1.45, 2.35);
  group.add(stageRoseLight);

  const stageLavenderLight = new THREE.PointLight(0xc98eff, 3.0, 18, 1.5);
  stageLavenderLight.position.set(0.1, 3.2, -1.6);
  group.add(stageLavenderLight);

  // =========================================================================
  // 7. ELEGANT PINK, WHITE & GOLD BALLOONS
  // =========================================================================
  const balloonColors = [0xff6b9d, 0xfff8f2, 0xf2c878, 0xffa8c7, 0xd8a8ff, 0xfff2e4];
  const balloonMats = balloonColors.map((hex) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        metalness: 0.32,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
    ),
  );
  const balloonGeo = track(new THREE.SphereGeometry(0.32, 20, 16));
  balloonGeo.scale(0.92, 1.16, 0.92);
  const knotGeo = track(new THREE.ConeGeometry(0.035, 0.055, 8));
  const stringGeo = track(new THREE.CylinderGeometry(0.004, 0.004, 1.35, 6));
  const stringMat = track(new THREE.MeshBasicMaterial({ color: 0xf7dfb4 }));

  const balloonCoords: Array<[number, number, number]> = [
    [-3.55, 1.35, -0.4],
    [-3.05, 2.25, -1.1],
    [-3.95, 0.35, 0.45],
    [3.45, 1.45, -0.35],
    [2.95, 2.35, -1.05],
    [3.85, 0.4, 0.55],
    [-2.45, 2.95, -1.45],
    [2.4, 3.0, -1.4],
    [0.05, 3.55, -2.05],
    [-1.15, 3.25, -1.95],
    [4.15, 2.05, -0.85],
    [-4.15, 2.1, -0.9],
    [-2.75, 1.1, 1.85],
    [2.95, 1.15, 1.75],
  ];

  const balloons: BalloonAgent[] = [];
  balloonCoords.forEach(([bx, by, bz], i) => {
    const bGroup = new THREE.Group();
    const bulb = new THREE.Mesh(balloonGeo, balloonMats[i % balloonMats.length]!);
    bulb.castShadow = true;
    const knot = new THREE.Mesh(knotGeo, balloonMats[i % balloonMats.length]!);
    knot.position.y = -0.38;
    const str = new THREE.Mesh(stringGeo, stringMat);
    str.position.y = -1.06;
    bGroup.add(bulb, knot, str);

    const scale = 0.86 + (i % 3) * 0.14;
    bGroup.scale.setScalar(scale);
    bGroup.userData["targetScale"] = scale;
    bGroup.position.set(bx, by, bz);
    group.add(bGroup);

    balloons.push({
      group: bGroup,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      bobSpeed: 1.05 + (i % 4) * 0.18,
      bobAmp: 0.15 + (i % 3) * 0.04,
      phase: i * 0.92,
    });
  });

  // =========================================================================
  // 8. FLOATING GLOWING HEARTS, ROSE PETALS, DECORATIVE RIBBONS/CONFETTI & SPARKLES
  // =========================================================================
  const miniHeartGeo = track(createHeartGeometry(0.4));
  const heartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff4c88,
      emissive: 0xff2968,
      emissiveIntensity: 1.05,
      roughness: 0.16,
      clearcoat: 1.0,
    }),
  );
  const orbitingHearts: Array<{ mesh: THREE.Mesh; radius: number; y: number; phase: number }> = [];
  for (let i = 0; i < 10; i++) {
    const hMesh = new THREE.Mesh(miniHeartGeo, heartMat);
    group.add(hMesh);
    orbitingHearts.push({
      mesh: hMesh,
      radius: 3.4 + (i % 3) * 0.55,
      y: -0.3 + (i % 4) * 0.78,
      phase: (i * Math.PI * 2) / 10,
    });
  }

  // Falling Rose Petals
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, -0.055);
  petalShape.bezierCurveTo(0.055, -0.02, 0.065, 0.055, 0, 0.075);
  petalShape.bezierCurveTo(-0.065, 0.055, -0.055, -0.02, 0, -0.055);
  const petalGeo = track(new THREE.ShapeGeometry(petalShape, 6));
  const petalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff93b4,
      emissive: 0xff4978,
      emissiveIntensity: 0.24,
      roughness: 0.45,
      side: THREE.DoubleSide,
    }),
  );

  const petalCount = isMobile ? 75 : 130;
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petals: FallingItem[] = [];
  for (let i = 0; i < petalCount; i++) {
    petals.push({
      x: (Math.random() - 0.5) * 10.5,
      y: -1.2 + Math.random() * 6.5,
      z: (Math.random() - 0.5) * 7.0,
      vx: (Math.random() - 0.5) * 0.24,
      vy: -(0.32 + Math.random() * 0.26),
      vz: (Math.random() - 0.5) * 0.2,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      scale: 0.85 + Math.random() * 0.65,
    });
  }
  petalInst.frustumCulled = false;
  group.add(petalInst);

  // Floating Decorative Ribbon Streamers & Gold/Pink/White Confetti
  const confettiGeo = track(new THREE.PlaneGeometry(0.08, 0.22));
  const confettiMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf4cf84,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  const confettiCount = isMobile ? 55 : 96;
  const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
  const confettiItems: FallingItem[] = [];
  const cColor = new THREE.Color();
  const cPalette = [0xf7d68d, 0xff8ab6, 0xfff8f2, 0xd8a8ff];
  for (let i = 0; i < confettiCount; i++) {
    confettiItems.push({
      x: (Math.random() - 0.5) * 10,
      y: -1.0 + Math.random() * 6.5,
      z: (Math.random() - 0.5) * 6.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -(0.28 + Math.random() * 0.24),
      vz: (Math.random() - 0.5) * 0.22,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      scale: 0.75 + Math.random() * 0.65,
    });
    cColor.setHex(cPalette[i % cPalette.length]!);
    confettiInst.setColorAt(i, cColor);
  }
  if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;
  confettiInst.frustumCulled = false;
  group.add(confettiInst);

  // Golden Magical Rising Sparkles
  const sparkCount = isMobile ? 120 : 220;
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 11.5;
    sparkPos[i * 3 + 1] = -1.5 + Math.random() * 6.4;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 8.5;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = track(
    new THREE.PointsMaterial({
      size: 0.17,
      map: glowTex,
      color: 0xffe6a6,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  let revealStarted = false;
  let revealElapsed = 0;

  const startRevealSequence = () => {
    revealStarted = true;
    revealElapsed = 0;
  };

  const getRevealState = () => ({
    elapsed: revealElapsed,
    complete: revealStarted && revealElapsed >= REVEAL_TOTAL_SEC,
  });

  const update: BirthdayCelebrationStageHandle["update"] = (elapsed, delta) => {
    const dt = Math.min(delta, 0.05);
    if (revealStarted) {
      revealElapsed += dt;
    }
    const rTime = revealStarted ? revealElapsed : REVEAL_TOTAL_SEC + 1;

    skyMat.uniforms["uTime"]!.value = elapsed;
    moonHalo.scale.setScalar(9.5 + Math.sin(elapsed * 1.1) * 0.45);
    starMat.opacity = 0.72 + Math.sin(elapsed * 1.8) * 0.16;

    // Phase 1 (0.0s -> 1.45s): Large Floating Photo1 Portrait emerges with rotating frame hearts
    const portraitT = THREE.MathUtils.clamp(rTime / 1.45, 0, 1);
    const portraitEase = portraitT < 1 ? easeOutBack(portraitT) : 1;
    portraitWrap.visible = portraitT > 0.01;
    portraitWrap.scale.setScalar(Math.max(0.001, portraitEase));
    portraitWrap.position.y =
      0.92 - (1 - Math.min(1, portraitT)) * 0.45 + Math.sin(elapsed * 1.35) * 0.055;
    portraitWrap.rotation.y = 0.13 + Math.sin(elapsed * 0.8) * 0.04;
    portraitHaloMat.opacity =
      (0.76 + Math.sin(elapsed * 2.4) * 0.14) * Math.min(1, portraitT * 1.25);
    stageRoseLight.intensity = 3.8 * Math.min(1, portraitT * 1.2);
    stageLavenderLight.intensity = 3.0 * Math.min(1, portraitT * 1.15);

    for (let i = 0; i < frameHearts.length; i++) {
      const fh = frameHearts[i]!;
      const a = fh.angle + elapsed * 0.45;
      fh.mesh.position.set(
        Math.cos(a) * fh.radiusX,
        Math.sin(a) * fh.radiusY,
        0.16 + Math.sin(elapsed * 2.2 + i) * 0.08,
      );
      fh.mesh.rotation.y = elapsed * 1.2 + i;
      fh.mesh.scale.setScalar(
        Math.max(0.01, portraitT) * (0.85 + Math.sin(elapsed * 3 + i) * 0.15),
      );
    }

    // Phase 2 (0.65s -> 2.15s): Grand Floral Arch, Birthday Lettering, Fairy Lights & Pathway Hearts
    const archT = THREE.MathUtils.smoothstep(rTime, 0.65, 2.05);
    archGroup.visible = archT > 0.01;
    archGroup.scale.set(1, Math.max(0.01, archT), 1);

    const gardenT = THREE.MathUtils.smoothstep(rTime, 0.5, 2.1);
    gardenGroup.visible = gardenT > 0.01;
    gardenGroup.scale.setScalar(Math.max(0.01, gardenT));

    for (let i = 0; i < fairyBulbs.length; i++) {
      const bulbStart = 0.95 + (i / fairyBulbs.length) * 0.9;
      const bulbT = THREE.MathUtils.smoothstep(rTime, bulbStart, bulbStart + 0.35);
      const s = (0.88 + Math.sin(elapsed * 3.5 + i * 0.7) * 0.2) * bulbT;
      fairyBulbs[i]!.scale.setScalar(Math.max(0.001, s));
      fairyBulbs[i]!.visible = bulbT > 0.02;
    }

    for (let i = 0; i < hangingHeartLights.length; i++) {
      const h = hangingHeartLights[i]!;
      h.rotation.y = Math.sin(elapsed * 1.4 + i) * 0.35;
      h.scale.setScalar((0.92 + Math.sin(elapsed * 2.6 + i) * 0.1) * archT);
    }
    for (let i = 0; i < pathLanterns.length; i++) {
      pathLanterns[i]!.scale.setScalar((0.72 + Math.sin(elapsed * 2.8 + i * 0.6) * 0.1) * gardenT);
      pathLanterns[i]!.rotation.y = elapsed * 0.6 + i;
    }

    // Phase 3 (1.25s -> 2.95s): Birthday Table, Cake, Candles & Gift Boxes rise cleanly
    const tableT = THREE.MathUtils.clamp((rTime - 1.25) / 0.95, 0, 1);
    const tableEase = tableT < 1 ? easeOutBack(tableT) : 1;
    tableAndCakeGroup.visible = tableT > 0.01;
    tableAndCakeGroup.scale.setScalar(Math.max(0.001, tableEase));
    tableAndCakeGroup.position.y = -1.4 - (1 - Math.min(1, tableT)) * 0.45;

    for (let i = 0; i < giftBoxes.length; i++) {
      const gStart = 1.6 + i * 0.14;
      const gT = THREE.MathUtils.clamp((rTime - gStart) / 0.65, 0, 1);
      const gEase = gT < 1 ? easeOutBack(gT) : 1;
      giftBoxes[i]!.visible = gT > 0.01;
      giftBoxes[i]!.scale.setScalar(Math.max(0.001, gEase));
    }

    let litFlames = 0;
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i]!;
      const flameStart = 1.95 + i * 0.12;
      const flameAppear = THREE.MathUtils.smoothstep(rTime, flameStart, flameStart + 0.25);
      if (flameAppear > 0.05) litFlames += flameAppear;
      const flicker = 0.88 + Math.sin(elapsed * 14 + f.phase) * 0.16;
      f.mesh.visible = flameAppear > 0.02;
      f.halo.visible = flameAppear > 0.02;
      f.mesh.scale.set(flameAppear, flicker * flameAppear, flameAppear);
      f.mesh.rotation.z = Math.sin(elapsed * 9 + f.phase) * 0.08;
      f.halo.scale.setScalar((0.26 + Math.sin(elapsed * 12 + f.phase) * 0.04) * flameAppear);
    }
    cakeWarmLight.intensity =
      (3.4 + Math.sin(elapsed * 11) * 0.35) * (litFlames / Math.max(1, flames.length));

    // Phase 4 (2.0s -> 3.8s): Balloons & Orbiting 3D Garden Hearts float into place
    for (let i = 0; i < balloons.length; i++) {
      const b = balloons[i]!;
      const bStart = 1.95 + (i / balloons.length) * 1.0;
      const bT = THREE.MathUtils.smoothstep(rTime, bStart, bStart + 0.65);
      const targetScale = (b.group.userData["targetScale"] as number | undefined) ?? 1;
      b.group.visible = bT > 0.01;
      b.group.scale.setScalar(Math.max(0.001, targetScale * bT));
      b.group.position.y =
        b.baseY - (1 - bT) * 1.45 + Math.sin(elapsed * b.bobSpeed + b.phase) * b.bobAmp;
      b.group.rotation.z = Math.sin(elapsed * 0.9 + b.phase) * 0.055;
      b.group.rotation.y = elapsed * 0.25 + b.phase;
    }

    for (let i = 0; i < orbitingHearts.length; i++) {
      const oh = orbitingHearts[i]!;
      const hStart = 2.25 + i * 0.11;
      const hT = THREE.MathUtils.smoothstep(rTime, hStart, hStart + 0.55);
      const a = elapsed * 0.32 + oh.phase;
      oh.mesh.visible = hT > 0.01;
      oh.mesh.scale.setScalar(Math.max(0.001, hT));
      oh.mesh.position.set(
        Math.cos(a) * oh.radius,
        oh.y + Math.sin(elapsed * 1.6 + oh.phase) * 0.22,
        Math.sin(a) * (oh.radius * 0.55) - 0.35,
      );
      oh.mesh.rotation.y = a + Math.PI * 0.5;
    }

    // Falling celebratory rose petals, decorative ribbons/confetti & twinkling sparkles
    const showerT = THREE.MathUtils.smoothstep(rTime, 1.75, 3.4);
    petalMat.opacity = showerT;
    petalMat.transparent = showerT < 0.99;
    confettiMat.opacity = showerT * 0.92;
    confettiMat.transparent = true;
    sparkMat.opacity = 0.88 * THREE.MathUtils.smoothstep(rTime, 0.35, 1.8);

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i]!;
      p.x += (p.vx + Math.sin(elapsed * 1.4 + i) * 0.2) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(elapsed * 1.1 + i) * 0.14) * dt;
      p.rx += dt * 1.3;
      p.ry += dt * 1.7;
      if (p.y < -1.52) {
        p.y = 4.9 + Math.random() * 1.5;
        p.x = (Math.random() - 0.5) * 10.5;
        p.z = (Math.random() - 0.5) * 7.0;
      }
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.setScalar(p.scale * showerT);
      _dummy.updateMatrix();
      petalInst.setMatrixAt(i, _dummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < confettiItems.length; i++) {
      const c = confettiItems[i]!;
      c.x += (c.vx + Math.cos(elapsed * 1.9 + i) * 0.24) * dt;
      c.y += c.vy * dt;
      c.z += (c.vz + Math.sin(elapsed * 1.5 + i) * 0.16) * dt;
      c.rx += dt * 2.4;
      c.ry += dt * 2.8;
      c.rz += dt * 1.6;
      if (c.y < -1.5) {
        c.y = 5.2 + Math.random() * 1.4;
        c.x = (Math.random() - 0.5) * 10;
        c.z = (Math.random() - 0.5) * 6.5;
      }
      _dummy.position.set(c.x, c.y, c.z);
      _dummy.rotation.set(c.rx, c.ry, c.rz);
      _dummy.scale.setScalar(c.scale * showerT);
      _dummy.updateMatrix();
      confettiInst.setMatrixAt(i, _dummy.matrix);
    }
    confettiInst.instanceMatrix.needsUpdate = true;

    const attr = sparkGeo.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      const sy = attr.getY(i) + dt * 0.28;
      attr.setY(i, sy > 4.9 ? -1.45 : sy);
    }
    attr.needsUpdate = true;
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, startRevealSequence, getRevealState, update, dispose };
}
