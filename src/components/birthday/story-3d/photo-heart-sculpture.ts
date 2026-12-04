import * as THREE from "three";

import type { HeartPhoto } from "@/lib/birthday-content";

import { createParticleGlowTexture, loadFramedPhotoTexture } from "./textures";

export interface PhotoHeartSculptureHandle {
  group: THREE.Group;
  interactiveMeshes: THREE.Mesh[];
  startRevealSequence: (onPhotoLanded?: (index: number) => void) => void;
  getRevealState: () => {
    started: boolean;
    complete: boolean;
    elapsedSinceStart: number;
    orbitProgress: number;
  };
  setHoveredPhotoIndex: (photoIndex: number | null) => void;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

type TileEntry = {
  pivot: THREE.Group;
  hitMesh: THREE.Mesh;
  photoIndex: number; // 1..N (0 is center portrait)
  targetPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetRot: THREE.Euler;
  revealDelay: number;
  landedSoundPlayed: boolean;
  hoverScale: number;
  baseTilt: number;
};

// Bilaterally symmetric 3D heart layout around the raised center portrait
const LEFT_HALF_COORDS: Array<[number, number, number]> = [
  // Outer heart boundary (10 pairs = 20)
  [-0.68, 2.38, 0.22],
  [-1.42, 2.6, 0.12],
  [-2.18, 2.4, 0.02],
  [-2.82, 1.85, -0.06],
  [-3.14, 1.05, -0.1],
  [-3.04, 0.18, -0.08],
  [-2.62, -0.66, -0.02],
  [-2.06, -1.48, 0.06],
  [-1.35, -2.06, 0.14],
  [-0.68, -2.54, 0.22],
  // Inner sculpted halo framing the champagne-gold center portrait (4 pairs = 8)
  [-1.46, 1.66, 0.38],
  [-2.22, 0.96, 0.34],
  [-1.98, 0.02, 0.38],
  [-1.38, -0.68, 0.42],
];

function computeHeartSlotCoords(count: number): Array<[number, number, number]> {
  const baseCoords: Array<[number, number, number]> = [
    [0, 1.98, 0.3], // top cleft
    [0, -2.78, 0.28], // bottom tip
  ];

  // Interleave left & right mirrored pairs symmetrically
  for (const [x, y, z] of LEFT_HALF_COORDS) {
    baseCoords.push([x, y, z]);
    baseCoords.push([-x, y, z]);
  }

  if (count <= baseCoords.length) {
    return baseCoords.slice(0, count);
  }

  // Fallback parametric expansion if additional photos are ever added to birthday-content.ts
  const extra = count - baseCoords.length;
  for (let i = 0; i < extra; i++) {
    const t = ((i + 0.5) / extra) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    baseCoords.push([hx * 0.195, hy * 0.195, 0.05]);
  }
  return baseCoords;
}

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

function createMiniHeartGeo(scale: number): THREE.ExtrudeGeometry {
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
    bevelSize: 0.035 * scale,
    bevelThickness: 0.035 * scale,
  });
  geo.center();
  return geo;
}

export function createPhotoHeartSculpture(
  photos: HeartPhoto[],
  centerPortrait: HeartPhoto,
  maxAnisotropy: number,
  isMobile: boolean,
): PhotoHeartSculptureHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const interactiveMeshes: THREE.Mesh[] = [];
  const tiles: TileEntry[] = [];

  // 1. Romantic Pink & Golden Halo Backdrop behind the Heart
  const glowTex = track(createParticleGlowTexture());
  const haloBackMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff6b9d,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const bigHalo = new THREE.Sprite(haloBackMat);
  bigHalo.position.set(0, 0.05, -1.2);
  bigHalo.scale.set(9.5, 8.6, 1);
  group.add(bigHalo);

  // Subtle 3D heart aura point light
  const heartLight = new THREE.PointLight(0xff8fab, 3.2, 14, 1.8);
  heartLight.position.set(0, 0.2, 2.2);
  group.add(heartLight);

  // 2. Starter Tiny Glowing 3D Heart (Scene 6 step 1)
  const seedHeartGeo = track(createMiniHeartGeo(0.75));
  const seedHeartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff3b78,
      emissive: 0xff2968,
      emissiveIntensity: 1.4,
      roughness: 0.16,
      clearcoat: 1.0,
    }),
  );
  const seedHeart = new THREE.Mesh(seedHeartGeo, seedHeartMat);
  seedHeart.position.set(0, 0.12, 0.4);
  seedHeart.visible = false;
  group.add(seedHeart);

  // 3. Shared Beveled Polaroid Backing Plaque Geometry + Photo Face Plane
  const tileW = 0.62;
  const tileH = 0.78;
  const backingShape = createRoundedRectShape(tileW, tileH, 0.036);
  const backingGeo = track(
    new THREE.ExtrudeGeometry(backingShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    }),
  );
  backingGeo.center();

  const backingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7ebe1,
      roughness: 0.42,
      metalness: 0.04,
    }),
  );
  const photoPlaneGeo = track(new THREE.PlaneGeometry(tileW * 0.96, tileH * 0.96));

  const slots = computeHeartSlotCoords(photos.length);
  const texSize = isMobile ? { width: 320, height: 400 } : { width: 448, height: 560 };

  const STAGGER_SEC = 0.085;
  const FLY_DUR_SEC = 0.72;
  const START_OFFSET_SEC = 0.65;

  photos.forEach((photo, idx) => {
    const [tx, ty, tz] = slots[idx] ?? [0, 0, 0];
    const pivot = new THREE.Group();

    const backMesh = new THREE.Mesh(backingGeo, backingMat);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    pivot.add(backMesh);

    const faceMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.48,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const faceMesh = new THREE.Mesh(photoPlaneGeo, faceMat);
    faceMesh.position.z = 0.034;
    faceMesh.userData["galleryIndex"] = idx + 1;
    pivot.add(faceMesh);
    interactiveMeshes.push(faceMesh);

    // Load actual uploaded photograph cleanly with face-preserving focal crop
    void loadFramedPhotoTexture(photo, maxAnisotropy, {
      width: texSize.width,
      height: texSize.height,
      isCenter: false,
    }).then((tex) => {
      track(tex);
      faceMat.map = tex;
      faceMat.needsUpdate = true;
    });

    // Subtle 3D contour fan so heart feels voluminous while every face stays front-facing
    const normX = tx / 3.2;
    const normY = ty / 2.8;
    const targetRot = new THREE.Euler(
      normY * 0.06,
      -normX * 0.14,
      THREE.MathUtils.degToRad(photo.tilt * 0.7),
    );

    const angle = Math.atan2(ty, tx);
    const startPos = new THREE.Vector3(
      Math.cos(angle) * 0.45,
      Math.sin(angle) * 0.45 + 0.12,
      -2.2 - (idx % 4) * 0.35,
    );

    pivot.position.copy(startPos);
    pivot.scale.setScalar(0.001);
    pivot.visible = false;
    group.add(pivot);

    tiles.push({
      pivot,
      hitMesh: faceMesh,
      photoIndex: idx + 1,
      targetPos: new THREE.Vector3(tx, ty, tz),
      startPos,
      targetRot,
      revealDelay: START_OFFSET_SEC + idx * STAGGER_SEC,
      landedSoundPlayed: false,
      hoverScale: 1,
      baseTilt: THREE.MathUtils.degToRad(photo.tilt * 0.7),
    });
  });

  // =========================================================================
  // 4. SPECIAL CENTER PORTRAIT (Champagne-Gold Raised 3D Frame + Halo + Heartbeat)
  // =========================================================================
  const centerWrap = new THREE.Group();
  centerWrap.position.set(0, 0.12, 0.85);
  centerWrap.visible = false;
  centerWrap.scale.setScalar(0.001);
  group.add(centerWrap);

  const centerW = 1.56;
  const centerH = 2.08;

  // Brushed Champagne-Gold Outer Metallic Bezel
  const goldShape = createRoundedRectShape(centerW + 0.18, centerH + 0.18, 0.11);
  const goldGeo = track(
    new THREE.ExtrudeGeometry(goldShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.025,
      bevelThickness: 0.028,
    }),
  );
  goldGeo.center();
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xefd089,
      metalness: 0.9,
      roughness: 0.2,
      anisotropy: 0.7,
      clearcoat: 0.45,
      clearcoatRoughness: 0.15,
    }),
  );
  const goldFrameMesh = new THREE.Mesh(goldGeo, goldMat);
  goldFrameMesh.castShadow = true;
  goldFrameMesh.receiveShadow = true;
  centerWrap.add(goldFrameMesh);

  // Cream Mat Cushion inside Gold Bezel
  const matShape = createRoundedRectShape(centerW + 0.04, centerH + 0.04, 0.065);
  const matGeo = track(
    new THREE.ExtrudeGeometry(matShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.008,
      bevelThickness: 0.008,
    }),
  );
  matGeo.center();
  const creamMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8f0,
      roughness: 0.48,
      metalness: 0.02,
    }),
  );
  const matMesh = new THREE.Mesh(matGeo, creamMat);
  matMesh.position.z = 0.062;
  centerWrap.add(matMesh);

  // Center Portrait Actual Photo Face
  const centerFaceGeo = track(new THREE.PlaneGeometry(centerW * 0.96, centerH * 0.96));
  const centerFaceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.36,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const centerFaceMesh = new THREE.Mesh(centerFaceGeo, centerFaceMat);
  centerFaceMesh.position.z = 0.09;
  centerFaceMesh.userData["galleryIndex"] = 0;
  centerWrap.add(centerFaceMesh);
  interactiveMeshes.push(centerFaceMesh);

  void loadFramedPhotoTexture(centerPortrait, maxAnisotropy, {
    width: isMobile ? 512 : 720,
    height: isMobile ? 682 : 960,
    isCenter: true,
  }).then((tex) => {
    track(tex);
    centerFaceMat.map = tex;
    centerFaceMat.needsUpdate = true;
  });

  // Soft Pink Glowing Halo directly behind the Center Gold Portrait
  const centerHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8fbd,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const centerHaloSprite = new THREE.Sprite(centerHaloMat);
  centerHaloSprite.position.z = -0.14;
  centerHaloSprite.scale.set(3.4, 3.8, 1);
  centerWrap.add(centerHaloSprite);

  // Orbiting 3D Sparkles & Tiny Hearts around the Center Portrait & Full Heart
  const sparkleGeo = track(new THREE.OctahedronGeometry(0.055, 0));
  const sparkleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xffc66e,
      emissiveIntensity: 0.9,
      metalness: 0.6,
      roughness: 0.2,
    }),
  );
  const floatingSparkles: Array<{
    mesh: THREE.Mesh;
    radius: number;
    yOff: number;
    speed: number;
    phase: number;
  }> = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Mesh(sparkleGeo, sparkleMat);
    const isInner = i < 6;
    sp.position.set(0, 0, isInner ? 1.15 : 0.35);
    group.add(sp);
    floatingSparkles.push({
      mesh: sp,
      radius: isInner ? 1.25 + (i % 2) * 0.25 : 3.55 + (i % 3) * 0.45,
      yOff: Math.sin(i * 1.3) * (isInner ? 1.1 : 2.5),
      speed: isInner ? 0.75 : 0.38 + (i % 3) * 0.1,
      phase: (i * Math.PI * 2) / 16,
    });
  }

  // Reveal timing state
  const CENTER_REVEAL_AT = START_OFFSET_SEC + photos.length * STAGGER_SEC + 0.35;
  const COMPLETE_AT = CENTER_REVEAL_AT + 1.1;

  let revealStarted = false;
  let revealElapsed = 0;
  let hoveredIndex: number | null = null;
  let photoLandedCb: ((index: number) => void) | undefined;

  const startRevealSequence = (onPhotoLanded?: (index: number) => void) => {
    revealStarted = true;
    revealElapsed = 0;
    photoLandedCb = onPhotoLanded;
    centerWrap.visible = false;
    centerWrap.scale.setScalar(0.001);
    for (const tile of tiles) {
      tile.pivot.visible = false;
      tile.pivot.position.copy(tile.startPos);
      tile.pivot.scale.setScalar(0.001);
      tile.landedSoundPlayed = false;
    }
  };

  const setHoveredPhotoIndex = (photoIndex: number | null) => {
    hoveredIndex = photoIndex;
  };

  const getRevealState = () => ({
    started: revealStarted,
    complete: revealStarted && revealElapsed >= COMPLETE_AT,
    elapsedSinceStart: revealElapsed,
    orbitProgress: revealStarted
      ? THREE.MathUtils.clamp((revealElapsed - COMPLETE_AT) / 5.2, 0, 1)
      : 0,
  });

  const update = (elapsed: number, delta: number) => {
    const dt = Math.min(delta, 0.05);
    if (!revealStarted) return;

    revealElapsed += dt;

    // Step 1: Tiny starter glowing heart blooms then fades out as center portrait arrives
    const seedFadeOut = THREE.MathUtils.smoothstep(
      revealElapsed,
      CENTER_REVEAL_AT - 0.1,
      CENTER_REVEAL_AT + 0.55,
    );
    if (seedFadeOut < 0.99) {
      seedHeart.visible = true;
      const seedIn = THREE.MathUtils.smoothstep(revealElapsed, 0, 0.65);
      const pulse = 1 + Math.sin(elapsed * 5.2) * 0.12;
      seedHeart.scale.setScalar(seedIn * (1 - seedFadeOut) * pulse);
      seedHeart.rotation.y = elapsed * 1.4;
    } else {
      seedHeart.visible = false;
    }

    // Step 2: Assemble surrounding Polaroid frames one by one into 3D heart coordinates
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i]!;
      const localT = revealElapsed - tile.revealDelay;
      if (localT <= 0) continue;

      tile.pivot.visible = true;
      const progress = THREE.MathUtils.clamp(localT / FLY_DUR_SEC, 0, 1);
      // Smooth cubic ease-out with delicate overshoot feel
      const ease = 1 - Math.pow(1 - progress, 3);

      tile.pivot.position.lerpVectors(tile.startPos, tile.targetPos, ease);
      // Gentle Z arc during flight
      tile.pivot.position.z += Math.sin(progress * Math.PI) * 0.85;

      // Hover lift & scale
      const isHovered = hoveredIndex === tile.photoIndex;
      tile.hoverScale = THREE.MathUtils.damp(tile.hoverScale, isHovered ? 1.24 : 1.0, 11, dt);
      const scale = THREE.MathUtils.lerp(0.15, 1, ease) * tile.hoverScale;
      tile.pivot.scale.setScalar(scale);

      if (isHovered) {
        tile.pivot.position.z += 0.35;
      }

      tile.pivot.rotation.set(
        THREE.MathUtils.lerp(0.45, tile.targetRot.x, ease),
        THREE.MathUtils.lerp((i % 2 === 0 ? -1 : 1) * 0.9, tile.targetRot.y, ease),
        THREE.MathUtils.lerp(tile.baseTilt * 3, tile.targetRot.z, ease),
      );

      if (progress >= 0.45 && !tile.landedSoundPlayed) {
        tile.landedSoundPlayed = true;
        photoLandedCb?.(i);
      }
    }

    // Step 3: Special Champagne-Gold Center Portrait appears last & beats gently!
    if (revealElapsed >= CENTER_REVEAL_AT) {
      centerWrap.visible = true;
      const centerT = THREE.MathUtils.clamp((revealElapsed - CENTER_REVEAL_AT) / 0.95, 0, 1);
      const centerEase = 1 - Math.pow(1 - centerT, 3);
      const lubDub =
        centerT >= 0.95
          ? 1 +
            Math.pow(Math.max(0, Math.sin(elapsed * 2.5)), 8) * 0.042 +
            Math.pow(Math.max(0, Math.sin(elapsed * 2.5 - 0.65)), 10) * 0.025
          : 1;
      const isCenterHovered = hoveredIndex === 0;
      const centerScale = centerEase * lubDub * (isCenterHovered ? 1.07 : 1.0);
      centerWrap.scale.setScalar(centerScale);
      centerWrap.position.z = 0.85 + Math.sin(elapsed * 1.6) * 0.04;
      centerHaloMat.opacity = 0.68 + Math.sin(elapsed * 2.5) * 0.16;
    }

    // Whole completed heart gentle float
    if (revealElapsed >= COMPLETE_AT) {
      group.position.y = Math.sin(elapsed * 1.15) * 0.08;
    }

    // Floating 3D golden sparkles orbiting sculpture
    for (const sp of floatingSparkles) {
      const a = elapsed * sp.speed + sp.phase;
      sp.mesh.position.x = Math.cos(a) * sp.radius;
      sp.mesh.position.y = sp.yOff + Math.sin(a * 1.7) * 0.28;
      sp.mesh.position.z = Math.sin(a) * 0.9 + 0.35;
      sp.mesh.rotation.y = elapsed * 1.8;
      sp.mesh.rotation.x = elapsed * 1.2;
      const twinkle = 0.65 + Math.sin(elapsed * 3.5 + sp.phase) * 0.4;
      sp.mesh.scale.setScalar(twinkle * THREE.MathUtils.clamp(revealElapsed / 1.5, 0, 1));
    }
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    group,
    interactiveMeshes,
    startRevealSequence,
    getRevealState,
    setHoveredPhotoIndex,
    update,
    dispose,
  };
}
