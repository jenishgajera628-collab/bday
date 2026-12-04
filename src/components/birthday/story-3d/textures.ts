import * as THREE from "three";

import type { HeartPhoto } from "@/lib/birthday-content";

export function configureColorTexture(
  texture: THREE.Texture,
  maxAnisotropy: number,
  repeat?: [number, number],
): THREE.Texture {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  texture.needsUpdate = true;
  return texture;
}

export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#3b6e3c");
  grad.addColorStop(0.5, "#4a8244");
  grad.addColorStop(1, "#356137");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit patches and lush grass blades
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 4 + Math.random() * 9;
    ctx.strokeStyle =
      i % 4 === 0
        ? "rgba(155, 198, 92, 0.34)"
        : i % 3 === 0
          ? "rgba(42, 82, 42, 0.38)"
          : "rgba(92, 146, 70, 0.32)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - h);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy, [18, 18]);
  return texture;
}

export function createPathTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "#8f6d58");
  grad.addColorStop(0.18, "#c7a387");
  grad.addColorStop(0.5, "#dfb999");
  grad.addColorStop(0.82, "#c7a387");
  grad.addColorStop(1, "#8f6d58");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm garden pebbles & golden dust
  for (let i = 0; i < 420; i++) {
    const x = 38 + Math.random() * 436;
    const y = Math.random() * 512;
    const rx = 5 + Math.random() * 14;
    const ry = 3 + Math.random() * 9;
    ctx.fillStyle =
      i % 3 === 0
        ? "rgba(248, 224, 200, 0.32)"
        : i % 2 === 0
          ? "rgba(145, 108, 86, 0.25)"
          : "rgba(232, 174, 152, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy, [1, 14]);
  return texture;
}

export function createBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#5c4033";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(42, 26, 18, 0.45)" : "rgba(122, 88, 68, 0.35)";
    ctx.lineWidth = 2 + Math.random() * 4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 8, 85, x - 8, 170, x, 256);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy, [2, 3]);
  return texture;
}

export function createKnitSweaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  // Clean off-white breathable cotton knit from the character reference shirt
  ctx.fillStyle = "#f4f2ef";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(210, 206, 200, 0.36)";
  ctx.lineWidth = 1;
  for (let y = 0; y < 256; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy, [2, 2]);
  return texture;
}

export function createDenimTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  // Light-wash blue jeans matching the character reference photo
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, "#7596ba");
  grad.addColorStop(0.5, "#6789af");
  grad.addColorStop(1, "#7b9cc0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(225, 236, 248, 0.22)";
  ctx.lineWidth = 1;
  for (let i = -256; i < 512; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy, [2, 2]);
  return texture;
}

export function createParticleGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.28, "rgba(255, 214, 230, 0.85)");
  grad.addColorStop(0.6, "rgba(255, 152, 190, 0.28)");
  grad.addColorStop(1, "rgba(255, 152, 190, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(20, 8, 16, 0.56)");
  grad.addColorStop(0.55, "rgba(20, 8, 16, 0.24)");
  grad.addColorStop(1, "rgba(20, 8, 16, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function parseFocalPoint(focalPoint?: string): [number, number] {
  if (!focalPoint) return [0.5, 0.28];
  const parts = focalPoint.trim().split(/\s+/);
  const fx = Number.parseFloat(parts[0] ?? "50") / 100;
  const fy = Number.parseFloat(parts[1] ?? "28") / 100;
  return [
    Number.isFinite(fx) ? THREE.MathUtils.clamp(fx, 0, 1) : 0.5,
    Number.isFinite(fy) ? THREE.MathUtils.clamp(fy, 0, 1) : 0.28,
  ];
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function loadFramedPhotoTexture(
  photo: HeartPhoto,
  maxAnisotropy: number,
  options: { width: number; height: number; isCenter?: boolean },
): Promise<THREE.CanvasTexture> {
  return new Promise((resolve) => {
    const { width, height, isCenter = false } = options;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    const padSide = Math.round(width * (isCenter ? 0.05 : 0.065));
    const padTop = Math.round(width * (isCenter ? 0.05 : 0.065));
    const padBottom = Math.round(width * (isCenter ? 0.075 : 0.145));
    const innerW = width - padSide * 2;
    const innerH = height - padTop - padBottom;

    // Warm cream museum mat / Polaroid paper base
    ctx.fillStyle = isCenter ? "#fffaf3" : "#fcf4ec";
    ctx.fillRect(0, 0, width, height);

    const drawFallbackArt = () => {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, "#702442");
      grad.addColorStop(1, "#2a1020");
      ctx.fillStyle = grad;
      ctx.fillRect(padSide, padTop, innerW, innerH);
    };

    const texture = new THREE.CanvasTexture(canvas);
    configureColorTexture(texture, maxAnisotropy);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    img.onload = () => {
      const natW = img.naturalWidth || innerW;
      const natH = img.naturalHeight || innerH;
      const targetAspect = innerW / innerH;
      const srcAspect = natW / natH;

      const [fx, fy] = parseFocalPoint(photo.focalPoint);

      let cropW = natW;
      let cropH = natH;
      let cropX = 0;
      let cropY = 0;

      // Exact aspect-preserving cover crop centered around photo.focalPoint (prevents face distortion or cropping)
      if (srcAspect > targetAspect) {
        cropW = natH * targetAspect;
        cropX = (natW - cropW) * fx;
      } else {
        cropH = natW / targetAspect;
        cropY = (natH - cropH) * fy;
      }

      cropX = THREE.MathUtils.clamp(cropX, 0, Math.max(0, natW - cropW));
      cropY = THREE.MathUtils.clamp(cropY, 0, Math.max(0, natH - cropH));

      ctx.save();
      drawRoundedRectPath(ctx, padSide, padTop, innerW, innerH, Math.round(width * 0.03));
      ctx.clip();
      ctx.drawImage(img, cropX, cropY, cropW, cropH, padSide, padTop, innerW, innerH);
      ctx.restore();

      // Subtle inner hairline rim for crisp Polaroid paper edge
      ctx.strokeStyle = isCenter ? "rgba(183, 128, 51, 0.35)" : "rgba(120, 62, 82, 0.16)";
      ctx.lineWidth = Math.max(1.5, width * 0.006);
      drawRoundedRectPath(ctx, padSide, padTop, innerW, innerH, Math.round(width * 0.03));
      ctx.stroke();

      if (!isCenter) {
        ctx.fillStyle = "rgba(116, 46, 68, 0.72)";
        ctx.font = `italic ${Math.round(width * 0.072)}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("♡", width / 2, height - padBottom * 0.46);
      }

      texture.needsUpdate = true;
      resolve(texture);
    };

    img.onerror = () => {
      drawFallbackArt();
      texture.needsUpdate = true;
      resolve(texture);
    };

    img.src = photo.src;
  });
}

export function loadStandalonePortraitTexture(
  src: string,
  maxAnisotropy: number,
  options: { width: number; height: number; focalY?: number },
): Promise<THREE.CanvasTexture> {
  return new Promise((resolve) => {
    const { width, height, focalY = 0.34 } = options;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#fff9f2";
    ctx.fillRect(0, 0, width, height);

    const texture = new THREE.CanvasTexture(canvas);
    configureColorTexture(texture, maxAnisotropy);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    img.onload = () => {
      const natW = img.naturalWidth || width;
      const natH = img.naturalHeight || height;
      const targetAspect = width / height;
      const srcAspect = natW / natH;

      let cropW = natW;
      let cropH = natH;
      let cropX = 0;
      let cropY = 0;

      if (srcAspect > targetAspect) {
        cropW = natH * targetAspect;
        cropX = (natW - cropW) * 0.5;
      } else {
        cropH = natW / targetAspect;
        cropY = (natH - cropH) * focalY;
      }

      cropX = THREE.MathUtils.clamp(cropX, 0, Math.max(0, natW - cropW));
      cropY = THREE.MathUtils.clamp(cropY, 0, Math.max(0, natH - cropH));

      ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, width, height);
      texture.needsUpdate = true;
      resolve(texture);
    };

    img.onerror = () => {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, "#702442");
      grad.addColorStop(1, "#2a1020");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      texture.needsUpdate = true;
      resolve(texture);
    };

    img.src = src;
  });
}
