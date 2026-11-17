import { useEffect, useMemo, useRef, useState } from 'react';
import {
  eclipseConstants,
  eclipseState,
  type EclipseInput,
  type MoonDistance,
} from '@core/eclipse/eclipseGeometry';
import { ATLAS_ROOT, navigateTo } from '@app/routes/navigation';
import { EclipseScene } from './EclipseScene';
import { SkyView } from './SkyView';
import './EclipsePage.css';

const KIND_TEXT = {
  total: {
    title: 'Полное солнечное затмение',
    text: 'Луна целиком закрыла Солнце. В узкой полосе, где проходит самая тёмная тень Луны, днём становится темно, как в сумерках, и видна солнечная корона.',
  },
  annular: {
    title: 'Кольцеобразное затмение',
    text: 'Луна сейчас дальше от Земли и кажется чуть меньше Солнца. Она не закрывает его целиком — остаётся яркое «огненное кольцо».',
  },
  partial: {
    title: 'Частное затмение',
    text: 'Луна закрывает только часть Солнца: Земля попала в полутень. Солнце выглядит как надкушенное печенье.',
  },
  none: {
    title: 'Затмения нет',
    text: 'Тень Луны проходит мимо Земли. Чаще всего так и бывает: орбита Луны наклонена, и в новолуние Луна проходит чуть выше или чуть ниже Солнца.',
  },
} as const;

function go(event: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  navigateTo(path);
}

export function EclipsePage() {
  const [moonDeg, setMoonDeg] = useState(170);
  const [nodeDeg, setNodeDeg] = useState(180);
  const [distance, setDistance] = useState<MoonDistance>('perigee');
  const [playing, setPlaying] = useState(false);
  const live = useRef(moonDeg);
  live.current = moonDeg;

  // Slow orbit animation; a few state updates per second keep the page light.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt > 1 / 30) {
        last = now;
        setMoonDeg((value) => (value + dt * 12) % 360);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const input: EclipseInput = useMemo(() => ({ moonDeg, nodeDeg, distance }), [moonDeg, nodeDeg, distance]);
  const state = useMemo(() => eclipseState(input), [input]);
  const info = KIND_TEXT[state.kind];
  const c = eclipseConstants();
  const sizeRatio = Math.round(c.sunKm / c.moonKm);
  const distanceRatio = Math.round(149_597_870.7 / c.moonAKm);

  return (
    <div className="eclipse-page">
      <header className="home-header">
        <a className="home-logo" href="/" onClick={(e) => go(e, '/')} aria-label="Quasarium — на главную">
          QUASARIUM
        </a>
        <nav aria-label="Разделы">
          <a href={ATLAS_ROOT} onClick={(e) => go(e, ATLAS_ROOT)}>
            Атлас Солнечной системы
          </a>
        </nav>
      </header>
      <main className="eclipse-layout">
        <section className="eclipse-stage" aria-label="Модель затмения: Солнце, Луна и Земля">
          <EclipseScene input={input} />
          <p className="eclipse-disclosure">
            Размеры Земли и Луны — в настоящей пропорции. Расстояние до Луны сжато в 10 раз, а её высота над
            плоскостью орбиты Земли — нет, поэтому наклон орбиты на рисунке кажется большим. Солнце нарисовано
            условно. Тень на Земле рассчитана по настоящим размерам и расстояниям.
          </p>
        </section>

        <aside className="eclipse-panel">
          <h1>Как бывает солнечное затмение</h1>
          <div className={`eclipse-status eclipse-status-${state.kind}`} role="status" aria-live="polite">
            <SkyView state={state} />
            <div>
              <h2>{info.title}</h2>
              <p>{info.text}</p>
              {state.kind !== 'none' && (
                <p className="eclipse-share">
                  Видно Солнца: {Math.round(state.visible * 100)}% (для места на Земле ближе всего к тени)
                </p>
              )}
            </div>
          </div>

          <div className="eclipse-control">
            <label htmlFor="eclipse-moon">Где Луна на своей орбите</label>
            <div className="eclipse-row">
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
                {playing ? 'Пауза' : 'Пуск'}
              </button>
              <input
                id="eclipse-moon"
                type="range"
                min={0}
                max={360}
                step={0.2}
                value={moonDeg}
                onChange={(e) => {
                  setPlaying(false);
                  setMoonDeg(Number(e.target.value));
                }}
              />
            </div>
            <div className="eclipse-presets">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setMoonDeg(180);
                }}
              >
                Новолуние
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setMoonDeg(0);
                }}
              >
                Полнолуние
              </button>
            </div>
          </div>

          <div className="eclipse-control">
            <label htmlFor="eclipse-node">Как повёрнута орбита Луны</label>
            <input
              id="eclipse-node"
              type="range"
              min={0}
              max={360}
              step={1}
              value={nodeDeg}
              onChange={(e) => setNodeDeg(Number(e.target.value))}
            />
            <div className="eclipse-presets">
              <button type="button" onClick={() => setNodeDeg(180)}>
                Тень попадает на Землю
              </button>
              <button type="button" onClick={() => setNodeDeg(90)}>
                Тень проходит мимо
              </button>
            </div>
            <p className="eclipse-hint">
              Орбита Луны наклонена на {c.inclinationDeg.toLocaleString('ru-RU')}°. Затмение бывает, только
              когда новолуние совпадает с моментом, когда Луна пересекает плоскость орбиты Земли. Так
              случается пару раз в год.
            </p>
          </div>

          <fieldset className="eclipse-control eclipse-segments">
            <legend>Расстояние до Луны</legend>
            {(
              [
                ['perigee', 'Ближе всего'],
                ['mean', 'Среднее'],
                ['apogee', 'Дальше всего'],
              ] as const
            ).map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="eclipse-distance"
                  checked={distance === value}
                  onChange={() => setDistance(value)}
                />
                {label}
              </label>
            ))}
            <p className="eclipse-hint">
              Орбита Луны слегка вытянута. Когда Луна ближе, она закрывает Солнце целиком, когда дальше —
              остаётся кольцо.
            </p>
          </fieldset>

          <section className="eclipse-why">
            <h2>Почему Луна закрывает Солнце?</h2>
            <p>
              Солнце примерно в {sizeRatio} раз больше Луны, но и примерно в {distanceRatio} раз дальше от
              нас. Поэтому на небе они кажутся почти одинаковыми — и маленькая Луна может спрятать огромное
              Солнце.
            </p>
            <p className="eclipse-source">
              Числа рассчитаны по данным атласа: радиусы Солнца, Луны и Земли, расстояние до Луны, наклон и
              вытянутость её орбиты. Источники — в карточках Солнца и Луны.
            </p>
          </section>
        </aside>
      </main>
    </div>
  );
}
