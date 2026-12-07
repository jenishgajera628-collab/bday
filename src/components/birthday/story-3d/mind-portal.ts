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

function createMindCloudLobePath(radius: number, lobes = 10): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const pts: THREE.Vector3[] = [];
  const steps = lobes * 8;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const wave = Math.abs(Math.sin(t * (lobes / 2))) * 0.24;
    const r = radius + wave;
    pts.push(new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r * 0.88, 0));
  }
  for (let i = 0; i < pts.length - 1; i++) {
    path.add(new THREE.LineCurve3(pts[i]!, pts[i + 1]!));
  }
  return path;
}

export function createMindPortal(isMobile: boolean): MindPortalHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const glowTex = track(createParticleGlowTexture());

  // 1. Custom GLSL Swirling Pink, Purple & Golden Mind-Vortex Disc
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

          // Soft dreamy spiral arms inside the mind gateway
          float swirl = angle * 3.0 - r * 7.5 + uTime * 2.6;
          float waveA = 0.5 + 0.5 * sin(swirl);
          float waveB = 0.5 + 0.5 * cos(angle * 5.0 + r * 9.0 - uTime * 3.2);

          float ringHalo = exp(-pow((r - 0.54) * 4.0, 2.0));
          float coreGlow = exp(-r * 2.8) * (0.72 + 0.48 * uProgress);
          float radialFade = smoothstep(1.0, 0.24, r);

          vec3 colPurple = vec3(0.62, 0.30, 0.92);
          vec3 colPink   = vec3(1.0, 0.46, 0.74);
          vec3 colGold   = vec3(0.99, 0.85, 0.52);

          vec3 color = mix(colPurple, colPink, waveA * 0.78 + 0.14);
          color = mix(color, colGold, waveB * ringHalo * 0.76 + coreGlow * 0.48);

          float alpha = (coreGlow * 0.92 + ringHalo * (0.5 + 0.45 * waveA)) * radialFade;
          alpha = clamp(alpha, 0.0, 0.94);
          gl_FragColor = vec4(color, alpha);
        }
      `,
    }),
  );

  const portalDisc = new THREE.Mesh(track(new THREE.PlaneGeometry(4.4, 4.4)), vortexMat);
  portalDisc.position.set(0, 0, -0.18);
  group.add(portalDisc);

  // 2. Luminous Scalloped Mind-Cloud Silhouette Gateway & Thought-Spark Orbs
  const goldRingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4d28b,
      emissive: 0xd99640,
      emissiveIntensity: 0.85,
      metalness: 0.86,
      roughness: 0.18,
      clearcoat: 0.85,
    }),
  );
  const lavenderRingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd4a2ff,
      emissive: 0x994dff,
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.25,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const roseRingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff8ab6,
      emissive: 0xff4988,
      emissiveIntensity: 1.32,
      roughness: 0.18,
      metalness: 0.22,
      transparent: true,
      opacity: 0.92,
    }),
  );

  const mindCloudGroup = new THREE.Group();
  const outerMindPath = createMindCloudLobePath(1.42, 10);
  const outerMindGeo = track(new THREE.TubeGeometry(outerMindPath, 96, 0.048, 10, true));
  const outerMindMesh = new THREE.Mesh(outerMindGeo, roseRingMat);

  const innerMindPath = createMindCloudLobePath(1.24, 10);
  const innerMindGeo = track(new THREE.TubeGeometry(innerMindPath, 96, 0.032, 8, true));
  const innerMindMesh = new THREE.Mesh(innerMindGeo, goldRingMat);
  innerMindMesh.position.z = 0.06;

  // Thought-trail sparkling spheres connecting boy's head up into the opening mind portal
  const orbGeo = track(new THREE.SphereGeometry(0.11, 14, 12));
  const orbLow = new THREE.Mesh(orbGeo, lavenderRingMat);
  orbLow.position.set(0.12, -1.62, 0.15);
  orbLow.scale.setScalar(0.75);
  const orbMid = new THREE.Mesh(orbGeo, roseRingMat);
  orbMid.position.set(0.05, -1.25, 0.08);
  orbMid.scale.setScalar(1.05);

  mindCloudGroup.add(outerMindMesh, innerMindMesh, orbLow, orbMid);
  group.add(mindCloudGroup);

  const heroRings: Array<{ mesh: THREE.Mesh; speedX: number; speedY: number; speedZ: number }> = [];
  const ringSpecs: Array<[number, number, THREE.Material, number, number, number]> = [
    [1.68, 0.04, goldRingMat, 0.2, 0.35, 0.65],
    [1.36, 0.032, roseRingMat, -0.35, 0.22, -0.85],
    [1.08, 0.028, lavenderRingMat, 0.28, -0.32, 0.95],
  ];
  for (const [radius, tube, mat, sx, sy, sz] of ringSpecs) {
    const rMesh = new THREE.Mesh(track(new THREE.TorusGeometry(radius, tube, 14, 72)), mat);
    group.add(rMesh);
    heroRings.push({ mesh: rMesh, speedX: sx, speedY: sy, speedZ: sz });
  }

  // 3. Deep Volumetric Dream Tunnel Group (materializes inside gateway as camera enters)
  const tunnelGroup = new THREE.Group();
  group.add(tunnelGroup);

  const tunnelRingMats = [lavenderRingMat, roseRingMat, goldRingMat];
  const tunnelRings: Array<{ mesh: THREE.Mesh; baseZ: number; phase: number }> = [];
  const tunnelGeo = track(new THREE.TorusGeometry(2.25, 0.03, 10, 56));
  const ringCount = isMobile ? 11 : 16;
  for (let i = 0; i < ringCount; i++) {
    const mat = tunnelRingMats[i % tunnelRingMats.length]!;
    const mesh = new THREE.Mesh(tunnelGeo, mat);
    const z = -1.6 - i * 1.55;
    mesh.position.set(Math.sin(i * 0.42) * 0.16, Math.cos(i * 0.35) * 0.12, z);
    mesh.scale.setScalar(1.0 + (i % 3) * 0.06);
    tunnelGroup.add(mesh);
    tunnelRings.push({ mesh, baseZ: z, phase: i * 0.55 });
  }

  // 4. Spiraling Luminous Pink, Purple & Golden Light Trails along the Tunnel
  const streamCount = isMobile ? 4 : 6;
  const streamColors = [0xff8ab6, 0xd49eff, 0xf7d68d, 0xffa6d0, 0xb88cff, 0xfee0a3];
  const streamMats: THREE.MeshBasicMaterial[] = [];
  for (let s = 0; s < streamCount; s++) {
    const pts: THREE.Vector3[] = [];
    const baseAngle = (s / streamCount) * Math.PI * 2;
    for (let k = 0; k <= 26; k++) {
      const t = k / 26;
      const a = baseAngle + t * Math.PI * 3.4;
      const rad = 1.62 + Math.sin(t * Math.PI * 2 + s) * 0.24;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, -0.4 - t * 26.5));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = track(new THREE.TubeGeometry(curve, 64, 0.022, 8, false));
    const tubeMat = track(
      new THREE.MeshBasicMaterial({
        color: streamColors[s % streamColors.length]!,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    streamMats.push(tubeMat);
    tunnelGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
  }

  // 5. Floating Tiny Glowing 3D Hearts drifting inside the Mind Tunnel
  const tinyHeartGeo = track(createTinyHeartGeo());
  const tinyHeartMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xff629a,
      emissive: 0xff3b7d,
      emissiveIntensity: 1.25,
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
  const heartTotal = isMobile ? 18 : 28;
  for (let i = 0; i < heartTotal; i++) {
    const hMesh = new THREE.Mesh(tinyHeartGeo, tinyHeartMat);
    const angle = i * 1.45;
    const radius = 0.85 + (i % 4) * 0.34;
    const z = -1.0 - (i / heartTotal) * 24.0;
    hMesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
    hMesh.scale.setScalar(0.55 + (i % 3) * 0.18);
    tunnelGroup.add(hMesh);
    tunnelHearts.push({
      mesh: hMesh,
      radius,
      angle,
      z,
      speed: 0.9 + (i % 5) * 0.22,
    });
  }

  // 6a. Gateway Sparkle Halo around the Mind Portal Entrance
  const gateSparkCount = isMobile ? 36 : 64;
  const gateSparkPos = new Float32Array(gateSparkCount * 3);
  for (let i = 0; i < gateSparkCount; i++) {
    const a = (i / gateSparkCount) * Math.PI * 2 + Math.random() * 0.2;
    const r = 0.85 + Math.random() * 1.05;
    gateSparkPos[i * 3] = Math.cos(a) * r;
    gateSparkPos[i * 3 + 1] = Math.sin(a) * r * 0.9;
    gateSparkPos[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
  }
  const gateSparkGeo = track(new THREE.BufferGeometry());
  gateSparkGeo.setAttribute("position", new THREE.BufferAttribute(gateSparkPos, 3));
  const gateSparkMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffd9ec,
      size: 0.18,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const gateSparkPoints = new THREE.Points(gateSparkGeo, gateSparkMat);
  group.add(gateSparkPoints);

  // 6b. Magical Pink, Lavender & Gold Bokeh Sparkles along Tunnel
  const sparkCount = isMobile ? 120 : 210;
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.55 + Math.random() * 2.35;
    sparkPos[i * 3] = Math.cos(a) * r;
    sparkPos[i * 3 + 1] = Math.sin(a) * r;
    sparkPos[i * 3 + 2] = -0.8 - Math.random() * 26.0;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffd0ea,
      size: 0.22,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  tunnelGroup.add(sparkPoints);

  const portalCoreLight = new THREE.PointLight(0xff89c2, 4.4, 24, 1.5);
  portalCoreLight.position.set(0, 0, 0.4);
  group.add(portalCoreLight);

  const update: MindPortalHandle["update"] = (elapsed, _delta, progress) => {
    vortexUniforms.uTime.value = elapsed;
    vortexUniforms.uProgress.value = progress;

    // Portal blooms slowly above the boy (0..0.34), then stays wide open as camera flies inside
    const openScale = THREE.MathUtils.smoothstep(progress, 0.02, 0.34);
    const bloomScale = 0.04 + 0.96 * openScale;

    portalDisc.scale.setScalar(bloomScale * (1 + Math.sin(elapsed * 2.8) * 0.03));
    mindCloudGroup.scale.setScalar(bloomScale * (1 + Math.sin(elapsed * 2.4) * 0.025));
    mindCloudGroup.rotation.z = Math.sin(elapsed * 0.7) * 0.05;

    // Thought-trail spheres fade gently as camera passes through the entrance
    const orbVis = openScale > 0.05 && progress < 0.42;
    orbLow.visible = orbVis;
    orbMid.visible = orbVis;
    orbLow.position.y = -1.62 + Math.sin(elapsed * 3.5) * 0.06;
    orbMid.position.y = -1.25 + Math.cos(elapsed * 3.2) * 0.06;

    for (const r of heroRings) {
      r.mesh.scale.setScalar(bloomScale);
      r.mesh.rotation.x = Math.sin(elapsed * r.speedX) * 0.28;
      r.mesh.rotation.y = Math.cos(elapsed * r.speedY) * 0.28;
      r.mesh.rotation.z = elapsed * r.speedZ;
    }

    const tunnelFade = THREE.MathUtils.smoothstep(progress, 0.24, 0.48);
    tunnelGroup.visible = tunnelFade > 0.02;
    for (const mat of streamMats) {
      mat.opacity = 0.78 * tunnelFade;
    }
    sparkMat.opacity = 0.9 * tunnelFade;
    gateSparkMat.opacity = 0.92 * openScale;
    gateSparkPoints.scale.setScalar(bloomScale);
    gateSparkPoints.rotation.z = elapsed * 0.24;

    for (const tr of tunnelRings) {
      const pulse = 1 + Math.sin(elapsed * 2.6 + tr.phase) * 0.065;
      tr.mesh.visible = tunnelFade > 0.02;
      tr.mesh.scale.setScalar(pulse * Math.max(0.01, tunnelFade));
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
    portalCoreLight.intensity = 2.6 + openScale * 3.8 + Math.sin(elapsed * 4.0) * 0.5;
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, update, dispose };
}
