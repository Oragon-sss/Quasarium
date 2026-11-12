import { useEffect } from 'react';
import { applyRoute, currentRoute, useEngineStore } from '@core/engine/engineStore';

/**
 * Keeps the address bar and the engine in step, in both directions.
 *
 * Three behaviours the product requires (docs/02-product-scope.md, section 2.1):
 *   - a link like /jupiter/europa opens straight at Europa;
 *   - navigating in the scene updates the address bar;
 *   - the browser's back button behaves exactly like zooming out.
 *
 * The last one is why history entries are pushed per navigation rather than
 * replaced: back has to walk the same path the reader walked in.
 */
export function useRouteSync(): void {
  const scale = useEngineStore((state) => state.scale);
  const focus = useEngineStore((state) => state.focusedId);

  // Restore whatever the address bar already says, once, on mount.
  useEffect(() => {
    applyRoute(window.location.pathname);
    // Intentionally mount-only: later changes arrive through popstate below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Engine -> address bar.
  useEffect(() => {
    const route = currentRoute();
    if (window.location.pathname === route) return;

    window.history.pushState({ route }, '', route);
  }, [scale, focus]);

  // Address bar -> engine.
  useEffect(() => {
    const onPopState = () => {
      // Catalogue history changes query parameters without moving the camera.
      if (window.location.pathname !== currentRoute()) applyRoute(window.location.pathname);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
}
