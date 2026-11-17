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
  /** Owner's narration for the step and its length in seconds. */
  voice: { src: string; seconds: number };
}

/** Drawn-scene camera poses (Earth at the origin, Moon orbit ≈ 6, Sun at −16). */
const POSES = {
  overview: { position: [5, 9, 23], target: [-5, 0, 0] },
  top: { position: [-3, 21, 0.5], target: [-3, 0, 0] },
  // Front-left and a little above: the Moon, its shadow and the sunlit Europe in one view.
  side: { position: [-10.5, 4.8, 8.5], target: [-3.4, 0.5, 0] },
  closeEarth: { position: [-8.6, 5.6, 4.6], target: [-1.6, 0.6, 0] },
  // Moon and Earth both in frame on wide and tall screens, Europe facing the camera.
  shadow: { position: [-10, 5.4, 8], target: [-3.1, 0.6, 0] },
  // Side-on to the ecliptic, high enough to keep the lifted Moon in frame.
  edge: { position: [-3.5, 2.2, 19], target: [-4, 2.2, 0] },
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
    voice: { src: '/assets/eclipse/voice/step-1.m4a', seconds: 14.8 },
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
    voice: { src: '/assets/eclipse/voice/step-2.m4a', seconds: 13.3 },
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
    voice: { src: '/assets/eclipse/voice/step-3.m4a', seconds: 13.6 },
  },
  {
    id: 'shadow',
    title: 'Тень Луны бежит по Земле',
    text: 'Тень Луны бежит по Европейской части России. Где проходит самая тёмная тень, днём становится темно — это полное солнечное затмение. Вокруг полутень: там Солнце закрыто лишь частично.',
    pose: POSES.shadow,
    from: { moonDeg: 179.2, nodeDeg: RUSSIA_NODE },
    to: { moonDeg: 180.4, nodeDeg: RUSSIA_NODE },
    distance: 'perigee',
    seconds: 14,
    showSky: true,
    voice: { src: '/assets/eclipse/voice/step-4.m4a', seconds: 21.8 },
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
    voice: { src: '/assets/eclipse/voice/step-5.m4a', seconds: 15.7 },
  },
  {
    id: 'annular',
    title: 'Луна далеко — остаётся огненное кольцо',
    text: 'Орбита Луны слегка вытянута. Если затмение случается, когда Луна дальше от Земли, она кажется меньше Солнца и не закрывает его целиком.',
    pose: POSES.shadow,
    from: { moonDeg: 179.6, nodeDeg: RUSSIA_NODE_FAR },
    to: { moonDeg: 180, nodeDeg: RUSSIA_NODE_FAR },
    distance: 'apogee',
    seconds: 8,
    showSky: true,
    voice: { src: '/assets/eclipse/voice/step-6.m4a', seconds: 18.6 },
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
    voice: { src: '/assets/eclipse/voice/step-7.m4a', seconds: 11.0 },
  },
];

/** Pause after the motion before the next step starts automatically. */
export const HOLD_SECONDS = 3.5;
/** Pause after the narration ends, when sound is on. */
export const VOICE_HOLD_SECONDS = 1.5;

/** With sound on, the motion stretches to the narration so both end together. */
export function motionSeconds(step: TourStep, sound: boolean): number {
  return sound ? Math.max(step.seconds, step.voice.seconds - 1) : step.seconds;
}

export function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
