import * as THREE from "three";

import { createParticleGlowTexture, loadStandalonePortraitTexture } from "./textures";

export interface FloatingPhotoFrameHandle {
  group: THREE.Group;
  update: (elapsed: number, delta: number, intensity?: number) => void;
  dispose: () => void;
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

function createTinyHeartGeo(scale: number): THREE.ExtrudeGeometry {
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
    depth: 0.08 * scale,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.025 * scale,
    bevelThickness: 0.025 * scale,
  });
  geo.center();
  return geo;
}

export function createFloatingPhotoFrame(
  photoSrc: string,
  maxAnisotropy: number,
): FloatingPhotoFrameHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Champagne-gold metallic frame + warm cream inner mat + glowing pink halo
  const frameOuterW = 0.88;
  const frameOuterH = 1.14;
  const frameShape = createRoundedRectShape(frameOuterW, frameOuterH, 0.08);
  const frameGeo = track(
    new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.018,
    }),
  );
  frameGeo.center();

  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4d28b,
      metalness: 0.88,
      roughness: 0.18,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      emissive: new THREE.Color(0x6b283f),
      emissiveIntensity: 0.22,
    }),
  );
  const frameMesh = new THREE.Mesh(frameGeo, goldMat);
  frameMesh.castShadow = true;
  group.add(frameMesh);

  const matShape = createRoundedRectShape(frameOuterW - 0.09, frameOuterH - 0.09, 0.05);
  const matGeo = track(new THREE.ShapeGeometry(matShape));
  const creamMatMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8ef,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const matMesh = new THREE.Mesh(matGeo, creamMatMat);
  matMesh.position.z = 0.046;
  group.add(matMesh);

  const photoPlaneGeo = track(new THREE.PlaneGeometry(0.71, 0.94));
  const photoMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.04,
    }),
  );
  const photoPlane = new THREE.Mesh(photoPlaneGeo, photoMat);
  photoPlane.position.z = 0.05;
  group.add(photoPlane);

  void loadStandalonePortraitTexture(photoSrc, maxAnisotropy, {
    width: 512,
    height: 680,
    focalY: 0.34,
  }).then((tex) => {
    track(tex);
    photoMat.map = tex;
    photoMat.needsUpdate = true;
  });

  // Pink & champagne soft halo behind the frame
  const glowTex = track(createParticleGlowTexture());
  const haloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffa6c9,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(2.25, 2.75, 1);
  haloSprite.position.z = -0.08;
  group.add(haloSprite);

  const frameLight = new THREE.PointLight(0xffb5d2, 1.4, 4.5, 1.8);
  frameLight.position.set(0, 0.1, 0.65);
  group.add(frameLight);

  // Orbiting miniature 3D hearts around the frame
  const heartGeo = track(createTinyHeartGeo(0.24));
  const heartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff7da9,
      emissive: new THREE.Color(0xff4f8b),
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.85,
    }),
  );

  const orbitHearts: Array<{ mesh: THREE.Mesh; offset: number; radiusX: number; radiusY: number }> =
    [];
  for (let i = 0; i < 4; i++) {
    const mesh = new THREE.Mesh(heartGeo, heartMat);
    group.add(mesh);
    orbitHearts.push({
      mesh,
      offset: (i / 4) * Math.PI * 2,
      radiusX: 0.56 + (i % 2) * 0.08,
      radiusY: 0.66 + (i % 2) * 0.06,
    });
  }

  let pulsePhase = 0;

  const update = (elapsed: number, delta: number, intensity = 1) => {
    pulsePhase += delta * 1.8;
    const hoverY = Math.sin(elapsed * 1.9) * 0.048;
    frameMesh.position.y = hoverY;
    matMesh.position.y = hoverY;
    photoPlane.position.y = hoverY;
    haloSprite.position.y = hoverY;

    const tiltY = Math.sin(elapsed * 1.15) * 0.14;
    const tiltZ = Math.cos(elapsed * 0.9) * 0.028;
    group.rotation.y = tiltY;
    group.rotation.z = tiltZ;

    const glowBreath = 0.86 + Math.sin(pulsePhase) * 0.14;
    haloMat.opacity = 0.62 * glowBreath * intensity;
    frameLight.intensity = 1.35 * glowBreath * intensity;

    for (let i = 0; i < orbitHearts.length; i++) {
      const oh = orbitHearts[i]!;
      const a = elapsed * 1.25 + oh.offset;
      oh.mesh.position.set(
        Math.cos(a) * oh.radiusX,
        hoverY + Math.sin(a * 1.4) * oh.radiusY * 0.58,
        0.12 + Math.sin(a) * 0.14,
      );
      oh.mesh.rotation.y = elapsed * 1.6 + oh.offset;
      const sc = (0.75 + Math.sin(elapsed * 2.8 + i) * 0.2) * intensity;
      oh.mesh.scale.setScalar(sc);
    }
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, update, dispose };
}
