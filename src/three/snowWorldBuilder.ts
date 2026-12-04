import * as THREE from 'three';
import type { SectionId } from '../context/SpatialWorldContext';
import type { WorldViewpointId } from './worldDestinations';
import {
  personalProfile,
  ProjectCategory,
  projectsData,
  realLogoProjects,
  realSocialDesigns,
  realVideoProjects,
} from '../data/portfolioData';
import { seoResearchProjects } from '../data/seoResearchData';
import type { IceMaterialLibrary } from './iceMaterials';
import { createExhibitPlateTexture, loadPortfolioTexture } from './iceTextures';
import {
  buildSnowEnvironmentProps,
  cliffElevationAt,
  pathCenterXAtZ,
  riverCenterXAtZ,
  riverChannelFactor,
  seededRand,
  terrainHeightAt,
} from './snowPropsBuilder';
import { buildMountainWildlife } from './wildlifeBuilder';

export type InteractiveTargetAction =
  | { type: 'navigate'; section: SectionId; label: string; subtitle: string }
  | { type: 'focusViewpoint'; viewpointId: WorldViewpointId; label: string; subtitle: string }
  | { type: 'expertise'; index: number; label: string; subtitle: string }
  | { type: 'workCategory'; category: ProjectCategory; label: string; subtitle: string }
  | { type: 'openLogo'; logoId: string; label: string; subtitle: string }
  | { type: 'openSocial'; socialId: string; label: string; subtitle: string }
  | { type: 'openVideo'; videoId: string; label: string; subtitle: string }
  | { type: 'openSeo'; seoId: string; label: string; subtitle: string }
  | { type: 'openProject'; projectId: string; label: string; subtitle: string };

export interface InteractiveTargetRecord {
  id: string;
  mesh: THREE.Mesh;
  visualGroup: THREE.Group;
  ringMat?: THREE.MeshBasicMaterial;
  baseY: number;
  baseScale: number;
  action: InteractiveTargetAction;
}

export interface SnowWorldHandles {
  root: THREE.Group;
  heroPrism: THREE.Mesh;
  heroOuterRing: THREE.Mesh;
  aboutAstrolabeRing: THREE.Mesh;
  gyroRings: [THREE.Mesh, THREE.Mesh, THREE.Mesh];
  interactiveTargets: InteractiveTargetRecord[];
  skillCrystalMeshes: THREE.Object3D[];
  exhibitTotemGroups: {
    category: ProjectCategory;
    group: THREE.Group;
    glowMat: THREE.MeshBasicMaterial;
  }[];
  updateLivingNature: (t: number, dt: number, camPos: THREE.Vector3) => void;
  dispose: () => void;
}

/**
 * Constructs the entire ultra-realistic connected 3D frozen universe:
 * terrain + crevasse gorge, glacial pathway, continuous ridged mountain massifs,
 * ice cave tunnel, frozen waterfalls, conifers, sculpted ice bridge, 8 multi-part architectural
 * destinations, SEO research monoliths, Frozen Cinema Amphitheatre, AND real portfolio artworks.
 */
export function buildSnowWorld(
  mats: IceMaterialLibrary,
  renderer: THREE.WebGLRenderer,
  softwareGl: boolean
): SnowWorldHandles {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const customMaterials: THREE.Material[] = [];
  const customTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    customMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    customTextures.push(t);
    return t;
  };

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texLoader = new THREE.TextureLoader();
  let disposed = false;
  const pendingExhibitTextures: { priorityZ: number; run: () => void }[] = [];
  let nextTextureLoadTime = 0;

  const interactiveTargets: InteractiveTargetRecord[] = [];
  const skillCrystalMeshes: THREE.Object3D[] = [];
  const exhibitTotemGroups: {
    category: ProjectCategory;
    group: THREE.Group;
    glowMat: THREE.MeshBasicMaterial;
  }[] = [];

  const hitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const hitMat = trackMat(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );

  // =========================================================================
  // 1. CONTINUOUS SNOW VALLEY TERRAIN WITH CONTACT AO & CREVASSE GORGE
  // =========================================================================
  const floorW = 220;
  const floorL = 335;
  const floorSegW = softwareGl ? 76 : 136;
  const floorSegL = softwareGl ? 114 : 196;
  const floorGeo = trackGeo(new THREE.PlaneGeometry(floorW, floorL, floorSegW, floorSegL));
  floorGeo.rotateX(-Math.PI * 0.5);
  floorGeo.translate(0, -1.9, -86);

  const posAttr = floorGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cCrevasse = new THREE.Color(0x455564);
  const cRiverSlate = new THREE.Color(0x23303b);
  const cDeepSnow = new THREE.Color(0xc2cbd4);
  const cMidSnow = new THREE.Color(0xdbe1e7);
  const cBrightSnow = new THREE.Color(0xebeff2);
  const _cTemp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const height = terrainHeightAt(vx, vz);
    posAttr.setY(i, height);

    const waterCh = riverChannelFactor(vx, vz);
    if (waterCh > 0.25) {
      _cTemp.copy(cDeepSnow).lerp(cRiverSlate, THREE.MathUtils.smoothstep(waterCh, 0.25, 0.85));
    } else if (height < -2.35) {
      const crevFrac = THREE.MathUtils.clamp((-1.9 - height) / 3.8, 0, 1);
      _cTemp.copy(cDeepSnow).lerp(cCrevasse, crevFrac);
    } else {
      const snowMix = THREE.MathUtils.clamp((height + 2.0) / 8.5, 0, 1);
      if (snowMix < 0.45) {
        _cTemp.copy(cDeepSnow).lerp(cMidSnow, snowMix / 0.45);
      } else {
        _cTemp.copy(cMidSnow).lerp(cBrightSnow, (snowMix - 0.45) / 0.55);
      }
      // Subtle ambient occlusion darkening inside the ice cave cavern
      const caveShade =
        1.0 - THREE.MathUtils.smoothstep(Math.abs(vz + 24.0), 4.0, 11.0);
      const centerAO = 1.0 - Math.min(0.22, caveShade * 0.22);
      _cTemp.multiplyScalar(centerAO);
    }

    colors[i * 3] = _cTemp.r;
    colors[i * 3 + 1] = _cTemp.g;
    colors[i * 3 + 2] = _cTemp.b;
  }
  floorGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  floorGeo.computeVertexNormals();

  const snowFloor = new THREE.Mesh(floorGeo, mats.snowGround);
  snowFloor.receiveShadow = !softwareGl;
  root.add(snowFloor);

  // =========================================================================
  // 2. CURVED REFLECTIVE FROZEN ICE PATHWAY
  // =========================================================================
  const buildPathSegment = (zStart: number, zEnd: number, segCount: number) => {
    const curvePts: THREE.Vector3[] = [];
    for (let z = zStart; z >= zEnd; z -= 4) {
      curvePts.push(new THREE.Vector3(pathCenterXAtZ(z), -1.82, z));
    }
    if (curvePts[curvePts.length - 1].z !== zEnd) {
      curvePts.push(new THREE.Vector3(pathCenterXAtZ(zEnd), -1.82, zEnd));
    }
    const spline = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.5);

    const pathHalfW = 2.65;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const leftRailPts: THREE.Vector3[] = [];
    const rightRailPts: THREE.Vector3[] = [];

    const _pt = new THREE.Vector3();
    const _tan = new THREE.Vector3();
    const _side = new THREE.Vector3();
    const _up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segCount; i++) {
      const u = i / segCount;
      spline.getPointAt(u, _pt);
      spline.getTangentAt(u, _tan).normalize();
      _side.crossVectors(_tan, _up).normalize();

      const lx = _pt.x - _side.x * pathHalfW;
      const lz = _pt.z - _side.z * pathHalfW;
      const rx = _pt.x + _side.x * pathHalfW;
      const rz = _pt.z + _side.z * pathHalfW;

      positions.push(lx, -1.82, lz, rx, -1.82, rz);
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, u * (segCount * 0.16), 1, u * (segCount * 0.16));

      leftRailPts.push(new THREE.Vector3(lx, -1.77, lz));
      rightRailPts.push(new THREE.Vector3(rx, -1.77, rz));

      if (i < segCount) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    pGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    pGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    pGeo.setIndex(indices);

    const pMesh = new THREE.Mesh(pGeo, mats.frozenPathway);
    pMesh.receiveShadow = !softwareGl;
    root.add(pMesh);

    const lGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftRailPts), Math.max(24, segCount), 0.048, 6, false)
    );
    const rGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightRailPts), Math.max(24, segCount), 0.048, 6, false)
    );
    root.add(new THREE.Mesh(lGeo, mats.silverTrim));
    root.add(new THREE.Mesh(rGeo, mats.silverTrim));
  };

  buildPathSegment(28, -62.8, 90);
  buildPathSegment(-77.2, -184, 108);

  // =========================================================================
  // 3. RIDGED MOUNTAINS, RIVER, MULTI-SPECIES FORESTS, CLOUDS & WILDLIFE
  // =========================================================================
  const propsHandles = buildSnowEnvironmentProps(root, mats, softwareGl, { trackGeo, trackMat });

  // =========================================================================
  // 4. NATURAL ALPINE ROCK OUTCROPS & SNOW-DUSTED VALLEY CRAGS (112 INSTANCES)
  // =========================================================================
  const outcropCount = 112;
  const outcropGeo = trackGeo(new THREE.IcosahedronGeometry(0.85, softwareGl ? 1 : 2));
  const oPos = outcropGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < oPos.count; i++) {
    const ox = oPos.getX(i);
    const oy = oPos.getY(i);
    const oz = oPos.getZ(i);
    const cleavage = 0.80 + seededRand(i * 19 + 5) * 0.38 - Math.min(0.16, Math.abs(ox * 0.3 + oy * 0.5) * 0.12);
    oPos.setXYZ(i, ox * cleavage, Math.max(-0.35, oy * (0.66 + seededRand(i * 13) * 0.36)), oz * cleavage);
  }
  outcropGeo.computeVertexNormals();
  outcropGeo.computeBoundingSphere();

  const outcropInst = new THREE.InstancedMesh(outcropGeo, mats.graniteRock, outcropCount);
  outcropInst.castShadow = !softwareGl;
  outcropInst.receiveShadow = !softwareGl;

  const dummy = new THREE.Object3D();
  const cGraniteA = new THREE.Color(0xc2c8ce);
  const cGraniteB = new THREE.Color(0xa6aeb6);
  const cGraniteSnow = new THREE.Color(0xe6ebf0);

  for (let i = 0; i < outcropCount; i++) {
    const z = THREE.MathUtils.lerp(22, -184, i / (outcropCount - 1));
    const side = i % 2 === 0 ? -1 : 1;
    const dist = 4.9 + seededRand(i * 17 + 3) * 14.5;
    const x = pathCenterXAtZ(z) + side * dist;
    const baseH = terrainHeightAt(x, z) - 0.18;

    dummy.position.set(x, baseH, z);
    dummy.rotation.set(
      (seededRand(i * 23) - 0.5) * 0.35,
      seededRand(i * 31) * Math.PI * 2,
      (seededRand(i * 37) - 0.5) * 0.35
    );
    const scaleXZ = 0.55 + seededRand(i * 41) * 1.15;
    const scaleY = 0.42 + seededRand(i * 43) * 0.92;
    dummy.scale.set(scaleXZ, scaleY, scaleXZ * (0.78 + seededRand(i * 47) * 0.35));
    dummy.updateMatrix();
    outcropInst.setMatrixAt(i, dummy.matrix);
    propsHandles.obstacles.push({ x, z, radius: scaleXZ * 0.82 });

    const pick = seededRand(i * 53);
    if (pick < 0.4) _cTemp.copy(cGraniteA);
    else if (pick < 0.8) _cTemp.copy(cGraniteB);
    else _cTemp.copy(cGraniteSnow);
    outcropInst.setColorAt(i, _cTemp);
  }
  outcropInst.instanceMatrix.needsUpdate = true;
  if (outcropInst.instanceColor) outcropInst.instanceColor.needsUpdate = true;
  outcropInst.computeBoundingSphere();
  root.add(outcropInst);

  const wildlife = buildMountainWildlife(
    root,
    terrainHeightAt,
    pathCenterXAtZ,
    softwareGl,
    cliffElevationAt,
    propsHandles.obstacles,
    riverCenterXAtZ,
    riverChannelFactor
  );

  const registerTarget = (
    id: string,
    visualGroup: THREE.Group,
    boxSize: [number, number, number],
    boxOffset: [number, number, number],
    action: InteractiveTargetAction,
    ringMat?: THREE.MeshBasicMaterial
  ) => {
    const hitMesh = new THREE.Mesh(hitBoxGeo, hitMat);
    hitMesh.position.set(boxOffset[0], boxOffset[1], boxOffset[2]);
    hitMesh.scale.set(boxSize[0], boxSize[1], boxSize[2]);
    hitMesh.layers.set(1);
    visualGroup.add(hitMesh);

    interactiveTargets.push({
      id,
      mesh: hitMesh,
      visualGroup,
      ringMat,
      baseY: visualGroup.position.y,
      baseScale: 1,
      action,
    });
  };

  const createFramedArtworkMesh = (
    parent: THREE.Group,
    url: string,
    aspectRatio: number,
    displayWidth: number,
    backingColor: string,
    frameMat: THREE.Material,
    trimMat: THREE.Material,
    priorityZ = -90
  ) => {
    const displayHeight = displayWidth / Math.max(0.25, aspectRatio);

    const bezelGeo = trackGeo(new THREE.BoxGeometry(displayWidth + 0.24, displayHeight + 0.24, 0.14));
    const bezel = new THREE.Mesh(bezelGeo, frameMat);
    bezel.castShadow = !softwareGl;
    parent.add(bezel);

    const rimGeo = trackGeo(new THREE.BoxGeometry(displayWidth + 0.08, displayHeight + 0.08, 0.16));
    const rim = new THREE.Mesh(rimGeo, trimMat);
    parent.add(rim);

    const faceGeo = trackGeo(new THREE.PlaneGeometry(displayWidth, displayHeight));
    const faceMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(backingColor),
        transparent: true,
      })
    );
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.position.z = 0.086;
    parent.add(face);

    pendingExhibitTextures.push({
      priorityZ,
      run: () => {
        if (disposed) return;
        loadPortfolioTexture(texLoader, url, maxAniso, (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          customTextures.push(loadedTex);
          faceMat.map = loadedTex;
          faceMat.color.setHex(0xffffff);
          faceMat.needsUpdate = true;
        });
      },
    });

    return { bezel, face, displayHeight };
  };

  // =========================================================================
  // 5. DESTINATION 00: HOME — FROZEN CITADEL ARCHWAY, STAIRS & PRISM (z = 0)
  // =========================================================================
  const citadelGroup = new THREE.Group();
  citadelGroup.position.set(pathCenterXAtZ(0), -1.82, 0);
  root.add(citadelGroup);

  const plinthBaseGeo = trackGeo(new THREE.BoxGeometry(2.9, 0.45, 3.6));
  const plinthSnowGeo = trackGeo(new THREE.BoxGeometry(3.05, 0.18, 3.72));
  const pylonGeo = trackGeo(new THREE.CylinderGeometry(0.68, 1.06, 6.3, 6));
  const collarGeo = trackGeo(new THREE.CylinderGeometry(0.95, 0.98, 0.26, 6));
  const lancetGlassGeo = trackGeo(new THREE.BoxGeometry(0.14, 4.2, 1.2));
  const stepLampGeo = trackGeo(new THREE.BoxGeometry(1.4, 0.04, 0.12));

  for (const side of [-1, 1]) {
    const px = side * 4.35;
    const basePlinth = new THREE.Mesh(plinthBaseGeo, mats.darkArcticSteel);
    basePlinth.position.set(px, 0.22, 0);
    basePlinth.receiveShadow = !softwareGl;
    citadelGroup.add(basePlinth);

    const stepLight = new THREE.Mesh(stepLampGeo, mats.lanternWarm);
    stepLight.position.set(px, 0.45, 1.72);
    citadelGroup.add(stepLight);

    const snowCap = new THREE.Mesh(plinthSnowGeo, mats.pineSnowCap);
    snowCap.position.set(px, 0.5, 0);
    citadelGroup.add(snowCap);

    const pylon = new THREE.Mesh(pylonGeo, mats.clearIce);
    pylon.position.set(px, 3.4, 0);
    pylon.castShadow = !softwareGl;
    citadelGroup.add(pylon);

    const lowerCollar = new THREE.Mesh(collarGeo, mats.silverTrim);
    lowerCollar.position.set(px, 1.15, 0);
    const upperCollar = new THREE.Mesh(collarGeo, mats.silverTrim);
    upperCollar.position.set(px, 5.15, 0);
    citadelGroup.add(lowerCollar, upperCollar);

    const buttress = new THREE.Mesh(lancetGlassGeo, mats.frostedGlass);
    buttress.position.set(px + side * 1.15, 2.55, 0.2);
    buttress.rotation.z = side * -0.14;
    citadelGroup.add(buttress);
  }

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.35, 5.45, 0),
    new THREE.Vector3(-2.45, 7.05, 0),
    new THREE.Vector3(0.0, 7.55, 0),
    new THREE.Vector3(2.45, 7.05, 0),
    new THREE.Vector3(4.35, 5.45, 0),
  ]);
  const archSpan = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(archCurve, 34, 0.4, 8, false)),
    mats.frostedIce
  );
  const archSnow = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(archCurve, 28, 0.22, 6, false)),
    mats.pineSnowCap
  );
  archSnow.position.y = 0.28;
  const archFillet = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(archCurve, 32, 0.1, 6, false)),
    mats.silverTrim
  );
  archFillet.position.y = -0.36;
  citadelGroup.add(archSpan, archSnow, archFillet);

  const heroCoreGroup = new THREE.Group();
  heroCoreGroup.position.set(1.75, 3.2, 4.4);
  citadelGroup.add(heroCoreGroup);

  const prismGeo = trackGeo(new THREE.OctahedronGeometry(0.95, 0));
  prismGeo.scale(0.82, 1.38, 0.82);
  const heroPrism = new THREE.Mesh(prismGeo, mats.clearIce);
  heroPrism.castShadow = !softwareGl;
  heroCoreGroup.add(heroPrism);

  const heroOuterRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.44, 0.052, 12, 48)),
    mats.silverTrim
  );
  heroOuterRing.rotation.x = Math.PI * 0.32;
  heroCoreGroup.add(heroOuterRing);

  const prismGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x8da8b8, transparent: true, opacity: 0.42 })
  );
  const heroInnerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.18, 0.026, 8, 40)),
    prismGlowMat
  );
  heroInnerRing.rotation.y = Math.PI * 0.25;
  heroCoreGroup.add(heroInnerRing);

  registerTarget(
    'hero-citadel-prism',
    heroCoreGroup,
    [2.7, 3.3, 2.7],
    [0, 0, 0],
    {
      type: 'navigate',
      section: 'work',
      label: 'Frozen Citadel Prism',
      subtitle: 'Step Into Ice Exhibition Hall',
    },
    prismGlowMat
  );

  // =========================================================================
  // 6. DESTINATION 01: ABOUT — ICE CAVE ASTROLABE & PORTRAIT VITRINE (z = -24)
  // =========================================================================
  const aboutGroup = new THREE.Group();
  aboutGroup.position.set(pathCenterXAtZ(-24), -1.82, -24);
  root.add(aboutGroup);

  const aboutAstrolabeRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.58, 0.06, 12, 48)),
    mats.silverTrim
  );
  aboutAstrolabeRing.position.set(-2.0, 3.35, -1.2);
  const aboutCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.45, 0)), mats.clearIce);
  aboutCore.position.copy(aboutAstrolabeRing.position);
  aboutGroup.add(aboutAstrolabeRing, aboutCore);

  const portraitVitrine = new THREE.Group();
  portraitVitrine.position.set(2.35, 0, -1.6);
  portraitVitrine.rotation.y = -0.38;
  aboutGroup.add(portraitVitrine);

  const pPedestal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.75, 0.98, 0.82, 8)),
    mats.darkArcticSteel
  );
  pPedestal.position.y = 0.41;
  portraitVitrine.add(pPedestal);

  const pFrameHolder = new THREE.Group();
  pFrameHolder.position.y = 2.02;
  portraitVitrine.add(pFrameHolder);

  createFramedArtworkMesh(
    pFrameHolder,
    personalProfile.portraitUrl,
    1087 / 1447,
    1.52,
    '#131D29',
    mats.frostedIce,
    mats.silverTrim,
    -24
  );

  registerTarget(
    'about-portrait-pedestal',
    portraitVitrine,
    [1.8, 3.4, 1.4],
    [0, 1.7, 0],
    {
      type: 'navigate',
      section: 'about',
      label: 'Bilal Barech',
      subtitle: 'Creative Technologist · Ice Cave Sanctuary',
    }
  );

  // =========================================================================
  // 7. DESTINATION 02: EXPERTISE — 5 MULTI-PART KINETIC 3D SCULPTURES (z = -48)
  // =========================================================================
  const skillSpecs = [
    { label: 'Graphic Design', sub: 'Logos & Visual Identity', x: -5.4, z: -46.5, h: 2.8, hex: '#88A6B8' },
    { label: 'Digital Marketing', sub: 'Campaigns & Social Craft', x: -2.7, z: -49.5, h: 3.3, hex: '#9AB2C0' },
    { label: 'SEO Research', sub: 'Search Audits & Strategy', x: 0.0, z: -51.5, h: 3.8, hex: '#AEC2CE' },
    { label: 'Video Creation', sub: 'Short-Form Rhythm Cuts', x: 2.7, z: -49.5, h: 3.2, hex: '#8F9AA8' },
    { label: 'AI Creativity', sub: 'Prompted Studio Workflows', x: 5.4, z: -46.5, h: 2.8, hex: '#88A6B8' },
  ];

  const basePedestalGeo = trackGeo(new THREE.CylinderGeometry(0.75, 0.98, 0.52, 8));
  const plinthTrimGeo = trackGeo(new THREE.CylinderGeometry(0.8, 0.8, 0.08, 8));
  const skillHaloGeo = trackGeo(new THREE.TorusGeometry(0.78, 0.028, 8, 36));
  const skillNodeGeo = trackGeo(new THREE.SphereGeometry(0.14, 10, 10));

  skillSpecs.forEach((spec, idx) => {
    const grp = new THREE.Group();
    grp.position.set(pathCenterXAtZ(spec.z) + spec.x, -1.82, spec.z);
    root.add(grp);

    const ped = new THREE.Mesh(basePedestalGeo, mats.darkArcticSteel);
    ped.position.y = 0.26;
    const pedTrim = new THREE.Mesh(plinthTrimGeo, mats.silverTrim);
    pedTrim.position.y = 0.54;
    grp.add(ped, pedTrim);

    const shaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.34, 0.58, spec.h, 6)),
      mats.frostedIce
    );
    shaft.position.y = 0.56 + spec.h * 0.5;
    shaft.castShadow = !softwareGl;
    grp.add(shaft);

    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({ color: spec.hex, transparent: true, opacity: 0.34 })
    );
    const halo = new THREE.Mesh(skillHaloGeo, haloMat);
    halo.rotation.x = Math.PI * 0.5;
    halo.position.y = 0.72 + spec.h;
    grp.add(halo);

    const kineticHead = new THREE.Group();
    kineticHead.position.y = 1.48 + spec.h;
    grp.add(kineticHead);

    if (idx === 0) {
      const cube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.66, 0.66)), mats.clearIce);
      cube.rotation.set(0.45, 0.6, 0.2);
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.045, 10, 32)), mats.silverTrim);
      ring.rotation.x = Math.PI * 0.35;
      kineticHead.add(cube, ring);
    } else if (idx === 1) {
      const hub = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.38, 1)), mats.clearIce);
      kineticHead.add(hub);
      for (let n = 0; n < 3; n++) {
        const ang = (n / 3) * Math.PI * 2;
        const orb = new THREE.Mesh(skillNodeGeo, n === 0 ? mats.cyanAccent : mats.silverTrim);
        orb.position.set(Math.cos(ang) * 0.68, Math.sin(ang * 2) * 0.18, Math.sin(ang) * 0.68);
        kineticHead.add(orb);
      }
      const trackRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.025, 8, 36)), mats.silverTrim);
      trackRing.rotation.x = Math.PI * 0.48;
      kineticHead.add(trackRing);
    } else if (idx === 2) {
      const dish = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.68, 0.16, 0.24, 12, 1, true)),
        mats.clearIce
      );
      dish.rotation.x = -0.35;
      const needle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.85, 6)), mats.cyanAccent);
      needle.position.y = 0.35;
      const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.035, 8, 32)), mats.silverTrim);
      bezel.rotation.x = Math.PI * 0.5 - 0.35;
      bezel.position.y = 0.08;
      kineticHead.add(dish, needle, bezel);
    } else if (idx === 3) {
      const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.48, 16)), mats.frostedGlass);
      lens.rotation.x = Math.PI * 0.5;
      const housing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.5, 0.06, 10, 32)), mats.silverTrim);
      const topReel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.05, 8, 24)), mats.lavenderAccent);
      topReel.position.set(0, 0.58, -0.1);
      kineticHead.add(lens, housing, topReel);
    } else {
      const innerOcta = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.36, 0)), mats.cyanAccent);
      const outerOcta = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.64, 0)), mats.clearIce);
      const orbit = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76, 0.032, 8, 36)), mats.silverTrim);
      orbit.rotation.set(0.75, 0.4, 0);
      kineticHead.add(innerOcta, outerOcta, orbit);
    }

    skillCrystalMeshes.push(kineticHead);

    registerTarget(
      `skill-monolith-${idx}`,
      grp,
      [1.9, spec.h + 2.4, 1.9],
      [0, (spec.h + 2.0) * 0.5, 0],
      {
        type: 'expertise',
        index: idx,
        label: spec.label,
        subtitle: spec.sub,
      },
      haloMat
    );
  });

  // =========================================================================
  // 8. DESTINATION 03: SERVICES — FROSTED-GLASS PAVILION OVER ICE BRIDGE (z = -72)
  // =========================================================================
  const servicesGroup = new THREE.Group();
  servicesGroup.position.set(pathCenterXAtZ(-72), -1.82, -72);
  root.add(servicesGroup);

  const finGeo = trackGeo(new THREE.BoxGeometry(0.26, 5.4, 1.95));
  const finTrimGeo = trackGeo(new THREE.BoxGeometry(0.32, 5.44, 0.14));
  for (let s = -2; s <= 2; s++) {
    const finL = new THREE.Mesh(finGeo, mats.frostedGlass);
    finL.position.set(-4.6, 2.75, s * 2.75);
    finL.rotation.z = -0.18;
    finL.rotation.y = 0.2;
    const trimL = new THREE.Mesh(finTrimGeo, mats.silverTrim);
    trimL.position.set(-4.52, 2.75, s * 2.75 + 0.85);
    trimL.rotation.z = -0.18;
    trimL.rotation.y = 0.2;

    const finR = new THREE.Mesh(finGeo, mats.frostedGlass);
    finR.position.set(4.6, 2.75, s * 2.75);
    finR.rotation.z = 0.18;
    finR.rotation.y = -0.2;
    const trimR = new THREE.Mesh(finTrimGeo, mats.silverTrim);
    trimR.position.set(4.52, 2.75, s * 2.75 + 0.85);
    trimR.rotation.z = 0.18;
    trimR.rotation.y = -0.2;

    servicesGroup.add(finL, trimL, finR, trimR);
  }

  const canopyGeo = trackGeo(
    new THREE.CylinderGeometry(5.8, 5.8, 0.26, 14, 1, true, Math.PI * 0.15, Math.PI * 0.7)
  );
  canopyGeo.rotateZ(Math.PI * 0.5);
  canopyGeo.rotateY(Math.PI * 0.5);
  const canopy = new THREE.Mesh(canopyGeo, mats.frostedIce);
  canopy.position.set(0, 3.45, 0);
  servicesGroup.add(canopy);

  // =========================================================================
  // 9. DESTINATION 04: WORK — GRAND EXHIBITION, LOGOS, SOCIALS, SEO & CINEMA (z = -96)
  // =========================================================================
  const exhibitSpecs: {
    category: ProjectCategory;
    indexLabel: string;
    title: string;
    sub: string;
    x: number;
    z: number;
    rotY: number;
    accent: string;
  }[] = [
    { category: 'Logo & Branding', indexLabel: '01 · BRANDING', title: 'Logo Marks', sub: 'Original Visual Identities', x: -5.1, z: -94.0, rotY: 0.36, accent: '#88A6B8' },
    { category: 'Social Media Design', indexLabel: '02 · SOCIAL', title: 'Campaign Posts', sub: '11 Original Social Designs', x: -2.6, z: -98.5, rotY: 0.18, accent: '#9AB2C0' },
    { category: 'SEO & Research', indexLabel: '03 · STRATEGY', title: 'SEO Audits', sub: '5 Research Demonstrations', x: 0.0, z: -101.2, rotY: 0.0, accent: '#AEC2CE' },
    { category: 'Video Editing', indexLabel: '04 · MOTION', title: 'Video Reels', sub: '2 Short-Form Vertical Cuts', x: 2.6, z: -98.5, rotY: -0.18, accent: '#8F9AA8' },
    { category: 'AI Creative Work', indexLabel: '05 · AI LAB', title: 'AI Creative', sub: 'Concept Direction & Craft', x: 5.1, z: -94.0, rotY: -0.36, accent: '#88A6B8' },
  ];

  const totemPedestalGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.78, 0.94));
  const totemFrameGeo = trackGeo(new THREE.BoxGeometry(2.22, 1.74, 0.16));
  const totemScreenGeo = trackGeo(new THREE.PlaneGeometry(1.94, 1.46));

  exhibitSpecs.forEach((ex) => {
    const grp = new THREE.Group();
    grp.position.set(pathCenterXAtZ(ex.z) + ex.x, -1.82, ex.z);
    grp.rotation.y = ex.rotY;
    root.add(grp);

    const ped = new THREE.Mesh(totemPedestalGeo, mats.darkArcticSteel);
    ped.position.y = 0.39;
    const frame = new THREE.Mesh(totemFrameGeo, mats.frostedIce);
    frame.position.y = 2.08;
    frame.castShadow = !softwareGl;

    const plateTex = trackTex(
      createExhibitPlateTexture(ex.indexLabel, ex.title, ex.sub, ex.accent, maxAniso)
    );
    const screenFront = new THREE.Mesh(totemScreenGeo, trackMat(new THREE.MeshBasicMaterial({ map: plateTex })));
    screenFront.position.set(0, 2.08, 0.09);

    const glowMat = trackMat(new THREE.MeshBasicMaterial({ color: ex.accent, transparent: true, opacity: 0.34 }));
    const topTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.28, 0.06, 0.22)), glowMat);
    topTrim.position.y = 2.98;
    grp.add(ped, frame, screenFront, topTrim);

    exhibitTotemGroups.push({ category: ex.category, group: grp, glowMat });

    registerTarget(
      `work-totem-${ex.category}`,
      grp,
      [2.4, 2.9, 1.2],
      [0, 1.75, 0],
      {
        type: 'workCategory',
        category: ex.category,
        label: ex.title,
        subtitle: `Filter Gallery · ${ex.category}`,
      },
      glowMat
    );
  });

  // --- 9A. REAL 3D LOGO VITRINE WING ---
  const logoStandGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 0.65, 6));
  realLogoProjects.forEach((logo, idx) => {
    const lz = -90.5 - idx * 3.1;
    const lx = pathCenterXAtZ(lz) - 7.8;
    const ly = terrainHeightAt(lx, lz);
    const vitrineGrp = new THREE.Group();
    vitrineGrp.position.set(lx, ly, lz);
    vitrineGrp.rotation.y = 0.68;
    root.add(vitrineGrp);

    const stand = new THREE.Mesh(logoStandGeo, mats.darkArcticSteel);
    stand.position.y = 0.32;
    vitrineGrp.add(stand);

    const artHolder = new THREE.Group();
    artHolder.position.y = 1.85;
    vitrineGrp.add(artHolder);

    const aspect = logo.id === 'velmora-academy-logo' ? 677 / 369 : 1.0;
    createFramedArtworkMesh(artHolder, logo.src, aspect, 1.68, logo.plateColor, mats.frostedIce, mats.silverTrim, lz);

    registerTarget(
      `logo-vitrine-${logo.id}`,
      vitrineGrp,
      [2.0, 2.8, 1.2],
      [0, 1.5, 0],
      { type: 'openLogo', logoId: logo.id, label: logo.title, subtitle: `Inspect Logo · ${logo.style}` }
    );
  });

  // --- 9B. REAL 3D SOCIAL MEDIA GALLERY EASELS (ALL 11 ORIGINAL DESIGNS IN TWO TIERS) ---
  const easelPostGeo = trackGeo(new THREE.BoxGeometry(0.14, 1.4, 0.14));
  const rearEaselPostGeo = trackGeo(new THREE.BoxGeometry(0.15, 2.35, 0.15));
  realSocialDesigns.forEach((social, idx) => {
    const isFrontTier = idx < 6;
    const tierIdx = isFrontTier ? idx : idx - 6;
    const sz = isFrontTier ? -89.2 - tierIdx * 2.75 : -90.4 - tierIdx * 3.1;
    const sx = pathCenterXAtZ(sz) + (isFrontTier ? 7.35 : 9.65);
    const sy = terrainHeightAt(sx, sz);
    const easelGrp = new THREE.Group();
    easelGrp.position.set(sx, sy, sz);
    easelGrp.rotation.y = isFrontTier ? -0.66 : -0.74;
    root.add(easelGrp);

    const post = new THREE.Mesh(isFrontTier ? easelPostGeo : rearEaselPostGeo, mats.silverTrim);
    post.position.y = isFrontTier ? 0.7 : 1.18;
    easelGrp.add(post);

    const artHolder = new THREE.Group();
    artHolder.position.y = isFrontTier ? 1.85 : 2.95;
    easelGrp.add(artHolder);

    createFramedArtworkMesh(
      artHolder,
      social.src,
      social.width / social.height,
      isFrontTier ? 1.48 : 1.56,
      '#101924',
      mats.frostedIce,
      mats.silverTrim,
      sz
    );

    registerTarget(
      `social-easel-${social.id}`,
      easelGrp,
      [1.9, 2.9, 1.2],
      [0, isFrontTier ? 1.6 : 2.65, 0],
      { type: 'openSocial', socialId: social.id, label: social.title, subtitle: `Inspect Social Creative · ${social.category}` }
    );
  });

  // --- 9C. ALL 5 SEO & RESEARCH CASE-STUDY MONOLITHS + AI CONCEPT VITRINE (z = -102.8..-106.2) ---
  seoResearchProjects.forEach((study, idx) => {
    const offsetIdx = idx - 2;
    const rz = -102.6 - Math.abs(offsetIdx) * 0.95;
    const rx = pathCenterXAtZ(rz) + offsetIdx * 2.15;
    const seoGrp = new THREE.Group();
    seoGrp.position.set(rx, -1.82, rz);
    seoGrp.rotation.y = -offsetIdx * 0.16;
    root.add(seoGrp);

    const sBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.36, 0.72)), mats.darkArcticSteel);
    sBase.position.y = 0.18;
    const sGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 1.02, 0.12)), mats.frostedGlass);
    sGlass.position.y = 1.04;
    const seoPlate = trackTex(
      createExhibitPlateTexture(`SEO · 0${idx + 1}`, study.title, study.category, '#AEC2CE', maxAniso, 'VIEW RESEARCH')
    );
    const sFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.18, 0.88)),
      trackMat(new THREE.MeshBasicMaterial({ map: seoPlate }))
    );
    sFace.position.set(0, 1.04, 0.068);
    seoGrp.add(sBase, sGlass, sFace);

    registerTarget(
      `seo-monolith-${study.id}`,
      seoGrp,
      [1.55, 1.8, 0.9],
      [0, 0.95, 0],
      { type: 'openSeo', seoId: study.id, label: study.title, subtitle: `Open SEO Report ${study.number}` }
    );
  });

  // AI Creative Work Concept Monolith on left edge overlooking Cinema stage
  const aiStudy = projectsData[0];
  if (aiStudy) {
    const aiZ = -106.4;
    const aiX = pathCenterXAtZ(aiZ) - 6.8;
    const aiGrp = new THREE.Group();
    aiGrp.position.set(aiX, terrainHeightAt(aiX, aiZ), aiZ);
    aiGrp.rotation.y = 0.56;
    root.add(aiGrp);

    const aiPed = new THREE.Mesh(logoStandGeo, mats.darkArcticSteel);
    aiPed.position.y = 0.32;
    aiGrp.add(aiPed);

    const aiHolder = new THREE.Group();
    aiHolder.position.y = 1.72;
    aiGrp.add(aiHolder);

    createFramedArtworkMesh(
      aiHolder,
      aiStudy.image,
      1.35,
      1.78,
      '#101924',
      mats.frostedIce,
      mats.silverTrim,
      aiZ
    );

    registerTarget(
      `ai-concept-${aiStudy.id}`,
      aiGrp,
      [2.1, 2.7, 1.2],
      [0, 1.45, 0],
      {
        type: 'openProject',
        projectId: aiStudy.id,
        label: aiStudy.title,
        subtitle: 'Open Case Study · AI Creative Work',
      }
    );
  }

  // --- 9D. 3D FROZEN CINEMA AMPHITHEATRE (Twin 9:16 Theatre Screens + Projector Truss) ---
  const cinemaZ = -109.2;
  const cinemaX = pathCenterXAtZ(cinemaZ);
  const theatreDeck = new THREE.Group();
  theatreDeck.position.set(cinemaX, -1.82, cinemaZ);
  root.add(theatreDeck);

  const stageTier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.28, 3.6)), mats.darkArcticSteel);
  stageTier.position.y = 0.14;
  const overheadTruss = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.18, 0.26)), mats.silverTrim);
  overheadTruss.position.set(0, 4.45, 0.6);
  theatreDeck.add(stageTier, overheadTruss);

  const cinemaPlinthGeo = trackGeo(new THREE.BoxGeometry(2.25, 0.56, 1.1));
  const cinemaFinGeo = trackGeo(new THREE.BoxGeometry(0.14, 3.45, 0.58));

  realVideoProjects.forEach((video, idx) => {
    const side = idx === 0 ? -1 : 1;
    const screenGrp = new THREE.Group();
    screenGrp.position.set(side * 4.2, 0.28, 0.4);
    screenGrp.rotation.y = side * -0.26;
    theatreDeck.add(screenGrp);

    const cPlinth = new THREE.Mesh(cinemaPlinthGeo, mats.darkArcticSteel);
    cPlinth.position.y = 0.28;
    const finL = new THREE.Mesh(cinemaFinGeo, mats.frostedGlass);
    finL.position.set(-1.16, 2.28, 0);
    const finR = new THREE.Mesh(cinemaFinGeo, mats.frostedGlass);
    finR.position.set(1.16, 2.28, 0);
    screenGrp.add(cPlinth, finL, finR);

    const screenHolder = new THREE.Group();
    screenHolder.position.y = 2.42;
    screenGrp.add(screenHolder);

    createFramedArtworkMesh(
      screenHolder,
      video.thumbnail,
      video.width / video.height,
      1.72,
      '#0E1620',
      mats.frostedIce,
      mats.silverTrim,
      cinemaZ
    );

    const playBadgeMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xb4cad6, transparent: true, opacity: 0.68 })
    );
    const playRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.3, 0.028, 8, 28)), playBadgeMat);
    playRing.position.set(0, 2.42, 0.14);
    screenGrp.add(playRing);

    registerTarget(
      `video-screen-${video.id}`,
      screenGrp,
      [2.4, 3.9, 1.3],
      [0, 2.15, 0],
      {
        type: 'openVideo',
        videoId: video.id,
        label: video.title,
        subtitle: `Watch Video · ${video.duration} · ${video.resolution}`,
      },
      playBadgeMat
    );
  });

  // =========================================================================
  // 10. DESTINATION 05: PROCESS — 3-AXIS ARCTIC SILVER OBSERVATORY (z = -120)
  // =========================================================================
  const processGroup = new THREE.Group();
  processGroup.position.set(pathCenterXAtZ(-120), -1.82, -120);
  root.add(processGroup);

  const gyroBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.65, 3.35, 0.56, 8)),
    mats.darkArcticSteel
  );
  gyroBase.position.y = 0.28;
  const gyroDeckTrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.72, 2.72, 0.08, 8)),
    mats.silverTrim
  );
  gyroDeckTrim.position.y = 0.58;
  processGroup.add(gyroBase, gyroDeckTrim);

  const gyroMountGeo = trackGeo(new THREE.BoxGeometry(0.26, 2.95, 0.26));
  const mountL = new THREE.Mesh(gyroMountGeo, mats.silverTrim);
  mountL.position.set(-2.55, 1.95, 0);
  const mountR = new THREE.Mesh(gyroMountGeo, mats.silverTrim);
  mountR.position.set(2.55, 1.95, 0);
  processGroup.add(mountL, mountR);

  const gyroAnchor = new THREE.Group();
  gyroAnchor.position.set(0, 3.18, 0);
  processGroup.add(gyroAnchor);

  const gyroRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.22, 0.075, 12, 56)), mats.silverTrim);
  const gyroRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.66, 0.065, 12, 48)), mats.clearIce);
  const gyroRing3 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.052, 10, 40)), mats.lavenderAccent);
  const gyroCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.56, 0)), mats.cyanAccent);
  gyroAnchor.add(gyroRing1, gyroRing2, gyroRing3, gyroCore);

  registerTarget(
    'observatory-gyroscope',
    gyroAnchor,
    [4.6, 4.6, 3.2],
    [0, 0, 0],
    {
      type: 'focusViewpoint',
      viewpointId: 'observatory-gyro',
      label: 'High-Ridge Observatory',
      subtitle: 'Inspect 3-Axis Process Gyroscope',
    }
  );

  // =========================================================================
  // 11. DESTINATION 06: TESTIMONIALS — SILENT FROST ALCOVE (z = -144)
  // =========================================================================
  const alcoveGroup = new THREE.Group();
  alcoveGroup.position.set(pathCenterXAtZ(-144), -1.82, -144);
  root.add(alcoveGroup);

  const screenWallGeo = trackGeo(
    new THREE.CylinderGeometry(4.8, 5.1, 4.1, 14, 1, true, Math.PI * 0.22, Math.PI * 0.28)
  );
  const wallL = new THREE.Mesh(screenWallGeo, mats.frostedGlass);
  wallL.position.y = 2.05;
  wallL.rotation.y = Math.PI * 0.5;
  const wallR = new THREE.Mesh(screenWallGeo, mats.frostedGlass);
  wallR.position.y = 2.05;
  wallR.rotation.y = -Math.PI * 0.5;

  // Curved carved frosted-ice sanctuary seating bench
  const benchGeo = trackGeo(
    new THREE.TorusGeometry(3.8, 0.26, 6, 16, Math.PI * 0.35)
  );
  const benchL = new THREE.Mesh(benchGeo, mats.frostedIce);
  benchL.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.32);
  benchL.position.set(-0.3, 0.45, 0);
  alcoveGroup.add(wallL, wallR, benchL);

  // =========================================================================
  // 12. DESTINATION 07: CONTACT — NORTHERN BEACON SANCTUARY CITADEL (z = -170)
  // =========================================================================
  const sanctuaryGroup = new THREE.Group();
  sanctuaryGroup.position.set(pathCenterXAtZ(-170), -1.82, -170);
  root.add(sanctuaryGroup);

  const lowerTerrace = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.6, 7.6, 0.45, 10)),
    mats.darkArcticSteel
  );
  lowerTerrace.position.y = 0.22;
  const upperTerrace = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.8, 5.4, 0.46, 10)),
    mats.frostedIce
  );
  upperTerrace.position.y = 0.66;
  sanctuaryGroup.add(lowerTerrace, upperTerrace);

  const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.02, 7.9, 6)), mats.clearIce);
  spire.position.set(0, 4.8, -1.8);
  spire.castShadow = !softwareGl;
  sanctuaryGroup.add(spire);

  const sPylonGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.34, 4.2, 6));
  const sPylonL = new THREE.Mesh(sPylonGeo, mats.silverTrim);
  sPylonL.position.set(-3.4, 2.8, -1.2);
  const sPylonR = new THREE.Mesh(sPylonGeo, mats.silverTrim);
  sPylonR.position.set(3.4, 2.8, -1.2);
  sanctuaryGroup.add(sPylonL, sPylonR);

  const sanctuaryCrownGroup = new THREE.Group();
  sanctuaryCrownGroup.position.set(0, 4.15, -1.8);
  sanctuaryGroup.add(sanctuaryCrownGroup);

  const crownGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x94b0c0, transparent: true, opacity: 0.45 })
  );
  const crownRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.82, 0.045, 10, 48)),
    crownGlowMat
  );
  crownRing.rotation.x = Math.PI * 0.5;
  sanctuaryCrownGroup.add(crownRing);

  registerTarget(
    'sanctuary-beacon',
    sanctuaryCrownGroup,
    [3.8, 4.4, 3.8],
    [0, 0, 0],
    {
      type: 'navigate',
      section: 'contact',
      label: 'Northern Beacon Sanctuary',
      subtitle: 'Open Project Enquiry',
    },
    crownGlowMat
  );

  // Interactive Nature Landmarks & Clickable Alpine Mountain Massifs
  const waterfallHotspot = new THREE.Group();
  waterfallHotspot.position.set(pathCenterXAtZ(-9.5) - 7.8, 1.5, -9.5);
  root.add(waterfallHotspot);
  registerTarget(
    'nature-waterfall-overlook',
    waterfallHotspot,
    [5.2, 8.8, 5.2],
    [0, 1.5, 0],
    {
      type: 'focusViewpoint',
      viewpointId: 'waterfall-gorge',
      label: 'Glacial Cascade Falls',
      subtitle: 'Fly to Waterfall Overlook',
    }
  );

  const lakeHotspot = new THREE.Group();
  lakeHotspot.position.set(pathCenterXAtZ(-138) + 12.2, -1.2, -138);
  root.add(lakeHotspot);
  registerTarget(
    'nature-alpine-tarn',
    lakeHotspot,
    [8.2, 3.8, 10.5],
    [0, 0.5, 0],
    {
      type: 'focusViewpoint',
      viewpointId: 'tarn-sanctuary',
      label: 'Alpine Tarn & Ice Floes',
      subtitle: 'View Mountain Tarn & Brook Trout',
    }
  );

  const stagHotspot = new THREE.Group();
  stagHotspot.position.set(pathCenterXAtZ(-42.5) - 14.2, terrainHeightAt(pathCenterXAtZ(-42.5) - 14.2, -42.5) + 0.8, -42.5);
  root.add(stagHotspot);
  registerTarget(
    'nature-stag-clearing',
    stagHotspot,
    [6.5, 4.2, 6.5],
    [0, 0.6, 0],
    {
      type: 'focusViewpoint',
      viewpointId: 'stag-clearing',
      label: 'Timber Clearing Wildlife',
      subtitle: 'Observe Foraging Alpine Stag',
    }
  );

  const westMountainHotspot = new THREE.Group();
  westMountainHotspot.position.set(-42.0, 16.0, -56.0);
  root.add(westMountainHotspot);
  registerTarget(
    'mountain-west-ridge',
    westMountainHotspot,
    [32.0, 34.0, 74.0],
    [0, 0, 0],
    {
      type: 'focusViewpoint',
      viewpointId: 'west-ridge',
      label: 'West Cordillera Ridge',
      subtitle: 'Click Mountain · View Peak Overlook',
    }
  );

  const eastMountainHotspot = new THREE.Group();
  eastMountainHotspot.position.set(44.0, 17.0, -106.0);
  root.add(eastMountainHotspot);
  registerTarget(
    'mountain-east-glacier',
    eastMountainHotspot,
    [32.0, 36.0, 78.0],
    [0, 0, 0],
    {
      type: 'focusViewpoint',
      viewpointId: 'east-glacier',
      label: 'East Glacier Massif',
      subtitle: 'Click Mountain · View Glacier Ridge',
    }
  );

  const northSummitHotspot = new THREE.Group();
  northSummitHotspot.position.set(0, 26.0, -226.0);
  root.add(northSummitHotspot);
  registerTarget(
    'mountain-north-summit',
    northSummitHotspot,
    [130.0, 52.0, 48.0],
    [0, 0, 0],
    {
      type: 'focusViewpoint',
      viewpointId: 'north-summit',
      label: 'North Alpine Cordillera',
      subtitle: 'Click Summit · Panorama Overlook',
    }
  );

  return {
    root,
    heroPrism,
    heroOuterRing,
    aboutAstrolabeRing,
    gyroRings: [gyroRing1, gyroRing2, gyroRing3],
    interactiveTargets,
    skillCrystalMeshes,
    exhibitTotemGroups,
    updateLivingNature: (t: number, dt: number, camPos: THREE.Vector3) => {
      if (pendingExhibitTextures.length > 0 && t >= nextTextureLoadTime) {
        const batchCount = camPos.z < -42 ? 2 : 1;
        for (let b = 0; b < batchCount && pendingExhibitTextures.length > 0; b++) {
          let bestIdx = 0;
          let bestDist = Math.abs(pendingExhibitTextures[0].priorityZ - camPos.z);
          for (let j = 1; j < pendingExhibitTextures.length; j++) {
            const d = Math.abs(pendingExhibitTextures[j].priorityZ - camPos.z);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = j;
            }
          }
          const [nextTask] = pendingExhibitTextures.splice(bestIdx, 1);
          nextTask?.run();
        }
        nextTextureLoadTime = t + (camPos.z < -42 ? 0.08 : 0.16);
      }

      propsHandles.updateNatureProps(t, dt, camPos);
      wildlife.update(t, dt, camPos);
    },
    dispose: () => {
      disposed = true;
      pendingExhibitTextures.length = 0;
      wildlife.dispose();
      geometries.forEach((g) => g.dispose());
      customMaterials.forEach((m) => m.dispose());
      customTextures.forEach((t) => t.dispose());
    },
  };
}
