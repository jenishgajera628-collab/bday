import * as THREE from "three";

import { createContactShadowTexture, createParticleGlowTexture } from "./textures";

export type YukuExpression = "smiling" | "happy" | "excited" | "loving" | "shy";
export type YukuPoseMode =
  | "standing"
  | "walking"
  | "waving"
  | "shy"
  | "takingHand"
  | "mounting"
  | "dismounting"
  | "ridingPassenger";

export type YukuDressId = "gardenPink" | "yellow" | "red" | "blue";

export interface YukuGirlRig {
  root: THREE.Group;
  headWorldPos: (target: THREE.Vector3) => THREE.Vector3;
  rightHandWorldPos: (target: THREE.Vector3) => THREE.Vector3;
  setDress: (dress: YukuDressId, animateTransition?: boolean) => void;
  updateAnimation: (params: {
    elapsed: number;
    delta: number;
    yukuPos: THREE.Vector3;
    yukuYaw: number;
    walkCycle: number;
    speed: number;
    mode: YukuPoseMode;
    mountT: number;
    dismountT?: number;
    turnT: number;
    headYawOffset?: number;
    headPitchOffset?: number;
    breezeStrength?: number;
    expression: YukuExpression;
    crankRot?: number;
  }) => void;
  dispose: () => void;
}

type TrackFn = <T extends { dispose: () => void }>(item: T) => T;

interface DressOutfitParts {
  bodiceGroup: THREE.Group;
  skirtGroup: THREE.Group;
  shoeMat: THREE.Material;
  shoeBowMat: THREE.Material;
}

function createSharedDressMaterials(track: TrackFn) {
  return {
    goldTrimMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xeac27a,
        roughness: 0.24,
        metalness: 0.8,
        clearcoat: 0.6,
      }),
    ),
    pearlWhiteMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xfdf8fc,
        roughness: 0.2,
        metalness: 0.12,
        clearcoat: 0.85,
      }),
    ),
    // Dress 1: Yellow Sunshine Tiered Party Gown
    yellowSilkMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffd24c,
        roughness: 0.42,
        metalness: 0.06,
        clearcoat: 0.28,
        side: THREE.DoubleSide,
      }),
    ),
    yellowOrganzaMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xfff0a8,
        roughness: 0.5,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    ),
    yellowBowMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xf6b91e,
        roughness: 0.42,
      }),
    ),
    // Dress 2: Red Royal Crimson Velvet Ballgown
    redVelvetMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xb11232,
        roughness: 0.62,
        metalness: 0.06,
        sheen: 0.85,
        sheenColor: new THREE.Color(0xff5b7d),
        side: THREE.DoubleSide,
      }),
    ),
    redBrocadeGoldMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf0c97d,
        roughness: 0.34,
        metalness: 0.42,
        clearcoat: 0.35,
        side: THREE.DoubleSide,
      }),
    ),
    redCapeMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xc91e42,
        roughness: 0.45,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      }),
    ),
    // Dress 3: Blue Midnight Sapphire Asymmetric Designer Gown
    blueSapphireMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x1b4d96,
        roughness: 0.32,
        metalness: 0.14,
        clearcoat: 0.55,
        clearcoatRoughness: 0.2,
        side: THREE.DoubleSide,
      }),
    ),
    blueCeruleanMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0x4ca6e6,
        roughness: 0.28,
        metalness: 0.18,
        clearcoat: 0.65,
        side: THREE.DoubleSide,
      }),
    ),
    silverPearlMat: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6eff8,
        roughness: 0.18,
        metalness: 0.68,
        clearcoat: 0.8,
      }),
    ),
  };
}

function buildYellowPartyDressParts(
  mats: ReturnType<typeof createSharedDressMaterials>,
  skinMat: THREE.Material,
  track: TrackFn,
): DressOutfitParts {
  const bodiceGroup = new THREE.Group();
  const bodice = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.132, 0.265, 10, 18)),
    mats.yellowSilkMat,
  );
  bodice.position.set(0, 0.225, 0);
  bodice.scale.set(0.82, 1.02, 1.04);
  bodice.castShadow = true;
  bodiceGroup.add(bodice);

  const upperYoke = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.088, 0.124, 0.14, 18)),
    skinMat,
  );
  upperYoke.position.set(0.004, 0.405, 0);
  upperYoke.scale.set(0.84, 1, 1.04);
  bodiceGroup.add(upperYoke);

  // Scalloped cream organza sweetheart neckline & off-shoulder flutter ruffles
  const neckScallop = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.108, 0.015, 10, 24)),
    mats.yellowOrganzaMat,
  );
  neckScallop.rotation.x = Math.PI / 2 + 0.14;
  neckScallop.position.set(0.012, 0.345, 0);
  neckScallop.scale.set(0.84, 1.05, 1);
  bodiceGroup.add(neckScallop);

  const ruffleGeo = track(new THREE.TorusGeometry(0.056, 0.018, 8, 16, Math.PI * 1.4));
  for (const s of [-1, 1]) {
    const ruffle = new THREE.Mesh(ruffleGeo, mats.yellowOrganzaMat);
    ruffle.position.set(0.008, 0.33, s * 0.145);
    ruffle.rotation.set(s * 0.55, Math.PI / 2, 0.2);
    ruffle.scale.set(1.2, 0.9, 1.15);
    bodiceGroup.add(ruffle);
  }

  // Cheerful daisy floral sash around waist
  const sash = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.128, 0.018, 10, 24)),
    mats.yellowOrganzaMat,
  );
  sash.rotation.x = Math.PI / 2;
  sash.position.set(0, 0.035, 0);
  sash.scale.set(0.84, 1.05, 1);
  bodiceGroup.add(sash);

  const daisyPetalGeo = track(new THREE.SphereGeometry(0.014, 8, 6));
  for (let d = 0; d < 3; d++) {
    const angle = (d - 1) * 0.38;
    const daisy = new THREE.Group();
    daisy.position.set(Math.cos(angle) * 0.114, 0.042, Math.sin(angle) * 0.135);
    daisy.rotation.y = -angle;
    for (let p = 0; p < 5; p++) {
      const pa = (p * Math.PI * 2) / 5;
      const petal = new THREE.Mesh(daisyPetalGeo, mats.pearlWhiteMat);
      petal.position.set(0.01, Math.sin(pa) * 0.016, Math.cos(pa) * 0.016);
      petal.scale.set(0.5, 0.9, 0.9);
      daisy.add(petal);
    }
    const core = new THREE.Mesh(track(new THREE.SphereGeometry(0.009, 8, 6)), mats.goldTrimMat);
    core.position.x = 0.012;
    daisy.add(core);
    bodiceGroup.add(daisy);
  }

  // Cheerful 3-Tiered Flared Party Skirt (distinct wavy tiered A-line silhouette!)
  const skirtGroup = new THREE.Group();
  const tierSpecs: Array<{
    topR: number;
    botR: number;
    h: number;
    y: number;
    mat: THREE.Material;
  }> = [
    { topR: 0.138, botR: 0.25, h: 0.14, y: -0.07, mat: mats.yellowSilkMat },
    { topR: 0.19, botR: 0.33, h: 0.15, y: -0.18, mat: mats.yellowOrganzaMat },
    { topR: 0.24, botR: 0.4, h: 0.16, y: -0.295, mat: mats.yellowSilkMat },
  ];
  for (const t of tierSpecs) {
    const tGeo = track(new THREE.CylinderGeometry(t.topR, t.botR, t.h, 28, 1, true));
    const tMesh = new THREE.Mesh(tGeo, t.mat);
    tMesh.position.y = t.y;
    tMesh.scale.set(0.92, 1, 1.06);
    tMesh.castShadow = true;
    tMesh.receiveShadow = true;
    skirtGroup.add(tMesh);

    const trim = new THREE.Mesh(
      track(new THREE.TorusGeometry(t.botR - 0.004, 0.007, 8, 28)),
      mats.goldTrimMat,
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = t.y - t.h * 0.48;
    trim.scale.set(0.92, 1.06, 1);
    skirtGroup.add(trim);
  }

  return {
    bodiceGroup,
    skirtGroup,
    shoeMat: mats.goldTrimMat,
    shoeBowMat: mats.yellowBowMat,
  };
}

function buildRedRoyalDressParts(
  mats: ReturnType<typeof createSharedDressMaterials>,
  skinMat: THREE.Material,
  track: TrackFn,
): DressOutfitParts {
  const bodiceGroup = new THREE.Group();
  const bodice = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.13, 0.27, 10, 18)),
    mats.redVelvetMat,
  );
  bodice.position.set(0, 0.23, 0);
  bodice.scale.set(0.81, 1.02, 1.03);
  bodice.castShadow = true;
  bodiceGroup.add(bodice);

  const upperYoke = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.088, 0.122, 0.13, 18)),
    skinMat,
  );
  upperYoke.position.set(0.004, 0.405, 0);
  upperYoke.scale.set(0.84, 1, 1.03);
  bodiceGroup.add(upperYoke);

  // Gold embroidered royal corset lace & ruby chest brooch
  const neckGold = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.106, 0.012, 10, 24)),
    mats.goldTrimMat,
  );
  neckGold.rotation.x = Math.PI / 2 + 0.14;
  neckGold.position.set(0.012, 0.355, 0);
  neckGold.scale.set(0.84, 1.04, 1);
  bodiceGroup.add(neckGold);

  const brooch = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.02, 0)), mats.goldTrimMat);
  brooch.position.set(0.118, 0.33, 0);
  brooch.scale.set(0.5, 1.1, 0.9);
  bodiceGroup.add(brooch);

  const laceGeo = track(new THREE.CylinderGeometry(0.0045, 0.0045, 0.095, 6));
  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(laceGeo, mats.goldTrimMat);
    lace.position.set(0.112, 0.14 + i * 0.055, 0);
    lace.rotation.x = (i % 2 === 0 ? 1 : -1) * 0.65;
    bodiceGroup.add(lace);
  }

  // Sheer royal shoulder capelet draping over shoulders & upper back
  const capeGeo = track(
    new THREE.CylinderGeometry(0.115, 0.21, 0.25, 22, 1, true, Math.PI * 0.36, Math.PI * 1.28),
  );
  const cape = new THREE.Mesh(capeGeo, mats.redCapeMat);
  cape.position.set(-0.016, 0.26, 0);
  cape.scale.set(0.95, 1, 1.15);
  bodiceGroup.add(cape);

  // Gold royal waist crown-belt & structured peplum flare
  const waistCrown = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.126, 0.017, 10, 24)),
    mats.goldTrimMat,
  );
  waistCrown.rotation.x = Math.PI / 2;
  waistCrown.position.set(0, 0.036, 0);
  waistCrown.scale.set(0.84, 1.05, 1);
  bodiceGroup.add(waistCrown);

  const peplum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.132, 0.23, 0.11, 22, 1, true)),
    mats.redVelvetMat,
  );
  peplum.position.y = -0.02;
  peplum.scale.set(0.9, 1, 1.06);
  bodiceGroup.add(peplum);

  // Full Royal Princess Ballgown Skirt (Long gold brocade underskirt revealed through open velvet overskirt!)
  const skirtGroup = new THREE.Group();
  const goldUnderGeo = track(new THREE.CylinderGeometry(0.14, 0.43, 0.52, 28, 1, true));
  goldUnderGeo.translate(0, -0.26, 0);
  const goldUnder = new THREE.Mesh(goldUnderGeo, mats.redBrocadeGoldMat);
  goldUnder.scale.set(0.94, 1, 1.08);
  goldUnder.receiveShadow = true;
  skirtGroup.add(goldUnder);

  // Split velvet overskirt opening at front (+X) to showcase the gold brocade front panel
  const velvetOverGeo = track(
    new THREE.CylinderGeometry(0.145, 0.455, 0.5, 28, 1, true, 0.52, Math.PI * 2 - 1.04),
  );
  velvetOverGeo.translate(0, -0.25, 0);
  const velvetOver = new THREE.Mesh(velvetOverGeo, mats.redVelvetMat);
  velvetOver.rotation.y = Math.PI / 2; // centers front gap along +X
  velvetOver.scale.set(0.96, 1, 1.1);
  velvetOver.castShadow = true;
  velvetOver.receiveShadow = true;
  skirtGroup.add(velvetOver);

  const ballgownHemGold = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.435, 0.011, 8, 32)),
    mats.goldTrimMat,
  );
  ballgownHemGold.rotation.x = Math.PI / 2;
  ballgownHemGold.position.y = -0.49;
  ballgownHemGold.scale.set(0.94, 1.08, 1);
  skirtGroup.add(ballgownHemGold);

  return {
    bodiceGroup,
    skirtGroup,
    shoeMat: mats.redVelvetMat,
    shoeBowMat: mats.goldTrimMat,
  };
}

function buildBlueDesignerDressParts(
  mats: ReturnType<typeof createSharedDressMaterials>,
  skinMat: THREE.Material,
  track: TrackFn,
): DressOutfitParts {
  const bodiceGroup = new THREE.Group();
  const bodice = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.128, 0.275, 10, 18)),
    mats.blueSapphireMat,
  );
  bodice.position.set(0, 0.23, 0);
  bodice.scale.set(0.8, 1.03, 1.02);
  bodice.castShadow = true;
  bodiceGroup.add(bodice);

  const upperYoke = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.088, 0.122, 0.14, 18)),
    skinMat,
  );
  upperYoke.position.set(0.004, 0.405, 0);
  upperYoke.scale.set(0.84, 1, 1.03);
  bodiceGroup.add(upperYoke);

  // Asymmetric one-shoulder sculptural diagonal strap + cerulean satin fold + pearl rosette
  const oneShoulderStrap = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.124, 0.022, 10, 22)),
    mats.blueCeruleanMat,
  );
  oneShoulderStrap.position.set(0.006, 0.355, 0.025);
  oneShoulderStrap.rotation.set(Math.PI / 2 + 0.55, 0.36, 0.15);
  oneShoulderStrap.scale.set(0.84, 1.08, 1);
  bodiceGroup.add(oneShoulderStrap);

  // Sculpted Pearl-Crystal Shoulder Rosette on right shoulder
  const rosette = new THREE.Group();
  rosette.position.set(0.025, 0.395, 0.135);
  const pGeo = track(new THREE.SphereGeometry(0.015, 8, 8));
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const petal = new THREE.Mesh(pGeo, mats.pearlWhiteMat);
    petal.position.set(Math.cos(a) * 0.018, Math.sin(a) * 0.018, 0.008);
    rosette.add(petal);
  }
  rosette.add(new THREE.Mesh(track(new THREE.SphereGeometry(0.011, 8, 8)), mats.blueCeruleanMat));
  bodiceGroup.add(rosette);

  // Shimmering silver-pearl belt
  const pearlBelt = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.124, 0.013, 10, 24)),
    mats.silverPearlMat,
  );
  pearlBelt.rotation.x = Math.PI / 2;
  pearlBelt.position.set(0, 0.036, 0);
  pearlBelt.scale.set(0.83, 1.04, 1);
  bodiceGroup.add(pearlBelt);

  // Sleek Fitted Designer Column Gown + Asymmetric Diagonal Waterfall Side Drape Trail
  const skirtGroup = new THREE.Group();
  const columnSkirtGeo = track(new THREE.CylinderGeometry(0.135, 0.255, 0.48, 26, 1, true));
  columnSkirtGeo.translate(0, -0.24, 0);
  const columnSkirt = new THREE.Mesh(columnSkirtGeo, mats.blueSapphireMat);
  columnSkirt.scale.set(0.88, 1, 1.02);
  columnSkirt.castShadow = true;
  columnSkirt.receiveShadow = true;
  skirtGroup.add(columnSkirt);

  // Cascading Cerulean Waterfall Side Trail on left hip (-Z) sweeping asymmetrically
  const waterfallGeo = track(
    new THREE.CylinderGeometry(0.142, 0.37, 0.54, 24, 1, true, 0, Math.PI * 0.95),
  );
  waterfallGeo.translate(0, -0.27, 0);
  const waterfall = new THREE.Mesh(waterfallGeo, mats.blueCeruleanMat);
  waterfall.rotation.set(0.06, -Math.PI * 0.65, -0.08);
  waterfall.scale.set(0.94, 1, 1.08);
  waterfall.castShadow = true;
  skirtGroup.add(waterfall);

  // Asymmetric silver-pearl diagonal hip drape arc
  const diagTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.195, 0.009, 8, 24, Math.PI * 1.1)),
    mats.silverPearlMat,
  );
  diagTrim.position.set(0, -0.11, -0.02);
  diagTrim.rotation.set(Math.PI / 2 + 0.34, 0.35, -0.35);
  skirtGroup.add(diagTrim);

  return {
    bodiceGroup,
    skirtGroup,
    shoeMat: mats.blueCeruleanMat,
    shoeBowMat: mats.pearlWhiteMat,
  };
}

export function createYukuDressMannequinGroup(dressId: "yellow" | "red" | "blue"): {
  group: THREE.Group;
  dispose: () => void;
} {
  const disposables: Array<{ dispose: () => void }> = [];
  const track: TrackFn = (item) => {
    disposables.push(item);
    return item;
  };
  const group = new THREE.Group();
  const mats = createSharedDressMaterials(track);

  const bustMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7e6ea,
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.25,
    }),
  );

  // Champagne-gold luxury boutique mannequin pedestal & dress form neck
  const basePlate = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.24, 0.27, 0.04, 24)),
    mats.goldTrimMat,
  );
  basePlate.position.y = 0.02;
  const standPole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.024, 0.72, 14)),
    mats.goldTrimMat,
  );
  standPole.position.y = 0.38;
  const neckFinial = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.042, 14, 12)),
    mats.goldTrimMat,
  );
  neckFinial.position.y = 1.24;
  group.add(basePlate, standPole, neckFinial);

  const parts =
    dressId === "yellow"
      ? buildYellowPartyDressParts(mats, bustMat, track)
      : dressId === "red"
        ? buildRedRoyalDressParts(mats, bustMat, track)
        : buildBlueDesignerDressParts(mats, bustMat, track);

  parts.bodiceGroup.position.set(0, 0.74, 0);
  parts.skirtGroup.position.set(0, 0.73, 0);
  group.add(parts.skirtGroup, parts.bodiceGroup);

  // Face mannequin gently toward showcase camera (+Z)
  group.rotation.y = -Math.PI / 2 + 0.24;

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };
  return { group, dispose };
}

export function createYukuGirlRig(maxAnisotropy: number): YukuGirlRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Dedicated soft contact shadow beneath Yuku
  const shadowTex = track(createContactShadowTexture());
  shadowTex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  const shadowGeo = track(new THREE.PlaneGeometry(1.02, 0.88));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.44,
    }),
  );
  const yukuShadow = new THREE.Mesh(shadowGeo, shadowMat);
  yukuShadow.position.y = 0.02;
  root.add(yukuShadow);

  // Slightly shorter than Boy (~0.91x scale for cute height difference)
  const bodyScaleGroup = new THREE.Group();
  bodyScaleGroup.scale.setScalar(0.91);
  root.add(bodyScaleGroup);

  // Semi-realistic warm PBR materials matching Boy's cinematic animated aesthetic
  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0ad88,
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.6,
    }),
  );
  const cheekBlushMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xec7892,
      roughness: 0.65,
      transparent: true,
      opacity: 0.28,
    }),
  );
  const hairMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x171116,
      roughness: 0.48,
      metalness: 0.09,
      clearcoat: 0.22,
      clearcoatRoughness: 0.38,
    }),
  );
  const dressRoseMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf48fb1,
      roughness: 0.56,
      metalness: 0.04,
      clearcoat: 0.16,
      clearcoatRoughness: 0.52,
      side: THREE.DoubleSide,
    }),
  );
  const dressBlushMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffd5e4,
      roughness: 0.58,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }),
  );
  const goldTrimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeac27a,
      roughness: 0.25,
      metalness: 0.78,
      clearcoat: 0.55,
    }),
  );
  const shoeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff0f5,
      roughness: 0.36,
      clearcoat: 0.35,
    }),
  );
  const shoeBowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe96d97,
      roughness: 0.48,
    }),
  );
  const clipFlowerMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffb3c9,
      emissive: 0xff759f,
      emissiveIntensity: 0.18,
      roughness: 0.35,
      clearcoat: 0.4,
    }),
  );

  // Body root for walking bounce & saddle sitting elevation
  const bodyRoot = new THREE.Group();
  bodyScaleGroup.add(bodyRoot);

  // Hips / Pelvis
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 0.77, 0);
  bodyRoot.add(hipsGroup);

  const pelvisMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 18, 14)), dressRoseMat);
  pelvisMesh.scale.set(0.86, 0.74, 0.98);
  pelvisMesh.castShadow = true;
  hipsGroup.add(pelvisMesh);

  // Layered Flowing Midi Skirt (pivoted at hips so sitting/breeze animation drapes cleanly)
  const skirtPivot = new THREE.Group();
  skirtPivot.position.set(0, 0.05, 0);
  hipsGroup.add(skirtPivot);

  const skirtGardenGroup = new THREE.Group();
  skirtPivot.add(skirtGardenGroup);

  const skirtOuterGeo = track(new THREE.CylinderGeometry(0.14, 0.33, 0.37, 26, 1, true));
  skirtOuterGeo.translate(0, -0.185, 0);
  const skirtOuter = new THREE.Mesh(skirtOuterGeo, dressRoseMat);
  skirtOuter.castShadow = true;
  skirtOuter.receiveShadow = true;
  skirtOuter.scale.set(0.92, 1, 1.05);

  const skirtUnderGeo = track(new THREE.CylinderGeometry(0.145, 0.355, 0.4, 26, 1, true));
  skirtUnderGeo.translate(0, -0.2, 0);
  const skirtUnder = new THREE.Mesh(skirtUnderGeo, dressBlushMat);
  skirtUnder.scale.set(0.92, 1, 1.05);

  const skirtGoldHem = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.325, 0.0085, 8, 28)),
    goldTrimMat,
  );
  skirtGoldHem.rotation.x = Math.PI / 2;
  skirtGoldHem.position.y = -0.365;
  skirtGoldHem.scale.set(0.92, 1.05, 1);

  skirtGardenGroup.add(skirtUnder, skirtOuter, skirtGoldHem);

  // Torso (Swappable Dress Bodices: Garden Pink, Yellow Party, Red Royal, Blue Designer)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.06, 0);
  hipsGroup.add(torsoPivot);

  const bodiceGardenGroup = new THREE.Group();
  torsoPivot.add(bodiceGardenGroup);

  const bodiceMesh = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.132, 0.27, 10, 18)),
    dressRoseMat,
  );
  bodiceMesh.position.set(0, 0.23, 0);
  bodiceMesh.scale.set(0.82, 1.02, 1.04);
  bodiceMesh.castShadow = true;
  bodiceGardenGroup.add(bodiceMesh);

  // Soft cream-blush sweetheart neckline upper yoke
  const upperChestMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.088, 0.125, 0.13, 18)),
    skinMat,
  );
  upperChestMesh.position.set(0.004, 0.405, 0);
  upperChestMesh.scale.set(0.84, 1, 1.04);
  bodiceGardenGroup.add(upperChestMesh);

  const necklineTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.105, 0.013, 10, 24)),
    dressBlushMat,
  );
  necklineTrim.rotation.x = Math.PI / 2 + 0.14;
  necklineTrim.position.set(0.012, 0.355, 0);
  necklineTrim.scale.set(0.84, 1.04, 1);
  bodiceGardenGroup.add(necklineTrim);

  // Champagne-gold ribbon belt + back/side bow detail
  const waistBelt = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.126, 0.016, 10, 24)),
    goldTrimMat,
  );
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.position.set(0, 0.035, 0);
  waistBelt.scale.set(0.84, 1.05, 1);
  bodiceGardenGroup.add(waistBelt);

  const bowKnot = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 10, 8)), goldTrimMat);
  bowKnot.position.set(-0.115, 0.035, 0);
  bodiceGardenGroup.add(bowKnot);
  for (const s of [-1, 1]) {
    const bowWing = new THREE.Mesh(track(new THREE.SphereGeometry(0.034, 10, 8)), goldTrimMat);
    bowWing.position.set(-0.122, 0.036, s * 0.032);
    bowWing.scale.set(0.45, 0.85, 1.25);
    bowWing.rotation.x = s * 0.32;
    bodiceGardenGroup.add(bowWing);
  }

  // Cute puff sleeve caps for Garden Pink dress
  const puffCapGeo = track(new THREE.SphereGeometry(0.072, 14, 12));
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(puffCapGeo, dressBlushMat);
    cap.position.set(0, 0.365, s * 0.135);
    cap.scale.set(1.0, 0.92, 0.85);
    cap.castShadow = true;
    bodiceGardenGroup.add(cap);
  }

  // Three Distinct Luxury Birthday Dresses (Yellow, Red, Blue)
  const sharedDressMats = createSharedDressMaterials(track);
  const yellowParts = buildYellowPartyDressParts(sharedDressMats, skinMat, track);
  const redParts = buildRedRoyalDressParts(sharedDressMats, skinMat, track);
  const blueParts = buildBlueDesignerDressParts(sharedDressMats, skinMat, track);

  const dressRegistry: Record<YukuDressId, DressOutfitParts> = {
    gardenPink: {
      bodiceGroup: bodiceGardenGroup,
      skirtGroup: skirtGardenGroup,
      shoeMat,
      shoeBowMat,
    },
    yellow: yellowParts,
    red: redParts,
    blue: blueParts,
  };

  for (const dId of ["yellow", "red", "blue"] as const) {
    const parts = dressRegistry[dId];
    parts.bodiceGroup.visible = false;
    parts.skirtGroup.visible = false;
    torsoPivot.add(parts.bodiceGroup);
    skirtPivot.add(parts.skirtGroup);
  }

  // Outfit-Change Magic Starlight Swirl Ring
  const dressSparkleTex = track(createParticleGlowTexture());
  const dressSparkleGroup = new THREE.Group();
  dressSparkleGroup.visible = false;
  bodyScaleGroup.add(dressSparkleGroup);
  const dressSparkleMat = track(
    new THREE.SpriteMaterial({
      map: dressSparkleTex,
      color: 0xffe09a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const dressSparkles: Array<{
    sprite: THREE.Sprite;
    angle: number;
    speed: number;
    yBase: number;
  }> = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(dressSparkleMat);
    const sc = 0.24 + (i % 3) * 0.08;
    sp.scale.set(sc, sc, 1);
    dressSparkleGroup.add(sp);
    dressSparkles.push({
      sprite: sp,
      angle: (i / 14) * Math.PI * 2,
      speed: 2.8 + (i % 3) * 0.65,
      yBase: 0.36 + (i % 4) * 0.24,
    });
  }

  // =========================================================================
  // HEAD, EXPRESSIVE FACE & FLOWING WAVY HAIR
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.465, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.05, 0.115, 14)), skinMat);
  neck.position.set(-0.002, 0.045, 0);
  neck.castShadow = true;
  headPivot.add(neck);

  // Cute softly rounded oval head
  const headMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.178, 28, 22)), skinMat);
  headMesh.position.set(0.008, 0.24, 0);
  headMesh.scale.set(0.94, 1.07, 0.91);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const jawMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 20, 16)), skinMat);
  jawMesh.position.set(0.034, 0.145, 0);
  jawMesh.scale.set(0.92, 0.88, 0.82);
  headPivot.add(jawMesh);

  const chinTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 12, 10)), skinMat);
  chinTip.position.set(0.088, 0.104, 0);
  chinTip.scale.set(0.85, 0.72, 0.88);
  headPivot.add(chinTip);

  // Ears + delicate gold-pearl jhumka earrings
  const earGeo = track(new THREE.SphereGeometry(0.033, 12, 10));
  const jhumkaGeo = track(new THREE.ConeGeometry(0.016, 0.028, 10));
  const pearlGeo = track(new THREE.SphereGeometry(0.01, 10, 8));
  const earrings: THREE.Group[] = [];

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(-0.014, 0.222, s * 0.162);
    ear.scale.set(0.62, 1.0, 0.46);
    headPivot.add(ear);

    const earringGroup = new THREE.Group();
    earringGroup.position.set(-0.012, 0.19, s * 0.168);
    const jhumkaBell = new THREE.Mesh(jhumkaGeo, goldTrimMat);
    jhumkaBell.position.y = -0.018;
    const jhumkaPearl = new THREE.Mesh(pearlGeo, shoeMat);
    jhumkaPearl.position.y = -0.035;
    earringGroup.add(jhumkaBell, jhumkaPearl);
    headPivot.add(earringGroup);
    earrings.push(earringGroup);
  }

  // Hair Crown + Soft Side-Parted Forehead Sweeps + Flowing Wavy Back Hair
  const hairCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.188, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  hairCap.position.set(-0.014, 0.265, 0);
  hairCap.scale.set(0.98, 1.05, 0.95);
  hairCap.rotation.z = 0.22;
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  // Soft curved bangs framing forehead
  const bangGeo = track(new THREE.SphereGeometry(0.072, 14, 12));
  const leftBang = new THREE.Mesh(bangGeo, hairMat);
  leftBang.position.set(0.116, 0.372, -0.068);
  leftBang.scale.set(0.92, 0.64, 1.12);
  leftBang.rotation.set(0.28, 0.2, -0.42);
  const rightBang = new THREE.Mesh(bangGeo, hairMat);
  rightBang.position.set(0.104, 0.382, 0.056);
  rightBang.scale.set(1.06, 0.66, 1.18);
  rightBang.rotation.set(-0.34, -0.18, -0.46);
  headPivot.add(leftBang, rightBang);

  // Face-framing front side tresses (animated gently in breeze)
  const frontLocks: Array<{ mesh: THREE.Mesh; baseRotZ: number; phase: number }> = [];
  const frontLockGeo = track(new THREE.CapsuleGeometry(0.034, 0.2, 8, 12));
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(frontLockGeo, hairMat);
    lock.position.set(0.042, 0.16, s * 0.155);
    lock.rotation.set(s * -0.12, 0, -0.06);
    lock.castShadow = true;
    headPivot.add(lock);
    frontLocks.push({ mesh: lock, baseRotZ: -0.06, phase: s * 0.9 });
  }

  // Flowing wavy back hair curtain (sways in breeze & streams backward on tandem bike!)
  const backHairGroup = new THREE.Group();
  backHairGroup.position.set(-0.095, 0.25, 0);
  headPivot.add(backHairGroup);

  const hairBackUpper = new THREE.Mesh(track(new THREE.SphereGeometry(0.172, 20, 16)), hairMat);
  hairBackUpper.position.set(-0.015, 0.01, 0);
  hairBackUpper.scale.set(0.84, 1.05, 0.96);
  hairBackUpper.castShadow = true;
  backHairGroup.add(hairBackUpper);

  const waveStrandGeo = track(new THREE.CapsuleGeometry(0.062, 0.36, 10, 14));
  const waveTipGeo = track(new THREE.SphereGeometry(0.056, 12, 10));
  const backStrands: Array<{ group: THREE.Group; baseRotZ: number; phase: number }> = [];
  const strandOffsets: Array<[number, number, number]> = [
    [-0.048, -0.22, 0],
    [-0.036, -0.21, -0.088],
    [-0.036, -0.21, 0.088],
    [-0.018, -0.18, -0.145],
    [-0.018, -0.18, 0.145],
  ];
  strandOffsets.forEach(([sx, sy, sz], idx) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(sx, 0, sz);
    const strand = new THREE.Mesh(waveStrandGeo, hairMat);
    strand.position.set(0, sy, 0);
    strand.castShadow = true;
    const tip = new THREE.Mesh(waveTipGeo, hairMat);
    tip.position.set(-0.012, sy - 0.18, 0);
    tip.scale.set(0.88, 1.15, 0.92);
    sGroup.add(strand, tip);
    sGroup.rotation.z = -0.14;
    backHairGroup.add(sGroup);
    backStrands.push({ group: sGroup, baseRotZ: -0.14, phase: idx * 0.75 });
  });

  // Cute Rose-Gold Flower Hair Clip on right side
  const hairClipGroup = new THREE.Group();
  hairClipGroup.position.set(0.065, 0.355, 0.142);
  hairClipGroup.rotation.set(0.45, 0.35, -0.25);
  const clipPetalGeo = track(new THREE.SphereGeometry(0.02, 10, 8));
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const petal = new THREE.Mesh(clipPetalGeo, clipFlowerMat);
    petal.position.set(Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0);
    petal.scale.set(1, 0.72, 0.52);
    hairClipGroup.add(petal);
  }
  const clipCore = new THREE.Mesh(track(new THREE.SphereGeometry(0.013, 10, 8)), goldTrimMat);
  hairClipGroup.add(clipCore);
  headPivot.add(hairClipGroup);

  // Cute Sparkly Eyes with Curved Eyelashes + Blinking Lids + Soft Arched Brows
  const scleraMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xfcfaf8, roughness: 0.12, clearcoat: 0.92 }),
  );
  const irisMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x24140f, roughness: 0.08, clearcoat: 1.0 }),
  );
  const pupilMat = track(new THREE.MeshBasicMaterial({ color: 0x090607 }));
  const catchMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const lashMat = track(new THREE.MeshStandardMaterial({ color: 0x120d10, roughness: 0.5 }));
  const bindiMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd62856,
      emissive: 0x610a24,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    }),
  );

  const eyeGeo = track(new THREE.SphereGeometry(0.031, 16, 14));
  const irisGeo = track(new THREE.SphereGeometry(0.021, 14, 12));
  const pupilGeo = track(new THREE.SphereGeometry(0.0115, 10, 10));
  const catchGeo = track(new THREE.SphereGeometry(0.0062, 8, 8));
  const catchSmallGeo = track(new THREE.SphereGeometry(0.0034, 6, 6));
  const lidGeo = track(new THREE.SphereGeometry(0.0335, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const lashArcGeo = track(new THREE.TorusGeometry(0.029, 0.0042, 6, 14, Math.PI * 0.78));
  const browGeo = track(new THREE.CapsuleGeometry(0.0065, 0.044, 4, 8));

  const eyeLids: THREE.Mesh[] = [];
  const eyebrows: THREE.Mesh[] = [];
  const cheeks: THREE.Mesh[] = [];

  for (const s of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0.158, 0.252, s * 0.062);

    const sclera = new THREE.Mesh(eyeGeo, scleraMat);
    sclera.scale.set(0.56, 0.94, 0.96);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(0.013, 0, s * -0.002);
    iris.scale.set(0.66, 1.0, 0.96);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0.0205, 0, s * -0.002);
    pupil.scale.set(0.5, 1.0, 1.0);
    eyeGroup.add(pupil);

    const catchLight = new THREE.Mesh(catchGeo, catchMat);
    catchLight.position.set(0.0245, 0.0095, s * 0.0075);
    const catchLight2 = new THREE.Mesh(catchSmallGeo, catchMat);
    catchLight2.position.set(0.024, -0.0075, s * -0.0065);
    eyeGroup.add(catchLight, catchLight2);

    // Pretty upper curved eyelashes
    const upperLash = new THREE.Mesh(lashArcGeo, lashMat);
    upperLash.position.set(0.012, 0.006, 0);
    upperLash.rotation.set(0, Math.PI / 2, Math.PI * 0.11);
    eyeGroup.add(upperLash);

    const lid = new THREE.Mesh(lidGeo, skinMat);
    lid.scale.set(0.65, 1.0, 1.0);
    lid.rotation.z = -Math.PI * 0.56;
    eyeGroup.add(lid);
    eyeLids.push(lid);

    headPivot.add(eyeGroup);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.rotation.x = Math.PI / 2;
    brow.rotation.y = s * 0.12;
    brow.position.set(0.165, 0.298, s * 0.062);
    headPivot.add(brow);
    eyebrows.push(brow);

    const cheek = new THREE.Mesh(track(new THREE.SphereGeometry(0.033, 12, 10)), cheekBlushMat);
    cheek.position.set(0.145, 0.204, s * 0.088);
    cheek.scale.set(0.42, 0.66, 0.94);
    headPivot.add(cheek);
    cheeks.push(cheek);
  }

  // Cute tiny ruby bindi on forehead
  const bindi = new THREE.Mesh(track(new THREE.SphereGeometry(0.0065, 10, 8)), bindiMat);
  bindi.position.set(0.174, 0.308, 0);
  bindi.scale.set(0.45, 1, 1);
  headPivot.add(bindi);

  // Delicate Nose
  const noseBridge = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.009, 0.036, 4, 8)), skinMat);
  noseBridge.position.set(0.18, 0.228, 0);
  noseBridge.rotation.z = -0.22;
  const noseTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.0135, 12, 10)), skinMat);
  noseTip.position.set(0.191, 0.208, 0);
  noseTip.scale.set(0.95, 0.84, 0.92);
  headPivot.add(noseBridge, noseTip);

  // Sweet Smiling & Joyful Mouths
  const lipMat = track(new THREE.MeshStandardMaterial({ color: 0xc24967, roughness: 0.36 }));
  const teethMat = track(new THREE.MeshStandardMaterial({ color: 0xfefaf6, roughness: 0.2 }));

  const sweetSmile = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.028, 0.0068, 10, 18, Math.PI * 0.78)),
    lipMat,
  );
  sweetSmile.position.set(0.169, 0.161, 0);
  sweetSmile.rotation.set(0, Math.PI / 2, Math.PI * 1.11);
  headPivot.add(sweetSmile);

  const happySmileGroup = new THREE.Group();
  happySmileGroup.position.set(0.171, 0.158, 0);
  const happyArc = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.034, 0.0074, 10, 18, Math.PI * 0.86)),
    lipMat,
  );
  happyArc.rotation.set(0, Math.PI / 2, Math.PI * 1.07);
  const happyTeeth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 14, 1, false, 0, Math.PI)),
    teethMat,
  );
  happyTeeth.rotation.set(0, 0, Math.PI / 2);
  happyTeeth.scale.set(0.55, 1, 0.88);
  happySmileGroup.add(happyArc, happyTeeth);
  happySmileGroup.visible = false;
  headPivot.add(happySmileGroup);

  // =========================================================================
  // ARTICULATED ARMS (Puff Short Sleeves -> Graceful Forearms + Gold Bangle + Hands)
  // =========================================================================
  const upperArmGeo = track(new THREE.CapsuleGeometry(0.034, 0.155, 8, 12));
  upperArmGeo.translate(0, -0.088, 0);
  const forearmGeo = track(new THREE.CapsuleGeometry(0.027, 0.17, 8, 12));
  forearmGeo.translate(0, -0.095, 0);
  const palmGeo = track(new THREE.SphereGeometry(0.031, 12, 10));
  palmGeo.scale(0.86, 1.14, 0.7);
  const thumbGeo = track(new THREE.CapsuleGeometry(0.0082, 0.022, 4, 6));
  const bangleGeo = track(new THREE.TorusGeometry(0.031, 0.0045, 8, 16));

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0, 0.355, side * 0.156);
    const upper = new THREE.Mesh(upperArmGeo, skinMat);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.182, 0);
    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    if (side === 1) {
      const bangle = new THREE.Mesh(bangleGeo, goldTrimMat);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.set(0, -0.165, 0);
      elbow.add(bangle);
    }

    const hand = new THREE.Group();
    hand.position.set(0, -0.195, 0);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.castShadow = true;
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(0.02, -0.004, side * -0.013);
    thumb.rotation.z = -0.48;
    hand.add(palm, thumb);

    elbow.add(hand);
    shoulder.add(elbow);
    torsoPivot.add(shoulder);
    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // =========================================================================
  // ARTICULATED LEGS + CREAM-ROSE MARY-JANE SHOES
  // =========================================================================
  const thighGeo = track(new THREE.CapsuleGeometry(0.047, 0.23, 8, 12));
  thighGeo.translate(0, -0.125, 0);
  const shinGeo = track(new THREE.CapsuleGeometry(0.038, 0.23, 8, 12));
  shinGeo.translate(0, -0.125, 0);
  const shoeBodyGeo = track(new THREE.CapsuleGeometry(0.039, 0.088, 8, 12));
  shoeBodyGeo.rotateZ(Math.PI / 2);

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(0, -0.02, side * 0.076);
    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.265, 0);
    const shin = new THREE.Mesh(shinGeo, skinMat);
    shin.castShadow = true;

    const shoe = new THREE.Group();
    shoe.position.set(0.028, -0.27, 0);
    const shoeUpper: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(
      shoeBodyGeo,
      shoeMat,
    );
    shoeUpper.castShadow = true;
    const shoeBow: THREE.Mesh<THREE.SphereGeometry, THREE.Material> = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.016, 10, 8)),
      shoeBowMat,
    );
    shoeBow.position.set(0.035, 0.025, 0);
    shoeBow.scale.set(0.7, 0.65, 1.35);
    shoe.add(shoeUpper, shoeBow);

    knee.add(shin, shoe);
    hip.add(knee);
    hipsGroup.add(hip);
    return { hip, knee, shoe, shoeUpper, shoeBow };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  let activeDress: YukuDressId = "gardenPink";
  let dressTransitionTimer = 0;

  const setDress: YukuGirlRig["setDress"] = (dress, animateTransition = true) => {
    const changed = activeDress !== dress;
    activeDress = dress;
    (Object.keys(dressRegistry) as YukuDressId[]).forEach((id) => {
      const isSelected = id === dress;
      dressRegistry[id].bodiceGroup.visible = isSelected;
      dressRegistry[id].skirtGroup.visible = isSelected;
    });
    const activeParts = dressRegistry[dress];
    for (const leg of [leftLeg, rightLeg]) {
      leg.shoeUpper.material = activeParts.shoeMat;
      leg.shoeBow.material = activeParts.shoeBowMat;
    }
    if (changed && animateTransition) {
      dressTransitionTimer = 0.95;
    }
  };

  let blinkTimer = 1.9;

  const updateAnimation: YukuGirlRig["updateAnimation"] = ({
    elapsed,
    delta,
    yukuPos,
    yukuYaw,
    walkCycle,
    speed,
    mode,
    mountT,
    dismountT = 0,
    turnT,
    headYawOffset = 0,
    headPitchOffset = 0,
    breezeStrength = 0.45,
    expression,
    crankRot = 0,
  }) => {
    const dt = Math.min(delta, 0.05);

    root.position.copy(yukuPos);
    root.rotation.y = yukuYaw;

    // Outfit transition sparkle swirl & happy twirl
    if (dressTransitionTimer > 0) {
      dressTransitionTimer = Math.max(0, dressTransitionTimer - dt);
      const tNorm = 1 - dressTransitionTimer / 0.95;
      const twirlEase = tNorm * tNorm * (3 - 2 * tNorm);
      bodyScaleGroup.rotation.y = twirlEase * Math.PI * 2;
      const popScale = 0.86 + THREE.MathUtils.smoothstep(tNorm, 0.08, 0.52) * 0.14;
      dressRegistry[activeDress].skirtGroup.scale.setScalar(popScale);

      dressSparkleGroup.visible = true;
      dressSparkleMat.opacity = Math.sin(tNorm * Math.PI) * 0.92;
      for (const sp of dressSparkles) {
        const a = sp.angle + elapsed * sp.speed;
        const rad = 0.42 + Math.sin(tNorm * Math.PI) * 0.24;
        sp.sprite.position.set(Math.cos(a) * rad, sp.yBase + tNorm * 0.55, Math.sin(a) * rad);
      }
    } else {
      bodyScaleGroup.rotation.y = THREE.MathUtils.damp(bodyScaleGroup.rotation.y, 0, 12, dt);
      dressRegistry[activeDress].skirtGroup.scale.setScalar(1);
      dressSparkleGroup.visible = false;
      dressSparkleMat.opacity = 0;
    }

    // Smooth walk bounce & tandem rear saddle height offset
    const walkBob = mode === "walking" ? Math.abs(Math.sin(walkCycle)) * 0.038 : 0;
    const passengerSaddleY = 0.235;
    let bodyY = walkBob;
    if (mode === "ridingPassenger") {
      bodyY = passengerSaddleY + Math.sin(crankRot * 2 + 0.6) * 0.01 * Math.min(1, speed);
    } else if (mode === "mounting") {
      const m = THREE.MathUtils.smoothstep(mountT, 0, 1);
      bodyY = m * passengerSaddleY + Math.sin(m * Math.PI) * 0.15;
    } else if (mode === "dismounting") {
      const d = THREE.MathUtils.smoothstep(dismountT, 0, 1);
      bodyY = (1 - d) * passengerSaddleY + Math.sin(d * Math.PI) * 0.14;
    } else if (mode === "takingHand") {
      bodyY = Math.sin(elapsed * 3.4) * 0.008;
    }
    bodyRoot.position.y = bodyY;

    // Gentle wind flowing through hair strands, front locks, earrings & skirt
    const windAmp = breezeStrength * (mode === "ridingPassenger" ? 1.65 : 0.75);
    const rideBackStream =
      mode === "ridingPassenger" ? -0.22 * Math.min(1.2, 0.4 + speed * 0.25) : 0;

    backHairGroup.rotation.z = THREE.MathUtils.damp(
      backHairGroup.rotation.z,
      rideBackStream + Math.sin(elapsed * 3.6) * 0.045 * windAmp,
      7,
      dt,
    );
    for (const s of backStrands) {
      s.group.rotation.z =
        s.baseRotZ + Math.sin(elapsed * 4.8 + s.phase) * 0.065 * windAmp + rideBackStream * 0.4;
      s.group.rotation.x = Math.cos(elapsed * 3.9 + s.phase) * 0.035 * windAmp;
    }
    for (const fl of frontLocks) {
      fl.mesh.rotation.z =
        fl.baseRotZ + Math.sin(elapsed * 4.4 + fl.phase) * 0.042 * windAmp + rideBackStream * 0.3;
    }
    for (let i = 0; i < earrings.length; i++) {
      earrings[i]!.rotation.z = Math.sin(elapsed * 4.1 + i) * 0.08 * windAmp;
    }

    // Skirt drapes naturally when standing vs seated on rear saddle
    const sitBlend =
      mode === "ridingPassenger"
        ? 1
        : mode === "mounting"
          ? THREE.MathUtils.smoothstep(mountT, 0, 1)
          : mode === "dismounting"
            ? 1 - THREE.MathUtils.smoothstep(dismountT, 0, 1)
            : 0;
    const targetSkirtPitch = sitBlend * 0.34 + Math.sin(elapsed * 4.2) * 0.022 * windAmp;
    const targetSkirtScaleZ = THREE.MathUtils.lerp(1.05, 1.24, sitBlend);
    const targetSkirtScaleX = THREE.MathUtils.lerp(0.92, 1.18, sitBlend);
    skirtPivot.rotation.z = THREE.MathUtils.damp(skirtPivot.rotation.z, targetSkirtPitch, 9, dt);
    skirtOuter.scale.set(
      THREE.MathUtils.damp(skirtOuter.scale.x, targetSkirtScaleX, 9, dt),
      1,
      THREE.MathUtils.damp(skirtOuter.scale.z, targetSkirtScaleZ, 9, dt),
    );
    skirtUnder.scale.copy(skirtOuter.scale);

    // Natural eye blinking
    blinkTimer -= dt;
    let lidClose = 0;
    if (blinkTimer <= 0) {
      const blinkProg = -blinkTimer / 0.15;
      if (blinkProg >= 1) {
        blinkTimer = 2.2 + (Math.cos(elapsed * 3.1) + 1) * 1.1;
      } else {
        lidClose = Math.sin(blinkProg * Math.PI);
      }
    }
    for (const lid of eyeLids) {
      lid.rotation.z = THREE.MathUtils.lerp(-Math.PI * 0.56, 0.1, lidClose);
    }

    // Facial expressions + shy rosy cheeks
    const isBrightSmile =
      expression === "happy" || expression === "excited" || expression === "loving";
    sweetSmile.visible = !isBrightSmile;
    happySmileGroup.visible = isBrightSmile;

    const targetBlush = expression === "shy" ? 0.52 : expression === "loving" ? 0.38 : 0.26;
    cheekBlushMat.opacity = THREE.MathUtils.damp(cheekBlushMat.opacity, targetBlush, 6, dt);

    const browY =
      expression === "excited" || expression === "happy"
        ? 0.308
        : expression === "shy"
          ? 0.303
          : 0.298;
    eyebrows[0]!.position.y = browY;
    eyebrows[1]!.position.y = browY;
    eyebrows[0]!.rotation.y = expression === "shy" ? -0.18 : -0.12;
    eyebrows[1]!.rotation.y = expression === "shy" ? 0.18 : 0.12;

    // Torso lean & expressive cute head tilts
    let targetTorsoLean = Math.sin(elapsed * 2.2) * 0.018;
    if (mode === "ridingPassenger") {
      targetTorsoLean = -0.17;
    } else if (mode === "mounting") {
      targetTorsoLean = THREE.MathUtils.lerp(
        -0.04,
        -0.17,
        THREE.MathUtils.smoothstep(mountT, 0, 1),
      );
    } else if (mode === "dismounting") {
      targetTorsoLean = THREE.MathUtils.lerp(-0.17, 0, THREE.MathUtils.smoothstep(dismountT, 0, 1));
    } else if (mode === "walking") {
      targetTorsoLean = -0.045;
    } else if (mode === "shy") {
      targetTorsoLean = 0.03 + Math.sin(elapsed * 2.8) * 0.014;
    } else if (mode === "takingHand") {
      targetTorsoLean = -0.05;
    }
    torsoPivot.rotation.z = THREE.MathUtils.damp(torsoPivot.rotation.z, targetTorsoLean, 9, dt);

    const targetHeadPitch =
      headPitchOffset +
      (mode === "ridingPassenger"
        ? 0.1 + Math.sin(elapsed * 2.2) * 0.02
        : mode === "shy"
          ? -0.06
          : Math.sin(elapsed * 1.9) * 0.024);
    const targetHeadYaw =
      headYawOffset +
      (mode === "shy" ? Math.sin(elapsed * 1.8) * 0.08 : Math.sin(elapsed * 1.2) * 0.04 * turnT);
    const targetHeadRoll =
      mode === "shy"
        ? 0.11 + Math.sin(elapsed * 2.1) * 0.03
        : expression === "loving" || mode === "takingHand"
          ? -0.08 + Math.sin(elapsed * 1.5) * 0.025
          : Math.sin(elapsed * 1.4) * 0.03 * turnT;

    headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, targetHeadPitch, 8, dt);
    headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, targetHeadYaw, 8, dt);
    headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, targetHeadRoll, 7, dt);

    // Leg poses (standing, walking, comfortably seated on rear tandem saddle with feet on footrests)
    const walkSwing = Math.sin(walkCycle) * 0.48;
    const walkKneeL = -Math.max(0, -Math.sin(walkCycle + 0.6)) * 0.54 - 0.05;
    const walkKneeR = -Math.max(0, Math.sin(walkCycle + 0.6)) * 0.54 - 0.05;

    const rideHip = 0.84 + Math.sin(crankRot * 0.5) * 0.02 * Math.min(1, speed);
    const rideKnee = -1.24;

    let lHip = 0.03;
    let lKnee = -0.04;
    let rHip = -0.03;
    let rKnee = -0.04;

    if (mode === "walking") {
      lHip = walkSwing;
      lKnee = walkKneeL;
      rHip = -walkSwing;
      rKnee = walkKneeR;
    } else if (mode === "ridingPassenger") {
      lHip = rideHip;
      lKnee = rideKnee;
      rHip = rideHip;
      rKnee = rideKnee;
    } else if (mode === "mounting") {
      const m = THREE.MathUtils.smoothstep(mountT, 0, 1);
      lHip = THREE.MathUtils.lerp(0.03, rideHip, m);
      lKnee = THREE.MathUtils.lerp(-0.04, rideKnee, m);
      rHip = THREE.MathUtils.lerp(-0.03, rideHip, m);
      rKnee = THREE.MathUtils.lerp(-0.04, rideKnee, m);
    } else if (mode === "dismounting") {
      const d = THREE.MathUtils.smoothstep(dismountT, 0, 1);
      lHip = THREE.MathUtils.lerp(rideHip, 0.03, d);
      lKnee = THREE.MathUtils.lerp(rideKnee, -0.04, d);
      rHip = THREE.MathUtils.lerp(rideHip, -0.03, d);
      rKnee = THREE.MathUtils.lerp(rideKnee, -0.04, d);
    }

    leftLeg.hip.rotation.z = THREE.MathUtils.damp(leftLeg.hip.rotation.z, lHip, 10, dt);
    leftLeg.knee.rotation.z = THREE.MathUtils.damp(leftLeg.knee.rotation.z, lKnee, 10, dt);
    rightLeg.hip.rotation.z = THREE.MathUtils.damp(rightLeg.hip.rotation.z, rHip, 10, dt);
    rightLeg.knee.rotation.z = THREE.MathUtils.damp(rightLeg.knee.rotation.z, rKnee, 10, dt);

    // Arm poses (standing, walking, waving, shy, takingHand, ridingPassenger holding rear grab bars)
    let lShZ = -0.07;
    let lShX = -0.14;
    let lElZ = 0.28;
    let rShZ = 0.07;
    let rShX = 0.14;
    let rElZ = 0.28;

    if (mode === "walking") {
      lShZ = -walkSwing * 0.58;
      rShZ = walkSwing * 0.58;
      lElZ = 0.34;
      rElZ = 0.34;
    } else if (mode === "waving") {
      rShZ = 1.85 + Math.sin(elapsed * 5.2) * 0.18;
      rShX = 0.24;
      rElZ = 0.72 + Math.sin(elapsed * 5.2) * 0.12;
      lShZ = -0.06;
      lShX = -0.14;
      lElZ = 0.34;
    } else if (mode === "shy") {
      lShZ = 0.36;
      lShX = -0.26;
      lElZ = 1.15 + Math.sin(elapsed * 2.5) * 0.06;
      rShZ = 0.36;
      rShX = 0.26;
      rElZ = 1.15 + Math.cos(elapsed * 2.5) * 0.06;
    } else if (mode === "takingHand") {
      // Extends right hand sweetly forward to meet Boy's extended hand
      rShZ = 0.96 + Math.sin(elapsed * 2.6) * 0.04;
      rShX = 0.12;
      rElZ = 0.24;
      lShZ = 0.22;
      lShX = -0.18;
      lElZ = 0.62;
    } else if (mode === "ridingPassenger" || mode === "mounting") {
      const grip = mode === "ridingPassenger" ? 1 : THREE.MathUtils.smoothstep(mountT, 0, 1);
      lShZ = THREE.MathUtils.lerp(0.28, 0.82, grip);
      lShX = THREE.MathUtils.lerp(-0.14, 0.06, grip);
      lElZ = THREE.MathUtils.lerp(0.32, 0.42, grip);
      rShZ = THREE.MathUtils.lerp(0.28, 0.82, grip);
      rShX = THREE.MathUtils.lerp(0.14, -0.06, grip);
      rElZ = THREE.MathUtils.lerp(0.32, 0.42, grip);
    } else if (mode === "dismounting") {
      const d = THREE.MathUtils.smoothstep(dismountT, 0, 1);
      lShZ = THREE.MathUtils.lerp(0.82, -0.07, d);
      lShX = THREE.MathUtils.lerp(0.06, -0.14, d);
      lElZ = THREE.MathUtils.lerp(0.42, 0.28, d);
      rShZ = THREE.MathUtils.lerp(0.82, 0.07, d);
      rShX = THREE.MathUtils.lerp(-0.06, 0.14, d);
      rElZ = THREE.MathUtils.lerp(0.42, 0.28, d);
    }

    leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, lShZ, 8, dt);
    leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, lShX, 8, dt);
    leftArm.elbow.rotation.z = THREE.MathUtils.damp(leftArm.elbow.rotation.z, lElZ, 8, dt);

    rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, rShZ, 8, dt);
    rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, rShX, 8, dt);
    rightArm.elbow.rotation.z = THREE.MathUtils.damp(rightArm.elbow.rotation.z, rElZ, 8, dt);
  };

  const headWorldPos = (target: THREE.Vector3) => {
    headPivot.getWorldPosition(target);
    return target;
  };

  const rightHandWorldPos = (target: THREE.Vector3) => {
    rightArm.hand.getWorldPosition(target);
    return target;
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    root,
    headWorldPos,
    rightHandWorldPos,
    setDress,
    updateAnimation,
    dispose,
  };
}
