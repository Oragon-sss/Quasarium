import { useEffect, useMemo, useRef, useState } from 'react';
import {
  eclipseConstants,
  eclipseState,
  type EclipseInput,
  type MoonDistance,
} from '@core/eclipse/eclipseGeometry';
import { ATLAS_ROOT, navigateTo } from '@app/routes/navigation';
import { EclipseScene } from './EclipseScene';
import { ease, HOLD_SECONDS, motionSeconds, RUSSIA_NODE, TOUR, VOICE_HOLD_SECONDS } from './tour';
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
  const [moonDeg, setMoonDeg] = useState(TOUR[0]!.from.moonDeg);
  const [nodeDeg, setNodeDeg] = useState(TOUR[0]!.from.nodeDeg);
  const [distance, setDistance] = useState<MoonDistance>(TOUR[0]!.distance);
  const [playing, setPlaying] = useState(false);
  // Guided tour first (owner request): slow motion, chosen angles, captions.
  const [mode, setMode] = useState<'tour' | 'free'>('tour');
  const [stepIndex, setStepIndex] = useState(0);
  const [tourPaused, setTourPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  // Browsers may block sound until the reader interacts with the page.
  const [needsTap, setNeedsTap] = useState(false);
  const step = TOUR[stepIndex]!;
  const audio = useRef<HTMLAudioElement | null>(null);
  const voiceEndedAt = useRef<number | null>(null);
  const voiceActive = mode === 'tour' && soundOn && !needsTap;

  // Owner's narration: one recording per step.
  useEffect(() => {
    audio.current ??= new Audio();
    const player = audio.current;
    player.onended = () => {
      voiceEndedAt.current = performance.now();
    };
    if (mode !== 'tour' || !soundOn) {
      player.pause();
      voiceEndedAt.current = performance.now();
      return;
    }
    voiceEndedAt.current = null;
    // Opus/WebM where supported (open codec), AAC/M4A otherwise (older Safari).
    player.src = player.canPlayType('audio/webm; codecs="opus"')
      ? step.voice.src.replace(/\.m4a$/, '.webm')
      : step.voice.src;
    player.currentTime = 0;
    player.play().then(
      () => setNeedsTap(false),
      () => {
        setNeedsTap(true);
        voiceEndedAt.current = performance.now();
      },
    );
    return () => player.pause();
  }, [mode, stepIndex, soundOn, step]);
  useEffect(() => {
    const player = audio.current;
    if (!player || mode !== 'tour' || !soundOn) return;
    if (tourPaused) player.pause();
    else if (voiceEndedAt.current === null) void player.play().catch(() => undefined);
  }, [tourPaused, mode, soundOn]);
  useEffect(() => () => audio.current?.pause(), []);
  const voiceActiveRef = useRef(voiceActive);
  voiceActiveRef.current = voiceActive;

  useEffect(() => {
    if (mode !== 'tour') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let start = performance.now();
    let pausedAt: number | null = null;
    let last = 0;
    let frame = 0;
    setDistance(step.distance);
    const tick = (now: number) => {
      if (tourPausedRef.current) {
        pausedAt ??= now;
      } else {
        if (pausedAt !== null) {
          start += now - pausedAt;
          pausedAt = null;
        }
        const elapsed = (now - start) / 1000;
        if (now - last > 1000 / 30) {
          last = now;
          const k = reduced ? 1 : ease(elapsed / motionSeconds(step, voiceActiveRef.current));
          setMoonDeg(step.from.moonDeg + (step.to.moonDeg - step.from.moonDeg) * k);
          setNodeDeg(step.from.nodeDeg + (step.to.nodeDeg - step.from.nodeDeg) * k);
        }
        const ended = voiceEndedAt.current;
        const done = voiceActiveRef.current
          ? ended !== null && now - ended > VOICE_HOLD_SECONDS * 1000 && elapsed > motionSeconds(step, true)
          : elapsed > step.seconds + HOLD_SECONDS;
        if (done && stepIndex < TOUR.length - 1) {
          setStepIndex((i) => i + 1);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, stepIndex, step]);
  const tourPausedRef = useRef(tourPaused);
  tourPausedRef.current = tourPaused;

  const startFree = () => {
    setMode('free');
    setPlaying(false);
    setMoonDeg(176);
    setNodeDeg(RUSSIA_NODE);
    setDistance('perigee');
  };
  const restartTour = () => {
    setPlaying(false);
    setTourPaused(false);
    setStepIndex(0);
    setMode('tour');
  };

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
          <EclipseScene input={input} pose={mode === 'tour' ? step.pose : null} />
          <details className="eclipse-disclosure">
            <summary>Что на рисунке не в масштабе</summary>
            <p>
              Размеры Земли и Луны — в настоящей пропорции. Расстояние до Луны сжато в 10 раз, а её высота над
              плоскостью орбиты Земли — нет, поэтому наклон орбиты на рисунке кажется большим. Солнце
              нарисовано условно. Земля показана летом, когда её северная половина наклонена к Солнцу, и
              повёрнута к нему Европейской частью России. Тень на Земле рассчитана по настоящим размерам и
              расстояниям.
            </p>
          </details>
        </section>

        <aside className="eclipse-panel">
          <h1>Как бывает солнечное затмение</h1>
          {mode === 'tour' && (
            <section className="eclipse-tour" aria-label="Рассказ по шагам">
              <p className="eclipse-tour-count">
                Шаг {stepIndex + 1} из {TOUR.length}
              </p>
              <h2>{step.title}</h2>
              <p className="eclipse-tour-text">{step.text}</p>
              <ol className="eclipse-tour-dots" aria-hidden="true">
                {TOUR.map((s, i) => (
                  <li key={s.id} data-state={i < stepIndex ? 'done' : i === stepIndex ? 'now' : 'next'} />
                ))}
              </ol>
              <div className="eclipse-presets">
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  disabled={stepIndex === 0}
                >
                  Назад
                </button>
                <button
                  type="button"
                  onClick={() => setSoundOn((on) => !on)}
                  aria-pressed={soundOn}
                  aria-label={soundOn ? 'Выключить звук' : 'Включить звук'}
                >
                  {soundOn ? 'Звук вкл.' : 'Звук выкл.'}
                </button>
                <button type="button" onClick={() => setTourPaused((p) => !p)} aria-pressed={tourPaused}>
                  {tourPaused ? 'Продолжить' : 'Пауза'}
                </button>
                {stepIndex < TOUR.length - 1 ? (
                  <button type="button" onClick={() => setStepIndex((i) => Math.min(TOUR.length - 1, i + 1))}>
                    Дальше
                  </button>
                ) : (
                  <button type="button" className="eclipse-primary" onClick={startFree}>
                    Попробовать самому
                  </button>
                )}
              </div>
              {soundOn && needsTap && (
                <button
                  type="button"
                  className="eclipse-primary eclipse-listen"
                  onClick={() => {
                    setNeedsTap(false);
                    voiceEndedAt.current = null;
                    void audio.current?.play().catch(() => setNeedsTap(true));
                  }}
                >
                  ▶ Слушать рассказ
                </button>
              )}
              {stepIndex < TOUR.length - 1 && (
                <button type="button" className="eclipse-skip" onClick={startFree}>
                  Пропустить рассказ и попробовать самому
                </button>
              )}
            </section>
          )}
          {(mode === 'free' || step.showSky) && (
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
          )}

          {mode === 'free' && (
            <>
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
                  <button type="button" onClick={() => setNodeDeg(RUSSIA_NODE)}>
                    Тень попадает на Землю
                  </button>
                  <button type="button" onClick={() => setNodeDeg(90)}>
                    Тень проходит мимо
                  </button>
                </div>
                <p className="eclipse-hint">
                  Орбита Луны наклонена на {c.inclinationDeg.toLocaleString('ru-RU')}°. Затмение бывает,
                  только когда новолуние совпадает с моментом, когда Луна пересекает плоскость орбиты Земли.
                  Так случается пару раз в год.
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

              <button type="button" className="eclipse-skip" onClick={restartTour}>
                Посмотреть рассказ ещё раз
              </button>
            </>
          )}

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
