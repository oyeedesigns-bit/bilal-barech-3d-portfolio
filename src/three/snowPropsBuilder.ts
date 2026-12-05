import * as THREE from 'three';
import type { IceMaterialLibrary } from './iceMaterials';

/**
 * Deterministic spline X-curve of the frozen gorge path so terrain, pathway, bridges,
 * river, forests, deer clearings, and mountains share one continuous landscape.
 */
export function pathCenterXAtZ(z: number): number {
  return Math.sin(z * 0.042) * 1.65 + Math.cos(z * 0.019) * 0.55;
}

/**
 * Natural meandering mountain river centerline:
 * - Flows down the left valley meadow past Waterfall #1 (z = -8.5) and outside the Ice Cave
 * - Crosses cleanly beneath the Services Ice Bridge crevasse (z = -70)
 * - Receives Waterfall #2 (z = -84) on the right canyon and widens into a frozen-edge Alpine Lake (z ~ -138)
 */
export function riverCenterXAtZ(z: number): number {
  const px = pathCenterXAtZ(z);
  const crossU = THREE.MathUtils.smoothstep(-z, 46.0, 82.0);
  const sideOffset = THREE.MathUtils.lerp(-11.2, 13.4, crossU);
  const meander = Math.sin(z * 0.075 + 0.6) * 1.65 + Math.cos(z * 0.036) * 0.75;
  return px + sideOffset + meander;
}

export function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uz = fz * fz * (3.0 - 2.0 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number): number {
  let value = 0;
  let amp = 0.5;
  let px = x;
  let pz = z;
  for (let i = 0; i < 4; i++) {
    value += amp * valueNoise2D(px, pz);
    // Rotated octave step eliminates axial grid alignment
    const nx = px * 1.62 - pz * 1.18 + 13.7;
    const nz = px * 1.18 + pz * 1.62 + 7.9;
    px = nx;
    pz = nz;
    amp *= 0.5;
  }
  return value;
}

/**
 * Multi-octave domain-warped ridged alpine FBM + glacial cirques & eroded couloir gullies (0..1)
 * for natural asymmetrical mountain peaks, sharp arêtes, steep rock chutes, and layered crests.
 */
function ridgedAlpineNoise(x: number, z: number): number {
  // Tectonic domain warp breaks symmetry and produces sweeping curved ridges
  const warpX = (fbm2D(x * 0.016 + 4.1, z * 0.016 - 2.3) - 0.5) * 24.0;
  const warpZ = (fbm2D(x * 0.016 - 8.7, z * 0.016 + 5.9) - 0.5) * 24.0;
  const wx = x + warpX;
  const wz = z + warpZ;

  // Ridged multifractal octaves (each sharp fold creates authentic alpine arête spines)
  let ridgeSum = 0;
  let weight = 1.0;
  let amp = 0.54;
  let freq = 0.026;
  for (let i = 0; i < 5; i++) {
    const n = valueNoise2D(wx * freq + i * 19.3, wz * freq - i * 11.7) * 2.0 - 1.0;
    let signal = 1.0 - Math.abs(n);
    signal = signal * signal * weight;
    weight = THREE.MathUtils.clamp(signal * 1.85, 0.2, 1.0);
    ridgeSum += signal * amp;
    freq *= 2.06;
    amp *= 0.49;
  }

  // Eroded glacial couloir gullies and bowl cirques carved into flanks
  const couloirField = Math.abs(valueNoise2D(wx * 0.055 + 2.4, wz * 0.088 - 1.7) * 2.0 - 1.0);
  const gullyCarve = THREE.MathUtils.smoothstep(couloirField, 0.06, 0.58);
  const cirqueBasin = fbm2D(wx * 0.014, wz * 0.014);
  const combined = ridgeSum * (0.76 + gullyCarve * 0.28) * (0.78 + cirqueBasin * 0.42);
  return Math.pow(THREE.MathUtils.clamp(combined, 0.03, 1.15), 1.18);
}

/** Smooth riverbed + alpine lake distance factor (0 = outside water, 1 = deep channel). */
export function riverChannelFactor(x: number, z: number): number {
  const rx = riverCenterXAtZ(z);
  const distR = Math.abs(x - rx);
  const riverMask = 1.0 - THREE.MathUtils.smoothstep(distR, 1.65, 3.35);

  // Alpine tarn lake widening around z = -138 on the right bank
  const lakeCx = pathCenterXAtZ(-138) + 15.8;
  const dxLake = (x - lakeCx) / 8.8;
  const dzLake = (z + 138) / 15.5;
  const lakeDist = Math.hypot(dxLake, dzLake);
  const lakeMask = 1.0 - THREE.MathUtils.smoothstep(lakeDist, 0.55, 1.05);

  return Math.max(riverMask, lakeMask);
}

/**
 * Shared terrain height function sampled by terrain mesh, trees, rocks, wildlife, cave walls, and monuments.
 */
export function terrainHeightAt(x: number, z: number): number {
  const px = pathCenterXAtZ(z);
  const distFromPath = Math.abs(x - px);

  // Crevasse depression under the Services Ice Bridge (z = -63..-77)
  const crevasseMask =
    1.0 - THREE.MathUtils.smoothstep(Math.abs(z + 70.0), 4.2, 9.5);
  const crevasseDrop =
    crevasseMask * (1.0 - THREE.MathUtils.smoothstep(distFromPath, 8.0, 22.0)) * -4.2;

  const bankFactor = THREE.MathUtils.smoothstep(distFromPath, 3.2, 22.0);
  const dune =
    Math.sin(x * 0.14 + z * 0.08) * 1.15 +
    Math.cos(x * 0.07 - z * 0.05) * 1.85;
  const ridgeRise = THREE.MathUtils.smoothstep(distFromPath, 16.0, 74.0) * 11.5;

  const channelDip = distFromPath < 2.8 ? -0.12 * (1 - distFromPath / 2.8) : 0;

  // Riverbed & alpine lake depression (kept subtle so water gleams smoothly just below snowy banks)
  const waterMask = riverChannelFactor(x, z);
  const riverCarve = waterMask * -0.92;

  // Flatten slightly on lake/river banks so water surface sits evenly across the channel
  const baseH = -1.9 + bankFactor * (1.35 + dune * 0.65) * (1 - waterMask * 0.72) + ridgeRise + channelDip + crevasseDrop;
  return baseH + riverCarve;
}

export function riverSurfaceYAtZ(z: number): number {
  const crevasseMask = 1.0 - THREE.MathUtils.smoothstep(Math.abs(z + 70.0), 4.0, 9.4);
  return -2.14 + crevasseMask * -3.55;
}

/**
 * Exact elevation of the flanking alpine mountain slopes so cliff-dwelling wildlife
 * (mountain goats & snow leopards) ground precisely on rocky slopes.
 */
export function cliffElevationAt(x: number, z: number): number {
  const px = pathCenterXAtZ(z);
  const baseTerrainY = terrainHeightAt(x, z);
  const leftU =
    THREE.MathUtils.smoothstep(-x + px, 14.5, 44.0) *
    (1.0 - THREE.MathUtils.smoothstep(-x, 76.0, 98.0));
  const rightU =
    THREE.MathUtils.smoothstep(x - px, 15.5, 45.0) *
    (1.0 - THREE.MathUtils.smoothstep(x, 76.0, 98.0));
  const envelope = x < px ? leftU : rightU;
  if (envelope <= 0.001) return baseTerrainY;
  const ridge = ridgedAlpineNoise(x, z);
  const macroUndulation = Math.sin(z * 0.032 + x * 0.025) * 0.25 + 0.75;
  return baseTerrainY - 0.8 + 38.0 * envelope * ridge * macroUndulation;
}

export interface SnowPropsBuilderHelpers {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

export interface CloudBankRecord {
  group: THREE.Group;
  baseY: number;
  baseZ: number;
  xPos: number;
  speed: number;
  phase: number;
}

export interface SnowPropsHandles {
  updateNatureProps: (t: number, dt: number, camPos: THREE.Vector3) => void;
  obstacles: { x: number; z: number; radius: number }[];
}

/**
 * Builds the living natural alpine ecosystem:
 * 1. 4 Layers of Continuous Ridged Mountain Massifs (canyon walls + northern cordillera + distant mist peaks)
 * 2. Flowing Mountain River + Frozen Shoreline Ice Shelves + Frozen-Edge Alpine Tarn Lake + Rapids Boulders
 * 3. Skeletal Multi-Species Wind-Animated Conifer Forest (Tall Pine, Mountain Fir, Subalpine Spruce & Gnarled Ridge Pine)
 * 4. Vaulted Glacial Ice Cave Tunnel + Waterfalls feeding directly into the river
 * 5. Sculpted Ice Bridge over crevasse + Trail Lantern Bollards + Timber Overlook Decks
 * 6. Layered 3D Moving Mountain Clouds gliding across peaks & valleys
 */
export function buildSnowEnvironmentProps(
  root: THREE.Group,
  mats: IceMaterialLibrary,
  softwareGl: boolean,
  helpers: SnowPropsBuilderHelpers
): SnowPropsHandles {
  const { trackGeo, trackMat } = helpers;
  const dummy = new THREE.Object3D();
  const obstacles: { x: number; z: number; radius: number }[] = [];

  // =========================================================================
  // 1. CONTINUOUS GEOLOGICAL ALPINE MASSIFS (SLOPE-AWARE GRANITE + SNOW STRATA)
  // =========================================================================
  const cDeepGranite = new THREE.Color(0x3a4046);
  const cWeatheredRock = new THREE.Color(0x5d646d);
  const cShadeSnow = new THREE.Color(0xb8c3ce);
  const cSnowCrest = new THREE.Color(0xe6ecf1);
  const cTmp = new THREE.Color();
  const cSnowColTmp = new THREE.Color();

  const sampleMassifHeight = (
    vx: number,
    vz: number,
    maxHeight: number,
    axisMode: 'flank-left' | 'flank-right' | 'horizon' | 'far-horizon'
  ): { y: number; elevation: number } => {
    const baseTerrainY = terrainHeightAt(vx, vz);
    let envelope = 0;
    if (axisMode === 'flank-left') {
      const innerU = THREE.MathUtils.smoothstep(-vx + pathCenterXAtZ(vz), 14.5, 44.0);
      const outerFade = 1.0 - THREE.MathUtils.smoothstep(-vx, 76.0, 98.0);
      envelope = innerU * outerFade;
    } else if (axisMode === 'flank-right') {
      const innerU = THREE.MathUtils.smoothstep(vx - pathCenterXAtZ(vz), 15.5, 45.0);
      const outerFade = 1.0 - THREE.MathUtils.smoothstep(vx, 76.0, 98.0);
      envelope = innerU * outerFade;
    } else if (axisMode === 'horizon') {
      const zU = THREE.MathUtils.smoothstep(-vz, 174.0, 212.0);
      const backFade = 1.0 - THREE.MathUtils.smoothstep(-vz, 250.0, 275.0);
      const sideFade = 1.0 - THREE.MathUtils.smoothstep(Math.abs(vx), 88.0, 125.0);
      envelope = zU * backFade * sideFade;
    } else {
      const zU = THREE.MathUtils.smoothstep(-vz, 224.0, 260.0);
      const backFade = 1.0 - THREE.MathUtils.smoothstep(-vz, 305.0, 330.0);
      const sideFade = 1.0 - THREE.MathUtils.smoothstep(Math.abs(vx), 132.0, 180.0);
      envelope = zU * backFade * sideFade;
    }

    const ridge = ridgedAlpineNoise(vx, vz);
    const strata = 0.90 + (valueNoise2D(vx * 0.08 + vz * 0.04, vz * 0.08) - 0.5) * 0.18;
    const macroUndulation = 0.72 + fbm2D(vx * 0.015, vz * 0.015) * 0.46;
    const elevation = maxHeight * envelope * ridge * macroUndulation * strata;
    return { y: baseTerrainY - 0.8 + elevation, elevation };
  };

  const buildMassifMesh = (
    centerX: number,
    centerZ: number,
    widthX: number,
    lengthZ: number,
    segX: number,
    segZ: number,
    maxHeight: number,
    axisMode: 'flank-left' | 'flank-right' | 'horizon' | 'far-horizon',
    receiveShadowFlag: boolean
  ): THREE.Mesh => {
    const geo = trackGeo(new THREE.PlaneGeometry(widthX, lengthZ, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(centerX, 0, centerZ);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const vCols = new Float32Array(pos.count * 3);
    const stepSample = 1.15;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const hCenter = sampleMassifHeight(vx, vz, maxHeight, axisMode);
      const hDx = sampleMassifHeight(vx + stepSample, vz, maxHeight, axisMode).y;
      const hDz = sampleMassifHeight(vx, vz + stepSample, maxHeight, axisMode).y;
      pos.setY(i, hCenter.y);

      const slope = Math.hypot((hDx - hCenter.y) / stepSample, (hDz - hCenter.y) / stepSample);
      const normH = THREE.MathUtils.clamp(hCenter.elevation / Math.max(1, maxHeight * 0.76), 0, 1);

      // Snow settles naturally on gentler ledges, ridges, and high basins; steep rock faces stay dark granite
      const snowRetention = THREE.MathUtils.clamp(
        1.0 - THREE.MathUtils.smoothstep(slope, 0.52, 1.32) + normH * 0.28,
        0,
        1
      );
      const rockMix = THREE.MathUtils.clamp(normH * 0.65 + (1 - slope * 0.35) * 0.35, 0, 1);
      cTmp.copy(cDeepGranite).lerp(cWeatheredRock, rockMix);

      if (snowRetention > 0.12) {
        const snowShade = THREE.MathUtils.smoothstep(normH, 0.16, 0.78);
        cSnowColTmp.copy(cShadeSnow).lerp(cSnowCrest, snowShade);
        cTmp.lerp(cSnowColTmp, THREE.MathUtils.smoothstep(snowRetention, 0.12, 0.80));
      }

      vCols[i * 3] = cTmp.r;
      vCols[i * 3 + 1] = cTmp.g;
      vCols[i * 3 + 2] = cTmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const mesh = new THREE.Mesh(geo, mats.mountainSlope);
    mesh.receiveShadow = receiveShadowFlag;
    return mesh;
  };

  const buildContinuousMassif = (
    centerX: number,
    centerZ: number,
    widthX: number,
    lengthZ: number,
    segX: number,
    segZ: number,
    maxHeight: number,
    axisMode: 'flank-left' | 'flank-right' | 'horizon' | 'far-horizon'
  ) => {
    const highMesh = buildMassifMesh(
      centerX,
      centerZ,
      widthX,
      lengthZ,
      segX,
      segZ,
      maxHeight,
      axisMode,
      !softwareGl
    );
    if (axisMode === 'horizon' || axisMode === 'far-horizon') {
      const lowMesh = buildMassifMesh(
        centerX,
        centerZ,
        widthX,
        lengthZ,
        Math.max(18, Math.floor(segX * 0.48)),
        Math.max(10, Math.floor(segZ * 0.5)),
        maxHeight,
        axisMode,
        false
      );
      const lod = new THREE.LOD();
      lod.position.set(centerX, 0, centerZ);
      highMesh.position.set(-centerX, 0, -centerZ);
      lowMesh.position.set(-centerX, 0, -centerZ);
      lod.addLevel(highMesh, 0);
      lod.addLevel(lowMesh, 195);
      root.add(lod);
    } else {
      root.add(highMesh);
    }
  };

  const sX = softwareGl ? 28 : 48;
  const sZ = softwareGl ? 60 : 96;
  buildContinuousMassif(-58, -74, 88, 300, sX, sZ, 44, 'flank-left');
  buildContinuousMassif(59, -74, 88, 300, sX, sZ, 44, 'flank-right');
  buildContinuousMassif(0, -225, 250, 108, softwareGl ? 36 : 64, softwareGl ? 18 : 30, 66, 'horizon');
  buildContinuousMassif(0, -275, 360, 112, softwareGl ? 34 : 56, softwareGl ? 16 : 26, 82, 'far-horizon');

  // 360-degree boundless distant alpine cordillera skirt with THREE.LOD
  const buildCordilleraRingMesh = (radSegs: number, depthSegs: number) => {
    const ringInnerR = 112;
    const ringOuterR = 262;
    const ringCenterZ = -86;
    const ringGeo = trackGeo(new THREE.RingGeometry(ringInnerR, ringOuterR, radSegs, depthSegs));
    ringGeo.rotateX(-Math.PI * 0.5);
    ringGeo.translate(0, 0, ringCenterZ);

    const rPos = ringGeo.attributes.position as THREE.BufferAttribute;
    const rCols = new Float32Array(rPos.count * 3);
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vz = rPos.getZ(i);
      const rad = Math.hypot(vx, vz - ringCenterZ);
      const uRad = THREE.MathUtils.clamp((rad - ringInnerR) / (ringOuterR - ringInnerR), 0, 1);
      const env = Math.sin(uRad * Math.PI) * (0.74 + uRad * 0.48);
      const ridge = ridgedAlpineNoise(vx * 0.68, vz * 0.68);
      const summitHarmonic = 0.76 + fbm2D(vx * 0.012 + 3.1, vz * 0.012 - 1.7) * 0.52;
      const corridorGap =
        Math.abs(vx) < 28 && vz > -30 && vz < 60
          ? THREE.MathUtils.smoothstep(Math.abs(vx), 16, 30)
          : 1.0;
      const h = -3.4 + env * ridge * summitHarmonic * corridorGap * 74.0;
      rPos.setY(i, h);

      const normH = THREE.MathUtils.clamp((h + 3.4) / 60.0, 0, 1);
      cTmp.copy(cDeepGranite).lerp(cWeatheredRock, 0.35 + normH * 0.4);
      const snowCapMix = THREE.MathUtils.smoothstep(normH, 0.22, 0.68) * (0.45 + ridge * 0.55);
      cTmp.lerp(cSnowCrest, THREE.MathUtils.clamp(snowCapMix, 0, 0.94));
      rCols[i * 3] = cTmp.r;
      rCols[i * 3 + 1] = cTmp.g;
      rCols[i * 3 + 2] = cTmp.b;
    }
    ringGeo.setAttribute('color', new THREE.BufferAttribute(rCols, 3));
    ringGeo.computeVertexNormals();
    ringGeo.computeBoundingSphere();
    const m = new THREE.Mesh(ringGeo, mats.mountainSlope);
    m.receiveShadow = false;
    return m;
  };

  const ringLod = new THREE.LOD();
  ringLod.position.set(0, 0, -86);
  const ringHigh = buildCordilleraRingMesh(softwareGl ? 72 : 136, softwareGl ? 6 : 12);
  const ringLow = buildCordilleraRingMesh(52, 5);
  ringHigh.position.set(0, 0, 86);
  ringLow.position.set(0, 0, 86);
  ringLod.addLevel(ringHigh, 0);
  ringLod.addLevel(ringLow, 190);
  root.add(ringLod);

  // =========================================================================
  // 1B. SCULPTED 3D GRANITE CLIFF BUTTRESSES, TALUS SCREE APRONS & SNOWDRIFTS
  // =========================================================================
  const buttressGeo = trackGeo(new THREE.IcosahedronGeometry(3.8, softwareGl ? 1 : 2));
  const btPos = buttressGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < btPos.count; k++) {
    const bx = btPos.getX(k);
    const by = btPos.getY(k);
    const bz = btPos.getZ(k);
    // Planar geological cleavage + tectonic shear for sharp realistic granite crags
    const planeA = Math.abs(bx * 0.34 + by * 0.45 + bz * 0.21);
    const planeB = valueNoise2D(bx * 0.6 + by * 0.35, bz * 0.6 - by * 0.25);
    const fracture = 0.72 + planeB * 0.44 - Math.min(0.22, planeA * 0.08);
    const taper = by > 0 ? Math.max(0.42, 1.0 - by * 0.13) : 1.16;
    btPos.setXYZ(k, bx * fracture * taper, by * 1.58 + (planeB - 0.5) * 0.45, bz * fracture * taper);
  }
  buttressGeo.computeVertexNormals();
  buttressGeo.computeBoundingSphere();

  const buttressCount = softwareGl ? 48 : 96;
  const buttressInst = new THREE.InstancedMesh(buttressGeo, mats.graniteRock, buttressCount);
  buttressInst.receiveShadow = !softwareGl;
  buttressInst.castShadow = !softwareGl;

  for (let i = 0; i < buttressCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = THREE.MathUtils.lerp(16, -206, seededRand(i * 31 + 7));
    const lat = 19.0 + seededRand(i * 41 + 11) * 33.0;
    const x = pathCenterXAtZ(z) + side * lat;
    const cy = cliffElevationAt(x, z) - 2.6;

    dummy.position.set(x, cy, z);
    dummy.rotation.set(
      (seededRand(i * 13) - 0.5) * 0.28,
      seededRand(i * 17) * Math.PI * 2,
      side * (0.14 + seededRand(i * 23) * 0.20)
    );
    const scX = 0.85 + seededRand(i * 29) * 1.45;
    const scY = 0.95 + seededRand(i * 37) * 1.75;
    dummy.scale.set(scX, scY, scX * (0.85 + seededRand(i * 43) * 0.4));
    dummy.updateMatrix();
    buttressInst.setMatrixAt(i, dummy.matrix);
    const gTone = 0.72 + seededRand(i * 53) * 0.32;
    buttressInst.setColorAt(i, cTmp.setRGB(gTone * 0.96, gTone * 0.99, gTone * 1.03));
  }
  buttressInst.instanceMatrix.needsUpdate = true;
  if (buttressInst.instanceColor) buttressInst.instanceColor.needsUpdate = true;
  buttressInst.computeBoundingSphere();
  root.add(buttressInst);

  // Fallen granite talus/scree fans anchoring cliff toes cleanly into valley snowbanks
  const talusGeo = trackGeo(new THREE.IcosahedronGeometry(0.45, 1));
  const talusPos = talusGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < talusPos.count; k++) {
    const f = 0.72 + seededRand(k * 29 + 5) * 0.52;
    talusPos.setXYZ(k, talusPos.getX(k) * f, talusPos.getY(k) * 0.52, talusPos.getZ(k) * f);
  }
  talusGeo.computeVertexNormals();
  talusGeo.computeBoundingSphere();
  const talusCount = softwareGl ? 70 : 140;
  const talusInst = new THREE.InstancedMesh(talusGeo, mats.graniteRock, talusCount);
  talusInst.receiveShadow = !softwareGl;
  for (let i = 0; i < talusCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = THREE.MathUtils.lerp(18, -190, seededRand(i * 61 + 3));
    const lat = 15.2 + seededRand(i * 67 + 9) * 10.8;
    const x = pathCenterXAtZ(z) + side * lat;
    const y = Math.min(terrainHeightAt(x, z), cliffElevationAt(x, z)) - 0.08;
    dummy.position.set(x, y, z);
    dummy.rotation.set(seededRand(i * 11) * 0.6, seededRand(i * 19) * Math.PI * 2, seededRand(i * 23) * 0.6);
    const ts = 0.55 + seededRand(i * 41) * 1.15;
    dummy.scale.set(ts * 1.3, ts * 0.7, ts);
    dummy.updateMatrix();
    talusInst.setMatrixAt(i, dummy.matrix);
    const tTone = 0.70 + seededRand(i * 73) * 0.34;
    talusInst.setColorAt(i, cTmp.setRGB(tTone * 0.95, tTone * 0.99, tTone * 1.03));
  }
  talusInst.instanceMatrix.needsUpdate = true;
  if (talusInst.instanceColor) talusInst.instanceColor.needsUpdate = true;
  talusInst.computeBoundingSphere();
  root.add(talusInst);

  // Wind-carved soft snowdrift mounds flanking pathway margins and boulders
  const driftGeo = trackGeo(new THREE.SphereGeometry(1.1, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const dDriftPos = driftGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < dDriftPos.count; k++) {
    const dx = dDriftPos.getX(k);
    const dy = dDriftPos.getY(k);
    const dz = dDriftPos.getZ(k);
    // Asymmetric windward slope + leeward crest
    dDriftPos.setXYZ(k, dx * 1.35 + dz * 0.22, dy * 0.42, dz * 2.15);
  }
  driftGeo.computeVertexNormals();

  const driftCount = softwareGl ? 36 : 64;
  const driftInst = new THREE.InstancedMesh(driftGeo, mats.pineSnowCap, driftCount);
  driftInst.receiveShadow = !softwareGl;
  for (let i = 0; i < driftCount; i++) {
    const z = THREE.MathUtils.lerp(20, -182, seededRand(i * 43 + 19));
    const side = i % 2 === 0 ? -1 : 1;
    const x = pathCenterXAtZ(z) + side * (3.65 + seededRand(i * 29) * 10.5);
    const y = terrainHeightAt(x, z) - 0.08;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, (seededRand(i * 19) - 0.5) * 0.65, 0);
    const sc = 0.65 + seededRand(i * 37) * 1.15;
    dummy.scale.set(sc, sc * (0.6 + seededRand(i * 41) * 0.55), sc * 1.1);
    dummy.updateMatrix();
    driftInst.setMatrixAt(i, dummy.matrix);
  }
  driftInst.instanceMatrix.needsUpdate = true;
  driftInst.computeBoundingSphere();
  root.add(driftInst);

  // Subtle wildlife footprint tracks pressed into snow clearings along trail approaches
  const trackGeoPrint = trackGeo(new THREE.CircleGeometry(0.11, 7));
  trackGeoPrint.rotateX(-Math.PI * 0.5);
  trackGeoPrint.scale(0.82, 1, 1.32);
  const trackMatPrint = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8998a8,
      roughness: 0.94,
      metalness: 0.0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const trackTrails: { cx: number; cz: number; yaw: number; steps: number; stepLen: number; strideW: number }[] = [
    { cx: pathCenterXAtZ(-15.5) - 7.8, cz: -15.5, yaw: 0.88, steps: 14, stepLen: 0.46, strideW: 0.12 },
    { cx: pathCenterXAtZ(-42.5) - 14.2, cz: -42.5, yaw: 0.72, steps: 16, stepLen: 0.62, strideW: 0.18 },
    { cx: pathCenterXAtZ(-57.0) + 9.2, cz: -57.0, yaw: -1.05, steps: 12, stepLen: 0.46, strideW: 0.12 },
    { cx: pathCenterXAtZ(-94.0) - 13.8, cz: -94.0, yaw: 0.65, steps: 14, stepLen: 0.58, strideW: 0.15 },
    { cx: pathCenterXAtZ(-131.5) + 16.5, cz: -131.5, yaw: -2.05, steps: 16, stepLen: 0.64, strideW: 0.18 },
  ];
  const totalTracks = trackTrails.reduce((acc, tr) => acc + tr.steps, 0);
  const trackInst = new THREE.InstancedMesh(trackGeoPrint, trackMatPrint, totalTracks);
  let tIdx = 0;
  for (const tr of trackTrails) {
    const dirX = Math.sin(tr.yaw);
    const dirZ = Math.cos(tr.yaw);
    const perpX = dirZ;
    const perpZ = -dirX;
    for (let s = 0; s < tr.steps; s++) {
      const dist = (s - tr.steps * 0.5) * tr.stepLen;
      const curveSway = Math.sin(s * 0.45) * 0.32;
      const sideSign = s % 2 === 0 ? -1 : 1;
      const px = tr.cx + dirX * dist + perpX * (sideSign * tr.strideW + curveSway);
      const pz = tr.cz + dirZ * dist + perpZ * (sideSign * tr.strideW + curveSway);
      const py = terrainHeightAt(px, pz) + 0.025;
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, tr.yaw + Math.cos(s * 0.45) * 0.14, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trackInst.setMatrixAt(tIdx++, dummy.matrix);
    }
  }
  trackInst.instanceMatrix.needsUpdate = true;
  trackInst.computeBoundingSphere();
  root.add(trackInst);

  // =========================================================================
  // 2. FLOWING MOUNTAIN RIVER, FROZEN SHORE ICE & ALPINE TARN LAKE
  // =========================================================================
  const riverSegs = softwareGl ? 84 : 132;
  const riverZStart = 24;
  const riverZEnd = -176;
  const rPositions: number[] = [];
  const rNormals: number[] = [];
  const rUvs: number[] = [];
  const rIndices: number[] = [];

  const iceLPositions: number[] = [];
  const iceLNormals: number[] = [];
  const iceLUvs: number[] = [];
  const iceRPositions: number[] = [];
  const iceRNormals: number[] = [];
  const iceRUvs: number[] = [];

  for (let i = 0; i <= riverSegs; i++) {
    const u = i / riverSegs;
    const z = THREE.MathUtils.lerp(riverZStart, riverZEnd, u);
    const rx = riverCenterXAtZ(z);
    const ry = riverSurfaceYAtZ(z);
    const zNext = z - 0.6;
    const rxNext = riverCenterXAtZ(zNext);
    const tangentX = rxNext - rx;
    const tangentZ = -0.6;
    const invLen = 1 / Math.hypot(tangentX, tangentZ);
    const nx = -tangentZ * invLen;
    const nz = tangentX * invLen;

    const halfW = 1.95 + Math.sin(z * 0.13) * 0.28 + Math.cos(z * 0.27) * 0.11;
    const shoreL = halfW + 0.62 + Math.sin(z * 0.42 + 0.5) * 0.26 + Math.cos(z * 0.85) * 0.12;
    const shoreR = halfW + 0.62 + Math.cos(z * 0.39 - 0.4) * 0.26 + Math.sin(z * 0.79) * 0.12;
    const innerEdgeL = halfW - 0.24 - Math.max(0, Math.sin(z * 0.52)) * 0.16;
    const innerEdgeR = halfW - 0.24 - Math.max(0, Math.cos(z * 0.48)) * 0.16;

    // River water ribbon vertices
    rPositions.push(rx - nx * halfW, ry, z - nz * halfW, rx + nx * halfW, ry, z + nz * halfW);
    rNormals.push(0, 1, 0, 0, 1, 0);
    rUvs.push(0, u * 18, 1, u * 18);

    // Organic irregular frozen shore ice shelves bordering river banks
    iceLPositions.push(
      rx - nx * shoreL,
      ry + 0.05,
      z - nz * shoreL,
      rx - nx * innerEdgeL,
      ry + 0.015,
      z - nz * innerEdgeL
    );
    iceLNormals.push(0, 1, 0, 0, 1, 0);
    iceLUvs.push(0, u * 12, 1, u * 12);

    iceRPositions.push(
      rx + nx * innerEdgeR,
      ry + 0.015,
      z + nz * innerEdgeR,
      rx + nx * shoreR,
      ry + 0.05,
      z + nz * shoreR
    );
    iceRNormals.push(0, 1, 0, 0, 1, 0);
    iceRUvs.push(0, u * 12, 1, u * 12);

    if (i < riverSegs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      rIndices.push(a, c, b, b, c, d);
    }
  }

  const riverGeo = trackGeo(new THREE.BufferGeometry());
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPositions, 3));
  riverGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rNormals, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
  riverGeo.setIndex(rIndices);
  riverGeo.computeBoundingSphere();
  const riverMesh = new THREE.Mesh(riverGeo, mats.mountainRiver);
  riverMesh.receiveShadow = !softwareGl;
  root.add(riverMesh);

  for (const [pos, norm, uv] of [
    [iceLPositions, iceLNormals, iceLUvs],
    [iceRPositions, iceRNormals, iceRUvs],
  ]) {
    const shoreGeo = trackGeo(new THREE.BufferGeometry());
    shoreGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    shoreGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    shoreGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    shoreGeo.setIndex(rIndices);
    shoreGeo.computeBoundingSphere();
    root.add(new THREE.Mesh(shoreGeo, mats.frozenShoreIce));
  }

  // Frozen-Edge Alpine Tarn Lake overlooking Process & Feedback (z = -138, right valley)
  const lakeCx = pathCenterXAtZ(-138) + 15.8;
  const lakeWaterGeo = trackGeo(new THREE.CircleGeometry(1.0, 48));
  lakeWaterGeo.rotateX(-Math.PI * 0.5);
  const lwPos = lakeWaterGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < lwPos.count; k++) {
    const lx = lwPos.getX(k);
    const lz = lwPos.getZ(k);
    const rad = Math.hypot(lx, lz);
    if (rad > 0.15) {
      const ang = Math.atan2(lz, lx);
      const scallop = 1.0 + Math.sin(ang * 5.0 + 0.4) * 0.065 + Math.cos(ang * 9.0) * 0.035;
      lwPos.setXYZ(k, lx * scallop * 7.8, 0, lz * scallop * 14.1);
    }
  }
  lakeWaterGeo.computeVertexNormals();
  lakeWaterGeo.computeBoundingSphere();
  const lakeWater = new THREE.Mesh(lakeWaterGeo, mats.alpineLake);
  lakeWater.position.set(lakeCx, -2.14, -138);
  lakeWater.receiveShadow = !softwareGl;
  root.add(lakeWater);

  // Irregular scalloped shoreline ice shelf hugging the Alpine Tarn edge
  const lakeRimGeo = trackGeo(new THREE.RingGeometry(0.76, 1.12, 54, 3));
  lakeRimGeo.rotateX(-Math.PI * 0.5);
  const lrPos = lakeRimGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < lrPos.count; k++) {
    const lx = lrPos.getX(k);
    const lz = lrPos.getZ(k);
    const ang = Math.atan2(lz, lx);
    const rad = Math.hypot(lx, lz);
    const rimWave = 1.0 + Math.sin(ang * 5.0 + 0.4) * 0.065 + Math.cos(ang * 11.0 - 0.7) * 0.045;
    const outerLift = THREE.MathUtils.smoothstep(rad, 0.78, 1.12) * 0.07;
    lrPos.setXYZ(k, lx * rimWave * 7.95, outerLift, lz * rimWave * 14.35);
  }
  lakeRimGeo.computeVertexNormals();
  lakeRimGeo.computeBoundingSphere();
  const lakeRim = new THREE.Mesh(lakeRimGeo, mats.frozenShoreIce);
  lakeRim.position.set(lakeCx, -2.12, -138);
  lakeRim.receiveShadow = !softwareGl;
  root.add(lakeRim);

  // Cracked glacial ice floes with natural fractured polygons resting across the dark Alpine Tarn Lake
  const floeGeo = trackGeo(new THREE.CylinderGeometry(1.0, 1.14, 0.24, 10, 1));
  const flPos = floeGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < flPos.count; k++) {
    const fx = flPos.getX(k);
    const fz = flPos.getZ(k);
    if (Math.hypot(fx, fz) > 0.2) {
      const n = 0.84 + seededRand(Math.round(fx * 17 + fz * 23) + k * 7) * 0.34;
      flPos.setX(k, fx * n);
      flPos.setZ(k, fz * n);
    }
  }
  floeGeo.computeVertexNormals();
  const floeSpecs: [number, number, number, number][] = [
    [-2.4, -4.6, 1.45, 0.4],
    [1.9, -2.1, 1.15, 1.2],
    [-1.1, 1.8, 1.65, 2.1],
    [2.6, 4.9, 1.25, 0.9],
    [-3.1, 6.8, 0.95, 1.7],
    [0.6, -7.8, 1.35, 2.6],
  ];
  for (const [fx, fz, fScale, fRot] of floeSpecs) {
    const floe = new THREE.Mesh(floeGeo, mats.frozenShoreIce);
    floe.position.set(lakeCx + fx, -2.10, -138 + fz);
    floe.rotation.y = fRot;
    floe.scale.set(fScale, 1, fScale * 0.78);
    floe.receiveShadow = !softwareGl;
    root.add(floe);
  }

  // =========================================================================
  // 3. VAULTED GLACIAL ICE CAVE & TUNNEL (z = -15 to -33 around About)
  // =========================================================================
  const caveGroup = new THREE.Group();
  const caveCenterZ = -24.0;
  const caveCenterX = pathCenterXAtZ(caveCenterZ);
  caveGroup.position.set(caveCenterX, -1.82, caveCenterZ);
  root.add(caveGroup);

  const caveShellSegs = softwareGl ? 14 : 18;
  const createCaveHalfVault = (zOffset: number, lenZ: number) => {
    const shellGeo = trackGeo(
      new THREE.CylinderGeometry(7.3, 8.8, lenZ, caveShellSegs, 6, true, Math.PI * 0.08, Math.PI * 0.84)
    );
    shellGeo.rotateZ(Math.PI * 0.5);
    shellGeo.rotateY(Math.PI * 0.5);
    const sPos = shellGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < sPos.count; k++) {
      let x = sPos.getX(k);
      let y = sPos.getY(k);
      const z = sPos.getZ(k);
      const facet = (seededRand(k * 17 + zOffset * 3) - 0.5) * 0.72;
      x *= 1 + facet * 0.14;
      y = Math.max(-0.4, y + facet * 0.45 + 0.6);
      sPos.setXYZ(k, x, y, z);
    }
    shellGeo.computeVertexNormals();
    const m = new THREE.Mesh(shellGeo, mats.iceCaveWall);
    m.position.set(0, 0.2, zOffset);
    caveGroup.add(m);
  };

  createCaveHalfVault(4.9, 6.2);
  createCaveHalfVault(-4.9, 6.2);

  const caveRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, 0.0, 0),
    new THREE.Vector3(-3.8, 4.35, 0),
    new THREE.Vector3(0.0, 5.9, 0),
    new THREE.Vector3(3.8, 4.35, 0),
    new THREE.Vector3(4.5, 0.0, 0),
  ]);
  const caveRibGeo = trackGeo(new THREE.TubeGeometry(caveRibCurve, 26, 0.28, 7, false));
  const snowRidgeGeo = trackGeo(new THREE.BoxGeometry(1.35, 0.55, 2.65));

  for (let r = -3; r <= 3; r++) {
    const ribMat = r % 2 === 0 ? mats.clearIce : mats.frostedIce;
    const rib = new THREE.Mesh(caveRibGeo, ribMat);
    rib.position.z = r * 2.55;
    rib.castShadow = !softwareGl;
    caveGroup.add(rib);

    const ledgeL = new THREE.Mesh(snowRidgeGeo, mats.pineSnowCap);
    ledgeL.position.set(-4.75, 0.24, r * 2.55);
    caveGroup.add(ledgeL);

    const ledgeR = new THREE.Mesh(snowRidgeGeo, mats.pineSnowCap);
    ledgeR.position.set(4.75, 0.24, r * 2.55);
    caveGroup.add(ledgeR);
  }

  // Hanging ceiling icicles inside Cave & Citadel Arch
  const icicleCount = 68;
  const icicleGeo = trackGeo(new THREE.ConeGeometry(0.11, 1.38, 6));
  icicleGeo.rotateX(Math.PI);
  icicleGeo.translate(0, -0.69, 0);

  const icicleInst = new THREE.InstancedMesh(icicleGeo, mats.clearIce, icicleCount);
  for (let i = 0; i < icicleCount; i++) {
    const inCitadel = i < 16;
    if (inCitadel) {
      const u = (i / 15) * 2 - 1;
      const ax = pathCenterXAtZ(0) + u * 3.45;
      const ay = 5.38 - u * u * 1.45 - 0.1;
      dummy.position.set(ax, ay, (seededRand(i * 31) - 0.5) * 0.45);
      dummy.scale.set(0.75 + seededRand(i * 11) * 0.65, 0.65 + seededRand(i * 19) * 1.15, 0.75);
    } else {
      const ci = i - 16;
      const angle = THREE.MathUtils.lerp(-Math.PI * 0.38, Math.PI * 0.38, seededRand(ci * 17 + 5));
      const cz = THREE.MathUtils.lerp(-31.5, -16.5, seededRand(ci * 29 + 7));
      const cx = pathCenterXAtZ(cz) + Math.sin(angle) * 4.4;
      const cy = -1.82 + Math.cos(angle) * 5.38;
      dummy.position.set(cx, cy, cz);
      dummy.scale.set(0.65 + seededRand(ci * 41) * 0.9, 0.55 + seededRand(ci * 47) * 1.35, 0.75);
    }
    dummy.rotation.set(0, seededRand(i * 53) * Math.PI, 0);
    dummy.updateMatrix();
    icicleInst.setMatrixAt(i, dummy.matrix);
  }
  icicleInst.instanceMatrix.needsUpdate = true;
  icicleInst.computeBoundingSphere();
  root.add(icicleInst);

  // =========================================================================
  // 4. WATERFALLS FEEDING THE MOUNTAIN RIVER
  // =========================================================================
  const buildFrozenWaterfall = (x: number, yBase: number, z: number, height: number, width: number, rotY: number) => {
    const wfGroup = new THREE.Group();
    wfGroup.position.set(x, yBase, z);
    wfGroup.rotation.y = rotY;
    root.add(wfGroup);

    const cliffGeo = trackGeo(new THREE.CylinderGeometry(width * 0.82, width * 1.18, height + 1.6, 8, 4));
    const cPos = cliffGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < cPos.count; k++) {
      cPos.setX(k, cPos.getX(k) + (seededRand(k * 23 + Math.round(z)) - 0.5) * 0.95);
      cPos.setZ(k, cPos.getZ(k) * 0.55);
    }
    cliffGeo.computeVertexNormals();
    const cliffMesh = new THREE.Mesh(cliffGeo, mats.graniteRock);
    cliffMesh.position.set(0, height * 0.5, -0.92);
    wfGroup.add(cliffMesh);

    const capGeo = trackGeo(new THREE.CylinderGeometry(width * 0.88, width * 0.92, 0.9, 8));
    const capMesh = new THREE.Mesh(capGeo, mats.pineSnowCap);
    capMesh.position.set(0, height + 0.52, -0.78);
    capMesh.scale.set(1.06, 1, 0.65);
    wfGroup.add(capMesh);

    const cascadeCount = 6;
    for (let c = 0; c < cascadeCount; c++) {
      const frac = c / (cascadeCount - 1) - 0.5;
      const ribH = height * (0.88 + seededRand(c * 13 + Math.round(z)) * 0.14);
      const ribW = (width / cascadeCount) * 1.48;
      const fallGeo = trackGeo(new THREE.CylinderGeometry(ribW * 0.4, ribW * 0.68, ribH, 8, 8));
      const fPos = fallGeo.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < fPos.count; k++) {
        const fy = fPos.getY(k);
        const bulge = Math.sin((fy / ribH + 0.5) * Math.PI * 2.5) * 0.24;
        fPos.setZ(k, fPos.getZ(k) * 0.48 + bulge);
      }
      fallGeo.computeVertexNormals();
      const fallMesh = new THREE.Mesh(fallGeo, mats.glacialWaterfall);
      fallMesh.position.set(frac * width * 0.82, ribH * 0.5 + 0.2, 0.1 + Math.abs(frac) * 0.24);
      wfGroup.add(fallMesh);
    }

    const poolGeo = trackGeo(new THREE.CylinderGeometry(width * 0.95, width * 1.08, 0.34, 14));
    const poolMesh = new THREE.Mesh(poolGeo, mats.frozenShoreIce);
    poolMesh.position.set(0, 0.14, 0.92);
    poolMesh.scale.set(1.16, 1, 0.72);
    wfGroup.add(poolMesh);

    const bermGeo = trackGeo(new THREE.TorusGeometry(width * 0.85, 0.28, 6, 16, Math.PI));
    const berm = new THREE.Mesh(bermGeo, mats.pineSnowCap);
    berm.rotation.x = Math.PI * 0.5;
    berm.position.set(0, 0.12, 0.92);
    wfGroup.add(berm);

    // Churning whitewater plunge foam rings at waterfall base
    const foamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6ebef,
        roughness: 0.85,
        metalness: 0.0,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      })
    );
    const foamRingGeo = trackGeo(new THREE.TorusGeometry(width * 0.52, 0.22, 6, 18));
    foamRingGeo.rotateX(Math.PI * 0.5);
    const foamRing = new THREE.Mesh(foamRingGeo, foamMat);
    foamRing.position.set(0, 0.28, 0.96);
    foamRing.scale.set(1.22, 1, 0.72);
    wfGroup.add(foamRing);
  };

  const wf1X = riverCenterXAtZ(-9.5) - 2.3;
  const wf1Y = riverSurfaceYAtZ(-9.5) - 0.15;
  const wf2X = riverCenterXAtZ(-84.0) + 3.2;
  const wf2Y = riverSurfaceYAtZ(-84.0) - 0.15;
  buildFrozenWaterfall(wf1X, wf1Y, -9.5, 11.8, 5.4, 0.76);
  buildFrozenWaterfall(wf2X, wf2Y, -84.0, 12.4, 5.4, -0.78);

  // Soft rising plunge-pool spray puffs billowing above both waterfall basins
  interface WaterfallSprayPuff {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
  }
  const sprayPuffs: WaterfallSprayPuff[] = [];
  const sprayPuffGeo = trackGeo(new THREE.PlaneGeometry(3.2, 2.4));
  const sprayAnchors: [number, number, number][] = [
    [wf1X + 0.9, wf1Y + 0.5, -9.0],
    [wf2X - 1.1, wf2Y + 0.5, -83.5],
  ];
  const sprayPerFall = softwareGl ? 3 : 6;
  for (let a = 0; a < sprayAnchors.length; a++) {
    const [sx, sy, sz] = sprayAnchors[a];
    for (let p = 0; p < sprayPerFall; p++) {
      const spMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: mats.cloudPuffTexture,
          color: 0xdce4ec,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        })
      );
      const spMesh = new THREE.Mesh(sprayPuffGeo, spMat);
      spMesh.position.set(sx, sy, sz);
      root.add(spMesh);
      sprayPuffs.push({
        mesh: spMesh,
        mat: spMat,
        baseX: sx + (seededRand(a * 17 + p * 7) - 0.5) * 1.8,
        baseY: sy,
        baseZ: sz + (seededRand(a * 29 + p * 11) - 0.5) * 1.6,
        phase: (p / sprayPerFall) + a * 0.37,
        speed: 0.24 + seededRand(a * 13 + p * 5) * 0.14,
      });
    }
  }

  // =========================================================================
  // 5. BOTANICAL MULTI-SPECIES ALPINE CONIFER FOREST (3-TIER CAMERA LODS)
  // =========================================================================
  interface MeshCollector {
    pos: number[];
    norm: number[];
    uv: number[];
    idx: number[];
    vertOffset: number;
  }

  const createCollector = (): MeshCollector => ({
    pos: [],
    norm: [],
    uv: [],
    idx: [],
    vertOffset: 0,
  });

  const _mPos = new THREE.Vector3();
  const _mNorm = new THREE.Vector3();
  const _nMat = new THREE.Matrix3();

  const appendGeoTransformed = (
    col: MeshCollector,
    srcGeo: THREE.BufferGeometry,
    mat: THREE.Matrix4
  ) => {
    const nonIdx = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo;
    const p = nonIdx.attributes.position as THREE.BufferAttribute;
    const n = nonIdx.attributes.normal as THREE.BufferAttribute;
    const u = nonIdx.attributes.uv as THREE.BufferAttribute;
    _nMat.getNormalMatrix(mat);

    for (let i = 0; i < p.count; i++) {
      _mPos.fromBufferAttribute(p, i).applyMatrix4(mat);
      _mNorm.fromBufferAttribute(n, i).applyMatrix3(_nMat).normalize();
      col.pos.push(_mPos.x, _mPos.y, _mPos.z);
      col.norm.push(_mNorm.x, _mNorm.y, _mNorm.z);
      col.uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      col.idx.push(col.vertOffset++);
    }
    if (nonIdx !== srcGeo) nonIdx.dispose();
  };

  const finalizeCollector = (col: MeshCollector): THREE.BufferGeometry => {
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(col.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(col.norm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(col.uv, 2));
    g.setIndex(col.idx);
    g.computeBoundingSphere();
    return g;
  };

  // Reusable curved needle-spray card (v=0 twig root at origin, v=1 outer needle tip at +Y)
  const buildSprayCardTemplate = (width: number, length: number, arch: number) => {
    const g = new THREE.PlaneGeometry(width, length, 2, 3);
    g.translate(0, length * 0.5, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const u = THREE.MathUtils.clamp(vy / length, 0, 1);
      const camber = Math.sin(u * Math.PI) * arch - u * u * (arch * 0.6);
      const sideCup = -Math.abs(vx / (width * 0.5)) * 0.045;
      p.setZ(i, camber + sideCup);
    }
    g.computeVertexNormals();
    return g;
  };

  const sprayCardTmpl = buildSprayCardTemplate(1.0, 1.0, 0.12);
  // Sculpted asymmetric drifted snow pillow resting across boughs
  const snowPadTmpl = new THREE.SphereGeometry(0.5, 8, 6);
  {
    const sp = snowPadTmpl.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < sp.count; k++) {
      const sx = sp.getX(k);
      const sy = sp.getY(k);
      const sz = sp.getZ(k);
      const bump = 0.85 + seededRand(k * 17 + 3) * 0.34;
      const flatBottom = sy < 0 ? sy * 0.35 : sy * (0.95 + bump * 0.25);
      sp.setXYZ(k, sx * 0.88 * bump, flatBottom * 0.19, sz * (0.96 + (bump - 1) * 0.25));
    }
    snowPadTmpl.computeVertexNormals();
  }
  snowPadTmpl.translate(0, 0.045, 0.44);

  type ConiferHabit = 'norwaySpruce' | 'blueSpruce' | 'silverFir' | 'scotsPine' | 'ridgePine';

  interface ConiferLodTier {
    trunkGeo: THREE.BufferGeometry;
    foliageGeo: THREE.BufferGeometry;
    snowCapGeo: THREE.BufferGeometry;
  }

  interface ConiferArchetype {
    high: ConiferLodTier;
    med: ConiferLodTier;
    low: ConiferLodTier;
  }

  const buildSkeletalConiferArchetype = (spec: {
    habit: ConiferHabit;
    seed: number;
    totalHeight: number;
    baseRadius: number;
    crownStartFrac: number;
    maxBranchRadius: number;
    branchCount: number;
    droopBase: number;
    gnarlAmp: number;
    snowLoad: number;
    bareStubs: number;
  }): ConiferArchetype => {
    const buildSingleLod = (detail: 'high' | 'med' | 'low'): ConiferLodTier => {
      const trunkCol = createCollector();
      const foliageCol = createCollector();
      const snowCol = createCollector();

      const radialSegs = detail === 'high' ? 10 : detail === 'med' ? 7 : 5;
      const heightSegs = detail === 'high' ? 12 : detail === 'med' ? 8 : 5;

      // 1. Fluted, Gently Crooked Main Trunk with Organic Bark Irregularity & Root Flare
      const trunkBase = new THREE.CylinderGeometry(
        spec.habit === 'scotsPine' ? 0.055 : 0.032,
        spec.baseRadius,
        spec.totalHeight,
        radialSegs,
        heightSegs
      );
      trunkBase.translate(0, spec.totalHeight * 0.5, 0);
      const tp = trunkBase.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < tp.count; v++) {
        const vx = tp.getX(v);
        const vy = tp.getY(v);
        const vz = tp.getZ(v);
        const uY = THREE.MathUtils.clamp(vy / spec.totalHeight, 0, 1);
        const ang = Math.atan2(vz, vx);
        // Root buttress fluting near ground + subtle trunk swelling
        const flute = Math.cos(ang * 5.0 + spec.seed + uY * 2.5);
        const rootFlare =
          uY < 0.18
            ? 1.0 + Math.max(0, flute) * (1.0 - uY / 0.18) * 0.78
            : 1.0 + flute * 0.04;
        const curveX =
          Math.sin(uY * 3.6 + spec.seed) * spec.gnarlAmp +
          Math.sin(uY * 7.2 + spec.seed * 2.1) * (spec.gnarlAmp * 0.28);
        const curveZ =
          Math.cos(uY * 3.0 - spec.seed) * (spec.gnarlAmp * 0.78) +
          Math.cos(uY * 6.5 - spec.seed) * (spec.gnarlAmp * 0.22);
        tp.setXYZ(v, vx * rootFlare + curveX, vy, vz * rootFlare + curveZ);
      }
      trunkBase.computeVertexNormals();
      appendGeoTransformed(trunkCol, trunkBase, new THREE.Matrix4());
      trunkBase.dispose();

      const _bMat = new THREE.Matrix4();
      const _bPos = new THREE.Vector3();
      const _bQuat = new THREE.Quaternion();
      const _bScale = new THREE.Vector3();
      const _bEuler = new THREE.Euler();

      // Surface root spurs radiating naturally into the snowbank (high & medium detail)
      if (detail !== 'low') {
        const rootCount = detail === 'high' ? 5 : 3;
        const rootGeo = new THREE.CylinderGeometry(0.032, spec.baseRadius * 0.42, 0.78, 5);
        rootGeo.translate(0, 0.39, 0);
        rootGeo.rotateX(Math.PI * 0.5);
        for (let r = 0; r < rootCount; r++) {
          const rYaw = (r / rootCount) * Math.PI * 2 + seededRand(spec.seed + r * 19) * 0.55;
          _bPos.set(0, 0.19, 0);
          _bEuler.set(0.34 + seededRand(spec.seed + r * 11) * 0.14, rYaw, 0, 'YXZ');
          _bQuat.setFromEuler(_bEuler);
          _bScale.set(1, 0.85, 0.8 + seededRand(spec.seed + r * 23) * 0.5);
          _bMat.compose(_bPos, _bQuat, _bScale);
          appendGeoTransformed(trunkCol, rootGeo, _bMat);
        }
        rootGeo.dispose();
      }

      // Weathered dead lower branch stubs (especially Scots pine & tall Norway spruce)
      if (detail === 'high' && spec.bareStubs > 0) {
        const stubGeo = new THREE.CylinderGeometry(0.014, 0.038, 1.0, 5);
        stubGeo.translate(0, 0.5, 0);
        stubGeo.rotateX(Math.PI * 0.5);
        for (let s = 0; s < spec.bareStubs; s++) {
          const sy = spec.totalHeight * (0.14 + s * 0.058);
          const yaw = s * 2.38 + spec.seed * 1.7;
          const stubLen = 0.38 + seededRand(spec.seed + s * 13) * 0.36;
          const trOffX = Math.sin((sy / spec.totalHeight) * 3.6 + spec.seed) * spec.gnarlAmp;
          const trOffZ = Math.cos((sy / spec.totalHeight) * 3.0 - spec.seed) * (spec.gnarlAmp * 0.78);
          _bPos.set(trOffX, sy, trOffZ);
          _bEuler.set(0.16 + seededRand(spec.seed + s * 7) * 0.24, yaw, 0, 'YXZ');
          _bQuat.setFromEuler(_bEuler);
          _bScale.set(1, 1, stubLen);
          _bMat.compose(_bPos, _bQuat, _bScale);
          appendGeoTransformed(trunkCol, stubGeo, _bMat);
        }
        stubGeo.dispose();
      }

      // 2. Hierarchical Primary + Secondary Woody Branches & 3D Needle-Spray Bouquets
      const goldenAngle = 2.3999632;
      const effectiveBranchCount =
        detail === 'high'
          ? spec.branchCount
          : detail === 'med'
            ? Math.max(10, Math.round(spec.branchCount * 0.56))
            : Math.max(7, Math.round(spec.branchCount * 0.32));

      const branchSegGeo = new THREE.CylinderGeometry(0.012, 0.044, 1.0, detail === 'high' ? 6 : 4);
      branchSegGeo.translate(0, 0.5, 0);
      branchSegGeo.rotateX(Math.PI * 0.5);

      for (let i = 0; i < effectiveBranchCount; i++) {
        const u = i / Math.max(1, effectiveBranchCount - 1);
        // Natural broken/gapped whorl skipping on irregular Scots pines and old mountain conifers
        if (detail !== 'low' && spec.habit === 'scotsPine' && u < 0.45 && seededRand(spec.seed + i * 71) < 0.24) {
          continue;
        }
        if (detail === 'high' && u > 0.15 && u < 0.85 && seededRand(spec.seed + i * 83) < 0.07) {
          continue;
        }

        const by = THREE.MathUtils.lerp(
          spec.totalHeight * spec.crownStartFrac,
          spec.totalHeight * 0.94,
          u
        );
        const uTrunk = by / spec.totalHeight;
        const trunkOffX =
          Math.sin(uTrunk * 3.6 + spec.seed) * spec.gnarlAmp +
          Math.sin(uTrunk * 7.2 + spec.seed * 2.1) * (spec.gnarlAmp * 0.28);
        const trunkOffZ =
          Math.cos(uTrunk * 3.0 - spec.seed) * (spec.gnarlAmp * 0.78) +
          Math.cos(uTrunk * 6.5 - spec.seed) * (spec.gnarlAmp * 0.22);

        // Species-distinct crown silhouette envelope
        let crownProfile = 1.0 - u;
        if (spec.habit === 'norwaySpruce') {
          crownProfile = Math.pow(1.0 - u, 0.86) * (0.90 + Math.sin(u * Math.PI) * 0.18);
        } else if (spec.habit === 'blueSpruce') {
          crownProfile = Math.pow(1.0 - u, 0.74) * (0.92 + Math.sin(u * Math.PI) * 0.15);
        } else if (spec.habit === 'silverFir') {
          crownProfile = Math.pow(1.0 - u * 0.92, 0.65) * (0.86 + Math.sin(u * Math.PI * 0.85) * 0.26);
        } else if (spec.habit === 'scotsPine') {
          // Flat-topped umbrella/clustered upper crown silhouette
          crownProfile = 0.62 + Math.sin(u * Math.PI * 0.9) * 0.44 - u * 0.26;
        } else {
          crownProfile = Math.pow(1.0 - u, 0.68) * (0.76 + Math.sin(u * Math.PI) * 0.28);
        }

        const lenJitter = 0.76 + seededRand(spec.seed + i * 17) * 0.44;
        const bLen = Math.max(0.32, spec.maxBranchRadius * crownProfile * lenJitter);
        const yaw = i * goldenAngle + (seededRand(spec.seed + i * 29) - 0.5) * 0.36;
        const pitchOut =
          THREE.MathUtils.lerp(
            spec.droopBase,
            spec.habit === 'scotsPine' ? -0.44 : -0.36,
            u
          ) +
          (seededRand(spec.seed + i * 23) - 0.5) * 0.16;

        // Primary woody limb (kept in high & med LOD, omitted on tiniest far LOD twigs)
        if (detail !== 'low' || bLen > 0.65) {
          _bPos.set(trunkOffX, by, trunkOffZ);
          _bEuler.set(pitchOut, yaw, 0, 'YXZ');
          _bQuat.setFromEuler(_bEuler);
          const thick = (detail === 'high' ? 0.96 : 0.85) * (1.0 - u * 0.48);
          _bScale.set(thick, thick, bLen * 0.88);
          _bMat.compose(_bPos, _bQuat, _bScale);
          appendGeoTransformed(trunkCol, branchSegGeo, _bMat);
        }

        // Secondary diverging woody sub-branches + tip foliage clusters (High Detail)
        const dirX = Math.sin(yaw) * Math.cos(pitchOut);
        const dirY = -Math.sin(pitchOut);
        const dirZ = Math.cos(yaw) * Math.cos(pitchOut);

        if (detail === 'high' && bLen > 0.52) {
          for (const forkSide of [-1, 1]) {
            const forkDist = bLen * (0.36 + (forkSide > 0 ? 0.12 : 0));
            const fx = trunkOffX + dirX * forkDist;
            const fy = by + dirY * forkDist;
            const fz = trunkOffZ + dirZ * forkDist;
            const fYaw = yaw + forkSide * (0.42 + seededRand(spec.seed + i * 37 + forkSide) * 0.24);
            const fPitch = pitchOut + (spec.habit === 'norwaySpruce' ? 0.22 : 0.04);
            const fLen = bLen * 0.52;

            _bPos.set(fx, fy, fz);
            _bEuler.set(fPitch, fYaw, 0, 'YXZ');
            _bQuat.setFromEuler(_bEuler);
            _bScale.set(0.45 * (1 - u * 0.4), 0.45 * (1 - u * 0.4), fLen * 0.82);
            _bMat.compose(_bPos, _bQuat, _bScale);
            appendGeoTransformed(trunkCol, branchSegGeo, _bMat);

            // Foliage cluster anchored on each forked secondary twig
            _bPos.set(fx, fy, fz);
            _bEuler.set(
              fPitch + Math.PI * 0.5 + (spec.habit === 'norwaySpruce' ? 0.18 : 0.04),
              fYaw,
              forkSide * 0.34,
              'YXZ'
            );
            _bQuat.setFromEuler(_bEuler);
            _bScale.set(fLen * 1.12, fLen * 1.08, 1.0);
            _bMat.compose(_bPos, _bQuat, _bScale);
            appendGeoTransformed(foliageCol, sprayCardTmpl, _bMat);
          }
        }

        // Main bough needle-spray cluster bouquet
        const sprayAnchorDist = bLen * (detail === 'low' ? 0.14 : 0.24);
        const ax = trunkOffX + dirX * sprayAnchorDist;
        const ay = by + dirY * sprayAnchorDist;
        const az = trunkOffZ + dirZ * sprayAnchorDist;
        const sprayLen = bLen * (detail === 'low' ? 1.18 : 0.94);
        const sprayWid = bLen * (detail === 'low' ? 1.24 : 0.98);

        const mountCard = (yawOff: number, pitchOff: number, rollOff: number, wScale: number, lScale: number) => {
          _bPos.set(ax, ay, az);
          _bEuler.set(pitchOut + Math.PI * 0.5 + pitchOff, yaw + yawOff, rollOff, 'YXZ');
          _bQuat.setFromEuler(_bEuler);
          _bScale.set(sprayWid * wScale, sprayLen * lScale, 1.0);
          _bMat.compose(_bPos, _bQuat, _bScale);
          appendGeoTransformed(foliageCol, sprayCardTmpl, _bMat);
        };

        // Main sweeping bough + cross-planes for 3D botanical silhouette from every camera angle
        const droopBoost = spec.habit === 'norwaySpruce' ? 0.14 : 0.04;
        mountCard(0, droopBoost, (seededRand(spec.seed + i * 31) - 0.5) * 0.24, 1.06, 1.06);
        mountCard(0.22, -0.05, 0.64, 0.88, 0.94);
        if (detail !== 'low') {
          mountCard(-0.22, -0.05, -0.64, 0.88, 0.94);
        }
        // Norway spruce extra pendulous side curtains hanging off horizontal boughs
        if (detail === 'high' && spec.habit === 'norwaySpruce' && i % 2 === 0 && u < 0.82) {
          _bPos.set(trunkOffX + dirX * bLen * 0.58, by + dirY * bLen * 0.58 - 0.04, trunkOffZ + dirZ * bLen * 0.58);
          _bEuler.set(Math.PI * 0.94, yaw + 0.3, 0.15, 'YXZ');
          _bQuat.setFromEuler(_bEuler);
          _bScale.set(bLen * 0.56, bLen * 0.58, 1.0);
          _bMat.compose(_bPos, _bQuat, _bScale);
          appendGeoTransformed(foliageCol, sprayCardTmpl, _bMat);
        }

        // Natural irregular branch snow pillow (higher retention on upper/exposed shelves, bare sheltered undersides)
        const branchSnowChance = spec.snowLoad * (0.68 + u * 0.36);
        if (
          (detail !== 'low' || i % 2 === 0) &&
          seededRand(spec.seed + i * 41) < branchSnowChance
        ) {
          const snowDist = bLen * (0.20 + seededRand(spec.seed + i * 47) * 0.14);
          const sx = trunkOffX + dirX * snowDist;
          const sy = by + dirY * snowDist + 0.042;
          const sz = trunkOffZ + dirZ * snowDist;
          _bPos.set(sx, sy, sz);
          _bEuler.set(pitchOut + 0.08, yaw + (seededRand(spec.seed + i * 51) - 0.5) * 0.2, (seededRand(spec.seed + i * 43) - 0.5) * 0.18, 'YXZ');
          _bQuat.setFromEuler(_bEuler);
          const padW = sprayWid * (0.52 + seededRand(spec.seed + i * 53) * 0.30);
          const padL = bLen * (0.56 + seededRand(spec.seed + i * 57) * 0.26);
          _bScale.set(padW, 0.72 + seededRand(spec.seed + i * 61) * 0.45, padL);
          _bMat.compose(_bPos, _bQuat, _bScale);
          appendGeoTransformed(snowCol, snowPadTmpl, _bMat);
        }
      }

      branchSegGeo.dispose();

      // 3. Feathered Crown Leader Apex Tip (6 upright angled needle sprays)
      const apexX =
        Math.sin(3.6 + spec.seed) * spec.gnarlAmp +
        Math.sin(7.2 + spec.seed * 2.1) * (spec.gnarlAmp * 0.28);
      const apexZ =
        Math.cos(3.0 - spec.seed) * (spec.gnarlAmp * 0.78) +
        Math.cos(6.5 - spec.seed) * (spec.gnarlAmp * 0.22);
      const apexCards = detail === 'high' ? 6 : 4;
      for (let k = 0; k < apexCards; k++) {
        _bPos.set(apexX, spec.totalHeight - 0.56, apexZ);
        _bEuler.set(0.24, k * ((Math.PI * 2) / apexCards) + spec.seed, 0.12, 'YXZ');
        _bQuat.setFromEuler(_bEuler);
        _bScale.set(0.48, 0.88, 1.0);
        _bMat.compose(_bPos, _bQuat, _bScale);
        appendGeoTransformed(foliageCol, sprayCardTmpl, _bMat);
      }

      return {
        trunkGeo: finalizeCollector(trunkCol),
        foliageGeo: finalizeCollector(foliageCol),
        snowCapGeo: finalizeCollector(snowCol),
      };
    };

    return {
      high: buildSingleLod('high'),
      med: buildSingleLod('med'),
      low: buildSingleLod('low'),
    };
  };

  // 8 Distinct Conifer Archetypes across 5 Botanical Alpine Species
  const norwaySpruceA = buildSkeletalConiferArchetype({
    habit: 'norwaySpruce',
    seed: 2.1,
    totalHeight: 6.4,
    baseRadius: 0.25,
    crownStartFrac: 0.15,
    maxBranchRadius: 1.48,
    branchCount: softwareGl ? 20 : 34,
    droopBase: 0.28,
    gnarlAmp: 0.045,
    snowLoad: 0.76,
    bareStubs: 2,
  });
  const norwaySpruceB = buildSkeletalConiferArchetype({
    habit: 'norwaySpruce',
    seed: 6.4,
    totalHeight: 5.9,
    baseRadius: 0.23,
    crownStartFrac: 0.18,
    maxBranchRadius: 1.32,
    branchCount: softwareGl ? 18 : 30,
    droopBase: 0.32,
    gnarlAmp: 0.06,
    snowLoad: 0.64,
    bareStubs: 3,
  });

  const blueSpruceA = buildSkeletalConiferArchetype({
    habit: 'blueSpruce',
    seed: 8.7,
    totalHeight: 5.7,
    baseRadius: 0.24,
    crownStartFrac: 0.14,
    maxBranchRadius: 1.42,
    branchCount: softwareGl ? 20 : 32,
    droopBase: 0.16,
    gnarlAmp: 0.04,
    snowLoad: 0.72,
    bareStubs: 1,
  });
  const blueSpruceB = buildSkeletalConiferArchetype({
    habit: 'blueSpruce',
    seed: 13.2,
    totalHeight: 5.2,
    baseRadius: 0.22,
    crownStartFrac: 0.17,
    maxBranchRadius: 1.28,
    branchCount: softwareGl ? 18 : 28,
    droopBase: 0.12,
    gnarlAmp: 0.05,
    snowLoad: 0.56,
    bareStubs: 2,
  });

  const silverFirA = buildSkeletalConiferArchetype({
    habit: 'silverFir',
    seed: 4.3,
    totalHeight: 5.8,
    baseRadius: 0.26,
    crownStartFrac: 0.16,
    maxBranchRadius: 1.62,
    branchCount: softwareGl ? 20 : 34,
    droopBase: 0.20,
    gnarlAmp: 0.05,
    snowLoad: 0.84,
    bareStubs: 2,
  });
  const silverFirB = buildSkeletalConiferArchetype({
    habit: 'silverFir',
    seed: 15.9,
    totalHeight: 5.3,
    baseRadius: 0.24,
    crownStartFrac: 0.21,
    maxBranchRadius: 1.48,
    branchCount: softwareGl ? 18 : 28,
    droopBase: 0.18,
    gnarlAmp: 0.075,
    snowLoad: 0.68,
    bareStubs: 2,
  });

  const scotsPineArch = buildSkeletalConiferArchetype({
    habit: 'scotsPine',
    seed: 1.7,
    totalHeight: 6.3,
    baseRadius: 0.29,
    crownStartFrac: 0.44,
    maxBranchRadius: 1.64,
    branchCount: softwareGl ? 18 : 26,
    droopBase: 0.12,
    gnarlAmp: 0.14,
    snowLoad: 0.64,
    bareStubs: 5,
  });

  const ridgePineArch = buildSkeletalConiferArchetype({
    habit: 'ridgePine',
    seed: 11.4,
    totalHeight: 4.8,
    baseRadius: 0.25,
    crownStartFrac: 0.34,
    maxBranchRadius: 1.52,
    branchCount: softwareGl ? 14 : 22,
    droopBase: 0.06,
    gnarlAmp: 0.26,
    snowLoad: 0.54,
    bareStubs: 4,
  });

  sprayCardTmpl.dispose();
  snowPadTmpl.dispose();

  const isTreeClear = (x: number, z: number): boolean => {
    const px = pathCenterXAtZ(z);
    const distFromPath = Math.abs(x - px);
    if (distFromPath < 6.4) return false;
    if (z < -13.5 && z > -34.5 && distFromPath < 12.2) return false; // Ice Cave corridor
    if (z < -61.5 && z > -79.5 && distFromPath < 8.6) return false; // Services Ice Bridge & Pavilion
    if (z < -88.0 && z > -112.5 && distFromPath < 12.0) return false; // Grand Exhibition & Cinema wings
    if (z < -160.0 && distFromPath < 10.2) return false; // Northern Beacon Summit
    if (riverChannelFactor(x, z) > 0.08) return false; // Never inside flowing river or lake
    // Keep gentle sightlines at deer, fox & wolf clearings
    if (Math.hypot(x - (pathCenterXAtZ(-15.5) - 7.8), z + 15.5) < 3.4) return false;
    if (Math.hypot(x - (pathCenterXAtZ(-42.5) - 13.5), z + 42.5) < 3.8) return false;
    if (Math.hypot(x - (pathCenterXAtZ(-57.0) + 8.8), z + 57.0) < 3.4) return false;
    if (Math.hypot(x - (pathCenterXAtZ(-94.0) - 13.8), z + 94.0) < 3.8) return false;
    if (Math.hypot(x - (pathCenterXAtZ(-132.5) + 17.5), z + 132.5) < 4.4) return false;
    return true;
  };

  interface TreePlacementRecord {
    x: number;
    y: number;
    z: number;
    sXZ: number;
    sY: number;
    rotY: number;
    leanX: number;
    leanZ: number;
    tint: THREE.Color;
    snowScaleXZ: number;
    snowScaleY: number;
    hasSnow: boolean;
  }

  // Spatial forest zones along Z for smooth THREE.LOD switching + frustum culling
  const forestZones = [
    { zMin: -10, zMax: 28, centerZ: 9 },
    { zMin: -48, zMax: -10, centerZ: -29 },
    { zMin: -86, zMax: -48, centerZ: -67 },
    { zMin: -124, zMax: -86, centerZ: -105 },
    { zMin: -162, zMax: -124, centerZ: -143 },
    { zMin: -206, zMax: -162, centerZ: -184 },
  ];

  const buildForestSpecies = (
    count: number,
    seedOffset: number,
    arch: ConiferArchetype,
    trunkMat: THREE.MeshStandardMaterial,
    foliageMat: THREE.MeshStandardMaterial,
    tintBase: THREE.Color,
    scaleRange: [number, number],
    allowMountainSlopes: boolean,
    heroSpots: { x: number; z: number; scale: number; rotY: number }[] = []
  ) => {
    const placements: TreePlacementRecord[] = [];
    const pushPlacement = (
      x: number,
      y: number,
      z: number,
      sXZ: number,
      sY: number,
      rotY: number,
      leanX: number,
      leanZ: number,
      tint: THREE.Color,
      seedVal: number,
      addObstacle: boolean
    ) => {
      const snowRand = seededRand(seedVal * 79 + 13);
      const hasSnow = snowRand > 0.11;
      const snowScaleXZ = 0.72 + seededRand(seedVal * 83 + 5) * 0.44;
      const snowScaleY = 0.52 + seededRand(seedVal * 89 + 7) * 0.68;
      placements.push({
        x,
        y,
        z,
        sXZ,
        sY,
        rotY,
        leanX,
        leanZ,
        tint,
        snowScaleXZ,
        snowScaleY,
        hasSnow,
      });
      if (addObstacle) {
        obstacles.push({ x, z, radius: 0.44 * sXZ });
      }
    };

    for (let h = 0; h < heroSpots.length; h++) {
      const hs = heroSpots[h];
      const y = terrainHeightAt(hs.x, hs.z) - 0.16;
      pushPlacement(
        hs.x,
        y,
        hs.z,
        hs.scale,
        hs.scale * 1.04,
        hs.rotY,
        0.015,
        -0.015,
        tintBase.clone(),
        seedOffset + h * 17,
        true
      );
    }

    const attempts = count * 3;
    for (let i = 0; i < attempts && placements.length < count + heroSpots.length; i++) {
      const idx = i + seedOffset;
      const z = THREE.MathUtils.lerp(24, -200, seededRand(idx * 23 + 7));
      const side = idx % 2 === 0 ? -1 : 1;
      const groveBias = seededRand(idx * 31 + 13);

      // Irregular forest edge + slope-climbing alpine groves
      const dist = allowMountainSlopes && groveBias > 0.58
        ? 16.5 + seededRand(idx * 43 + 17) * 26.0
        : groveBias < 0.34
          ? 6.7 + seededRand(idx * 41 + 9) * 8.6
          : 13.8 + seededRand(idx * 43 + 17) * 18.0;

      const x = pathCenterXAtZ(z) + side * dist;
      if (!isTreeClear(x, z)) continue;

      // Natural organic grove density clumps + open meadow clearings via fbm2D
      const groveDensity = fbm2D(x * 0.042 + 2.1, z * 0.042 - 1.4);
      if (groveDensity < 0.30 && dist < 20.0) continue;

      const valH = terrainHeightAt(x, z);
      const slopeH = allowMountainSlopes ? cliffElevationAt(x, z) : valH;
      const y = Math.max(valH, slopeH) - 0.18;

      // Never plant trees on sheer vertical granite rock cliffs
      if (allowMountainSlopes && slopeH > valH + 0.5) {
        const slopeDx = (cliffElevationAt(x + 1.4, z) - cliffElevationAt(x - 1.4, z)) / 2.8;
        const slopeDz = (cliffElevationAt(x, z + 1.4) - cliffElevationAt(x, z - 1.4)) / 2.8;
        if (Math.hypot(slopeDx, slopeDz) > 0.88) continue;
      }

      // Natural mix of young saplings (0.48..0.78), mid-growth, and tall mature pines
      const ageRoll = seededRand(idx * 29);
      const sXZ =
        ageRoll < 0.22
          ? THREE.MathUtils.lerp(scaleRange[0] * 0.56, scaleRange[0] * 0.92, seededRand(idx * 37))
          : THREE.MathUtils.lerp(scaleRange[0], scaleRange[1], ageRoll);
      const sY = sXZ * (0.88 + seededRand(idx * 37) * 0.38);

      const tint = tintBase.clone();
      tint.offsetHSL(
        (seededRand(idx * 59) - 0.5) * 0.04,
        (seededRand(idx * 61) - 0.5) * 0.09,
        (seededRand(idx * 67) - 0.5) * 0.12
      );

      pushPlacement(
        x,
        y,
        z,
        sXZ,
        sY,
        seededRand(idx * 19) * Math.PI * 2,
        (seededRand(idx * 11) - 0.5) * 0.075,
        (seededRand(idx * 13) - 0.5) * 0.075,
        tint,
        idx,
        dist < 22.0
      );

      // Occasional clustered sapling growing organically near mature tree
      if (ageRoll > 0.68 && placements.length < count + heroSpots.length && !softwareGl) {
        const sapAng = seededRand(idx * 97) * Math.PI * 2;
        const sapDist = 1.65 + seededRand(idx * 101) * 1.4;
        const sx = x + Math.cos(sapAng) * sapDist;
        const sz = z + Math.sin(sapAng) * sapDist;
        if (isTreeClear(sx, sz)) {
          const syVal = terrainHeightAt(sx, sz);
          const sySlope = allowMountainSlopes ? cliffElevationAt(sx, sz) : syVal;
          let steepCliff = false;
          if (allowMountainSlopes && sySlope > syVal + 0.5) {
            const sDx = (cliffElevationAt(sx + 1.4, sz) - cliffElevationAt(sx - 1.4, sz)) / 2.8;
            const sDz = (cliffElevationAt(sx, sz + 1.4) - cliffElevationAt(sx, sz - 1.4)) / 2.8;
            if (Math.hypot(sDx, sDz) > 0.88) steepCliff = true;
          }
          if (!steepCliff) {
            const sy = Math.max(syVal, sySlope) - 0.15;
            const sapScale = THREE.MathUtils.lerp(0.45, 0.72, seededRand(idx * 103));
            const sapTint = tint.clone().offsetHSL(0.005, 0.02, 0.03);
            pushPlacement(
              sx,
              sy,
              sz,
              sapScale,
              sapScale * 1.08,
              seededRand(idx * 107) * Math.PI * 2,
              (seededRand(idx * 109) - 0.5) * 0.05,
              (seededRand(idx * 113) - 0.5) * 0.05,
              sapTint,
              idx + 5000,
              Math.abs(sx - pathCenterXAtZ(sz)) < 22.0
            );
          }
        }
      }
    }

    if (placements.length === 0) return;

    // Bin trees into spatial Z-zones wrapped in THREE.LOD for high close-up fidelity & 60 FPS culling
    for (let zi = 0; zi < forestZones.length; zi++) {
      const zone = forestZones[zi];
      const zoneTrees = placements.filter(
        (p) => p.z >= zone.zMin && (zi === 0 ? p.z <= zone.zMax : p.z < zone.zMax)
      );
      if (zoneTrees.length === 0) continue;

      const zoneCenterX = pathCenterXAtZ(zone.centerZ);
      const lod = new THREE.LOD();
      lod.position.set(zoneCenterX, 0, zone.centerZ);

      const populateLodGroup = (
        tier: ConiferLodTier,
        castShadowFlag: boolean,
        receiveShadowFlag: boolean
      ) => {
        const grp = new THREE.Group();
        grp.position.set(-zoneCenterX, 0, -zone.centerZ);

        const nTrees = zoneTrees.length;
        const snowTrees = zoneTrees.filter((t) => t.hasSnow);
        const tInst = new THREE.InstancedMesh(tier.trunkGeo, trunkMat, nTrees);
        const bInst = new THREE.InstancedMesh(tier.foliageGeo, foliageMat, nTrees);
        tInst.castShadow = castShadowFlag;
        tInst.receiveShadow = receiveShadowFlag;
        bInst.castShadow = castShadowFlag;

        for (let i = 0; i < nTrees; i++) {
          const p = zoneTrees[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(p.leanX, p.rotY, p.leanZ);
          dummy.scale.set(p.sXZ, p.sY, p.sXZ);
          dummy.updateMatrix();
          tInst.setMatrixAt(i, dummy.matrix);
          bInst.setMatrixAt(i, dummy.matrix);
          bInst.setColorAt(i, p.tint);
        }
        tInst.instanceMatrix.needsUpdate = true;
        bInst.instanceMatrix.needsUpdate = true;
        if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
        tInst.computeBoundingSphere();
        bInst.computeBoundingSphere();
        grp.add(tInst, bInst);

        if (snowTrees.length > 0) {
          const cInst = new THREE.InstancedMesh(tier.snowCapGeo, mats.pineSnowCap, snowTrees.length);
          cInst.receiveShadow = receiveShadowFlag;
          for (let i = 0; i < snowTrees.length; i++) {
            const p = snowTrees[i];
            dummy.position.set(p.x, p.y, p.z);
            dummy.rotation.set(p.leanX, p.rotY, p.leanZ);
            dummy.scale.set(p.sXZ * p.snowScaleXZ, p.sY * p.snowScaleY, p.sXZ * p.snowScaleXZ);
            dummy.updateMatrix();
            cInst.setMatrixAt(i, dummy.matrix);
          }
          cInst.instanceMatrix.needsUpdate = true;
          cInst.computeBoundingSphere();
          grp.add(cInst);
        }
        return grp;
      };

      const gHigh = populateLodGroup(arch.high, !softwareGl, !softwareGl);
      const gMed = populateLodGroup(arch.med, false, false);
      const gLow = populateLodGroup(arch.low, false, false);

      lod.addLevel(gHigh, 0);
      lod.addLevel(gMed, 52);
      lod.addLevel(gLow, 108);
      root.add(lod);
    }
  };

  // Curated close-up hero specimens + natural mixed-species mountain conifer forest
  buildForestSpecies(
    46,
    100,
    norwaySpruceA,
    mats.pineTrunk,
    mats.spruceFoliage,
    new THREE.Color(0xf2f5ef),
    [0.82, 1.46],
    true,
    [
      { x: pathCenterXAtZ(-38.5) - 17.5, z: -38.5, scale: 1.34, rotY: 0.5 },
      { x: pathCenterXAtZ(-121.0) + 14.5, z: -121.0, scale: 1.24, rotY: 2.6 },
    ]
  );
  buildForestSpecies(
    36,
    260,
    norwaySpruceB,
    mats.pineTrunk,
    mats.spruceFoliage,
    new THREE.Color(0xeef2ec),
    [0.78, 1.38],
    true
  );

  buildForestSpecies(
    32,
    420,
    blueSpruceA,
    mats.pineTrunk,
    mats.blueSpruceFoliage,
    new THREE.Color(0xf1f5f6),
    [0.78, 1.36],
    true,
    [{ x: pathCenterXAtZ(-37.2) + 9.4, z: -37.2, scale: 1.18, rotY: 1.9 }]
  );
  buildForestSpecies(
    26,
    560,
    blueSpruceB,
    mats.pineTrunk,
    mats.blueSpruceFoliage,
    new THREE.Color(0xedf2f4),
    [0.74, 1.28],
    false
  );

  buildForestSpecies(
    44,
    720,
    silverFirA,
    mats.pineTrunk,
    mats.firFoliage,
    new THREE.Color(0xf0f4ee),
    [0.80, 1.40],
    true,
    [
      { x: pathCenterXAtZ(8.0) + 7.2, z: 8.0, scale: 1.20, rotY: 1.4 },
      { x: pathCenterXAtZ(-5.5) + 7.8, z: -5.5, scale: 1.18, rotY: 3.1 },
    ]
  );
  buildForestSpecies(
    34,
    880,
    silverFirB,
    mats.pineTrunk,
    mats.firFoliage,
    new THREE.Color(0xecf1eb),
    [0.76, 1.32],
    false
  );

  buildForestSpecies(
    52,
    1040,
    scotsPineArch,
    mats.scotsPineTrunk,
    mats.pineFoliage,
    new THREE.Color(0xf4f6f0),
    [0.86, 1.50],
    true,
    [
      { x: pathCenterXAtZ(11.5) - 14.2, z: 11.5, scale: 1.28, rotY: 0.8 },
      { x: pathCenterXAtZ(-47.0) - 10.6, z: -47.0, scale: 1.30, rotY: 2.1 },
    ]
  );

  buildForestSpecies(
    38,
    1300,
    ridgePineArch,
    mats.pineTrunk,
    mats.pineFoliage,
    new THREE.Color(0xeef1ea),
    [0.82, 1.38],
    true
  );

  // =========================================================================
  // 6. ALPINE SCRUB & SNOW-DUSTED RIVER/VALLEY BOULDERS
  // =========================================================================
  const shrubCount = 86;
  const shrubGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
  shrubGeo.translate(0, 0.16, 0);
  const shrubInst = new THREE.InstancedMesh(shrubGeo, mats.alpineShrub, shrubCount);
  for (let i = 0; i < shrubCount; i++) {
    const z = THREE.MathUtils.lerp(22, -182, seededRand(i * 37 + 11));
    const nearRiver = i % 3 === 0;
    const x = nearRiver
      ? riverCenterXAtZ(z) + (i % 2 === 0 ? -1 : 1) * (2.65 + seededRand(i * 19) * 1.4)
      : pathCenterXAtZ(z) + (i % 2 === 0 ? -1 : 1) * (4.2 + seededRand(i * 29) * 14.0);
    const y = terrainHeightAt(x, z) - 0.05;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, seededRand(i * 17) * Math.PI * 2, 0);
    const sc = 0.7 + seededRand(i * 41) * 1.25;
    dummy.scale.set(sc * 1.25, sc * 0.85, sc);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
  }
  shrubInst.instanceMatrix.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  root.add(shrubInst);

  const boulderCount = 96;
  const boulderGeo = trackGeo(new THREE.IcosahedronGeometry(0.95, softwareGl ? 1 : 2));
  const bPos = boulderGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < bPos.count; k++) {
    const bx = bPos.getX(k);
    const by = bPos.getY(k);
    const bz = bPos.getZ(k);
    const cleavage = 0.78 + valueNoise2D(bx * 1.4 + by * 0.8, bz * 1.4 - by * 0.6) * 0.42;
    bPos.setXYZ(k, bx * cleavage, by * (0.64 + cleavage * 0.24), bz * cleavage);
  }
  boulderGeo.computeVertexNormals();
  boulderGeo.computeBoundingSphere();

  const boulderInst = new THREE.InstancedMesh(boulderGeo, mats.graniteRock, boulderCount);
  boulderInst.receiveShadow = !softwareGl;
  boulderInst.castShadow = !softwareGl;
  for (let i = 0; i < boulderCount; i++) {
    const z = THREE.MathUtils.lerp(24, -186, seededRand(i * 19 + 3));
    const isRiverRock = i % 4 === 0;
    const x = isRiverRock
      ? riverCenterXAtZ(z) + (seededRand(i * 47) - 0.5) * 4.4
      : pathCenterXAtZ(z) + (i % 2 === 0 ? -1 : 1) * (4.1 + seededRand(i * 23 + 7) * 18.0);
    const y = terrainHeightAt(x, z) - 0.16;

    dummy.position.set(x, y, z);
    dummy.rotation.set(
      seededRand(i * 11) * 0.4,
      seededRand(i * 13) * Math.PI * 2,
      seededRand(i * 29) * 0.4
    );
    const bs = isRiverRock ? 0.38 + seededRand(i * 31) * 0.65 : 0.55 + seededRand(i * 31) * 1.45;
    dummy.scale.set(bs * 1.2, bs * 0.72, bs);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(i, dummy.matrix);
    const bTone = 0.74 + seededRand(i * 59) * 0.30;
    boulderInst.setColorAt(i, cTmp.setRGB(bTone * 0.96, bTone, bTone * 1.04));
    if (!isRiverRock) {
      obstacles.push({ x, z, radius: bs * 0.9 });
    }
  }
  boulderInst.instanceMatrix.needsUpdate = true;
  if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  root.add(boulderInst);

  // Fallen weathered timber deadfall logs with snow caps resting in conifer margins
  const deadfallCount = softwareGl ? 12 : 22;
  const deadfallLogGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 3.6, 7));
  deadfallLogGeo.rotateZ(Math.PI * 0.5);
  const deadfallSnowGeo = trackGeo(new THREE.BoxGeometry(3.0, 0.12, 0.24));
  deadfallSnowGeo.translate(0, 0.16, 0);
  const deadfallLogInst = new THREE.InstancedMesh(deadfallLogGeo, mats.pineTrunk, deadfallCount);
  const deadfallSnowInst = new THREE.InstancedMesh(deadfallSnowGeo, mats.pineSnowCap, deadfallCount);
  deadfallLogInst.castShadow = !softwareGl;
  deadfallSnowInst.receiveShadow = !softwareGl;
  let dfPlaced = 0;
  for (let i = 0; i < deadfallCount * 3 && dfPlaced < deadfallCount; i++) {
    const z = THREE.MathUtils.lerp(18, -178, seededRand(i * 53 + 9));
    const side = i % 2 === 0 ? -1 : 1;
    const x = pathCenterXAtZ(z) + side * (7.2 + seededRand(i * 41 + 3) * 14.5);
    if (!isTreeClear(x, z)) continue;
    const y = terrainHeightAt(x, z) + 0.06;
    dummy.position.set(x, y, z);
    dummy.rotation.set(
      (seededRand(i * 13) - 0.5) * 0.08,
      seededRand(i * 29) * Math.PI,
      (seededRand(i * 19) - 0.5) * 0.12
    );
    const lScale = 0.72 + seededRand(i * 37) * 0.58;
    dummy.scale.set(lScale, lScale * 0.85, lScale * 0.85);
    dummy.updateMatrix();
    deadfallLogInst.setMatrixAt(dfPlaced, dummy.matrix);
    deadfallSnowInst.setMatrixAt(dfPlaced, dummy.matrix);
    dfPlaced++;
  }
  deadfallLogInst.count = dfPlaced;
  deadfallSnowInst.count = dfPlaced;
  deadfallLogInst.instanceMatrix.needsUpdate = true;
  deadfallSnowInst.instanceMatrix.needsUpdate = true;
  deadfallLogInst.computeBoundingSphere();
  deadfallSnowInst.computeBoundingSphere();
  root.add(deadfallLogInst, deadfallSnowInst);

  // =========================================================================
  // 7. SCULPTED ICE BRIDGE OVER GLACIAL CREVASSE & RIVER (z = -63..-77)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  const bridgeZ = -70.0;
  const bridgeX = pathCenterXAtZ(bridgeZ);
  bridgeGroup.position.set(bridgeX, -1.82, bridgeZ);
  root.add(bridgeGroup);

  const bridgeSpanLen = 14.5;
  const deckGeo = trackGeo(new THREE.BoxGeometry(5.6, 0.38, bridgeSpanLen));
  const dPos = deckGeo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < dPos.count; k++) {
    const dz = dPos.getZ(k);
    const normZ = dz / (bridgeSpanLen * 0.5);
    const archCrown = (1 - normZ * normZ) * 0.66;
    dPos.setY(k, dPos.getY(k) + archCrown);
  }
  deckGeo.computeVertexNormals();
  const deckMesh = new THREE.Mesh(deckGeo, mats.frozenPathway);
  deckMesh.position.y = 0.08;
  deckMesh.receiveShadow = !softwareGl;
  bridgeGroup.add(deckMesh);

  const underRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.6, -bridgeSpanLen * 0.48),
    new THREE.Vector3(0, 0.1, -bridgeSpanLen * 0.24),
    new THREE.Vector3(0, 0.58, 0),
    new THREE.Vector3(0, 0.1, bridgeSpanLen * 0.24),
    new THREE.Vector3(0, -1.6, bridgeSpanLen * 0.48),
  ]);
  const underRibGeo = trackGeo(new THREE.TubeGeometry(underRibCurve, 24, 0.28, 7, false));
  const ribLeft = new THREE.Mesh(underRibGeo, mats.clearIce);
  ribLeft.position.x = -2.25;
  const ribRight = new THREE.Mesh(underRibGeo, mats.clearIce);
  ribRight.position.x = 2.25;
  bridgeGroup.add(ribLeft, ribRight);

  const postGeo = trackGeo(new THREE.BoxGeometry(0.14, 1.15, 0.14));
  const glassPaneGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.85, 2.7));
  for (let s = -2; s <= 2; s++) {
    const zOff = s * 2.85;
    const normZ = zOff / (bridgeSpanLen * 0.5);
    const crownY = (1 - normZ * normZ) * 0.66 + 0.62;
    for (const sideSign of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, mats.silverTrim);
      post.position.set(sideSign * 2.68, crownY, zOff);
      bridgeGroup.add(post);

      if (s < 2) {
        const nextNormZ = ((s + 0.5) * 2.85) / (bridgeSpanLen * 0.5);
        const midCrownY = (1 - nextNormZ * nextNormZ) * 0.66 + 0.6;
        const pane = new THREE.Mesh(glassPaneGeo, mats.frostedGlass);
        pane.position.set(sideSign * 2.68, midCrownY, zOff + 1.425);
        bridgeGroup.add(pane);
      }
    }
  }

  // =========================================================================
  // 8. ARCHITECTURAL TRAIL LANTERN BOLLARDS
  // =========================================================================
  const bollardCount = 28;
  const bollardStandGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 0.85, 6));
  bollardStandGeo.translate(0, 0.42, 0);
  const bollardGlassGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 6));
  bollardGlassGeo.translate(0, 0.94, 0);
  const bollardCapGeo = trackGeo(new THREE.ConeGeometry(0.15, 0.14, 6));
  bollardCapGeo.translate(0, 1.12, 0);

  const bollardStandInst = new THREE.InstancedMesh(bollardStandGeo, mats.darkArcticSteel, bollardCount);
  const bollardGlassInst = new THREE.InstancedMesh(bollardGlassGeo, mats.lanternWarm, bollardCount);
  const bollardCapInst = new THREE.InstancedMesh(bollardCapGeo, mats.silverTrim, bollardCount);

  for (let i = 0; i < bollardCount; i++) {
    const bz = THREE.MathUtils.lerp(18, -172, i / (bollardCount - 1));
    const side = i % 2 === 0 ? -1 : 1;
    const bx = pathCenterXAtZ(bz) + side * 2.92;
    const by = -1.82;

    dummy.position.set(bx, by, bz);
    dummy.rotation.set(0, seededRand(i * 7) * Math.PI, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();

    bollardStandInst.setMatrixAt(i, dummy.matrix);
    bollardGlassInst.setMatrixAt(i, dummy.matrix);
    bollardCapInst.setMatrixAt(i, dummy.matrix);
  }
  bollardStandInst.instanceMatrix.needsUpdate = true;
  bollardGlassInst.instanceMatrix.needsUpdate = true;
  bollardCapInst.instanceMatrix.needsUpdate = true;
  bollardStandInst.computeBoundingSphere();
  bollardGlassInst.computeBoundingSphere();
  bollardCapInst.computeBoundingSphere();
  root.add(bollardStandInst, bollardGlassInst, bollardCapInst);

  // =========================================================================
  // 8B. ALPINE CEDAR TIMBER OBSERVATION DECKS & LAKESIDE PIER
  // =========================================================================
  const buildTimberDeck = (
    dx: number,
    dz: number,
    width: number,
    depth: number,
    rotY: number,
    yBase: number
  ) => {
    const deckGrp = new THREE.Group();
    deckGrp.position.set(dx, yBase, dz);
    deckGrp.rotation.y = rotY;
    root.add(deckGrp);

    // Timber plank platform + chamfered steel trim
    const plankDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, 0.16, depth)),
      mats.timberWood
    );
    plankDeck.position.y = 0.56;
    plankDeck.receiveShadow = !softwareGl;
    plankDeck.castShadow = !softwareGl;
    deckGrp.add(plankDeck);

    const frameBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.14, 0.14, depth + 0.14)),
      mats.darkArcticSteel
    );
    frameBeam.position.y = 0.44;
    deckGrp.add(frameBeam);

    // Support pilings grounded deep into snowbank/lakebed
    const pileGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.85, 6));
    const hx = width * 0.44;
    const hz = depth * 0.44;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pile = new THREE.Mesh(pileGeo, mats.timberWood);
        pile.position.set(sx * hx, -0.35, sz * hz);
        deckGrp.add(pile);

        const railPost = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.1, 0.88, 0.1)),
          mats.timberWood
        );
        railPost.position.set(sx * hx, 1.02, sz * hz);
        deckGrp.add(railPost);
      }
    }

    // Perimeter top rails + snow frost lip along outer beam
    const frontRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.1, 0.08, 0.08)),
      mats.silverTrim
    );
    frontRail.position.set(0, 1.42, hz);
    const sideRailL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.08, depth - 0.1)),
      mats.timberWood
    );
    sideRailL.position.set(-hx, 1.42, 0);
    const sideRailR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.08, depth - 0.1)),
      mats.timberWood
    );
    sideRailR.position.set(hx, 1.42, 0);
    deckGrp.add(frontRail, sideRailL, sideRailR);

    // Light snow dusting resting along railing top
    const railSnow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width * 0.65, 0.06, 0.1)),
      mats.pineSnowCap
    );
    railSnow.position.set(0, 1.48, hz);
    deckGrp.add(railSnow);
  };

  // Waterfall #1 meadow overlook (left trail margin overlooking river cascade)
  buildTimberDeck(pathCenterXAtZ(-10.5) - 5.2, -10.5, 3.2, 4.4, -0.52, -1.86);
  // Alpine Tarn Lake wooden pier & viewing balcony (right valley edge)
  buildTimberDeck(pathCenterXAtZ(-136) + 7.2, -136.0, 3.8, 5.2, 0.34, -2.02);
  // Northern Valley Mountain Overlook terrace beside Contact Beacon Sanctuary
  buildTimberDeck(pathCenterXAtZ(-168.5) + 6.4, -168.5, 3.4, 4.2, -0.45, -1.86);

  // =========================================================================
  // 9. LAYERED VOLUMETRIC MOVING MOUNTAIN CLOUDS (3 ALTITUDE STRATA)
  // =========================================================================
  const cloudPuffGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const cloudBrightMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.cloudPuffTexture,
      color: 0xdde3e9,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    })
  );
  const cloudShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.cloudPuffTexture,
      color: 0x8e9ba8,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );

  const cloudBanks: CloudBankRecord[] = [];
  const totalCloudBanks = softwareGl ? 20 : 34;

  for (let i = 0; i < totalCloudBanks; i++) {
    const tier = i % 3; // 0 = valley shoulder drift, 1 = mid mountain peaks, 2 = high distant sky deck
    const bankGrp = new THREE.Group();
    const baseY =
      tier === 0
        ? 11.5 + seededRand(i * 19) * 5.0
        : tier === 1
          ? 22.0 + seededRand(i * 23) * 8.5
          : 35.0 + seededRand(i * 29) * 14.0;
    const baseZ =
      tier === 0
        ? THREE.MathUtils.lerp(-22, -172, seededRand(i * 31))
        : tier === 1
          ? THREE.MathUtils.lerp(-40, -215, seededRand(i * 37))
          : THREE.MathUtils.lerp(-120, -268, seededRand(i * 41));
    const xPos = THREE.MathUtils.lerp(-115, 115, i / totalCloudBanks);
    const speed = (tier === 0 ? 0.85 : tier === 1 ? 0.55 : 0.34) + seededRand(i * 13) * 0.25;

    bankGrp.position.set(xPos, baseY, baseZ);
    root.add(bankGrp);

    const puffCount = tier === 2 ? 5 : 4;
    for (let p = 0; p < puffCount; p++) {
      const isUnder = p === puffCount - 1;
      const puff = new THREE.Mesh(cloudPuffGeo, isUnder ? cloudShadowMat : cloudBrightMat);
      const pw = (tier === 0 ? 11 : tier === 1 ? 18 : 28) * (0.7 + seededRand(i * 7 + p * 13) * 0.55);
      const ph = pw * (0.42 + seededRand(i * 11 + p * 17) * 0.2);
      puff.scale.set(pw, ph, 1);
      puff.position.set(
        (p - (puffCount - 1) * 0.5) * (pw * 0.34),
        isUnder ? -ph * 0.14 : seededRand(i * 5 + p) * (ph * 0.22),
        (p % 2 === 0 ? -1 : 1) * 1.1
      );
      bankGrp.add(puff);
    }

    cloudBanks.push({
      group: bankGrp,
      baseY,
      baseZ,
      xPos,
      speed,
      phase: seededRand(i * 47) * Math.PI * 2,
    });
  }

  const updateNatureProps = (t: number, dt: number, camPos: THREE.Vector3) => {
    for (let i = 0; i < cloudBanks.length; i++) {
      const cb = cloudBanks[i];
      cb.xPos += cb.speed * dt;
      if (cb.xPos > 135) cb.xPos = -135;
      cb.group.position.x = cb.xPos;
      cb.group.position.y = cb.baseY + Math.sin(t * 0.12 + cb.phase) * 0.35;
      // Keep cloud billboards oriented smoothly when inside fog/camera corridor
      if (Math.abs(cb.baseZ - camPos.z) < 220) {
        cb.group.lookAt(camPos.x * 0.35, cb.baseY + 2.0, Math.max(cb.baseZ + 28, camPos.z));
      }
    }

    for (let i = 0; i < sprayPuffs.length; i++) {
      const sp = sprayPuffs[i];
      if (Math.abs(sp.baseZ - camPos.z) > 68) {
        if (sp.mesh.visible) sp.mesh.visible = false;
        continue;
      }
      if (!sp.mesh.visible) sp.mesh.visible = true;
      const life = (t * sp.speed + sp.phase) % 1;
      sp.mesh.position.set(
        sp.baseX + Math.sin(t * 0.7 + sp.phase * 6.0) * 0.45,
        sp.baseY + life * 2.55,
        sp.baseZ + Math.cos(t * 0.55 + sp.phase * 4.0) * 0.35
      );
      const sc = 0.65 + life * 1.15;
      sp.mesh.scale.set(sc, sc * 0.9, 1);
      sp.mat.opacity = Math.sin(life * Math.PI) * 0.24;
      sp.mesh.lookAt(camPos);
    }
  };

  return { updateNatureProps, obstacles };
}
