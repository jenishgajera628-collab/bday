import * as THREE from "three";

import { createParticleGlowTexture } from "./textures";

export interface MindPortalHandle {
  group: THREE.Group;
  update: (elapsed: number, delta: number, progress: number) => void;
  dispose: () => void;
}

function createTinyHeartGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.12);
  shape.bezierCurveTo(0, 0.19, -0.1, 0.24, -0.18, 0.16);
  shape.bezierCurveTo(-0.26, 0.08, -0.2, -0.07, 0, -0.19);
  shape.bezierCurveTo(0.2, -0.07, 0.26, 0.08, 0.18, 0.16);
  shape.bezierCurveTo(0.1, 0.24, 0, 0.19, 0, 0.12);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  geo.center();
  return geo;
}

export function createMindPortal(isMobile: boolean): MindPortalHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const glowTex = track(createParticleGlowTexture());

  // 1. Custom GLSL Swirling Romantic Dream-Mind Vortex Disc
  const vortexUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
  };
  const vortexMat = track(
    new THREE.ShaderMaterial({
      uniforms: vortexUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float angle = atan(p.y, p.x);

          // Soft dreamy spiral arms
          float swirl = angle * 3.0 - r * 7.5 + uTime * 2.4;
          float waveA = 0.5 + 0.5 * sin(swirl);
          float waveB = 0.5 + 0.5 * cos(angle * 5.0 + r * 9.0 - uTime * 3.1);

          float ringHalo = exp(-pow((r - 0.56) * 4.2, 2.0));
          float coreGlow = exp(-r * 3.2) * (0.65 + 0.45 * uProgress);
          float radialFade = smoothstep(1.0, 0.25, r);

          vec3 colViolet = vec3(0.56, 0.28, 0.86);
          vec3 colRose   = vec3(1.0, 0.48, 0.72);
          vec3 colGold   = vec3(0.98, 0.84, 0.54);

          vec3 color = mix(colViolet, colRose, waveA * 0.75 + 0.15);
          color = mix(color, colGold, waveB * ringHalo * 0.72 + coreGlow * 0.45);

          float alpha = (coreGlow * 0.9 + ringHalo * (0.45 + 0.45 * waveA)) * radialFade;
          alpha = clamp(alpha, 0.0, 0.92);
          gl_FragColor = vec4(color, alpha);
        }
      `,
    }),
  );

  const portalDisc = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 5.6)), vortexMat);
  portalDisc.position.set(0, 0, -0.4);
  group.add(portalDisc);

  // 2. Ornate Rotating Portal Rings (Champagne-Gold, Rose-Quartz & Lavender)
  const goldRingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4d28b,
      emissive: 0xd99640,
      emissiveIntensity: 0.75,
      metalness: 0.86,
      roughness: 0.18,
      clearcoat: 0.85,
    }),
  );
  const lavenderRingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd4a2ff,
      emissive: 0x994dff,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const roseRingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff8ab6,
      emissive: 0xff4988,
      emissiveIntensity: 1.25,
      roughness: 0.18,
      metalness: 0.22,
      transparent: true,
      opacity: 0.9,
    }),
  );

  const heroRings: Array<{ mesh: THREE.Mesh; speedX: number; speedY: number; speedZ: number }> = [];
  const ringSpecs: Array<[number, number, THREE.Material, number, number, number]> = [
    [2.15, 0.045, goldRingMat, 0.2, 0.35, 0.65],
    [1.82, 0.036, roseRingMat, -0.35, 0.22, -0.85],
    [1.48, 0.032, lavenderRingMat, 0.28, -0.32, 0.95],
  ];
  for (const [radius, tube, mat, sx, sy, sz] of ringSpecs) {
    const rMesh = new THREE.Mesh(track(new THREE.TorusGeometry(radius, tube, 14, 72)), mat);
    group.add(rMesh);
    heroRings.push({ mesh: rMesh, speedX: sx, speedY: sy, speedZ: sz });
  }

  // 3. Deep Volumetric Dream Tunnel Rings extending along -Z
  const tunnelRingMats = [lavenderRingMat, roseRingMat, goldRingMat];
  const tunnelRings: Array<{ mesh: THREE.Mesh; baseZ: number; phase: number }> = [];
  const tunnelGeo = track(new THREE.TorusGeometry(2.35, 0.03, 10, 56));
  const ringCount = isMobile ? 10 : 15;
  for (let i = 0; i < ringCount; i++) {
    const mat = tunnelRingMats[i % tunnelRingMats.length]!;
    const mesh = new THREE.Mesh(tunnelGeo, mat);
    const z = -1.6 - i * 1.65;
    mesh.position.set(Math.sin(i * 0.42) * 0.18, Math.cos(i * 0.35) * 0.14, z);
    mesh.scale.setScalar(1.0 + (i % 3) * 0.06);
    group.add(mesh);
    tunnelRings.push({ mesh, baseZ: z, phase: i * 0.55 });
  }

  // 4. Spiraling Luminous Mind-Thought Light Trails along the Tunnel
  const streamCount = isMobile ? 3 : 5;
  const streamColors = [0xff8ab6, 0xd49eff, 0xf7d68d, 0xffa6d0, 0xb88cff];
  for (let s = 0; s < streamCount; s++) {
    const pts: THREE.Vector3[] = [];
    const baseAngle = (s / streamCount) * Math.PI * 2;
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const a = baseAngle + t * Math.PI * 3.2;
      const rad = 1.65 + Math.sin(t * Math.PI * 2 + s) * 0.25;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, 0.4 - t * 26.5));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = track(new THREE.TubeGeometry(curve, 64, 0.022, 8, false));
    const tubeMat = track(
      new THREE.MeshBasicMaterial({
        color: streamColors[s % streamColors.length]!,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    group.add(new THREE.Mesh(tubeGeo, tubeMat));
  }

  // 5. Floating Tiny Glowing 3D Hearts drifting inside the Mind Tunnel
  const tinyHeartGeo = track(createTinyHeartGeo());
  const tinyHeartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff629a,
      emissive: 0xff3b7d,
      emissiveIntensity: 1.2,
      roughness: 0.18,
      clearcoat: 1.0,
    }),
  );
  const tunnelHearts: Array<{
    mesh: THREE.Mesh;
    radius: number;
    angle: number;
    z: number;
    speed: number;
  }> = [];
  const heartTotal = isMobile ? 16 : 26;
  for (let i = 0; i < heartTotal; i++) {
    const hMesh = new THREE.Mesh(tinyHeartGeo, tinyHeartMat);
    const angle = i * 1.45;
    const radius = 0.9 + (i % 4) * 0.34;
    const z = -0.8 - (i / heartTotal) * 24.5;
    hMesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
    hMesh.scale.setScalar(0.55 + (i % 3) * 0.18);
    group.add(hMesh);
    tunnelHearts.push({
      mesh: hMesh,
      radius,
      angle,
      z,
      speed: 0.9 + (i % 5) * 0.22,
    });
  }

  // 6. Soft Dream Bokeh Sparkles swirling down the tunnel
  const sparkCount = isMobile ? 130 : 240;
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.65 + Math.random() * 2.4;
    sparkPos[i * 3] = Math.cos(a) * r;
    sparkPos[i * 3 + 1] = Math.sin(a) * r;
    sparkPos[i * 3 + 2] = 0.8 - Math.random() * 27.5;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffc6e4,
      size: 0.22,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  const portalCoreLight = new THREE.PointLight(0xff89c2, 4.2, 24, 1.5);
  portalCoreLight.position.set(0, 0, -2.2);
  group.add(portalCoreLight);

  const update: MindPortalHandle["update"] = (elapsed, _delta, progress) => {
    vortexUniforms.uTime.value = elapsed;
    vortexUniforms.uProgress.value = progress;

    // Open portal gracefully over first 28% of scene
    const openScale = THREE.MathUtils.smoothstep(progress, 0, 0.26);
    const bloomScale = 0.06 + 0.94 * openScale;
    portalDisc.scale.setScalar(bloomScale * (1 + Math.sin(elapsed * 2.8) * 0.03));

    for (const r of heroRings) {
      r.mesh.scale.setScalar(bloomScale);
      r.mesh.rotation.x = Math.sin(elapsed * r.speedX) * 0.34;
      r.mesh.rotation.y = Math.cos(elapsed * r.speedY) * 0.34;
      r.mesh.rotation.z = elapsed * r.speedZ;
    }

    for (const tr of tunnelRings) {
      const pulse = 1 + Math.sin(elapsed * 2.6 + tr.phase) * 0.065;
      tr.mesh.scale.setScalar(pulse * Math.min(1, openScale * 1.4));
      tr.mesh.rotation.z = elapsed * 0.45 + tr.phase;
    }

    for (const th of tunnelHearts) {
      const a = th.angle + elapsed * 0.55;
      th.mesh.position.x = Math.cos(a) * th.radius;
      th.mesh.position.y = Math.sin(a) * th.radius + Math.sin(elapsed * 2.2 + th.angle) * 0.14;
      th.mesh.rotation.y = elapsed * th.speed;
      th.mesh.rotation.z = Math.sin(elapsed * 1.8 + th.angle) * 0.18;
    }

    sparkPoints.rotation.z = -elapsed * 0.18;
    portalCoreLight.intensity = 2.8 + openScale * 3.4 + Math.sin(elapsed * 4.0) * 0.5;
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, update, dispose };
}
