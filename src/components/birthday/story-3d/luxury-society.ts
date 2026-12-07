import * as THREE from "three";

import { pathCenterZ } from "./garden-world";

export const SOCIETY_GATE_X = 53.5;
export const FOUNTAIN_PLAZA_X = 89.2;
export const DREAM_HOME_X = 120.5;
export const DREAM_HOME_PARK_X = 111.6;

/**
 * C1-continuous boulevard centerline continuing seamlessly from `pathCenterZ(x)` at x = 51.0
 * into a wide gently curving luxury avenue leading straight to the cul-de-sac Dream House.
 */
export function societyRoadZ(x: number): number {
  if (x <= 51) {
    return pathCenterZ(x);
  }
  const t = THREE.MathUtils.clamp((x - 51) / 14, 0, 1);
  const s = t * t * (3 - 2 * t);
  const gentleBoulevard = Math.sin((x - 51) * 0.055) * 0.65;
  return THREE.MathUtils.lerp(pathCenterZ(x), gentleBoulevard, s);
}

export interface LuxurySocietyHandle {
  group: THREE.Group;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

type DropletAgent = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
};

const _dummy = new THREE.Object3D();

export function createLuxurySociety(maxAnisotropy: number, isMobile: boolean): LuxurySocietyHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared Architectural & Landscaping Materials
  const lawnMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b6e44,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const distantTreeRidgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c4a38,
      roughness: 0.95,
    }),
  );
  const roadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3a3740,
      roughness: 0.82,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const curbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6ddd0,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  const roseQuartzMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4cdd6,
      roughness: 0.5,
      metalness: 0.08,
      clearcoat: 0.25,
    }),
  );
  const travertineMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf5ece0,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );
  const warmPlasterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfaf3eb,
      roughness: 0.68,
      metalness: 0.02,
    }),
  );
  const creamStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeadbc8,
      roughness: 0.7,
      metalness: 0.04,
    }),
  );
  const charcoalTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x262830,
      roughness: 0.56,
      metalness: 0.24,
    }),
  );
  const slateRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2b3140,
      roughness: 0.55,
      metalness: 0.22,
    }),
  );
  const royalRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c2635,
      roughness: 0.58,
      metalness: 0.16,
    }),
  );
  const roseGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeab99e,
      roughness: 0.25,
      metalness: 0.78,
      clearcoat: 0.6,
    }),
  );
  const goldAccentMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeac57d,
      roughness: 0.24,
      metalness: 0.82,
      clearcoat: 0.6,
    }),
  );
  const cedarWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9b623c,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const wroughtIronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2028,
      roughness: 0.42,
      metalness: 0.72,
    }),
  );
  const glassWindowMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffd79e,
      emissive: 0xffa65c,
      emissiveIntensity: 0.72,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 0.95,
    }),
  );
  const clearConservatoryGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff0dd,
      emissive: 0xffbc78,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.68,
      clearcoat: 1.0,
    }),
  );
  const warmGlowBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff6dc,
      emissive: 0xffc670,
      emissiveIntensity: 1.65,
      roughness: 0.18,
    }),
  );
  const waterPoolMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x4bc5d6,
      emissive: 0x195e72,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const hedgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2f683c,
      roughness: 0.84,
    }),
  );
  const blushRoseMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff8bb2,
      emissive: 0x52122b,
      emissiveIntensity: 0.22,
      roughness: 0.45,
    }),
  );
  const ivoryRoseMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4ed,
      emissive: 0x451a2b,
      emissiveIntensity: 0.14,
      roughness: 0.45,
    }),
  );
  const barkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x594235,
      roughness: 0.9,
    }),
  );

  // Subtle checkerboard/stone texture on road surface via procedural DataTexture or roughness anisotropy
  void maxAnisotropy;

  // =========================================================================
  // 1. CONTINUOUS ESTATE LAWN & DISTANT HORIZON TREE BELT (x = 50.5 .. 148)
  // =========================================================================
  const estateLawnGeo = track(new THREE.PlaneGeometry(100, 114, 1, 1));
  estateLawnGeo.rotateX(-Math.PI / 2);
  const estateLawn = new THREE.Mesh(estateLawnGeo, lawnMat);
  estateLawn.position.set(100, 0.015, 0);
  estateLawn.receiveShadow = true;
  group.add(estateLawn);

  // Distant green perimeter horizon mounds behind estates & Dream Home
  const horizonRidgeSpecs: Array<[number, number, number, number, number]> = [
    [76, -34, 24, 5.4, 10],
    [108, -36, 26, 6.2, 11],
    [136, -24, 18, 6.0, 14],
    [138, 4, 16, 6.6, 18],
    [134, 28, 20, 5.8, 12],
    [96, 36, 26, 5.6, 11],
  ];
  for (const [rx, rz, rw, rh, rd] of horizonRidgeSpecs) {
    const rGeo = track(new THREE.SphereGeometry(1, 18, 10));
    rGeo.scale(rw, rh, rd);
    const ridge = new THREE.Mesh(rGeo, distantTreeRidgeMat);
    ridge.position.set(rx, -0.5, rz);
    group.add(ridge);
  }

  // =========================================================================
  // 2. PAVED LUXURY BOULEVARD & RAISED TRAVERTINE CURBS + CUL-DE-SAC PLAZA
  // =========================================================================
  const roadStartX = 50.8;
  const roadEndX = 114.2;
  const roadSegments = 120;
  const roadPos: number[] = [];
  const roadUvs: number[] = [];
  const roadIdx: number[] = [];

  const leftCurbPos: number[] = [];
  const rightCurbPos: number[] = [];
  const curbIdx: number[] = [];

  for (let i = 0; i <= roadSegments; i++) {
    const t = i / roadSegments;
    const x = THREE.MathUtils.lerp(roadStartX, roadEndX, t);
    const cz = societyRoadZ(x);
    const dx = 0.1;
    const dz = societyRoadZ(x + dx) - cz;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;

    // Smoothly widen from garden path (2.5m) into 4.8m luxury society boulevard after x=51
    const widen = THREE.MathUtils.smoothstep(x, 51.0, 56.0);
    const halfW = THREE.MathUtils.lerp(1.24, 2.38, widen);

    roadPos.push(x + nx * halfW, 0.044, cz + nz * halfW);
    roadPos.push(x - nx * halfW, 0.044, cz - nz * halfW);
    roadUvs.push(0, t * 24, 1, t * 24);

    // Raised outer stone curbs
    const curbInner = halfW;
    const curbOuter = halfW + 0.24;
    leftCurbPos.push(x + nx * curbOuter, 0.088, cz + nz * curbOuter);
    leftCurbPos.push(x + nx * curbInner, 0.088, cz + nz * curbInner);

    rightCurbPos.push(x - nx * curbInner, 0.088, cz - nz * curbInner);
    rightCurbPos.push(x - nx * curbOuter, 0.088, cz - nz * curbOuter);

    if (i < roadSegments) {
      const base = i * 2;
      roadIdx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      curbIdx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const buildStripMesh = (pos: number[], idx: number[], mat: THREE.Material) => {
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  };

  group.add(buildStripMesh(roadPos, roadIdx, roadMat));
  group.add(buildStripMesh(leftCurbPos, curbIdx, curbMat));
  group.add(buildStripMesh(rightCurbPos, curbIdx, curbMat));

  // Grand Circular Rose-Quartz & Travertine Courtyard at End of Boulevard in front of Dream Home
  const courtyardZ = societyRoadZ(DREAM_HOME_PARK_X);
  const courtyardOuter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(6.8, 7.0, 0.06, 40)),
    curbMat,
  );
  courtyardOuter.position.set(DREAM_HOME_PARK_X + 1.2, 0.028, courtyardZ);
  courtyardOuter.receiveShadow = true;
  const courtyardInner = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.6, 5.7, 0.068, 40)),
    roseQuartzMat,
  );
  courtyardInner.position.set(DREAM_HOME_PARK_X + 1.2, 0.032, courtyardZ);
  courtyardInner.receiveShadow = true;
  group.add(courtyardOuter, courtyardInner);

  // =========================================================================
  // 3. GRAND SOCIETY ENTRANCE GATEHOUSE (x = SOCIETY_GATE_X = 53.5)
  // =========================================================================
  const gateGroup = new THREE.Group();
  const gateZ = societyRoadZ(SOCIETY_GATE_X);
  gateGroup.position.set(SOCIETY_GATE_X, 0, gateZ);
  group.add(gateGroup);

  const pierGeo = track(new THREE.BoxGeometry(0.92, 3.65, 0.92));
  const pierCapGeo = track(new THREE.BoxGeometry(1.16, 0.24, 1.16));
  const lanternBulbGeo = track(new THREE.SphereGeometry(0.18, 12, 10));

  for (const s of [-1, 1]) {
    const pz = s * 3.1;
    const pier = new THREE.Mesh(pierGeo, creamStoneMat);
    pier.position.set(0, 1.82, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;

    const cap = new THREE.Mesh(pierCapGeo, travertineMat);
    cap.position.set(0, 3.74, pz);
    cap.castShadow = true;

    const lanternBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.1, 0.16, 0.22, 8)),
      wroughtIronMat,
    );
    lanternBase.position.set(0, 3.96, pz);
    const lanternGlobe = new THREE.Mesh(lanternBulbGeo, warmGlowBulbMat);
    lanternGlobe.position.set(0, 4.18, pz);
    const lanternRoof = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.22, 6)), goldAccentMat);
    lanternRoof.position.set(0, 4.4, pz);

    // Sweeping stone boundary wall & wrought iron fence flanking gate piers
    const lowWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 1.15, 7.5)), creamStoneMat);
    lowWall.position.set(0, 0.58, s * 7.25);
    lowWall.castShadow = true;
    lowWall.receiveShadow = true;

    const fenceTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.85, 7.2)), wroughtIronMat);
    fenceTop.position.set(0, 1.55, s * 7.25);

    gateGroup.add(pier, cap, lanternBase, lanternGlobe, lanternRoof, lowWall, fenceTop);
  }

  // Ornamental Wrought-Iron & Gold Crest Overhead Archway across Gatehouse
  const gateArch = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.1, 0.095, 10, 36, Math.PI)),
    wroughtIronMat,
  );
  gateArch.rotation.y = Math.PI / 2;
  gateArch.position.set(0, 3.65, 0);
  gateArch.castShadow = true;
  const gateGoldTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.92, 0.045, 8, 36, Math.PI)),
    goldAccentMat,
  );
  gateGoldTrim.rotation.y = Math.PI / 2;
  gateGoldTrim.position.set(0, 3.65, 0);
  const crestMedallion = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.36, 1)),
    goldAccentMat,
  );
  crestMedallion.position.set(0, 6.72, 0);
  crestMedallion.scale.set(0.42, 1.25, 1.0);
  const gateWarmLight = new THREE.PointLight(0xffcb80, 2.2, 13, 1.8);
  gateWarmLight.position.set(0, 4.4, 0);
  gateGroup.add(gateArch, gateGoldTrim, crestMedallion, gateWarmLight);

  // =========================================================================
  // 4. RESIDENT HOUSE 1: MODERN ARCHITECTURAL GLASS & INFINITY POOL VILLA
  //    (x = 67.8, z = -11.4, sleek cantilevered volumes + pool terrace)
  // =========================================================================
  const villaGroup = new THREE.Group();
  villaGroup.position.set(67.8, 0, -11.4);
  group.add(villaGroup);

  // Stone podium & front terrace
  const villaPodium = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 0.38, 8.6)), travertineMat);
  villaPodium.position.set(0, 0.19, 0.6);
  villaPodium.receiveShadow = true;
  villaGroup.add(villaPodium);

  // Glowing Turquoise Infinity Pool in front terrace
  const poolBasin = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.42, 3.0)), charcoalTrimMat);
  poolBasin.position.set(-2.2, 0.21, 5.1);
  const poolWater = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.08, 2.65)), waterPoolMat);
  poolWater.position.set(-2.2, 0.41, 5.1);
  villaGroup.add(poolBasin, poolWater);

  // Sun loungers beside pool
  for (const lx of [1.8, 3.1]) {
    const lounger = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.24, 1.75)), warmPlasterMat);
    lounger.position.set(lx, 0.48, 4.9);
    lounger.castShadow = true;
    villaGroup.add(lounger);
  }

  // Ground Floor Glass Pavilion & Minimalist White Core
  const villaGroundGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.8, 3.0, 5.2)),
    glassWindowMat,
  );
  villaGroundGlass.position.set(-1.4, 1.85, 0);
  const villaGroundCore = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.8, 3.05, 5.5)),
    warmPlasterMat,
  );
  villaGroundCore.position.set(3.4, 1.88, -0.2);
  villaGroundCore.castShadow = true;
  villaGroundCore.receiveShadow = true;

  // Cedar-slat architectural feature wall
  const villaTimberWall = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 6.2, 0.5)), cedarWoodMat);
  villaTimberWall.position.set(1.5, 3.45, 2.45);
  villaTimberWall.castShadow = true;

  // Dramatic Cantilevered Upper Floor Box + Flat Roof Canopy + Warm Soffit Glow
  const villaUpperBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(10.8, 2.75, 5.8)),
    warmPlasterMat,
  );
  villaUpperBox.position.set(0.5, 4.75, 0.4);
  villaUpperBox.castShadow = true;
  villaUpperBox.receiveShadow = true;

  const villaUpperGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.2, 2.0, 0.25)),
    glassWindowMat,
  );
  villaUpperGlass.position.set(-1.4, 4.75, 3.22);

  const villaRoofCanopy = new THREE.Mesh(
    track(new THREE.BoxGeometry(11.8, 0.28, 7.0)),
    charcoalTrimMat,
  );
  villaRoofCanopy.position.set(0.4, 6.22, 0.7);
  villaRoofCanopy.castShadow = true;

  const villaSoffitGlow = new THREE.Mesh(
    track(new THREE.BoxGeometry(9.6, 0.08, 0.16)),
    warmGlowBulbMat,
  );
  villaSoffitGlow.position.set(0.2, 6.04, 3.9);

  const villaLight = new THREE.PointLight(0xffcb88, 2.4, 16, 1.6);
  villaLight.position.set(0, 3.2, 4.2);

  villaGroup.add(
    villaGroundGlass,
    villaGroundCore,
    villaTimberWall,
    villaUpperBox,
    villaUpperGlass,
    villaRoofCanopy,
    villaSoffitGlow,
    villaLight,
  );

  // =========================================================================
  // 5. RESIDENT HOUSE 2: ROYAL HERITAGE PALLADIAN MANSION
  //    (x = 84.5, z = +11.6, facing road -Z: tall columns, balconies & dome cupola)
  // =========================================================================
  const mansionGroup = new THREE.Group();
  mansionGroup.position.set(84.5, 0, 11.6);
  mansionGroup.rotation.y = Math.PI; // Faces road along -Z!
  group.add(mansionGroup);

  const mansionPlinth = new THREE.Mesh(
    track(new THREE.BoxGeometry(12.2, 0.65, 8.2)),
    creamStoneMat,
  );
  mansionPlinth.position.set(0, 0.32, 0);
  mansionPlinth.receiveShadow = true;
  mansionGroup.add(mansionPlinth);

  // Grand central block + recessed side wings
  const mansionCenter = new THREE.Mesh(track(new THREE.BoxGeometry(6.6, 6.2, 6.8)), creamStoneMat);
  mansionCenter.position.set(0, 3.7, 0);
  mansionCenter.castShadow = true;
  mansionCenter.receiveShadow = true;

  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 5.2, 5.6)), creamStoneMat);
    wing.position.set(sx * 4.5, 3.2, -0.4);
    wing.castShadow = true;
    wing.receiveShadow = true;

    const wingRoof = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.1, 3.2, 1.7, 4)),
      royalRoofMat,
    );
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.scale.set(1.15, 1, 1.25);
    wingRoof.position.set(sx * 4.5, 6.65, -0.4);
    wingRoof.castShadow = true;

    // Tall glowing heritage windows + Juliet balconies on wings
    for (const wy of [2.1, 4.3]) {
      const win = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 1.35, 0.16)), glassWindowMat);
      win.position.set(sx * 4.5, wy, 2.42);
      mansionGroup.add(win);
    }
    const balcony = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.55, 0.55)), travertineMat);
    balcony.position.set(sx * 4.5, 3.65, 2.65);
    mansionGroup.add(wing, wingRoof, balcony);
  }

  // Grand Columned Portico & Triangular Pediment + Steep Cupola Roof
  const porticoFloor = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.65, 2.4)), travertineMat);
  porticoFloor.position.set(0, 0.32, 4.1);
  mansionGroup.add(porticoFloor);

  const columnGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 5.1, 14));
  for (const cx of [-1.9, -0.75, 0.75, 1.9]) {
    const col = new THREE.Mesh(columnGeo, travertineMat);
    col.position.set(cx, 3.2, 4.75);
    col.castShadow = true;
    mansionGroup.add(col);
  }

  const entablature = new THREE.Mesh(track(new THREE.BoxGeometry(5.1, 0.48, 2.4)), travertineMat);
  entablature.position.set(0, 5.98, 4.0);
  const pediment = new THREE.Mesh(track(new THREE.ConeGeometry(3.2, 1.35, 3)), royalRoofMat);
  pediment.rotation.y = Math.PI / 2;
  pediment.scale.set(0.75, 1, 1.3);
  pediment.position.set(0, 6.9, 4.0);
  pediment.castShadow = true;

  const mainMansard = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.6, 5.0, 2.1, 4)),
    royalRoofMat,
  );
  mainMansard.rotation.y = Math.PI / 4;
  mainMansard.position.set(0, 7.8, 0);
  mainMansard.castShadow = true;

  const cupolaDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    goldAccentMat,
  );
  cupolaDome.position.set(0, 8.9, 0);

  const mansionDoor = new THREE.Mesh(track(new THREE.BoxGeometry(1.65, 2.8, 0.18)), cedarWoodMat);
  mansionDoor.position.set(0, 2.05, 3.42);
  const mansionArchWin = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 16, 1, false, 0, Math.PI)),
    glassWindowMat,
  );
  mansionArchWin.rotation.z = Math.PI / 2;
  mansionArchWin.rotation.y = Math.PI / 2;
  mansionArchWin.position.set(0, 4.5, 3.42);

  const mansionLight = new THREE.PointLight(0xffcf88, 2.6, 16, 1.6);
  mansionLight.position.set(0, 3.5, 4.3);

  mansionGroup.add(
    mansionCenter,
    entablature,
    pediment,
    mainMansard,
    cupolaDome,
    mansionDoor,
    mansionArchWin,
    mansionLight,
  );

  // =========================================================================
  // 6. GRAND TIERED MARBLE FOUNTAIN PLAZA (x = 89.2, z = -6.0)
  // =========================================================================
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(FOUNTAIN_PLAZA_X, 0, -6.1);
  group.add(fountainGroup);

  const plazaPad = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.1, 4.3, 0.08, 36)),
    travertineMat,
  );
  plazaPad.position.y = 0.04;
  plazaPad.receiveShadow = true;

  const outerRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.35, 0.22, 12, 32)),
    travertineMat,
  );
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.28;
  outerRim.castShadow = true;

  const outerPool = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.25, 2.25, 0.24, 28)),
    waterPoolMat,
  );
  outerPool.position.y = 0.22;

  const pedestal1 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.32, 0.48, 1.15, 16)),
    creamStoneMat,
  );
  pedestal1.position.y = 0.78;
  pedestal1.castShadow = true;

  const bowl1 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.18, 0.42, 0.36, 24)),
    travertineMat,
  );
  bowl1.position.y = 1.42;
  bowl1.castShadow = true;

  const pedestal2 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.28, 0.85, 14)),
    creamStoneMat,
  );
  pedestal2.position.y = 1.92;
  const bowl2 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.62, 0.24, 0.26, 20)),
    travertineMat,
  );
  bowl2.position.y = 2.38;
  const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 12, 10)), goldAccentMat);
  finial.position.y = 2.65;

  const fountainLight = new THREE.PointLight(0x88e6ff, 1.8, 10, 1.8);
  fountainLight.position.set(0, 1.5, 0);

  fountainGroup.add(
    plazaPad,
    outerRim,
    outerPool,
    pedestal1,
    bowl1,
    pedestal2,
    bowl2,
    finial,
    fountainLight,
  );

  // Animated Sparkling Water Droplets Arching out of Fountain
  const dropCount = isMobile ? 48 : 88;
  const dropGeo = track(new THREE.SphereGeometry(0.055, 8, 8));
  const dropMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xbbf4ff,
      emissive: 0x5bd4f2,
      emissiveIntensity: 0.65,
      roughness: 0.1,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  const droplets: DropletAgent[] = [];
  for (let i = 0; i < dropCount; i++) {
    const a = (i / dropCount) * Math.PI * 2;
    const isTopJet = i % 3 === 0;
    const speedOut = isTopJet ? 0.55 + (i % 5) * 0.08 : 0.95 + (i % 4) * 0.12;
    droplets.push({
      x: 0,
      y: isTopJet ? 2.75 : 1.55,
      z: 0,
      vx: Math.cos(a) * speedOut,
      vy: isTopJet ? 1.85 + (i % 3) * 0.25 : 1.35 + (i % 4) * 0.18,
      vz: Math.sin(a) * speedOut,
      life: Math.random() * 1.15,
      maxLife: 1.05 + (i % 4) * 0.12,
      scale: 0.65 + (i % 3) * 0.28,
    });
  }
  fountainGroup.add(dropInst);

  // =========================================================================
  // 7. RESIDENT HOUSE 3: CONTEMPORARY DESIGNER CEDAR-SLATE GABLE RESIDENCE
  //    (x = 101.5, z = -11.4, angular twin gables, wrap-around deck & pergola)
  // =========================================================================
  const designerGroup = new THREE.Group();
  designerGroup.position.set(101.5, 0, -11.4);
  group.add(designerGroup);

  const deck = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.32, 8.2)), cedarWoodMat);
  deck.position.set(0, 0.16, 0.8);
  deck.receiveShadow = true;

  // Main angled dark slate + cedar architectural volume
  const leftGableBody = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 4.0, 6.2)), cedarWoodMat);
  leftGableBody.position.set(-2.3, 2.3, -0.3);
  leftGableBody.castShadow = true;

  const leftRoof = new THREE.Mesh(track(new THREE.ConeGeometry(4.1, 2.4, 4)), slateRoofMat);
  leftRoof.rotation.y = Math.PI / 4;
  leftRoof.scale.set(1.05, 1, 1.3);
  leftRoof.position.set(-2.3, 5.45, -0.3);
  leftRoof.castShadow = true;

  const rightGableBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.6, 5.4, 5.6)),
    charcoalTrimMat,
  );
  rightGableBody.position.set(2.5, 3.0, -0.1);
  rightGableBody.castShadow = true;

  const rightRoof = new THREE.Mesh(track(new THREE.ConeGeometry(3.8, 2.8, 4)), slateRoofMat);
  rightRoof.rotation.y = Math.PI / 4;
  rightRoof.scale.set(1.02, 1, 1.25);
  rightRoof.position.set(2.5, 7.05, -0.1);
  rightRoof.castShadow = true;

  // Floor-to-ceiling Designer Glass Windows
  const leftGlass = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 3.2, 0.2)), glassWindowMat);
  leftGlass.position.set(-2.3, 2.25, 2.82);
  const rightGlass = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 4.4, 0.2)), glassWindowMat);
  rightGlass.position.set(2.5, 2.85, 2.72);

  // Outdoor Wooden Pergola Lounge on right deck
  const postGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 8));
  for (const [px, pz] of [
    [-4.8, 4.2],
    [-0.5, 4.2],
    [-4.8, 2.2],
  ] as Array<[number, number]>) {
    const p = new THREE.Mesh(postGeo, charcoalTrimMat);
    p.position.set(px, 1.65, pz);
    designerGroup.add(p);
  }
  for (let b = 0; b < 5; b++) {
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.1, 0.14)), cedarWoodMat);
    beam.position.set(-2.65, 3.05, 2.3 + b * 0.48);
    designerGroup.add(beam);
  }
  const designerLight = new THREE.PointLight(0xffcb78, 2.2, 15, 1.6);
  designerLight.position.set(0, 3.0, 3.8);

  designerGroup.add(
    deck,
    leftGableBody,
    leftRoof,
    rightGableBody,
    rightRoof,
    leftGlass,
    rightGlass,
    designerLight,
  );

  // =========================================================================
  // 8. COUPLE'S OWN UNIQUE ROMANTIC DREAM HOUSE (DREAM_HOME_X = 120.5)
  //    Facing -X toward approaching Boy & Yuku:
  //    - Twin rose-gold & ivory limestone wings + grand 2-story arched glass atrium
  //    - Curved 2-story Glass Conservatory Rotunda on right wing
  //    - Carved Mahogany & Gold Double Front Doors + Heart-Crest Gable Medallion
  //    - Climbing Pink Rose Pergola, Curved Balconies & Glowing Rose-Quartz Path
  // =========================================================================
  const dreamHomeGroup = new THREE.Group();
  const dreamZ = societyRoadZ(DREAM_HOME_PARK_X);
  dreamHomeGroup.position.set(DREAM_HOME_X, 0, dreamZ);
  dreamHomeGroup.rotation.y = -Math.PI / 2; // Local +Z points straight down boulevard (-X)!
  group.add(dreamHomeGroup);

  // Grand Travertine Terrace & Double Entrance Steps
  const terrace = new THREE.Mesh(track(new THREE.BoxGeometry(14.5, 0.46, 9.8)), travertineMat);
  terrace.position.set(0, 0.23, 0);
  terrace.receiveShadow = true;
  const frontStep1 = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 0.18, 1.4)), travertineMat);
  frontStep1.position.set(0, 0.09, 5.4);
  const frontStep2 = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 0.32, 0.9)), travertineMat);
  frontStep2.position.set(0, 0.16, 4.95);
  dreamHomeGroup.add(terrace, frontStep1, frontStep2);

  // Rose-Quartz Glowing Walkway connecting Courtyard (x=112.8) to Dream Home Steps (x=115.6)
  const dreamWalkway = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.08, 4.4)), roseQuartzMat);
  dreamWalkway.position.set(0, 0.042, 6.8);
  dreamWalkway.receiveShadow = true;
  dreamHomeGroup.add(dreamWalkway);

  // Main Ivory & Rose-Trim Chateau Body
  const mainBody = new THREE.Mesh(track(new THREE.BoxGeometry(12.4, 5.8, 7.6)), warmPlasterMat);
  mainBody.position.set(0, 3.35, -0.5);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;

  // Twin Pitched Rose-Gold-Slate Wing Roofs + Central Grand Gable
  const centerGableBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.9, 6.8, 8.2)),
    warmPlasterMat,
  );
  centerGableBody.position.set(0, 3.85, -0.1);
  centerGableBody.castShadow = true;

  const centerRoof = new THREE.Mesh(track(new THREE.ConeGeometry(3.9, 2.5, 4)), royalRoofMat);
  centerRoof.rotation.y = Math.PI / 4;
  centerRoof.scale.set(1.05, 1, 1.55);
  centerRoof.position.set(0, 8.45, -0.1);
  centerRoof.castShadow = true;

  for (const sx of [-1, 1]) {
    const wingRoof = new THREE.Mesh(track(new THREE.ConeGeometry(3.6, 2.2, 4)), royalRoofMat);
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.scale.set(1.08, 1, 1.32);
    wingRoof.position.set(sx * 4.2, 7.3, -0.5);
    wingRoof.castShadow = true;
    dreamHomeGroup.add(wingRoof);

    // Tall Glowing Chateau Windows + Curved French Juliet Balconies
    for (const wy of [2.1, 4.55]) {
      const wFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 1.55, 0.18)), roseGoldMat);
      wFrame.position.set(sx * 4.15, wy, 3.34);
      const wPane = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 1.32, 0.22)), glassWindowMat);
      wPane.position.set(sx * 4.15, wy, 3.36);
      dreamHomeGroup.add(wFrame, wPane);
    }

    const balBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 18, 1, false, 0, Math.PI)),
      travertineMat,
    );
    balBase.rotation.y = -Math.PI / 2;
    balBase.position.set(sx * 4.15, 3.62, 3.38);
    const balRail = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.12, 0.04, 8, 18, Math.PI)),
      roseGoldMat,
    );
    balRail.rotation.x = Math.PI / 2;
    balRail.position.set(sx * 4.15, 4.12, 3.38);
    dreamHomeGroup.add(balBase, balRail);
  }

  // Signature Curved Two-Story Glass Conservatory Rotunda on Right Wing
  const rotundaBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.35, 2.45, 0.55, 24)),
    travertineMat,
  );
  rotundaBase.position.set(6.5, 0.7, 0.8);
  const rotundaGlass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.15, 2.15, 4.8, 24)),
    clearConservatoryGlassMat,
  );
  rotundaGlass.position.set(6.5, 3.3, 0.8);
  const rotundaDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(2.25, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    roseGoldMat,
  );
  rotundaDome.position.set(6.5, 5.7, 0.8);
  dreamHomeGroup.add(rotundaBase, rotundaGlass, rotundaDome);

  // Grand 2-Story Arched Glass Atrium Entrance & Carved Double Front Doors
  const doorArchFrame = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.55, 0.14, 12, 24, Math.PI)),
    roseGoldMat,
  );
  doorArchFrame.position.set(0, 3.3, 4.02);
  const transomGlass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.46, 1.46, 0.2, 20, 1, false, 0, Math.PI)),
    glassWindowMat,
  );
  transomGlass.rotation.z = Math.PI / 2;
  transomGlass.rotation.y = Math.PI / 2;
  transomGlass.position.set(0, 3.3, 4.0);

  for (const ds of [-1, 1]) {
    const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 2.85, 0.18)), cedarWoodMat);
    doorLeaf.position.set(ds * 0.64, 1.88, 4.02);
    const doorTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 2.35, 0.22)), roseGoldMat);
    doorTrim.position.set(ds * 0.64, 1.88, 4.02);
    const doorHandle = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 10, 8)), goldAccentMat);
    doorHandle.position.set(ds * 0.16, 1.75, 4.16);
    dreamHomeGroup.add(doorLeaf, doorTrim, doorHandle);
  }

  // Romantic Entrance Rose Pergola Columns & Climber Blossoms
  for (const px of [-2.15, 2.15]) {
    const pCol = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.17, 3.6, 14)),
      travertineMat,
    );
    pCol.position.set(px, 2.25, 4.65);
    pCol.castShadow = true;
    const lantern = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 12, 10)), warmGlowBulbMat);
    lantern.position.set(px, 2.65, 4.9);
    dreamHomeGroup.add(pCol, lantern);
  }
  const pergolaBeam = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.22, 1.25)), roseGoldMat);
  pergolaBeam.position.set(0, 4.1, 4.4);
  dreamHomeGroup.add(pergolaBeam);

  // Subtle Rose-Gold Heart Medallion Crest on the Center Gable Peak
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.22);
  heartShape.bezierCurveTo(0, 0.34, -0.18, 0.42, -0.32, 0.28);
  heartShape.bezierCurveTo(-0.46, 0.14, -0.36, -0.12, 0, -0.34);
  heartShape.bezierCurveTo(0.36, -0.12, 0.46, 0.14, 0.32, 0.28);
  heartShape.bezierCurveTo(0.18, 0.42, 0, 0.34, 0, 0.22);
  const crestHeartGeo = track(
    new THREE.ExtrudeGeometry(heartShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03 }),
  );
  crestHeartGeo.center();
  const crestHeart = new THREE.Mesh(crestHeartGeo, roseGoldMat);
  crestHeart.scale.setScalar(1.35);
  crestHeart.position.set(0, 6.25, 4.08);
  dreamHomeGroup.add(crestHeart);

  // Climbing Roses & Fairy Light Garlands on Entrance Pergola + Walkway Bollards
  const climberSphereGeo = track(new THREE.DodecahedronGeometry(0.18, 1));
  for (let i = 0; i <= 12; i++) {
    const rx = THREE.MathUtils.lerp(-2.2, 2.2, i / 12);
    const rose = new THREE.Mesh(climberSphereGeo, i % 2 === 0 ? blushRoseMat : ivoryRoseMat);
    rose.position.set(rx, 4.24 + (i % 2) * 0.08, 4.82);
    dreamHomeGroup.add(rose);
  }
  for (const bx of [-1.85, 1.85]) {
    for (const bz of [5.8, 7.2, 8.5]) {
      const bollard = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.06, 0.08, 0.65, 10)),
        wroughtIronMat,
      );
      bollard.position.set(bx, 0.33, bz);
      const bGlow = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 10, 8)), warmGlowBulbMat);
      bGlow.position.set(bx, 0.7, bz);
      const roseShrub = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.45, 2)), hedgeMat);
      roseShrub.position.set(bx * 1.45, 0.34, bz);
      dreamHomeGroup.add(bollard, bGlow, roseShrub);
    }
  }

  const dreamHomeGlow = new THREE.PointLight(0xffcb8c, 3.2, 18, 1.5);
  dreamHomeGlow.position.set(0, 3.8, 5.4);
  dreamHomeGroup.add(
    mainBody,
    centerGableBody,
    centerRoof,
    doorArchFrame,
    transomGlass,
    dreamHomeGlow,
  );

  // =========================================================================
  // 9. BOULEVARD STREETLIGHTS, AVENUE TREES & FLOWER GARDENS
  // =========================================================================
  const lampPostGeo = track(new THREE.CylinderGeometry(0.06, 0.1, 4.1, 10));
  const lampArmGeo = track(new THREE.BoxGeometry(0.1, 0.1, 0.65));
  const lampGlobeGeo = track(new THREE.SphereGeometry(0.19, 12, 10));
  const streetLightsX = [58, 68, 78, 88, 98, 108];

  streetLightsX.forEach((lx, idx) => {
    const side = idx % 2 === 0 ? -1 : 1;
    const lz = societyRoadZ(lx) + side * 2.85;
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);

    const post = new THREE.Mesh(lampPostGeo, wroughtIronMat);
    post.position.y = 2.05;
    post.castShadow = true;
    const arm = new THREE.Mesh(lampArmGeo, wroughtIronMat);
    arm.position.set(0, 4.05, -side * 0.25);
    const globe = new THREE.Mesh(lampGlobeGeo, warmGlowBulbMat);
    globe.position.set(0, 3.92, -side * 0.52);

    lamp.add(post, arm, globe);
    group.add(lamp);
  });

  // Sculpted Avenue Trees & Ornamental Flowering Bushes lining the Society
  const treeTrunkGeo = track(new THREE.CylinderGeometry(0.14, 0.24, 2.5, 10));
  const canopySphereGeo = track(new THREE.IcosahedronGeometry(1.0, 2));
  const canopyMats = [
    track(new THREE.MeshStandardMaterial({ color: 0x3b7b48, roughness: 0.78 })),
    track(new THREE.MeshStandardMaterial({ color: 0x4f9156, roughness: 0.78 })),
    track(new THREE.MeshStandardMaterial({ color: 0xf49ebb, roughness: 0.72 })),
  ];

  const avenueTreeSpecs: Array<[number, number, number, boolean]> = [
    [57, 4.8, 1.15, true],
    [60.5, -5.2, 1.12, false],
    [74.5, 5.2, 1.18, true],
    [76.5, -5.2, 1.1, false],
    [94.5, 5.2, 1.22, true],
    [95.5, -5.2, 1.14, false],
    [108.5, 5.6, 1.2, true],
    [109.2, -5.6, 1.18, true],
    [115.5, 8.8, 1.28, true],
    [116.0, -8.8, 1.26, true],
  ];

  for (const [tx, tzOffset, sc, hasBlossom] of avenueTreeSpecs) {
    const tGroup = new THREE.Group();
    const trunk = new THREE.Mesh(treeTrunkGeo, barkMat);
    trunk.position.y = 1.25;
    trunk.castShadow = true;
    const cMain = new THREE.Mesh(canopySphereGeo, canopyMats[hasBlossom ? 2 : 0]!);
    cMain.position.set(0, 2.85, 0);
    cMain.scale.set(1.25, 1.05, 1.25);
    cMain.castShadow = true;
    const cSide = new THREE.Mesh(canopySphereGeo, canopyMats[1]!);
    cSide.position.set(0.55, 2.45, 0.35);
    cSide.scale.set(0.88, 0.82, 0.88);
    tGroup.add(trunk, cMain, cSide);
    tGroup.position.set(tx, 0, societyRoadZ(tx) + tzOffset);
    tGroup.scale.setScalar(sc);
    group.add(tGroup);
  }

  // Ornamental Flowerbeds flanking curbs
  const bedGeo = track(new THREE.IcosahedronGeometry(0.42, 1));
  const flowerDotGeo = track(new THREE.DodecahedronGeometry(0.11, 0));
  for (let i = 0; i < 18; i++) {
    const fx = 56.5 + i * 3.1;
    const side = i % 2 === 0 ? 1 : -1;
    const fz = societyRoadZ(fx) + side * 3.2;
    const bush = new THREE.Mesh(bedGeo, hedgeMat);
    bush.position.set(fx, 0.2, fz);
    bush.scale.set(1.35, 0.68, 1.0);
    group.add(bush);
    for (let b = -1; b <= 1; b++) {
      const bloom = new THREE.Mesh(flowerDotGeo, b === 0 ? blushRoseMat : ivoryRoseMat);
      bloom.position.set(fx + b * 0.24, 0.42, fz + 0.08);
      group.add(bloom);
    }
  }

  const update: LuxurySocietyHandle["update"] = (elapsed, delta) => {
    const dt = Math.min(delta, 0.05);
    const gravity = 4.6;

    // Animate shimmering water fountain droplets
    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i]!;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.life = 0;
        const a = (i / droplets.length) * Math.PI * 2 + elapsed * 0.4;
        const isTopJet = i % 3 === 0;
        const speedOut = isTopJet ? 0.55 + (i % 5) * 0.08 : 0.95 + (i % 4) * 0.12;
        d.x = 0;
        d.y = isTopJet ? 2.75 : 1.55;
        d.z = 0;
        d.vx = Math.cos(a) * speedOut;
        d.vy = isTopJet ? 1.85 + (i % 3) * 0.25 : 1.35 + (i % 4) * 0.18;
        d.vz = Math.sin(a) * speedOut;
      } else {
        d.vy -= gravity * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
      }
      const fadeScale = d.scale * (1 - (d.life / d.maxLife) * 0.45);
      _dummy.position.set(d.x, Math.max(0.26, d.y), d.z);
      _dummy.scale.setScalar(fadeScale);
      _dummy.updateMatrix();
      dropInst.setMatrixAt(i, _dummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;

    // Gentle heart crest pulse on Couple's Dream Home
    crestHeart.scale.setScalar(1.32 + Math.sin(elapsed * 2.4) * 0.06);
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, update, dispose };
}
