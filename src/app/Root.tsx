import { lazy, Suspense } from 'react';
import { HomePage } from '@app/home/HomePage';
import { isHomePath, usePathname } from '@app/routes/navigation';

// The atlas brings Three.js and the 3D scene; the home page must not wait for it.
const Atlas = lazy(() => import('@app/App').then((module) => ({ default: module.App })));

/** Top-level page switch: the home page at `/`, the atlas everywhere else. */
export function Root() {
  const pathname = usePathname();
  if (isHomePath(pathname)) return <HomePage />;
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
