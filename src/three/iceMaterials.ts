import * as THREE from 'three';
import { createBrushedMetalTexture } from './webglUtils';
import {
  createBarkAlbedoTexture,
  createBarkNormalTexture,
  createBarkRoughnessTexture,
  createCloudPuffTexture,
  createConiferNeedleSpraySet,
  createFoliageTexture,
  createIceAlbedoTexture,
  createIceNormalTexture,
  createIceRoughnessTexture,
  createRockAlbedoTexture,
  createRockNormalTexture,
  createSnowBumpTexture,
  createSnowNormalTexture,
  createWaterNormalTexture,
  createWoodAlbedoTexture,
  createWoodNormalTexture,
} from './iceTextures';

export interface IceMaterialLibrary {
  clearIce: THREE.MeshPhysicalMaterial;
  frostedIce: THREE.MeshPhysicalMaterial;
  frostedGlass: THREE.MeshPhysicalMaterial;
  deepGlacialIce: THREE.MeshPhysicalMaterial;
  iceCaveWall: THREE.MeshPhysicalMaterial;
  glacialWaterfall: THREE.MeshPhysicalMaterial;
  frozenPathway: THREE.MeshPhysicalMaterial;
  frozenShoreIce: THREE.MeshPhysicalMaterial;
  mountainRiver: THREE.MeshPhysicalMaterial;
  alpineLake: THREE.MeshPhysicalMaterial;
  snowGround: THREE.MeshStandardMaterial;
  mountainSlope: THREE.MeshStandardMaterial;
  graniteRock: THREE.MeshStandardMaterial;
  pineTrunk: THREE.MeshStandardMaterial;
  scotsPineTrunk: THREE.MeshStandardMaterial;
  pineFoliage: THREE.MeshStandardMaterial;
  spruceFoliage: THREE.MeshStandardMaterial;
  blueSpruceFoliage: THREE.MeshStandardMaterial;
  firFoliage: THREE.MeshStandardMaterial;
  pineSnowCap: THREE.MeshStandardMaterial;
  alpineShrub: THREE.MeshStandardMaterial;
  timberWood: THREE.MeshStandardMaterial;
  silverTrim: THREE.MeshPhysicalMaterial;
  darkArcticSteel: THREE.MeshStandardMaterial;
  cyanAccent: THREE.MeshPhysicalMaterial;
  lavenderAccent: THREE.MeshPhysicalMaterial;
  lanternWarm: THREE.MeshStandardMaterial;
  beaconBeam: THREE.MeshBasicMaterial;
  shaftLightBeam: THREE.MeshBasicMaterial;
  crevasseGlow: THREE.MeshBasicMaterial;
  cloudPuffTexture: THREE.Texture;
  timeUniform: { value: number };
  windUniform: { value: number };
  textures: THREE.Texture[];
  dispose: () => void;
}

/**
 * Overcast Winter Mountain Daylight 360° PMREM environment panorama.
 * Captures cool zenith sky, soft alpine sun break, distant snow-capped mountain ridges,
 * and pale snow ground bounce so water, ice, and brushed steel reflect a real alpine horizon.
 */
export function createArcticEnvTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const domeGeo = new THREE.SphereGeometry(28, 32, 20);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float az = atan(d.x, -d.z);
        float horizonRidge = 0.045 + 0.042 * sin(az * 3.0 + 0.5) + 0.024 * cos(az * 7.0 - 0.8) + 0.012 * sin(az * 13.0);

        vec3 skyTop = vec3(0.45, 0.53, 0.62);
        vec3 skyHorizon = vec3(0.75, 0.80, 0.85);
        vec3 ridgeRock = vec3(0.28, 0.32, 0.37);
        vec3 ridgeSnow = vec3(0.78, 0.82, 0.86);
        vec3 groundBounce = vec3(0.76, 0.81, 0.86);

        float skyU = clamp((d.y - 0.02) / 0.85, 0.0, 1.0);
        vec3 col = mix(skyHorizon, skyTop, pow(skyU, 0.72));

        // Soft overcast sun break in northern/east quadrant
        vec3 sunDir = normalize(vec3(0.46, 0.36, -0.81));
        float sunAmt = pow(max(0.0, dot(d, sunDir)), 7.0);
        col += vec3(0.26, 0.25, 0.23) * sunAmt;

        // Distant snow-capped mountain silhouette ring on the reflection horizon
        if (d.y < horizonRidge && d.y > -0.04) {
          float snowSlope = smoothstep(-0.02, horizonRidge, d.y);
          col = mix(ridgeRock, ridgeSnow, snowSlope * 0.75);
        } else if (d.y <= -0.04) {
          col = mix(vec3(0.55, 0.61, 0.67), groundBounce, smoothstep(-0.04, -0.5, d.y));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(domeGeo, domeMat);
  envScene.add(dome);

  const target = pmrem.fromScene(envScene, 0.04);
  domeGeo.dispose();
  domeMat.dispose();
  pmrem.dispose();
  return target.texture;
}

function getWindVertexBeginSnippet(minHeight: number, tipFlutterScale: number): string {
  return `
    #ifdef USE_INSTANCING
      vec3 windOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float treeScaleH = max(0.5, length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2])));
    #else
      vec3 windOrigin = vec3(modelMatrix[3][0], modelMatrix[3][1], modelMatrix[3][2]);
      float treeScaleH = 1.0;
    #endif
    float treeSeed = fract(sin(dot(windOrigin.xz, vec2(12.9898, 78.233))) * 43758.5453);
    float freqMod = 0.88 + treeSeed * 0.24;
    float windWeight = smoothstep(${minHeight.toFixed(2)}, 6.2, position.y);
    float radialArm = smoothstep(0.20, 1.55, length(position.xz));

    // Coherent wind gust front sweeping diagonally through alpine forest groves
    vec2 gustDir = normalize(vec2(0.86, 0.50));
    float gustFront = dot(windOrigin.xz, gustDir);
    float gustPhase = uTime * 0.64 * freqMod - gustFront * 0.085;
    float gustWave =
      sin(gustPhase) * 0.56 +
      sin(gustPhase * 1.58 + treeSeed * 4.2) * 0.26 +
      cos(uTime * 0.25 - windOrigin.z * 0.032) * 0.32;
    float gust = gustWave * uWindStrength / sqrt(treeScaleH);

    // Secondary branch elastic heave + outer needle-tip flutter (zero flutter on trunks)
    float boughHeave =
      sin(uTime * 1.38 * freqMod + position.y * 0.9 + treeSeed * 6.28) *
      0.015 * windWeight * radialArm * uWindStrength * ${Math.min(0.6, tipFlutterScale).toFixed(2)};
    float needleFlutter =
      sin(uTime * 3.25 * freqMod + position.x * 3.4 + position.z * 2.9 + windOrigin.x) *
      0.019 * windWeight * radialArm * uWindStrength * ${tipFlutterScale.toFixed(2)};
    float lateralFlutter =
      cos(uTime * 2.85 * freqMod + position.z * 3.1 + windOrigin.z) *
      0.015 * windWeight * radialArm * uWindStrength * ${tipFlutterScale.toFixed(2)};

    float sway = windWeight * windWeight * 0.095;
    transformed.x += gust * sway * gustDir.x + needleFlutter;
    transformed.z += gust * sway * gustDir.y + lateralFlutter;
    transformed.y += boughHeave - abs(gust) * sway * 0.05;
  `;
}

function attachWindSwayShader(
  mat: THREE.MeshStandardMaterial,
  timeUniform: { value: number },
  windUniform: { value: number },
  key: string,
  minHeight = 0.85,
  tipFlutterScale = 1.0
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uWindStrength = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uTime;\nuniform float uWindStrength;`
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        ${getWindVertexBeginSnippet(minHeight, tipFlutterScale)}
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

function attachBarkShader(
  mat: THREE.MeshStandardMaterial,
  timeUniform: { value: number },
  windUniform: { value: number },
  key: string,
  isScotsPine: boolean
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uWindStrength = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        varying vec3 vBarkWorldPos;
        varying vec3 vBarkWorldNormal;
        varying float vBarkLocalY;
        varying float vBarkSeed;`
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        ${getWindVertexBeginSnippet(0.85, 0.08)}
        vBarkLocalY = position.y;
        vBarkSeed = treeSeed;
        vec3 bkWN = objectNormal;
        vec4 bkWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          bkWN = mat3(instanceMatrix) * bkWN;
          bkWP = instanceMatrix * bkWP;
        #endif
        bkWP = modelMatrix * bkWP;
        vBarkWorldPos = bkWP.xyz;
        vBarkWorldNormal = normalize(mat3(modelMatrix) * bkWN);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBarkWorldPos;
        varying vec3 vBarkWorldNormal;
        varying float vBarkLocalY;
        varying float vBarkSeed;
        float barkHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float barkNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(barkHash(i), barkHash(i + vec2(1.0, 0.0)), u.x),
            mix(barkHash(i + vec2(0.0, 1.0)), barkHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Root snowline damp darkening + canopy shadow gradient
        float dampRoot = smoothstep(0.0, 0.85, vBarkLocalY);
        diffuseColor.rgb *= mix(0.68, 1.0, dampRoot);
        float upperCanopyAO = mix(1.0, 0.82, smoothstep(1.2, 4.6, vBarkLocalY));
        diffuseColor.rgb *= upperCanopyAO;
        ${
          isScotsPine
            ? `
        // Scots pine hallmark: fissured dark lower trunk grading into warm terracotta/amber upper bark
        float scotsUpper = smoothstep(1.85, 3.45, vBarkLocalY);
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.85, diffuseColor.rgb * vec3(1.24, 0.96, 0.78), scotsUpper);
        `
            : `
        diffuseColor.rgb *= mix(0.88, 1.08, vBarkSeed);
        `
        }
        // Trace windward alpine frost dusted along upward/exposed bark grooves
        float barkUp = clamp(dot(normalize(vBarkWorldNormal), normalize(vec3(0.45, 0.72, 0.52))), 0.0, 1.0);
        float frostPatch = barkNoise(vec2(vBarkWorldPos.x * 2.2 + vBarkWorldPos.z * 2.2, vBarkLocalY * 3.8));
        float barkFrost = smoothstep(0.56, 0.88, barkUp + frostPatch * 0.25) * smoothstep(0.35, 1.6, vBarkLocalY);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.81, 0.86), barkFrost * 0.24);
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

function attachConiferFoliageShader(
  mat: THREE.MeshStandardMaterial,
  timeUniform: { value: number },
  windUniform: { value: number },
  key: string,
  minHeight = 0.75,
  tipFlutterScale = 1.0
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uWindStrength = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        varying vec3 vFoliageLocalPos;
        varying vec3 vFoliageWorldPos;
        varying vec2 vFoliageUv;
        varying float vFoliageTreeSeed;`
      )
      .replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vFoliageUv = uv;
        `
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        ${getWindVertexBeginSnippet(minHeight, tipFlutterScale)}
        vFoliageLocalPos = position;
        vFoliageTreeSeed = treeSeed;
        vec4 flWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          flWP = instanceMatrix * flWP;
        #endif
        flWP = modelMatrix * flWP;
        vFoliageWorldPos = flWP.xyz;
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFoliageLocalPos;
        varying vec3 vFoliageWorldPos;
        varying vec2 vFoliageUv;
        varying float vFoliageTreeSeed;`
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Interior crown ambient occlusion (shadowed inner trunk needles vs sunlit outer boughs)
        float crownRadius = length(vFoliageLocalPos.xz);
        float interiorAO = mix(0.62, 1.06, smoothstep(0.18, 1.05, crownRadius));
        float lowerShade = mix(0.84, 1.04, smoothstep(0.8, 4.6, vFoliageLocalPos.y));
        float boughSideShade = gl_FrontFacing ? 1.02 : 0.88;
        diffuseColor.rgb *= interiorAO * lowerShade * boughSideShade;
        // Subtle organic hue shift per bough cluster & new-growth tip lightness
        float tipLight = smoothstep(0.45, 0.96, vFoliageUv.y);
        diffuseColor.rgb *= mix(0.94, 1.07, tipLight * (0.5 + 0.5 * vFoliageTreeSeed));
        `
      )
      .replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        // Natural evergreen needle subsurface light transmission toward pale alpine winter sun
        vec3 wRayDir = normalize(vFoliageWorldPos - cameraPosition);
        vec3 winterSunDir = normalize(vec3(0.46, 0.36, -0.81));
        float backLight = pow(max(0.0, dot(wRayDir, winterSunDir)), 3.2);
        float thinMargin = smoothstep(0.32, 0.95, vFoliageUv.y) * smoothstep(0.25, 1.1, length(vFoliageLocalPos.xz));
        gl_FragColor.rgb += gl_FragColor.rgb * vec3(0.44, 0.56, 0.32) * (backLight * thinMargin * 0.42);
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

function attachBranchSnowShader(
  mat: THREE.MeshStandardMaterial,
  timeUniform: { value: number },
  windUniform: { value: number },
  key: string
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uWindStrength = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        varying vec3 vBranchSnowWorldPos;
        varying vec3 vBranchSnowWorldNormal;
        varying float vBranchSnowSeed;`
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        ${getWindVertexBeginSnippet(0.75, 0.30)}
        vBranchSnowSeed = treeSeed;
        vec3 bsWN = objectNormal;
        vec4 bsWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          bsWN = mat3(instanceMatrix) * bsWN;
          bsWP = instanceMatrix * bsWP;
        #endif
        bsWP = modelMatrix * bsWP;
        vBranchSnowWorldPos = bsWP.xyz;
        vBranchSnowWorldNormal = normalize(mat3(modelMatrix) * bsWN);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBranchSnowWorldPos;
        varying vec3 vBranchSnowWorldNormal;
        varying float vBranchSnowSeed;
        float bsHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float bsNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(bsHash(i), bsHash(i + vec2(1.0, 0.0)), u.x),
            mix(bsHash(i + vec2(0.0, 1.0)), bsHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Natural snow density variations & cool alpine sky shadow on undersides
        float snowClump = bsNoise(vBranchSnowWorldPos.xz * 2.4 + vec2(vBranchSnowWorldPos.y * 1.1));
        float upFace = clamp(normalize(vBranchSnowWorldNormal).y, 0.0, 1.0);
        vec3 shadowTint = vec3(0.73, 0.80, 0.88);
        vec3 crestTint = vec3(0.93, 0.95, 0.97);
        diffuseColor.rgb = mix(shadowTint, crestTint, smoothstep(0.15, 0.82, upFace));
        diffuseColor.rgb *= mix(0.91, 1.03, snowClump * 0.65 + vBranchSnowSeed * 0.35);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        float bSnowGrain = bsNoise(vBranchSnowWorldPos.xz * 4.2);
        roughnessFactor = mix(0.84, 0.96, bSnowGrain);
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

function attachGraniteSnowShader(
  mat: THREE.MeshStandardMaterial,
  key: string
): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRockWorldNormal;
        varying vec3 vRockWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec3 rockWN = objectNormal;
        vec4 rockWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          rockWN = mat3(instanceMatrix) * rockWN;
          rockWP = instanceMatrix * rockWP;
        #endif
        rockWP = modelMatrix * rockWP;
        vRockWorldNormal = normalize(mat3(modelMatrix) * rockWN);
        vRockWorldPos = rockWP.xyz;
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRockWorldNormal;
        varying vec3 vRockWorldPos;
        float rockHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float rockNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(rockHash(i), rockHash(i + vec2(1.0, 0.0)), u.x),
            mix(rockHash(i + vec2(0.0, 1.0)), rockHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float rNoiseA = rockNoise(vRockWorldPos.xz * 0.48 + vRockWorldPos.y * 0.16);
        float rNoiseB = rockNoise(vRockWorldPos.xz * 1.9 - vec2(vRockWorldPos.y * 0.45));
        float strataVar = rockNoise(vec2(vRockWorldPos.x * 0.35 + vRockWorldPos.z * 0.35, vRockWorldPos.y * 1.45));
        // Subtle natural granite mineral tonal variation & damp river-base darkening
        diffuseColor.rgb *= mix(0.84, 1.12, strataVar);
        float wetBase = 1.0 - smoothstep(-2.35, -1.35, vRockWorldPos.y);
        diffuseColor.rgb *= mix(1.0, 0.74, wetBase * 0.65);

        // Realistic alpine snow settling on upward-facing granite shelves & boulder crowns
        float upSlope = clamp(vRockWorldNormal.y, 0.0, 1.0);
        float snowNoiseMask = (rNoiseA * 0.65 + rNoiseB * 0.35) * 0.32;
        float snowMask = smoothstep(0.46, 0.78, upSlope + snowNoiseMask - 0.12);
        vec3 alpineSnowCol = mix(vec3(0.80, 0.84, 0.88), vec3(0.92, 0.94, 0.96), rNoiseB);
        diffuseColor.rgb = mix(diffuseColor.rgb, alpineSnowCol, snowMask * 0.9);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        float rockUpSlope = clamp(vRockWorldNormal.y, 0.0, 1.0);
        float wetRock = 1.0 - smoothstep(-2.35, -1.45, vRockWorldPos.y);
        roughnessFactor = mix(roughnessFactor, 0.56, wetRock * (1.0 - rockUpSlope) * 0.5);
        roughnessFactor = mix(roughnessFactor, 0.90, smoothstep(0.50, 0.80, rockUpSlope) * 0.65);
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

function attachSnowCrystalShader(
  mat: THREE.MeshStandardMaterial,
  key: string,
  glintIntensity: number
): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSnowWorldPos;
        varying vec3 vSnowWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 sWP = modelMatrix * vec4(transformed, 1.0);
        vSnowWorldPos = sWP.xyz;
        vSnowWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSnowWorldPos;
        varying vec3 vSnowWorldNormal;
        float snowHash21(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float snowNoise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(snowHash21(i), snowHash21(i + vec2(1.0, 0.0)), u.x),
            mix(snowHash21(i + vec2(0.0, 1.0)), snowHash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Multi-scale wind-packed snow density variation, sastrugi ripples & cold shadow scatter
        float driftA = snowNoise2(vSnowWorldPos.xz * 0.16);
        float driftB = snowNoise2(vSnowWorldPos.xz * 0.58 + vec2(driftA * 1.4, -driftA * 0.9));
        float driftBand = sin(vSnowWorldPos.x * 0.22 + sin(vSnowWorldPos.z * 0.13) * 1.8 + driftA * 2.1) * 0.5 + 0.5;
        float steepShade = 1.0 - smoothstep(0.45, 0.96, clamp(vSnowWorldNormal.y, 0.0, 1.0));
        vec3 coldSkyTint = vec3(0.84, 0.89, 0.95);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * coldSkyTint, driftBand * 0.11 + steepShade * 0.16);
        diffuseColor.rgb *= mix(0.94, 1.03, driftB);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        float snowCrust = snowNoise2(vSnowWorldPos.xz * 0.42);
        roughnessFactor = mix(0.82, 0.95, snowCrust);
        `
      )
      .replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        // Subtle subsurface ice-blue shadow bounce + crisp near-field crystal glints
        vec2 grainCell = floor(vSnowWorldPos.xz * 28.0);
        float grainSeed = snowHash21(grainCell);
        vec3 sViewDir = normalize(vViewPosition);
        float viewAlign = pow(max(0.0, dot(normalize(normal), sViewDir)), 2.2);
        float glintCell = step(0.989, grainSeed);
        float glintPhase = sin(grainSeed * 92.0 + dot(sViewDir, vec3(19.0, 13.0, 23.0)) * 5.0);
        float microGlint = glintCell * smoothstep(0.76, 0.99, glintPhase) * viewAlign;
        float nearDistFade = 1.0 - smoothstep(14.0, 44.0, length(vViewPosition));
        gl_FragColor.rgb += vec3(0.95, 0.96, 0.98) * (microGlint * ${glintIntensity.toFixed(3)} * nearDistFade);
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

function attachMountainGeologyShader(
  mat: THREE.MeshStandardMaterial,
  key: string
): void {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMtnWorldPos;
        varying vec3 vMtnWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 mWP = modelMatrix * vec4(transformed, 1.0);
        vMtnWorldPos = mWP.xyz;
        vMtnWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMtnWorldPos;
        varying vec3 vMtnWorldNormal;
        float mtnHash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float mtnNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mtnHash(i), mtnHash(i + vec2(1.0, 0.0)), u.x),
            mix(mtnHash(i + vec2(0.0, 1.0)), mtnHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float mtnFbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * mtnNoise(p);
            p = p * 2.13 + vec2(11.7, 7.3);
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // World-space geological strata, fracture fissures & elevation/slope snow accumulation
        vec3 mN = normalize(vMtnWorldNormal);
        float upSlope = clamp(mN.y, 0.0, 1.0);

        // Tilted tectonic granite strata + micro-fissure veins sampled in world coordinates (zero UV cliff stretching)
        vec2 rockCoord = vec2(vMtnWorldPos.x * 0.22 + vMtnWorldPos.z * 0.22, vMtnWorldPos.y * 0.58 + vMtnWorldPos.x * 0.09);
        float strataBand = mtnFbm(rockCoord);
        float crackDetail = mtnNoise(vMtnWorldPos.xz * 0.72 + vec2(0.0, vMtnWorldPos.y * 1.15));
        float fissureDark = smoothstep(0.68, 0.92, abs(crackDetail - 0.5) * 2.0);
        vec3 darkGranite = vec3(0.18, 0.21, 0.24);
        vec3 weatheredSlate = vec3(0.36, 0.40, 0.44);
        vec3 rockCol = mix(darkGranite, weatheredSlate, strataBand);
        rockCol *= mix(1.0, 0.66, fissureDark * 0.65);

        // Crevice & ridge snow: clings to ledges, couloirs, upper basins, and wind-packed ridges; sheds off sheer cliffs
        float creviceMask = mtnFbm(vMtnWorldPos.xz * 0.19 + vec2(vMtnWorldPos.y * 0.08));
        float fineEdge = mtnNoise(vMtnWorldPos.xz * 1.15 + vMtnWorldPos.y * 0.65);
        float altBoost = smoothstep(4.0, 34.0, vMtnWorldPos.y) * 0.14;
        float snowThreshold = upSlope + (creviceMask - 0.5) * 0.34 + (fineEdge - 0.5) * 0.12 + altBoost;
        float snowCoverage = smoothstep(0.50, 0.74, snowThreshold);

        // Wind-aspect shading: sunlit east/south snow slightly warmer, north/lee hollows cool alpine slate-blue
        float sunAspect = clamp(dot(mN, normalize(vec3(0.55, 0.62, 0.48))), 0.0, 1.0);
        vec3 shadowSnow = vec3(0.66, 0.73, 0.81);
        vec3 sunlitSnow = vec3(0.91, 0.93, 0.95);
        vec3 snowCol = mix(shadowSnow, sunlitSnow, 0.35 + sunAspect * 0.65);
        snowCol *= mix(0.94, 1.03, creviceMask);

        vec3 geoCol = mix(rockCol, snowCol, snowCoverage);
        // Subtle alpine talus frost dusting near valley floor
        float valleyFrost = (1.0 - smoothstep(-1.5, 5.5, vMtnWorldPos.y)) * smoothstep(0.28, 0.58, creviceMask);
        geoCol = mix(geoCol, shadowSnow * 0.92, valleyFrost * 0.28);
        diffuseColor.rgb = mix(diffuseColor.rgb, geoCol, 0.68);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        float mUp = clamp(normalize(vMtnWorldNormal).y, 0.0, 1.0);
        float rockGlaze = mtnNoise(vMtnWorldPos.xz * 0.6 + vMtnWorldPos.y * 0.8);
        float rockRough = mix(0.76, 0.94, rockGlaze);
        float snowRough = mix(0.84, 0.94, rockGlaze);
        roughnessFactor = mix(rockRough, snowRough, smoothstep(0.48, 0.76, mUp));
        `
      )
      .replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        // Subtle atmospheric aerial perspective tint on distant high ridges
        float mtnViewDist = length(vViewPosition);
        float mtnHaze = smoothstep(65.0, 260.0, mtnViewDist) * 0.14;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.65, 0.72, 0.79), mtnHaze);
        `
      );
  };
  mat.customProgramCacheKey = () => key;
}

export function createIceMaterialLibrary(
  renderer: THREE.WebGLRenderer,
  softwareGl: boolean
): IceMaterialLibrary {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const iceAlbedo = createIceAlbedoTexture(maxAniso);
  const iceNormal = createIceNormalTexture(maxAniso);
  const iceRoughness = createIceRoughnessTexture(maxAniso);
  const snowNormal = createSnowNormalTexture(maxAniso);
  const snowBump = createSnowBumpTexture(maxAniso);
  const rockAlbedo = createRockAlbedoTexture(maxAniso);
  const rockNormal = createRockNormalTexture(maxAniso);
  const barkAlbedo = createBarkAlbedoTexture(maxAniso, 'conifer');
  const scotsBarkAlbedo = createBarkAlbedoTexture(maxAniso, 'scotsPine');
  const barkNormal = createBarkNormalTexture(maxAniso);
  const barkRoughness = createBarkRoughnessTexture(maxAniso);
  const foliageTex = createFoliageTexture(maxAniso);
  const pineSpray = createConiferNeedleSpraySet('pine', maxAniso);
  const firSpray = createConiferNeedleSpraySet('fir', maxAniso);
  const spruceSpray = createConiferNeedleSpraySet('spruce', maxAniso);
  const blueSpruceSpray = createConiferNeedleSpraySet('blueSpruce', maxAniso);
  const waterNormal = createWaterNormalTexture(maxAniso);
  const woodAlbedo = createWoodAlbedoTexture(maxAniso);
  const woodNormal = createWoodNormalTexture(maxAniso);
  const cloudPuffTexture = createCloudPuffTexture();
  const brushedMetal = createBrushedMetalTexture();
  brushedMetal.colorSpace = THREE.NoColorSpace;
  brushedMetal.anisotropy = maxAniso;

  const timeUniform = { value: 0 };
  const windUniform = { value: 1.0 };

  const textures: THREE.Texture[] = [
    iceAlbedo,
    iceNormal,
    iceRoughness,
    snowNormal,
    snowBump,
    rockAlbedo,
    rockNormal,
    barkAlbedo,
    scotsBarkAlbedo,
    barkNormal,
    barkRoughness,
    foliageTex,
    pineSpray.albedo,
    pineSpray.normal,
    firSpray.albedo,
    firSpray.normal,
    spruceSpray.albedo,
    spruceSpray.normal,
    blueSpruceSpray.albedo,
    blueSpruceSpray.normal,
    waterNormal,
    woodAlbedo,
    woodNormal,
    cloudPuffTexture,
    brushedMetal,
  ];

  // Real physical glacier ice (IOR 1.31, subtle sky Fresnel, zero neon glow)
  const clearIce = new THREE.MeshPhysicalMaterial({
    color: 0xd6e6ef,
    map: iceAlbedo,
    roughness: 0.18,
    roughnessMap: iceRoughness,
    metalness: 0.0,
    ior: 1.31,
    transmission: softwareGl ? 0 : 0.72,
    thickness: 1.6,
    attenuationColor: new THREE.Color(0x88abbd),
    attenuationDistance: 4.2,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    normalMap: iceNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    transparent: softwareGl,
    opacity: softwareGl ? 0.8 : 1.0,
    envMapIntensity: 0.9,
  });

  const frostedIce = new THREE.MeshPhysicalMaterial({
    color: 0xd9e3eb,
    map: iceAlbedo,
    roughness: 0.42,
    roughnessMap: iceRoughness,
    metalness: 0.0,
    ior: 1.31,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
    normalMap: iceNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    transparent: true,
    opacity: 0.92,
    envMapIntensity: 0.82,
  });

  const frostedGlass = new THREE.MeshPhysicalMaterial({
    color: 0xd5dfe6,
    roughness: 0.26,
    roughnessMap: iceRoughness,
    metalness: 0.02,
    ior: 1.5,
    clearcoat: 0.48,
    clearcoatRoughness: 0.2,
    transparent: true,
    opacity: 0.56,
    envMapIntensity: 0.92,
  });

  const deepGlacialIce = new THREE.MeshPhysicalMaterial({
    color: 0x628296,
    map: iceAlbedo,
    roughness: 0.28,
    roughnessMap: iceRoughness,
    metalness: 0.0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.24,
    normalMap: iceNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    envMapIntensity: 0.85,
  });

  const iceCaveWall = new THREE.MeshPhysicalMaterial({
    color: 0x5c798c,
    map: iceAlbedo,
    roughness: 0.34,
    roughnessMap: iceRoughness,
    metalness: 0.0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
    normalMap: iceNormal,
    normalScale: new THREE.Vector2(0.48, 0.48),
    side: THREE.DoubleSide,
    envMapIntensity: 0.78,
  });

  // Cold mountain waterfall: translucent glacier cascade + whitewater foam streaks (zero emissive)
  const glacialWaterfall = new THREE.MeshPhysicalMaterial({
    color: 0xdce6ec,
    map: iceAlbedo,
    roughness: 0.24,
    roughnessMap: iceRoughness,
    metalness: 0.0,
    clearcoat: 0.46,
    clearcoatRoughness: 0.16,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.32),
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 0.92,
  });

  glacialWaterfall.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFallUv;\nvarying vec3 vFallWorldPos;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvFallUv = uv;\nvFallWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying vec2 vFallUv;\nvarying vec3 vFallWorldPos;'
      )
      .replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        float streak = sin(vFallUv.x * 28.0 + sin(vFallUv.y * 9.0 + uTime * 0.9) * 0.8) * 0.5 + 0.5;
        float flow1 = sin(vFallUv.y * 24.0 + uTime * 3.1 + streak * 2.0) * 0.5 + 0.5;
        float flow2 = cos(vFallUv.y * 13.0 + uTime * 1.9 - vFallUv.x * 8.0) * 0.5 + 0.5;
        float spray = smoothstep(0.28, 0.0, vFallUv.y) * 0.34;
        float crestLip = smoothstep(0.86, 1.0, vFallUv.y) * 0.16;
        gl_FragColor.rgb = mix(
          gl_FragColor.rgb,
          vec3(0.92, 0.94, 0.96),
          clamp(streak * flow1 * 0.32 + flow2 * 0.14 + spray + crestLip, 0.0, 0.52)
        );
        `
      );
  };
  glacialWaterfall.customProgramCacheKey = () => 'glacialWaterfall-natural-v6';

  // Compacted ice/slate mountain walkway
  const frozenPathway = new THREE.MeshPhysicalMaterial({
    color: 0x52616e,
    map: iceAlbedo,
    roughness: 0.38,
    roughnessMap: iceRoughness,
    metalness: 0.04,
    clearcoat: 0.36,
    clearcoatRoughness: 0.26,
    normalMap: iceNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    envMapIntensity: 0.78,
  });

  const frozenShoreIce = new THREE.MeshPhysicalMaterial({
    color: 0xd4e0e8,
    map: iceAlbedo,
    roughness: 0.32,
    roughnessMap: iceRoughness,
    metalness: 0.0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    normalMap: iceNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 0.85,
  });

  // Cold alpine stream water reflecting pale overcast sky & whitewater ripples
  const mountainRiver = new THREE.MeshPhysicalMaterial({
    color: 0x243b4a,
    roughness: 0.12,
    metalness: 0.04,
    ior: 1.333,
    clearcoat: 0.72,
    clearcoatRoughness: 0.1,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.62, 0.62),
    transparent: true,
    opacity: 0.93,
    envMapIntensity: 1.12,
  });

  mountainRiver.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec2 vRiverUv;')
      .replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vRiverUv = uv;
        `
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.y += sin(uv.y * 42.0 - uTime * 2.2 + uv.x * 8.0) * 0.024 + cos(uv.y * 23.0 - uTime * 1.4 - uv.x * 11.0) * 0.012;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying vec2 vRiverUv;'
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
        #ifdef USE_NORMALMAP_OBJECTSPACE
          normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
          #ifdef FLIP_SIDED
            normal = - normal;
          #endif
          #ifdef DOUBLE_SIDED
            normal = normal * faceDirection;
          #endif
          normal = normalize( normalMatrix * normal );
        #elif defined( USE_NORMALMAP_TANGENTSPACE )
          vec2 flowUvA = vNormalMapUv + vec2(0.0, -uTime * 0.14);
          vec2 flowUvB = vNormalMapUv * 1.65 + vec2(uTime * 0.03, -uTime * 0.22);
          vec3 mapNA = texture2D( normalMap, flowUvA ).xyz * 2.0 - 1.0;
          vec3 mapNB = texture2D( normalMap, flowUvB ).xyz * 2.0 - 1.0;
          vec3 mapN = normalize(vec3((mapNA.xy + mapNB.xy) * 0.55 * normalScale, mapNA.z));
          normal = normalize( tbn * mapN );
        #elif defined( USE_BUMPMAP )
          normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
        #endif
        `
      )
      .replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        float bankDist = abs(vRiverUv.x - 0.5) * 2.0;
        float rippleA = sin(vRiverUv.y * 92.0 - uTime * 2.8 + sin(vRiverUv.x * 16.0) * 1.6);
        float rippleB = cos(vRiverUv.y * 54.0 - uTime * 1.8 - vRiverUv.x * 13.0);
        float glint = smoothstep(0.70, 0.99, rippleA * 0.55 + rippleB * 0.45);
        float edgeFoam = smoothstep(0.70, 0.97, bankDist + sin(vRiverUv.y * 42.0 - uTime * 1.9) * 0.09);
        float rapidsStreak = smoothstep(0.64, 0.96, sin(vRiverUv.x * 22.0 + rippleB * 1.2) * 0.5 + 0.5) * 0.20;
        vec3 viewD = normalize(vViewPosition);
        float waterFresnel = pow(1.0 - max(dot(normalize(normal), viewD), 0.0), 3.1);
        // Deep cold pool center vs pale overcast sky reflection at grazing angles
        gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(0.86, 1.04, bankDist), vec3(0.74, 0.80, 0.86), waterFresnel * 0.52);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.91, 0.93, 0.95), clamp(edgeFoam * 0.44 + rapidsStreak * 0.28 + glint * 0.16, 0.0, 0.56));
        `
      );
  };
  mountainRiver.customProgramCacheKey = () => 'mountainRiver-natural-v4';

  // Calm Alpine Tarn Lake: concentric/wind capillary ripples + icy shore depth transition + clear sky reflections
  const alpineLake = new THREE.MeshPhysicalMaterial({
    color: 0x1e3545,
    roughness: 0.09,
    metalness: 0.05,
    ior: 1.333,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    transparent: true,
    opacity: 0.92,
    envMapIntensity: 1.24,
  });

  alpineLake.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec2 vLakeUv;\nvarying vec3 vLakeWorldPos;')
      .replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vLakeUv = uv;
        vLakeWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        `
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 lkWP = modelMatrix * vec4(transformed, 1.0);
        transformed.y += sin(lkWP.x * 1.9 + uTime * 1.15) * 0.014 + cos(lkWP.z * 1.4 - uTime * 0.92) * 0.012;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec2 vLakeUv;\nvarying vec3 vLakeWorldPos;')
      .replace(
        '#include <normal_fragment_maps>',
        `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec2 lUvA = vLakeWorldPos.xz * 0.16 + vec2(uTime * 0.018, -uTime * 0.012);
          vec2 lUvB = vLakeWorldPos.xz * 0.28 + vec2(-uTime * 0.014, uTime * 0.02);
          vec3 lNA = texture2D( normalMap, lUvA ).xyz * 2.0 - 1.0;
          vec3 lNB = texture2D( normalMap, lUvB ).xyz * 2.0 - 1.0;
          vec3 lN = normalize(vec3((lNA.xy + lNB.xy) * 0.5 * normalScale, lNA.z));
          normal = normalize( tbn * lN );
        #endif
        `
      )
      .replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        float shoreDist = length(vLakeUv - vec2(0.5)) * 2.0;
        float shallowRim = smoothstep(0.68, 0.98, shoreDist);
        vec3 lakeViewD = normalize(vViewPosition);
        float lakeFresnel = pow(1.0 - max(dot(normalize(normal), lakeViewD), 0.0), 3.4);
        vec3 deepTarn = vec3(0.08, 0.16, 0.22);
        vec3 shallowIceWater = vec3(0.46, 0.58, 0.66);
        gl_FragColor.rgb = mix(mix(deepTarn, gl_FragColor.rgb, 0.72), shallowIceWater, shallowRim * 0.42);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.76, 0.82, 0.88), lakeFresnel * 0.58);
        `
      );
  };
  alpineLake.customProgramCacheKey = () => 'alpineLake-natural-v1';

  // Wind-packed natural winter snow: matte granular micro-roughness, subtle crystal glints
  const snowGround = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    normalMap: snowNormal,
    normalScale: new THREE.Vector2(0.54, 0.54),
    bumpMap: snowBump,
    bumpScale: 0.09,
    vertexColors: true,
    envMapIntensity: 0.48,
  });
  attachSnowCrystalShader(snowGround, 'snowGround-crystal-v2', 0.22);

  const mountainSlope = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02,
    normalMap: rockNormal,
    normalScale: new THREE.Vector2(0.76, 0.76),
    bumpMap: snowBump,
    bumpScale: 0.05,
    envMapIntensity: 0.45,
  });
  attachMountainGeologyShader(mountainSlope, 'mountainSlope-geology-v1');

  const graniteRock = new THREE.MeshStandardMaterial({
    color: 0x7b8085,
    map: rockAlbedo,
    roughness: 0.92,
    metalness: 0.03,
    normalMap: rockNormal,
    normalScale: new THREE.Vector2(0.98, 0.98),
    flatShading: false,
    envMapIntensity: 0.46,
  });
  attachGraniteSnowShader(graniteRock, 'graniteRock-topSnow-v1');

  const pineTrunk = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: barkAlbedo,
    normalMap: barkNormal,
    normalScale: new THREE.Vector2(1.38, 1.38),
    roughnessMap: barkRoughness,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.34,
  });
  attachBarkShader(pineTrunk, timeUniform, windUniform, 'tree-bark-conifer-v4', false);

  const scotsPineTrunk = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: scotsBarkAlbedo,
    normalMap: barkNormal,
    normalScale: new THREE.Vector2(1.42, 1.42),
    roughnessMap: barkRoughness,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.36,
  });
  attachBarkShader(scotsPineTrunk, timeUniform, windUniform, 'tree-bark-scots-v4', true);

  // Two-sided alpha-tested 3D conifer needle-spray bough cards with subsurface needle translucency
  const pineFoliage = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pineSpray.albedo,
    normalMap: pineSpray.normal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    alphaTest: 0.34,
    alphaToCoverage: !softwareGl,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.87,
    metalness: 0.0,
    envMapIntensity: 0.44,
  });
  attachConiferFoliageShader(pineFoliage, timeUniform, windUniform, 'tree-foliage-pine-v4', 0.75, 1.0);

  const spruceFoliage = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: spruceSpray.albedo,
    normalMap: spruceSpray.normal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    alphaTest: 0.34,
    alphaToCoverage: !softwareGl,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.44,
  });
  attachConiferFoliageShader(spruceFoliage, timeUniform, windUniform, 'tree-foliage-spruce-v4', 0.75, 0.92);

  const blueSpruceFoliage = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: blueSpruceSpray.albedo,
    normalMap: blueSpruceSpray.normal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    alphaTest: 0.34,
    alphaToCoverage: !softwareGl,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.0,
    envMapIntensity: 0.46,
  });
  attachConiferFoliageShader(blueSpruceFoliage, timeUniform, windUniform, 'tree-foliage-bluespruce-v4', 0.75, 0.90);

  const firFoliage = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: firSpray.albedo,
    normalMap: firSpray.normal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    alphaTest: 0.34,
    alphaToCoverage: !softwareGl,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.43,
  });
  attachConiferFoliageShader(firFoliage, timeUniform, windUniform, 'tree-foliage-fir-v4', 0.75, 0.96);

  const pineSnowCap = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.91,
    metalness: 0.0,
    normalMap: snowNormal,
    normalScale: new THREE.Vector2(0.44, 0.44),
    bumpMap: snowBump,
    bumpScale: 0.05,
    flatShading: false,
    envMapIntensity: 0.48,
  });
  attachBranchSnowShader(pineSnowCap, timeUniform, windUniform, 'tree-snowcap-v4');

  const alpineShrub = new THREE.MeshStandardMaterial({
    color: 0x384237,
    map: foliageTex,
    roughness: 0.94,
    metalness: 0.0,
    flatShading: false,
    envMapIntensity: 0.35,
  });
  attachWindSwayShader(alpineShrub, timeUniform, windUniform, 'shrub-wind-v3', 0.12, 0.6);

  const timberWood = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodAlbedo,
    normalMap: woodNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.44,
  });

  const silverTrim = new THREE.MeshPhysicalMaterial({
    color: 0xbac4ce,
    metalness: 0.86,
    roughness: 0.3,
    anisotropy: 0.65,
    roughnessMap: brushedMetal,
    bumpMap: brushedMetal,
    bumpScale: 0.014,
    clearcoat: 0.18,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.05,
  });

  const darkArcticSteel = new THREE.MeshStandardMaterial({
    color: 0x1e2630,
    metalness: 0.72,
    roughness: 0.42,
    roughnessMap: brushedMetal,
    envMapIntensity: 0.82,
  });

  // Zero-emissive architectural trim materials replacing glowing cyan & neon lavender
  const cyanAccent = new THREE.MeshPhysicalMaterial({
    color: 0x627d8f,
    roughness: 0.32,
    metalness: 0.52,
    clearcoat: 0.2,
    envMapIntensity: 0.85,
  });

  const lavenderAccent = new THREE.MeshPhysicalMaterial({
    color: 0x525d69,
    roughness: 0.38,
    metalness: 0.45,
    clearcoat: 0.16,
    envMapIntensity: 0.8,
  });

  // Restrained amber glass lens on stone-steel trail bollards (no additive glow)
  const lanternWarm = new THREE.MeshStandardMaterial({
    color: 0xd9b88c,
    roughness: 0.45,
    metalness: 0.05,
    emissive: 0x5c4324,
    emissiveIntensity: 0.28,
  });

  const beaconBeam = new THREE.MeshBasicMaterial({
    color: 0x9eb2c2,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    visible: false,
  });

  const shaftLightBeam = new THREE.MeshBasicMaterial({
    color: 0xd9e3ec,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    visible: false,
  });

  const crevasseGlow = new THREE.MeshBasicMaterial({
    color: 0x3b4d5c,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    visible: false,
  });

  const materials: THREE.Material[] = [
    clearIce,
    frostedIce,
    frostedGlass,
    deepGlacialIce,
    iceCaveWall,
    glacialWaterfall,
    frozenPathway,
    frozenShoreIce,
    mountainRiver,
    alpineLake,
    snowGround,
    mountainSlope,
    graniteRock,
    pineTrunk,
    scotsPineTrunk,
    pineFoliage,
    spruceFoliage,
    blueSpruceFoliage,
    firFoliage,
    pineSnowCap,
    alpineShrub,
    timberWood,
    silverTrim,
    darkArcticSteel,
    cyanAccent,
    lavenderAccent,
    lanternWarm,
    beaconBeam,
    shaftLightBeam,
    crevasseGlow,
  ];

  return {
    clearIce,
    frostedIce,
    frostedGlass,
    deepGlacialIce,
    iceCaveWall,
    glacialWaterfall,
    frozenPathway,
    frozenShoreIce,
    mountainRiver,
    alpineLake,
    snowGround,
    mountainSlope,
    graniteRock,
    pineTrunk,
    scotsPineTrunk,
    pineFoliage,
    spruceFoliage,
    blueSpruceFoliage,
    firFoliage,
    pineSnowCap,
    alpineShrub,
    timberWood,
    silverTrim,
    darkArcticSteel,
    cyanAccent,
    lavenderAccent,
    lanternWarm,
    beaconBeam,
    shaftLightBeam,
    crevasseGlow,
    cloudPuffTexture,
    timeUniform,
    windUniform,
    textures,
    dispose: () => {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
