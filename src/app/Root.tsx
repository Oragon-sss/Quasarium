import { lazy, Suspense } from 'react';
import { HomePage } from '@app/home/HomePage';
import { ECLIPSE_ROUTE, isHomePath, usePathname } from '@app/routes/navigation';

// The atlas brings Three.js and the 3D scene; the home page must not wait for it.
const Atlas = lazy(() => import('@app/App').then((module) => ({ default: module.App })));
const SgrALab = lazy(() => import('@app/lab/SgrALab').then((module) => ({ default: module.SgrALab })));
const Eclipse = lazy(() =>
  import('@app/eclipse/EclipsePage').then((module) => ({ default: module.EclipsePage })),
);

/** Top-level page switch: the home page at `/`, the atlas everywhere else. */
export function Root() {
  const pathname = usePathname();
  if (isHomePath(pathname)) return <HomePage />;
  // Lab page for future sections (ADR-0011): reachable by address only, not linked.
  if (pathname === '/lab/sgr-a')
    return (
      <Suspense
        fallback={
          <div className="atlas-loading" role="status">
            Загружаем модель…
          </div>
        }
      >
        <SgrALab />
      </Suspense>
    );
  if (pathname === ECLIPSE_ROUTE)
    return (
      <Suspense
        fallback={
          <div className="atlas-loading" role="status">
            Загружаем модель затмения…
          </div>
        }
      >
        <Eclipse />
      </Suspense>
    );
  return (
    <Suspense
      fallback={
        <div className="atlas-loading" role="status">
          Загружаем атлас…
        </div>
      }
    >
      <Atlas />
    </Suspense>
  );
}
