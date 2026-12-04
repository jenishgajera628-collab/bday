import { Flower2, Heart, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { roseGardenCompliments, type RoseCompliment } from "@/lib/birthday-content";

interface RoseGarden3DProps {
  onSelectRose?: (compliment: RoseCompliment) => void;
}

const _rayMouse = new THREE.Vector2();
const _dummy = new THREE.Object3D();

const ROSE_HEX_PALETTE = [
  0xd62849, // Velvet Crimson
  0xff8fab, // Blush Rose
  0xf7a072, // Champagne Coral
  0x9e1946, // Deep Burgundy
  0xffb3c6, // Petal Pink
  0xe63946, // Warm Scarlet
  0xd883a8, // Dusty Mauve
  0xff9f80, // Sunset Peach
  0xc9184a, // Ruby Blossom
  0xf2849e, // Rosy Dawn
];

// Balanced staggered layout across 2 depth rows in the 3D garden bed
const ROSE_POSITIONS: Array<[number, number, number, number]> = [
  [-4.2, -0.9, 1.05, 0.12],
  [-2.5, 0.45, 0.98, -0.08],
  [-1.0, -1.15, 1.12, 0.05],
  [0.5, 0.35, 1.06, 0.14],
  [2.1, -0.95, 1.02, -0.11],
  [3.9, 0.25, 0.96, 0.09],
  [-3.3, 1.4, 0.92, -0.14],
  [-1.4, 1.55, 0.95, 0.1],
  [1.4, 1.45, 0.94, -0.07],
  [3.3, 1.35, 0.9, 0.12],
];

type RoseAgent = {
  root: THREE.Group;
  headGroup: THREE.Group;
  petalMaterials: THREE.MeshPhysicalMaterial[];
  haloSprite: THREE.Sprite;
  basePos: THREE.Vector3;
  baseScale: number;
  baseRot: number;
  phase: number;
  hoverLift: number;
};

function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(255, 226, 236, 0.95)");
  grad.addColorStop(0.45, "rgba(255, 138, 178, 0.42)");
  grad.addColorStop(1, "rgba(255, 138, 178, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function RoseGarden3D({ onSelectRose }: RoseGarden3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectedIndexRef = useRef<number>(0);
  const onSelectRoseRef = useRef(onSelectRose);
  onSelectRoseRef.current = onSelectRose;

  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [visitedIndices, setVisitedIndices] = useState<number[]>([0]);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const selectRose = (idx: number) => {
    selectedIndexRef.current = idx;
    setSelectedIndex(idx);
    setVisitedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    const item = roseGardenCompliments[idx];
    if (item) {
      onSelectRoseRef.current?.(item);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    let webglOk = true;
    try {
      const probe = document.createElement("canvas");
      const gl2 = probe.getContext("webgl2");
      const gl = gl2 || probe.getContext("webgl");
      if (!gl) {
        webglOk = false;
      } else {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? "");
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      webglOk = false;
    }

    if (!webglOk) {
      setWebglUnavailable(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 440;
    const isMobile = width < 640;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160a14);
    scene.fog = new THREE.FogExp2(0x1b0b18, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(0, 3.2, isMobile ? 9.6 : 7.6);
    camera.lookAt(0, 1.1, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 12.5;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.48;
    controls.minAzimuthAngle = -0.85;
    controls.maxAzimuthAngle = 0.85;
    controls.target.set(0, 1.05, 0);
    controls.update();

    // Lighting
    const hemi = new THREE.HemisphereLight(0xffcadb, 0x1b2d1b, 0.9);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight(0xffe1be, 2.2);
    keySun.position.set(6, 10, 7);
    keySun.castShadow = !isSoftwareGl;
    keySun.shadow.mapSize.set(1024, 1024);
    keySun.shadow.camera.near = 1;
    keySun.shadow.camera.far = 30;
    keySun.shadow.camera.left = -8;
    keySun.shadow.camera.right = 8;
    keySun.shadow.camera.top = 8;
    keySun.shadow.camera.bottom = -8;
    scene.add(keySun);

    const rimLight = new THREE.DirectionalLight(0xff82ad, 1.1);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Soft Velvet Garden Mound Floor
    const groundGeo = track(new THREE.CircleGeometry(14, 48));
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1d3422,
        roughness: 0.92,
        metalness: 0.02,
      }),
    );
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    // Decorative Curved Mossy Raised Bed Rim
    const bedGeo = track(new THREE.CylinderGeometry(5.6, 6.2, 0.24, 40));
    const bedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x264429,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    const bedMesh = new THREE.Mesh(bedGeo, bedMat);
    bedMesh.position.y = 0.08;
    bedMesh.scale.set(1.12, 1, 0.62);
    bedMesh.receiveShadow = true;
    scene.add(bedMesh);

    // Shared Rose Geometry Parts (Stem, Leaf, Sepal, Inner Bud, Cupped Petals)
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 0.55, 0.03),
      new THREE.Vector3(-0.04, 1.15, -0.02),
      new THREE.Vector3(0.02, 1.68, 0),
    ]);
    const stemGeo = track(new THREE.TubeGeometry(stemCurve, 14, 0.038, 7, false));
    const stemMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2f6b3a,
        roughness: 0.72,
        metalness: 0.03,
      }),
    );

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.14, 0.08, 0.18, 0.28, 0, 0.42);
    leafShape.bezierCurveTo(-0.18, 0.28, -0.14, 0.08, 0, 0);
    const leafGeo = track(new THREE.ShapeGeometry(leafShape, 8));
    const leafMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b8045,
        roughness: 0.58,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    );

    const calyxGeo = track(new THREE.ConeGeometry(0.14, 0.16, 6));
    const budGeo = track(new THREE.SphereGeometry(0.12, 12, 10));
    budGeo.scale(1, 1.35, 1);

    // Cupped Rose Petal Shell
    const petalGeo = track(
      new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 0.95, 0.18, Math.PI * 0.68),
    );

    const glowTex = track(createGlowTexture());
    const roses: RoseAgent[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    const count = Math.min(ROSE_POSITIONS.length, roseGardenCompliments.length);

    for (let i = 0; i < count; i++) {
      const [rx, rz, rScale, rRot] = ROSE_POSITIONS[i]!;
      const roseRoot = new THREE.Group();
      roseRoot.position.set(rx, 0.18, rz);
      roseRoot.scale.setScalar(rScale);
      roseRoot.rotation.y = rRot;

      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.castShadow = true;
      roseRoot.add(stem);

      // Opposite serrated garden leaves on stem
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(side * 0.04, 0.62 + (side > 0 ? 0.22 : 0), 0);
        leaf.rotation.set(0.55, side * 0.5, side * -0.95);
        leaf.castShadow = true;
        roseRoot.add(leaf);
      }

      // Lush Multi-Petal Rose Blossom Head
      const headGroup = new THREE.Group();
      headGroup.position.set(0.02, 1.68, 0);
      roseRoot.add(headGroup);

      const calyx = new THREE.Mesh(calyxGeo, leafMat);
      calyx.position.y = -0.04;
      calyx.rotation.x = Math.PI;
      headGroup.add(calyx);

      const baseHex = ROSE_HEX_PALETTE[i % ROSE_HEX_PALETTE.length]!;
      const innerPetalMat = track(
        new THREE.MeshPhysicalMaterial({
          color: baseHex,
          emissive: baseHex,
          emissiveIntensity: 0.12,
          roughness: 0.34,
          metalness: 0.02,
          sheen: 0.8,
          sheenColor: new THREE.Color(0xffd6e6),
          side: THREE.DoubleSide,
        }),
      );
      const outerPetalMat = track(
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(baseHex).lerp(new THREE.Color(0xffe0ec), 0.18),
          emissive: baseHex,
          emissiveIntensity: 0.1,
          roughness: 0.38,
          metalness: 0.02,
          sheen: 0.9,
          sheenColor: new THREE.Color(0xfff0f5),
          side: THREE.DoubleSide,
        }),
      );

      // Center velvet bud
      const bud = new THREE.Mesh(budGeo, innerPetalMat);
      bud.position.y = 0.12;
      bud.userData["roseIndex"] = i;
      headGroup.add(bud);
      hitMeshes.push(bud);

      // 3 concentric spiral rings of sculpted rose petals (inner 5, mid 6, outer 7)
      const rings: Array<{
        count: number;
        radius: number;
        tilt: number;
        scale: number;
        mat: THREE.MeshPhysicalMaterial;
        yOff: number;
      }> = [
        { count: 5, radius: 0.055, tilt: 0.28, scale: 0.68, mat: innerPetalMat, yOff: 0.08 },
        { count: 6, radius: 0.11, tilt: 0.56, scale: 0.94, mat: innerPetalMat, yOff: 0.06 },
        { count: 7, radius: 0.175, tilt: 0.88, scale: 1.18, mat: outerPetalMat, yOff: 0.03 },
      ];

      for (let rIdx = 0; rIdx < rings.length; rIdx++) {
        const ring = rings[rIdx]!;
        for (let p = 0; p < ring.count; p++) {
          const angle = (p / ring.count) * Math.PI * 2 + rIdx * 0.45;
          const pivot = new THREE.Group();
          pivot.rotation.y = angle;
          pivot.position.set(
            Math.cos(angle) * ring.radius,
            ring.yOff,
            Math.sin(angle) * ring.radius,
          );

          const petal = new THREE.Mesh(petalGeo, ring.mat);
          petal.scale.setScalar(ring.scale);
          petal.rotation.z = -ring.tilt;
          petal.castShadow = true;
          petal.userData["roseIndex"] = i;
          pivot.add(petal);
          headGroup.add(pivot);
          hitMeshes.push(petal);
        }
      }

      // Invisible generous raycast target sphere so tapping even fast on mobile hits cleanly
      const tapProxy = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.46, 8, 8)),
        track(
          new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            depthWrite: false,
          }),
        ),
      );
      tapProxy.position.y = 0.12;
      tapProxy.userData["roseIndex"] = i;
      headGroup.add(tapProxy);
      hitMeshes.push(tapProxy);

      // Soft warm glow sprite around blossom when selected or hovered
      const haloSprite = new THREE.Sprite(
        track(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xff9ec0,
            transparent: true,
            opacity: i === 0 ? 0.72 : 0.18,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
      );
      haloSprite.position.set(0, 0.18, 0);
      haloSprite.scale.set(1.35, 1.35, 1);
      headGroup.add(haloSprite);

      scene.add(roseRoot);
      roses.push({
        root: roseRoot,
        headGroup,
        petalMaterials: [innerPetalMat, outerPetalMat],
        haloSprite,
        basePos: new THREE.Vector3(rx, 0.18, rz),
        baseScale: rScale,
        baseRot: rRot,
        phase: i * 0.78,
        hoverLift: 0,
      });
    }

    // Floating Golden Fireflies + Drifting Petals in the 3D Rose Garden
    const sparkCount = isMobile ? 65 : 130;
    const sparkPos = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      sparkPos[i * 3] = (Math.random() - 0.5) * 11;
      sparkPos[i * 3 + 1] = 0.4 + Math.random() * 3.8;
      sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    const sparkGeo = track(new THREE.BufferGeometry());
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = track(
      new THREE.PointsMaterial({
        size: 0.14,
        map: glowTex,
        color: 0xffe2a8,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparkPoints);

    // Floating Rose Petals InstancedMesh
    const floatPetalShape = new THREE.Shape();
    floatPetalShape.moveTo(0, -0.04);
    floatPetalShape.bezierCurveTo(0.05, 0, 0.05, 0.05, 0, 0.06);
    floatPetalShape.bezierCurveTo(-0.05, 0.05, -0.05, 0, 0, -0.04);
    const floatPetalGeo = track(new THREE.ShapeGeometry(floatPetalShape, 6));
    const floatPetalMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffa6be,
        emissive: 0xff5f8a,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      }),
    );
    const fpCount = isMobile ? 28 : 48;
    const fpInst = new THREE.InstancedMesh(floatPetalGeo, floatPetalMat, fpCount);
    const fpSeeds = Array.from({ length: fpCount }, () => ({
      x: (Math.random() - 0.5) * 10,
      y: 0.4 + Math.random() * 4.2,
      z: (Math.random() - 0.5) * 5,
      s: 0.85 + Math.random() * 0.75,
      p: Math.random() * Math.PI * 2,
    }));
    scene.add(fpInst);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Hover + Click Raycasting
    const raycaster = new THREE.Raycaster();
    let hoveredIndex: number | null = null;
    let pointerDownPos: [number, number] | null = null;
    let lastMoveCheck = 0;

    const updateMouse = (cx: number, cy: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((cx - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((cy - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 45) return;
      lastMoveCheck = now;

      updateMouse(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0]!.object.userData["roseIndex"] as number | undefined;
        hoveredIndex = typeof idx === "number" ? idx : null;
        renderer.domElement.style.cursor = "pointer";
      } else {
        hoveredIndex = null;
        renderer.domElement.style.cursor = "grab";
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = [e.clientX, e.clientY];
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos[0], e.clientY - pointerDownPos[1]);
      pointerDownPos = null;
      if (dist > 10) return;

      updateMouse(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0]!.object.userData["roseIndex"] as number | undefined;
        if (typeof idx === "number") {
          selectRose(idx);
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 440;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    // Pause rAF automatically when offscreen so page scroll stays silky-smooth
    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync =
        typeof gl.fenceSync === "function" ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 90);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (isVisible) {
        const activeIdx = selectedIndexRef.current;

        for (let i = 0; i < roses.length; i++) {
          const r = roses[i]!;
          const isSelected = i === activeIdx;
          const isHovered = i === hoveredIndex;

          // Gentle natural garden breeze sway
          r.root.rotation.z = Math.sin(elapsed * 1.45 + r.phase) * 0.048;
          r.root.rotation.x = Math.cos(elapsed * 1.1 + r.phase) * 0.032;

          const targetBoost = isSelected ? 0.22 : isHovered ? 0.14 : 0;
          r.hoverLift = THREE.MathUtils.damp(r.hoverLift, targetBoost, 10, delta);
          r.root.scale.setScalar(r.baseScale * (1 + r.hoverLift));

          const targetHalo = isSelected ? 0.85 : isHovered ? 0.65 : 0.14;
          r.haloSprite.material.opacity = THREE.MathUtils.damp(
            r.haloSprite.material.opacity,
            targetHalo,
            8,
            delta,
          );
          const targetEmissive = isSelected ? 0.34 : isHovered ? 0.24 : 0.1;
          for (const mat of r.petalMaterials) {
            mat.emissiveIntensity = THREE.MathUtils.damp(
              mat.emissiveIntensity,
              targetEmissive,
              8,
              delta,
            );
          }
        }

        // Floating petals & fireflies
        for (let i = 0; i < fpSeeds.length; i++) {
          const p = fpSeeds[i]!;
          const py = ((p.y - elapsed * 0.28 + 4.4) % 4.4) + 0.15;
          const px = p.x + Math.sin(elapsed * 0.9 + p.p) * 0.35;
          _dummy.position.set(px, py, p.z + Math.cos(elapsed * 0.7 + p.p) * 0.2);
          _dummy.rotation.set(elapsed + p.p, elapsed * 1.3, p.p);
          _dummy.scale.setScalar(p.s);
          _dummy.updateMatrix();
          fpInst.setMatrixAt(i, _dummy.matrix);
        }
        fpInst.instanceMatrix.needsUpdate = true;

        sparkPoints.rotation.y = elapsed * 0.03;

        controls.update();
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controls.dispose();
      for (const d of disposables) d.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeCompliment = roseGardenCompliments[selectedIndex] ?? roseGardenCompliments[0]!;

  return (
    <div className="rose-garden-shell">
      <div className="rose-garden-stage">
        {!webglUnavailable ? (
          <div
            ref={mountRef}
            className="rose-garden-canvas"
            aria-label="Interactive 3D Rose Garden — click any rose to reveal a compliment"
          />
        ) : (
          <div className="rose-garden-fallback" role="region" aria-label="3D Rose Garden">
            {roseGardenCompliments.map((rose, i) => (
              <button
                key={rose.id}
                type="button"
                className={`rose-fallback-btn${selectedIndex === i ? " is-active" : ""}`}
                onClick={() => selectRose(i)}
              >
                <Flower2 size={24} />
                <span>{rose.petalTone}</span>
              </button>
            ))}
          </div>
        )}

        {/* Active Rose Compliment Keepsake Card */}
        <div className="rose-compliment-card" aria-live="polite">
          <div className="rose-compliment-card__eyebrow">
            <Sparkles size={13} />
            <span>
              Rose {String(activeCompliment.id).padStart(2, "0")} · {activeCompliment.petalTone}
            </span>
          </div>
          <h3>{activeCompliment.heading}</h3>
          <p>{activeCompliment.message}</p>
          <div className="rose-compliment-card__footer">
            <Heart size={14} fill="currentColor" />
            <span>Click any rose above or pick a bloom below</span>
          </div>
        </div>
      </div>

      {/* Tactile Bloom Selector Pills (below canvas — zero WebGL overlap & 100% accessible) */}
      <div className="rose-picker-row" role="tablist" aria-label="Select a rose bloom">
        {roseGardenCompliments.map((rose, i) => {
          const active = selectedIndex === i;
          const visited = visitedIndices.includes(i);
          return (
            <button
              key={rose.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`rose-picker-pill${active ? " is-active" : ""}${visited ? " is-visited" : ""}`}
              onClick={() => selectRose(i)}
            >
              <Flower2 size={14} />
              <span>Rose {i + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
