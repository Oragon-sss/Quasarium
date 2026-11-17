import { CameraRig } from '@app/scene/CameraRig';
import { BodyMarkers } from '@app/scene/BodyMarkers';
import { CosmicEnvironment } from '@visual/environment/CosmicEnvironment';
import { OrbitPaths } from '@visual/orbits/OrbitPaths';
import { SceneDiagnostics } from '@visual/SceneDiagnostics';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { PrototypeOrbits } from './PrototypeOrbits';
import { SceneLabels } from './SceneLabels';
import { MainBelt } from '@visual/environment/MainBelt';
import { KuiperBelt } from '@visual/environment/KuiperBelt';

/** Simulated days per real second in the overview. */
const OVERVIEW_DAYS_PER_SECOND = 0.05;
/** While a system is inspected, its fastest moon takes at least this long per orbit. */
const MIN_INSPECTED_ORBIT_SECONDS = 90;

/**
 * Time flow for the current focus: a moon, or a planet with moons, slows the
 * clock so the fastest moon of that system stays easy to follow.
 */
const rateCache = new Map<string, number>();
function inspectionRate(focusedId: string | null): number {
  if (!focusedId) return OVERVIEW_DAYS_PER_SECOND;
  const cached = rateCache.get(focusedId);
  if (cached !== undefined) return cached;
  const rate = computeInspectionRate(focusedId);
  rateCache.set(focusedId, rate);
  return rate;
}

function computeInspectionRate(focusedId: string): number {
  const focused = objectRegistry.get(focusedId)?.body;
  const systemId = focused?.kind === 'moon' ? focused.parentId : focused?.id;
  if (!systemId) return OVERVIEW_DAYS_PER_SECOND;
  const periods = objectRegistry
    .featuredMoons(systemId)
    .map((moon) => moon.orbit?.orbitalPeriodDays)
    .filter((days): days is number => typeof days === 'number' && days > 0);
  if (!periods.length) return OVERVIEW_DAYS_PER_SECOND;
  return Math.min(OVERVIEW_DAYS_PER_SECOND, Math.min(...periods) / MIN_INSPECTED_ORBIT_SECONDS);
}

/**
 * Everything inside the Canvas.
 *
 * Visual materials stay separate from scientific positions and camera state.
 */
export function SceneRoot({
  reducedMotion,
  surfaceRotation,
  inspectionLight,
  showBelt = true,
  showRings = true,
  showKuiper = true,
}: {
  reducedMotion: boolean;
  surfaceRotation: number;
  inspectionLight: boolean;
  showBelt?: boolean;
  showRings?: boolean;
  showKuiper?: boolean;
}) {
  const clock = useRef(0);
  const rate = useRef(OVERVIEW_DAYS_PER_SECOND);
  const continuous = useEngineStore((s) => s.continuous);
  useFrame((_, delta) => {
    const state = useEngineStore.getState();
    // Ease between overview speed and the calmer speed of an inspected system.
    rate.current += (inspectionRate(state.focusedId) - rate.current) * (1 - Math.exp(-2 * delta));
    if (continuous && !reducedMotion && !state.paused) clock.current += delta * rate.current;
  });
  return (
    <>
      <CameraRig reducedMotion={reducedMotion} clock={clock} />
      <CosmicEnvironment />
      {continuous ? <PrototypeOrbits clock={clock} /> : <OrbitPaths />}
      {continuous && <MainBelt visible={showBelt} clock={clock} />}
      {continuous && <KuiperBelt visible={showKuiper} clock={clock} />}
      <SceneDiagnostics />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 0]} intensity={2.4} distance={0} decay={0} color="#ffb45a" />
      <BodyMarkers
        reducedMotion={reducedMotion}
        surfaceRotation={surfaceRotation}
        inspectionLight={inspectionLight}
        clock={clock}
        ringsVisible={showRings}
      />
      {continuous && <SceneLabels />}
    </>
  );
}
