import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import { BlackHole } from '@visual/blackhole/BlackHole';
import { SGR_A_FACTS, SGR_A_STAR, schwarzschildRadiusKm } from '@data/deepSky/sgrAStar';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { navigateTo } from '@app/routes/navigation';
import './SgrALab.css';

/** Lab route for future sections (ADR-0011); intentionally not linked from the site. */
export const SGR_A_LAB_ROUTE = '/lab/sgr-a';

const VIEWS = {
  tilted: { label: 'Под углом', position: [0, 7.5, 27] },
  edge: { label: 'Сбоку', position: [0, 1.6, 27] },
  top: { label: 'Сверху', position: [0, 27, 0.6] },
} as const;
type ViewId = keyof typeof VIEWS;

type Controls = ComponentRef<typeof OrbitControls>;

function CameraDirector({
  view,
  controls,
  onArrive,
}: {
  view: ViewId | null;
  controls: React.RefObject<Controls | null>;
  onArrive: () => void;
}) {
  const camera = useThree((s) => s.camera);
  const goal = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    if (!view || !controls.current) return;
    const [x, y, z] = VIEWS[view].position;
    goal.set(x, y, z);
    camera.position.lerp(goal, 1 - Math.exp(-2.2 * Math.min(delta, 0.1)));
    controls.current.target.set(0, 0, 0);
    controls.current.update();
    if (camera.position.distanceTo(goal) < 0.05) onArrive();
  });
  return null;
}

function go(event: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  navigateTo(path);
}

const n = (value: number, digits = 1) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(value);

export function SgrALab() {
  const [view, setView] = useState<ViewId | null>(null);
  const [disk, setDisk] = useState(true);
  const [animate, setAnimate] = useState(true);
  const controls = useRef<Controls>(null);
  const phone = typeof window !== 'undefined' && window.innerWidth < 768;

  const rs = schwarzschildRadiusKm(SGR_A_STAR.massSolar);
  const sunRadius = objectRegistry.require('sun').body.physical.radiusKm ?? NaN;
  const mercuryOrbit = objectRegistry.require('mercury').body.orbit?.semiMajorAxisKm ?? NaN;

  return (
    <div className="lab-page">
      <header className="home-header">
        <a className="home-logo" href="/" onClick={(e) => go(e, '/')} aria-label="Quasarium — на главную">
          QUASARIUM
        </a>
        <span className="lab-badge">Лаборатория · для будущих разделов</span>
      </header>
      <main className="lab-layout">
        <section className="lab-stage" aria-label="Модель чёрной дыры Стрелец A*">
          <Canvas
            camera={{ fov: 45, position: [...VIEWS.tilted.position], near: 0.05, far: 2000 }}
            dpr={phone ? [1, 1] : [1, 1.5]}
          >
            <BlackHole steps={phone ? 200 : 320} disk={disk} animate={animate} />
            <OrbitControls
              ref={controls}
              enablePan={false}
              minDistance={6}
              maxDistance={60}
              onStart={() => setView(null)}
            />
            <CameraDirector view={view} controls={controls} onArrive={() => setView(null)} />
          </Canvas>
          <details className="lab-disclosure">
            <summary>Это иллюстрация, а не снимок</summary>
            <p>
              Изгиб света рассчитан по приближённым уравнениям теории относительности для невращающейся чёрной
              дыры. Диск газа, его вращение и цвета — учебная модель; настоящий снимок телескопа EHT сделан в
              радиодиапазоне, и кольцо на нём размытое. Масштаб: от центра до горизонта событий — одна единица
              модели.
            </p>
          </details>
        </section>
        <aside className="lab-panel">
          <h1>{SGR_A_STAR.names.ru}</h1>
          <p className="lab-sub">{SGR_A_STAR.names.en} · сверхмассивная чёрная дыра в центре Млечного Пути</p>

          <div className="lab-controls" role="group" aria-label="Ракурс">
            {(Object.keys(VIEWS) as ViewId[]).map((id) => (
              <button key={id} type="button" onClick={() => setView(id)}>
                {VIEWS[id].label}
              </button>
            ))}
          </div>
          <div className="lab-controls">
            <label>
              <input type="checkbox" checked={disk} onChange={(e) => setDisk(e.target.checked)} /> Диск газа
            </label>
            <label>
              <input type="checkbox" checked={animate} onChange={(e) => setAnimate(e.target.checked)} />{' '}
              Вращение
            </label>
          </div>

          <h2>Главное в цифрах</h2>
          <dl className="lab-numbers">
            <div>
              <dt>Масса</dt>
              <dd>≈ {n(SGR_A_STAR.massSolar / 1e6, 0)} млн масс Солнца</dd>
            </div>
            <div>
              <dt>Расстояние</dt>
              <dd>≈ {n(SGR_A_STAR.distanceLy, 0)} световых лет</dd>
            </div>
            <div>
              <dt>Горизонт событий</dt>
              <dd>
                ≈ {n((2 * rs) / 1e6)} млн км в поперечнике
                <span>
                  в {n(rs / sunRadius, 0)} раз больше Солнца; поместился бы внутри орбиты Меркурия (
                  {n(mercuryOrbit / 1e6, 0)} млн км)
                </span>
              </dd>
            </div>
          </dl>
          <p className="lab-note">
            Размер горизонта рассчитан по массе: r = 2GM/c², с номинальным GM☉ (МАС, 2015). Сравнение — с
            данными атласа.
          </p>

          <h2>Интересно знать</h2>
          <ol className="lab-facts">
            {SGR_A_FACTS.map((fact) => (
              <li key={fact.text}>
                {fact.text}
                <a href={fact.url} target="_blank" rel="noreferrer">
                  Источник · {fact.source}
                </a>
              </li>
            ))}
          </ol>
        </aside>
      </main>
    </div>
  );
}
