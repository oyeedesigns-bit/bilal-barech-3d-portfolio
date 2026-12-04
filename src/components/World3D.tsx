import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { isSoftwareWebGL } from '../three/webglUtils';
import { WORLD_DESTINATIONS } from '../three/worldDestinations';
import { createArcticEnvTexture, createIceMaterialLibrary } from '../three/iceMaterials';
import { buildSnowWorld, InteractiveTargetRecord } from '../three/snowWorldBuilder';
import { terrainHeightAt } from '../three/snowPropsBuilder';
import { WorldViewpoint } from '../three/worldDestinations';
import { useSpatialWorld } from '../context/SpatialWorldContext';

// Pre-allocated math objects outside render loop (zero GC)
const _camPos = new THREE.Vector3();
const _lookPos = new THREE.Vector3();
const _vpCamPos = new THREE.Vector3();
const _vpLookPos = new THREE.Vector3();
const _introCamPos = new THREE.Vector3();
const _introLookPos = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _fogTarget = new THREE.Color();
const _skyTarget = new THREE.Color();
const _accentTarget = new THREE.Color();
const _fogA = new THREE.Color();
const _fogB = new THREE.Color();
const _skyA = new THREE.Color();
const _skyB = new THREE.Color();
const _ndc = new THREE.Vector2();

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vWorldDir;

  uniform float uTime;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uAccent;

  float skyHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float skyNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), u.x),
      mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float skyFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * skyNoise(p);
      p = p * 2.06 + vec2(17.2, 9.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float upY = max(0.0, dir.y);

    // Cold-air Rayleigh zenith-to-horizon gradient + seamless misty horizon valley skirt
    float rayleighCurve = pow(1.0 - smoothstep(0.0, 0.72, upY), 1.65);
    vec3 col = mix(uSkyTop, uSkyHorizon, rayleighCurve);
    float lowerBlend = smoothstep(0.0, -0.14, dir.y);
    col = mix(col, uSkyHorizon * 0.96, lowerBlend);

    // High-altitude windswept winter cirrus wisps
    vec2 skyUv = dir.xz / max(0.12, abs(dir.y) + 0.14);
    float cirrusWarp = skyFbm(skyUv * 0.24 + vec2(uTime * 0.0025, -uTime * 0.0015));
    float cirrus = skyFbm(vec2(skyUv.x * 0.42 + cirrusWarp * 0.65 + uTime * 0.004, skyUv.y * 0.18));
    float cirrusMask = smoothstep(0.50, 0.78, cirrus) * smoothstep(0.04, 0.34, upY);
    col = mix(col, mix(uSkyHorizon * 1.08, vec3(0.90, 0.93, 0.96), 0.45), cirrusMask * 0.28);

    // Layered stratocumulus mountain clouds with soft underside ambient shading
    float warp = skyFbm(skyUv * 0.46 + vec2(uTime * 0.004, -uTime * 0.002));
    float cloudDensity = skyFbm(skyUv * 0.92 + vec2(warp * 0.85 + uTime * 0.0075, uTime * 0.003));
    float altFade = smoothstep(0.49, 0.72, h);
    float cloudLayer = smoothstep(0.43, 0.79, cloudDensity) * altFade;
    vec3 cloudLight = mix(uSkyHorizon * 1.10, vec3(0.91, 0.94, 0.96), 0.42);
    vec3 cloudUnder = uSkyTop * 0.86;
    col = mix(col, mix(cloudUnder, cloudLight, smoothstep(0.44, 0.80, cloudDensity)), cloudLayer * 0.54);

    // Subtle overcast winter sun Mie diffusion & silver cloud-edge transmission (zero bloom/neon)
    vec3 sunDir = normalize(vec3(0.46, 0.36, -0.81));
    float sunDot = max(0.0, dot(dir, sunDir));
    float sunHalo = pow(sunDot, 4.5) * 0.11 + pow(sunDot, 22.0) * 0.06;
    float breakTransmission = 1.0 - cloudLayer * 0.42;
    col += mix(vec3(0.95, 0.95, 0.93), uAccent, 0.10) * (sunHalo * breakTransmission);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// Soft volumetric drifting canyon mist skimming low across the crevasse & waterfalls
const MIST_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aAlpha;

  varying float vAlpha;

  uniform float uTime;
  uniform float uPixelRatio;

  void main() {
    vec3 pos = position;
    pos.x += sin(uTime * 0.18 + aPhase) * 2.2;
    pos.y += cos(uTime * 0.24 + aPhase * 1.4) * 0.22;
    pos.z += sin(uTime * 0.14 + aPhase * 0.8) * 0.8;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(1.5, -mvPosition.z);

    float nearFade = smoothstep(3.0, 10.0, dist);
    float farFade = 1.0 - smoothstep(42.0, 92.0, dist);
    vAlpha = aAlpha * nearFade * farFade;

    gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist), 6.0, 96.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const MIST_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  uniform vec3 uMistColor;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float soft = pow(max(0.0, 1.0 - d * 2.0), 2.4);
    gl_FragColor = vec4(uMistColor, clamp(soft * vAlpha, 0.0, 0.32));
  }
`;

// Multi-depth snow simulation:
// aMode = 0..0.35 background gentle mist, 0.35..0.75 mid crystal flakes, 0.75..1.0 low wind spindrift
const SNOW_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aDepthAlpha;
  attribute float aLayer;

  varying float vAlpha;
  varying float vCrystal;
  varying float vLayer;

  uniform float uTime;
  uniform float uCamZ;
  uniform float uPixelRatio;
  uniform float uWindStrength;

  void main() {
    vec3 pos = position;

    float isSpindrift = step(0.78, aLayer);
    float boxH = mix(22.0, 3.2, isSpindrift);
    float minY = mix(-3.2, -1.9, isSpindrift);

    // Wind gust surges across valley corridor synced with tree & water dynamics
    float windGust = (0.65 + 0.45 * sin(uTime * 0.25 + pos.z * 0.08)) * uWindStrength;

    float fall = mod(pos.y - uTime * aSpeed * mix(1.0, 0.35, isSpindrift) - minY, boxH) + minY;
    pos.y = fall;
    pos.x += sin(uTime * (0.48 + isSpindrift * 1.4) + aPhase) * mix(0.85, 2.4, isSpindrift) * windGust;

    // Wrap particles seamlessly around active camera Z
    float spanZ = 48.0;
    float relZ = mod(pos.z + uTime * isSpindrift * 1.15 - (uCamZ - 40.0), spanZ);
    pos.z = (uCamZ - 40.0) + relZ;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(1.0, -mvPosition.z);

    float nearFade = smoothstep(mix(1.3, 0.75, step(aLayer, 0.11)), mix(4.4, 2.2, step(aLayer, 0.11)), dist);
    float farFade = 1.0 - smoothstep(28.0, 46.0, dist);
    float bokehMask = step(aLayer, 0.11);
    vAlpha = aDepthAlpha * nearFade * farFade * mix(1.0, 0.42, bokehMask);
    vCrystal = fract(aPhase * 1.37);
    vLayer = aLayer;

    gl_PointSize = clamp(aSize * uPixelRatio * (mix(19.0, 26.0, bokehMask) / dist), 1.4, mix(15.0, 22.0, bokehMask));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SNOW_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vCrystal;
  varying float vLayer;

  void main() {
    if (vAlpha <= 0.005) discard;

    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float isNearBokeh = step(vLayer, 0.11);
    float soft = pow(max(0.0, 1.0 - d * 2.0), mix(1.9, 2.6, vLayer));
    float core = smoothstep(0.18, 0.0, d) * (1.0 - isNearBokeh * 0.72);
    float alpha = (soft * 0.62 + core * 0.46) * vAlpha;

    vec3 snowWhite = vec3(0.93, 0.94, 0.96);
    vec3 coldShade = vec3(0.83, 0.86, 0.90);
    vec3 col = mix(snowWhite, coldShade, vCrystal * 0.35);

    gl_FragColor = vec4(col, clamp(alpha * 0.85, 0.0, 0.78));
  }
`;

// Canopy snow-shedding flakes detaching from pine boughs during wind gusts
const CANOPY_DROP_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;

  varying float vAlpha;

  uniform float uTime;
  uniform float uCamZ;
  uniform float uPixelRatio;
  uniform float uWindStrength;

  void main() {
    vec3 pos = position;
    float gustWindow = smoothstep(0.95, 1.32, uWindStrength);
    float dropSpan = 6.6;
    float fallCycle = fract(uTime * 0.24 + aPhase);
    pos.y = 4.6 - fallCycle * dropSpan;
    pos.x += sin(uTime * 1.4 + aPhase * 8.0) * 0.9 * uWindStrength;

    float spanZ = 56.0;
    float relZ = mod(pos.z - (uCamZ - 46.0), spanZ);
    pos.z = (uCamZ - 46.0) + relZ;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(1.5, -mvPosition.z);
    float lifeFade = sin(fallCycle * 3.1415926);
    float distFade = smoothstep(3.0, 8.0, dist) * (1.0 - smoothstep(26.0, 44.0, dist));
    vAlpha = gustWindow * lifeFade * distFade * 0.55;

    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / dist), 1.5, 11.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const CANOPY_DROP_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.008) discard;
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = pow(max(0.0, 1.0 - d * 2.0), 2.1);
    gl_FragColor = vec4(0.92, 0.94, 0.96, clamp(soft * vAlpha, 0.0, 0.58));
  }
`;

// High-altitude alpine ridge snow-blow plumes streaming off summit crests
const RIDGE_PLUME_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;

  varying float vAlpha;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uWindStrength;

  void main() {
    float cycle = fract(uTime * 0.16 + aPhase);
    vec3 pos = position;
    pos.x += cycle * 15.0 * uWindStrength;
    pos.y += sin(cycle * 3.1415926) * 2.4 - cycle * 1.1;
    pos.z += sin(uTime * 0.4 + aPhase * 6.0) * 1.8;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(4.0, -mvPosition.z);
    float life = sin(cycle * 3.1415926);
    float distFade = smoothstep(18.0, 38.0, dist) * (1.0 - smoothstep(140.0, 235.0, dist));
    vAlpha = life * distFade * clamp(uWindStrength * 0.24, 0.08, 0.32);

    gl_PointSize = clamp(aSize * uPixelRatio * (52.0 / dist), 4.0, 68.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const RIDGE_PLUME_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.006) discard;
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = pow(max(0.0, 1.0 - d * 2.0), 2.2);
    gl_FragColor = vec4(0.89, 0.92, 0.95, clamp(soft * vAlpha, 0.0, 0.3));
  }
`;

function mapScrollToCurveT(scrollU: number): {
  curveT: number;
  destA: (typeof WORLD_DESTINATIONS)[number];
  destB: (typeof WORLD_DESTINATIONS)[number];
  localAlpha: number;
} {
  const u = THREE.MathUtils.clamp(scrollU, 0, 1);
  const lastIdx = WORLD_DESTINATIONS.length - 1;

  for (let i = 0; i < lastIdx; i++) {
    const a = WORLD_DESTINATIONS[i];
    const b = WORLD_DESTINATIONS[i + 1];
    if (u <= b.scrollU || i === lastIdx - 1) {
      const span = Math.max(0.0001, b.scrollU - a.scrollU);
      const localAlpha = THREE.MathUtils.clamp((u - a.scrollU) / span, 0, 1);
      const curveT = (i + localAlpha) / lastIdx;
      return { curveT, destA: a, destB: b, localAlpha };
    }
  }

  const end = WORLD_DESTINATIONS[lastIdx];
  return { curveT: 1, destA: end, destB: end, localAlpha: 1 };
}

export default function World3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const {
    zenMode,
    introState,
    skipIntro,
    tourActive,
    stopTour,
    scrollProgressRef,
    cameraWarpRef,
    heroDragRef,
    freeLookRef,
    activeProcessStage,
    selectedWorkCategory,
    hoveredWorkCategory,
    hovered3DTarget,
    setHovered3DTarget,
    setFocusedExpertiseIdx,
    activeViewpoint,
    focusViewpoint,
    clearViewpoint,
    navigateToSection,
    navigateToWorkCategory,
    openLogoFrom3D,
    openSocialFrom3D,
    openVideoFrom3D,
    openSeoFrom3D,
    openProjectFrom3D,
  } = useSpatialWorld();

  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const lastPointerClientRef = useRef({ x: 0, y: 0 });
  const hoveredIdRef = useRef<string | null>(null);
  const zenModeRef = useRef(zenMode);
  const introStateRef = useRef(introState);
  const introStartMsRef = useRef(performance.now());
  const tourActiveRef = useRef(tourActive);
  const processStageRef = useRef(activeProcessStage);
  const selectedWorkCatRef = useRef(selectedWorkCategory);
  const workCategoryRef = useRef(hoveredWorkCategory);
  const activeViewpointRef = useRef<WorldViewpoint | null>(activeViewpoint);

  const callbacksRef = useRef({
    skipIntro,
    stopTour,
    setHovered3DTarget,
    setFocusedExpertiseIdx,
    focusViewpoint,
    clearViewpoint,
    navigateToSection,
    navigateToWorkCategory,
    openLogoFrom3D,
    openSocialFrom3D,
    openVideoFrom3D,
    openSeoFrom3D,
    openProjectFrom3D,
  });

  useEffect(() => {
    zenModeRef.current = zenMode;
    if (zenMode) {
      hoveredIdRef.current = null;
      setHovered3DTarget(null);
    } else if (document.body.style.cursor === 'grab') {
      document.body.style.cursor = '';
    }
  }, [zenMode, setHovered3DTarget]);

  useLayoutEffect(() => {
    hoveredIdRef.current = hovered3DTarget?.id ?? null;
    const el = tooltipRef.current;
    if (!el || !hovered3DTarget) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tx = Math.min(Math.max(12, vw - 236), Math.max(12, lastPointerClientRef.current.x + 16));
    const ty = Math.min(Math.max(82, vh - 74), Math.max(82, lastPointerClientRef.current.y - 16));
    el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  }, [hovered3DTarget]);

  useEffect(() => {
    activeViewpointRef.current = activeViewpoint;
  }, [activeViewpoint]);

  useEffect(() => {
    if (introState === 'playing' && introStateRef.current !== 'playing') {
      introStartMsRef.current = performance.now();
    }
    introStateRef.current = introState;
  }, [introState]);

  useEffect(() => {
    tourActiveRef.current = tourActive;
  }, [tourActive]);

  useEffect(() => {
    processStageRef.current = activeProcessStage;
  }, [activeProcessStage]);

  useEffect(() => {
    selectedWorkCatRef.current = selectedWorkCategory;
  }, [selectedWorkCategory]);

  useEffect(() => {
    workCategoryRef.current = hoveredWorkCategory;
  }, [hoveredWorkCategory]);

  useEffect(() => {
    callbacksRef.current = {
      skipIntro,
      stopTour,
      setHovered3DTarget,
      setFocusedExpertiseIdx,
      focusViewpoint,
      clearViewpoint,
      navigateToSection,
      navigateToWorkCategory,
      openLogoFrom3D,
      openSocialFrom3D,
      openVideoFrom3D,
      openSeoFrom3D,
      openProjectFrom3D,
    };
  }, [
    skipIntro,
    stopTour,
    setHovered3DTarget,
    setFocusedExpertiseIdx,
    focusViewpoint,
    clearViewpoint,
    navigateToSection,
    navigateToWorkCategory,
    openLogoFrom3D,
    openSocialFrom3D,
    openVideoFrom3D,
    openSeoFrom3D,
    openProjectFrom3D,
  ]);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mqMotion.matches;
    let isMobile = window.innerWidth < 768;
    const softwareGl = isSoftwareWebGL();

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'block h-full w-full pointer-events-none';
    mountEl.appendChild(canvas);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: !softwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      mountEl.removeChild(canvas);
      setWebglFailed(true);
      return;
    }

    const getDpr = () =>
      softwareGl
        ? 1
        : isMobile
          ? Math.min(window.devicePixelRatio || 1, 1.35)
          : Math.min(window.devicePixelRatio || 1, 1.75);

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = getDpr();

    renderer.setClearColor(0x738496, 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(viewW, viewH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !softwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x738496);
    const fog = new THREE.FogExp2(0x9aa8b6, 0.0056);
    scene.fog = fog;

    const BASE_FOV = 45;
    const camera = new THREE.PerspectiveCamera(
      BASE_FOV,
      viewW / Math.max(1, viewH),
      0.15,
      360
    );
    camera.position.set(0, 1.82, 17.5);
    camera.layers.enable(1);

    let envTex: THREE.Texture;
    let materials: ReturnType<typeof createIceMaterialLibrary>;
    let world: ReturnType<typeof buildSnowWorld>;
    try {
      envTex = createArcticEnvTexture(renderer);
      scene.environment = envTex;

      // --- Overcast Winter Mountain Sky Dome ---
      const skyGeoInit = new THREE.SphereGeometry(280, 28, 18);
      skyGeoInit.dispose();

      materials = createIceMaterialLibrary(renderer, softwareGl);
      world = buildSnowWorld(materials, renderer, softwareGl);
      scene.add(world.root);
    } catch {
      renderer.dispose();
      if (canvas.parentNode === mountEl) {
        mountEl.removeChild(canvas);
      }
      setWebglFailed(true);
      return;
    }

    // --- Overcast Winter Mountain Sky Dome ---
    const skyGeo = new THREE.SphereGeometry(280, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uSkyTop: { value: new THREE.Color(0x738496) },
        uSkyHorizon: { value: new THREE.Color(0x9aa8b6) },
        uAccent: { value: new THREE.Color(0x7aa4b8) },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // --- Natural Overcast Winter Daylight Rig (Soft Sky + Raking Winter Sun + Ground Bounce) ---
    const hemiLight = new THREE.HemisphereLight(0xd8e1ea, 0x596470, 1.18);
    scene.add(hemiLight);

    const shadowMapSize = softwareGl ? 512 : isMobile ? 1024 : 2048;
    const keyLight = new THREE.DirectionalLight(0xf6f6f2, 1.72);
    keyLight.position.set(24, 23, 21);
    keyLight.castShadow = !softwareGl;
    keyLight.shadow.mapSize.width = shadowMapSize;
    keyLight.shadow.mapSize.height = shadowMapSize;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 96;
    const sb = isMobile ? 26 : 32;
    keyLight.shadow.camera.left = -sb;
    keyLight.shadow.camera.right = sb;
    keyLight.shadow.camera.top = sb;
    keyLight.shadow.camera.bottom = -sb;
    keyLight.shadow.bias = -0.00045;
    keyLight.shadow.normalBias = 0.036;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fillLight = new THREE.DirectionalLight(0xb5c4d2, 0.40);
    fillLight.position.set(-24, 15, -20);
    scene.add(fillLight);

    // --- Multi-Depth 3D Falling Snow + Spindrift Particles ---
    const snowCount = softwareGl ? 460 : isMobile ? 760 : 1750;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSizes = new Float32Array(snowCount);
    const snowSpeeds = new Float32Array(snowCount);
    const snowPhases = new Float32Array(snowCount);
    const snowAlphas = new Float32Array(snowCount);
    const snowLayers = new Float32Array(snowCount);

    for (let i = 0; i < snowCount; i++) {
      const layer = Math.random();
      snowLayers[i] = layer;
      snowPositions[i * 3] = (Math.random() - 0.5) * 48;
      snowPositions[i * 3 + 1] = Math.random() * 22 - 3.2;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      snowSizes[i] =
        layer < 0.11
          ? 7.5 + Math.random() * 6.5
          : layer < 0.35
            ? 2.8 + Math.random() * 4.2
            : layer < 0.78
              ? 5.2 + Math.random() * 7.8
              : 3.4 + Math.random() * 4.8;
      snowSpeeds[i] = 0.7 + Math.random() * 1.55;
      snowPhases[i] = Math.random() * Math.PI * 2;
      snowAlphas[i] = layer < 0.35 ? 0.24 + Math.random() * 0.35 : 0.35 + Math.random() * 0.55;
    }

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSizes, 1));
    snowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(snowSpeeds, 1));
    snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(snowPhases, 1));
    snowGeo.setAttribute('aDepthAlpha', new THREE.BufferAttribute(snowAlphas, 1));
    snowGeo.setAttribute('aLayer', new THREE.BufferAttribute(snowLayers, 1));

    const snowMat = new THREE.ShaderMaterial({
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uCamZ: { value: camera.position.z },
        uPixelRatio: { value: dpr },
        uWindStrength: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.frustumCulled = false;
    scene.add(snowPoints);

    // --- Wind-Triggered Canopy Snow Shedding Flakes beside Conifer Tree Belts ---
    const canopyDropCount = softwareGl ? 120 : isMobile ? 180 : 320;
    const canopyPos = new Float32Array(canopyDropCount * 3);
    const canopySizes = new Float32Array(canopyDropCount);
    const canopyPhases = new Float32Array(canopyDropCount);
    for (let i = 0; i < canopyDropCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      canopyPos[i * 3] = side * (7.2 + Math.random() * 14.5);
      canopyPos[i * 3 + 1] = 2.0;
      canopyPos[i * 3 + 2] = (Math.random() - 0.5) * 56.0;
      canopySizes[i] = 4.0 + Math.random() * 5.0;
      canopyPhases[i] = Math.random();
    }
    const canopyDropGeo = new THREE.BufferGeometry();
    canopyDropGeo.setAttribute('position', new THREE.BufferAttribute(canopyPos, 3));
    canopyDropGeo.setAttribute('aSize', new THREE.BufferAttribute(canopySizes, 1));
    canopyDropGeo.setAttribute('aPhase', new THREE.BufferAttribute(canopyPhases, 1));
    const canopyDropMat = new THREE.ShaderMaterial({
      vertexShader: CANOPY_DROP_VERTEX_SHADER,
      fragmentShader: CANOPY_DROP_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uCamZ: { value: camera.position.z },
        uPixelRatio: { value: dpr },
        uWindStrength: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const canopyDropPoints = new THREE.Points(canopyDropGeo, canopyDropMat);
    canopyDropPoints.frustumCulled = false;
    scene.add(canopyDropPoints);

    // --- Drifting Canyon Mist Layer over Crevasse Gorge, River & Waterfalls ---
    const mistCount = softwareGl ? 28 : isMobile ? 44 : 76;
    const mistPositions = new Float32Array(mistCount * 3);
    const mistSizes = new Float32Array(mistCount);
    const mistPhases = new Float32Array(mistCount);
    const mistAlphas = new Float32Array(mistCount);
    const mistAnchors = [-8.5, -18, -46, -70, -84, -108, -138];

    for (let i = 0; i < mistCount; i++) {
      const anchorZ = mistAnchors[i % mistAnchors.length];
      mistPositions[i * 3] = (Math.random() - 0.5) * 28;
      mistPositions[i * 3 + 1] = -1.8 + Math.random() * 1.9;
      mistPositions[i * 3 + 2] = anchorZ + (Math.random() - 0.5) * 14;
      mistSizes[i] = 16 + Math.random() * 20;
      mistPhases[i] = Math.random() * Math.PI * 2;
      mistAlphas[i] = 0.14 + Math.random() * 0.16;
    }

    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    mistGeo.setAttribute('aSize', new THREE.BufferAttribute(mistSizes, 1));
    mistGeo.setAttribute('aPhase', new THREE.BufferAttribute(mistPhases, 1));
    mistGeo.setAttribute('aAlpha', new THREE.BufferAttribute(mistAlphas, 1));

    const mistMat = new THREE.ShaderMaterial({
      vertexShader: MIST_VERTEX_SHADER,
      fragmentShader: MIST_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uMistColor: { value: new THREE.Color(0xc2ccd6) },
      },
      transparent: true,
      depthWrite: false,
    });

    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.frustumCulled = false;
    scene.add(mistPoints);

    // --- High-Summit Ridge Spindrift Plumes Blowing Across Alpine Crests ---
    const plumeAnchors: [number, number, number][] = [
      [-48, 28, -42],
      [52, 31, -68],
      [-54, 34, -124],
      [56, 35, -152],
      [-28, 42, -214],
      [34, 46, -238],
      [0, 52, -264],
    ];
    const plumesPerCrest = softwareGl ? 3 : 6;
    const ridgePlumeCount = plumeAnchors.length * plumesPerCrest;
    const plumePos = new Float32Array(ridgePlumeCount * 3);
    const plumeSizes = new Float32Array(ridgePlumeCount);
    const plumePhases = new Float32Array(ridgePlumeCount);
    for (let i = 0; i < ridgePlumeCount; i++) {
      const [ax, ay, az] = plumeAnchors[i % plumeAnchors.length];
      plumePos[i * 3] = ax + (Math.random() - 0.5) * 8;
      plumePos[i * 3 + 1] = ay + (Math.random() - 0.5) * 3;
      plumePos[i * 3 + 2] = az + (Math.random() - 0.5) * 10;
      plumeSizes[i] = 16 + Math.random() * 18;
      plumePhases[i] = Math.random();
    }
    const ridgePlumeGeo = new THREE.BufferGeometry();
    ridgePlumeGeo.setAttribute('position', new THREE.BufferAttribute(plumePos, 3));
    ridgePlumeGeo.setAttribute('aSize', new THREE.BufferAttribute(plumeSizes, 1));
    ridgePlumeGeo.setAttribute('aPhase', new THREE.BufferAttribute(plumePhases, 1));
    const ridgePlumeMat = new THREE.ShaderMaterial({
      vertexShader: RIDGE_PLUME_VERTEX_SHADER,
      fragmentShader: RIDGE_PLUME_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uWindStrength: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const ridgePlumePoints = new THREE.Points(ridgePlumeGeo, ridgePlumeMat);
    ridgePlumePoints.frustumCulled = false;
    scene.add(ridgePlumePoints);

    // --- Continuous 3D Splines Across All 8 Frozen World Destinations ---
    const cameraPath = new THREE.CatmullRomCurve3(
      WORLD_DESTINATIONS.map((d) => new THREE.Vector3(...d.camPos)),
      false,
      'centripetal',
      0.5
    );
    const lookTargetPath = new THREE.CatmullRomCurve3(
      WORLD_DESTINATIONS.map((d) => new THREE.Vector3(...d.lookAt)),
      false,
      'centripetal',
      0.5
    );

    // --- Cinematic Aerial Opening Sequence Curve (High Peaks -> Clouds -> Forest -> Valley Entrance) ---
    const INTRO_DURATION = 9.6;
    const introCamCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-19.5, 31.0, -196.0),
        new THREE.Vector3(12.5, 19.5, -130.0),
        new THREE.Vector3(-6.8, 8.2, -52.0),
        new THREE.Vector3(2.5, 3.6, -10.5),
        new THREE.Vector3(...WORLD_DESTINATIONS[0].camPos),
      ],
      false,
      'centripetal',
      0.5
    );
    const introLookCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(2.8, 11.2, -92.0),
        new THREE.Vector3(-2.6, 5.2, -60.0),
        new THREE.Vector3(0.4, 2.0, -18.5),
        new THREE.Vector3(0.2, 1.35, -4.0),
        new THREE.Vector3(...WORLD_DESTINATIONS[0].lookAt),
      ],
      false,
      'centripetal',
      0.5
    );

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const hitMeshes = world.interactiveTargets.map((t) => t.mesh);
    const targetByMesh = new Map<THREE.Object3D, InteractiveTargetRecord>();
    world.interactiveTargets.forEach((rec) => targetByMesh.set(rec.mesh, rec));

    let hoveredTarget: InteractiveTargetRecord | null = null;
    let lastRaycastTime = 0;

    if (!softwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Allow lazy per-frame compilation if pre-compile throws on a restricted driver
      }
    }

    let pointerNormX = 0;
    let pointerNormY = 0;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMovedDist = 0;
    let smoothYaw = 0;
    let smoothPitch = 0;
    let smoothZoom = 0;
    let viewpointBlend = 0;
    let lastVpCamX = 0;
    let lastVpCamY = 2;
    let lastVpCamZ = 0;
    let lastVpLookX = 0;
    let lastVpLookY = 1;
    let lastVpLookZ = -20;
    let workLatCamX = 0;
    let workLatLookX = 0;
    let parallaxX = 0;
    let parallaxY = 0;
    let smoothScroll = scrollProgressRef.current;
    let scrollVelocity = 0;
    let introWideFovBoost = 0;
    let gyroSmoothAngle = 0;
    let elapsedTotal = 0;
    let lastTime = performance.now();
    let lastRawFrameMs = lastTime;
    let avgFrameMs = 16.7;
    let qualityTier = 2;
    let lastQualitySwitchSec = 0;
    let frameId = 0;
    let loopRunning = false;
    let pageHidden = document.hidden;
    let contextLost = false;

    const applyQualityTier = (tier: number) => {
      if (qualityTier === tier) return;
      qualityTier = tier;
      const baseDpr = getDpr();
      const effectiveDpr =
        tier === 0 ? 1.0 : tier === 1 ? Math.min(baseDpr, 1.35) : baseDpr;
      if (effectiveDpr !== dpr) {
        dpr = effectiveDpr;
        renderer.setPixelRatio(dpr);
        renderer.setSize(viewW, viewH, false);
        snowMat.uniforms.uPixelRatio.value = dpr;
        canopyDropMat.uniforms.uPixelRatio.value = dpr;
        ridgePlumeMat.uniforms.uPixelRatio.value = dpr;
        mistMat.uniforms.uPixelRatio.value = dpr;
      }
      if (tier === 0) {
        snowGeo.setDrawRange(0, Math.floor(snowCount * 0.42));
        canopyDropPoints.visible = false;
        ridgePlumePoints.visible = false;
      } else if (tier === 1) {
        snowGeo.setDrawRange(0, Math.floor(snowCount * 0.65));
        canopyDropPoints.visible = false;
        ridgePlumePoints.visible = true;
      } else {
        snowGeo.setDrawRange(0, snowCount);
        canopyDropPoints.visible = true;
        ridgePlumePoints.visible = true;
      }
    };

    const positionTooltip = (cx: number, cy: number) => {
      lastPointerClientRef.current.x = cx;
      lastPointerClientRef.current.y = cy;
      const el = tooltipRef.current;
      if (!el) return;
      const tx = Math.min(Math.max(12, viewW - 236), Math.max(12, cx + 16));
      const ty = Math.min(Math.max(82, viewH - 74), Math.max(82, cy - 16));
      el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    };

    const syncHoverTarget = (
      hit: InteractiveTargetRecord | null,
      cx: number,
      cy: number
    ) => {
      positionTooltip(cx, cy);
      const nextId = hit?.id ?? null;
      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId;
        callbacksRef.current.setHovered3DTarget(
          hit
            ? {
                id: hit.id,
                label: hit.action.label,
                subtitle: hit.action.subtitle,
              }
            : null
        );
      }
      if (!isMobile) {
        if (freeLookRef.current.dragging) {
          document.body.style.cursor = 'grabbing';
        } else if (hit) {
          document.body.style.cursor = 'pointer';
        } else if (zenModeRef.current) {
          document.body.style.cursor = 'grab';
        } else if (document.body.style.cursor) {
          document.body.style.cursor = '';
        }
      }
    };

    const updateWorld = (
      t: number,
      dt: number,
      scrollVal: number,
      px: number,
      py: number
    ) => {
      const warp = cameraWarpRef.current;
      const free = freeLookRef.current;
      const { curveT, destA, destB, localAlpha } = mapScrollToCurveT(scrollVal);

      cameraPath.getPoint(curveT, _camPos);
      lookTargetPath.getPoint(curveT, _lookPos);

      // Subtle lateral exhibition framing when inspecting Work sub-categories
      const inWorkZone = scrollVal >= 0.42 && scrollVal <= 0.68;
      const activeWorkFocus = workCategoryRef.current ?? selectedWorkCatRef.current;
      let targetLatCam = 0;
      let targetLatLook = 0;
      if (inWorkZone) {
        if (activeWorkFocus === 'Logo & Branding') {
          targetLatCam = -1.65;
          targetLatLook = -3.75;
        } else if (activeWorkFocus === 'Social Media Design') {
          targetLatCam = 1.65;
          targetLatLook = 3.75;
        } else if (activeWorkFocus === 'AI Creative Work') {
          targetLatCam = -1.15;
          targetLatLook = -2.4;
        }
      }
      workLatCamX = THREE.MathUtils.damp(workLatCamX, targetLatCam, 3.8, dt);
      workLatLookX = THREE.MathUtils.damp(workLatLookX, targetLatLook, 3.8, dt);

      smoothYaw = THREE.MathUtils.damp(smoothYaw, free.yaw, 6.0, dt);
      smoothPitch = THREE.MathUtils.damp(smoothPitch, free.pitch, 6.0, dt);
      smoothZoom = THREE.MathUtils.damp(smoothZoom, free.zoom, 6.0, dt);

      const driftX = reducedMotion ? 0 : Math.sin(t * 0.22) * 0.14;
      const driftY = reducedMotion ? 0 : Math.cos(t * 0.17) * 0.08;
      const tourLookSway = tourActiveRef.current && !reducedMotion ? Math.sin(t * 0.28) * 1.1 : 0;

      // Blend cinematic aerial opening flight when introState === 'playing'
      if (introStateRef.current === 'playing' && !reducedMotion) {
        const rawElapsed = (performance.now() - introStartMsRef.current) / 1000;
        const linearU = THREE.MathUtils.clamp(rawElapsed / INTRO_DURATION, 0, 1);
        const easedU = linearU * linearU * (3 - 2 * linearU);
        introCamCurve.getPoint(easedU, _introCamPos);
        introLookCurve.getPoint(easedU, _introLookPos);
        introWideFovBoost = (1.0 - THREE.MathUtils.smoothstep(linearU, 0.35, 0.95)) * 4.5;

        const settleBlend = THREE.MathUtils.smoothstep(linearU, 0.86, 1.0);
        _camPos.lerpVectors(_introCamPos, _camPos, settleBlend);
        _lookPos.lerpVectors(_introLookPos, _lookPos, settleBlend);

        if (linearU >= 1.0) {
          introStateRef.current = 'done';
          introWideFovBoost = 0;
          callbacksRef.current.skipIntro();
        }
      } else {
        introWideFovBoost = 0;
      }

      // Smooth blend toward any clicked mountain ridge, waterfall, tarn, wildlife, or observatory viewpoint
      const activeVp = activeViewpointRef.current;
      if (activeVp) {
        lastVpCamX = THREE.MathUtils.damp(lastVpCamX, activeVp.camPos[0], 4.2, dt);
        lastVpCamY = THREE.MathUtils.damp(lastVpCamY, activeVp.camPos[1], 4.2, dt);
        lastVpCamZ = THREE.MathUtils.damp(lastVpCamZ, activeVp.camPos[2], 4.2, dt);
        lastVpLookX = THREE.MathUtils.damp(lastVpLookX, activeVp.lookAt[0], 4.2, dt);
        lastVpLookY = THREE.MathUtils.damp(lastVpLookY, activeVp.lookAt[1], 4.2, dt);
        lastVpLookZ = THREE.MathUtils.damp(lastVpLookZ, activeVp.lookAt[2], 4.2, dt);
      }
      viewpointBlend = THREE.MathUtils.damp(viewpointBlend, activeVp ? 1 : 0, 3.6, dt);
      if (viewpointBlend > 0.001) {
        _vpCamPos.set(lastVpCamX, lastVpCamY, lastVpCamZ);
        _vpLookPos.set(lastVpLookX, lastVpLookY, lastVpLookZ);
        _camPos.lerp(_vpCamPos, viewpointBlend);
        _lookPos.lerp(_vpLookPos, viewpointBlend);
      } else if (activeVp === null) {
        lastVpCamX = _camPos.x;
        lastVpCamY = _camPos.y;
        lastVpCamZ = _camPos.z;
        lastVpLookX = _lookPos.x;
        lastVpLookY = _lookPos.y;
        lastVpLookZ = _lookPos.z;
      }

      _forward.copy(_lookPos).sub(_camPos).normalize();

      const rawCamX =
        _camPos.x +
        driftX +
        px * 0.55 -
        smoothYaw * 2.4 +
        workLatCamX * (1 - viewpointBlend) +
        _forward.x * smoothZoom;
      const rawCamZ =
        _camPos.z - warp.pulse * warp.direction * 0.8 + _forward.z * smoothZoom;
      const groundSafeY = Math.max(terrainHeightAt(rawCamX, rawCamZ) + 0.72, -1.38);
      const rawCamY = Math.max(
        groundSafeY,
        _camPos.y + driftY + py * 0.3 + smoothPitch * 1.1 + _forward.y * smoothZoom
      );

      camera.position.set(rawCamX, rawCamY, rawCamZ);
      camera.lookAt(
        _lookPos.x + px * 0.25 + smoothYaw * 4.8 + workLatLookX * (1 - viewpointBlend) + tourLookSway,
        _lookPos.y + py * 0.16 + smoothPitch * 2.6,
        _lookPos.z
      );

      const targetFov =
        BASE_FOV + introWideFovBoost + warp.pulse * 4.5 + (zenModeRef.current ? 3.5 : 0);
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5.2, dt);
        camera.updateProjectionMatrix();
      }
      camera.rotation.z += warp.bank;

      skyMesh.position.copy(camera.position);
      const shadowTexel = (sb * 2) / shadowMapSize;
      const snappedTargetX = Math.round(camera.position.x / shadowTexel) * shadowTexel;
      const snappedTargetZ = Math.round((camera.position.z - 14) / shadowTexel) * shadowTexel;
      keyLight.target.position.set(snappedTargetX, -1.5, snappedTargetZ);
      keyLight.position.set(snappedTargetX + 24, 23, snappedTargetZ + 21);
      keyLight.target.updateMatrixWorld();

      _fogA.setHex(destA.fogHex);
      _fogB.setHex(destB.fogHex);
      _fogTarget.copy(_fogA).lerp(_fogB, localAlpha);
      fog.color.lerp(_fogTarget, 1 - Math.exp(-4.0 * dt));
      fog.density = THREE.MathUtils.damp(
        fog.density,
        THREE.MathUtils.lerp(destA.fogDensity, destB.fogDensity, localAlpha),
        4.0,
        dt
      );

      _skyA.setHex(destA.skyHex);
      _skyB.setHex(destB.skyHex);
      _skyTarget.copy(_skyA).lerp(_skyB, localAlpha);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_skyTarget, 1 - Math.exp(-4.0 * dt));
      }

      _accentTarget.setHex(destA.accentHex).lerp(_fogB.setHex(destB.accentHex), localAlpha);
      skyMat.uniforms.uTime.value = t;
      skyMat.uniforms.uSkyTop.value.lerp(_skyTarget, 1 - Math.exp(-4.0 * dt));
      skyMat.uniforms.uSkyHorizon.value.lerp(fog.color, 1 - Math.exp(-4.0 * dt));
      skyMat.uniforms.uAccent.value.lerp(_accentTarget, 1 - Math.exp(-4.0 * dt));

      const windStrength = reducedMotion ? 0 : 0.78 + 0.58 * (Math.sin(t * 0.14) * 0.5 + 0.5);
      snowMat.uniforms.uTime.value = reducedMotion ? 0 : t;
      snowMat.uniforms.uCamZ.value = camera.position.z;
      snowMat.uniforms.uWindStrength.value = windStrength;
      canopyDropMat.uniforms.uTime.value = reducedMotion ? 0 : t;
      canopyDropMat.uniforms.uCamZ.value = camera.position.z;
      canopyDropMat.uniforms.uWindStrength.value = windStrength;
      ridgePlumeMat.uniforms.uTime.value = reducedMotion ? 0 : t;
      ridgePlumeMat.uniforms.uWindStrength.value = windStrength;
      mistMat.uniforms.uTime.value = reducedMotion ? 0 : t;
      _fogA.copy(fog.color).lerp(_skyA.setHex(0xc8d2dc), 0.4);
      mistMat.uniforms.uMistColor.value.lerp(_fogA, 1 - Math.exp(-3.5 * dt));
      materials.timeUniform.value = reducedMotion ? 0 : t;
      materials.windUniform.value = windStrength;

      // Subtle drifting winter cloud shadow modulation across alpine daylight
      if (!reducedMotion) {
        const cloudDapple = Math.sin(t * 0.11) * 0.65 + Math.cos(t * 0.07) * 0.35;
        keyLight.intensity = 1.66 + cloudDapple * 0.12;
      }

      if (!reducedMotion) {
        world.updateLivingNature(t, dt, camera.position);
      }

      const heroBoost =
        heroDragRef.current.hovered || hoveredTarget?.id === 'hero-citadel-prism' ? 1 : 0;
      if (!reducedMotion) {
        world.heroPrism.rotation.y = t * (0.42 + heroBoost * 0.65);
        world.heroPrism.position.y = Math.sin(t * 1.4) * 0.16;
        world.heroOuterRing.rotation.z = t * 0.25;
        world.heroOuterRing.rotation.y = Math.sin(t * 0.35) * 0.3;
        world.aboutAstrolabeRing.rotation.y = t * 0.22;
        world.aboutAstrolabeRing.rotation.x = Math.cos(t * 0.18) * 0.25;
      }

      for (let i = 0; i < world.skillCrystalMeshes.length; i++) {
        const c = world.skillCrystalMeshes[i];
        if (!reducedMotion) {
          c.rotation.y = t * 0.45 + i * 1.1;
          c.position.y += Math.sin(t * 1.8 + i) * 0.0011;
        }
      }

      const activeCat = workCategoryRef.current;
      for (let i = 0; i < world.exhibitTotemGroups.length; i++) {
        const totem = world.exhibitTotemGroups[i];
        const isCatActive = activeCat === totem.category;
        const isRayHovered =
          hoveredTarget?.action.type === 'workCategory' &&
          hoveredTarget.action.category === totem.category;
        const targetOpacity = isRayHovered ? 0.95 : isCatActive ? 0.85 : 0.42;
        totem.glowMat.opacity = THREE.MathUtils.damp(
          totem.glowMat.opacity,
          targetOpacity,
          7.0,
          dt
        );
      }

      const stageAngle = processStageRef.current * (Math.PI * 0.36);
      gyroSmoothAngle = THREE.MathUtils.damp(gyroSmoothAngle, stageAngle, 4.5, dt);
      const [g1, g2, g3] = world.gyroRings;
      const idleSpin = reducedMotion ? 0 : t * 0.18;
      g1.rotation.set(gyroSmoothAngle * 0.5 + 0.3, idleSpin, gyroSmoothAngle * 0.35);
      g2.rotation.set(-gyroSmoothAngle * 0.65, -idleSpin * 1.3, 0.55);
      g3.rotation.set(gyroSmoothAngle * 0.9, gyroSmoothAngle * 0.7 + idleSpin * 1.6, 0.2);

      for (let i = 0; i < world.interactiveTargets.length; i++) {
        const rec = world.interactiveTargets[i];
        const isHovered = hoveredTarget === rec;
        const nextScale = THREE.MathUtils.damp(
          rec.visualGroup.scale.x,
          isHovered ? 1.07 : 1.0,
          8.0,
          dt
        );
        rec.visualGroup.scale.setScalar(nextScale);
        if (rec.ringMat && rec.action.type !== 'workCategory') {
          rec.ringMat.opacity = THREE.MathUtils.damp(
            rec.ringMat.opacity,
            isHovered ? 0.96 : 0.62,
            8.0,
            dt
          );
        }
      }
    };

    const renderStaticFrame = () => {
      updateWorld(0, 0.016, scrollProgressRef.current, 0, 0);
      renderer.render(scene, camera);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const scheduleNext = () => {
      if (reducedMotion || pageHidden || contextLost) {
        loopRunning = false;
        return;
      }
      if (softwareGl) {
        afterDraw(renderFrame);
      } else {
        frameId = requestAnimationFrame(renderFrame);
      }
    };

    const renderFrame = () => {
      if (pageHidden || contextLost) {
        loopRunning = false;
        return;
      }

      const now = performance.now();
      const rawFrameMs = now - lastRawFrameMs;
      lastRawFrameMs = now;
      if (!softwareGl && !reducedMotion && rawFrameMs > 4 && rawFrameMs < 180) {
        avgFrameMs = avgFrameMs * 0.92 + rawFrameMs * 0.08;
        if (elapsedTotal - lastQualitySwitchSec > 4.0) {
          if (avgFrameMs > 36 && qualityTier > 0) {
            applyQualityTier(qualityTier - 1);
            lastQualitySwitchSec = elapsedTotal;
          } else if (avgFrameMs > 27 && qualityTier === 2) {
            applyQualityTier(1);
            lastQualitySwitchSec = elapsedTotal;
          } else if (avgFrameMs < 19.5 && qualityTier < 2) {
            applyQualityTier(qualityTier + 1);
            lastQualitySwitchSec = elapsedTotal;
          }
        }
      }

      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;
      elapsedTotal += dt;

      const dampAlpha = 1 - Math.exp(-4.2 * dt);
      parallaxX += (pointerNormX - parallaxX) * dampAlpha;
      parallaxY += (pointerNormY - parallaxY) * dampAlpha;

      // Smooth keyboard open-world roaming (WASD / Arrow keys when not typing in form fields)
      if (pressedKeys.size > 0 && introStateRef.current === 'done' && !reducedMotion) {
        const moveFwd = (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) -
          (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0);
        const panYaw = (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0) -
          (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0);

        if (moveFwd !== 0) {
          const maxScroll = Math.max(
            1,
            document.documentElement.scrollHeight - window.innerHeight
          );
          const nextU = THREE.MathUtils.clamp(scrollProgressRef.current + moveFwd * 0.042 * dt, 0, 1);
          window.scrollTo({ top: nextU * maxScroll, behavior: 'auto' });
        }
        if (panYaw !== 0) {
          freeLookRef.current.yaw = THREE.MathUtils.clamp(
            freeLookRef.current.yaw + panYaw * 1.15 * dt,
            -1.55,
            1.55
          );
        }
      }

      // Autonomous Guided Cinematic Tour scroll advance
      if (tourActiveRef.current && introStateRef.current === 'done' && !reducedMotion) {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const nextU = scrollProgressRef.current + 0.019 * dt;
        if (nextU >= 0.996) {
          window.scrollTo({ top: maxScroll, behavior: 'auto' });
          tourActiveRef.current = false;
          callbacksRef.current.stopTour();
        } else {
          window.scrollTo({ top: nextU * maxScroll, behavior: 'auto' });
        }
      }

      // Critically damped second-order spring smoothing for natural camera acceleration & deceleration
      const omega = 7.4;
      const err = smoothScroll - scrollProgressRef.current;
      const expTerm = Math.exp(-omega * dt);
      const tempVel = (scrollVelocity + omega * err) * dt;
      scrollVelocity = (scrollVelocity - omega * tempVel) * expTerm;
      smoothScroll = THREE.MathUtils.clamp(
        scrollProgressRef.current + (err + tempVel) * expTerm,
        0,
        1
      );

      updateWorld(elapsedTotal, dt, smoothScroll, parallaxX, parallaxY);
      renderer.render(scene, camera);

      if (!reducedMotion) {
        scheduleNext();
      } else {
        loopRunning = false;
      }
    };

    const startLoop = () => {
      if (loopRunning || pageHidden || contextLost) return;
      if (reducedMotion) {
        renderStaticFrame();
        return;
      }
      loopRunning = true;
      const now = performance.now();
      lastTime = now;
      lastRawFrameMs = now;
      scheduleNext();
    };

    const onResize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      isMobile = viewW < 768;
      const baseDpr = getDpr();
      dpr = qualityTier === 0 ? 1.0 : qualityTier === 1 ? Math.min(baseDpr, 1.35) : baseDpr;

      renderer.setPixelRatio(dpr);
      renderer.setSize(viewW, viewH, false);
      camera.aspect = viewW / Math.max(1, viewH);
      camera.updateProjectionMatrix();
      snowMat.uniforms.uPixelRatio.value = dpr;
      canopyDropMat.uniforms.uPixelRatio.value = dpr;
      ridgePlumeMat.uniforms.uPixelRatio.value = dpr;
      mistMat.uniforms.uPixelRatio.value = dpr;

      if (reducedMotion && !contextLost) {
        renderStaticFrame();
      }
    };

    const isInteractiveDomTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el || typeof el.closest !== 'function') return false;
      return Boolean(
        el.closest(
          'a, button, input, select, textarea, label, [role="button"], [role="tab"], [role="dialog"], [data-interactive-surface="true"]'
        )
      );
    };

    const performRaycast = (clientX: number, clientY: number): InteractiveTargetRecord | null => {
      _ndc.x = (clientX / Math.max(1, viewW)) * 2 - 1;
      _ndc.y = -(clientY / Math.max(1, viewH)) * 2 + 1;
      raycaster.setFromCamera(_ndc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      return targetByMesh.get(hits[0].object) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isInteractiveDomTarget(e.target)) return;
      if (e.pointerType === 'touch' && !zenModeRef.current && !activeViewpointRef.current) return;
      if (introStateRef.current === 'playing') {
        introStateRef.current = 'done';
        callbacksRef.current.skipIntro();
      }
      if (tourActiveRef.current) {
        tourActiveRef.current = false;
        callbacksRef.current.stopTour();
      }
      freeLookRef.current.dragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragMovedDist = 0;
      if (!isMobile) {
        document.body.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = () => {
      freeLookRef.current.dragging = false;
      if (!isMobile) {
        document.body.style.cursor = hoveredTarget
          ? 'pointer'
          : zenModeRef.current
            ? 'grab'
            : '';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (freeLookRef.current.dragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMovedDist += Math.hypot(dx, dy);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        freeLookRef.current.yaw = THREE.MathUtils.clamp(
          freeLookRef.current.yaw + dx * 0.0045,
          -1.55,
          1.55
        );
        freeLookRef.current.pitch = THREE.MathUtils.clamp(
          freeLookRef.current.pitch + dy * 0.0035,
          -0.55,
          0.65
        );
      }

      if (isMobile) return;
      pointerNormX = (e.clientX / Math.max(1, viewW) - 0.5) * 2;
      pointerNormY = -(e.clientY / Math.max(1, viewH) - 0.5) * 2;

      if (!zenModeRef.current && isInteractiveDomTarget(e.target)) {
        if (hoveredTarget) {
          hoveredTarget = null;
          syncHoverTarget(null, e.clientX, e.clientY);
        } else if (document.body.style.cursor) {
          document.body.style.cursor = '';
        }
        return;
      }

      const now = performance.now();
      if (now - lastRaycastTime < 36) {
        if (hoveredTarget) {
          positionTooltip(e.clientX, e.clientY);
        }
        return;
      }
      lastRaycastTime = now;

      const hit = performRaycast(e.clientX, e.clientY);
      hoveredTarget = hit;
      syncHoverTarget(hit, e.clientX, e.clientY);
    };

    const onWindowClick = (e: MouseEvent) => {
      if (dragMovedDist > 8) {
        dragMovedDist = 0;
        return;
      }
      if (!zenModeRef.current && isInteractiveDomTarget(e.target)) return;
      if (isInteractiveDomTarget(e.target) && zenModeRef.current) return;

      const hit = performRaycast(e.clientX, e.clientY);
      if (!hit) return;

      const origin = {
        x: THREE.MathUtils.clamp(e.clientX / Math.max(1, viewW), 0.12, 0.88),
        y: THREE.MathUtils.clamp(1 - e.clientY / Math.max(1, viewH), 0.15, 0.85),
      };

      const act = hit.action;
      if (act.type === 'navigate') {
        callbacksRef.current.navigateToSection(act.section, origin);
      } else if (act.type === 'focusViewpoint') {
        callbacksRef.current.focusViewpoint(act.viewpointId, origin);
      } else if (act.type === 'expertise') {
        callbacksRef.current.setFocusedExpertiseIdx(act.index);
        callbacksRef.current.navigateToSection('expertise', origin);
      } else if (act.type === 'workCategory') {
        callbacksRef.current.navigateToWorkCategory(act.category, origin);
      } else if (act.type === 'openLogo') {
        callbacksRef.current.openLogoFrom3D(act.logoId, origin);
      } else if (act.type === 'openSocial') {
        callbacksRef.current.openSocialFrom3D(act.socialId, origin);
      } else if (act.type === 'openVideo') {
        callbacksRef.current.openVideoFrom3D(act.videoId, origin);
      } else if (act.type === 'openSeo') {
        callbacksRef.current.openSeoFrom3D(act.seoId, origin);
      } else if (act.type === 'openProject') {
        callbacksRef.current.openProjectFrom3D(act.projectId, origin);
      }
    };

    const onWheelZoom = (e: WheelEvent) => {
      if (!zenModeRef.current && !activeViewpointRef.current) return;
      if (isInteractiveDomTarget(e.target)) return;
      freeLookRef.current.zoom = THREE.MathUtils.clamp(
        freeLookRef.current.zoom - Math.sign(e.deltaY) * 0.45,
        -4.5,
        4.5
      );
    };

    const onScroll = () => {
      if (introStateRef.current === 'playing' && window.scrollY > 40) {
        introStateRef.current = 'done';
        callbacksRef.current.skipIntro();
      }
      if (reducedMotion && !contextLost) {
        renderStaticFrame();
      }
    };

    const onVisibilityChange = () => {
      pageHidden = document.hidden;
      if (!pageHidden && !reducedMotion && !contextLost) {
        startLoop();
      }
    };

    const onMotionChange = () => {
      reducedMotion = mqMotion.matches;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      loopRunning = false;
      startLoop();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      loopRunning = false;
      setWebglFailed(true);
    };

    const onContextRestored = () => {
      contextLost = false;
      setWebglFailed(false);
      startLoop();
    };

    const pressedKeys = new Set<string>();
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === 'KeyR') {
        callbacksRef.current.clearViewpoint();
        return;
      }
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        if (tourActiveRef.current) {
          tourActiveRef.current = false;
          callbacksRef.current.stopTour();
        }
        pressedKeys.add(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };

    const onWindowBlur = () => {
      pressedKeys.clear();
      freeLookRef.current.dragging = false;
      if (hoveredTarget) {
        hoveredTarget = null;
        syncHoverTarget(null, 0, 0);
      }
      document.body.style.cursor = '';
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onWindowClick);
    window.addEventListener('wheel', onWheelZoom, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('pointerleave', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    mqMotion.addEventListener('change', onMotionChange);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    startLoop();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onWindowClick);
      window.removeEventListener('wheel', onWheelZoom);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('pointerleave', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mqMotion.removeEventListener('change', onMotionChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.body.style.cursor = '';

      world.dispose();
      materials.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      canopyDropGeo.dispose();
      canopyDropMat.dispose();
      ridgePlumeGeo.dispose();
      ridgePlumeMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      envTex.dispose();
      scene.environment = null;
      renderer.dispose();

      if (canvas.parentNode === mountEl) {
        mountEl.removeChild(canvas);
      }
    };
  }, [scrollProgressRef, cameraWarpRef, heroDragRef, freeLookRef]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#6C7D8E] via-[#8999A8] to-[#B0BCC6]"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full opacity-75"
        >
          <polygon points="0,900 260,420 560,900" fill="#3B434C" />
          <polygon points="220,900 580,320 960,900" fill="#4C5560" />
          <polygon points="680,900 1080,360 1440,900" fill="#363D45" />
          <polygon points="580,320 660,440 500,450" fill="#E3E9EE" opacity="0.72" />
          <polygon points="1080,360 1165,480 995,485" fill="#E3E9EE" opacity="0.62" />
        </svg>
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#738496]">
      <div ref={mountRef} className="h-full w-full" />

      {/* Subtle floating 3D object tooltip positioned via GPU transform without React re-renders */}
      {hovered3DTarget && (
        <div
          ref={tooltipRef}
          className="pointer-events-none fixed top-0 left-0 z-40 rounded-lg border border-[#96B4C7]/55 bg-[#101822]/92 px-3 py-1.5 shadow-[0_10px_28px_rgba(6,12,20,0.45),inset_0_1px_0_rgba(240,245,249,0.16)] will-change-transform"
        >
          <p className="font-mono text-[10px] font-semibold tracking-wider text-[#9BC0D4] uppercase">
            {hovered3DTarget.label}
          </p>
          <p className="text-[11px] font-medium text-[#EEF3F7]">
            {hovered3DTarget.subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
