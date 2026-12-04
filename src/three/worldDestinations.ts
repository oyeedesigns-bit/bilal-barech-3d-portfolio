import type { SectionId } from '../context/SpatialWorldContext';

export interface WorldDestinationSpec {
  id: SectionId;
  title: string;
  scrollU: number;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  fogHex: number;
  skyHex: number;
  accentHex: number;
  secondaryHex: number;
  fogDensity: number;
}

/**
 * Continuous spatial waypoints through one connected 3D alpine mountain ecosystem along -Z.
 * Calibrated to natural overcast winter daylight, pale mist haze, and restrained blue-grey shadows.
 */
export const WORLD_DESTINATIONS: WorldDestinationSpec[] = [
  {
    id: 'home',
    title: 'Alpine Valley Entrance',
    scrollU: 0.0,
    camPos: [0.0, 1.86, 17.5],
    lookAt: [0.2, 1.15, -2.0],
    fogHex: 0xa4b3c2,
    skyHex: 0x7b8c9e,
    accentHex: 0x7aa4b8,
    secondaryHex: 0xd0dce6,
    fogDensity: 0.0056,
  },
  {
    id: 'about',
    title: 'Glacial Gorge & Trail Pavilion',
    scrollU: 0.13,
    camPos: [1.05, 1.72, -10.8],
    lookAt: [0.0, 1.08, -24.5],
    fogHex: 0x9aaab9,
    skyHex: 0x728395,
    accentHex: 0x7aa4b8,
    secondaryHex: 0xc9d6e2,
    fogDensity: 0.0064,
  },
  {
    id: 'expertise',
    title: 'Alpine Skills Exhibition',
    scrollU: 0.25,
    camPos: [-1.0, 1.92, -34.2],
    lookAt: [0.0, 1.12, -48.0],
    fogHex: 0xa1b0bf,
    skyHex: 0x78899b,
    accentHex: 0x7aa4b8,
    secondaryHex: 0xc4d1de,
    fogDensity: 0.0058,
  },
  {
    id: 'services',
    title: 'Timber & Glass Gorge Bridge',
    scrollU: 0.37,
    camPos: [0.9, 1.9, -58.2],
    lookAt: [0.0, 1.02, -72.0],
    fogHex: 0xa7b6c4,
    skyHex: 0x7e8fa1,
    accentHex: 0x89aec0,
    secondaryHex: 0xd2dde7,
    fogDensity: 0.0056,
  },
  {
    id: 'work',
    title: 'Mountain Exhibition & Theatre',
    scrollU: 0.54,
    camPos: [-0.85, 2.08, -81.8],
    lookAt: [0.0, 1.2, -96.5],
    fogHex: 0xa3b2c0,
    skyHex: 0x7a8b9c,
    accentHex: 0x7aa4b8,
    secondaryHex: 0xcbd7e3,
    fogDensity: 0.0054,
  },
  {
    id: 'process',
    title: 'High-Ridge Observatory',
    scrollU: 0.74,
    camPos: [0.85, 1.92, -105.8],
    lookAt: [0.0, 1.18, -120.0],
    fogHex: 0x9eadbc,
    skyHex: 0x768799,
    accentHex: 0x7aa4b8,
    secondaryHex: 0xc4d0dc,
    fogDensity: 0.0057,
  },
  {
    id: 'testimonials',
    title: 'Alpine Tarn Overlook',
    scrollU: 0.87,
    camPos: [-0.6, 1.82, -130.0],
    lookAt: [0.0, 1.02, -144.0],
    fogHex: 0x99a8b7,
    skyHex: 0x718293,
    accentHex: 0x86a8ba,
    secondaryHex: 0xd0dce6,
    fogDensity: 0.0058,
  },
  {
    id: 'contact',
    title: 'North Ridge Stone Sanctuary',
    scrollU: 1.0,
    camPos: [0.0, 2.18, -152.2],
    lookAt: [0.0, 1.48, -172.0],
    fogHex: 0x9eabba,
    skyHex: 0x768798,
    accentHex: 0x7aa4b8,
    secondaryHex: 0xcdd9e4,
    fogDensity: 0.0054,
  },
];

export const DESTINATION_BY_ID: Record<SectionId, WorldDestinationSpec> =
  WORLD_DESTINATIONS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<SectionId, WorldDestinationSpec>
  );

export type WorldViewpointId =
  | 'west-ridge'
  | 'east-glacier'
  | 'north-summit'
  | 'waterfall-gorge'
  | 'tarn-sanctuary'
  | 'stag-clearing'
  | 'observatory-gyro';

export interface WorldViewpoint {
  id: WorldViewpointId;
  title: string;
  subtitle: string;
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

export const WORLD_VIEWPOINTS: Record<WorldViewpointId, WorldViewpoint> = {
  'west-ridge': {
    id: 'west-ridge',
    title: 'West Cordillera Ridge',
    subtitle: 'Granite Buttresses & Snowbound Ridge',
    camPos: [-6.8, 5.2, -43.5],
    lookAt: [-42.0, 20.5, -56.0],
  },
  'east-glacier': {
    id: 'east-glacier',
    title: 'East Glacier Massif',
    subtitle: 'Alpine Chutes & Spindrift Crests',
    camPos: [7.6, 5.6, -91.0],
    lookAt: [45.0, 22.0, -106.0],
  },
  'north-summit': {
    id: 'north-summit',
    title: 'North Alpine Cordillera',
    subtitle: 'High Horizon Massif Panorama',
    camPos: [-1.5, 6.8, -144.0],
    lookAt: [2.0, 29.0, -236.0],
  },
  'waterfall-gorge': {
    id: 'waterfall-gorge',
    title: 'Glacial Cascade Falls',
    subtitle: 'Frozen Gorge Overlook & Mist Basin',
    camPos: [-3.4, 2.35, -16.2],
    lookAt: [-10.8, 3.8, -8.5],
  },
  'tarn-sanctuary': {
    id: 'tarn-sanctuary',
    title: 'Alpine Tarn & Ice Floes',
    subtitle: 'Clear Mountain Water & Brook Trout',
    camPos: [7.4, 2.25, -129.6],
    lookAt: [14.8, -1.2, -138.8],
  },
  'stag-clearing': {
    id: 'stag-clearing',
    title: 'Timber Clearing Wildlife',
    subtitle: 'Foraging Alpine Stag & Spruce Margin',
    camPos: [-5.8, 2.1, -37.2],
    lookAt: [-13.8, 0.2, -42.5],
  },
  'observatory-gyro': {
    id: 'observatory-gyro',
    title: 'High-Ridge Observatory',
    subtitle: '3-Axis Arctic Gyroscope Station',
    camPos: [2.8, 2.4, -112.4],
    lookAt: [-0.8, 1.35, -120.0],
  },
};

