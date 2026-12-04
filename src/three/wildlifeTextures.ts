import * as THREE from 'three';

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates a high-detail 512px periodic directional hair/fur bump-to-normal map (NoColorSpace)
 * with overlapping undercoat locks and 9,000+ tapered guard-hair strands.
 */
export function createFurNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const ctx = hCanvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Dense soft undercoat lock clumping wrapped seamlessly vertically & horizontally
    for (let i = 0; i < 720; i++) {
      const x = seeded(i * 13 + 1) * size;
      const y = seeded(i * 19 + 2) * size;
      const w = 7 + seeded(i * 7) * 14;
      const h = 22 + seeded(i * 11) * 34;
      const tone = i % 2 === 0 ? 162 : 96;
      const rot = (seeded(i * 23) - 0.5) * 0.24;
      for (const oy of [0, y + h > size ? -size : y < 0 ? size : 9999]) {
        if (oy === 9999) continue;
        const g = ctx.createLinearGradient(x, y + oy, x, y + oy + h);
        g.addColorStop(0, `rgba(${tone},${tone},${tone},0)`);
        g.addColorStop(0.45, `rgba(${tone},${tone},${tone},0.32)`);
        g.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y + oy + h * 0.5, w * 0.5, h * 0.5, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Fine directional guard hairs with curved taper
    for (let i = 0; i < 9200; i++) {
      const x = seeded(i * 31 + 3) * size;
      const y = seeded(i * 47 + 5) * size;
      const len = 10 + seeded(i * 17) * 22;
      const tilt = (seeded(i * 29) - 0.5) * 3.4;
      const shade = i % 4 === 0 ? 226 : i % 2 === 0 ? 174 : 46;
      ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.48)`;
      ctx.lineWidth = 0.7 + seeded(i * 41) * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + tilt * 0.45, y + len * 0.5, x + tilt, y + len);
      ctx.stroke();
    }
  }

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');
  if (ctx && nCtx) {
    const src = ctx.getImageData(0, 0, size, size).data;
    const out = nCtx.createImageData(size, size);
    const dst = out.data;
    const strength = 3.4;

    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;

        const hL = src[(y * size + xm) * 4] / 255;
        const hR = src[(y * size + xp) * 4] / 255;
        const hU = src[(ym * size + x) * 4] / 255;
        const hD = src[(yp * size + x) * 4] / 255;

        const dx = (hL - hR) * strength;
        const dy = (hU - hD) * strength;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        const idx = (y * size + x) * 4;
        dst[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    nCtx.putImageData(out, 0, 0);
  }

  const tex = new THREE.CanvasTexture(normalCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates fur micro-roughness map (NoColorSpace): glossy guard-hair sheen streaks (~0.56)
 * contrasted against matte deep winter undercoat (~0.93).
 */
export function createFurRoughnessTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#e6e6e6';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 4200; i++) {
      const x = seeded(i * 37 + 1) * size;
      const y = seeded(i * 53 + 7) * size;
      const len = 10 + seeded(i * 19) * 18;
      const val = i % 3 === 0 ? 142 : 234;
      ctx.strokeStyle = `rgba(${val},${val},${val},0.52)`;
      ctx.lineWidth = 1.0 + seeded(i * 29) * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (seeded(i * 13) - 0.5) * 2.5, y + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates 3 progressive volumetric hair-strand shell alpha textures (`inner`, `mid`, `outer`)
 * so concentric fur shell layers taper naturally from dense undercoat to fine guard-hair tips.
 */
export function createFurShellAlphaLayers(maxAnisotropy = 4): [
  THREE.CanvasTexture,
  THREE.CanvasTexture,
  THREE.CanvasTexture,
] {
  const configs: { strands: number; minW: number; maxW: number; minLen: number; maxLen: number; spread: number }[] = [
    { strands: 7600, minW: 1.8, maxW: 3.1, minLen: 14, maxLen: 26, spread: 4.5 }, // Inner dense lock layer
    { strands: 6000, minW: 1.2, maxW: 2.3, minLen: 12, maxLen: 22, spread: 5.0 }, // Mid guard coat
    { strands: 4400, minW: 0.75, maxW: 1.5, minLen: 9, maxLen: 18, spread: 5.5 }, // Outer tapered tips
  ];

  const layers = configs.map((cfg, layerIdx) => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < cfg.strands; i++) {
        // Use shared root coordinates weighted by layer so hairs taper upward coherently across shells!
        const seedBase = i * 41 + 9;
        const x = seeded(seedBase) * size;
        const y = seeded(i * 67 + 3) * size;
        const len = cfg.minLen + seeded(i * 23 + layerIdx * 7) * (cfg.maxLen - cfg.minLen);
        const spread = (seeded(i * 31) - 0.5) * cfg.spread;
        const bright = 185 + Math.floor(seeded(i * 17 + layerIdx) * 70);
        const w = cfg.minW + seeded(i * 11) * (cfg.maxW - cfg.minW);

        ctx.strokeStyle = `rgb(${bright},${bright},${bright})`;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
          x + spread * 0.45,
          y + len * 0.52,
          x + spread,
          y + len
        );
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  });

  return [layers[0], layers[1], layers[2]];
}

/**
 * Tapered high-res fur-tuft alpha card texture (512px SRGB) for cheek ruffs, wolf hackles,
 * goat beard & wool skirts, neck manes, and bushy tails.
 */
export function createFurTuftCardTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const rootX = size * 0.5;
    const rootY = 16;

    // Soft dense core base fading toward individual outer strands
    for (let i = 0; i < 380; i++) {
      const t = i / 380;
      const ang = (t - 0.5) * 1.18 + (seeded(i * 13) - 0.5) * 0.08;
      const maxLen =
        size * (0.56 + (1 - Math.abs(t - 0.5) * 1.65) * 0.36) * (0.8 + seeded(i * 29) * 0.24);
      const ex = rootX + Math.sin(ang) * maxLen * 0.46;
      const ey = rootY + Math.cos(ang * 0.58) * maxLen;
      const rootBright = 148 + Math.floor(seeded(i * 17) * 32);
      const tipBright = 225 + Math.floor(seeded(i * 19) * 30);

      const g = ctx.createLinearGradient(rootX + (t - 0.5) * 86, rootY, ex, ey);
      g.addColorStop(0, `rgba(${rootBright},${rootBright},${rootBright},0.94)`);
      g.addColorStop(0.65, `rgba(${tipBright - 20},${tipBright - 20},${tipBright - 20},0.88)`);
      g.addColorStop(1, `rgba(${tipBright},${tipBright},${tipBright},0.15)`);

      ctx.strokeStyle = g;
      ctx.lineWidth = 2.6 + (1 - Math.abs(t - 0.5)) * 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rootX + (t - 0.5) * 88, rootY);
      ctx.quadraticCurveTo(rootX + (ex - rootX) * 0.48, rootY + (ey - rootY) * 0.5, ex, ey);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-detail procedural radial animal iris, pupil, limbal ring & catchlight texture (256px SRGB)
 * for natural lifelike animal eyes up close.
 */
export function createAnimalEyeTexture(
  irisInnerHex: string,
  irisOuterHex: string,
  pupilShape: 'round' | 'slit' | 'horizontal',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Dark sclera perimeter
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;
    const rOuter = size * 0.46;

    // Iris gradient
    const g = ctx.createRadialGradient(cx, cy, rOuter * 0.18, cx, cy, rOuter);
    g.addColorStop(0, irisInnerHex);
    g.addColorStop(0.7, irisOuterHex);
    g.addColorStop(0.92, '#1d1612');
    g.addColorStop(1, '#120e0c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.fill();

    // Fine radial iris stromal fibers
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2 + (seeded(i * 11) - 0.5) * 0.05;
      const r0 = rOuter * 0.34;
      const r1 = rOuter * (0.84 + seeded(i * 19) * 0.08);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,245,215,0.16)' : 'rgba(18,12,8,0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Species-accurate pupil shape
    ctx.fillStyle = '#050506';
    ctx.beginPath();
    if (pupilShape === 'slit') {
      ctx.ellipse(cx, cy, rOuter * 0.18, rOuter * 0.52, 0, 0, Math.PI * 2);
    } else if (pupilShape === 'horizontal') {
      ctx.ellipse(cx, cy, rOuter * 0.44, rOuter * 0.16, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(cx, cy, rOuter * 0.36, 0, Math.PI * 2);
    }
    ctx.fill();

    // Crisp winter sky specular catchlight glint
    ctx.fillStyle = 'rgba(238, 245, 252, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx - rOuter * 0.22, cy - rOuter * 0.24, rOuter * 0.11, rOuter * 0.08, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Alpine Stag / Roe Deer dense winter pelage (1024px SRGB):
 * dark umber dorsal stripe & withers saddle, grizzled warm taupe-brown flanks,
 * agouti hair banding, soft cream belly & pale winter frost tips.
 */
export function createDeerCoatTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#463528');
    grad.addColorStop(0.26, '#5f4938');
    grad.addColorStop(0.60, '#7c6551');
    grad.addColorStop(0.84, '#a6937e');
    grad.addColorStop(1, '#d8d0c3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 14000; i++) {
      const x = seeded(i * 61 + 3) * size;
      const y = seeded(i * 89 + 7) * size;
      const len = 14 + seeded(i * 17) * 22;
      ctx.strokeStyle =
        i % 6 === 0
          ? 'rgba(226, 218, 206, 0.28)'
          : i % 2 === 0
            ? 'rgba(48, 35, 26, 0.36)'
            : 'rgba(138, 112, 86, 0.28)';
      ctx.lineWidth = 1.4 + seeded(i * 19) * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (seeded(i * 23) - 0.5) * 3.5, y + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Red Fox dense winter fur (1024px SRGB): deep burnt russet dorsal saddle, warm copper-amber flanks,
 * silver frost guard-hair tips, and creamy winter-white underbelly blend.
 */
export function createFoxCoatTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#7d2f12');
    grad.addColorStop(0.32, '#a7461d');
    grad.addColorStop(0.66, '#c4632f');
    grad.addColorStop(0.85, '#d69162');
    grad.addColorStop(1, '#ebe4da');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 15000; i++) {
      const x = seeded(i * 43 + 1) * size;
      const y = seeded(i * 71 + 9) * size;
      const len = 16 + seeded(i * 19) * 26;
      ctx.strokeStyle =
        i % 7 === 0
          ? 'rgba(242, 234, 222, 0.32)'
          : i % 2 === 0
            ? 'rgba(78, 26, 10, 0.36)'
            : 'rgba(202, 95, 44, 0.34)';
      ctx.lineWidth = 1.6 + seeded(i * 13) * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (seeded(i * 29) - 0.5) * 4.2, y + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Alpine Mountain Goat dense shaggy winter fleece (1024px SRGB):
 * warm ivory-white & pale mineral stone wool locks with layered lock shadow grooves.
 */
export function createGoatCoatTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#eae8e1');
    grad.addColorStop(0.65, '#dedbd2');
    grad.addColorStop(1, '#c8c3b9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 12500; i++) {
      const x = seeded(i * 59 + 5) * size;
      const y = seeded(i * 83 + 11) * size;
      const len = 22 + seeded(i * 23) * 34;
      ctx.strokeStyle =
        i % 3 === 0
          ? 'rgba(150, 146, 138, 0.32)'
          : i % 2 === 0
            ? 'rgba(248, 247, 242, 0.48)'
            : 'rgba(196, 191, 182, 0.36)';
      ctx.lineWidth = 2.1 + seeded(i * 17) * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (seeded(i * 13) - 0.5) * 4.0, y + len * 0.5, x + (seeded(i * 17) - 0.5) * 5.2, y + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Timber Wolf agouti winter pelt (1024px SRGB): dark charcoal-slate dorsal saddle,
 * grizzled tawny-ochre & grey flanks, frost-tipped silver guard hairs & pale cream belly.
 */
export function createWolfCoatTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#32353b');
    grad.addColorStop(0.28, '#53575d');
    grad.addColorStop(0.60, '#7c7e80');
    grad.addColorStop(0.84, '#aba8a0');
    grad.addColorStop(1, '#d6d2c8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 16000; i++) {
      const x = seeded(i * 67 + 7) * size;
      const y = seeded(i * 91 + 3) * size;
      const len = 18 + seeded(i * 17) * 28;
      ctx.strokeStyle =
        i % 5 === 0
          ? 'rgba(226, 223, 216, 0.36)'
          : i % 3 === 0
            ? 'rgba(154, 138, 114, 0.28)'
            : i % 2 === 0
              ? 'rgba(28, 31, 35, 0.45)'
              : 'rgba(118, 122, 126, 0.36)';
      ctx.lineWidth = 1.6 + seeded(i * 19) * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (seeded(i * 31) - 0.5) * 4.5, y + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-altitude Snow Leopard dense fur coat (1024px SRGB) with authentic broken charcoal rosettes,
 * smoky slate rosette centers, creamy-white ventral coat, and long overlapping winter fur strands.
 */
export function createLeopardCoatTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#c4c9cf');
    grad.addColorStop(0.55, '#dadde2');
    grad.addColorStop(1, '#eff1f4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Smoky irregular broken rosettes with dark spots between
    for (let i = 0; i < 115; i++) {
      const cx = seeded(i * 59 + 19) * size;
      const cy = seeded(i * 83 + 23) * (size * 0.85);
      const rx = 18 + seeded(i * 11) * 22;
      const ry = 14 + seeded(i * 17) * 18;
      const rot = seeded(i * 29) * Math.PI;

      ctx.fillStyle = 'rgba(132, 136, 143, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.72, ry * 0.72, rot, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(38, 44, 52, 0.76)';
      ctx.lineWidth = 5.4 + seeded(i * 7) * 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rot, 0.35, Math.PI * 1.62);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.92, ry * 0.92, rot, Math.PI * 1.88, Math.PI * 2.22);
      ctx.stroke();
    }

    // Fine directional silver/charcoal winter fur overlay softening rosette edges
    for (let i = 0; i < 11000; i++) {
      const x = seeded(i * 41 + 11) * size;
      const y = seeded(i * 73 + 13) * size;
      const len = 14 + seeded(i * 23) * 18;
      ctx.strokeStyle =
        i % 5 === 0
          ? 'rgba(246, 248, 250, 0.40)'
          : 'rgba(105, 112, 122, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (seeded(i * 19) - 0.5) * 3.4, y + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Detailed RGBA 1024x512 avian wing texture with overlapping coverts, secondary remiges,
 * fine barbule grain, central rachis shafts, and slotted notched primary feathers (`alphaTest`).
 */
export function createWingFeatherTexture(
  species: 'eagle' | 'raven' | 'finch',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, w, h);

    const palette =
      species === 'eagle'
        ? {
            primary: '#241b15',
            primaryEdge: '#4e3b2e',
            secondary: '#382a20',
            covert: '#5c4635',
            covertTip: '#947356',
            rachis: '#cabba7',
          }
        : species === 'raven'
          ? {
              primary: '#10141a',
              primaryEdge: '#26303d',
              secondary: '#161c24',
              covert: '#1e2632',
              covertTip: '#364356',
              rachis: '#080a0d',
            }
          : {
              primary: '#292625',
              primaryEdge: '#e8e4de',
              secondary: '#4a413b',
              covert: '#6e5f53',
              covertTip: '#efebe5',
              rachis: '#9b9188',
            };

    const drawFeather = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      width: number,
      fill: string,
      edgeFill: string,
      rachisCol: string
    ) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(x0, y0);
      ctx.rotate(ang);

      const grad = ctx.createLinearGradient(0, 0, len, 0);
      grad.addColorStop(0, fill);
      grad.addColorStop(0.75, fill);
      grad.addColorStop(1, edgeFill);
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(0, -width * 0.35);
      ctx.quadraticCurveTo(len * 0.52, -width * 0.56, len, 0);
      ctx.quadraticCurveTo(len * 0.52, width * 0.56, 0, width * 0.35);
      ctx.closePath();
      ctx.fill();

      // Fine diagonal feather barbule micro-lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1.0;
      for (let b = 12; b < len * 0.92; b += 11) {
        const bw = Math.sin((b / len) * Math.PI) * width * 0.42;
        ctx.beginPath();
        ctx.moveTo(b, 0);
        ctx.lineTo(b + 8, -bw);
        ctx.moveTo(b, 0);
        ctx.lineTo(b + 8, bw);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(0,0,0,0.24)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Feather central rachis shaft
      ctx.strokeStyle = rachisCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(len * 0.94, 0);
      ctx.stroke();

      ctx.restore();
    };

    // 1. Secondary remiges (inner trailing half: u 0.0 -> 0.56)
    const secCount = 13;
    for (let i = 0; i < secCount; i++) {
      const u = i / (secCount - 1);
      const rootX = 24 + u * 536;
      const rootY = 96;
      const tipX = rootX - 36 + u * 44;
      const tipY = 472 - u * 24;
      drawFeather(rootX, rootY, tipX, tipY, 62, palette.secondary, palette.primaryEdge, palette.rachis);
    }

    // 2. Slotted Primary flight feathers (outer half: u 0.54 -> 0.99)
    const primCount = 8;
    for (let i = 0; i < primCount; i++) {
      const u = i / (primCount - 1);
      const rootX = 556 + u * 220;
      const rootY = 104 + u * 52;
      const splayAng = 0.28 + u * 0.72;
      const fLen = 364 - u * 108;
      const tipX = rootX + Math.sin(splayAng) * fLen;
      const tipY = rootY + Math.cos(splayAng) * fLen * 0.78;
      const fWidth = i >= 4 ? 38 - (i - 4) * 4.4 : 48;
      drawFeather(rootX, rootY, tipX, tipY, fWidth, palette.primary, palette.primaryEdge, palette.rachis);
    }

    // 3. Median & Lesser Covert rows along leading edge
    for (let row = 0; row < 2; row++) {
      const covCount = row === 0 ? 18 : 16;
      const covLen = row === 0 ? 192 : 124;
      const covWidth = row === 0 ? 50 : 44;
      for (let i = 0; i < covCount; i++) {
        const u = i / (covCount - 1);
        const rx = 16 + u * 710;
        const ry = 36 + row * -4 + u * 56;
        const tx = rx + 52 + u * 90;
        const ty = ry + covLen * (1 - u * 0.35);
        drawFeather(
          rx,
          ry,
          tx,
          ty,
          covWidth,
          palette.covert,
          row === 0 && species === 'finch' ? '#f0ece5' : palette.covertTip,
          palette.rachis
        );
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Fanned avian tail rectrices RGBA texture (`alphaTest`, 512px) with barred eagle band / notched tips.
 */
export function createTailFeatherTexture(
  species: 'eagle' | 'raven' | 'finch',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const feathers = 9;
    const baseFill = species === 'eagle' ? '#3a2c22' : species === 'raven' ? '#141920' : '#4a413b';
    const bandFill = species === 'eagle' ? '#dfd6c8' : species === 'raven' ? '#26303d' : '#ebe7e0';

    for (let i = 0; i < feathers; i++) {
      const t = (i / (feathers - 1)) * 2 - 1;
      const ang = t * 0.42;
      const len = size * (species === 'raven' ? 0.88 - Math.abs(t) * 0.16 : 0.86 - Math.abs(t) * 0.08);
      ctx.save();
      ctx.translate(size * 0.5, 20);
      ctx.rotate(ang);

      ctx.fillStyle = species === 'finch' && Math.abs(t) > 0.72 ? bandFill : baseFill;
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.quadraticCurveTo(-34, len * 0.55, 0, len);
      ctx.quadraticCurveTo(34, len * 0.55, 20, 0);
      ctx.closePath();
      ctx.fill();

      if (species === 'eagle') {
        ctx.fillStyle = bandFill;
        ctx.fillRect(-26, len * 0.25, 52, len * 0.24);
      }

      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = species === 'raven' ? '#0a0c10' : '#b8a894';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, len * 0.92);
      ctx.stroke();

      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
