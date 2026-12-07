import * as THREE from "three";

import {
  createContactShadowTexture,
  createDenimTexture,
  createKnitSweaterTexture,
  createParticleGlowTexture,
} from "./textures";

export type BoyExpression = "happy" | "smiling" | "surprised" | "excited" | "loving";
export type BoyGestureHint =
  "idle" | "ask" | "listen" | "yay" | "oops" | "pointToHead" | "extendHand" | "wave";
export type BoyPoseMode =
  | "walking"
  | "admiringFlowers"
  | "followingButterfly"
  | "holdingHandlebars"
  | "mounting"
  | "riding"
  | "dismounting"
  | "standing"
  | "handOnHeart";

export const TANDEM_BIKE_BOY_SEAT_X = -0.01;
export const TANDEM_BIKE_YUKU_SEAT_X = -0.6;
export const TANDEM_BIKE_STAND_BESIDE_X = 0.05;
export const TANDEM_BIKE_STAND_BESIDE_Z = 0.56;

export type BoyOutfitMode = "casual" | "blackSuit";

export interface BicycleBoyRig {
  root: THREE.Group;
  bicycleGroup: THREE.Group;
  boyGroup: THREE.Group;
  chestHeartGroup: THREE.Group;
  chestHeartWorldPos: (target: THREE.Vector3) => THREE.Vector3;
  headWorldPos: (target: THREE.Vector3) => THREE.Vector3;
  setOutfit: (outfit: BoyOutfitMode) => void;
  updateAnimation: (params: {
    elapsed: number;
    delta: number;
    bikePos: THREE.Vector3;
    bikeYaw: number;
    boyPos: THREE.Vector3;
    boyYaw: number;
    walkCycle: number;
    speed: number;
    mode: BoyPoseMode;
    mountT: number; // 0 beside bike -> 1 seated on saddle
    dismountT: number; // 0 seated -> 1 standing beside bike
    turnT: number; // 0..1 head/body expressiveness toward camera
    headYawOffset?: number;
    headPitchOffset?: number;
    breezeStrength?: number;
    expression: BoyExpression;
    heartPulseScale: number;
    talkingAmount?: number; // 0..1 syllable lip-sync mouth opening
    gestureHint?: BoyGestureHint;
  }) => void;
  dispose: () => void;
}

function createHeartExtrudeGeometry(scale = 1): THREE.ExtrudeGeometry {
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
    depth: 0.12 * scale,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.045 * scale,
    bevelThickness: 0.045 * scale,
  });
  geo.center();
  return geo;
}

export function createBicycleBoyRig(maxAnisotropy: number): BicycleBoyRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Dedicated soft contact shadows for boy & bicycle independently
  const shadowTex = track(createContactShadowTexture());
  const bikeShadowGeo = track(new THREE.PlaneGeometry(3.1, 1.12));
  bikeShadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    }),
  );
  const bikeShadow = new THREE.Mesh(bikeShadowGeo, shadowMat);
  bikeShadow.position.set(-0.08, 0.02, 0);

  const boyShadowGeo = track(new THREE.PlaneGeometry(1.12, 0.96));
  boyShadowGeo.rotateX(-Math.PI / 2);
  const boyShadow = new THREE.Mesh(boyShadowGeo, shadowMat);
  boyShadow.position.y = 0.02;

  // =========================================================================
  // 1. SEMI-REALISTIC VINTAGE TWO-PERSON TANDEM BICYCLE (Two Proper Seats!)
  // =========================================================================
  const bicycleGroup = new THREE.Group();
  bicycleGroup.add(bikeShadow);
  root.add(bicycleGroup);

  const bikePaintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b8ea5,
      metalness: 0.58,
      roughness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeef3f7,
      metalness: 0.94,
      roughness: 0.14,
    }),
  );
  const rubberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x242026,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );
  const leatherMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x8f4f32,
      roughness: 0.52,
      metalness: 0.05,
      clearcoat: 0.18,
    }),
  );
  const wickerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc99c6b,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );

  const wheelRadius = 0.38;
  const frontWheelX = 0.84;
  const rearWheelX = -0.98;

  const tireGeo = track(new THREE.TorusGeometry(wheelRadius, 0.042, 14, 36));
  const rimGeo = track(new THREE.TorusGeometry(wheelRadius - 0.036, 0.016, 12, 32));
  const hubGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 0.09, 14));
  hubGeo.rotateX(Math.PI / 2);
  const spokeGeo = track(new THREE.CylinderGeometry(0.0055, 0.0055, (wheelRadius - 0.04) * 2, 6));

  const buildWheel = (wx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelRadius, 0);

    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    pivot.add(tire, rim, hub);

    for (let i = 0; i < 8; i++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.z = (i * Math.PI) / 8;
      pivot.add(spoke);
    }
    bicycleGroup.add(pivot);
    return pivot;
  };

  const rearWheelPivot = buildWheel(rearWheelX);
  const frontWheelPivot = buildWheel(frontWheelX);

  const addTubeSegment = (
    parent: THREE.Object3D,
    p1: [number, number, number],
    p2: [number, number, number],
    radius: number,
    mat: THREE.Material,
  ) => {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const len = v1.distanceTo(v2);
    const geo = track(new THREE.CylinderGeometry(radius, radius, len, 12));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Extended Two-Person Tandem Frame Geometry
  // Rear stays -> Rear passenger seatpost (-0.49 -> -0.60)
  addTubeSegment(
    bicycleGroup,
    [rearWheelX, wheelRadius, 0.045],
    [-0.49, 0.36, 0.032],
    0.02,
    bikePaintMat,
  );
  addTubeSegment(
    bicycleGroup,
    [rearWheelX, wheelRadius, -0.045],
    [-0.49, 0.36, -0.032],
    0.02,
    bikePaintMat,
  );
  addTubeSegment(
    bicycleGroup,
    [rearWheelX, wheelRadius, 0.04],
    [-0.56, 0.76, 0.024],
    0.018,
    bikePaintMat,
  );
  addTubeSegment(
    bicycleGroup,
    [rearWheelX, wheelRadius, -0.04],
    [-0.56, 0.76, -0.024],
    0.018,
    bikePaintMat,
  );
  // Rear seat tube (for Yuku's saddle at -0.60, y=0.89)
  addTubeSegment(bicycleGroup, [-0.49, 0.36, 0], [-0.6, 0.86, 0], 0.024, bikePaintMat);
  // Tandem twin connecting tubes (between Boy's front seatpost & Yuku's rear seatpost)
  addTubeSegment(bicycleGroup, [-0.55, 0.74, 0], [0.04, 0.78, 0], 0.022, bikePaintMat);
  addTubeSegment(bicycleGroup, [-0.49, 0.36, 0], [0.14, 0.36, 0], 0.026, bikePaintMat);
  // Diagonal brace for extra tandem rigidity
  addTubeSegment(bicycleGroup, [-0.49, 0.39, 0], [0.04, 0.76, 0], 0.017, bikePaintMat);
  // Front seat tube (Boy's saddle at -0.01, y=0.93)
  addTubeSegment(bicycleGroup, [0.14, 0.36, 0], [-0.01, 0.9, 0], 0.024, bikePaintMat);
  // Front triangle -> head tube
  addTubeSegment(bicycleGroup, [0.04, 0.78, 0], [0.62, 0.84, 0], 0.022, bikePaintMat);
  addTubeSegment(bicycleGroup, [0.14, 0.36, 0], [0.64, 0.78, 0], 0.024, bikePaintMat);
  addTubeSegment(bicycleGroup, [0.6, 0.92, 0], [0.66, 0.72, 0], 0.026, bikePaintMat);

  // Sleek painted tandem chainguard & chainstay detail
  addTubeSegment(
    bicycleGroup,
    [rearWheelX, wheelRadius, 0.058],
    [0.14, 0.36, 0.058],
    0.012,
    chromeMat,
  );

  // Mudguards & headlamp
  const fenderGeo = track(
    new THREE.TorusGeometry(wheelRadius + 0.048, 0.024, 8, 22, Math.PI * 0.78),
  );
  const rearFender = new THREE.Mesh(fenderGeo, bikePaintMat);
  rearFender.position.set(rearWheelX, wheelRadius, 0);
  rearFender.rotation.z = Math.PI * 0.14;
  const frontFender = new THREE.Mesh(fenderGeo, bikePaintMat);
  frontFender.position.set(frontWheelX, wheelRadius, 0);
  frontFender.rotation.z = Math.PI * 0.08;
  bicycleGroup.add(rearFender, frontFender);

  // Cute glowing heart tail charm on rear mudguard
  const tailHeartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff5e93,
      emissive: 0xff2f70,
      emissiveIntensity: 0.7,
      roughness: 0.22,
      clearcoat: 0.8,
    }),
  );
  const tailHeartGeo = track(createHeartExtrudeGeometry(0.14));
  tailHeartGeo.rotateY(Math.PI / 2);
  const tailHeart = new THREE.Mesh(tailHeartGeo, tailHeartMat);
  tailHeart.position.set(rearWheelX - 0.43, wheelRadius + 0.14, 0);
  bicycleGroup.add(tailHeart);

  const headlamp = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.042, 0.032, 0.065, 14)),
    chromeMat,
  );
  headlamp.rotation.z = Math.PI / 2;
  headlamp.position.set(0.69, 0.84, 0);
  const lampLens = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.038, 12, 10)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d4,
        emissive: 0xffd592,
        emissiveIntensity: 0.4,
        roughness: 0.15,
      }),
    ),
  );
  lampLens.position.set(0.72, 0.84, 0);
  bicycleGroup.add(headlamp, lampLens);

  // Front fork + Front Handlebars (Boy's Steering)
  addTubeSegment(
    bicycleGroup,
    [0.66, 0.74, 0.042],
    [frontWheelX, wheelRadius, 0.042],
    0.018,
    bikePaintMat,
  );
  addTubeSegment(
    bicycleGroup,
    [0.66, 0.74, -0.042],
    [frontWheelX, wheelRadius, -0.042],
    0.018,
    bikePaintMat,
  );
  addTubeSegment(bicycleGroup, [0.6, 0.9, 0], [0.56, 1.09, 0], 0.018, chromeMat);
  addTubeSegment(bicycleGroup, [0.56, 1.09, -0.22], [0.56, 1.09, 0.22], 0.016, chromeMat);
  addTubeSegment(bicycleGroup, [0.56, 1.09, -0.24], [0.56, 1.09, -0.15], 0.022, leatherMat);
  addTubeSegment(bicycleGroup, [0.56, 1.09, 0.15], [0.56, 1.09, 0.24], 0.022, leatherMat);

  // Brass Bell on Front Handlebar
  const bellDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.024, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    chromeMat,
  );
  bellDome.position.set(0.57, 1.115, 0.11);
  bicycleGroup.add(bellDome);

  // Kickstand tilted down when parked or stopped
  const kickstand = addTubeSegment(
    bicycleGroup,
    [-0.22, 0.36, -0.05],
    [-0.32, 0.04, -0.2],
    0.012,
    chromeMat,
  );

  // Seat 1 (Front Rider Saddle for Boy)
  const saddleGeo = track(new THREE.SphereGeometry(0.11, 16, 12));
  saddleGeo.scale(1.38, 0.4, 0.88);
  const saddle = new THREE.Mesh(saddleGeo, leatherMat);
  saddle.position.set(TANDEM_BIKE_BOY_SEAT_X, 0.93, 0);
  saddle.castShadow = true;
  bicycleGroup.add(saddle);

  // Seat 2 (Comfortable Cushioned Rear Passenger Saddle + Curved Backrest + Grab Bar for Yuku!)
  const yukuSaddleGeo = track(new THREE.SphereGeometry(0.115, 16, 12));
  yukuSaddleGeo.scale(1.48, 0.44, 1.04);
  const yukuSaddle = new THREE.Mesh(yukuSaddleGeo, leatherMat);
  yukuSaddle.position.set(TANDEM_BIKE_YUKU_SEAT_X, 0.89, 0);
  yukuSaddle.castShadow = true;
  bicycleGroup.add(yukuSaddle);

  // Cozy curved backrest support behind Yuku's saddle
  addTubeSegment(bicycleGroup, [-0.63, 0.87, 0.085], [-0.74, 1.01, 0.085], 0.012, chromeMat);
  addTubeSegment(bicycleGroup, [-0.63, 0.87, -0.085], [-0.74, 1.01, -0.085], 0.012, chromeMat);
  const backrestPad = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.036, 0.14, 6, 10)),
    leatherMat,
  );
  backrestPad.rotation.x = Math.PI / 2;
  backrestPad.position.set(-0.75, 1.02, 0);
  backrestPad.castShadow = true;
  bicycleGroup.add(backrestPad);

  // Rear passenger grab handlebars behind Boy's seatpost for Yuku's hands
  addTubeSegment(bicycleGroup, [-0.03, 0.85, 0], [-0.25, 1.02, 0], 0.015, chromeMat);
  addTubeSegment(bicycleGroup, [-0.25, 1.02, -0.19], [-0.25, 1.02, 0.19], 0.014, chromeMat);
  addTubeSegment(bicycleGroup, [-0.25, 1.02, -0.21], [-0.25, 1.02, -0.12], 0.02, leatherMat);
  addTubeSegment(bicycleGroup, [-0.25, 1.02, 0.12], [-0.25, 1.02, 0.21], 0.02, leatherMat);

  // Rear passenger footrest bar & rubber pads for Yuku's feet
  addTubeSegment(bicycleGroup, [-0.49, 0.48, -0.17], [-0.49, 0.48, 0.17], 0.012, chromeMat);
  addTubeSegment(bicycleGroup, [-0.49, 0.48, -0.18], [-0.49, 0.48, -0.11], 0.02, rubberMat);
  addTubeSegment(bicycleGroup, [-0.49, 0.48, 0.11], [-0.49, 0.48, 0.18], 0.02, rubberMat);

  // Wicker front basket with fresh flowers
  const basketGroup = new THREE.Group();
  basketGroup.position.set(0.75, 0.89, 0);
  const basketMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.145, 0.115, 0.19, 16)),
    wickerMat,
  );
  basketMesh.castShadow = true;
  basketGroup.add(basketMesh);
  const basketBloomGeo = track(new THREE.DodecahedronGeometry(0.055, 1));
  const basketFlowerColors = [0xff8fab, 0xffd6e0, 0xffe599, 0xff758f, 0xf7b2d9];
  for (let i = 0; i < 6; i++) {
    const fMat = track(
      new THREE.MeshStandardMaterial({
        color: basketFlowerColors[i % basketFlowerColors.length]!,
        roughness: 0.42,
      }),
    );
    const fMesh = new THREE.Mesh(basketBloomGeo, fMat);
    const a = (i * Math.PI * 2) / 6;
    fMesh.position.set(Math.cos(a) * 0.065, 0.11 + (i % 2) * 0.03, Math.sin(a) * 0.065);
    basketGroup.add(fMesh);
  }
  bicycleGroup.add(basketGroup);

  // Front Crank & orbiting level pedals (aligned with Boy's front saddle)
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0.14, 0.36, 0);
  const chainring = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 18)),
    chromeMat,
  );
  chainring.rotation.x = Math.PI / 2;
  crankPivot.add(chainring);

  const pedalGeo = track(new THREE.BoxGeometry(0.09, 0.025, 0.06));
  const crankArmGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8));

  const rightCrankArm = new THREE.Mesh(crankArmGeo, chromeMat);
  rightCrankArm.position.set(0.08, 0, 0.085);
  rightCrankArm.rotation.z = Math.PI / 2;
  const rightPedalPivot = new THREE.Group();
  rightPedalPivot.position.set(0.16, 0, 0.11);
  rightPedalPivot.add(new THREE.Mesh(pedalGeo, rubberMat));

  const leftCrankArm = new THREE.Mesh(crankArmGeo, chromeMat);
  leftCrankArm.position.set(-0.08, 0, -0.085);
  leftCrankArm.rotation.z = Math.PI / 2;
  const leftPedalPivot = new THREE.Group();
  leftPedalPivot.position.set(-0.16, 0, -0.11);
  leftPedalPivot.add(new THREE.Mesh(pedalGeo, rubberMat));

  crankPivot.add(rightCrankArm, rightPedalPivot, leftCrankArm, leftPedalPivot);
  bicycleGroup.add(crankPivot);

  // =========================================================================
  // 2. SEMI-REALISTIC 3D CHARACTER (Matched faithfully to User's Uploaded Photo)
  //    - Refined natural animated film proportions (~5.8 heads tall feel)
  //    - Warm golden-wheat Indian skin tone (0xd29b72) with subtle soft SSS sheen
  //    - Sculpted oval jaw, cheekbones, nose bridge, nostril wings & brow ridge
  //    - Thick wavy jet-black hair swept naturally across forehead + tapered nape
  //    - Glossy cornea eyes with deep dark brown irises + signature neat mustache
  //    - White baseball tee + crimson-red 3/4 raglan sleeves + blue jeans + white sneakers
  // =========================================================================
  const boyGroup = new THREE.Group();
  boyGroup.add(boyShadow);
  root.add(boyGroup);

  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd29b72,
      roughness: 0.5,
      metalness: 0.02,
      clearcoat: 0.06,
      clearcoatRoughness: 0.65,
    }),
  );
  const cheekBlushMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc66b56,
      roughness: 0.68,
      transparent: true,
      opacity: 0.2,
    }),
  );
  const hairMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x151315,
      roughness: 0.58,
      metalness: 0.08,
      clearcoat: 0.15,
      clearcoatRoughness: 0.45,
    }),
  );
  const mustacheMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x191515,
      roughness: 0.66,
      metalness: 0.04,
    }),
  );
  const teeWhiteTex = track(createKnitSweaterTexture(maxAnisotropy));
  const teeWhiteMat = track(
    new THREE.MeshStandardMaterial({
      map: teeWhiteTex,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const raglanRedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb92b3a,
      roughness: 0.7,
      metalness: 0.03,
    }),
  );
  const denimTex = track(createDenimTexture(maxAnisotropy));
  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      map: denimTex,
      roughness: 0.82,
      metalness: 0.03,
    }),
  );
  const sneakerMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7f7f7,
      roughness: 0.42,
      clearcoat: 0.22,
    }),
  );
  const sneakerSoleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd6dadf,
      roughness: 0.65,
    }),
  );
  const shoeDressMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0d0e14,
      roughness: 0.18,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );
  const shoeDressSoleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e1614,
      roughness: 0.45,
    }),
  );
  const suitBlackMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x14151c,
      roughness: 0.58,
      metalness: 0.08,
      clearcoat: 0.08,
      clearcoatRoughness: 0.65,
    }),
  );
  const suitSatinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e202b,
      roughness: 0.24,
      metalness: 0.18,
      clearcoat: 0.5,
      clearcoatRoughness: 0.22,
    }),
  );
  const suitTrouserMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x121319,
      roughness: 0.68,
      metalness: 0.05,
    }),
  );
  const formalShirtMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbf9f6,
      roughness: 0.48,
      metalness: 0.02,
    }),
  );
  const suitGoldBtnMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeac57d,
      roughness: 0.22,
      metalness: 0.85,
      clearcoat: 0.5,
    }),
  );
  const pocketSquareMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf9cbd8,
      roughness: 0.5,
    }),
  );

  // Body Root Offset (allows smooth sit-to-stand height)
  const bodyRoot = new THREE.Group();
  boyGroup.add(bodyRoot);

  // Hips / Pelvis
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 0.77, 0);
  bodyRoot.add(hipsGroup);

  const pelvisMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.148, 18, 14)), pantsMat);
  pelvisMesh.scale.set(0.88, 0.76, 1.02);
  pelvisMesh.castShadow = true;
  hipsGroup.add(pelvisMesh);

  // Torso (Fitted semi-realistic athletic baseball tee silhouette)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.06, 0);
  hipsGroup.add(torsoPivot);

  const chestMesh = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.152, 0.29, 10, 18)),
    teeWhiteMat,
  );
  chestMesh.position.set(0, 0.24, 0);
  chestMesh.scale.set(0.86, 1.02, 1.12);
  chestMesh.castShadow = true;
  torsoPivot.add(chestMesh);

  // Subtle shoulder taper & tee hem flair
  const teeHem = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.155, 0.166, 0.08, 18, 1, true)),
    teeWhiteMat,
  );
  teeHem.position.set(0, 0.045, 0);
  teeHem.scale.set(0.86, 1, 1.12);
  torsoPivot.add(teeHem);

  // Crimson raglan crew-neck trim & shoulder seams
  const collarRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.088, 0.02, 12, 24)),
    raglanRedMat,
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0.008, 0.46, 0);
  torsoPivot.add(collarRing);

  const raglanCaps: THREE.Mesh[] = [];
  const raglanCapGeo = track(new THREE.SphereGeometry(0.084, 16, 14));
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(raglanCapGeo, raglanRedMat);
    cap.position.set(0, 0.375, s * 0.145);
    cap.scale.set(1.04, 0.94, 0.85);
    cap.castShadow = true;
    torsoPivot.add(cap);
    raglanCaps.push(cap);
  }

  // Tailored Formal Black Suit Blazer Overlay (Crisp white formal shirt + satin lapels + bowtie + gold buttons)
  const suitJacketGroup = new THREE.Group();
  suitJacketGroup.visible = false;
  torsoPivot.add(suitJacketGroup);

  const suitCoatSkirt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.158, 0.175, 0.16, 20)),
    suitBlackMat,
  );
  suitCoatSkirt.position.set(0, 0.02, 0);
  suitCoatSkirt.scale.set(0.88, 1, 1.15);
  suitCoatSkirt.castShadow = true;
  suitJacketGroup.add(suitCoatSkirt);

  const suitShoulderPads = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.072, 0.24, 8, 12)),
    suitBlackMat,
  );
  suitShoulderPads.rotation.x = Math.PI / 2;
  suitShoulderPads.position.set(-0.004, 0.39, 0);
  suitShoulderPads.scale.set(1.08, 1.0, 0.88);
  suitJacketGroup.add(suitShoulderPads);

  // Crisp White Formal Shirt Front V & Collar
  const shirtVGeo = track(new THREE.BoxGeometry(0.04, 0.24, 0.11));
  const shirtBib = new THREE.Mesh(shirtVGeo, formalShirtMat);
  shirtBib.position.set(0.118, 0.33, 0);
  shirtBib.rotation.z = 0.08;
  suitJacketGroup.add(shirtBib);

  const formalCollarWingGeo = track(new THREE.BoxGeometry(0.032, 0.044, 0.056));
  for (const s of [-1, 1]) {
    const cWing = new THREE.Mesh(formalCollarWingGeo, formalShirtMat);
    cWing.position.set(0.084, 0.455, s * 0.045);
    cWing.rotation.set(s * 0.25, s * -0.4, -0.18);
    suitJacketGroup.add(cWing);
  }

  // Satin Notched Blazer Lapels
  const lapelGeo = track(new THREE.BoxGeometry(0.028, 0.23, 0.046));
  for (const s of [-1, 1]) {
    const lapel = new THREE.Mesh(lapelGeo, suitSatinMat);
    lapel.position.set(0.126, 0.325, s * 0.068);
    lapel.rotation.set(s * -0.26, s * -0.22, -0.05);
    suitJacketGroup.add(lapel);
  }

  // Black Silk Bowtie at Collar
  const bowtieGroup = new THREE.Group();
  bowtieGroup.position.set(0.132, 0.445, 0);
  const bowCenter = new THREE.Mesh(track(new THREE.SphereGeometry(0.015, 10, 8)), suitSatinMat);
  bowtieGroup.add(bowCenter);
  const bowLoopGeo = track(new THREE.ConeGeometry(0.024, 0.042, 8));
  for (const s of [-1, 1]) {
    const bowLoop = new THREE.Mesh(bowLoopGeo, suitSatinMat);
    bowLoop.position.set(0, 0, s * 0.024);
    bowLoop.rotation.x = s * (Math.PI / 2);
    bowLoop.scale.set(0.55, 1, 0.85);
    bowtieGroup.add(bowLoop);
  }
  suitJacketGroup.add(bowtieGroup);

  // Blazer Buttons & Folded Champagne Pocket Square
  const btnGeo = track(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 10));
  btnGeo.rotateZ(Math.PI / 2);
  for (let b = 0; b < 2; b++) {
    const btn = new THREE.Mesh(btnGeo, suitGoldBtnMat);
    btn.position.set(0.136, 0.165 - b * 0.075, 0);
    suitJacketGroup.add(btn);
  }
  const pocketSquare = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.018, 0.032, 0.045)),
    pocketSquareMat,
  );
  pocketSquare.position.set(0.116, 0.325, -0.105);
  pocketSquare.rotation.set(0.15, 0.35, -0.1);
  suitJacketGroup.add(pocketSquare);

  // Head Group (semi-realistic facial sculpture, natural proportion ~0.185 cranial radius)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.48, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.058, 0.125, 14)), skinMat);
  neck.position.set(-0.004, 0.045, 0);
  neck.castShadow = true;
  headPivot.add(neck);

  // Cranium + tapered cheek/jaw sculpture
  const headMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.185, 28, 22)), skinMat);
  headMesh.position.set(0.008, 0.245, 0);
  headMesh.scale.set(0.95, 1.12, 0.91);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const jawMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.118, 20, 16)), skinMat);
  jawMesh.position.set(0.036, 0.145, 0);
  jawMesh.scale.set(0.96, 0.94, 0.84);
  jawMesh.castShadow = true;
  headPivot.add(jawMesh);

  // Chin tip & subtle brow ridge for semi-realistic depth
  const chinTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.054, 14, 12)), skinMat);
  chinTip.position.set(0.095, 0.095, 0);
  chinTip.scale.set(0.88, 0.72, 0.92);
  headPivot.add(chinTip);

  const browRidge = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.12, 4, 8)), skinMat);
  browRidge.rotation.x = Math.PI / 2;
  browRidge.position.set(0.168, 0.296, 0);
  headPivot.add(browRidge);

  // Ears with subtle outer helix contour
  const earGeo = track(new THREE.SphereGeometry(0.038, 14, 12));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(-0.018, 0.228, s * 0.172);
    ear.scale.set(0.64, 1.05, 0.48);
    headPivot.add(ear);
  }

  // Thick Wavy Jet-Black Hair (dense layered locks & swept-right forehead waves from photo)
  const hairCapGeo = track(
    new THREE.SphereGeometry(0.194, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.6),
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(-0.014, 0.272, 0);
  hairCap.scale.set(0.98, 1.08, 0.94);
  hairCap.rotation.z = 0.24;
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  const hairBack = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 20, 16)), hairMat);
  hairBack.position.set(-0.062, 0.25, 0);
  hairBack.scale.set(0.88, 1.05, 0.92);
  headPivot.add(hairBack);

  const napeMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.094, 0.066, 0.12, 12)),
    hairMat,
  );
  napeMesh.position.set(-0.098, 0.125, 0);
  napeMesh.rotation.z = 0.22;
  headPivot.add(napeMesh);

  // Layered sculpted hair locks (gently animate in wind)
  const waveTufts: Array<{ mesh: THREE.Mesh; baseRotZ: number; baseRotX: number; phase: number }> =
    [];
  const waveGeo = track(new THREE.SphereGeometry(0.072, 14, 12));
  const waveSpecs: Array<[number, number, number, [number, number, number], number, number]> = [
    [0.068, 0.435, -0.052, [1.18, 0.68, 1.12], 0.18, -0.24],
    [0.105, 0.42, 0.025, [1.24, 0.64, 1.08], -0.15, -0.34],
    [0.132, 0.382, 0.078, [1.04, 0.58, 0.92], -0.35, -0.5],
    [0.016, 0.455, -0.016, [1.22, 0.72, 1.15], 0.08, -0.1],
    [-0.05, 0.438, 0.036, [1.08, 0.7, 1.08], -0.1, 0.12],
    [0.12, 0.39, -0.095, [0.95, 0.56, 0.85], 0.34, -0.42],
    [0.088, 0.41, 0.092, [0.96, 0.58, 0.88], -0.32, -0.38],
  ];
  waveSpecs.forEach(([wx, wy, wz, sc, rx, rz], idx) => {
    const wave = new THREE.Mesh(waveGeo, hairMat);
    wave.position.set(wx, wy, wz);
    wave.scale.set(sc[0], sc[1], sc[2]);
    wave.rotation.set(rx, 0, rz);
    wave.castShadow = true;
    headPivot.add(wave);
    waveTufts.push({ mesh: wave, baseRotZ: rz, baseRotX: rx, phase: idx * 0.9 });
  });

  // Tapered sideburns
  for (const s of [-1, 1]) {
    const sideburn = new THREE.Mesh(track(new THREE.BoxGeometry(0.038, 0.1, 0.028)), hairMat);
    sideburn.position.set(0.028, 0.252, s * 0.16);
    sideburn.rotation.z = -0.18;
    headPivot.add(sideburn);
  }

  // Realistic Glossy Cornea Eyes, Dark Brown Irises, Eyelids & Bold Straight-Arched Eyebrows
  const scleraMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xfbf9f7, roughness: 0.14, clearcoat: 0.9 }),
  );
  const irisMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x20130e, roughness: 0.1, clearcoat: 1.0 }),
  );
  const pupilMat = track(new THREE.MeshBasicMaterial({ color: 0x090606 }));
  const catchMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  const eyeGeo = track(new THREE.SphereGeometry(0.029, 16, 14));
  const irisGeo = track(new THREE.SphereGeometry(0.0195, 14, 12));
  const pupilGeo = track(new THREE.SphereGeometry(0.011, 10, 10));
  const catchGeo = track(new THREE.SphereGeometry(0.006, 8, 8));
  const lidGeo = track(new THREE.SphereGeometry(0.0315, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const browGeo = track(new THREE.CapsuleGeometry(0.0095, 0.048, 4, 8));

  const eyeLids: THREE.Mesh[] = [];
  const eyebrows: THREE.Mesh[] = [];

  for (const s of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0.166, 0.256, s * 0.064);

    const sclera = new THREE.Mesh(eyeGeo, scleraMat);
    sclera.scale.set(0.58, 0.9, 0.95);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(0.013, 0, s * -0.003);
    iris.scale.set(0.65, 1.0, 0.95);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0.02, 0, s * -0.003);
    pupil.scale.set(0.5, 1.0, 1.0);
    eyeGroup.add(pupil);

    const catchLight = new THREE.Mesh(catchGeo, catchMat);
    catchLight.position.set(0.024, 0.0095, s * 0.0075);
    eyeGroup.add(catchLight);

    const lid = new THREE.Mesh(lidGeo, skinMat);
    lid.scale.set(0.65, 1.0, 1.0);
    lid.rotation.z = -Math.PI * 0.56;
    eyeGroup.add(lid);
    eyeLids.push(lid);

    headPivot.add(eyeGroup);

    // Bold dark straight-arched eyebrows matching photo
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.rotation.x = Math.PI / 2;
    brow.rotation.y = s * 0.09;
    brow.position.set(0.174, 0.304, s * 0.065);
    headPivot.add(brow);
    eyebrows.push(brow);

    // Subtle warm cheek contour
    const cheek = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 12, 10)), cheekBlushMat);
    cheek.position.set(0.152, 0.205, s * 0.092);
    cheek.scale.set(0.42, 0.68, 0.92);
    headPivot.add(cheek);
  }

  // Sculpted Nose Bridge, Tip & Nostril Wings
  const noseBridge = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.012, 0.044, 4, 8)), skinMat);
  noseBridge.position.set(0.188, 0.232, 0);
  noseBridge.rotation.z = -0.23;
  headPivot.add(noseBridge);

  const noseTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.017, 12, 10)), skinMat);
  noseTip.position.set(0.202, 0.208, 0);
  noseTip.scale.set(1.0, 0.85, 0.95);
  headPivot.add(noseTip);

  // Signature Neat Slender Mustache from reference photo
  const mustacheGroup = new THREE.Group();
  mustacheGroup.position.set(0.184, 0.178, 0);
  const stacheWingGeo = track(new THREE.CapsuleGeometry(0.0068, 0.031, 4, 8));
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(stacheWingGeo, mustacheMat);
    wing.position.set(-0.002 * Math.abs(s), -0.003, s * 0.017);
    wing.rotation.x = Math.PI / 2 - s * 0.16;
    wing.rotation.z = 0.22;
    mustacheGroup.add(wing);
  }
  headPivot.add(mustacheGroup);

  // Expressive Mouths (Natural Warm Smile, Excited Grin, Surprised O)
  const mouthMat = track(new THREE.MeshStandardMaterial({ color: 0x8b3a42, roughness: 0.42 }));
  const teethMat = track(new THREE.MeshStandardMaterial({ color: 0xfbf7f2, roughness: 0.22 }));

  const smileGeo = track(new THREE.TorusGeometry(0.032, 0.0075, 10, 18, Math.PI * 0.78));
  const happyMouth = new THREE.Mesh(smileGeo, mouthMat);
  happyMouth.position.set(0.178, 0.152, 0);
  happyMouth.rotation.set(0, Math.PI / 2, Math.PI * 1.11);
  headPivot.add(happyMouth);

  const excitedSmileGroup = new THREE.Group();
  excitedSmileGroup.position.set(0.18, 0.149, 0);
  const excitedArc = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.038, 0.0085, 10, 18, Math.PI * 0.88)),
    mouthMat,
  );
  excitedArc.rotation.set(0, Math.PI / 2, Math.PI * 1.06);
  const excitedTeeth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.029, 0.029, 0.014, 14, 1, false, 0, Math.PI)),
    teethMat,
  );
  excitedTeeth.rotation.set(0, 0, Math.PI / 2);
  excitedTeeth.scale.set(0.55, 1, 0.9);
  excitedSmileGroup.add(excitedArc, excitedTeeth);
  excitedSmileGroup.visible = false;
  headPivot.add(excitedSmileGroup);

  const surprisedMouth = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.016, 0.0072, 10, 16)),
    mouthMat,
  );
  surprisedMouth.position.set(0.182, 0.146, 0);
  surprisedMouth.rotation.y = Math.PI / 2;
  surprisedMouth.visible = false;
  headPivot.add(surprisedMouth);

  // Articulated 3D Lip-Sync Speaking Mouth (smooth jaw, cavity, tongue & upper teeth)
  const mouthCavityMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b1118, roughness: 0.72 }),
  );
  const tongueMat = track(new THREE.MeshStandardMaterial({ color: 0xd96b7c, roughness: 0.5 }));
  const speakingMouthGroup = new THREE.Group();
  speakingMouthGroup.position.set(0.181, 0.149, 0);
  speakingMouthGroup.visible = false;

  const upperLipArc = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.029, 0.0065, 8, 16, Math.PI * 0.8)),
    mouthMat,
  );
  upperLipArc.rotation.set(0, Math.PI / 2, Math.PI * 0.1);
  upperLipArc.position.set(0.002, 0.004, 0);

  const mouthCavityMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.025, 14, 12)),
    mouthCavityMat,
  );
  mouthCavityMesh.scale.set(0.32, 0.65, 1.18);
  mouthCavityMesh.position.set(-0.004, -0.004, 0);

  const upperSpeakTeeth = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.008, 0.007, 0.036)),
    teethMat,
  );
  upperSpeakTeeth.position.set(0.002, 0.004, 0);

  const tongueMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.015, 10, 8)), tongueMat);
  tongueMesh.scale.set(0.55, 0.45, 1.1);
  tongueMesh.position.set(-0.001, -0.011, 0);

  const lowerLipArc = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.027, 0.0068, 8, 16, Math.PI * 0.78)),
    mouthMat,
  );
  lowerLipArc.rotation.set(0, Math.PI / 2, Math.PI * 1.11);
  lowerLipArc.position.set(0.001, -0.007, 0);

  speakingMouthGroup.add(mouthCavityMesh, upperSpeakTeeth, tongueMesh, upperLipArc, lowerLipArc);
  headPivot.add(speakingMouthGroup);

  // Articulated Arms (Crimson 3/4 raglan upper sleeves -> bare lower forearms & sculpted hands + thumbs)
  const upperArmGeo = track(new THREE.CapsuleGeometry(0.041, 0.165, 8, 12));
  upperArmGeo.translate(0, -0.092, 0);
  const sleeveCuffGeo = track(new THREE.CapsuleGeometry(0.038, 0.07, 8, 12));
  sleeveCuffGeo.translate(0, -0.044, 0);
  const bareForearmGeo = track(new THREE.CapsuleGeometry(0.031, 0.115, 8, 12));
  bareForearmGeo.translate(0, -0.135, 0);
  const palmGeo = track(new THREE.SphereGeometry(0.036, 12, 10));
  palmGeo.scale(0.9, 1.15, 0.72);
  const thumbGeo = track(new THREE.CapsuleGeometry(0.0095, 0.024, 4, 6));

  const suitForearmGeo = track(new THREE.CapsuleGeometry(0.036, 0.125, 8, 12));
  suitForearmGeo.translate(0, -0.115, 0);
  const shirtCuffGeo = track(new THREE.CylinderGeometry(0.033, 0.033, 0.026, 12));

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0, 0.365, side * 0.175);
    const upper = new THREE.Mesh(upperArmGeo, raglanRedMat);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.195, 0);
    const sleeveCuff = new THREE.Mesh(sleeveCuffGeo, raglanRedMat);
    sleeveCuff.castShadow = true;
    const bareForearm = new THREE.Mesh(bareForearmGeo, skinMat);
    bareForearm.castShadow = true;
    const suitForearm = new THREE.Mesh(suitForearmGeo, suitBlackMat);
    suitForearm.castShadow = true;
    suitForearm.visible = false;
    const whiteShirtCuff = new THREE.Mesh(shirtCuffGeo, formalShirtMat);
    whiteShirtCuff.position.set(0, -0.175, 0);
    whiteShirtCuff.visible = false;

    const hand = new THREE.Group();
    hand.position.set(0, -0.205, 0);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.castShadow = true;
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(0.024, -0.005, side * -0.015);
    thumb.rotation.z = -0.5;
    hand.add(palm, thumb);

    elbow.add(sleeveCuff, bareForearm, suitForearm, whiteShirtCuff, hand);
    shoulder.add(elbow);
    torsoPivot.add(shoulder);
    return { shoulder, elbow, hand, upper, sleeveCuff, bareForearm, suitForearm, whiteShirtCuff };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Articulated Legs (Light-wash blue denim jeans + cuffed hems + white sneakers, swapping cleanly to black formal suit trousers & dress shoes)
  const thighGeo = track(new THREE.CapsuleGeometry(0.052, 0.23, 8, 12));
  thighGeo.translate(0, -0.125, 0);
  const shinGeo = track(new THREE.CapsuleGeometry(0.043, 0.23, 8, 12));
  shinGeo.translate(0, -0.125, 0);
  const shoeBodyGeo = track(new THREE.CapsuleGeometry(0.044, 0.095, 8, 12));
  shoeBodyGeo.rotateZ(Math.PI / 2);

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(0, -0.02, side * 0.084);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.27, 0);
    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.castShadow = true;

    const shoe = new THREE.Group();
    shoe.position.set(0.032, -0.275, 0);
    const shoeUpper = new THREE.Mesh(shoeBodyGeo, sneakerMat);
    shoeUpper.castShadow = true;
    const shoeSole = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.175, 0.024, 0.088)),
      sneakerSoleMat,
    );
    shoeSole.position.set(0, -0.034, 0);
    shoe.add(shoeUpper, shoeSole);

    knee.add(shin, shoe);
    hip.add(knee);
    hipsGroup.add(hip);
    return { hip, knee, shoe, thigh, shin, shoeUpper, shoeSole };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  let currentOutfit: BoyOutfitMode = "casual";
  const setOutfit: BicycleBoyRig["setOutfit"] = (outfit) => {
    if (currentOutfit === outfit) return;
    currentOutfit = outfit;
    const isSuit = outfit === "blackSuit";

    chestMesh.material = isSuit ? suitBlackMat : teeWhiteMat;
    teeHem.visible = !isSuit;
    collarRing.visible = !isSuit;
    for (const cap of raglanCaps) {
      cap.material = isSuit ? suitBlackMat : raglanRedMat;
    }
    suitJacketGroup.visible = isSuit;

    for (const arm of [leftArm, rightArm]) {
      arm.upper.material = isSuit ? suitBlackMat : raglanRedMat;
      arm.sleeveCuff.material = isSuit ? suitBlackMat : raglanRedMat;
      arm.bareForearm.visible = !isSuit;
      arm.suitForearm.visible = isSuit;
      arm.whiteShirtCuff.visible = isSuit;
    }

    pelvisMesh.material = isSuit ? suitTrouserMat : pantsMat;
    for (const leg of [leftLeg, rightLeg]) {
      leg.thigh.material = isSuit ? suitTrouserMat : pantsMat;
      leg.shin.material = isSuit ? suitTrouserMat : pantsMat;
      leg.shoeUpper.material = isSuit ? shoeDressMat : sneakerMat;
      leg.shoeSole.material = isSuit ? shoeDressSoleMat : sneakerSoleMat;
    }
  };

  // =========================================================================
  // 3. GLOWING 3D CHEST HEART (Scene 3 NO branch & YES chest transition)
  // =========================================================================
  const chestHeartGroup = new THREE.Group();
  chestHeartGroup.position.set(0.24, 1.12, 0.02);
  chestHeartGroup.visible = false;
  boyGroup.add(chestHeartGroup);

  const glowingHeartGeo = track(createHeartExtrudeGeometry(0.52));
  glowingHeartGeo.rotateY(Math.PI / 2);
  const glowingHeartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff3b78,
      emissive: 0xff2968,
      emissiveIntensity: 1.5,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );
  const glowingHeartMesh = new THREE.Mesh(glowingHeartGeo, glowingHeartMat);
  chestHeartGroup.add(glowingHeartMesh);

  const heartPointLight = new THREE.PointLight(0xff7aa8, 0, 7, 2);
  chestHeartGroup.add(heartPointLight);

  const haloTex = track(createParticleGlowTexture());
  const haloSpriteMat = track(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xff8fbd,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const heartHaloSprite = new THREE.Sprite(haloSpriteMat);
  heartHaloSprite.scale.set(0.95, 0.95, 1);
  chestHeartGroup.add(heartHaloSprite);

  const miniHeartGeo = track(createHeartExtrudeGeometry(0.13));
  const miniHearts: Array<{ mesh: THREE.Mesh; angle: number; speed: number; radius: number }> = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(miniHeartGeo, glowingHeartMat);
    chestHeartGroup.add(m);
    miniHearts.push({
      mesh: m,
      angle: (i * Math.PI * 2) / 8,
      speed: 1.4 + (i % 3) * 0.4,
      radius: 0.32 + (i % 2) * 0.12,
    });
  }

  let wheelRot = 0;
  let crankRot = 0;
  let blinkTimer = 2.2;

  const updateAnimation: BicycleBoyRig["updateAnimation"] = ({
    elapsed,
    delta,
    bikePos,
    bikeYaw,
    boyPos,
    boyYaw,
    walkCycle,
    speed,
    mode,
    mountT,
    dismountT,
    turnT,
    headYawOffset = 0,
    headPitchOffset = 0,
    breezeStrength = 0.35,
    expression,
    heartPulseScale,
    talkingAmount = 0,
    gestureHint = "idle",
  }) => {
    const dt = Math.min(delta, 0.05);
    const mouthOpen = THREE.MathUtils.clamp(talkingAmount, 0, 1);

    bicycleGroup.position.copy(bikePos);
    bicycleGroup.rotation.y = bikeYaw;

    if (speed > 0.001 && (mode === "riding" || mode === "dismounting")) {
      const dAngle = (speed * dt) / wheelRadius;
      wheelRot -= dAngle;
      crankRot -= dAngle * 1.15;
    }
    rearWheelPivot.rotation.z = wheelRot;
    frontWheelPivot.rotation.z = wheelRot;
    crankPivot.rotation.z = crankRot;
    rightPedalPivot.rotation.z = -crankRot;
    leftPedalPivot.rotation.z = -crankRot;

    const isSeatedRide = mode === "riding";
    const tiltFactor = isSeatedRide ? 0 : mode === "mounting" ? 1 - mountT : 1;
    bicycleGroup.rotation.x = THREE.MathUtils.lerp(0, -0.075, tiltFactor);
    kickstand.visible = tiltFactor > 0.18;

    boyGroup.position.copy(boyPos);
    boyGroup.rotation.y = boyYaw;

    const walkBob =
      mode === "walking" || mode === "followingButterfly"
        ? Math.abs(Math.sin(walkCycle)) * 0.042
        : 0;
    const saddleElevation = 0.21;
    let bodyY = walkBob;
    if (mode === "riding") {
      bodyY = saddleElevation + Math.sin(crankRot * 2) * 0.012 * Math.min(1, speed);
    } else if (mode === "mounting") {
      const e = THREE.MathUtils.smoothstep(mountT, 0, 1);
      bodyY = e * saddleElevation + Math.sin(e * Math.PI) * 0.16;
    } else if (mode === "dismounting") {
      const e = THREE.MathUtils.smoothstep(dismountT, 0, 1);
      bodyY = (1 - e) * saddleElevation + Math.sin(e * Math.PI) * 0.14;
    } else if (gestureHint === "yay") {
      bodyY = Math.abs(Math.sin(elapsed * 4.5)) * 0.018;
    }
    bodyRoot.position.y = bodyY;

    const windAmp = breezeStrength * (mode === "riding" ? 1.5 : 0.65);
    for (const tuft of waveTufts) {
      tuft.mesh.rotation.z = tuft.baseRotZ + Math.sin(elapsed * 5.2 + tuft.phase) * 0.028 * windAmp;
      tuft.mesh.rotation.x = tuft.baseRotX + Math.cos(elapsed * 4.4 + tuft.phase) * 0.022 * windAmp;
    }
    teeHem.rotation.z = Math.sin(elapsed * 5.6) * 0.032 * windAmp;

    // Natural eye blinking (slightly livelier when speaking)
    blinkTimer -= dt;
    let lidClose = 0;
    if (blinkTimer <= 0) {
      const blinkProg = -blinkTimer / 0.15;
      if (blinkProg >= 1) {
        blinkTimer = 2.4 + (Math.sin(elapsed * 3.7) + 1) * 1.0;
      } else {
        lidClose = Math.sin(blinkProg * Math.PI);
      }
    }
    for (const lid of eyeLids) {
      lid.rotation.z = THREE.MathUtils.lerp(-Math.PI * 0.56, 0.1, lidClose);
    }

    // Expressions + Synchronized 3D Lip-Sync Speaking Mouth
    const isActivelySpeaking = mouthOpen > 0.04;
    const talkBrowLift = isActivelySpeaking ? mouthOpen * 0.008 : 0;

    if (isActivelySpeaking) {
      happyMouth.visible = false;
      excitedSmileGroup.visible = false;
      surprisedMouth.visible = false;
      speakingMouthGroup.visible = true;

      const openEase = 0.18 + mouthOpen * 0.88;
      mouthCavityMesh.scale.set(0.32, 0.28 + openEase * 0.62, 0.96 + mouthOpen * 0.24);
      mouthCavityMesh.position.y = -0.003 - openEase * 0.006;
      lowerLipArc.position.y = -0.005 - openEase * 0.015;
      tongueMesh.visible = mouthOpen > 0.25;
      tongueMesh.position.y = -0.01 - openEase * 0.007;
      upperSpeakTeeth.visible = mouthOpen > 0.18;
      chinTip.position.y = 0.095 - mouthOpen * 0.007;
    } else {
      speakingMouthGroup.visible = false;
      chinTip.position.y = 0.095;
      if (expression === "surprised") {
        happyMouth.visible = false;
        excitedSmileGroup.visible = false;
        surprisedMouth.visible = true;
      } else if (expression === "excited" || expression === "loving") {
        happyMouth.visible = false;
        excitedSmileGroup.visible = true;
        surprisedMouth.visible = false;
      } else {
        happyMouth.visible = true;
        excitedSmileGroup.visible = false;
        surprisedMouth.visible = false;
      }
    }

    if (expression === "surprised") {
      eyebrows[0]!.position.y = 0.326 + talkBrowLift;
      eyebrows[1]!.position.y = 0.326 + talkBrowLift;
    } else if (expression === "excited" || expression === "loving") {
      eyebrows[0]!.position.y = 0.312 + talkBrowLift;
      eyebrows[1]!.position.y = 0.312 + talkBrowLift;
    } else {
      eyebrows[0]!.position.y = 0.304 + talkBrowLift;
      eyebrows[1]!.position.y = 0.304 + talkBrowLift;
    }

    // Torso lean & Expressive Head Tilts / Focus
    const rideTorsoLean = -0.22;
    let targetTorsoLean = Math.sin(elapsed * 2.1) * 0.02;
    if (mode === "riding") {
      targetTorsoLean = rideTorsoLean;
    } else if (mode === "holdingHandlebars") {
      targetTorsoLean = -0.09;
    } else if (mode === "mounting") {
      targetTorsoLean = THREE.MathUtils.lerp(
        -0.06,
        rideTorsoLean,
        THREE.MathUtils.smoothstep(mountT, 0, 1),
      );
    } else if (mode === "dismounting") {
      targetTorsoLean = THREE.MathUtils.lerp(
        rideTorsoLean,
        0,
        THREE.MathUtils.smoothstep(dismountT, 0, 1),
      );
    } else if (mode === "admiringFlowers") {
      targetTorsoLean = -0.14;
    } else if (mode === "walking" || mode === "followingButterfly") {
      targetTorsoLean = -0.05;
    } else if (expression === "surprised") {
      targetTorsoLean = 0.04;
    } else if (gestureHint === "ask") {
      targetTorsoLean = -0.035 + Math.sin(elapsed * 2.6) * 0.015;
    }
    torsoPivot.rotation.z = THREE.MathUtils.damp(torsoPivot.rotation.z, targetTorsoLean, 9, dt);

    const rideHeadPitch = 0.14 + Math.sin(elapsed * 2.4) * 0.022;
    let targetHeadPitch =
      headPitchOffset +
      Math.sin(elapsed * 1.8) * 0.022 +
      (isActivelySpeaking ? mouthOpen * 0.028 : 0);
    if (mode === "riding") {
      targetHeadPitch = rideHeadPitch;
    } else if (mode === "admiringFlowers") {
      targetHeadPitch = -0.22;
    } else if (expression === "surprised") {
      targetHeadPitch = 0.06;
    }

    const targetHeadYaw =
      headYawOffset +
      (expression === "surprised"
        ? Math.sin(elapsed * 3.1) * 0.06
        : Math.sin(elapsed * 1.1) * 0.045 * turnT);

    // Cute sideways head tilt (roll around X) when asking, listening, or reacting
    let targetHeadRoll = 0;
    if (gestureHint === "ask") {
      targetHeadRoll = 0.09 + Math.sin(elapsed * 1.6) * 0.03;
    } else if (gestureHint === "listen") {
      targetHeadRoll = -0.075 + Math.sin(elapsed * 1.3) * 0.02;
    } else if (gestureHint === "oops") {
      targetHeadRoll = -0.06 * Math.sin(elapsed * 2.4);
    } else if (gestureHint === "pointToHead") {
      targetHeadRoll = -0.08 + Math.sin(elapsed * 2.0) * 0.02;
    } else if (isActivelySpeaking) {
      targetHeadRoll = Math.sin(elapsed * 2.2) * 0.04;
    }

    headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, targetHeadPitch, 8, dt);
    headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, targetHeadYaw, 8, dt);
    headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, targetHeadRoll, 7, dt);

    // Leg articulation
    const walkSwing = Math.sin(walkCycle) * 0.52;
    const walkKneeL = -Math.max(0, -Math.sin(walkCycle + 0.6)) * 0.58 - 0.06;
    const walkKneeR = -Math.max(0, Math.sin(walkCycle + 0.6)) * 0.58 - 0.06;

    const pedalSwing = Math.sin(crankRot);
    const pedalCos = Math.cos(crankRot);
    const rideLeftHip = 0.55 + pedalSwing * 0.48;
    const rideLeftKnee = -0.78 - Math.max(0, -pedalCos) * 0.55;
    const rideRightHip = 0.55 - pedalSwing * 0.48;
    const rideRightKnee = -0.78 - Math.max(0, pedalCos) * 0.55;

    let lHip = 0.04;
    let lKnee = -0.05;
    let rHip = -0.04;
    let rKnee = -0.04;

    if (mode === "walking" || mode === "followingButterfly") {
      lHip = walkSwing;
      lKnee = walkKneeL;
      rHip = -walkSwing;
      rKnee = walkKneeR;
    } else if (mode === "riding") {
      lHip = rideLeftHip;
      lKnee = rideLeftKnee;
      rHip = rideRightHip;
      rKnee = rideRightKnee;
    } else if (mode === "mounting") {
      const m = THREE.MathUtils.smoothstep(mountT, 0, 1);
      lHip = THREE.MathUtils.lerp(0.05, rideLeftHip, m);
      lKnee = THREE.MathUtils.lerp(-0.06, rideLeftKnee, m);
      rHip = THREE.MathUtils.lerp(-0.05, rideRightHip, m);
      rKnee = THREE.MathUtils.lerp(-0.05, rideRightKnee, m);
    } else if (mode === "dismounting") {
      const d = THREE.MathUtils.smoothstep(dismountT, 0, 1);
      lHip = THREE.MathUtils.lerp(rideLeftHip, 0.04, d);
      lKnee = THREE.MathUtils.lerp(rideLeftKnee, -0.05, d);
      rHip = THREE.MathUtils.lerp(rideRightHip, -0.04, d);
      rKnee = THREE.MathUtils.lerp(rideRightKnee, -0.04, d);
    }

    leftLeg.hip.rotation.z = THREE.MathUtils.damp(leftLeg.hip.rotation.z, lHip, 10, dt);
    leftLeg.knee.rotation.z = THREE.MathUtils.damp(leftLeg.knee.rotation.z, lKnee, 10, dt);
    rightLeg.hip.rotation.z = THREE.MathUtils.damp(rightLeg.hip.rotation.z, rHip, 10, dt);
    rightLeg.knee.rotation.z = THREE.MathUtils.damp(rightLeg.knee.rotation.z, rKnee, 10, dt);

    // Arm articulation
    let lShZ = -0.08;
    let lShX = -0.12;
    let lElZ = 0.24;
    let rShZ = 0.08;
    let rShX = 0.12;
    let rElZ = 0.24;

    if (mode === "walking" || mode === "followingButterfly") {
      lShZ = -walkSwing * 0.65;
      rShZ = walkSwing * 0.65;
      lElZ = 0.34;
      rElZ = mode === "followingButterfly" ? 0.65 : 0.34;
      if (mode === "followingButterfly") {
        rShZ = 0.62 + Math.sin(elapsed * 2.5) * 0.08;
        rShX = -0.22;
      }
    } else if (mode === "admiringFlowers") {
      lShZ = 0.22;
      rShZ = 0.42;
      rElZ = 0.48;
    } else if (mode === "holdingHandlebars") {
      lShZ = 0.56;
      lShX = 0.08;
      lElZ = 0.34;
      rShZ = 0.58;
      rShX = -0.06;
      rElZ = 0.34;
    } else if (mode === "riding" || mode === "mounting") {
      const grip = mode === "riding" ? 1 : THREE.MathUtils.smoothstep(mountT, 0, 1);
      lShZ = THREE.MathUtils.lerp(0.56, 0.72, grip);
      lShX = THREE.MathUtils.lerp(0.06, 0.08, grip);
      lElZ = THREE.MathUtils.lerp(0.32, 0.35, grip);
      rShZ = THREE.MathUtils.lerp(0.58, 0.72, grip);
      rShX = THREE.MathUtils.lerp(-0.06, -0.08, grip);
      rElZ = THREE.MathUtils.lerp(0.32, 0.35, grip);
    } else if (mode === "dismounting") {
      const d = THREE.MathUtils.smoothstep(dismountT, 0, 1);
      lShZ = THREE.MathUtils.lerp(0.72, -0.08, d);
      lShX = THREE.MathUtils.lerp(0.08, -0.12, d);
      lElZ = THREE.MathUtils.lerp(0.35, 0.24, d);
      rShZ = THREE.MathUtils.lerp(0.72, 0.1, d);
      rShX = THREE.MathUtils.lerp(-0.08, 0.14, d);
      rElZ = THREE.MathUtils.lerp(0.35, 0.26, d);
    } else if (mode === "handOnHeart") {
      rShZ = 0.85;
      rShX = 0.56;
      rElZ = 1.48;
      lShZ = -0.1;
      lShX = -0.12;
      lElZ = 0.24;
    } else if (mode === "standing") {
      if (gestureHint === "ask") {
        // Warm conversational asking gesture (stays gently animated even while silent)
        const talkWave =
          Math.sin(elapsed * (isActivelySpeaking ? 5.2 : 3.2)) *
          (isActivelySpeaking ? 0.12 + mouthOpen * 0.14 : 0.08);
        rShZ = 0.84 + talkWave;
        rShX = 0.22;
        rElZ = 0.92 + Math.sin(elapsed * 3.8) * 0.08;
        lShZ = 0.28 + Math.cos(elapsed * 3.4) * 0.06;
        lShX = -0.18;
        lElZ = 0.48;
      } else if (gestureHint === "yay" || expression === "excited" || expression === "loving") {
        lShZ = 0.92 + Math.sin(elapsed * 4.4) * 0.12;
        lShX = -0.34;
        lElZ = 0.58;
        rShZ = 1.12 + Math.sin(elapsed * 4.4 + 0.5) * 0.12;
        rShX = 0.34;
        rElZ = 0.64;
      } else if (gestureHint === "oops" || expression === "surprised") {
        lShZ = 0.56 + Math.sin(elapsed * 3.2) * 0.06;
        lShX = -0.3;
        lElZ = 0.95;
        rShZ = 0.56 + Math.sin(elapsed * 3.2) * 0.06;
        rShX = 0.3;
        rElZ = 0.95;
      } else if (gestureHint === "pointToHead") {
        // Right hand raises playfully to temple/head while smiling toward camera
        rShZ = 1.98 + Math.sin(elapsed * 3.0) * 0.06;
        rShX = 0.24;
        rElZ = 1.62 + Math.sin(elapsed * 3.0) * 0.05;
        lShZ = 0.24 + Math.sin(elapsed * 2.2) * 0.04;
        lShX = -0.14;
        lElZ = 0.44;
      } else if (gestureHint === "extendHand") {
        // Extends right hand gently forward toward Yuku with warm smile & relaxed left arm
        rShZ = 1.05 + Math.sin(elapsed * 2.4) * 0.04;
        rShX = 0.08;
        rElZ = 0.24;
        lShZ = -0.06 + Math.sin(elapsed * 2.0) * 0.03;
        lShX = -0.14;
        lElZ = 0.34;
      } else if (gestureHint === "wave") {
        rShZ = 1.72 + Math.sin(elapsed * 4.6) * 0.16;
        rShX = 0.24;
        rElZ = 0.78 + Math.sin(elapsed * 4.6) * 0.1;
        lShZ = -0.08 + Math.sin(elapsed * 2.0) * 0.04;
        lShX = -0.12;
        lElZ = 0.24;
      } else if (gestureHint === "listen") {
        lShZ = -0.04;
        lShX = -0.14;
        lElZ = 0.36;
        rShZ = 0.34 + Math.sin(elapsed * 2.2) * 0.05;
        rShX = 0.18;
        rElZ = 0.62;
      } else if (turnT > 0.6) {
        rShZ = 1.65 + Math.sin(elapsed * 3.8) * 0.15;
        rShX = 0.26;
        rElZ = 0.72;
        lShZ = -0.08 + Math.sin(elapsed * 2.0) * 0.04;
        lShX = -0.12;
        lElZ = 0.24;
      }
    }

    leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, lShZ, 8, dt);
    leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, lShX, 8, dt);
    leftArm.elbow.rotation.z = THREE.MathUtils.damp(leftArm.elbow.rotation.z, lElZ, 8, dt);

    rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, rShZ, 8, dt);
    rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, rShX, 8, dt);
    rightArm.elbow.rotation.z = THREE.MathUtils.damp(rightArm.elbow.rotation.z, rElZ, 8, dt);

    // Glowing Chest Heart + Sparkle Burst
    if (heartPulseScale > 0.01) {
      chestHeartGroup.visible = true;
      const lubDub =
        1 +
        Math.pow(Math.max(0, Math.sin(elapsed * 4.8)), 6) * 0.16 +
        Math.pow(Math.max(0, Math.sin(elapsed * 4.8 - 0.7)), 8) * 0.1;
      const finalScale = heartPulseScale * lubDub;
      chestHeartGroup.scale.setScalar(finalScale);
      chestHeartGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.22;
      heartPointLight.intensity = 2.4 * Math.min(2.2, heartPulseScale);
      glowingHeartMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 6) * 0.35;

      for (let i = 0; i < miniHearts.length; i++) {
        const mh = miniHearts[i]!;
        const a = elapsed * mh.speed + mh.angle;
        mh.mesh.position.set(
          Math.cos(a * 0.7) * 0.12,
          Math.sin(a) * mh.radius + 0.18 * ((elapsed * 0.7 + i * 0.2) % 1),
          Math.sin(a * 1.3) * mh.radius,
        );
        mh.mesh.rotation.y = a;
        const s = 0.55 + Math.sin(elapsed * 3 + i) * 0.25;
        mh.mesh.scale.setScalar(s);
      }
    } else {
      chestHeartGroup.visible = false;
      heartPointLight.intensity = 0;
    }
  };

  const chestHeartWorldPos = (target: THREE.Vector3) => {
    chestHeartGroup.getWorldPosition(target);
    return target;
  };

  const headWorldPos = (target: THREE.Vector3) => {
    headPivot.getWorldPosition(target);
    return target;
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    root,
    bicycleGroup,
    boyGroup,
    chestHeartGroup,
    chestHeartWorldPos,
    headWorldPos,
    setOutfit,
    updateAnimation,
    dispose,
  };
}
