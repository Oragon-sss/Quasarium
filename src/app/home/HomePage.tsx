import { useMemo } from 'react';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { ATLAS_ROOT, ECLIPSE_ROUTE, navigateTo } from '@app/routes/navigation';
import { collectFacts, factOfDay } from './factOfDay';
import './HomePage.css';

/** Future sections are announced only; none of them is in the MVP scope. */
const UPCOMING = [
  {
    id: 'stars',
    title: 'Звёзды и созвездия',
    text: 'Какие бывают звёзды, почему они разного цвета и как найти созвездия на ночном небе.',
  },
  {
    id: 'galaxies',
    title: 'Галактики',
    text: 'Млечный Путь и его соседи: где во Вселенной находится наша Солнечная система.',
  },
  {
    id: 'exploration',
    title: 'Как исследуют космос',
    text: 'Телескопы, зонды и марсоходы: как люди узнали всё, что показано в атласе.',
  },
] as const;

function go(event: React.MouseEvent<HTMLAnchorElement>, path: string) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey)
    return;
  event.preventDefault();
  navigateTo(path);
}

export function HomePage() {
  const fact = useMemo(() => factOfDay(collectFacts(objectRegistry.all), new Date()), []);
  // The Sun is the catalogue root (empty path); its atlas address is /sun.
  const factPath = fact
    ? `/${objectRegistry.require(fact.bodyId).path.join('/') || fact.bodyId}`
    : ATLAS_ROOT;
  const counts = useMemo(() => {
    const bodies = objectRegistry.all;
    return {
      planets: bodies.filter((b) => b.kind === 'planet').length,
      dwarfs: bodies.filter((b) => b.kind === 'dwarf_planet').length,
      moons: bodies.filter((b) => b.kind === 'moon').length,
    };
  }, []);

  return (
    <div className="home-page">
      <header className="home-header">
        <a className="home-logo" href="/" aria-label="Quasarium — на главную">
          QUASARIUM
        </a>
        <nav aria-label="Разделы">
          <a href={ATLAS_ROOT} onClick={(e) => go(e, ATLAS_ROOT)}>
            Атлас Солнечной системы
          </a>
        </nav>
      </header>

      <main>
        <section className="home-hero" aria-labelledby="home-title">
          <img
            className="home-hero-image"
            src="/assets/home/hero.webp"
            alt="Солнечная система в атласе Quasarium: Солнце, орбиты планет и пояс астероидов"
            fetchPriority="high"
          />
          <div className="home-hero-text">
            <p className="home-kicker">Атлас космоса для всех</p>
            <h1 id="home-title">Космос рядом</h1>
            <p className="home-lead">
              Покрути Солнечную систему, приблизь любую планету и узнай о ней главное — простыми словами и по
              данным NASA.
            </p>
            <a className="home-cta" href={ATLAS_ROOT} onClick={(e) => go(e, ATLAS_ROOT)}>
              Открыть атлас Солнечной системы
            </a>
            <p className="home-note">
              Солнце, {counts.planets} планет, {counts.dwarfs} карликовых планет и {counts.moons} спутников
            </p>
          </div>
        </section>

        {fact && (
          <section className="home-fact" aria-labelledby="home-fact-title">
            <h2 id="home-fact-title">Факт дня</h2>
            <p className="home-fact-text">{fact.text}</p>
            <p className="home-fact-meta">
              <a href={factPath} onClick={(e) => go(e, factPath)}>
                Посмотреть: {fact.bodyName}
              </a>
              {fact.sourceUrl && (
                <>
                  {' · '}
                  <a href={fact.sourceUrl} target="_blank" rel="noreferrer">
                    Источник · NASA Science
                  </a>
                </>
              )}
            </p>
          </section>
        )}

        <section className="home-sections" aria-labelledby="home-sections-title">
          <h2 id="home-sections-title">Разделы</h2>
          <ul>
            <li>
              <a className="home-card home-card-active" href={ATLAS_ROOT} onClick={(e) => go(e, ATLAS_ROOT)}>
                <span className="home-card-orb home-card-orb-solar" aria-hidden="true" />
                <span className="home-card-title">Солнечная система</span>
                <span className="home-card-text">
                  Интерактивный 3D-атлас: планеты, их спутники, пояс астероидов и пояс Койпера.
                </span>
                <span className="home-card-status">Открыть</span>
              </a>
            </li>
            <li>
              <a
                className="home-card home-card-active"
                href={ECLIPSE_ROUTE}
                onClick={(e) => go(e, ECLIPSE_ROUTE)}
              >
                <span className="home-card-orb home-card-orb-eclipse" aria-hidden="true" />
                <span className="home-card-title">Солнечное затмение</span>
                <span className="home-card-text">
                  Подвигай Луну и посмотри, как её тень падает на Землю и почему затмения бывают редко.
                </span>
                <span className="home-card-status">Попробовать</span>
              </a>
            </li>
            {UPCOMING.map((section) => (
              <li key={section.id}>
                <div className="home-card" aria-disabled="true">
                  <span className={`home-card-orb home-card-orb-${section.id}`} aria-hidden="true" />
                  <span className="home-card-title">{section.title}</span>
                  <span className="home-card-text">{section.text}</span>
                  <span className="home-card-status home-card-soon">Скоро</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="home-footer">
        <p>
          Данные: NASA, JPL, USGS, ИКИ РАН. Атлас учебный: размеры и расстояния сжаты, чтобы всё поместилось
          на экране. Подробности и источники — в карточке каждого объекта.
        </p>
        <p>
          Изображение вверху — кадр из нашего атласа; карты Юпитера и Сатурна: NASA/ESA HST, OPAL (Amy Simon),
          STScI/AURA, лицензия{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
