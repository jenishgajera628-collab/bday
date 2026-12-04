import * as THREE from "three";

import { createParticleGlowTexture, loadStandalonePortraitTexture } from "./textures";

export interface BirthdayCelebrationStageHandle {
  group: THREE.Group;
  startRevealSequence: () => void;
  getRevealState: () => { elapsed: number; complete: boolean };
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

const REVEAL_TOTAL_SEC = 3.8;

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

type BalloonAgent = {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  bobSpeed: number;
  bobAmp: number;
  phase: number;
};

type PetalItem = {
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

  // 1. Warm Champagne-Gold & Burgundy Stage Materials
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1d28a,
      metalness: 0.88,
      roughness: 0.2,
      clearcoat: 0.5,
      clearcoatRoughness: 0.14,
    }),
  );
  const marbleFloorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x260f1d,
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    }),
  );
  const roseVelvetMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x691d3b,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  // Stage Dais & Gold Rim
  const stageDisk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.4, 4.75, 0.34, 48)),
    marbleFloorMat,
  );
  stageDisk.position.set(0, -1.62, 0);
  stageDisk.receiveShadow = true;
  group.add(stageDisk);

  const stageGoldRim = new THREE.Mesh(track(new THREE.TorusGeometry(4.45, 0.055, 14, 64)), goldMat);
  stageGoldRim.rotation.x = Math.PI / 2;
  stageGoldRim.position.set(0, -1.45, 0);
  group.add(stageGoldRim);

  const stageRunner = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.6, 2.75, 0.06, 40)),
    roseVelvetMat,
  );
  stageRunner.position.set(0, -1.43, 0);
  stageRunner.receiveShadow = true;
  group.add(stageRunner);

  // Grand Champagne-Gold Celebration Archway behind Portrait & Cake
  const archGroup = new THREE.Group();
  archGroup.position.set(0, -1.42, -1.55);
  group.add(archGroup);

  const archCurve = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.95, 0.085, 16, 48, Math.PI)),
    goldMat,
  );
  archCurve.position.set(0, 2.45, 0);
  archCurve.castShadow = true;
  archGroup.add(archCurve);

  const pillarGeo = track(new THREE.CylinderGeometry(0.085, 0.105, 2.5, 14));
  pillarGeo.translate(0, 1.25, 0);
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(pillarGeo, goldMat);
    pillar.position.set(side * 2.95, 0, 0);
    pillar.castShadow = true;
    archGroup.add(pillar);
  }

  // Soft Fairy-Light Pearls along the Gold Arch
  const fairyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd27d,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    }),
  );
  const fairyBulbGeo = track(new THREE.SphereGeometry(0.055, 10, 8));
  const fairyBulbs: THREE.Mesh[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    const bulb = new THREE.Mesh(fairyBulbGeo, fairyMat);
    bulb.position.set(Math.cos(a) * 2.95, 2.45 + Math.sin(a) * 2.95, 0.08);
    archGroup.add(bulb);
    fairyBulbs.push(bulb);
  }

  // 2. LARGE FLOATING 3D GLOWING PORTRAIT FRAME (Reused Yuku Welcome-Page Photo: photo1)
  const portraitWrap = new THREE.Group();
  portraitWrap.position.set(-1.15, 0.78, 0.35);
  portraitWrap.rotation.y = 0.16;
  group.add(portraitWrap);

  const frameW = 1.92;
  const frameH = 2.42;
  const goldBezelShape = createRoundedRectShape(frameW + 0.22, frameH + 0.22, 0.14);
  const goldBezelGeo = track(
    new THREE.ExtrudeGeometry(goldBezelShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    }),
  );
  goldBezelGeo.center();
  const goldBezelMesh = new THREE.Mesh(goldBezelGeo, goldMat);
  goldBezelMesh.castShadow = true;
  portraitWrap.add(goldBezelMesh);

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
    new THREE.MeshStandardMaterial({ color: 0xfff8ef, roughness: 0.42, metalness: 0.02 }),
  );
  const innerMatMesh = new THREE.Mesh(innerMatGeo, creamMatMat);
  innerMatMesh.position.z = 0.072;
  portraitWrap.add(innerMatMesh);

  const portraitFaceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.34,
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
  portraitFace.position.z = 0.098;
  portraitWrap.add(portraitFace);

  void loadStandalonePortraitTexture(yukuWelcomePhotoSrc, maxAnisotropy, {
    width: isMobile ? 512 : 768,
    height: isMobile ? 645 : 968,
    focalY: 0.28,
  }).then((tex) => {
    track(tex);
    portraitFaceMat.map = tex;
    portraitFaceMat.needsUpdate = true;
  });

  const portraitHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8fbd,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const portraitHalo = new THREE.Sprite(portraitHaloMat);
  portraitHalo.position.z = -0.18;
  portraitHalo.scale.set(4.1, 4.6, 1);
  portraitWrap.add(portraitHalo);

  // 3. TIERED 3D BIRTHDAY CAKE WITH GLOWING FLICKERING CANDLES
  const cakeGroup = new THREE.Group();
  cakeGroup.position.set(1.26, -1.28, 0.58);
  group.add(cakeGroup);

  const standPedestal = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.16, 0.28, 0.36, 20)),
    goldMat,
  );
  standPedestal.position.y = 0.18;
  standPedestal.castShadow = true;
  const standPlate = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.95, 0.9, 0.07, 32)),
    goldMat,
  );
  standPlate.position.y = 0.39;
  standPlate.castShadow = true;
  standPlate.receiveShadow = true;
  cakeGroup.add(standPedestal, standPlate);

  const cakeCreamMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff0e6,
      roughness: 0.42,
      clearcoat: 0.22,
    }),
  );
  const pinkIcingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff85ac,
      roughness: 0.32,
      clearcoat: 0.45,
    }),
  );

  // Tier 1 (Bottom)
  const tier1 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.76, 0.78, 0.46, 32)),
    cakeCreamMat,
  );
  tier1.position.y = 0.65;
  tier1.castShadow = true;
  const tier1Ribbon = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.77, 0.032, 10, 36)),
    pinkIcingMat,
  );
  tier1Ribbon.rotation.x = Math.PI / 2;
  tier1Ribbon.position.y = 0.45;
  cakeGroup.add(tier1, tier1Ribbon);

  // Tier 2 (Middle)
  const tier2 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.55, 0.57, 0.42, 28)),
    pinkIcingMat,
  );
  tier2.position.y = 1.09;
  tier2.castShadow = true;
  const tier2Trim = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.026, 10, 32)), goldMat);
  tier2Trim.rotation.x = Math.PI / 2;
  tier2Trim.position.y = 0.9;
  cakeGroup.add(tier2, tier2Trim);

  // Tier 3 (Top)
  const tier3 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.36, 0.38, 0.34, 24)),
    cakeCreamMat,
  );
  tier3.position.y = 1.47;
  tier3.castShadow = true;
  cakeGroup.add(tier3);

  // 7 Glowing Candles + Animated Flames
  const candleStickGeo = track(new THREE.CylinderGeometry(0.018, 0.02, 0.24, 10));
  const candleMat = track(new THREE.MeshStandardMaterial({ color: 0xffb3c8, roughness: 0.35 }));
  const flameGeo = track(new THREE.ConeGeometry(0.028, 0.085, 10));
  flameGeo.translate(0, 0.042, 0);
  const flameMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffdf7e,
    }),
  );
  const flames: Array<{ mesh: THREE.Mesh; halo: THREE.Sprite; phase: number }> = [];

  for (let i = 0; i < 7; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const radius = i === 0 ? 0 : 0.22;
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;

    const candle = new THREE.Mesh(candleStickGeo, candleMat);
    candle.position.set(cx, 1.76, cz);
    cakeGroup.add(candle);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(cx, 1.88, cz);
    cakeGroup.add(flame);

    const fHalo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffc864,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    fHalo.scale.set(0.28, 0.34, 1);
    fHalo.position.set(cx, 1.93, cz);
    cakeGroup.add(fHalo);

    flames.push({ mesh: flame, halo: fHalo, phase: i * 1.1 });
  }

  const cakeWarmLight = new THREE.PointLight(0xffcb78, 3.2, 10, 1.7);
  cakeWarmLight.position.set(1.22, 0.72, 0.7);
  group.add(cakeWarmLight);

  const stageRoseLight = new THREE.PointLight(0xff7aa8, 3.6, 15, 1.6);
  stageRoseLight.position.set(-1.35, 1.4, 2.2);
  group.add(stageRoseLight);

  // 4. SHINY 3D FLOATING METALLIC & BLUSH BALLOONS
  const balloonColors = [0xff6b9d, 0xf2c878, 0xffacc5, 0xf9e2d2, 0xd94b78];
  const balloonMats = balloonColors.map((hex) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        metalness: 0.35,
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
    [-3.3, 1.25, -0.55],
    [-2.85, 2.15, -1.2],
    [-3.7, 0.25, 0.35],
    [3.15, 1.45, -0.45],
    [2.75, 2.3, -1.15],
    [3.6, 0.35, 0.45],
    [-2.05, 2.85, -1.55],
    [1.95, 2.9, -1.45],
    [0.1, 3.2, -1.95],
    [-0.95, 2.95, -1.85],
    [3.85, 1.95, -0.9],
    [-3.9, 2.0, -0.95],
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

    const scale = 0.85 + (i % 3) * 0.14;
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
      bobAmp: 0.14 + (i % 3) * 0.04,
      phase: i * 0.92,
    });
  });

  // 5. FLOATING GLOWING 3D HEARTS
  const miniHeartGeo = track(createHeartGeometry(0.42));
  const heartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff4982,
      emissive: 0xff2968,
      emissiveIntensity: 0.9,
      roughness: 0.16,
      clearcoat: 1.0,
    }),
  );
  const orbitingHearts: Array<{ mesh: THREE.Mesh; radius: number; y: number; phase: number }> = [];
  for (let i = 0; i < 8; i++) {
    const hMesh = new THREE.Mesh(miniHeartGeo, heartMat);
    group.add(hMesh);
    orbitingHearts.push({
      mesh: hMesh,
      radius: 3.1 + (i % 3) * 0.45,
      y: -0.4 + (i % 4) * 0.72,
      phase: (i * Math.PI * 2) / 8,
    });
  }

  // 6. FALLING ROSE PETALS & GOLDEN SPARKLES
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, -0.055);
  petalShape.bezierCurveTo(0.055, -0.02, 0.065, 0.055, 0, 0.075);
  petalShape.bezierCurveTo(-0.065, 0.055, -0.055, -0.02, 0, -0.055);
  const petalGeo = track(new THREE.ShapeGeometry(petalShape, 6));
  const petalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff93b4,
      emissive: 0xff4978,
      emissiveIntensity: 0.22,
      roughness: 0.45,
      side: THREE.DoubleSide,
    }),
  );

  const petalCount = isMobile ? 70 : 120;
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petals: PetalItem[] = [];
  for (let i = 0; i < petalCount; i++) {
    petals.push({
      x: (Math.random() - 0.5) * 9,
      y: -1.2 + Math.random() * 6,
      z: (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.35 + Math.random() * 0.28),
      vz: (Math.random() - 0.5) * 0.22,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      scale: 0.85 + Math.random() * 0.65,
    });
  }
  petalInst.frustumCulled = false;
  group.add(petalInst);

  const sparkCount = isMobile ? 100 : 180;
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 10;
    sparkPos[i * 3 + 1] = -1.4 + Math.random() * 5.8;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 7;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = track(
    new THREE.PointsMaterial({
      size: 0.16,
      map: glowTex,
      color: 0xffe49c,
      transparent: true,
      opacity: 0.85,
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

    // Gradual Phase 1 (0.0s -> 1.4s): Large Floating Photo1 Portrait emerges first
    const portraitT = THREE.MathUtils.clamp(rTime / 1.4, 0, 1);
    const portraitEase = portraitT < 1 ? easeOutBack(portraitT) : 1;
    portraitWrap.visible = portraitT > 0.01;
    portraitWrap.scale.setScalar(Math.max(0.001, portraitEase));
    portraitWrap.position.y =
      0.78 - (1 - Math.min(1, portraitT)) * 0.45 + Math.sin(elapsed * 1.4) * 0.045;
    portraitHaloMat.opacity =
      (0.72 + Math.sin(elapsed * 2.6) * 0.14) * Math.min(1, portraitT * 1.25);
    stageRoseLight.intensity = 3.6 * Math.min(1, portraitT * 1.2);

    // Gradual Phase 2 (0.75s -> 2.05s): Champagne-gold Arch & Fairy Lights
    const archT = THREE.MathUtils.smoothstep(rTime, 0.75, 2.05);
    archGroup.visible = archT > 0.01;
    archGroup.scale.set(1, Math.max(0.01, archT), 1);
    for (let i = 0; i < fairyBulbs.length; i++) {
      const bulbStart = 1.05 + (i / fairyBulbs.length) * 0.85;
      const bulbT = THREE.MathUtils.smoothstep(rTime, bulbStart, bulbStart + 0.35);
      const s = (0.88 + Math.sin(elapsed * 3.5 + i * 0.7) * 0.18) * bulbT;
      fairyBulbs[i]!.scale.setScalar(Math.max(0.001, s));
      fairyBulbs[i]!.visible = bulbT > 0.02;
    }

    // Gradual Phase 3 (1.35s -> 2.85s): Birthday Cake rises + 7 Candles ignite sequentially
    const cakeT = THREE.MathUtils.clamp((rTime - 1.35) / 0.95, 0, 1);
    const cakeEase = cakeT < 1 ? easeOutBack(cakeT) : 1;
    cakeGroup.visible = cakeT > 0.01;
    cakeGroup.scale.setScalar(Math.max(0.001, cakeEase));
    cakeGroup.position.y = -1.28 - (1 - Math.min(1, cakeT)) * 0.45;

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
      f.halo.scale.setScalar((0.28 + Math.sin(elapsed * 12 + f.phase) * 0.04) * flameAppear);
    }
    cakeWarmLight.intensity =
      (3.0 + Math.sin(elapsed * 11) * 0.32) * (litFlames / Math.max(1, flames.length));

    // Gradual Phase 4 (2.0s -> 3.6s): Balloons & Orbiting 3D Hearts float into place
    for (let i = 0; i < balloons.length; i++) {
      const b = balloons[i]!;
      const bStart = 1.95 + (i / balloons.length) * 0.95;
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
      const hStart = 2.3 + i * 0.12;
      const hT = THREE.MathUtils.smoothstep(rTime, hStart, hStart + 0.55);
      const a = elapsed * 0.35 + oh.phase;
      oh.mesh.visible = hT > 0.01;
      oh.mesh.scale.setScalar(Math.max(0.001, hT));
      oh.mesh.position.set(
        Math.cos(a) * oh.radius,
        oh.y + Math.sin(elapsed * 1.6 + oh.phase) * 0.22,
        Math.sin(a) * (oh.radius * 0.55) - 0.3,
      );
      oh.mesh.rotation.y = a + Math.PI * 0.5;
    }

    // Falling celebratory rose petals & twinkling sparkles fade in softly
    const showerT = THREE.MathUtils.smoothstep(rTime, 1.75, 3.3);
    petalMat.opacity = showerT;
    petalMat.transparent = showerT < 0.99;
    sparkMat.opacity = 0.85 * THREE.MathUtils.smoothstep(rTime, 0.35, 1.8);

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i]!;
      p.x += (p.vx + Math.sin(elapsed * 1.4 + i) * 0.2) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(elapsed * 1.1 + i) * 0.14) * dt;
      p.rx += dt * 1.3;
      p.ry += dt * 1.7;
      if (p.y < -1.45) {
        p.y = 4.6 + Math.random() * 1.4;
        p.x = (Math.random() - 0.5) * 9;
        p.z = (Math.random() - 0.5) * 6;
      }
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.setScalar(p.scale * showerT);
      _dummy.updateMatrix();
      petalInst.setMatrixAt(i, _dummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    const attr = sparkGeo.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      const sy = attr.getY(i) + dt * 0.28;
      attr.setY(i, sy > 4.6 ? -1.4 : sy);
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
