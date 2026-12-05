import * as THREE from 'three';

/**
 * Generates an organic multi-layered glacial ice albedo map with subtle internal cracks,
 * trapped oxygen micro-bubbles, and pale cyan-slate depth veins (SRGBColorSpace).
 */
export function createIceAlbedoTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.scale(0.5, 0.5);
    const L = 512;
    const grad = ctx.createLinearGradient(0, 0, L, L);
    grad.addColorStop(0, '#c8d7df');
    grad.addColorStop(0.45, '#aec4d0');
    grad.addColorStop(1, '#bdd0da');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, L, L);

    // Cloudy internal frozen milk-ice pockets
    for (let i = 0; i < 36; i++) {
      const x = (i * 113) % L;
      const y = (i * 197) % L;
      const r = 24 + ((i * 31) % 64);
      const pocket = ctx.createRadialGradient(x, y, 2, x, y, r);
      pocket.addColorStop(0, 'rgba(240, 250, 255, 0.32)');
      pocket.addColorStop(1, 'rgba(160, 220, 250, 0)');
      ctx.fillStyle = pocket;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine internal hairline tension fractures
    for (let i = 0; i < 52; i++) {
      const x1 = (i * 89) % L;
      const y1 = (i * 61) % L;
      const ang = ((i * 43) % 360) * (Math.PI / 180);
      const len = 32 + ((i * 29) % 110);
      const mx = x1 + Math.cos(ang) * (len * 0.5) + ((i % 9) - 4) * 3;
      const my = y1 + Math.sin(ang) * (len * 0.5) + ((i % 7) - 3) * 3;
      const x2 = x1 + Math.cos(ang) * len;
      const y2 = y1 + Math.sin(ang) * len;

      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.36)' : 'rgba(32, 96, 148, 0.22)';
      ctx.lineWidth = 1.0 + (i % 3) * 0.55;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(mx, my);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a glacial fracture & crystalline surface tangent-space normal map (NoColorSpace).
 */
export function createIceNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d');

  if (hCtx) {
    hCtx.scale(0.5, 0.5);
    const L = 512;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, L, L);

    for (let i = 0; i < 76; i++) {
      const x1 = (i * 131) % L;
      const y1 = (i * 79) % L;
      const angle = ((i * 37) % 360) * (Math.PI / 180);
      const len = 36 + ((i * 23) % 130);
      const x2 = x1 + Math.cos(angle) * len;
      const y2 = y1 + Math.sin(angle) * len;

      hCtx.strokeStyle = i % 2 === 0 ? 'rgba(240,240,240,0.28)' : 'rgba(38,38,38,0.25)';
      hCtx.lineWidth = 1.1 + (i % 3) * 0.7;
      hCtx.beginPath();
      hCtx.moveTo(x1, y1);
      hCtx.lineTo((x1 + x2) * 0.5 + ((i % 7) - 3) * 4, (y1 + y2) * 0.5 + ((i % 5) - 2) * 4);
      hCtx.lineTo(x2, y2);
      hCtx.stroke();
    }

    for (let i = 0; i < 650; i++) {
      const px = (i * 173) % L;
      const py = (i * 97) % L;
      const shade = 102 + ((i * 41) % 58);
      hCtx.fillStyle = `rgba(${shade},${shade},${shade},0.28)`;
      hCtx.fillRect(px, py, 3, 3);
    }
  }

  return heightCanvasToNormalTexture(heightCanvas, 2.5, [3, 10], maxAnisotropy);
}

/**
 * Generates an ice roughness variation map (NoColorSpace): mirror-smooth patches + frosted fracture veins.
 */
export function createIceRoughnessTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.scale(0.5, 0.5);
    const L = 512;
    ctx.fillStyle = '#1d1d1d';
    ctx.fillRect(0, 0, L, L);

    for (let i = 0; i < 36; i++) {
      const x = (i * 107) % L;
      const y = (i * 163) % L;
      const r = 24 + ((i * 19) % 54);
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, 'rgba(145,145,145,0.34)');
      grad.addColorStop(1, 'rgba(28,28,28,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 56; i++) {
      const x1 = (i * 71) % L;
      const y1 = (i * 119) % L;
      const ang = ((i * 47) % 360) * (Math.PI / 180);
      const len = 34 + ((i * 29) % 92);
      ctx.strokeStyle = 'rgba(198,198,198,0.44)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates wind-swept sastrugi snow ripples & granular crystal crust normal map (NoColorSpace).
 */
export function createSnowNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d');

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const invSize = (Math.PI * 2) / size;

    // Seamless periodic wind-sculpted sastrugi & wind-crust dunes
    for (let y = 0; y < size; y++) {
      const v = y * invSize;
      const vSin2 = Math.cos(v * 2.0);
      const v5 = v * 5.0;
      const v3 = v * 3.0;
      const v8 = v * 8.0;
      for (let x = 0; x < size; x++) {
        const u = x * invSize;
        const warp = Math.sin(u * 2.0 + vSin2) * 0.65 + Math.cos(v3 - u) * 0.35;
        const sastrugiA = Math.sin(v5 + warp * 2.1) * 28;
        const sastrugiB = Math.cos(u * 4.0 - v3 + warp) * 16;
        // Crisp windward lip vs soft leeward snow tail
        const crustWave = Math.sin(v8 + Math.sin(u * 3.0) * 1.4);
        const crustEdge = (crustWave > 0 ? Math.sqrt(crustWave) : -(-crustWave) * Math.sqrt(-crustWave)) * 18;
        // Fine crystal grain
        const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const grain = ((hash - Math.floor(hash)) - 0.5) * 16;

        let val = (128 + sastrugiA + sastrugiB + crustEdge + grain) | 0;
        if (val < 0) val = 0;
        else if (val > 255) val = 255;

        const idx = (y * size + x) << 2;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  return heightCanvasToNormalTexture(heightCanvas, 2.85, [12, 20], maxAnisotropy);
}

/**
 * Generates granular snow micro-bump & subtle shadow-pit AO map (NoColorSpace).
 */
export function createSnowBumpTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const invSize = (Math.PI * 2) / size;
    for (let y = 0; y < size; y++) {
      const v = y * invSize;
      const v6 = v * 6.0;
      const v4 = v * 4.0;
      for (let x = 0; x < size; x++) {
        const u = x * invSize;
        const drift = Math.sin(v6 + Math.cos(u * 3.0) * 1.3) * 18;
        const ripple = Math.cos(u * 10.0 + v4) * 10;
        const h = Math.sin(x * 19.31 + y * 47.17) * 29431.7;
        const pit = ((h - Math.floor(h)) - 0.5) * 32;
        let val = (132 + drift + ripple + pit) | 0;
        if (val < 0) val = 0;
        else if (val > 255) val = 255;
        const idx = (y * size + x) << 2;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 26);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates 512px cold alpine granite & gneiss strata albedo texture with frost veining (SRGBColorSpace).
 */
export function createRockAlbedoTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.scale(0.5, 0.5);
    const L = 512;
    const baseGrad = ctx.createLinearGradient(0, 0, L, L);
    baseGrad.addColorStop(0, '#444a51');
    baseGrad.addColorStop(0.5, '#545b63');
    baseGrad.addColorStop(1, '#3e434a');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, L, L);

    // Layered tectonic granite/gneiss strata bands & mineral mottling
    for (let i = 0; i < 210; i++) {
      const x = (i * 113) % L;
      const y = (i * 79) % L;
      const w = 22 + ((i * 37) % 86);
      const h = 3 + ((i * 13) % 14);
      ctx.fillStyle =
        i % 9 === 0
          ? 'rgba(202, 211, 220, 0.24)'
          : i % 4 === 0
            ? 'rgba(26, 29, 34, 0.56)'
            : i % 2 === 0
              ? 'rgba(98, 104, 110, 0.36)'
              : 'rgba(66, 63, 58, 0.34)';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((((i * 19) % 44) - 22) * (Math.PI / 180));
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      ctx.restore();
    }

    // Angular quartz & dark biotite fracture seams
    for (let i = 0; i < 64; i++) {
      const x1 = (i * 89) % L;
      const y1 = (i * 61) % L;
      const ang = (((i * 31) % 70) - 35) * (Math.PI / 180);
      const len = 26 + ((i * 23) % 88);
      const mx = x1 + Math.cos(ang) * (len * 0.5) + ((i % 7) - 3) * 4;
      const my = y1 + Math.sin(ang) * (len * 0.5) + ((i % 5) - 2) * 4;
      ctx.strokeStyle = i % 5 === 0 ? 'rgba(186, 196, 206, 0.25)' : 'rgba(18, 20, 24, 0.52)';
      ctx.lineWidth = 1.2 + (i % 3) * 0.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(mx, my);
      ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
      ctx.stroke();
    }

    // Fine crystalline mineral speckle & subtle lichen flecks
    for (let i = 0; i < 820; i++) {
      const px = (i * 197) % L;
      const py = (i * 131) % L;
      ctx.fillStyle =
        i % 14 === 0
          ? 'rgba(122, 132, 112, 0.22)'
          : i % 5 === 0
            ? 'rgba(192, 198, 206, 0.24)'
            : 'rgba(20, 22, 26, 0.36)';
      ctx.fillRect(px, py, 3, 2.2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates fractured alpine granite strata tangent-space normal map (NoColorSpace).
 */
export function createRockNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d');

  if (ctx) {
    ctx.scale(0.5, 0.5);
    const L = 512;
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, L, L);

    for (let i = 0; i < 180; i++) {
      const x = (i * 97) % L;
      const y = (i * 67) % L;
      const w = 22 + ((i * 37) % 82);
      const h = 6 + ((i * 17) % 24);
      const val = i % 2 === 0 ? 192 + (i % 48) : 38 + (i % 44);
      ctx.fillStyle = `rgba(${val},${val},${val},0.46)`;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((((i * 23) % 52) - 26) * (Math.PI / 180));
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      ctx.restore();
    }

    // Sharp vertical & diagonal geological cleavage cracks
    for (let i = 0; i < 72; i++) {
      const x1 = (i * 83) % L;
      const y1 = (i * 53) % L;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 20, 20, 0.6)' : 'rgba(226, 226, 226, 0.38)';
      ctx.lineWidth = 1.6 + (i % 2) * 0.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + ((i % 7) - 3) * 7, y1 + 16 + (i % 26));
      ctx.lineTo(x1 + ((i % 5) - 2) * 11, y1 + 38 + (i % 34));
      ctx.stroke();
    }

    for (let i = 0; i < 720; i++) {
      const px = (i * 167) % L;
      const py = (i * 109) % L;
      const shade = i % 2 === 0 ? 168 : 88;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.32)`;
      ctx.fillRect(px, py, 3, 3);
    }
  }

  return heightCanvasToNormalTexture(heightCanvas, 4.4, [4, 4], maxAnisotropy);
}

function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeat: [number, number],
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = heightCanvas.width;
  const hCtx = heightCanvas.getContext('2d');
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');

  if (hCtx && nCtx) {
    const src = hCtx.getImageData(0, 0, size, size).data;
    const out = nCtx.createImageData(size, size);
    const dst = out.data;
    const strengthNorm = strength / 255;
    const isPow2 = (size & (size - 1)) === 0;
    const mask = size - 1;

    for (let y = 0; y < size; y++) {
      const ym = isPow2 ? (y - 1) & mask : y === 0 ? mask : y - 1;
      const yp = isPow2 ? (y + 1) & mask : y + 1 === size ? 0 : y + 1;
      const rowOffset = y * size;
      const rowUp = ym * size;
      const rowDown = yp * size;

      for (let x = 0; x < size; x++) {
        const xm = isPow2 ? (x - 1) & mask : x === 0 ? mask : x - 1;
        const xp = isPow2 ? (x + 1) & mask : x + 1 === size ? 0 : x + 1;

        const hL = src[(rowOffset + xm) << 2];
        const hR = src[(rowOffset + xp) << 2];
        const hU = src[(rowUp + x) << 2];
        const hD = src[(rowDown + x) << 2];

        const dx = (hL - hR) * strengthNorm;
        const dy = (hU - hD) * strengthNorm;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1.0);

        const idx = (rowOffset + x) << 2;
        dst[idx] = ((dx * invLen + 1.0) * 127.5) | 0;
        dst[idx + 1] = ((dy * invLen + 1.0) * 127.5) | 0;
        dst[idx + 2] = ((invLen + 1.0) * 127.5) | 0;
        dst[idx + 3] = 255;
      }
    }
    nCtx.putImageData(out, 0, 0);
  }

  const tex = new THREE.CanvasTexture(normalCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Etched translucent ice-glass exhibit plate texture (SRGBColorSpace albedo).
 */
export function createExhibitPlateTexture(
  indexLabel: string,
  title: string,
  subtitle: string,
  accentCss = '#9AB8CC',
  maxAnisotropy = 4,
  ctaLabel = 'CLICK TO INSPECT'
): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#111821');
    bgGrad.addColorStop(0.5, '#19222D');
    bgGrad.addColorStop(1, '#0D131B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(184, 202, 216, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.24);
    ctx.lineTo(w * 0.68, 0);
    ctx.moveTo(w * 0.32, h);
    ctx.lineTo(w, h * 0.42);
    ctx.stroke();

    ctx.strokeStyle = accentCss;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2.0;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.globalAlpha = 1;

    ctx.fillStyle = accentCss;
    ctx.font = '600 22px monospace';
    ctx.fillText(indexLabel, 44, 68);

    ctx.fillStyle = 'rgba(200, 214, 224, 0.3)';
    ctx.fillRect(44, 90, w - 88, 2);

    ctx.fillStyle = '#EEF3F7';
    ctx.font = '700 36px sans-serif';
    ctx.fillText(title, 44, 170, w - 88);

    ctx.fillStyle = 'rgba(210, 220, 230, 0.88)';
    ctx.font = '500 21px sans-serif';
    ctx.fillText(subtitle, 44, 218, w - 88);

    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(w - 84, h - 76, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w - 90, h - 76);
    ctx.lineTo(w - 78, h - 76);
    ctx.moveTo(w - 84, h - 82);
    ctx.lineTo(w - 78, h - 76);
    ctx.lineTo(w - 84, h - 70);
    ctx.stroke();

    ctx.fillStyle = accentCss;
    ctx.font = '600 18px monospace';
    ctx.fillText(ctaLabel, 44, h - 50);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads a real portfolio image asset asynchronously onto a tracked SRGB Texture
 * without blocking initial 3D canvas startup.
 */
export function loadPortfolioTexture(
  loader: THREE.TextureLoader,
  url: string,
  maxAnisotropy: number,
  onReady: (tex: THREE.Texture) => void
): void {
  loader.load(
    url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      onReady(tex);
    },
    undefined,
    () => {
      // Fail quietly; frame keeps its clean tinted arctic backing
    }
  );
}

/**
 * Seamless 1024px furrowed alpine conifer bark albedo texture (Norway spruce / Silver fir dark ridged
 * bark, or flaky Scots pine reddish-amber upper plates) with cracks, resin flecks & alpine lichen (SRGBColorSpace).
 */
export function createBarkAlbedoTexture(
  maxAnisotropy = 4,
  barkType: 'conifer' | 'scotsPine' = 'conifer'
): THREE.CanvasTexture {
  const size = 512;
  const L = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const rand = (s: number) => {
    const v = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

  if (ctx) {
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = barkType === 'scotsPine' ? '#4a3123' : '#2d211b';
    ctx.fillRect(0, 0, L, L);

    // 1. Continuous seamless vertical bark ridges & deep shadow furrows
    for (let i = 0; i < 620; i++) {
      const rx = rand(i * 17 + 1) * L;
      const ry = rand(i * 23 + 3) * L;
      const rw = 5 + rand(i * 31) * 16;
      const rh = 38 + rand(i * 41) * 140;
      const tilt = (rand(i * 19) - 0.5) * 0.08;
      const isDeepFurrow = i % 3 === 0;
      const isHighlightPlate = i % 4 === 1;

      if (barkType === 'scotsPine') {
        ctx.fillStyle = isDeepFurrow
          ? 'rgba(26, 16, 12, 0.72)'
          : isHighlightPlate
            ? 'rgba(136, 78, 50, 0.46)'
            : 'rgba(84, 52, 36, 0.55)';
      } else {
        ctx.fillStyle = isDeepFurrow
          ? 'rgba(16, 11, 9, 0.76)'
          : isHighlightPlate
            ? 'rgba(78, 60, 48, 0.48)'
            : 'rgba(54, 41, 33, 0.56)';
      }

      // Draw wrapped across seam vertically and horizontally for seamless tiling
      for (const ox of [-L, 0, L]) {
        for (const oy of [-L, 0, L]) {
          const px = rx + ox;
          const py = ry + oy;
          if (px < -40 || px > L + 40 || py < -160 || py > L + 160) continue;
          ctx.beginPath();
          ctx.ellipse(px, py, rw * 0.62, rh * 0.52, tilt, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 2. Crisp scaly bark plates & irregular flaking ridges
    for (let i = 0; i < 420; i++) {
      const x = rand(i * 47 + 11) * L;
      const y = rand(i * 53 + 7) * L;
      const w = 7 + rand(i * 29) * 20;
      const h = 15 + rand(i * 37) * 46;
      const shade = rand(i * 61);
      ctx.fillStyle =
        barkType === 'scotsPine'
          ? shade > 0.65
            ? 'rgba(166, 98, 62, 0.34)'
            : 'rgba(40, 24, 17, 0.48)'
          : shade > 0.72
            ? 'rgba(98, 78, 64, 0.32)'
            : 'rgba(20, 14, 11, 0.52)';
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = 'rgba(12, 8, 6, 0.62)';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(x, y, w, h);
    }

    // 3. Irregular horizontal fissures, micro-cracks & alpine pale lichen/frost traces
    for (let i = 0; i < 340; i++) {
      const x = rand(i * 71 + 5) * L;
      const y = rand(i * 79 + 9) * L;
      const len = 8 + rand(i * 83) * 24;
      ctx.strokeStyle =
        i % 13 === 0
          ? 'rgba(162, 174, 166, 0.24)'
          : i % 19 === 0
            ? 'rgba(198, 208, 218, 0.20)'
            : 'rgba(14, 10, 8, 0.66)';
      ctx.lineWidth = i % 13 === 0 ? 2.6 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rand(i * 97) - 0.5) * 6);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

let cachedBarkHeightCanvas: HTMLCanvasElement | null = null;

/**
 * Shared 512px bark height canvas generator so normal & roughness maps align seamlessly
 * without synthesizing the bark height field twice.
 */
function buildBarkHeightCanvas(size = 512): HTMLCanvasElement {
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d');
  const L = 1024;
  const scaleFactor = size / L;

  const rand = (s: number) => {
    const v = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

  if (ctx) {
    ctx.scale(scaleFactor, scaleFactor);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, L, L);

    for (let i = 0; i < 620; i++) {
      const rx = rand(i * 17 + 1) * L;
      const ry = rand(i * 23 + 3) * L;
      const rw = 5 + rand(i * 31) * 16;
      const rh = 38 + rand(i * 41) * 140;
      const tilt = (rand(i * 19) - 0.5) * 0.08;
      const val = i % 3 === 0 ? 32 : i % 4 === 1 ? 212 : 148;
      ctx.fillStyle = `rgba(${val},${val},${val},0.56)`;

      for (const ox of [-L, 0, L]) {
        for (const oy of [-L, 0, L]) {
          const px = rx + ox;
          const py = ry + oy;
          if (px < -40 || px > L + 40 || py < -160 || py > L + 160) continue;
          ctx.beginPath();
          ctx.ellipse(px, py, rw * 0.62, rh * 0.52, tilt, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    for (let i = 0; i < 340; i++) {
      const x = rand(i * 71 + 5) * L;
      const y = rand(i * 79 + 9) * L;
      const len = 8 + rand(i * 83) * 24;
      ctx.strokeStyle = 'rgba(20,20,20,0.68)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rand(i * 97) - 0.5) * 6);
      ctx.stroke();
    }
  }

  return heightCanvas;
}

/**
 * Furrowed 512px vertical bark tangent-space normal map (NoColorSpace).
 */
export function createBarkNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const heightCanvas = cachedBarkHeightCanvas ?? buildBarkHeightCanvas(512);
  cachedBarkHeightCanvas = heightCanvas;
  queueMicrotask(() => {
    cachedBarkHeightCanvas = null;
  });
  return heightCanvasToNormalTexture(heightCanvas, 4.2, [2, 4], maxAnisotropy);
}

/**
 * Furrowed 512px bark roughness map (NoColorSpace): deep cracks stay fully matte (0.98),
 * weathered exposed bark plates show realistic woody grain sheen (0.76).
 */
export function createBarkRoughnessTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const heightCanvas = cachedBarkHeightCanvas ?? buildBarkHeightCanvas(size);
  cachedBarkHeightCanvas = null;
  const ctx = heightCanvas.getContext('2d');
  if (ctx) {
    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const h = data[i];
      const rough = Math.round(248 - (h / 255) * 58);
      data[i] = rough;
      data[i + 1] = rough;
      data[i + 2] = rough;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(heightCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Dense alpine conifer needle texture for shrubs (SRGBColorSpace).
 */
export function createFoliageTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#212f23';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 820; i++) {
      const x = (i * 89) % size;
      const y = (i * 53) % size;
      const ang = ((i * 29) % 180) * (Math.PI / 180);
      const len = 7 + (i % 12);
      ctx.strokeStyle =
        i % 10 === 0
          ? 'rgba(216, 224, 230, 0.28)'
          : i % 2 === 0
            ? 'rgba(20, 31, 22, 0.72)'
            : 'rgba(48, 66, 46, 0.56)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export type ConiferSpraySpecies = 'pine' | 'fir' | 'spruce' | 'blueSpruce';

/**
 * Generates botanical 1024px RGBA alpha-tested conifer needle-spray bough sprite + matched
 * normal map (`v = 0` woody twig attachment base -> `v = 1` feathered needle outer tip)
 * for Scots pine, Silver fir, Norway spruce, and Blue spruce.
 */
export function createConiferNeedleSpraySet(
  species: ConiferSpraySpecies,
  maxAnisotropy = 4
): { albedo: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const size = 512;
  const L = 1024;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d');

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d');

  const rand = (s: number) => {
    const v = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

  if (aCtx && hCtx) {
    aCtx.scale(0.5, 0.5);
    hCtx.scale(0.5, 0.5);
    aCtx.clearRect(0, 0, L, L);
    hCtx.fillStyle = '#404040';
    hCtx.fillRect(0, 0, L, L);

    const pal =
      species === 'pine'
        ? {
            dark: '#192719',
            mid: '#293e24',
            bright: '#3c5431',
            tip: '#4b643b',
            frost: '#d1dae0',
            len: 76,
            twig: '#5a3a28',
          }
        : species === 'fir'
          ? {
              dark: '#18281d',
              mid: '#283f2d',
              bright: '#3a553d',
              tip: '#4a664b',
              frost: '#d6dfe5',
              len: 52,
              twig: '#423127',
            }
          : species === 'blueSpruce'
            ? {
                dark: '#1e3032',
                mid: '#314b4d',
                bright: '#456668',
                tip: '#597b7c',
                frost: '#d8e2e8',
                len: 46,
                twig: '#47362a',
              }
            : {
                dark: '#15241b',
                mid: '#22382b',
                bright: '#324d3b',
                tip: '#405d47',
                frost: '#d2dce2',
                len: 44,
                twig: '#3d2c21',
              };

    const drawNeedle = (
      nx: number,
      ny: number,
      ang: number,
      len: number,
      width: number,
      shadeIdx: number,
      frostChance: number
    ) => {
      const ex = nx + Math.cos(ang) * len;
      const ey = ny + Math.sin(ang) * len;

      const rCol = rand(shadeIdx * 3.17);
      const isFrost = rCol < frostChance;
      aCtx.strokeStyle = isFrost
        ? pal.frost
        : rCol < 0.34
          ? pal.dark
          : rCol < 0.72
            ? pal.mid
            : rCol < 0.9
              ? pal.bright
              : pal.tip;
      aCtx.lineWidth = width;
      aCtx.lineCap = 'round';
      aCtx.beginPath();
      aCtx.moveTo(nx, ny);
      aCtx.lineTo(ex, ey);
      aCtx.stroke();

      const hVal = isFrost ? 236 : rCol < 0.5 ? 148 : 196;
      hCtx.strokeStyle = `rgb(${hVal},${hVal},${hVal})`;
      hCtx.lineWidth = width + 0.7;
      hCtx.lineCap = 'round';
      hCtx.beginPath();
      hCtx.moveTo(nx, ny);
      hCtx.lineTo(ex, ey);
      hCtx.stroke();
    };

    const drawTwigWithNeedles = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      thickness: number,
      density: number,
      seedBase: number,
      frostBias: number
    ) => {
      const twigAng = Math.atan2(y1 - y0, x1 - x0);
      const twigLen = Math.hypot(x1 - x0, y1 - y0);

      // Dense needles radiating realistically along shoot (paired fascicles for pine, bottlebrush for spruce, comb ranks for fir)
      for (let i = 0; i < density; i++) {
        const u = i / density;
        const px = x0 + (x1 - x0) * u;
        const py = y0 + (y1 - y0) * u;
        const side = i % 2 === 0 ? -1 : 1;
        const taper = 0.55 + Math.sin(u * Math.PI * 0.9) * 0.54;
        const spread =
          species === 'pine'
            ? 0.34 + rand(seedBase + i * 7) * 0.42
            : species === 'fir'
              ? 0.68 + rand(seedBase + i * 7) * 0.34
              : 0.44 + rand(seedBase + i * 7) * 0.50;
        const nAng = twigAng + side * spread + (rand(seedBase + i * 13) - 0.5) * 0.14;
        const nLen = pal.len * taper * (0.76 + rand(seedBase + i * 19) * 0.44);
        const w = species === 'pine' ? 3.2 : 4.1;
        drawNeedle(px, py, nAng, nLen, w, i + seedBase, frostBias * (0.35 + u * 0.65));

        if (species === 'pine') {
          // Scots pine paired fascicle companion needle
          drawNeedle(px, py, nAng + side * 0.12, nLen * 0.94, w * 0.92, i + seedBase + 17, frostBias * u);
        }

        // Dense dorsal / inner whorl needles for authentic 3D fullness
        if (i % 2 === 0) {
          const cAng = twigAng + (rand(seedBase + i * 29) - 0.5) * 0.65;
          drawNeedle(px, py, cAng, nLen * 0.82, w * 0.95, i + seedBase + 1, frostBias * 0.55);
        }
      }

      // Woody bark shoot center (drawn beneath outer upper needles)
      aCtx.strokeStyle = pal.twig;
      aCtx.lineWidth = thickness;
      aCtx.lineCap = 'round';
      aCtx.beginPath();
      aCtx.moveTo(x0, y0);
      aCtx.lineTo(x1, y1);
      aCtx.stroke();

      hCtx.strokeStyle = '#cfcfcf';
      hCtx.lineWidth = thickness;
      hCtx.beginPath();
      hCtx.moveTo(x0, y0);
      hCtx.lineTo(x1, y1);
      hCtx.stroke();

      // Upper needle layer overlapping bark twig
      for (let i = 0; i < Math.floor(density * 0.45); i++) {
        const u = i / Math.max(1, Math.floor(density * 0.45));
        const px = x0 + (x1 - x0) * u;
        const py = y0 + (y1 - y0) * u;
        const nLen = pal.len * (0.48 + u * 0.32);
        const cAng = twigAng + (rand(seedBase + i * 43 + 9) - 0.5) * 0.72;
        drawNeedle(px, py, cAng, nLen, species === 'pine' ? 3.0 : 3.8, i + seedBase + 31, frostBias * 0.65);
      }

      // Terminal needle bud tuft at shoot tip
      if (twigLen > 50) {
        for (let k = -4; k <= 4; k++) {
          drawNeedle(x1, y1, twigAng + k * 0.19, pal.len * 0.74, 3.6, k + seedBase + 131, frostBias);
        }
      }
    };

    const rootX = L * 0.5;
    const rootY = L - 24;
    const tipX = L * 0.5;
    const tipY = 78;

    // Multi-tiered lateral branchlets + secondary forked twigs
    const lateralSpecs = [
      { u: 0.15, len: 280, ang: -2.28 },
      { u: 0.18, len: 288, ang: -0.86 },
      { u: 0.34, len: 316, ang: -2.22 },
      { u: 0.38, len: 308, ang: -0.92 },
      { u: 0.54, len: 266, ang: -2.15 },
      { u: 0.58, len: 258, ang: -0.99 },
      { u: 0.74, len: 186, ang: -2.06 },
      { u: 0.77, len: 182, ang: -1.08 },
    ];
    lateralSpecs.forEach((ls, idx) => {
      const bx = rootX + (tipX - rootX) * ls.u;
      const by = rootY + (tipY - rootY) * ls.u;
      const ex = bx + Math.cos(ls.ang) * ls.len;
      const ey = by + Math.sin(ls.ang) * ls.len;
      drawTwigWithNeedles(bx, by, ex, ey, 8.2, species === 'pine' ? 56 : 76, idx * 103, 0.13);

      // Sub-forked twiglet splitting off mid-lateral shoot for natural botanical irregularity
      if (idx < 6) {
        const fx = bx + (ex - bx) * 0.48;
        const fy = by + (ey - by) * 0.48;
        const sideSign = ls.ang < -1.57 ? 1 : -1;
        const subAng = ls.ang + sideSign * 0.46;
        const subLen = ls.len * 0.48;
        drawTwigWithNeedles(
          fx,
          fy,
          fx + Math.cos(subAng) * subLen,
          fy + Math.sin(subAng) * subLen,
          5.2,
          species === 'pine' ? 32 : 42,
          idx * 211 + 49,
          0.16
        );
      }
    });

    // Main central leader stem + dense needle plumes
    drawTwigWithNeedles(rootX, rootY, tipX, tipY, 11.8, species === 'pine' ? 106 : 138, 777, 0.15);
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAnisotropy;
  albedo.needsUpdate = true;

  const normal = heightCanvasToNormalTexture(hCanvas, 2.8, [1, 1], maxAnisotropy);
  normal.wrapS = THREE.ClampToEdgeWrapping;
  normal.wrapT = THREE.ClampToEdgeWrapping;

  return { albedo, normal };
}

/**
 * Flowing mountain river & alpine tarn ripple tangent-space normal map (NoColorSpace).
 */
export function createWaterNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d');

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const invSize = (Math.PI * 2) / size;

    for (let y = 0; y < size; y++) {
      const v = y * invSize;
      const sv2 = Math.sin(v * 2.0) * 1.8;
      const v6 = v * 6.0;
      for (let x = 0; x < size; x++) {
        const u = x * invSize;
        const w =
          Math.sin(u * 4.0 + sv2) * 24 +
          Math.cos(v6 - u * 3.0) * 18 +
          Math.sin((u - v) * 9.0 + Math.cos(u * 5.0)) * 11 +
          Math.cos((u * 2.0 + v) * 13.0) * 5;
        let val = (128 + w) | 0;
        if (val < 0) val = 0;
        else if (val > 255) val = 255;

        const idx = (y * size + x) << 2;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  return heightCanvasToNormalTexture(heightCanvas, 2.6, [4, 14], maxAnisotropy);
}

/**
 * Multi-lobed soft mountain cumulus/stratus cloud puff texture (SRGBColorSpace).
 */
export function createCloudPuffTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.scale(0.5, 0.5);
    ctx.clearRect(0, 0, 512, 512);
    const lobes = [
      { x: 256, y: 264, r: 192, a: 0.38 },
      { x: 184, y: 278, r: 136, a: 0.3 },
      { x: 332, y: 274, r: 134, a: 0.3 },
      { x: 252, y: 196, r: 128, a: 0.32 },
      { x: 140, y: 304, r: 96, a: 0.2 },
      { x: 374, y: 302, r: 94, a: 0.2 },
      { x: 262, y: 318, r: 148, a: 0.18 },
    ];
    for (const l of lobes) {
      const grad = ctx.createRadialGradient(l.x, l.y, l.r * 0.06, l.x, l.y, l.r);
      grad.addColorStop(0, `rgba(244, 248, 252, ${l.a})`);
      grad.addColorStop(0.5, `rgba(216, 226, 238, ${l.a * 0.52})`);
      grad.addColorStop(1, 'rgba(182, 198, 214, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Weathered alpine cedar timber plank albedo texture with subtle frost-silvered edges (SRGBColorSpace).
 */
export function createWoodAlbedoTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#5c412d';
    ctx.fillRect(0, 0, size, size);

    const plankCount = 4;
    const plankW = size / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const px = p * plankW;
      const baseTone = p % 2 === 0 ? 'rgba(104, 74, 50, 0.35)' : 'rgba(72, 50, 34, 0.35)';
      ctx.fillStyle = baseTone;
      ctx.fillRect(px, 0, plankW, size);

      // Longitudinal timber grain fibers
      for (let g = 0; g < 26; g++) {
        const gx = px + ((g * 11 + p * 7) % (plankW - 4)) + 2;
        ctx.strokeStyle =
          g % 5 === 0
            ? 'rgba(195, 212, 224, 0.14)'
            : g % 2 === 0
              ? 'rgba(42, 27, 17, 0.42)'
              : 'rgba(128, 92, 63, 0.28)';
        ctx.lineWidth = 1 + (g % 2) * 0.6;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(
          gx + Math.sin(g) * 3,
          size * 0.33,
          gx - Math.cos(g) * 3,
          size * 0.66,
          gx,
          size
        );
        ctx.stroke();
      }

      // Plank seam shadow + slight frost dusting along seam
      ctx.fillStyle = 'rgba(20, 14, 10, 0.78)';
      ctx.fillRect(px, 0, 2, size);
      ctx.fillStyle = 'rgba(206, 228, 244, 0.2)';
      ctx.fillRect(px + 2, 0, 1.5, size);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Weathered cedar timber plank seams & grain tangent-space normal map (NoColorSpace).
 */
export function createWoodNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#848484';
    ctx.fillRect(0, 0, size, size);

    const plankCount = 4;
    const plankW = size / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const px = p * plankW;
      for (let g = 0; g < 28; g++) {
        const gx = px + ((g * 9 + p * 5) % (plankW - 4)) + 2;
        const val = g % 2 === 0 ? 156 : 96;
        ctx.fillStyle = `rgba(${val},${val},${val},0.42)`;
        ctx.fillRect(gx, 0, 1.5, size);
      }
      ctx.fillStyle = '#222222';
      ctx.fillRect(px, 0, 2.5, size);
    }
  }

  return heightCanvasToNormalTexture(heightCanvas, 2.4, [2, 2], maxAnisotropy);
}

/**
 * High-altitude Snow Leopard silvery-cream coat texture with smoky charcoal rosettes (SRGBColorSpace).
 */
export function createSnowLeopardCoatTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, size);
    base.addColorStop(0, '#cfd4da');
    base.addColorStop(0.55, '#dfe3e8');
    base.addColorStop(1, '#eef1f4');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Smoky grey-charcoal rosette rings
    for (let i = 0; i < 42; i++) {
      const cx = (i * 59 + 19) % size;
      const cy = (i * 83 + 23) % size;
      const rx = 7 + (i % 6);
      const ry = 6 + ((i * 3) % 5);
      ctx.strokeStyle = 'rgba(46, 54, 66, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (i * 0.7) % Math.PI, 0.25, Math.PI * 1.85);
      ctx.stroke();

      ctx.fillStyle = 'rgba(130, 138, 148, 0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy, rx * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine charcoal flecks
    for (let i = 0; i < 64; i++) {
      const sx = (i * 41 + 11) % size;
      const sy = (i * 71 + 13) % size;
      ctx.fillStyle = 'rgba(38, 44, 54, 0.66)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

