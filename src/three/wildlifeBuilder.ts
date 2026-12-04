import * as THREE from 'three';
import {
  createAnimalEyeTexture,
  createDeerCoatTexture,
  createFoxCoatTexture,
  createFurNormalTexture,
  createFurRoughnessTexture,
  createFurShellAlphaLayers,
  createFurTuftCardTexture,
  createGoatCoatTexture,
  createLeopardCoatTexture,
  createTailFeatherTexture,
  createWingFeatherTexture,
  createWolfCoatTexture,
} from './wildlifeTextures';

export interface WildlifeObstacle {
  x: number;
  z: number;
  radius: number;
}

export interface WildlifeController {
  update: (t: number, dt: number, camPos?: THREE.Vector3) => void;
  dispose: () => void;
}

interface BirdPerch {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface BirdAgent {
  species: 'eagle' | 'raven' | 'finch';
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  innerWingL: THREE.Group;
  innerWingR: THREE.Group;
  outerWingL: THREE.Group;
  outerWingR: THREE.Group;
  tailFan: THREE.Object3D;
  legsGroup: THREE.Group;
  centerX: number;
  centerY: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  ampY: number;
  speed: number;
  phase: number;
  flapRate: number;
  glideBias: number;
  figureEight: boolean;
  perch: BirdPerch | null;
  canPerch: boolean;
  cyclePeriod: number;
  blinkTimer: number;
}

type QuadState = 'move' | 'idle_look' | 'graze' | 'drink' | 'sniff' | 'rest';
type QuadPersonality = 'calm' | 'curious' | 'wary' | 'forager';

interface ArticulatedLegRef {
  hip: THREE.Group;
  knee: THREE.Group;
  hock: THREE.Group;
  footPivot: THREE.Group;
  baseHipX: number;
  baseKneeX: number;
  baseHockX: number;
}

interface QuadrupedAgent {
  species: 'deer' | 'fox' | 'goat' | 'leopard' | 'wolf';
  personality: QuadPersonality;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Object3D;
  furShellMeshes: THREE.Mesh[];
  closeDetailObjs: THREE.Object3D[];
  midDetailObjs: THREE.Object3D[];
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  eyelidL: THREE.Group;
  eyelidR: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  tailPivot: THREE.Group;
  tailMidPivot?: THREE.Group;
  tailTipPivot?: THREE.Group;
  legFL: ArticulatedLegRef;
  legFR: ArticulatedLegRef;
  legBL: ArticulatedLegRef;
  legBR: ArticulatedLegRef;
  originX: number;
  originZ: number;
  posX: number;
  posZ: number;
  yaw: number;
  targetX: number;
  targetZ: number;
  roamRadius: number;
  walkSpeed: number;
  strideWorldLen: number;
  strideAmp: number;
  gaitPhase: number;
  wheelBase: number;
  hipHeight: number;
  scale: number;
  phase: number;
  useCliffHeight: boolean;
  state: QuadState;
  stateTimer: number;
  blinkTimer: number;
  restBlend: number;
  rngState: number;
  baseNeckX: number;
  baseHeadX: number;
  canGraze: boolean;
  canDrink: boolean;
  canSniff: boolean;
  waterSpot: { x: number; z: number; yaw: number } | null;
  breathMesh: THREE.Mesh;
  breathMat: THREE.MeshBasicMaterial;
}

interface TroutAgent {
  root: THREE.Group;
  tailPivot: THREE.Group;
  finL: THREE.Mesh;
  finR: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  speed: number;
  phase: number;
}

interface HareAgent {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  furShells: THREE.Mesh[];
  headPivot: THREE.Group;
  nosePivot: THREE.Mesh;
  earL: THREE.Group;
  earR: THREE.Group;
  hindLegL: THREE.Group;
  hindLegR: THREE.Group;
  foreLegL: THREE.Group;
  foreLegR: THREE.Group;
  originX: number;
  originZ: number;
  radius: number;
  speed: number;
  phase: number;
}

// Pre-allocated math helpers for zero-GC per-frame wildlife updates
const _posNow = new THREE.Vector3();
const _posNext = new THREE.Vector3();
const _vel = new THREE.Vector3();
const _velNext = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();
const _bankQuat = new THREE.Quaternion();
const _eulerTmp = new THREE.Euler();
const _perchPos = new THREE.Vector3();
const _perchQuat = new THREE.Quaternion();

function nextRand(agent: QuadrupedAgent): number {
  agent.rngState = (agent.rngState * 1664525 + 1013904223) >>> 0;
  return agent.rngState / 4294967296;
}

function wrapAngleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function sampleFlightPoint(agent: BirdAgent, t: number, out: THREE.Vector3): void {
  const a = t * agent.speed + agent.phase;
  const x =
    agent.centerX +
    Math.cos(a) * agent.radiusX +
    Math.sin(a * 0.43) * (agent.radiusX * 0.16);
  const z = agent.figureEight
    ? agent.centerZ + Math.sin(a * 2.0) * agent.radiusZ
    : agent.centerZ + Math.sin(a) * agent.radiusZ;
  const y =
    agent.centerY +
    Math.sin(a * 1.65 + agent.phase * 0.5) * agent.ampY +
    Math.cos(a * 0.62) * (agent.ampY * 0.42);
  out.set(x, y, z);
}

/**
 * Smooth sculpted Lathe torso with species-specific ribcage depth, shoulder withers,
 * abdominal waist tuck, muscular haunches, and optional shell layer inflation.
 */
function createSculptedTorsoGeometry(
  length: number,
  radiusMid: number,
  chestScale: number,
  waistScale: number,
  rumpScale: number,
  withersBoost: number,
  radialSegs = 18,
  inflate = 1.0
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; // 0 = rear pelvis, 1 = front chest
    const y = (u - 0.5) * length * (0.98 + (inflate - 1) * 0.42);
    const sinBase = Math.sin(u * Math.PI);
    const pelvis = Math.exp(-Math.pow((u - 0.22) / 0.17, 2)) * rumpScale;
    const waist = -Math.exp(-Math.pow((u - 0.49) / 0.16, 2)) * (1.0 - waistScale) * 0.36;
    const chest = Math.exp(-Math.pow((u - 0.77) / 0.17, 2)) * chestScale;
    let r = Math.max(
      0.01,
      radiusMid * (0.44 * sinBase + 0.56 * Math.max(0.08, pelvis + chest + waist)) * inflate
    );
    if (i === 0 || i === steps) r = 0.001;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.rotateX(Math.PI * 0.5);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k);
    const y = pos.getY(k);
    const z = pos.getZ(k);
    const zU = THREE.MathUtils.clamp(z / length + 0.5, 0, 1);
    const dorsalFactor = y > 0 ? y / Math.max(0.04, radiusMid) : 0;
    const withersY = Math.exp(-Math.pow((zU - 0.72) / 0.16, 2)) * withersBoost * dorsalFactor;
    const archY = Math.sin(zU * Math.PI) * 0.022 + withersY;
    // Deepen brisket & flatten belly subtly for natural anatomy
    const brisketDrop = y < 0 ? Math.exp(-Math.pow((zU - 0.76) / 0.18, 2)) * -0.024 : 0;
    pos.setXYZ(k, x * 0.83, y * 1.07 + archY + brisketDrop, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tapered muscular limb segment (LatheGeometry) with origin cleanly at top joint pivot. */
function createTaperedLimbGeo(
  length: number,
  topRadius: number,
  midBulge: number,
  bottomRadius: number,
  radialSegs = 10
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; // 0 = bottom, 1 = top joint
    const r =
      THREE.MathUtils.lerp(bottomRadius, topRadius, u) +
      Math.sin(u * Math.PI) * midBulge;
    pts.push(new THREE.Vector2(Math.max(0.004, r), -length * (1 - u)));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted avian wing section with slotted primary feather camber & trailing-edge taper. */
function createWingSectionGeo(
  span: number,
  rootChord: number,
  tipChord: number,
  sweepZ: number,
  uMin: number,
  uMax: number,
  isOuter: boolean
): THREE.BufferGeometry {
  const segsX = 8;
  const segsZ = 4;
  const geo = new THREE.PlaneGeometry(span, rootChord, segsX, segsZ);
  geo.rotateX(Math.PI * 0.5);
  geo.translate(span * 0.5, 0, -rootChord * 0.18);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const uSpan = THREE.MathUtils.clamp(x / span, 0, 1);
    const chordScale = THREE.MathUtils.lerp(
      1.0,
      tipChord / rootChord,
      Math.pow(uSpan, isOuter ? 1.05 : 0.85)
    );
    const newZ = z * chordScale - uSpan * sweepZ;
    const chordU = THREE.MathUtils.clamp(0.5 - z / rootChord, 0, 1);
    const camberY = Math.sin(chordU * Math.PI) * 0.024 * (1 - uSpan * 0.4);
    const dihedral = isOuter
      ? Math.pow(uSpan, 1.5) * 0.044
      : Math.sin(uSpan * Math.PI) * 0.015;
    pos.setXYZ(i, x, camberY + dihedral, newZ);

    const origU = uv.getX(i);
    uv.setX(i, THREE.MathUtils.lerp(uMin, uMax, origU));
  }
  geo.computeVertexNormals();
  return geo;
}

function attachVolumetricFurShellShader(
  mat: THREE.MeshPhysicalMaterial,
  timeUniform: { value: number },
  layerFrac: number,
  key: string
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFurTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uFurTime;
        varying vec3 vFurWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float lf = ${layerFrac.toFixed(2)};
        transformed.y -= 0.0065 * lf;
        transformed.x += sin(uFurTime * 2.5 + position.x * 7.0 + position.z * 5.0) * 0.0038 * lf;
        transformed.z += cos(uFurTime * 2.1 + position.y * 6.0) * 0.0034 * lf;
        vFurWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFurWorldNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Root-to-tip winter coat shading: deeper shadow at roots, sunlit frost tips outside
        diffuseColor.rgb *= ${THREE.MathUtils.lerp(0.68, 1.12, layerFrac).toFixed(3)};
        float dorsalUp = clamp(normalize(vFurWorldNormal).y, 0.0, 1.0);
        diffuseColor.rgb = mix(
          diffuseColor.rgb,
          diffuseColor.rgb * 1.12 + vec3(0.03),
          dorsalUp * ${(layerFrac * 0.34).toFixed(3)}
        );
        `
      )
      .replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        // Natural soft backlit guard-hair rim halo (zero emissive/glow)
        vec3 fViewDir = normalize(vViewPosition);
        float rimCatch = pow(1.0 - max(0.0, dot(normalize(normal), fViewDir)), 2.8);
        gl_FragColor.rgb += gl_FragColor.rgb * (rimCatch * ${(0.18 + layerFrac * 0.34).toFixed(3)});
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

/**
 * PHASE 3 — Ultra-Photorealistic Mountain Wildlife & Ecosystem Simulation:
 * - Multi-layer concentric volumetric fur shells (inner/mid/outer strand layers + wind/gravity comb)
 * - Species-accurate anatomy for Alpine Stags/Does, Red Foxes, Mountain Goats, Snow Leopards,
 *   Timber Wolves, Winter Snow Hares, Golden Eagles, Ravens, Snow Finches, and Brook Trout
 * - Textured radial irises + species pupils + animated blinking eyelids + wet nostrils
 * - Terrain-grounded front/back foot pitch sampling, snow sink contact, zero-slide gait sync & 4-joint feet
 * - Distance-tiered detail LOD culling (close volumetric fur -> mid shell -> far silhouette -> culled)
 */
export function buildMountainWildlife(
  parent: THREE.Group,
  terrainHeightAt: (x: number, z: number) => number,
  pathCenterXAtZ: (z: number) => number,
  softwareGl: boolean,
  cliffElevationAt?: (x: number, z: number) => number,
  obstacles: WildlifeObstacle[] = [],
  riverCenterXAtZ?: (z: number) => number,
  riverChannelFactor?: (x: number, z: number) => number
): WildlifeController {
  const wildlifeGroup = new THREE.Group();
  parent.add(wildlifeGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const furTimeUniform = { value: 0 };

  const sampleGroundY = (x: number, z: number, onCliff: boolean) =>
    onCliff && cliffElevationAt ? cliffElevationAt(x, z) : terrainHeightAt(x, z);

  // =========================================================================
  // PROCEDURAL FUR, SHELL LAYER, EYE IRIS, AND FEATHER TEXTURES
  // =========================================================================
  const furNormalTex = trackTex(createFurNormalTexture(4));
  const furRoughnessTex = trackTex(createFurRoughnessTexture(4));
  const [furShellTex0, furShellTex1, furShellTex2] = createFurShellAlphaLayers(4);
  trackTex(furShellTex0);
  trackTex(furShellTex1);
  trackTex(furShellTex2);
  const furShellTextures: [THREE.Texture, THREE.Texture, THREE.Texture] = [
    furShellTex0,
    furShellTex1,
    furShellTex2,
  ];
  const furTuftCardTex = trackTex(createFurTuftCardTexture(4));

  const deerCoatTex = trackTex(createDeerCoatTexture(4));
  const foxCoatTex = trackTex(createFoxCoatTexture(4));
  const goatCoatTex = trackTex(createGoatCoatTexture(4));
  const wolfCoatTex = trackTex(createWolfCoatTexture(4));
  const leopardCoatTex = trackTex(createLeopardCoatTexture(4));

  const eagleWingTex = trackTex(createWingFeatherTexture('eagle', 4));
  const ravenWingTex = trackTex(createWingFeatherTexture('raven', 4));
  const finchWingTex = trackTex(createWingFeatherTexture('finch', 4));

  const eagleTailTex = trackTex(createTailFeatherTexture('eagle', 4));
  const ravenTailTex = trackTex(createTailFeatherTexture('raven', 4));
  const finchTailTex = trackTex(createTailFeatherTexture('finch', 4));

  // Species-authentic eye textures (iris fibers + exact pupil geometry + winter sky glint)
  const deerEyeTex = trackTex(createAnimalEyeTexture('#5c3e20', '#2a1a0c', 'horizontal', 4));
  const foxEyeTex = trackTex(createAnimalEyeTexture('#b87018', '#5e3208', 'slit', 4));
  const wolfEyeTex = trackTex(createAnimalEyeTexture('#d4a334', '#7a5210', 'round', 4));
  const leopardEyeTex = trackTex(createAnimalEyeTexture('#93a8a5', '#4c5f5d', 'slit', 4));
  const goatEyeTex = trackTex(createAnimalEyeTexture('#c9b26b', '#73602a', 'horizontal', 4));
  const eagleEyeTex = trackTex(createAnimalEyeTexture('#dfb038', '#8a6212', 'round', 4));

  const makeIrisEyeMat = (eyeTex: THREE.Texture) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: eyeTex,
        roughness: 0.04,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 1.55,
      })
    );

  const deerEyeMat = makeIrisEyeMat(deerEyeTex);
  const foxEyeMat = makeIrisEyeMat(foxEyeTex);
  const wolfEyeMat = makeIrisEyeMat(wolfEyeTex);
  const leopardEyeMat = makeIrisEyeMat(leopardEyeTex);
  const goatEyeMat = makeIrisEyeMat(goatEyeTex);
  const eagleEyeMat = makeIrisEyeMat(eagleEyeTex);
  const eyeGlossMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x100e0d,
      roughness: 0.04,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.45,
    })
  );

  const eyelidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26211e,
      roughness: 0.78,
      metalness: 0.02,
    })
  );
  const noseWetMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x141212,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.24,
    })
  );
  const innerEarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x99847b,
      roughness: 0.86,
      normalMap: furNormalTex,
      normalScale: new THREE.Vector2(0.35, 0.35),
    })
  );
  const hoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1f1d1b,
      roughness: 0.45,
      metalness: 0.06,
    })
  );
  const antlerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2b6a2,
      roughness: 0.64,
      metalness: 0.03,
      normalMap: furNormalTex,
      normalScale: new THREE.Vector2(0.26, 0.26),
    })
  );
  const hornSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x25272a,
      roughness: 0.48,
      metalness: 0.08,
      normalMap: furNormalTex,
      normalScale: new THREE.Vector2(0.62, 0.16),
    })
  );

  // =========================================================================
  // 1. BIRDS — EAGLES, RAVENS & SNOW FINCHES (WITH EYELIDS & FEATHER BOOTS)
  // =========================================================================
  const createAvianBodyMat = (colorHex: number, roughness = 0.82, sheenCol = 0xcfd6de) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        roughness,
        metalness: 0.02,
        normalMap: furNormalTex,
        normalScale: new THREE.Vector2(0.38, 0.38),
        sheen: 0.58,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(sheenCol),
      })
    );

  const eagleBodyMat = createAvianBodyMat(0x3a2c22, 0.84, 0x8d7560);
  const eagleHeadMat = createAvianBodyMat(0xe5e0d5, 0.78, 0xf2eee6);
  const eagleBeakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc99438, roughness: 0.36, metalness: 0.08 })
  );
  const ravenBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x151920,
      roughness: 0.5,
      metalness: 0.16,
      normalMap: furNormalTex,
      normalScale: new THREE.Vector2(0.32, 0.32),
      sheen: 0.78,
      sheenRoughness: 0.36,
      sheenColor: new THREE.Color(0x4b5c78),
    })
  );
  const finchBodyMat = createAvianBodyMat(0xdcd7d0, 0.84, 0xf2efe9);
  const finchHeadMat = createAvianBodyMat(0x635449, 0.84, 0xaba095);

  const makeWingFeatherMat = (tex: THREE.Texture) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: tex,
        alphaTest: 0.35,
        transparent: false,
        side: THREE.DoubleSide,
        roughness: 0.75,
        metalness: 0.04,
        sheen: 0.52,
        sheenRoughness: 0.58,
        sheenColor: new THREE.Color(0xd2d8df),
      })
    );

  const eagleWingMat = makeWingFeatherMat(eagleWingTex);
  const ravenWingMat = makeWingFeatherMat(ravenWingTex);
  const finchWingMat = makeWingFeatherMat(finchWingTex);

  const eagleTailMat = makeWingFeatherMat(eagleTailTex);
  const ravenTailMat = makeWingFeatherMat(ravenTailTex);
  const finchTailMat = makeWingFeatherMat(finchTailTex);

  const birdTorsoGeo = trackGeo(createSculptedTorsoGeometry(0.76, 0.165, 1.18, 0.86, 0.76, 0.01, 14, 1.0));
  birdTorsoGeo.scale(1.02, 0.88, 1.0);
  const birdHeadGeo = trackGeo(new THREE.SphereGeometry(0.105, 12, 10));
  birdHeadGeo.scale(0.88, 0.86, 1.24);
  const birdEyeGeo = trackGeo(new THREE.SphereGeometry(0.021, 9, 8));
  birdEyeGeo.rotateY(-Math.PI * 0.5);
  const birdLidGeo = trackGeo(new THREE.SphereGeometry(0.0225, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const birdBrowGeo = trackGeo(new THREE.BoxGeometry(0.038, 0.012, 0.044));

  const eagleHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, 0),
    new THREE.Vector3(0, 0.005, 0.085),
    new THREE.Vector3(0, -0.028, 0.125),
  ]);
  const eagleBeakGeo = trackGeo(new THREE.TubeGeometry(eagleHookCurve, 8, 0.026, 7, false));
  const eagleCereGeo = trackGeo(new THREE.SphereGeometry(0.026, 7, 6));
  const ravenBeakGeo = trackGeo(new THREE.ConeGeometry(0.034, 0.145, 7));
  ravenBeakGeo.rotateX(Math.PI * 0.54);
  const finchBeakGeo = trackGeo(new THREE.ConeGeometry(0.03, 0.09, 7));
  finchBeakGeo.rotateX(Math.PI * 0.52);

  const innerWingRGeo = trackGeo(createWingSectionGeo(0.5, 0.34, 0.27, 0.04, 0.0, 0.56, false));
  const outerWingRGeo = trackGeo(createWingSectionGeo(0.54, 0.27, 0.18, 0.16, 0.56, 1.0, true));
  const wingCovertFlapGeo = trackGeo(createWingSectionGeo(0.46, 0.16, 0.12, 0.03, 0.0, 0.52, false));
  wingCovertFlapGeo.translate(0.02, 0.014, 0.06);

  const birdTailGeo = trackGeo(new THREE.PlaneGeometry(0.38, 0.42, 4, 3));
  birdTailGeo.rotateX(Math.PI * 0.5);
  birdTailGeo.translate(0, 0.005, -0.2);

  const birdThighGeo = trackGeo(createTaperedLimbGeo(0.11, 0.036, 0.008, 0.02, 7));
  const birdLegGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.009, 0.14, 6));
  birdLegGeo.translate(0, -0.07, 0);
  const birdTalonGeo = trackGeo(new THREE.ConeGeometry(0.007, 0.042, 4));
  birdTalonGeo.rotateX(Math.PI * 0.62);

  const birdAgents: BirdAgent[] = [];

  const spawnBird = (spec: {
    species: BirdAgent['species'];
    centerX: number;
    centerY: number;
    centerZ: number;
    radiusX: number;
    radiusZ: number;
    ampY: number;
    speed: number;
    phase: number;
    flapRate: number;
    glideBias: number;
    figureEight: boolean;
    scale: number;
    perch: BirdPerch | null;
  }) => {
    const root = new THREE.Group();
    root.scale.setScalar(spec.scale);
    wildlifeGroup.add(root);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const bodyMat =
      spec.species === 'eagle' ? eagleBodyMat : spec.species === 'raven' ? ravenBodyMat : finchBodyMat;
    const headMat =
      spec.species === 'eagle' ? eagleHeadMat : spec.species === 'raven' ? ravenBodyMat : finchHeadMat;
    const wingMat =
      spec.species === 'eagle' ? eagleWingMat : spec.species === 'raven' ? ravenWingMat : finchWingMat;
    const tailMat =
      spec.species === 'eagle' ? eagleTailMat : spec.species === 'raven' ? ravenTailMat : finchTailMat;

    const torso = new THREE.Mesh(birdTorsoGeo, bodyMat);
    torso.castShadow = !softwareGl && spec.species === 'eagle';

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.055, 0.34);
    const head = new THREE.Mesh(birdHeadGeo, headMat);
    const beak = new THREE.Mesh(
      spec.species === 'eagle' ? eagleBeakGeo : spec.species === 'raven' ? ravenBeakGeo : finchBeakGeo,
      spec.species === 'eagle' ? eagleBeakMat : ravenBodyMat
    );
    beak.position.set(0, -0.008, spec.species === 'eagle' ? 0.095 : 0.125);
    if (spec.species === 'eagle') {
      const cere = new THREE.Mesh(eagleCereGeo, eagleBeakMat);
      cere.position.set(0, 0.008, 0.098);
      headPivot.add(cere);
    }

    const eyeMat = spec.species === 'eagle' ? eagleEyeMat : eyeGlossMat;
    const eyeL = new THREE.Mesh(birdEyeGeo, eyeMat);
    eyeL.position.set(-0.068, 0.025, 0.055);
    eyeL.rotation.y = -0.35;
    const eyeR = new THREE.Mesh(birdEyeGeo, eyeMat);
    eyeR.position.set(0.068, 0.025, 0.055);
    eyeR.rotation.y = 0.35;

    const eyelidL = new THREE.Mesh(birdLidGeo, headMat);
    eyelidL.position.copy(eyeL.position);
    eyelidL.scale.y = 0.3;
    const eyelidR = new THREE.Mesh(birdLidGeo, headMat);
    eyelidR.position.copy(eyeR.position);
    eyelidR.scale.y = 0.3;

    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(birdBrowGeo, headMat);
      brow.position.set(s * 0.065, 0.044, 0.058);
      brow.rotation.z = s * -0.18;
      headPivot.add(brow);
    }
    headPivot.add(head, beak, eyeL, eyeR, eyelidL, eyelidR);

    const tailFan = new THREE.Group();
    tailFan.position.set(0, 0.015, -0.32);
    const tailMesh = new THREE.Mesh(birdTailGeo, tailMat);
    tailFan.add(tailMesh);

    const innerWingR = new THREE.Group();
    innerWingR.position.set(0.085, 0.036, 0.09);
    innerWingR.add(new THREE.Mesh(innerWingRGeo, wingMat));
    innerWingR.add(new THREE.Mesh(wingCovertFlapGeo, wingMat));
    const outerWingR = new THREE.Group();
    outerWingR.position.set(0.49, 0.008, -0.035);
    outerWingR.add(new THREE.Mesh(outerWingRGeo, wingMat));
    innerWingR.add(outerWingR);

    const innerWingL = new THREE.Group();
    innerWingL.position.set(-0.085, 0.036, 0.09);
    const innerL = new THREE.Mesh(innerWingRGeo, wingMat);
    innerL.scale.x = -1;
    const covertL = new THREE.Mesh(wingCovertFlapGeo, wingMat);
    covertL.scale.x = -1;
    innerWingL.add(innerL, covertL);
    const outerWingL = new THREE.Group();
    outerWingL.position.set(-0.49, 0.008, -0.035);
    const outerL = new THREE.Mesh(outerWingRGeo, wingMat);
    outerL.scale.x = -1;
    outerWingL.add(outerL);
    innerWingL.add(outerWingL);

    const legsGroup = new THREE.Group();
    legsGroup.position.set(0, -0.09, -0.02);
    for (const s of [-1, 1]) {
      const legMat = spec.species === 'eagle' ? eagleBeakMat : hoofMat;
      const thigh = new THREE.Mesh(birdThighGeo, bodyMat);
      thigh.position.set(s * 0.06, 0.02, 0);
      const leg = new THREE.Mesh(birdLegGeo, legMat);
      leg.position.set(s * 0.06, -0.05, 0);
      for (const td of [-0.28, 0, 0.28]) {
        const talon = new THREE.Mesh(birdTalonGeo, hoofMat);
        talon.position.set(s * 0.06 + td * 0.03, -0.185, 0.018);
        talon.rotation.y = td;
        legsGroup.add(talon);
      }
      legsGroup.add(thigh, leg);
    }

    bodyGroup.add(torso, headPivot, tailFan, innerWingR, innerWingL, legsGroup);

    birdAgents.push({
      species: spec.species,
      root,
      bodyGroup,
      headPivot,
      eyelidL,
      eyelidR,
      innerWingL,
      innerWingR,
      outerWingL,
      outerWingR,
      tailFan,
      legsGroup,
      centerX: spec.centerX,
      centerY: spec.centerY,
      centerZ: spec.centerZ,
      radiusX: spec.radiusX,
      radiusZ: spec.radiusZ,
      ampY: spec.ampY,
      speed: spec.speed,
      phase: spec.phase,
      flapRate: spec.flapRate,
      glideBias: spec.glideBias,
      figureEight: spec.figureEight,
      perch: spec.perch,
      canPerch: spec.perch !== null,
      cyclePeriod: 24 + (spec.phase % 7) * 2.5,
      blinkTimer: 1.5 + (spec.phase % 3),
    });
  };

  // High-soaring Golden Eagles patrolling alpine valleys & ridges
  spawnBird({
    species: 'eagle',
    centerX: -14,
    centerY: 16.5,
    centerZ: -26,
    radiusX: 22,
    radiusZ: 18,
    ampY: 2.2,
    speed: 0.16,
    phase: 0.2,
    flapRate: 3.4,
    glideBias: 0.74,
    figureEight: false,
    scale: 1.88,
    perch: null,
  });
  spawnBird({
    species: 'eagle',
    centerX: 16,
    centerY: 21.0,
    centerZ: -86,
    radiusX: 26,
    radiusZ: 22,
    ampY: 2.8,
    speed: 0.14,
    phase: 2.4,
    flapRate: 3.2,
    glideBias: 0.78,
    figureEight: true,
    scale: 2.04,
    perch: null,
  });
  spawnBird({
    species: 'eagle',
    centerX: 0,
    centerY: 24.5,
    centerZ: -158,
    radiusX: 30,
    radiusZ: 20,
    ampY: 3.0,
    speed: 0.13,
    phase: 4.1,
    flapRate: 3.1,
    glideBias: 0.79,
    figureEight: false,
    scale: 2.12,
    perch: null,
  });

  // Gorge Ravens (including railing perches on timber overlook & lakeside pier)
  const deck1Perch: BirdPerch = {
    x: pathCenterXAtZ(-10.5) - 4.4,
    y: -1.86 + 1.58,
    z: -8.6,
    yaw: 0.9,
  };
  const lakePierPerch: BirdPerch = {
    x: pathCenterXAtZ(-136) + 6.4,
    y: -2.02 + 1.58,
    z: -133.8,
    yaw: -0.7,
  };
  const ravenRoutes = [
    { cx: -3, cy: 7.4, cz: -14, rx: 13, rz: 16, spd: 0.28, ph: 0.7, sc: 1.06, perch: deck1Perch },
    { cx: 5, cy: 9.2, cz: -56, rx: 14, rz: 19, spd: 0.26, ph: 1.9, sc: 1.1, perch: null },
    { cx: -6, cy: 10.6, cz: -102, rx: 16, rz: 20, spd: 0.24, ph: 3.3, sc: 1.08, perch: null },
    { cx: 4, cy: 11.4, cz: -138, rx: 15, rz: 18, spd: 0.27, ph: 4.9, sc: 1.05, perch: lakePierPerch },
  ];
  ravenRoutes.forEach((r, idx) => {
    spawnBird({
      species: 'raven',
      centerX: r.cx,
      centerY: r.cy,
      centerZ: r.cz,
      radiusX: r.rx,
      radiusZ: r.rz,
      ampY: 1.4,
      speed: r.spd,
      phase: r.ph,
      flapRate: 6.2,
      glideBias: 0.44,
      figureEight: idx % 2 === 0,
      scale: r.sc,
      perch: r.perch,
    });
  });

  // Alpine Snow Finches foraging & perching on conifer margins
  const finchCount = softwareGl ? 6 : 12;
  for (let i = 0; i < finchCount; i++) {
    const flockCluster = i % 2 === 0 ? -42 : -116;
    const cx = (i % 2 === 0 ? -7.5 : 8.2) + ((i * 1.7) % 3);
    const cz = flockCluster + ((i * 5) % 16) - 8;
    const perch: BirdPerch | null =
      i % 3 === 0
        ? {
            x: pathCenterXAtZ(cz) + (i % 2 === 0 ? -8.2 : 8.4),
            y: terrainHeightAt(pathCenterXAtZ(cz) + (i % 2 === 0 ? -8.2 : 8.4), cz) + 3.4,
            z: cz,
            yaw: (i * 1.3) % (Math.PI * 2),
          }
        : null;
    spawnBird({
      species: 'finch',
      centerX: cx,
      centerY: 4.2 + (i % 4) * 0.65,
      centerZ: cz,
      radiusX: 7.5 + (i % 3) * 1.6,
      radiusZ: 9.5 + (i % 2) * 2.5,
      ampY: 0.85,
      speed: 0.48 + (i % 3) * 0.06,
      phase: i * 0.72,
      flapRate: 11.2 + (i % 3) * 0.8,
      glideBias: 0.18,
      figureEight: i % 3 === 0,
      scale: 0.58,
      perch,
    });
  }

  // =========================================================================
  // 2. VOLUMETRIC MULTI-SHELL FUR MATERIALS & SPECIES-SPECIFIC ANATOMY
  // =========================================================================
  const createPhysicalFurMat = (
    coatTex: THREE.Texture | null,
    baseColor: number,
    sheenColor: number,
    sheen = 0.84,
    normalScaleVal = 0.66
  ) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: baseColor,
        map: coatTex,
        normalMap: furNormalTex,
        normalScale: new THREE.Vector2(normalScaleVal, normalScaleVal),
        roughnessMap: furRoughnessTex,
        roughness: 0.87,
        metalness: 0.01,
        sheen,
        sheenRoughness: 0.58,
        sheenColor: new THREE.Color(sheenColor),
        envMapIntensity: 0.56,
      })
    );

  const createVolumetricShellTriplet = (
    coatTex: THREE.Texture | null,
    baseColor: number,
    sheenColor: number,
    tag: string
  ): [THREE.MeshPhysicalMaterial, THREE.MeshPhysicalMaterial, THREE.MeshPhysicalMaterial] => {
    const fracs = [0.28, 0.64, 1.0];
    const alphaCutoffs = [0.32, 0.38, 0.44];
    const matsOut = fracs.map((lf, idx) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        map: coatTex,
        alphaMap: furShellTextures[idx],
        alphaTest: alphaCutoffs[idx],
        transparent: false,
        side: THREE.FrontSide,
        normalMap: furNormalTex,
        normalScale: new THREE.Vector2(0.44, 0.44),
        roughnessMap: furRoughnessTex,
        roughness: 0.84 - lf * 0.06,
        metalness: 0.0,
        sheen: 0.92,
        sheenRoughness: 0.52,
        sheenColor: new THREE.Color(sheenColor),
        envMapIntensity: 0.58,
      });
      attachVolumetricFurShellShader(m, furTimeUniform, lf, `fur-shell-${tag}-${idx}`);
      return trackMat(m);
    });
    return [matsOut[0], matsOut[1], matsOut[2]];
  };

  const createTuftCardMat = (tintHex: number, sheenHex: number) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: tintHex,
        map: furTuftCardTex,
        alphaTest: 0.34,
        transparent: false,
        side: THREE.DoubleSide,
        roughness: 0.84,
        sheen: 0.92,
        sheenRoughness: 0.54,
        sheenColor: new THREE.Color(sheenHex),
      })
    );

  const deerCoatMat = createPhysicalFurMat(deerCoatTex, 0xffffff, 0xc7bdb0, 0.74, 0.62);
  const deerShellMats = createVolumetricShellTriplet(deerCoatTex, 0xffffff, 0xd8cfc4, 'deer');
  const deerRumpMat = createPhysicalFurMat(null, 0xdcd5ca, 0xeae5dd, 0.82, 0.45);

  const foxCoatMat = createPhysicalFurMat(foxCoatTex, 0xffffff, 0xe4b898, 0.90, 0.68);
  const foxShellMats = createVolumetricShellTriplet(foxCoatTex, 0xffffff, 0xedd2bc, 'fox');
  const foxStockingMat = createPhysicalFurMat(null, 0x201814, 0x5c4f49, 0.52, 0.45);
  const foxTuftMat = createTuftCardMat(0xb65226, 0xebd0ba);

  const creamFurMat = createPhysicalFurMat(null, 0xe8e2d8, 0xf5f2eb, 0.88, 0.5);
  const creamTuftMat = createTuftCardMat(0xe8e2d8, 0xf6f3ec);

  const goatCoatMat = createPhysicalFurMat(goatCoatTex, 0xffffff, 0xf0ede6, 0.92, 0.74);
  const goatShellMats = createVolumetricShellTriplet(goatCoatTex, 0xffffff, 0xf5f3ed, 'goat');
  const goatTuftMat = createTuftCardMat(0xe4e1d9, 0xf5f3ed);

  const leopardFurMat = createPhysicalFurMat(leopardCoatTex, 0xffffff, 0xe2e6eb, 0.9, 0.66);
  const leopardShellMats = createVolumetricShellTriplet(leopardCoatTex, 0xffffff, 0xedf0f4, 'leopard');
  const leopardTuftMat = createTuftCardMat(0xd4d9df, 0xeef1f5);

  const wolfCoatMat = createPhysicalFurMat(wolfCoatTex, 0xffffff, 0xc8ccd0, 0.9, 0.7);
  const wolfShellMats = createVolumetricShellTriplet(wolfCoatTex, 0xffffff, 0xd9dde0, 'wolf');
  const wolfTuftMat = createTuftCardMat(0x707478, 0xd2d5d8);

  const cliffCragMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x52565c,
      roughness: 0.92,
      metalness: 0.03,
      normalMap: furNormalTex,
      normalScale: new THREE.Vector2(0.18, 0.18),
    })
  );

  // Species-specific sculpted Torsos + 3 volumetric concentric shells per archetype
  const buildTorsoAndShells = (
    length: number,
    radius: number,
    chest: number,
    waist: number,
    rump: number,
    withers: number,
    shellScales: [number, number, number]
  ) => ({
    core: trackGeo(createSculptedTorsoGeometry(length, radius, chest, waist, rump, withers, 18, 1.0)),
    shells: [
      trackGeo(createSculptedTorsoGeometry(length, radius, chest, waist, rump, withers, 16, shellScales[0])),
      trackGeo(createSculptedTorsoGeometry(length, radius, chest, waist, rump, withers, 16, shellScales[1])),
      trackGeo(createSculptedTorsoGeometry(length, radius, chest, waist, rump, withers, 14, shellScales[2])),
    ] as [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry],
  });

  const deerBodyGeos = buildTorsoAndShells(1.18, 0.255, 1.08, 0.84, 0.98, 0.035, [1.015, 1.032, 1.05]);
  const foxBodyGeos = buildTorsoAndShells(0.84, 0.175, 1.04, 0.78, 0.94, 0.015, [1.028, 1.055, 1.085]);
  const wolfBodyGeos = buildTorsoAndShells(1.04, 0.225, 1.24, 0.74, 0.92, 0.03, [1.024, 1.048, 1.076]);
  const leopardBodyGeos = buildTorsoAndShells(1.08, 0.21, 1.12, 0.8, 0.92, 0.02, [1.028, 1.056, 1.088]);
  const goatBodyGeos = buildTorsoAndShells(0.94, 0.24, 1.22, 0.9, 0.96, 0.042, [1.03, 1.062, 1.095]);

  // Species-Tailored 3-Segment Limb Proportions (never identical pipes!)
  const makeLegGeoSet = (
    uLen: number,
    uTop: number,
    uBulge: number,
    uBot: number,
    mLen: number,
    mTop: number,
    mBulge: number,
    mBot: number,
    lLen: number,
    lTop: number,
    lBot: number
  ) => ({
    uLen,
    mLen,
    lLen,
    upper: trackGeo(createTaperedLimbGeo(uLen, uTop, uBulge, uBot, 10)),
    upperShell: trackGeo(createTaperedLimbGeo(uLen, uTop * 1.16, uBulge * 1.18, uBot * 1.15, 9)),
    mid: trackGeo(createTaperedLimbGeo(mLen, mTop, mBulge, mBot, 9)),
    lower: trackGeo(createTaperedLimbGeo(lLen, lTop, 0.002, lBot, 8)),
  });

  const legGeoBySpecies = {
    deer: makeLegGeoSet(0.25, 0.072, 0.018, 0.036, 0.23, 0.035, 0.007, 0.021, 0.22, 0.02, 0.016),
    fox: makeLegGeoSet(0.20, 0.052, 0.014, 0.028, 0.19, 0.027, 0.006, 0.017, 0.16, 0.016, 0.013),
    wolf: makeLegGeoSet(0.24, 0.068, 0.019, 0.039, 0.22, 0.037, 0.009, 0.025, 0.19, 0.024, 0.019),
    leopard: makeLegGeoSet(0.23, 0.076, 0.022, 0.046, 0.21, 0.044, 0.012, 0.031, 0.16, 0.029, 0.025),
    goat: makeLegGeoSet(0.24, 0.078, 0.022, 0.046, 0.20, 0.044, 0.010, 0.03, 0.17, 0.028, 0.024),
  };

  // Split Cloven Hoof + Rear Dewclaw & Padded Predator Paw + Claws
  const hoofLobeGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.017, 0.046, 7));
  hoofLobeGeo.translate(0, -0.023, 0.01);
  const dewClawGeo = trackGeo(new THREE.ConeGeometry(0.007, 0.022, 5));
  dewClawGeo.rotateX(-0.7);
  const pawPadGeo = trackGeo(new THREE.SphereGeometry(0.036, 9, 7));
  pawPadGeo.scale(1.06, 0.52, 1.38);
  pawPadGeo.translate(0, -0.015, 0.024);
  const pawToeGeo = trackGeo(new THREE.SphereGeometry(0.014, 6, 5));
  pawToeGeo.scale(0.85, 0.72, 1.3);

  // Sculpted Anatomical Skull, Muzzle, Brow, Eyelids, Wet Nose & Pinna Ears
  const neckSculptGeo = trackGeo(createTaperedLimbGeo(0.42, 0.088, 0.016, 0.145, 12));
  neckSculptGeo.rotateX(Math.PI);
  neckSculptGeo.translate(0, 0, 0.02);

  const craniumGeo = trackGeo(new THREE.SphereGeometry(0.112, 14, 12));
  craniumGeo.scale(0.88, 0.86, 1.18);
  const craniumShellGeo = trackGeo(new THREE.SphereGeometry(0.118, 12, 10));
  craniumShellGeo.scale(0.91, 0.89, 1.2);
  const browRidgeGeo = trackGeo(new THREE.SphereGeometry(0.034, 8, 6));
  browRidgeGeo.scale(1.18, 0.54, 1.44);

  const muzzleGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.072, 0.19, 12));
  muzzleGeo.rotateX(Math.PI * 0.5);
  muzzleGeo.scale(0.88, 0.76, 1.0);
  muzzleGeo.translate(0, -0.012, 0.145);

  const jawGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.05, 0.145, 10));
  jawGeo.rotateX(Math.PI * 0.5);
  jawGeo.scale(0.82, 0.54, 1.0);
  jawGeo.translate(0, -0.016, 0.08);

  // Eye rotated so iris U/V center points directly outward/forward along +X/+Z
  const mammalEyeGeo = trackGeo(new THREE.SphereGeometry(0.0215, 12, 10));
  mammalEyeGeo.rotateY(-Math.PI * 0.5);
  const upperLidGeo = trackGeo(new THREE.SphereGeometry(0.0235, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const lowerLidGeo = trackGeo(new THREE.SphereGeometry(0.0232, 10, 6, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.36));

  const noseTipGeo = trackGeo(new THREE.SphereGeometry(0.024, 10, 8));
  noseTipGeo.scale(1.22, 0.84, 0.92);
  const nostrilGeo = trackGeo(new THREE.SphereGeometry(0.006, 6, 5));
  const whiskerPadGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 6));
  whiskerPadGeo.scale(0.95, 0.78, 1.22);

  const pointedEarGeo = trackGeo(new THREE.ConeGeometry(0.044, 0.148, 9));
  pointedEarGeo.scale(0.72, 1.0, 0.42);
  pointedEarGeo.translate(0, 0.074, 0);
  const innerEarPinnaGeo = trackGeo(new THREE.ConeGeometry(0.029, 0.114, 7));
  innerEarPinnaGeo.scale(0.65, 1.0, 0.25);
  innerEarPinnaGeo.translate(0, 0.062, 0.012);

  const roundEarGeo = trackGeo(new THREE.SphereGeometry(0.04, 10, 8));
  roundEarGeo.scale(0.9, 0.95, 0.42);
  roundEarGeo.translate(0, 0.025, 0);

  // Sculpted Royal Multi-Tine Stag Antlers with Coronet Burrs + Ringed Goat Horns
  const stagBurrGeo = trackGeo(new THREE.TorusGeometry(0.023, 0.008, 6, 10));
  stagBurrGeo.rotateX(Math.PI * 0.5);
  const stagBeamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.075, 0.17, -0.045),
    new THREE.Vector3(0.175, 0.37, -0.095),
    new THREE.Vector3(0.145, 0.56, 0.015),
    new THREE.Vector3(0.11, 0.65, 0.09),
  ]);
  const stagBeamGeo = trackGeo(new THREE.TubeGeometry(stagBeamCurve, 14, 0.017, 7, false));
  const stagTine1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.035, 0.08, -0.01),
    new THREE.Vector3(0.07, 0.13, 0.11),
  ]);
  const stagTine1Geo = trackGeo(new THREE.TubeGeometry(stagTine1Curve, 6, 0.011, 5, false));
  const stagTine2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.125, 0.27, -0.07),
    new THREE.Vector3(0.195, 0.36, 0.08),
  ]);
  const stagTine2Geo = trackGeo(new THREE.TubeGeometry(stagTine2Curve, 6, 0.011, 5, false));
  const stagTine3Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, 0.48, -0.04),
    new THREE.Vector3(0.24, 0.59, -0.06),
  ]);
  const stagTine3Geo = trackGeo(new THREE.TubeGeometry(stagTine3Curve, 6, 0.009, 5, false));

  const goatHornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.028, 0.135, -0.065),
    new THREE.Vector3(0.068, 0.235, -0.19),
    new THREE.Vector3(0.092, 0.205, -0.32),
  ]);
  const goatHornGeo = trackGeo(new THREE.TubeGeometry(goatHornCurve, 12, 0.022, 8, false));

  const tuftCardGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.24, 2, 2));
  tuftCardGeo.translate(0, -0.1, 0);

  const tailBaseGeo = trackGeo(createTaperedLimbGeo(0.27, 0.068, 0.016, 0.05, 10));
  tailBaseGeo.rotateX(Math.PI * 0.5);
  const tailTipGeo = trackGeo(new THREE.ConeGeometry(0.058, 0.28, 9));
  tailTipGeo.rotateX(-Math.PI * 0.5);
  tailTipGeo.translate(0, 0, -0.14);

  const longTailSegGeo = trackGeo(createTaperedLimbGeo(0.32, 0.046, 0.005, 0.038, 9));
  longTailSegGeo.rotateX(Math.PI * 0.5);
  const longTailTipGeo = trackGeo(createTaperedLimbGeo(0.31, 0.038, 0.004, 0.024, 9));
  longTailTipGeo.rotateX(Math.PI * 0.5);

  const cragGeo = trackGeo(new THREE.DodecahedronGeometry(1.15, 2));
  const cragSnowGeo = trackGeo(new THREE.CylinderGeometry(1.16, 1.32, 0.2, 10));
  const cragSnowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8ee,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const breathGeo = trackGeo(new THREE.SphereGeometry(0.048, 7, 6));
  const quadrupedAgents: QuadrupedAgent[] = [];

  const spawnMammal = (spec: {
    species: QuadrupedAgent['species'];
    personality: QuadPersonality;
    initialState: QuadState;
    x: number;
    z: number;
    baseYaw: number;
    roamRadius: number;
    walkSpeed: number;
    strideWorldLen: number;
    strideAmp: number;
    scale: number;
    phase: number;
    useCliffHeight: boolean;
    hasAntlers?: boolean;
    waterSpot?: { x: number; z: number; yaw: number } | null;
  }) => {
    const startY = sampleGroundY(spec.x, spec.z, spec.useCliffHeight);

    if (spec.useCliffHeight) {
      const crag = new THREE.Mesh(cragGeo, cliffCragMat);
      crag.position.set(spec.x, startY - 0.64, spec.z);
      crag.scale.set(
        Math.max(1.65, spec.roamRadius * 1.15),
        0.75,
        Math.max(1.65, spec.roamRadius * 1.15)
      );
      crag.rotation.y = spec.phase * 1.4;
      wildlifeGroup.add(crag);

      const ledgeSnow = new THREE.Mesh(cragSnowGeo, cragSnowMat);
      ledgeSnow.position.set(spec.x, startY - 0.1, spec.z);
      ledgeSnow.scale.set(
        Math.max(1.25, spec.roamRadius * 0.88),
        1.0,
        Math.max(1.25, spec.roamRadius * 0.88)
      );
      wildlifeGroup.add(ledgeSnow);
    }

    const snowSink = spec.useCliffHeight ? 0.012 : 0.032;
    const root = new THREE.Group();
    root.position.set(spec.x, startY - snowSink, spec.z);
    root.rotation.y = spec.baseYaw;
    root.scale.setScalar(spec.scale);
    wildlifeGroup.add(root);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const bodyMat =
      spec.species === 'deer'
        ? deerCoatMat
        : spec.species === 'fox'
          ? foxCoatMat
          : spec.species === 'goat'
            ? goatCoatMat
            : spec.species === 'leopard'
              ? leopardFurMat
              : wolfCoatMat;

    const shellMats =
      spec.species === 'deer'
        ? deerShellMats
        : spec.species === 'fox'
          ? foxShellMats
          : spec.species === 'goat'
            ? goatShellMats
            : spec.species === 'leopard'
              ? leopardShellMats
              : wolfShellMats;

    const lowerLimbMat =
      spec.species === 'fox'
        ? foxStockingMat
        : spec.species === 'goat'
          ? hornSlateMat
          : bodyMat;

    const torsoSet =
      spec.species === 'deer'
        ? deerBodyGeos
        : spec.species === 'fox'
          ? foxBodyGeos
          : spec.species === 'goat'
            ? goatBodyGeos
            : spec.species === 'leopard'
              ? leopardBodyGeos
              : wolfBodyGeos;

    const legSet = legGeoBySpecies[spec.species];
    const totalLimbHeight = (legSet.uLen + legSet.mLen + legSet.lLen) * 0.94;
    const hipHeight = totalLimbHeight;

    const closeDetailObjs: THREE.Object3D[] = [];
    const midDetailObjs: THREE.Object3D[] = [];

    const torso = new THREE.Mesh(torsoSet.core, bodyMat);
    torso.position.set(0, hipHeight + 0.048, 0);
    if (spec.species === 'leopard') torso.scale.set(0.95, 0.9, 1.12);
    torso.castShadow = !softwareGl;
    bodyPivot.add(torso);

    // 3 Volumetric Concentric Fur Shells (Layer 0 visible at mid/close, Layers 1-2 visible close-up)
    const furShellMeshes: THREE.Mesh[] = [];
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const shellMesh = new THREE.Mesh(torsoSet.shells[sIdx], shellMats[sIdx]);
      shellMesh.position.copy(torso.position);
      shellMesh.scale.copy(torso.scale);
      bodyPivot.add(shellMesh);
      furShellMeshes.push(shellMesh);
      if (sIdx === 0) midDetailObjs.push(shellMesh);
      else closeDetailObjs.push(shellMesh);
    }

    if (spec.species === 'deer') {
      const rumpPatch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.175, 10, 8)), deerRumpMat);
      rumpPatch.position.set(0, hipHeight + 0.072, -0.44);
      rumpPatch.scale.set(0.92, 1.02, 0.68);
      bodyPivot.add(rumpPatch);
    }

    // Species-accurate chest bib, dorsal hackle mane & flank wool fur tuft cards
    if (spec.species === 'fox' || spec.species === 'wolf' || spec.species === 'goat' || spec.species === 'leopard') {
      const tuftMat =
        spec.species === 'fox'
          ? creamTuftMat
          : spec.species === 'goat'
            ? goatTuftMat
            : spec.species === 'leopard'
              ? leopardTuftMat
              : wolfTuftMat;

      for (const ang of [-0.52, 0, 0.52]) {
        const chestCard = new THREE.Mesh(
          tuftCardGeo,
          spec.species === 'fox' && ang !== 0 ? foxTuftMat : tuftMat
        );
        chestCard.position.set(Math.sin(ang) * 0.11, hipHeight + 0.035, 0.35 - Math.abs(ang) * 0.08);
        chestCard.rotation.set(-0.35, ang, 0);
        chestCard.scale.set(0.92, spec.species === 'goat' ? 1.28 : 0.88, 1);
        bodyPivot.add(chestCard);
        midDetailObjs.push(chestCard);
      }

      if (spec.species === 'wolf' || spec.species === 'fox') {
        // Dorsal shoulder/withers ruff tufts
        for (const s of [-1, 1]) {
          const hackle = new THREE.Mesh(tuftCardGeo, spec.species === 'fox' ? foxTuftMat : wolfTuftMat);
          hackle.position.set(s * 0.08, hipHeight + 0.16, 0.22);
          hackle.rotation.set(-0.62, s * 0.45, s * 0.35);
          hackle.scale.set(0.85, 0.82, 1);
          bodyPivot.add(hackle);
          closeDetailObjs.push(hackle);
        }
      }

      if (spec.species === 'goat') {
        // Shaggy alpine mountain goat flank & thigh wool skirts
        for (const s of [-1, 1]) {
          for (const zOff of [-0.18, 0.08, 0.24]) {
            const skirt = new THREE.Mesh(tuftCardGeo, goatTuftMat);
            skirt.position.set(s * 0.168, hipHeight - 0.015, zOff);
            skirt.rotation.set(0, s * Math.PI * 0.5, s * 0.18);
            skirt.scale.set(1.22, 1.15, 1);
            bodyPivot.add(skirt);
            midDetailObjs.push(skirt);
          }
        }
      }
    }

    // 4 Anatomically Proportioned 4-Joint Legs (Hip -> Knee -> Hock -> FootPivot)
    const legSpreadX = spec.species === 'deer' ? 0.135 : spec.species === 'fox' ? 0.105 : 0.125;
    const legFrontZ = spec.species === 'deer' ? 0.36 : spec.species === 'fox' ? 0.27 : 0.31;
    const legBackZ = spec.species === 'deer' ? -0.38 : spec.species === 'fox' ? -0.28 : -0.32;
    const wheelBase = legFrontZ - legBackZ;
    const isUngulate = spec.species === 'deer' || spec.species === 'goat';

    const makeArticulatedLeg = (lx: number, lz: number, isFront: boolean): ArticulatedLegRef => {
      const hip = new THREE.Group();
      hip.position.set(lx, hipHeight, lz);
      const baseHipX = isFront ? -0.22 : 0.34;
      hip.rotation.x = baseHipX;

      const upper = new THREE.Mesh(legSet.upper, bodyMat);
      upper.scale.set(isFront ? 0.94 : 1.14, 1.0, isFront ? 1.0 : 1.24);
      upper.castShadow = !softwareGl;
      hip.add(upper);

      // Upper thigh / shoulder fur shell layer for plush winter leg silhouette
      const upperShell = new THREE.Mesh(legSet.upperShell, shellMats[0]);
      upperShell.scale.copy(upper.scale);
      hip.add(upperShell);
      closeDetailObjs.push(upperShell);

      const knee = new THREE.Group();
      knee.position.set(0, -legSet.uLen * 0.95, 0);
      const baseKneeX = isFront ? 0.38 : -0.82;
      knee.rotation.x = baseKneeX;
      hip.add(knee);

      const mid = new THREE.Mesh(legSet.mid, lowerLimbMat);
      knee.add(mid);

      const hock = new THREE.Group();
      hock.position.set(0, -legSet.mLen * 0.95, 0);
      const baseHockX = isFront ? -0.16 : 0.48;
      hock.rotation.x = baseHockX;
      knee.add(hock);

      const lower = new THREE.Mesh(legSet.lower, lowerLimbMat);
      hock.add(lower);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -legSet.lLen * 0.94, 0);
      if (isUngulate) {
        for (const s of [-1, 1]) {
          const lobe = new THREE.Mesh(hoofLobeGeo, hoofMat);
          lobe.position.x = s * 0.011;
          lobe.rotation.z = s * -0.05;
          footPivot.add(lobe);
        }
        const dew = new THREE.Mesh(dewClawGeo, hoofMat);
        dew.position.set(0, 0.025, -0.016);
        footPivot.add(dew);
        closeDetailObjs.push(dew);
      } else {
        const paw = new THREE.Mesh(pawPadGeo, lowerLimbMat);
        if (spec.species === 'leopard') paw.scale.set(1.24, 1.08, 1.18);
        else if (spec.species === 'fox') paw.scale.set(0.76, 0.84, 0.84);
        footPivot.add(paw);
        for (const td of [-0.018, 0, 0.018]) {
          const toe = new THREE.Mesh(pawToeGeo, lowerLimbMat);
          toe.position.set(td, -0.014, 0.048);
          footPivot.add(toe);
          closeDetailObjs.push(toe);
        }
      }
      hock.add(footPivot);

      bodyPivot.add(hip);
      return { hip, knee, hock, footPivot, baseHipX, baseKneeX, baseHockX };
    };

    const legFL = makeArticulatedLeg(-legSpreadX, legFrontZ, true);
    const legFR = makeArticulatedLeg(legSpreadX, legFrontZ, true);
    const legBL = makeArticulatedLeg(-legSpreadX, legBackZ, false);
    const legBR = makeArticulatedLeg(legSpreadX, legBackZ, false);

    // Sculpted Neck (with multi-shell winter ruff) & Species Head
    const baseNeckX = spec.species === 'deer' ? 0.28 : spec.species === 'leopard' ? 0.56 : 0.38;
    const baseHeadX = spec.species === 'deer' ? -0.18 : spec.species === 'leopard' ? -0.36 : -0.2;

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, hipHeight + 0.11, legFrontZ + 0.07);
    neckPivot.rotation.x = baseNeckX;
    bodyPivot.add(neckPivot);

    const neck = new THREE.Mesh(neckSculptGeo, bodyMat);
    const neckShell0 = new THREE.Mesh(neckSculptGeo, shellMats[0]);
    const neckShell1 = new THREE.Mesh(neckSculptGeo, shellMats[1]);
    if (spec.species === 'deer') {
      neck.scale.set(0.88, 1.24, 0.92);
      neckShell0.scale.set(0.95, 1.24, 0.99);
      neckShell1.scale.set(1.01, 1.24, 1.05);
    } else if (spec.species === 'fox') {
      neck.scale.set(0.82, 0.76, 0.84);
      neckShell0.scale.set(0.90, 0.76, 0.92);
      neckShell1.scale.set(0.96, 0.76, 0.98);
    } else if (spec.species === 'wolf' || spec.species === 'goat') {
      neck.scale.set(1.02, 0.94, 1.04);
      neckShell0.scale.set(1.10, 0.94, 1.12);
      neckShell1.scale.set(1.16, 0.94, 1.18);
    } else {
      neckShell0.scale.setScalar(1.07);
      neckShell1.scale.setScalar(1.13);
    }
    neckPivot.add(neck, neckShell0, neckShell1);
    midDetailObjs.push(neckShell0);
    closeDetailObjs.push(neckShell1);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, spec.species === 'deer' ? 0.48 : spec.species === 'fox' ? 0.3 : 0.34, 0.06);
    headPivot.rotation.x = baseHeadX;
    neckPivot.add(headPivot);

    const cranium = new THREE.Mesh(craniumGeo, bodyMat);
    const craniumShell = new THREE.Mesh(craniumShellGeo, shellMats[0]);
    if (spec.species === 'leopard') {
      cranium.scale.set(1.12, 0.98, 0.94);
      craniumShell.scale.set(1.16, 1.02, 0.98);
    } else if (spec.species === 'goat') {
      cranium.scale.set(0.9, 1.04, 1.06);
      craniumShell.scale.set(0.95, 1.08, 1.1);
    } else if (spec.species === 'fox') {
      cranium.scale.set(0.86, 0.84, 1.04);
      craniumShell.scale.set(0.92, 0.9, 1.08);
    }
    closeDetailObjs.push(craniumShell);

    const muzzleMat = spec.species === 'fox' ? creamFurMat : bodyMat;
    const muzzle = new THREE.Mesh(muzzleGeo, muzzleMat);
    if (spec.species === 'leopard') muzzle.scale.set(1.18, 0.94, 0.68);
    else if (spec.species === 'deer') muzzle.scale.set(0.78, 0.76, 1.2);
    else if (spec.species === 'fox') muzzle.scale.set(0.68, 0.66, 1.06);
    else if (spec.species === 'goat') muzzle.scale.set(0.92, 0.94, 0.96);

    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.045, 0.04);
    const jaw = new THREE.Mesh(jawGeo, muzzleMat);
    if (spec.species === 'fox') jaw.scale.set(0.72, 0.78, 0.92);
    jawPivot.add(jaw);

    const noseZ = spec.species === 'leopard' ? 0.185 : spec.species === 'deer' ? 0.252 : 0.232;
    const nose = new THREE.Mesh(noseTipGeo, noseWetMat);
    nose.position.set(0, -0.008, noseZ);
    if (spec.species === 'fox') nose.scale.setScalar(0.76);
    for (const s of [-1, 1]) {
      const nostril = new THREE.Mesh(nostrilGeo, eyeGlossMat);
      nostril.position.set(s * 0.011, -0.008, noseZ + 0.018);
      headPivot.add(nostril);
      closeDetailObjs.push(nostril);
    }

    if (spec.species === 'leopard' || spec.species === 'wolf' || spec.species === 'fox') {
      for (const s of [-1, 1]) {
        const pad = new THREE.Mesh(whiskerPadGeo, spec.species === 'fox' ? creamFurMat : bodyMat);
        pad.position.set(s * 0.032, -0.022, spec.species === 'leopard' ? 0.15 : 0.18);
        headPivot.add(pad);
        closeDetailObjs.push(pad);
      }
      if (spec.species === 'fox' || spec.species === 'wolf' || spec.species === 'leopard') {
        for (const s of [-1, 1]) {
          const cheek = new THREE.Mesh(
            tuftCardGeo,
            spec.species === 'fox' ? creamTuftMat : spec.species === 'leopard' ? leopardTuftMat : wolfTuftMat
          );
          cheek.position.set(s * 0.095, -0.015, 0.015);
          cheek.rotation.set(-0.2, s * 1.1, s * 0.55);
          cheek.scale.set(0.56, 0.58, 1);
          headPivot.add(cheek);
          closeDetailObjs.push(cheek);
        }
      }
    }

    const breathMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe3ebf2,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    const breathMesh = new THREE.Mesh(breathGeo, breathMat);
    breathMesh.position.set(0, -0.015, spec.species === 'leopard' ? 0.23 : 0.275);
    headPivot.add(cranium, craniumShell, muzzle, jawPivot, nose, breathMesh);
    closeDetailObjs.push(breathMesh);

    // Textured Iris + Pupil Eyes with Sculpted Brow Ridges & Animated Upper/Lower Eyelids
    const isPrey = spec.species === 'deer' || spec.species === 'goat';
    const eyeSpecMat =
      spec.species === 'wolf'
        ? wolfEyeMat
        : spec.species === 'leopard'
          ? leopardEyeMat
          : spec.species === 'fox'
            ? foxEyeMat
            : spec.species === 'goat'
              ? goatEyeMat
              : deerEyeMat;

    const buildEyeUnit = (s: number) => {
      const ex = s * (isPrey ? 0.08 : 0.062);
      const ey = 0.032;
      const ez = isPrey ? 0.068 : 0.092;

      const eye = new THREE.Mesh(mammalEyeGeo, eyeSpecMat);
      eye.position.set(ex, ey, ez);
      eye.rotation.y = s * (isPrey ? 0.65 : 0.22);

      const upperLidPivot = new THREE.Group();
      upperLidPivot.position.set(ex, ey, ez);
      upperLidPivot.rotation.y = s * (isPrey ? 0.65 : 0.22);
      const uLid = new THREE.Mesh(upperLidGeo, eyelidMat);
      upperLidPivot.add(uLid);
      upperLidPivot.rotation.x = -0.35; // rested slightly above iris top

      const lLid = new THREE.Mesh(lowerLidGeo, eyelidMat);
      lLid.position.set(ex, ey, ez);
      lLid.rotation.y = s * (isPrey ? 0.65 : 0.22);

      const brow = new THREE.Mesh(browRidgeGeo, bodyMat);
      brow.position.set(ex * 0.92, ey + 0.025, ez - 0.01);
      brow.rotation.z = s * -0.18;

      headPivot.add(eye, upperLidPivot, lLid, brow);
      closeDetailObjs.push(upperLidPivot, lLid);
      return upperLidPivot;
    };
    const eyelidL = buildEyeUnit(-1);
    const eyelidR = buildEyeUnit(1);

    // Contoured Pinna Ears with inner pinna skin & ear tufts
    const makeEar = (s: number) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(s * 0.072, 0.095, -0.025);
      earPivot.rotation.set(-0.18, s * 0.2, s * -0.44);
      const isRound = spec.species === 'leopard';
      const earOuter = new THREE.Mesh(
        isRound ? roundEarGeo : pointedEarGeo,
        spec.species === 'fox' ? foxStockingMat : bodyMat
      );
      const earInner = new THREE.Mesh(
        isRound ? roundEarGeo : innerEarPinnaGeo,
        innerEarMat
      );
      if (isRound) {
        earInner.scale.set(0.68, 0.68, 0.6);
        earInner.position.z = 0.01;
      }
      earPivot.add(earOuter, earInner);
      headPivot.add(earPivot);
      return earPivot;
    };
    const earL = makeEar(-1);
    const earR = makeEar(1);

    // Antlers with Coronet Burrs / Ringed Horns / Goat Chin Beard
    if (spec.species === 'deer' && spec.hasAntlers) {
      for (const s of [-1, 1]) {
        const antlerSide = new THREE.Group();
        antlerSide.position.set(s * 0.052, 0.095, -0.028);
        const burr = new THREE.Mesh(stagBurrGeo, antlerMat);
        const beam = new THREE.Mesh(stagBeamGeo, antlerMat);
        const t1 = new THREE.Mesh(stagTine1Geo, antlerMat);
        const t2 = new THREE.Mesh(stagTine2Geo, antlerMat);
        const t3 = new THREE.Mesh(stagTine3Geo, antlerMat);
        if (s < 0) antlerSide.scale.x = -1;
        antlerSide.add(burr, beam, t1, t2, t3);
        headPivot.add(antlerSide);
      }
    } else if (spec.species === 'goat') {
      for (const s of [-1, 1]) {
        const hornSide = new THREE.Group();
        hornSide.position.set(s * 0.044, 0.095, -0.03);
        const horn = new THREE.Mesh(goatHornGeo, hornSlateMat);
        if (s < 0) hornSide.scale.x = -1;
        hornSide.add(horn);
        headPivot.add(hornSide);
      }
      for (const rotY of [-0.45, 0.45]) {
        const beardCard = new THREE.Mesh(tuftCardGeo, creamTuftMat);
        beardCard.position.set(0, -0.04, 0.13);
        beardCard.rotation.set(0.22, rotY, 0);
        beardCard.scale.set(0.45, 0.68, 1);
        headPivot.add(beardCard);
      }
    }

    // Articulated Multi-Segment Plush Tail with Multi-Layer Fur Shells
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, hipHeight + 0.072, legBackZ - 0.11);
    bodyPivot.add(tailPivot);

    let tailMidPivot: THREE.Group | undefined;
    let tailTipPivot: THREE.Group | undefined;
    if (spec.species === 'fox') {
      const tb = new THREE.Mesh(tailBaseGeo, foxCoatMat);
      const tShell0 = new THREE.Mesh(tailBaseGeo, foxShellMats[0]);
      tShell0.scale.setScalar(1.1);
      const tShell1 = new THREE.Mesh(tailBaseGeo, foxShellMats[1]);
      tShell1.scale.setScalar(1.22);
      const plumeCard = new THREE.Mesh(tuftCardGeo, foxTuftMat);
      plumeCard.rotation.x = Math.PI * 0.5;
      plumeCard.scale.set(0.74, 1.18, 1);
      tailTipPivot = new THREE.Group();
      tailTipPivot.position.set(0, 0, -0.25);
      tailTipPivot.add(new THREE.Mesh(tailTipGeo, creamFurMat));
      tailPivot.add(tb, tShell0, tShell1, plumeCard, tailTipPivot);
      midDetailObjs.push(tShell0);
      closeDetailObjs.push(tShell1, plumeCard);
    } else if (spec.species === 'leopard') {
      const tb = new THREE.Mesh(longTailSegGeo, leopardFurMat);
      const tbShell = new THREE.Mesh(longTailSegGeo, leopardShellMats[1]);
      tbShell.scale.setScalar(1.16);
      tailMidPivot = new THREE.Group();
      tailMidPivot.position.set(0, 0, -0.31);
      const tm = new THREE.Mesh(longTailSegGeo, leopardFurMat);
      const tmShell = new THREE.Mesh(longTailSegGeo, leopardShellMats[1]);
      tmShell.scale.setScalar(1.16);
      tailMidPivot.add(tm, tmShell);
      tailTipPivot = new THREE.Group();
      tailTipPivot.position.set(0, 0, -0.31);
      tailTipPivot.add(new THREE.Mesh(longTailTipGeo, leopardFurMat));
      tailMidPivot.add(tailTipPivot);
      tailPivot.add(tb, tbShell, tailMidPivot);
      closeDetailObjs.push(tbShell, tmShell);
    } else if (spec.species === 'wolf') {
      const tb = new THREE.Mesh(tailBaseGeo, wolfCoatMat);
      const tShell0 = new THREE.Mesh(tailBaseGeo, wolfShellMats[0]);
      tShell0.scale.setScalar(1.1);
      const tShell1 = new THREE.Mesh(tailBaseGeo, wolfShellMats[1]);
      tShell1.scale.setScalar(1.2);
      const plumeCard = new THREE.Mesh(tuftCardGeo, wolfTuftMat);
      plumeCard.rotation.x = Math.PI * 0.5;
      plumeCard.scale.set(0.62, 1.12, 1);
      tailTipPivot = new THREE.Group();
      tailTipPivot.position.set(0, 0, -0.25);
      tailTipPivot.add(new THREE.Mesh(tailTipGeo, wolfCoatMat));
      tailPivot.add(tb, tShell0, tShell1, plumeCard, tailTipPivot);
      midDetailObjs.push(tShell0);
      closeDetailObjs.push(tShell1, plumeCard);
    } else if (spec.species === 'deer') {
      const dt = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.052, 0.16, 8)), deerRumpMat);
      dt.rotation.x = -0.65;
      dt.position.set(0, -0.02, -0.05);
      tailPivot.add(dt);
    } else {
      const gt = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.04, 0.12, 7)), goatCoatMat);
      gt.rotation.x = 0.72;
      tailPivot.add(gt);
    }

    quadrupedAgents.push({
      species: spec.species,
      personality: spec.personality,
      root,
      bodyPivot,
      torso,
      furShellMeshes,
      closeDetailObjs,
      midDetailObjs,
      neckPivot,
      headPivot,
      jawPivot,
      eyelidL,
      eyelidR,
      earL,
      earR,
      tailPivot,
      tailMidPivot,
      tailTipPivot,
      legFL,
      legFR,
      legBL,
      legBR,
      originX: spec.x,
      originZ: spec.z,
      posX: spec.x,
      posZ: spec.z,
      yaw: spec.baseYaw,
      targetX: spec.x,
      targetZ: spec.z,
      roamRadius: spec.roamRadius,
      walkSpeed: spec.walkSpeed,
      strideWorldLen: spec.strideWorldLen,
      strideAmp: spec.strideAmp,
      gaitPhase: spec.phase,
      wheelBase,
      hipHeight,
      scale: spec.scale,
      phase: spec.phase,
      useCliffHeight: spec.useCliffHeight,
      state: spec.initialState,
      stateTimer:
        spec.initialState === 'rest'
          ? 6.5 + (spec.phase % 4)
          : 2.0 + (spec.phase % 3.5),
      blinkTimer: 1.2 + (spec.phase % 4.0),
      restBlend: spec.initialState === 'rest' ? 1 : 0,
      rngState: Math.floor((spec.phase + 1.37) * 987654) >>> 0,
      baseNeckX,
      baseHeadX,
      canGraze: spec.species === 'deer' || spec.species === 'goat',
      canDrink: Boolean(spec.waterSpot),
      canSniff: spec.species === 'fox' || spec.species === 'wolf' || spec.species === 'leopard',
      waterSpot: spec.waterSpot ?? null,
      breathMesh,
      breathMat,
    });
  };

  const bankDrinkSpot = (z: number, sideFromRiver: -1 | 1, yawTowardRiver: number) => {
    const rx = riverCenterXAtZ ? riverCenterXAtZ(z) : pathCenterXAtZ(z) - 10;
    return { x: rx + sideFromRiver * 2.85, z, yaw: yawTowardRiver };
  };

  // A. Alpine Forest Deer (distinct behaviors: stag grazing, tarn stag looking, doe calmly resting)
  spawnMammal({
    species: 'deer',
    personality: 'wary',
    initialState: 'graze',
    x: pathCenterXAtZ(-42.5) - 14.2,
    z: -42.5,
    baseYaw: 0.75,
    roamRadius: 2.8,
    walkSpeed: 0.55,
    strideWorldLen: 1.08,
    strideAmp: 0.34,
    scale: 1.06,
    phase: 0.6,
    useCliffHeight: false,
    hasAntlers: true,
    waterSpot: bankDrinkSpot(-43.0, -1, 1.45),
  });
  spawnMammal({
    species: 'deer',
    personality: 'curious',
    initialState: 'idle_look',
    x: pathCenterXAtZ(-131.5) + 16.5,
    z: -131.5,
    baseYaw: -2.1,
    roamRadius: 3.2,
    walkSpeed: 0.58,
    strideWorldLen: 1.08,
    strideAmp: 0.34,
    scale: 1.04,
    phase: 2.3,
    useCliffHeight: false,
    hasAntlers: true,
    waterSpot: { x: pathCenterXAtZ(-131.5) + 11.4, z: -131.5, yaw: 1.35 },
  });
  spawnMammal({
    species: 'deer',
    personality: 'calm',
    initialState: 'rest',
    x: pathCenterXAtZ(-134.0) + 19.2,
    z: -134.0,
    baseYaw: -1.65,
    roamRadius: 2.6,
    walkSpeed: 0.52,
    strideWorldLen: 0.98,
    strideAmp: 0.32,
    scale: 0.92,
    phase: 4.1,
    useCliffHeight: false,
    hasAntlers: false,
    waterSpot: null,
  });

  // B. Red Foxes (sniffing winter scent trails & trotting gracefully)
  spawnMammal({
    species: 'fox',
    personality: 'forager',
    initialState: 'sniff',
    x: pathCenterXAtZ(-15.5) - 7.8,
    z: -15.5,
    baseYaw: 0.9,
    roamRadius: 2.5,
    walkSpeed: 0.88,
    strideWorldLen: 0.78,
    strideAmp: 0.42,
    scale: 0.88,
    phase: 0.4,
    useCliffHeight: false,
    waterSpot: bankDrinkSpot(-16.0, 1, -1.55),
  });
  spawnMammal({
    species: 'fox',
    personality: 'curious',
    initialState: 'idle_look',
    x: pathCenterXAtZ(-57.0) + 9.2,
    z: -57.0,
    baseYaw: -1.1,
    roamRadius: 2.6,
    walkSpeed: 0.84,
    strideWorldLen: 0.78,
    strideAmp: 0.4,
    scale: 0.9,
    phase: 2.7,
    useCliffHeight: false,
  });

  // C. Alpine Mountain Goats (anchored confidently on snowy granite ledges)
  spawnMammal({
    species: 'goat',
    personality: 'calm',
    initialState: 'idle_look',
    x: pathCenterXAtZ(-36.0) - 17.8,
    z: -36.0,
    baseYaw: 1.35,
    roamRadius: 0.65,
    walkSpeed: 0.35,
    strideWorldLen: 0.72,
    strideAmp: 0.22,
    scale: 1.24,
    phase: 1.1,
    useCliffHeight: true,
  });
  spawnMammal({
    species: 'goat',
    personality: 'calm',
    initialState: 'rest',
    x: pathCenterXAtZ(-78.0) - 18.6,
    z: -78.0,
    baseYaw: 1.52,
    roamRadius: 0.72,
    walkSpeed: 0.34,
    strideWorldLen: 0.72,
    strideAmp: 0.21,
    scale: 1.22,
    phase: 3.4,
    useCliffHeight: true,
  });
  spawnMammal({
    species: 'goat',
    personality: 'curious',
    initialState: 'graze',
    x: pathCenterXAtZ(-118.0) + 18.4,
    z: -118.0,
    baseYaw: -1.45,
    roamRadius: 0.68,
    walkSpeed: 0.36,
    strideWorldLen: 0.72,
    strideAmp: 0.22,
    scale: 1.26,
    phase: 4.8,
    useCliffHeight: true,
  });

  // D. Snow Leopards prowling upper rocky passes
  spawnMammal({
    species: 'leopard',
    personality: 'calm',
    initialState: 'idle_look',
    x: pathCenterXAtZ(-68.0) - 19.6,
    z: -68.0,
    baseYaw: 1.25,
    roamRadius: 1.75,
    walkSpeed: 0.64,
    strideWorldLen: 0.96,
    strideAmp: 0.35,
    scale: 1.34,
    phase: 1.9,
    useCliffHeight: true,
  });
  spawnMammal({
    species: 'leopard',
    personality: 'curious',
    initialState: 'rest',
    x: pathCenterXAtZ(-148.0) + 19.8,
    z: -148.0,
    baseYaw: -1.3,
    roamRadius: 1.85,
    walkSpeed: 0.62,
    strideWorldLen: 0.96,
    strideAmp: 0.34,
    scale: 1.36,
    phase: 4.2,
    useCliffHeight: true,
  });

  // E. Timber Wolves patrolling deep forest clearings
  spawnMammal({
    species: 'wolf',
    personality: 'curious',
    initialState: 'move',
    x: pathCenterXAtZ(-94.0) - 13.8,
    z: -94.0,
    baseYaw: 0.65,
    roamRadius: 2.8,
    walkSpeed: 0.85,
    strideWorldLen: 0.96,
    strideAmp: 0.38,
    scale: 1.18,
    phase: 0.9,
    useCliffHeight: false,
  });
  spawnMammal({
    species: 'wolf',
    personality: 'forager',
    initialState: 'sniff',
    x: pathCenterXAtZ(-162.0) + 14.8,
    z: -162.0,
    baseYaw: -2.2,
    roamRadius: 2.6,
    walkSpeed: 0.82,
    strideWorldLen: 0.96,
    strideAmp: 0.36,
    scale: 1.2,
    phase: 3.1,
    useCliffHeight: false,
  });

  // =========================================================================
  // 2B. WINTER SNOW HARES (WITH OUTER WINTER FUR SHELL & FORE/HIND FEET)
  // =========================================================================
  const hareAgents: HareAgent[] = [];
  const hareMat = createPhysicalFurMat(null, 0xeaeef2, 0xffffff, 0.92, 0.5);
  const hareShellMats = createVolumetricShellTriplet(null, 0xf2f4f7, 0xffffff, 'hare');
  const hareBodyGeo = trackGeo(createSculptedTorsoGeometry(0.42, 0.125, 0.9, 0.92, 1.18, 0.01, 14, 1.0));
  const hareBodyShellGeo = trackGeo(createSculptedTorsoGeometry(0.42, 0.125, 0.9, 0.92, 1.18, 0.01, 12, 1.08));
  const hareHeadGeo = trackGeo(new THREE.SphereGeometry(0.085, 11, 9));
  hareHeadGeo.scale(0.86, 0.9, 1.2);
  const hareEarGeo = trackGeo(new THREE.ConeGeometry(0.025, 0.165, 8));
  hareEarGeo.scale(0.75, 1.0, 0.45);
  hareEarGeo.translate(0, 0.082, 0);
  const hareEarTipGeo = trackGeo(new THREE.ConeGeometry(0.013, 0.04, 6));
  hareEarTipGeo.scale(0.75, 1.0, 0.45);
  hareEarTipGeo.translate(0, 0.15, 0);
  const hareHindGeo = trackGeo(new THREE.SphereGeometry(0.068, 9, 7));
  hareHindGeo.scale(0.65, 0.85, 1.48);
  const hareForeGeo = trackGeo(createTaperedLimbGeo(0.11, 0.022, 0.004, 0.015, 6));
  const hareTailGeo = trackGeo(new THREE.SphereGeometry(0.052, 8, 7));

  const hareSpots = [
    { x: pathCenterXAtZ(-20.0) + 8.6, z: -20.0, radius: 1.4, speed: 0.55, phase: 0.3 },
    { x: pathCenterXAtZ(-60.5) - 7.8, z: -60.5, radius: 1.6, speed: 0.48, phase: 2.1 },
    { x: pathCenterXAtZ(-112.0) + 9.4, z: -112.0, radius: 1.5, speed: 0.52, phase: 4.4 },
  ];
  for (const hs of hareSpots) {
    const hRoot = new THREE.Group();
    hRoot.position.set(hs.x, terrainHeightAt(hs.x, hs.z) - 0.01, hs.z);
    wildlifeGroup.add(hRoot);

    const hBodyPivot = new THREE.Group();
    hRoot.add(hBodyPivot);

    const hBody = new THREE.Mesh(hareBodyGeo, hareMat);
    hBody.position.set(0, 0.135, 0);
    hBody.castShadow = !softwareGl;

    const hShell = new THREE.Mesh(hareBodyShellGeo, hareShellMats[1]);
    hShell.position.copy(hBody.position);

    const hHeadPivot = new THREE.Group();
    hHeadPivot.position.set(0, 0.235, 0.19);
    const hHead = new THREE.Mesh(hareHeadGeo, hareMat);
    const nosePivot = new THREE.Mesh(noseTipGeo, innerEarMat);
    nosePivot.scale.setScalar(0.5);
    nosePivot.position.set(0, -0.01, 0.102);
    hHeadPivot.add(hHead, nosePivot);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(mammalEyeGeo, eyeGlossMat);
      eye.scale.setScalar(0.72);
      eye.position.set(s * 0.058, 0.02, 0.036);
      hHeadPivot.add(eye);
    }

    const earL = new THREE.Group();
    earL.position.set(-0.04, 0.06, -0.02);
    earL.rotation.set(-0.22, 0, 0.2);
    earL.add(new THREE.Mesh(hareEarGeo, hareMat), new THREE.Mesh(hareEarTipGeo, foxStockingMat));

    const earR = new THREE.Group();
    earR.position.set(0.04, 0.06, -0.02);
    earR.rotation.set(-0.22, 0, -0.2);
    earR.add(new THREE.Mesh(hareEarGeo, hareMat), new THREE.Mesh(hareEarTipGeo, foxStockingMat));
    hHeadPivot.add(earL, earR);

    const hindLegL = new THREE.Group();
    hindLegL.position.set(-0.075, 0.085, -0.1);
    hindLegL.add(new THREE.Mesh(hareHindGeo, hareMat));
    const hindLegR = new THREE.Group();
    hindLegR.position.set(0.075, 0.085, -0.1);
    hindLegR.add(new THREE.Mesh(hareHindGeo, hareMat));

    const foreLegL = new THREE.Group();
    foreLegL.position.set(-0.05, 0.11, 0.14);
    foreLegL.add(new THREE.Mesh(hareForeGeo, hareMat));
    const foreLegR = new THREE.Group();
    foreLegR.position.set(0.05, 0.11, 0.14);
    foreLegR.add(new THREE.Mesh(hareForeGeo, hareMat));

    const hTail = new THREE.Mesh(hareTailGeo, creamFurMat);
    hTail.position.set(0, 0.14, -0.22);

    hBodyPivot.add(hBody, hShell, hHeadPivot, hindLegL, hindLegR, foreLegL, foreLegR, hTail);
    hareAgents.push({
      root: hRoot,
      bodyPivot: hBodyPivot,
      furShells: [hShell],
      headPivot: hHeadPivot,
      nosePivot,
      earL,
      earR,
      hindLegL,
      hindLegR,
      foreLegL,
      foreLegR,
      originX: hs.x,
      originZ: hs.z,
      radius: hs.radius,
      speed: hs.speed,
      phase: hs.phase,
    });
  }

  // Alpine Brook Trout swimming beneath surface of the Tarn Lake (z = -138)
  const troutAgents: TroutAgent[] = [];
  const troutMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x38474c,
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
    })
  );
  const troutBodyGeo = trackGeo(createSculptedTorsoGeometry(0.46, 0.068, 1.15, 0.85, 0.65, 0.005, 10, 1.0));
  troutBodyGeo.scale(0.65, 1.0, 1.0);
  const troutTailGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.14, 4));
  troutTailGeo.rotateX(-Math.PI * 0.5);
  troutTailGeo.scale(0.25, 1.0, 1.0);
  troutTailGeo.translate(0, 0, -0.07);
  const troutFinGeo = trackGeo(new THREE.PlaneGeometry(0.08, 0.04));
  troutFinGeo.rotateX(Math.PI * 0.5);

  const lakeCenterX = pathCenterXAtZ(-138) + 15.8;
  const troutCount = softwareGl ? 3 : 6;
  for (let i = 0; i < troutCount; i++) {
    const tRoot = new THREE.Group();
    const tBody = new THREE.Mesh(troutBodyGeo, troutMat);
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.2);
    tailPivot.add(new THREE.Mesh(troutTailGeo, troutMat));
    const finL = new THREE.Mesh(troutFinGeo, troutMat);
    finL.position.set(-0.045, -0.02, 0.06);
    const finR = new THREE.Mesh(troutFinGeo, troutMat);
    finR.position.set(0.045, -0.02, 0.06);
    tRoot.add(tBody, tailPivot, finL, finR);
    tRoot.scale.setScalar(0.85 + (i % 3) * 0.18);
    wildlifeGroup.add(tRoot);

    troutAgents.push({
      root: tRoot,
      tailPivot,
      finL,
      finR,
      centerX: lakeCenterX + ((i % 2 === 0 ? -1 : 1) * (1.2 + (i % 3) * 0.9)),
      centerZ: -138 + (i - troutCount * 0.5) * 2.4,
      radiusX: 1.8 + (i % 3) * 0.6,
      radiusZ: 2.6 + (i % 2) * 1.1,
      baseY: -2.26 - (i % 3) * 0.04,
      speed: 0.42 + (i % 3) * 0.1,
      phase: i * 1.18,
    });
  }

  // =========================================================================
  // PER-FRAME BEHAVIOR, ZERO-SLIDE GAIT, SNOW GROUNDING & ANIMAL LODS
  // =========================================================================
  const update = (t: number, dt: number, camPos?: THREE.Vector3) => {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.08);
    furTimeUniform.value = t;

    // 1. Birds: Dynamic soaring/gliding + Perch-and-Takeoff + natural blinking
    for (let i = 0; i < birdAgents.length; i++) {
      const b = birdAgents[i];
      if (camPos && Math.abs(b.centerZ - camPos.z) > 115) {
        b.root.visible = false;
        continue;
      }
      b.root.visible = true;
      sampleFlightPoint(b, t, _posNow);
      sampleFlightPoint(b, t + 0.06, _posNext);
      sampleFlightPoint(b, t + 0.18, _velNext);

      let perchBlend = 0;
      if (b.canPerch && b.perch) {
        const cycleU = ((t + b.phase * 3.1) % b.cyclePeriod) / b.cyclePeriod;
        if (cycleU > 0.52 && cycleU < 0.6) {
          perchBlend = THREE.MathUtils.smoothstep(cycleU, 0.52, 0.6);
        } else if (cycleU >= 0.6 && cycleU <= 0.88) {
          perchBlend = 1.0;
        } else if (cycleU > 0.88) {
          perchBlend = 1.0 - THREE.MathUtils.smoothstep(cycleU, 0.88, 1.0);
        }

        if (camPos && perchBlend > 0.01) {
          const distPerch = Math.hypot(
            b.perch.x - camPos.x,
            b.perch.y - camPos.y,
            b.perch.z - camPos.z
          );
          if (distPerch < 9.5) {
            perchBlend *= THREE.MathUtils.smoothstep(distPerch, 5.2, 9.5);
          }
        }
      }

      _vel.copy(_posNext).sub(_posNow).normalize();
      _velNext.sub(_posNext).normalize();
      const yawTurn = _vel.x * _velNext.z - _vel.z * _velNext.x;
      const bankRoll = THREE.MathUtils.clamp(yawTurn * 6.0, -0.52, 0.52);

      _lookMat.lookAt(_posNow, _posNext, _upVec);
      b.root.quaternion.setFromRotationMatrix(_lookMat);
      _eulerTmp.set(0, Math.PI, bankRoll, 'YXZ');
      _bankQuat.setFromEuler(_eulerTmp);
      b.root.quaternion.multiply(_bankQuat);

      if (perchBlend > 0.001 && b.perch) {
        _perchPos.set(b.perch.x, b.perch.y, b.perch.z);
        _posNow.lerp(_perchPos, perchBlend);
        _eulerTmp.set(0, b.perch.yaw, 0, 'YXZ');
        _perchQuat.setFromEuler(_eulerTmp);
        b.root.quaternion.slerp(_perchQuat, perchBlend);
      }
      b.root.position.copy(_posNow);

      const isTransition = perchBlend > 0.02 && perchBlend < 0.96;
      const glideCycle = Math.sin(t * 0.45 + b.phase * 1.7) * 0.5 + 0.5;
      const flapEnvelope = isTransition ? 1.25 : glideCycle > b.glideBias ? 1.0 : 0.1;
      const wingPhase = t * b.flapRate + b.phase * 3.0;
      const airFlap = Math.sin(wingPhase) * 0.54 * flapEnvelope + 0.05 * (1 - flapEnvelope);
      const airOuter = Math.sin(wingPhase - 0.65) * 0.42 * flapEnvelope - 0.06;

      const restBlend = THREE.MathUtils.smoothstep(perchBlend, 0.7, 1.0);
      b.innerWingR.rotation.z = THREE.MathUtils.lerp(airFlap, -1.06, restBlend);
      b.innerWingL.rotation.z = THREE.MathUtils.lerp(-airFlap, 1.06, restBlend);
      b.innerWingR.rotation.y = THREE.MathUtils.lerp(0, -1.16, restBlend);
      b.innerWingL.rotation.y = THREE.MathUtils.lerp(0, 1.16, restBlend);
      b.outerWingR.rotation.z = THREE.MathUtils.lerp(airOuter, 0.22, restBlend);
      b.outerWingL.rotation.z = THREE.MathUtils.lerp(-airOuter, -0.22, restBlend);
      b.outerWingR.rotation.y = THREE.MathUtils.lerp(0, -0.36, restBlend);
      b.outerWingL.rotation.y = THREE.MathUtils.lerp(0, 0.36, restBlend);

      const landingFlare = isTransition ? Math.sin(perchBlend * Math.PI) * -0.35 : 0;
      b.bodyGroup.rotation.x = THREE.MathUtils.lerp(landingFlare, -0.34, restBlend);
      b.legsGroup.rotation.x = THREE.MathUtils.lerp(0.68, 0.3, restBlend);
      b.headPivot.rotation.y = restBlend * Math.sin(t * 1.9 + b.phase * 2.0) * 0.45;
      b.headPivot.rotation.x = restBlend * (0.24 + Math.sin(t * 2.7 + b.phase) * 0.1);
      b.tailFan.rotation.x = THREE.MathUtils.lerp(
        Math.sin(t * 1.2 + b.phase) * 0.08 + landingFlare * 0.4,
        -0.28,
        restBlend
      );
      const tailSplay = 1.0 + Math.abs(landingFlare) * 0.45;
      b.tailFan.scale.x = THREE.MathUtils.lerp(tailSplay, 0.74, restBlend);

      // Periodic eyelid blink while perched/close
      b.blinkTimer -= safeDt;
      if (b.blinkTimer <= 0) b.blinkTimer = 2.6 + ((b.phase * 1.7) % 3.4);
      const isBlinking = b.blinkTimer < 0.14;
      const blinkScaleY = isBlinking ? 0.95 : 0.28;
      const blinkRotX = isBlinking ? 0.35 : -0.22;
      b.eyelidL.scale.y = blinkScaleY;
      b.eyelidR.scale.y = blinkScaleY;
      b.eyelidL.rotation.x = blinkRotX;
      b.eyelidR.rotation.x = blinkRotX;
    }

    // 2. Quadrupeds: Independent Personalities, Distance LOD Tiers, Grounded Feet & Blinking
    for (let i = 0; i < quadrupedAgents.length; i++) {
      const q = quadrupedAgents[i];
      const distToCam = camPos
        ? Math.hypot(q.posX - camPos.x, q.posZ - camPos.z)
        : 12.0;

      if (distToCam > 96) {
        q.root.visible = false;
        q.stateTimer -= safeDt;
        continue;
      }
      q.root.visible = true;

      // 3-Tier Camera Distance LOD switching (zero-allocation detail toggling)
      const isCloseTier = distToCam < 28;
      const isMidTier = distToCam < 58;
      for (let d = 0; d < q.closeDetailObjs.length; d++) {
        q.closeDetailObjs[d].visible = isCloseTier;
      }
      for (let d = 0; d < q.midDetailObjs.length; d++) {
        q.midDetailObjs[d].visible = isMidTier;
      }

      q.stateTimer -= safeDt;
      const isTimidValley =
        !q.useCliffHeight &&
        (q.species === 'deer' || q.species === 'fox') &&
        q.personality !== 'calm';
      let paceBoost = 1.0;

      // Calm species-dependent reaction when visitor enters intimate valley clearing distance
      if (isTimidValley && camPos && distToCam < 7.2) {
        const awayX = q.posX - camPos.x;
        const awayZ = q.posZ - camPos.z;
        const awayLen = Math.max(0.01, Math.hypot(awayX, awayZ));
        const desiredX = q.posX + (awayX / awayLen) * 2.4;
        const desiredZ = q.posZ + (awayZ / awayLen) * 2.4;
        const offOx = desiredX - q.originX;
        const offOz = desiredZ - q.originZ;
        const offDist = Math.hypot(offOx, offOz);
        const maxClearing = q.roamRadius * 1.45;
        let candX = offDist > maxClearing ? q.originX + (offOx / offDist) * maxClearing : desiredX;
        let candZ = offDist > maxClearing ? q.originZ + (offOz / offDist) * maxClearing : desiredZ;
        if (riverChannelFactor && riverChannelFactor(candX, candZ) > 0.14) {
          candX = q.originX;
          candZ = q.originZ;
        }
        q.targetX = candX;
        q.targetZ = candZ;
        q.state = 'move';
        q.stateTimer = Math.max(q.stateTimer, 2.2);
        paceBoost = 1.38;
      } else if (q.stateTimer <= 0) {
        const roll = nextRand(q);
        if (q.state === 'move') {
          if (q.waterSpot && Math.hypot(q.posX - q.waterSpot.x, q.posZ - q.waterSpot.z) < 0.48) {
            q.state = 'drink';
            q.stateTimer = 4.4 + nextRand(q) * 3.0;
          } else if (q.canGraze && roll < (q.personality === 'forager' ? 0.58 : 0.45)) {
            q.state = 'graze';
            q.stateTimer = 3.2 + nextRand(q) * 4.0;
          } else if (q.canSniff && roll < 0.54) {
            q.state = 'sniff';
            q.stateTimer = 2.6 + nextRand(q) * 2.5;
          } else if (roll > (q.personality === 'calm' ? 0.62 : 0.80)) {
            q.state = 'rest';
            q.stateTimer = 7.5 + nextRand(q) * 5.5;
          } else {
            q.state = 'idle_look';
            q.stateTimer = 2.8 + nextRand(q) * 3.8;
          }
        } else {
          if (q.canDrink && q.waterSpot && roll < 0.24) {
            q.targetX = q.waterSpot.x;
            q.targetZ = q.waterSpot.z;
          } else {
            // Sample safe waypoint clear of river channel & obstacles
            for (let tries = 0; tries < 5; tries++) {
              const ang = nextRand(q) * Math.PI * 2;
              const dist = q.roamRadius * (0.35 + nextRand(q) * 0.65);
              const tx = q.originX + Math.cos(ang) * dist;
              const tz = q.originZ + Math.sin(ang) * dist;
              if (!riverChannelFactor || riverChannelFactor(tx, tz) < 0.12) {
                q.targetX = tx;
                q.targetZ = tz;
                break;
              }
            }
          }
          q.state = 'move';
          q.stateTimer = 3.6 + nextRand(q) * 4.5;
        }
      }

      let stepDist = 0;
      let moveSpeedFactor = 0;
      if (q.state === 'move') {
        const dx = q.targetX - q.posX;
        const dz = q.targetZ - q.posZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.16) {
          if (q.waterSpot && Math.hypot(q.posX - q.waterSpot.x, q.posZ - q.waterSpot.z) < 0.48) {
            q.state = 'drink';
            q.stateTimer = 4.4 + nextRand(q) * 3.0;
          } else {
            q.state = q.canGraze ? 'graze' : q.canSniff ? 'sniff' : 'idle_look';
            q.stateTimer = 2.8 + nextRand(q) * 3.2;
          }
        } else {
          let steerX = dx / dist;
          let steerZ = dz / dist;
          for (let o = 0; o < obstacles.length; o++) {
            const obs = obstacles[o];
            const odx = q.posX - obs.x;
            const odz = q.posZ - obs.z;
            const oDist = Math.hypot(odx, odz);
            const avoidR = obs.radius + 0.72;
            if (oDist > 0.01 && oDist < avoidR) {
              const push = (avoidR - oDist) / avoidR;
              steerX += (odx / oDist) * push * 1.5;
              steerZ += (odz / oDist) * push * 1.5;
            }
          }
          const desiredYaw = Math.atan2(steerX, steerZ);
          const diff = wrapAngleDiff(desiredYaw, q.yaw);
          q.yaw += diff * Math.min(1, safeDt * 3.6);
          const turnAlign = Math.max(0.24, Math.cos(Math.min(Math.PI * 0.5, Math.abs(diff))));
          stepDist = Math.min(dist, q.walkSpeed * paceBoost * turnAlign * safeDt);
          const nextX = q.posX + Math.sin(q.yaw) * stepDist;
          const nextZ = q.posZ + Math.cos(q.yaw) * stepDist;
          // Prevent accidental wading into deep stream channel unless approaching bank drinkSpot
          if (
            q.waterSpot ||
            !riverChannelFactor ||
            riverChannelFactor(nextX, nextZ) < 0.16
          ) {
            q.posX = nextX;
            q.posZ = nextZ;
          } else {
            stepDist = 0;
            q.state = 'idle_look';
            q.stateTimer = 2.0;
          }
          moveSpeedFactor = stepDist > 0.0001 ? turnAlign * paceBoost : 0;
        }
      } else if (q.state === 'drink' && q.waterSpot) {
        const diff = wrapAngleDiff(q.waterSpot.yaw, q.yaw);
        q.yaw += diff * Math.min(1, safeDt * 3.0);
      }

      // Dual Front/Back Terrain Sampling for True Hoof/Paw Snow Contact & Slope Alignment
      const fwdX = Math.sin(q.yaw) * (q.wheelBase * 0.5 * q.scale);
      const fwdZ = Math.cos(q.yaw) * (q.wheelBase * 0.5 * q.scale);
      const yFront = sampleGroundY(q.posX + fwdX, q.posZ + fwdZ, q.useCliffHeight);
      const yBack = sampleGroundY(q.posX - fwdX, q.posZ - fwdZ, q.useCliffHeight);
      const gy = (yFront + yBack) * 0.5;
      const slopePitch = THREE.MathUtils.clamp(
        -Math.atan2(yFront - yBack, Math.max(0.2, q.wheelBase * q.scale)),
        -0.46,
        0.46
      );
      const snowSink = q.useCliffHeight ? 0.012 : 0.032;

      q.root.position.set(q.posX, gy - snowSink, q.posZ);
      q.root.rotation.y = q.yaw;
      q.bodyPivot.rotation.x = THREE.MathUtils.damp(
        q.bodyPivot.rotation.x,
        slopePitch * (1 - q.restBlend * 0.65),
        6.5,
        safeDt
      );

      // Subtle standing weight-shift sway + continuous ribcage respiration synced across shell layers
      const isResting = q.state === 'rest' && (!camPos || distToCam > 9.5 || q.personality === 'calm');
      q.restBlend = THREE.MathUtils.damp(q.restBlend, isResting ? 1 : 0, 2.8, safeDt);

      const breathCycleVal = Math.sin(t * 1.48 + q.phase);
      const breatheScale = 1 + breathCycleVal * 0.018;
      const baseTorsoY = q.species === 'leopard' ? 0.9 : 1.0;
      q.torso.scale.y = baseTorsoY * breatheScale;
      for (let sIdx = 0; sIdx < q.furShellMeshes.length; sIdx++) {
        q.furShellMeshes[sIdx].scale.y = baseTorsoY * breatheScale;
      }

      // Weight shift roll while standing alert / grazing
      const weightShift =
        moveSpeedFactor < 0.05 && q.restBlend < 0.2
          ? Math.sin(t * 0.55 + q.phase * 1.3) * 0.024
          : Math.sin(q.gaitPhase) * 0.018 * Math.min(1, moveSpeedFactor);
      q.bodyPivot.rotation.z = THREE.MathUtils.damp(q.bodyPivot.rotation.z, weightShift, 5.0, safeDt);

      // Zero-Slide Stride Sync: advance gaitPhase proportionally to actual world distance traveled
      if (stepDist > 0.0001) {
        q.gaitPhase += (stepDist / (q.strideWorldLen * q.scale)) * Math.PI * 2;
      }
      const strideStrength = Math.min(1.25, moveSpeedFactor) * (1 - q.restBlend);
      const pFL = q.gaitPhase;
      const pFR = q.gaitPhase + Math.PI;
      const pBL = q.gaitPhase + Math.PI;
      const pBR = q.gaitPhase;

      const applyLegCycle = (
        leg: ArticulatedLegRef,
        phaseVal: number,
        isFront: boolean
      ) => {
        const swing = Math.sin(phaseVal) * q.strideAmp * strideStrength;
        const lift = Math.max(0, Math.cos(phaseVal)) * 0.50 * strideStrength;

        const restHip = isFront ? -1.16 : 1.14;
        const restKnee = isFront ? 2.12 : -2.08;
        const restHock = isFront ? -0.94 : 1.04;

        const targetHip = THREE.MathUtils.lerp(leg.baseHipX + swing, restHip, q.restBlend);
        const targetKnee = THREE.MathUtils.lerp(
          leg.baseKneeX + (isFront ? lift : -lift * 0.75),
          restKnee,
          q.restBlend
        );
        const targetHock = THREE.MathUtils.lerp(
          leg.baseHockX + (isFront ? -lift * 0.55 : lift * 0.65),
          restHock,
          q.restBlend
        );

        leg.hip.rotation.x = THREE.MathUtils.damp(leg.hip.rotation.x, targetHip, 12.0, safeDt);
        leg.knee.rotation.x = THREE.MathUtils.damp(leg.knee.rotation.x, targetKnee, 12.0, safeDt);
        leg.hock.rotation.x = THREE.MathUtils.damp(leg.hock.rotation.x, targetHock, 12.0, safeDt);

        // Ankle / fetlock articulation keeps paw/hoof level with terrain during stance & curls on lift
        const netLimbRot = leg.hip.rotation.x + leg.knee.rotation.x + leg.hock.rotation.x;
        const swingCurl = lift * 0.52 * (1 - q.restBlend);
        leg.footPivot.rotation.x = -netLimbRot + swingCurl;
      };

      applyLegCycle(q.legFL, pFL, true);
      applyLegCycle(q.legFR, pFR, true);
      applyLegCycle(q.legBL, pBL, false);
      applyLegCycle(q.legBR, pBR, false);

      // Grounded vertical stride bob & snow-bed rest settle (calibrated per species height)
      const restDropY = -(q.hipHeight * 0.68);
      const walkBobY = Math.abs(Math.sin(q.gaitPhase)) * 0.02 * strideStrength;
      q.bodyPivot.position.y = THREE.MathUtils.lerp(walkBobY, restDropY, q.restBlend);

      // Subtle visitor awareness scaled by species temperament & distance
      const awarenessRadius = q.personality === 'curious' ? 18.0 : 14.5;
      const alertRaw =
        camPos && distToCam < awarenessRadius
          ? 1.0 - THREE.MathUtils.smoothstep(distToCam, 7.0, awarenessRadius)
          : 0.0;
      const alertBlend = alertRaw * (q.personality === 'calm' ? 0.55 : 0.92);

      const angleToCam = camPos ? Math.atan2(camPos.x - q.posX, camPos.z - q.posZ) : q.yaw;
      const attentiveYaw = THREE.MathUtils.clamp(wrapAngleDiff(angleToCam, q.yaw), -0.66, 0.66);

      const isGrazing = (q.state === 'graze' || q.state === 'drink') && alertBlend < 0.45 && q.restBlend < 0.2;
      const isSniffing = q.state === 'sniff' && alertBlend < 0.45 && q.restBlend < 0.2;

      const baseNeck = isGrazing
        ? q.baseNeckX + (q.state === 'drink' ? 1.02 : 0.86) + Math.sin(t * 1.6 + q.phase) * 0.06
        : isSniffing
          ? q.baseNeckX + 0.72 + Math.sin(t * 2.4 + q.phase) * 0.08
          : q.state === 'idle_look' || q.state === 'rest'
            ? q.baseNeckX - 0.1
            : q.baseNeckX + Math.sin(q.gaitPhase * 2.0) * 0.04 * strideStrength;
      const targetNeckX = THREE.MathUtils.lerp(baseNeck, q.baseNeckX - 0.14, alertBlend);

      const baseHeadY = isSniffing
        ? Math.sin(t * 3.4 + q.phase) * 0.34
        : isGrazing
          ? Math.sin(t * 0.7 + q.phase) * 0.14
          : q.state === 'idle_look' || q.state === 'rest'
            ? Math.sin(t * 0.85 + q.phase * 1.7) * 0.36
            : Math.sin(t * 0.5 + q.phase) * 0.1;
      const targetHeadY = THREE.MathUtils.lerp(baseHeadY, attentiveYaw, alertBlend * 0.84);

      const baseHeadX = isGrazing
        ? q.baseHeadX - 0.36 + Math.sin(t * 3.1 + q.phase) * 0.08
        : isSniffing
          ? q.baseHeadX - 0.22 + Math.sin(t * 4.5 + q.phase) * 0.06
          : q.baseHeadX + (q.state === 'idle_look' ? 0.08 : 0);
      const targetHeadX = THREE.MathUtils.lerp(baseHeadX, q.baseHeadX + 0.12, alertBlend);

      q.neckPivot.rotation.x = THREE.MathUtils.damp(q.neckPivot.rotation.x, targetNeckX, 4.5, safeDt);
      q.headPivot.rotation.y = THREE.MathUtils.damp(q.headPivot.rotation.y, targetHeadY, 4.5, safeDt);
      q.headPivot.rotation.x = THREE.MathUtils.damp(q.headPivot.rotation.x, targetHeadX, 4.5, safeDt);
      q.jawPivot.rotation.x = isGrazing
        ? Math.max(0, Math.sin(t * 5.2 + q.phase)) * 0.16
        : q.canGraze && q.restBlend > 0.6
          ? Math.max(0, Math.sin(t * 2.4 + q.phase)) * 0.06
          : 0;

      // Biological blinking on close-up mammals
      if (isCloseTier) {
        q.blinkTimer -= safeDt;
        if (q.blinkTimer <= 0) q.blinkTimer = 2.8 + nextRand(q) * 3.8;
        const blinkClose = q.blinkTimer < 0.15 ? Math.sin((q.blinkTimer / 0.15) * Math.PI) : 0;
        const lidPitch = THREE.MathUtils.lerp(-0.36, 0.38, blinkClose);
        q.eyelidL.rotation.x = lidPitch;
        q.eyelidR.rotation.x = lidPitch;
      }

      // Independent ear swivels (ears perk toward sound/visitor earlier than head turns)
      const earPulse = Math.pow(Math.max(0, Math.sin(t * 1.15 + q.phase * 2.3)), 8);
      const earSpread = THREE.MathUtils.lerp(0.44, 0.2, Math.min(1, alertRaw * 1.25));
      q.earL.rotation.z = earSpread + earPulse * 0.18;
      q.earR.rotation.z = -earSpread - Math.pow(Math.max(0, Math.cos(t * 0.95 + q.phase)), 10) * 0.18;
      q.earL.rotation.y = -0.2 + attentiveYaw * alertRaw * 0.35;
      q.earR.rotation.y = 0.2 + attentiveYaw * alertRaw * 0.35;

      // Fluid multi-segment tail motion
      const tailWave =
        Math.sin(t * 2.0 + q.phase) * (q.species === 'leopard' ? 0.34 : 0.2) * (1 - q.restBlend * 0.65);
      q.tailPivot.rotation.y = tailWave;
      q.tailPivot.rotation.x =
        (q.species === 'fox' ? -0.22 : q.species === 'leopard' ? -0.42 : -0.35) +
        Math.cos(t * 1.4 + q.phase) * 0.07;
      if (q.tailMidPivot) {
        q.tailMidPivot.rotation.y = Math.sin(t * 2.0 + q.phase - 0.6) * 0.26;
        q.tailMidPivot.rotation.x = 0.22 + Math.cos(t * 1.4 + q.phase) * 0.08;
      }
      if (q.tailTipPivot) {
        q.tailTipPivot.rotation.y = Math.sin(t * 2.0 + q.phase - 1.1) * 0.28;
        q.tailTipPivot.rotation.x = 0.18 + Math.cos(t * 1.5 + q.phase) * 0.08;
      }

      // Cold mountain air breath vapor synced to natural exhale phase
      if (isCloseTier) {
        const exhalePhase = (1 - breathCycleVal) * 0.5;
        if (breathCycleVal < -0.15) {
          const uBreath = THREE.MathUtils.clamp((exhalePhase - 0.58) / 0.42, 0, 1);
          q.breathMesh.visible = true;
          q.breathMesh.position.set(
            Math.sin(t * 2.2 + q.phase) * 0.02,
            -0.015 + uBreath * 0.14,
            (q.species === 'leopard' ? 0.24 : 0.28) + uBreath * 0.22
          );
          q.breathMesh.scale.setScalar(0.55 + uBreath * 1.5);
          q.breathMat.opacity = Math.sin(uBreath * Math.PI) * 0.22;
        } else {
          q.breathMesh.visible = false;
        }
      }
    }

    // 3. Winter Snow Hares: agile hop loops + twitching nose + ear perk + LOD fur shells
    for (let i = 0; i < hareAgents.length; i++) {
      const h = hareAgents[i];
      const distCamHare = camPos ? Math.hypot(h.originX - camPos.x, h.originZ - camPos.z) : 12.0;
      if (distCamHare > 68) {
        h.root.visible = false;
        continue;
      }
      h.root.visible = true;
      for (let s = 0; s < h.furShells.length; s++) {
        h.furShells[s].visible = distCamHare < 28;
      }

      const ang = t * h.speed + h.phase;
      const cycle = (t * 0.34 + h.phase) % 1.0;
      const isHopping = cycle < 0.62;
      const moveAngle = isHopping ? ang : ang - (cycle - 0.62) * h.speed * 0.85;
      const hx = h.originX + Math.cos(moveAngle) * h.radius;
      const hz = h.originZ + Math.sin(moveAngle) * h.radius;
      const hareAlert =
        distCamHare < 10.5 ? 1.0 - THREE.MathUtils.smoothstep(distCamHare, 5.0, 10.5) : 0;

      const nextHx = h.originX + Math.cos(moveAngle + 0.05) * h.radius;
      const nextHz = h.originZ + Math.sin(moveAngle + 0.05) * h.radius;
      const gy = terrainHeightAt(hx, hz) - 0.01;
      const hopPhase = Math.abs(Math.sin(t * 5.2 + h.phase));
      const hopY =
        isHopping || hareAlert > 0.45 ? Math.pow(hopPhase, 1.4) * (0.18 + hareAlert * 0.06) : 0;

      h.root.position.set(hx, gy + hopY, hz);
      h.root.rotation.y = Math.atan2(nextHx - hx, nextHz - hz);
      h.bodyPivot.rotation.x = isHopping ? Math.cos(t * 5.2 + h.phase) * 0.24 : 0.1;
      const legKick = isHopping ? Math.sin(t * 5.2 + h.phase) * 0.55 : 0;
      h.hindLegL.rotation.x = legKick;
      h.hindLegR.rotation.x = legKick;
      h.foreLegL.rotation.x = -legKick * 0.65;
      h.foreLegR.rotation.x = -legKick * 0.65;
      const earTwitch = Math.sin(t * 2.8 + h.phase * 1.9) * 0.1;
      const earPerk = THREE.MathUtils.lerp(0.2, 0.05, hareAlert);
      h.earL.rotation.z = earPerk + earTwitch;
      h.earR.rotation.z = -earPerk - earTwitch;
      h.headPivot.rotation.y = !isHopping ? Math.sin(t * 1.6 + h.phase) * 0.28 : 0;
      h.nosePivot.position.y = -0.01 + Math.sin(t * 11.0 + h.phase) * 0.003;
    }

    // 4. Alpine Brook Trout gliding beneath tarn water surface
    for (let i = 0; i < troutAgents.length; i++) {
      const tr = troutAgents[i];
      if (camPos && Math.abs(tr.centerZ - camPos.z) > 48) {
        tr.root.visible = false;
        continue;
      }
      tr.root.visible = true;
      const a = t * tr.speed + tr.phase;
      const aNext = a + 0.05;
      const tx = tr.centerX + Math.cos(a) * tr.radiusX;
      const tz = tr.centerZ + Math.sin(a * 1.5) * tr.radiusZ;
      const txNext = tr.centerX + Math.cos(aNext) * tr.radiusX;
      const tzNext = tr.centerZ + Math.sin(aNext * 1.5) * tr.radiusZ;
      tr.root.position.set(tx, tr.baseY + Math.sin(t * 1.1 + tr.phase) * 0.025, tz);
      tr.root.rotation.y = Math.atan2(txNext - tx, tzNext - tz);
      tr.tailPivot.rotation.y = Math.sin(t * 8.5 + tr.phase) * 0.36;
      tr.finL.rotation.z = Math.sin(t * 6.0 + tr.phase) * 0.25;
      tr.finR.rotation.z = -Math.sin(t * 6.0 + tr.phase) * 0.25;
    }
  };

  return {
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((tx) => tx.dispose());
      wildlifeGroup.removeFromParent();
    },
  };
}
