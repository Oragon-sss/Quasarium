import { useEffect, useState } from 'react';
import type { SatelliteAvailability } from '@data/satelliteBrowser';

export interface CatalogueRoute {
  host: string;
  query: string;
  availability: SatelliteAvailability;
  page: number;
  id: string | null;
}
export const INITIAL_CATALOGUE: CatalogueRoute = {
  host: 'all',
  query: '',
  availability: 'all',
  page: 1,
  id: null,
};
const keys = ['moons', 'moonHost', 'moonQ', 'moonState', 'moonPage'];
export function readCatalogueRoute(search: string): CatalogueRoute | null {
  const p = new URLSearchParams(search);
  if (!p.has('moons')) return null;
  const availability = p.get('moonState');
  const page = Number(p.get('moonPage'));
  return {
    host: p.get('moonHost') || 'all',
    query: (p.get('moonQ') ?? '').slice(0, 120),
    availability: availability === 'model' || availability === 'catalogue' ? availability : 'all',
    page: Number.isFinite(page) && page > 0 ? Math.min(100000, Math.floor(page)) : 1,
    id: p.get('moons') && p.get('moons') !== 'all' ? p.get('moons') : null,
  };
}
export function catalogueURL(route: CatalogueRoute | null, href: string): string {
  const url = new URL(href);
  keys.forEach((key) => url.searchParams.delete(key));
  if (route) {
    url.searchParams.set('moons', route.id ?? 'all');
    if (route.host !== 'all') url.searchParams.set('moonHost', route.host);
    if (route.query) url.searchParams.set('moonQ', route.query);
    if (route.availability !== 'all') url.searchParams.set('moonState', route.availability);
    if (route.page > 1) url.searchParams.set('moonPage', String(route.page));
  }
  return url.pathname + url.search + url.hash;
}
export function useSatelliteCatalogueRoute() {
  const [route, setRoute] = useState(() => readCatalogueRoute(window.location.search));
  useEffect(() => {
    const sync = () => setRoute(readCatalogueRoute(window.location.search));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const update = (next: CatalogueRoute | null, push = false) => {
    const url = catalogueURL(next, window.location.href);
    if (push) window.history.pushState({ ...window.history.state, quasariumCatalogue: true }, '', url);
    else window.history.replaceState(window.history.state, '', url);
    setRoute(next);
  };
  const close = () => {
    setRoute(null);
    if (window.history.state?.quasariumCatalogue) window.history.back();
    else {
      const state = { ...window.history.state };
      delete state.quasariumCatalogue;
      window.history.replaceState(state, '', catalogueURL(null, window.location.href));
    }
  };
  const navigate = (target: string) => {
    // Keep the catalogue entry in history: Back from a model restores its record.
    setRoute(null);
    window.history.pushState({ route: target }, '', target);
  };
  return { route, update, close, navigate };
}
