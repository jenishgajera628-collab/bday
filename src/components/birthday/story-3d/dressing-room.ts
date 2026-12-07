import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import type { YukuDressOptionId } from "@/lib/birthday-content";

import { createParticleGlowTexture } from "./textures";
import { createYukuDressMannequinGroup } from "./yuku-girl";

export const DRESSING_DAIS_Y = 0.08;

export interface LuxuryDressingRoomHandle {
  group: THREE.Group;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

export function createLuxuryDressingRoom(isMobile: boolean): LuxuryDressingRoomHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Luxury Pink & Champagne-Gold Couture Palette
  const marbleFloorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7e8ee,
      roughness: 0.22,
      metalness: 0.06,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    }),
  );
  const plushRugMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe69ab6,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const ivoryWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b1b2d,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const velvetDrapeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x8d2b53,
      roughness: 0.68,
      metalness: 0.04,
      sheen: 0.85,
      sheenColor: new THREE.Color(0xff9ec4),
    }),
  );
  const champagneGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeac47c,
      roughness: 0.22,
      metalness: 0.86,
      clearcoat: 0.65,
    }),
  );
  const mirrorSurfaceMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf6eef4,
      roughness: 0.04,
      metalness: 0.92,
      clearcoat: 1.0,
    }),
  );
  const warmGlobeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffd088,
      emissiveIntensity: 1.65,
      roughness: 0.15,
    }),
  );
  const crystalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xffe0b2,
      emissiveIntensity: 0.32,
      roughness: 0.05,
      metalness: 0.15,
      transparent: true,
      opacity: 0.84,
      clearcoat: 1.0,
    }),
  );
  const wardrobeWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4f2338,
      roughness: 0.56,
      metalness: 0.08,
    }),
  );
  const wardrobeBacklitMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffd2b8,
      emissive: 0xffaa70,
      emissiveIntensity: 0.68,
      roughness: 0.4,
    }),
  );
  const roseBloomMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff8bb4,
      emissive: 0x4f122a,
      emissiveIntensity: 0.22,
      roughness: 0.44,
    }),
  );
  const creamRoseMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe8ef,
      roughness: 0.46,
    }),
  );

  // 1. Marble Couture Floor & Plush Pink Circular Rug + Illuminated Center Dais
  const floor = new THREE.Mesh(track(new THREE.CircleGeometry(7.2, 48)), marbleFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const rug = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 3.25, 0.025, 44)), plushRugMat);
  rug.position.set(0, 0.012, 0.15);
  rug.receiveShadow = true;
  group.add(rug);

  const daisBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.95, 1.06, DRESSING_DAIS_Y, 36)),
    marbleFloorMat,
  );
  daisBase.position.set(0, DRESSING_DAIS_Y * 0.5, 0.25);
  daisBase.receiveShadow = true;
  const daisGoldTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.96, 0.024, 10, 40)),
    champagneGoldMat,
  );
  daisGoldTrim.rotation.x = Math.PI / 2;
  daisGoldTrim.position.set(0, DRESSING_DAIS_Y, 0.25);
  const daisGlowRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.04, 0.014, 8, 40)),
    warmGlobeMat,
  );
  daisGlowRing.rotation.x = Math.PI / 2;
  daisGlowRing.position.set(0, 0.028, 0.25);
  group.add(daisBase, daisGoldTrim, daisGlowRing);

  // 2. Curved Couture Backdrop Alcove Wall & Velvet Drapes
  const backWall = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.6, 5.6, 5.2, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76)),
    ivoryWallMat,
  );
  backWall.material.side = THREE.BackSide;
  backWall.position.set(0, 2.6, 0.8);
  group.add(backWall);

  const curtainGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 4.6, 14));
  for (const side of [-1, 1]) {
    for (let fold = 0; fold < 3; fold++) {
      const drape = new THREE.Mesh(curtainGeo, velvetDrapeMat);
      drape.position.set(side * (3.25 + fold * 0.34), 2.3, -1.65 + fold * 0.42);
      drape.castShadow = true;
      group.add(drape);
    }
  }

  // 3. Grand Tri-Fold Illuminated Vanity Mirrors Behind Yuku
  const vanityGroup = new THREE.Group();
  vanityGroup.position.set(0, 0, -1.65);
  group.add(vanityGroup);

  const buildMirrorPanel = (width: number, height: number, hasBulbs: boolean) => {
    const panel = new THREE.Group();
    const frame = new THREE.Mesh(
      track(new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.08)),
      champagneGoldMat,
    );
    frame.position.y = height * 0.5 + 0.24;
    frame.castShadow = true;
    const glass = new THREE.Mesh(
      track(new THREE.BoxGeometry(width, height, 0.095)),
      mirrorSurfaceMat,
    );
    glass.position.y = height * 0.5 + 0.24;

    const archTop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(width * 0.5, width * 0.5, 0.095, 22)),
      mirrorSurfaceMat,
    );
    archTop.rotation.x = Math.PI / 2;
    archTop.position.y = height + 0.24;

    const archRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(width * 0.5 + 0.035, 0.045, 10, 24, Math.PI)),
      champagneGoldMat,
    );
    archRim.position.set(0, height + 0.24, 0.02);

    panel.add(frame, glass, archTop, archRim);

    if (hasBulbs) {
      const bulbGeo = track(new THREE.SphereGeometry(0.032, 8, 8));
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        const b = new THREE.Mesh(bulbGeo, warmGlobeMat);
        b.position.set(
          Math.cos(a) * (width * 0.5 + 0.035),
          height + 0.24 + Math.sin(a) * (width * 0.5 + 0.035),
          0.06,
        );
        panel.add(b);
      }
      for (const sx of [-1, 1]) {
        for (let row = 0; row < 4; row++) {
          const b = new THREE.Mesh(bulbGeo, warmGlobeMat);
          b.position.set(sx * (width * 0.5 + 0.035), 0.55 + row * 0.46, 0.06);
          panel.add(b);
        }
      }
    }
    return panel;
  };

  const centerMirror = buildMirrorPanel(1.38, 2.15, true);
  vanityGroup.add(centerMirror);

  for (const sx of [-1, 1]) {
    const wingMirror = buildMirrorPanel(0.95, 1.98, false);
    wingMirror.position.set(sx * 1.24, 0, 0.24);
    wingMirror.rotation.y = -sx * 0.42;
    vanityGroup.add(wingMirror);
  }

  // 4. Luxury Backlit Couture Wardrobe Bays Flanking Left & Right
  const hangerColors = [0xffb4cc, 0xffdf80, 0x7cb8e8, 0xe8b4f8, 0xff8ea6];
  const hangerMats = hangerColors.map((hex) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.48,
        clearcoat: 0.25,
      }),
    ),
  );
  const dressSilhouetteGeo = track(new THREE.ConeGeometry(0.11, 0.58, 12));

  for (const sx of [-1, 1]) {
    const wardrobe = new THREE.Group();
    wardrobe.position.set(sx * 2.55, 0, -0.75);
    wardrobe.rotation.y = -sx * 0.58;

    const cabinet = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 2.9, 0.65)), wardrobeWoodMat);
    cabinet.position.y = 1.45;
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;

    const litBack = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.52, 2.35, 0.06)),
      wardrobeBacklitMat,
    );
    litBack.position.set(0, 1.45, 0.28);

    const goldBorder = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.82, 0.1, 0.72)),
      champagneGoldMat,
    );
    goldBorder.position.y = 2.94;

    const rail = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.018, 0.018, 1.44, 10)),
      champagneGoldMat,
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 2.05, 0.14);

    wardrobe.add(cabinet, litBack, goldBorder, rail);

    // Couture Hanging Dresses inside Backlit Wardrobe
    for (let h = 0; h < 5; h++) {
      const garment = new THREE.Mesh(
        dressSilhouetteGeo,
        hangerMats[(h + (sx > 0 ? 2 : 0)) % hangerMats.length]!,
      );
      garment.position.set(-0.52 + h * 0.26, 1.68, 0.14);
      garment.scale.set(0.82, 1, 0.42);
      wardrobe.add(garment);
    }

    // Luxury Ribbon Gift Boxes on Top Shelf
    for (let b = 0; b < 3; b++) {
      const box = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.28, 0.18, 0.26)),
        b % 2 === 0 ? velvetDrapeMat : champagneGoldMat,
      );
      box.position.set(-0.45 + b * 0.44, 2.38, 0.12);
      wardrobe.add(box);
    }

    group.add(wardrobe);
  }

  // 5. Overhead Crystal Chandelier + Warm Spotlights
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 3.65, 0.05);
  group.add(chandelier);

  const chain = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8)),
    champagneGoldMat,
  );
  chain.position.y = 0.6;
  const ringOuter = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.68, 0.025, 10, 32)),
    champagneGoldMat,
  );
  ringOuter.rotation.x = Math.PI / 2;
  const ringInner = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.4, 0.02, 10, 24)),
    champagneGoldMat,
  );
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = -0.18;
  chandelier.add(chain, ringOuter, ringInner);

  const dropCrystalGeo = track(new THREE.OctahedronGeometry(0.055, 0));
  const candleBulbGeo = track(new THREE.SphereGeometry(0.042, 8, 8));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bulb = new THREE.Mesh(candleBulbGeo, warmGlobeMat);
    bulb.position.set(Math.cos(a) * 0.68, 0.08, Math.sin(a) * 0.68);
    const crystal = new THREE.Mesh(dropCrystalGeo, crystalMat);
    crystal.scale.set(0.7, 1.75, 0.7);
    crystal.position.set(Math.cos(a) * 0.68, -0.14, Math.sin(a) * 0.68);
    chandelier.add(bulb, crystal);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const crystal = new THREE.Mesh(dropCrystalGeo, crystalMat);
    crystal.scale.set(0.75, 1.85, 0.75);
    crystal.position.set(Math.cos(a) * 0.4, -0.34, Math.sin(a) * 0.4);
    chandelier.add(crystal);
  }

  // Dedicated Warm Fashion Spotlight + Soft Pink Beauty Fill
  const overheadSpot = new THREE.PointLight(0xffdfae, 4.4, 14, 1.4);
  overheadSpot.position.set(0, 3.1, 0.55);
  const frontBeautyFill = new THREE.PointLight(0xffb8d4, 2.2, 12, 1.5);
  frontBeautyFill.position.set(-0.6, 1.6, 2.8);
  const mirrorBackRim = new THREE.PointLight(0xffe09c, 2.4, 10, 1.6);
  mirrorBackRim.position.set(0, 1.9, -1.1);
  group.add(overheadSpot, frontBeautyFill, mirrorBackRim);

  // 6. Pedestal Pink Rose Arrangements Flanking the Runway Dais
  const pedColGeo = track(new THREE.CylinderGeometry(0.16, 0.2, 0.95, 16));
  const roseGeo = track(new THREE.DodecahedronGeometry(0.085, 1));
  for (const sx of [-1, 1]) {
    const pedGroup = new THREE.Group();
    pedGroup.position.set(sx * 1.55, 0, -0.62);
    const col = new THREE.Mesh(pedColGeo, marbleFloorMat);
    col.position.y = 0.475;
    col.castShadow = true;
    const rim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.18, 0.08, 16)),
      champagneGoldMat,
    );
    rim.position.y = 0.98;
    pedGroup.add(col, rim);

    for (let r = 0; r < 9; r++) {
      const a = (r / 9) * Math.PI * 2;
      const rad = r === 0 ? 0 : 0.12;
      const rose = new THREE.Mesh(roseGeo, r % 2 === 0 ? roseBloomMat : creamRoseMat);
      rose.position.set(
        Math.cos(a) * rad,
        1.08 + (r === 0 ? 0.08 : (r % 2) * 0.04),
        Math.sin(a) * rad,
      );
      pedGroup.add(rose);
    }
    group.add(pedGroup);
  }

  // 7. Ambient Golden Shimmer Dust inside Dressing Room
  const glowTex = track(createParticleGlowTexture());
  const sparkCount = isMobile ? 48 : 96;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkPhases = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 5.2;
    sparkPos[i * 3 + 1] = 0.35 + Math.random() * 2.9;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 3.4;
    sparkPhases[i] = Math.random() * Math.PI * 2;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffe4a8,
      size: 0.13,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  const update: LuxuryDressingRoomHandle["update"] = (elapsed, delta) => {
    const dt = Math.min(delta, 0.05);
    chandelier.rotation.y = Math.sin(elapsed * 0.45) * 0.05;

    const attr = sparkGeo.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      const ph = sparkPhases[i]!;
      let sx = attr.getX(i) + Math.sin(elapsed * 0.85 + ph) * dt * 0.08;
      let sy = attr.getY(i) + dt * 0.16;
      const sz = attr.getZ(i);
      if (sy > 3.35) sy = 0.25;
      if (Math.abs(sx) > 2.8) sx = (Math.random() - 0.5) * 4.2;
      attr.setXYZ(i, sx, sy, sz);
    }
    attr.needsUpdate = true;
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, update, dispose };
}

/**
 * Generates clean 3D PNG preview cards of Yuku's 3 genuine 3D dresses (`yellow`, `red`, `blue`)
 * using a single short-lived offscreen WebGLRenderer that immediately disposes itself,
 * guaranteeing zero extra runtime WebGL contexts during the main story render loop.
 */
export function renderDressPreviewSnapshots(): Partial<Record<YukuDressOptionId, string>> {
  const snapshots: Partial<Record<YukuDressOptionId, string>> = {};
  let offscreenRenderer: THREE.WebGLRenderer | null = null;
  let envRT: THREE.WebGLRenderTarget | null = null;

  try {
    offscreenRenderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    offscreenRenderer.setSize(280, 340);
    offscreenRenderer.setPixelRatio(1);
    offscreenRenderer.outputColorSpace = THREE.SRGBColorSpace;
    offscreenRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    offscreenRenderer.toneMappingExposure = 1.12;
    offscreenRenderer.setClearColor(0x000000, 0);

    const previewScene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(offscreenRenderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    previewScene.environment = envRT.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xffe6f0, 0x3b1e2d, 1.1);
    const key = new THREE.DirectionalLight(0xfff0d8, 2.2);
    key.position.set(2.2, 3.4, 3.0);
    const rim = new THREE.DirectionalLight(0xffa4cc, 1.15);
    rim.position.set(-2.4, 2.0, -1.8);
    previewScene.add(hemi, key, rim);

    const previewCam = new THREE.PerspectiveCamera(35, 280 / 340, 0.1, 20);
    previewCam.position.set(0, 0.78, 2.25);
    previewCam.lookAt(0, 0.68, 0);

    const ids: YukuDressOptionId[] = ["yellow", "red", "blue"];
    for (const id of ids) {
      const mannequin = createYukuDressMannequinGroup(id);
      previewScene.add(mannequin.group);
      offscreenRenderer.render(previewScene, previewCam);
      snapshots[id] = offscreenRenderer.domElement.toDataURL("image/png");
      previewScene.remove(mannequin.group);
      mannequin.dispose();
    }
  } catch {
    // Graceful fallback to clean stylized emblem inside card if headless/restricted WebGL fails
  } finally {
    if (envRT) envRT.dispose();
    if (offscreenRenderer) {
      offscreenRenderer.dispose();
      const gl = offscreenRenderer.getContext();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }

  return snapshots;
}
