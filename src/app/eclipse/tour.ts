import {
  EXAMPLE_LATITUDE_DEG,
  nodeForShadowLatitude,
  type MoonDistance,
} from '@core/eclipse/eclipseGeometry';

/** Node longitudes that put the example shadow over Russia (≈56° N). */
export const RUSSIA_NODE = nodeForShadowLatitude(EXAMPLE_LATITUDE_DEG, 'perigee');
const RUSSIA_NODE_FAR = nodeForShadowLatitude(EXAMPLE_LATITUDE_DEG, 'apogee');

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface TourStep {
  id: string;
  title: string;
  text: string;
  pose: CameraPose;
  /** Scene parameters at the start and end of the step; interpolated smoothly. */
  from: { moonDeg: number; nodeDeg: number };
  to: { moonDeg: number; nodeDeg: number };
  distance: MoonDistance;
  /** Duration of the motion, seconds; the step then holds before moving on. */
  seconds: number;
  showSky: boolean;
}

/** Drawn-scene camera poses (Earth at the origin, Moon orbit ≈ 6, Sun at −16). */
const POSES = {
  overview: { position: [5, 9, 23], target: [-5, 0, 0] },
  top: { position: [-3, 21, 0.5], target: [-3, 0, 0] },
  // Front-left and a little above: the Moon, its shadow and the sunlit Europe in one view.
  side: { position: [-10.5, 4.8, 8.5], target: [-3.4, 0.5, 0] },
  closeEarth: { position: [-8.6, 5.6, 4.6], target: [-1.6, 0.6, 0] },
  edge: { position: [-3, 0.35, 15], target: [-3, 0.4, 0] },
} as const satisfies Record<string, CameraPose>;

export const FREE_POSE: CameraPose = POSES.closeEarth;

export const TOUR: readonly TourStep[] = [
  {
    id: 'intro',
    title: 'Солнце, Земля и Луна',
    text: 'Солнце светит, Земля обходит Солнце, а Луна — Землю. Земля и Луна отбрасывают тени в сторону от Солнца.',
    pose: POSES.overview,
    from: { moonDeg: 80, nodeDeg: RUSSIA_NODE },
    to: { moonDeg: 115, nodeDeg: RUSSIA_NODE },
    distance: 'perigee',
    seconds: 7,
    showSky: false,
  },
  {
    id: 'orbit',
    title: 'Луна обходит Землю примерно за месяц',
    text: 'За месяц Луна побывает со всех сторон от Земли: то за ней, то между Землёй и Солнцем.',
    pose: POSES.top,
    from: { moonDeg: 115, nodeDeg: RUSSIA_NODE },
    to: { moonDeg: 172, nodeDeg: RUSSIA_NODE },
    distance: 'perigee',
    seconds: 9,
    showSky: false,
  },
  {
    id: 'new-moon',
    title: 'Новолуние: Луна между Солнцем и Землёй',
    text: 'Сейчас Луна встала прямо между Солнцем и Землёй. Её тень — тёмный конус — тянется к Земле.',
    pose: POSES.side,
    from: { moonDeg: 172, nodeDeg: RUSSIA_NODE },
    to: { moonDeg: 179.2, nodeDeg: RUSSIA_NODE },
    distance: 'perigee',
    seconds: 7,
    showSky: false,
  },
  {
    id: 'shadow',
    title: 'Тень Луны бежит по Земле',
    text: 'Тень Луны бежит по Европейской части России. Где проходит самая тёмная тень, днём становится темно — это полное солнечное затмение. Вокруг полутень: там Солнце закрыто лишь частично.',
    pose: POSES.closeEarth,
    from: { moonDeg: 179.2, nodeDeg: RUSSIA_NODE },
    to: { moonDeg: 180.4, nodeDeg: RUSSIA_NODE },
    distance: 'perigee',
    seconds: 14,
    showSky: true,
  },
  {
    id: 'tilt',
    title: 'Почему затмение бывает не каждый месяц?',
    text: 'Орбита Луны наклонена. Чаще всего в новолуние Луна проходит чуть выше или чуть ниже — и её тень пролетает мимо Земли.',
    pose: POSES.edge,
    from: { moonDeg: 180, nodeDeg: RUSSIA_NODE },
    to: { moonDeg: 180, nodeDeg: 95 },
    distance: 'perigee',
    seconds: 10,
    showSky: true,
  },
  {
    id: 'annular',
    title: 'Луна далеко — остаётся огненное кольцо',
    text: 'Орбита Луны слегка вытянута. Если затмение случается, когда Луна дальше от Земли, она кажется меньше Солнца и не закрывает его целиком.',
    pose: POSES.closeEarth,
    from: { moonDeg: 179.6, nodeDeg: RUSSIA_NODE_FAR },
    to: { moonDeg: 180, nodeDeg: RUSSIA_NODE_FAR },
    distance: 'apogee',
    seconds: 8,
    showSky: true,
  },
  {
    id: 'your-turn',
    title: 'Теперь попробуй сам!',
    text: 'Двигай Луну по орбите, поворачивай орбиту и меняй расстояние — и смотри, когда получится затмение.',
    pose: POSES.overview,
    from: { moonDeg: 180, nodeDeg: RUSSIA_NODE },
    to: { moonDeg: 160, nodeDeg: RUSSIA_NODE },
    distance: 'perigee',
    seconds: 5,
    showSky: false,
  },
];

/** Pause after the motion before the next step starts automatically. */
export const HOLD_SECONDS = 3.5;

export function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
