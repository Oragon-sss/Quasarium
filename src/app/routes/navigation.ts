import { useEffect, useState } from 'react';

export { ATLAS_ROOT } from '@core/engine/routes';
export const HOME_ROUTE = '/';
/** Interactive solar eclipse lesson (ADR-0010). */
export const ECLIPSE_ROUTE = '/eclipse';

export function isHomePath(pathname: string): boolean {
  return pathname === HOME_ROUTE || pathname === '/index.html';
}

/** Client-side navigation between the home page and the atlas, no reload. */
export function navigateTo(path: string): void {
  if (window.location.pathname === path) return;
  window.history.pushState({ route: path }, '', path);
  window.dispatchEvent(new PopStateEvent('popstate', { state: { route: path } }));
}

/** The current pathname, kept in step with Back/Forward and `navigateTo`. */
export function usePathname(): string {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  useEffect(() => {
    const update = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  return pathname;
}
