import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ErrorBoundary } from '@app/providers/ErrorBoundary';
import { WebGLFallback } from '@app/providers/WebGLFallback';
import { SceneRoot } from '@app/scene/SceneRoot';
import { GraphicsContextMonitor } from '@app/scene/GraphicsContextMonitor';
import { useRouteSync } from '@app/routes/useRouteSync';
import { useKeyboardNavigation } from '@app/useKeyboardNavigation';
import { usePrefersReducedMotion } from '@app/usePrefersReducedMotion';
import { useSceneTools } from '@app/useSceneTools';
import { isWebGLAvailable } from '@core/performance/webglSupport';
import { engine, useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper, isPrototypeBody, PROTOTYPE_DISCLOSURE } from '@core/scale/CoordinateMapper';
import { hasActiveMap, PROCEDURAL_DISCLOSURE } from '@visual/bodies/surfaceStyles';
import { friendlyFacts, kindLabel } from './bodyFacts';
import { ATMOSPHERE_HALOS, ATMOSPHERE_HALO_DISCLOSURE } from '@visual/bodies/AtmosphereHalo';
import { surfaceMaps } from '@visual/bodies/surfaceMaps';
import { SOLAR_DISCLOSURE, SOLAR_REFERENCES } from '@visual/sun/photosphere';
import { ILLUSTRATED_DISCLOSURE, supportsIllustration } from '@visual/bodies/illustratedStyle';
import './App.css';
import SatelliteCatalogue from './SatelliteCatalogue';
import { INITIAL_CATALOGUE, useSatelliteCatalogueRoute } from './routes/useSatelliteCatalogueRoute';
import { BELT_DISCLOSURE } from '@core/scale/mainBelt';
import { HELIOSPHERE_DISCLOSURE, KUIPER_DISCLOSURE, OORT_DISCLOSURE } from '@core/scale/outerRegions';
import { REGIONS, type Region } from '@data/regionFacts';
import { hasRingModel } from '@core/scale/ringLayout';
import { isSchematicBody } from '@core/scale/CoordinateMapper';
import { STRUCTURE_SOURCES } from '@data/structures';
import {
  CATEGORY_INFO,
  CATEGORY_ORDER,
  categoryMembers,
  moonCountText,
  moonFamilyTitle,
  notableMoons,
  otherMoons,
} from '@core/engine/bodyCategories';
import type { CelestialBody } from '@data/schema/celestialBody';
import {
  POPULATION_GROUPS,
  POPULATION_LABELS,
  POPULATION_COLORS,
  POPULATION_DISCLOSURE,
  populationSamples,
} from '@core/scale/smallBodyPopulations';

/**
 * Application shell.
 *
 * The panels here are placeholders that Kimi replaces from phase 9 onward, but
 * the navigation they drive is real: every control goes through the engine
 * facade, never at the camera directly.
 */

export function App() {
  const sceneRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const level = useEngineStore((state) => state.scale.level);
  const continuous = useEngineStore((s) => s.continuous);
  const autoFrame = useEngineStore((s) => s.autoFrame);
  const paused = useEngineStore((s) => s.paused);
  const path = useEngineStore((state) => state.scale.path);
  const focusedId = useEngineStore((state) => state.focusedId);
  const hoveredId = useEngineStore((state) => state.hoveredId);

  const reducedMotion = usePrefersReducedMotion();
  // A probe creates a WebGL context: evaluating it on every render exhausts
  // the browser's context limit and evicts the live scene during navigation.
  const [webglAvailable] = useState(isWebGLAvailable);
  const [contextLost, setContextLost] = useState(false);
  const contextChanged = useCallback((lost: boolean) => {
    setContextLost(lost);
    // The 2D atlas must not wait for camera frames that cannot be rendered.
    useEngineStore.getState().setRendererAttached(!lost);
    useEngineStore.getState().reportTransitionComplete();
  }, []);
  const [mobilePanel, setMobilePanel] = useState<'objects' | 'facts' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [openFamilies, setOpenFamilies] = useState<ReadonlySet<string>>(() => new Set());
  const catalogue = useSatelliteCatalogueRoute();
  const searchRef = useRef<HTMLInputElement>(null);
  const [inspectionLight, setInspectionLight] = useState(true);
  const [showBelt, setShowBelt] = useState(true);
  const [regions, setRegions] = useState<Record<Region['id'], boolean>>({
    kuiper: true,
    heliosphere: true,
    oort: true,
  });
  const [showRings, setShowRings] = useState(true);
  const [populations, setPopulations] = useState({ trojan: true, 'near-earth': true, centaur: true });
  const studyLightControl = (
    <label className="app-map-light" title="Подсветка ночной стороны для изучения — не физическое освещение">
      <input
        type="checkbox"
        checked={inspectionLight}
        onChange={(event) => setInspectionLight(event.target.checked)}
      />{' '}
      Учебный свет
    </label>
  );
  useEffect(() => {
    if (!mobilePanel) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopImmediatePropagation();
      event.preventDefault();
      setMobilePanel(null);
      document
        .querySelector<HTMLButtonElement>(
          `button[aria-controls="${mobilePanel === 'objects' ? 'object-navigation' : 'object-inspector'}"]`,
        )
        ?.focus();
    };
    window.addEventListener('keydown', closeOnEscape, true);
    return () => window.removeEventListener('keydown', closeOnEscape, true);
  }, [mobilePanel]);
  useEffect(() => {
    setMobilePanel(null);
  }, [focusedId, level]);

  useRouteSync();
  useKeyboardNavigation();
  useSceneTools();

  // The QA bridge uses this exact store instance, including after Vite HMR.
  // Production builds do not expose it.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    Object.assign(window, { __quasariumQA: { engine, useEngineStore } });
    return () => {
      Reflect.deleteProperty(window, '__quasariumQA');
    };
  }, []);

  // Canvas occupies the grid's centre cell. Side panels are already excluded;
  // only measured overlays inside that cell count as camera insets.
  useLayoutEffect(() => {
    const report = () => {
      const rect = sceneRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const footer = footerRef.current?.getBoundingClientRect();
      const status = statusRef.current?.getBoundingClientRect();
      sceneRef.current?.style.setProperty(
        '--scene-footer-space',
        `${footer ? Math.max(0, rect.bottom - footer.top) : 0}px`,
      );
      useEngineStore.getState().setViewport(
        { width: rect.width, height: rect.height },
        {
          left: 0,
          right: 0,
          top: status ? Math.max(0, status.bottom - rect.top) : 0,
          bottom: footer ? Math.max(0, rect.bottom - footer.top) : 0,
        },
      );
    };
    report();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(report);
    for (const element of [sceneRef.current, footerRef.current, statusRef.current]) {
      if (element) observer?.observe(element);
    }
    window.addEventListener('resize', report);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', report);
    };
  }, [focusedId, level, autoFrame]);

  const focused = focusedId ? objectRegistry.get(focusedId)?.body : undefined;
  const distortion = coordinateMapper.getDistortion(level);
  const primaries = objectRegistry.primaries.filter((body) => !continuous || isPrototypeBody(body.id));
  const moons = continuous
    ? objectRegistry.primaries.flatMap((planet) => objectRegistry.featuredMoons(planet.id))
    : focusedId && level !== 'SOLAR_SYSTEM'
      ? objectRegistry.featuredMoons(path[0] ?? focusedId)
      : [];
  const searching = searchQuery.trim().length > 0;
  const systemPlanet =
    focused?.kind === 'moon'
      ? objectRegistry.require(focused.parentId!).body
      : focused?.kind === 'planet' || focused?.kind === 'dwarf_planet'
        ? focused
        : null;
  const systemTitle =
    systemPlanet?.id === 'earth'
      ? 'Земля и Луна'
      : systemPlanet && objectRegistry.featuredMoons(systemPlanet.id).length
        ? `${systemPlanet.names.ru} и спутники`
        : (systemPlanet?.names.ru ?? '');
  const searchResults = objectRegistry
    .search(searchQuery)
    .filter((b) => !continuous || isPrototypeBody(b.id));
  const selectSearchResult = (id: string) => {
    useEngineStore.getState().setHovered(null);
    setSearchQuery('');
    setMobilePanel(null);
    sceneRef.current?.focus({ preventScroll: true });
    void engine.selectBody(id);
  };
  const renderMoonFamily = (planet: CelestialBody) => {
    const all = objectRegistry.featuredMoons(planet.id);
    if (!all.length) return null;
    const open = openFamilies.has(planet.id);
    const notable = new Set(notableMoons(planet.id).map((moon) => moon.id));
    const others = otherMoons(planet.id);
    const listed = all.filter((moon) => open || notable.has(moon.id) || moon.id === focusedId);
    const familyGroup = `moons:${planet.id}`;
    const toggle = () =>
      setOpenFamilies((current) => {
        const next = new Set(current);
        if (next.has(planet.id)) next.delete(planet.id);
        else next.add(planet.id);
        return next;
      });
    return (
      <ul
        id={`moons-${planet.id}`}
        className="app-object-list app-moon-list"
        aria-label={moonFamilyTitle(planet.id)}
      >
        {listed.map((moon) => (
          <li key={moon.id}>
            <button
              type="button"
              className="app-object app-moon-object"
              aria-current={focusedId === moon.id ? 'true' : undefined}
              onMouseEnter={() => useEngineStore.getState().setHovered(moon.id)}
              onMouseLeave={() => useEngineStore.getState().setHovered(null)}
              onClick={() => selectSearchResult(moon.id)}
            >
              {moon.names.ru}
            </button>
          </li>
        ))}
        {others.length > 0 && (
          <li>
            <button
              type="button"
              className="app-object app-moon-object app-moon-more"
              aria-expanded={open}
              aria-controls={`moons-${planet.id}`}
              onMouseEnter={() => useEngineStore.getState().setHoveredGroup(familyGroup)}
              onMouseLeave={() => useEngineStore.getState().setHoveredGroup(null)}
              onClick={toggle}
            >
              {open ? 'Свернуть' : `Ещё ${moonCountText(others.length)}`}
            </button>
          </li>
        )}
        {open && all.length > 32 && (
          <li>
            <button
              type="button"
              className="app-object app-moon-object app-moon-more"
              onClick={() => {
                setMobilePanel(null);
                catalogue.update({ ...INITIAL_CATALOGUE, host: planet.id }, true);
              }}
            >
              Таблица всех спутников · {all.length}
            </button>
          </li>
        )}
      </ul>
    );
  };
  const prototypeCrumbs = !focused
    ? []
    : focused.id === 'sun'
      ? [{ id: 'sun', label: 'Солнце', system: false }]
      : level === 'PLANET_SYSTEM'
        ? [{ id: focused.id, label: systemTitle, system: true }]
        : objectRegistry
            .require(focused.id)
            .path.map((id) => ({ id, label: objectRegistry.require(id).body.names.ru, system: false }));

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <span className="app-logo">QUASARIUM</span>
        <nav className="app-breadcrumbs" aria-label="Путь">
          <button type="button" onClick={() => void engine.resetView()} className="app-crumb">
            Солнечная система
          </button>
          {continuous
            ? prototypeCrumbs.map((crumb, index) => (
                <span key={crumb.id}>
                  <span className="app-crumb-sep" aria-hidden="true">
                    ›
                  </span>
                  <button
                    type="button"
                    className="app-crumb"
                    aria-current={index === prototypeCrumbs.length - 1 ? 'page' : undefined}
                    onClick={() => {
                      if (crumb.system) void engine.enterPlanetSystem(crumb.id);
                      else selectSearchResult(crumb.id);
                    }}
                  >
                    {crumb.label}
                  </button>
                </span>
              ))
            : path.map((id, index) => (
                <span key={`${index}:${id}`}>
                  <span className="app-crumb-sep" aria-hidden="true">
                    ›
                  </span>
                  <button
                    type="button"
                    className="app-crumb"
                    aria-current={index === path.length - 1 ? 'page' : undefined}
                    onClick={() => {
                      void (index === 0 ? engine.enterPlanetSystem(id) : engine.enterBodyDetail(id));
                    }}
                  >
                    {index === 1 && id === path[0]
                      ? 'Крупный план'
                      : (objectRegistry.get(id)?.body.names.ru ?? id)}
                  </button>
                </span>
              ))}
        </nav>
      </header>

      <div className="app-body">
        <nav
          id="object-navigation"
          className={`app-sidebar ${mobilePanel === 'objects' ? 'mobile-panel-open' : ''}`}
          aria-label="Навигация по объектам"
        >
          <button className="mobile-panel-close" type="button" onClick={() => setMobilePanel(null)}>
            Закрыть список
          </button>
          <div className="app-search">
            <button
              type="button"
              id="satellite-catalogue-open"
              className="satellite-catalogue-launch"
              onClick={() => {
                setMobilePanel(null);
                catalogue.update({ ...INITIAL_CATALOGUE }, true);
              }}
            >
              Каталог спутников · 465
            </button>
            <label htmlFor="catalog-search">Найти объект</label>
            <div className="app-search-field">
              <input
                ref={searchRef}
                id="catalog-search"
                type="search"
                autoComplete="off"
                spellCheck={false}
                placeholder="Земля, Юпитер, Europa…"
                aria-describedby="catalog-search-hint"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  aria-label="Очистить поиск"
                  onClick={() => {
                    setSearchQuery('');
                    searchRef.current?.focus();
                  }}
                >
                  ×
                </button>
              )}
            </div>
            <p id="catalog-search-hint" className="app-search-note">
              {continuous
                ? '8 планет, 5 карликовых, 465 спутников (срез 2026-10-28), 7 выбранных малых тел. Новые модели условны; пять спутников размещены схематично. Поиск по названию или номеру малого тела.'
                : `Русское или английское название. В каталоге ${objectRegistry.all.length} объектов; спутники по срезу 2026-10-28.`}
            </p>
          </div>
          {searching ? (
            <>
              <p className="app-search-note" aria-live="polite" aria-atomic="true">
                {searchResults.length > 0
                  ? `Найдено: ${searchResults.length}`
                  : 'Ничего не найдено. Попробуйте другое название.'}
              </p>
              <ul className="app-object-list" aria-label="Результаты поиска">
                {searchResults.map((body) => (
                  <li key={body.id}>
                    <button
                      type="button"
                      className="app-object app-search-result"
                      onClick={() => selectSearchResult(body.id)}
                    >
                      <span>{body.names.ru}</span>
                      <span className="app-search-note">
                        {body.kind === 'moon'
                          ? `Спутник · ${objectRegistry.require(body.parentId!).body.names.ru}`
                          : body.kind === 'planet'
                            ? 'Планета'
                            : body.kind === 'dwarf_planet'
                              ? 'Карликовая планета'
                              : body.kind === 'star'
                                ? 'Звезда'
                                : 'Малое тело'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <button
                type="button"
                className="app-object"
                aria-current={focusedId === 'sun' ? 'true' : undefined}
                onClick={() => selectSearchResult('sun')}
              >
                Солнце
              </button>
              {continuous ? (
                CATEGORY_ORDER.map((category) => {
                  const members = categoryMembers(category).filter((body) => isPrototypeBody(body.id));
                  if (!members.length) return null;
                  const info = CATEGORY_INFO[category];
                  return (
                    <section key={category} className="app-category" aria-label={info.title}>
                      <h2
                        className="app-sidebar-title"
                        title={info.hint}
                        onMouseEnter={() => useEngineStore.getState().setHoveredGroup(`category:${category}`)}
                        onMouseLeave={() => useEngineStore.getState().setHoveredGroup(null)}
                      >
                        {info.title}
                      </h2>
                      <ul className="app-object-list">
                        {members.map((body) => (
                          <li
                            key={body.id}
                            className="app-object-group"
                            data-active-group={path[0] === body.id}
                          >
                            <button
                              type="button"
                              className="app-object"
                              aria-current={focusedId === body.id ? 'true' : undefined}
                              onMouseEnter={() => useEngineStore.getState().setHovered(body.id)}
                              onMouseLeave={() => useEngineStore.getState().setHovered(null)}
                              onClick={() => selectSearchResult(body.id)}
                            >
                              {body.names.ru}
                            </button>
                            {renderMoonFamily(body)}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })
              ) : (
                <>
                  <h2 className="app-sidebar-title">Планеты и карликовые планеты</h2>
                  <ul className="app-object-list">
                    {primaries.map((planet) => (
                      <li
                        key={planet.id}
                        className="app-object-group"
                        data-active-group={continuous && path[0] === planet.id}
                      >
                        <button
                          type="button"
                          className="app-object"
                          aria-current={
                            (continuous ? focusedId === planet.id : path[0] === planet.id)
                              ? 'true'
                              : undefined
                          }
                          onMouseEnter={() => useEngineStore.getState().setHovered(planet.id)}
                          onMouseLeave={() => useEngineStore.getState().setHovered(null)}
                          onClick={() => selectSearchResult(planet.id)}
                        >
                          {planet.names.ru}
                        </button>
                        {continuous && (
                          <ul
                            className="app-object-list app-moon-list"
                            aria-label={`Спутники ${planet.names.ru === 'Земля' ? 'Земли' : planet.names.ru}`}
                          >
                            {moons
                              .filter((moon) => moon.parentId === planet.id)
                              .filter(
                                (moon, index, family) =>
                                  family.length <= 32 || index < 8 || moon.id === focusedId,
                              )
                              .map((moon) => (
                                <li key={moon.id}>
                                  <button
                                    type="button"
                                    className="app-object app-moon-object"
                                    aria-current={focusedId === moon.id ? 'true' : undefined}
                                    onMouseEnter={() => useEngineStore.getState().setHovered(moon.id)}
                                    onMouseLeave={() => useEngineStore.getState().setHovered(null)}
                                    onClick={() => selectSearchResult(moon.id)}
                                  >
                                    {moon.names.ru}
                                  </button>
                                </li>
                              ))}
                            {objectRegistry.featuredMoons(planet.id).length > 32 && (
                              <li>
                                <button
                                  type="button"
                                  className="app-object app-moon-object"
                                  onClick={() => {
                                    setMobilePanel(null);
                                    catalogue.update({ ...INITIAL_CATALOGUE, host: planet.id }, true);
                                  }}
                                >
                                  Все спутники · {objectRegistry.featuredMoons(planet.id).length}
                                </button>
                              </li>
                            )}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>

                  <h2 className="app-sidebar-title">Малые тела</h2>
                  <ul className="app-object-list">
                    {objectRegistry.smallBodies.map((body) => (
                      <li key={body.id}>
                        <button
                          type="button"
                          className="app-object"
                          aria-current={focusedId === body.id ? 'true' : undefined}
                          onMouseEnter={() => useEngineStore.getState().setHovered(body.id)}
                          onMouseLeave={() => useEngineStore.getState().setHovered(null)}
                          onClick={() => selectSearchResult(body.id)}
                        >
                          {body.names.ru}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {!continuous && moons.length > 0 && (
                <>
                  {/* "Major moons", never "moons": the catalogue is deliberately partial. */}
                  <h2 className="app-sidebar-title">Основные спутники</h2>
                  <ul className="app-object-list">
                    {moons.map((moon) => (
                      <li key={moon.id}>
                        <button
                          type="button"
                          className="app-object"
                          aria-current={focusedId === moon.id ? 'true' : undefined}
                          onMouseEnter={() => useEngineStore.getState().setHovered(moon.id)}
                          onMouseLeave={() => useEngineStore.getState().setHovered(null)}
                          onClick={() => void engine.enterBodyDetail(moon.id)}
                        >
                          {moon.names.ru}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </nav>

        <main className="app-scene" ref={sceneRef} tabIndex={-1} aria-label="Сцена атласа">
          <ErrorBoundary fallback={<WebGLFallback reason="scene-error" />}>
            {webglAvailable ? (
              <Canvas
                camera={{ fov: 45, near: 0.01, far: 4000, position: [0, 40, 110] }}
                dpr={[1, 1.5]}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <GraphicsContextMonitor changed={contextChanged} />
                <SceneRoot
                  reducedMotion={reducedMotion}
                  surfaceRotation={0}
                  inspectionLight={inspectionLight}
                  showBelt={showBelt}
                  showRings={showRings}
                  regions={regions}
                  populations={populations}
                />
              </Canvas>
            ) : (
              <WebGLFallback reason="no-webgl" />
            )}
          </ErrorBoundary>

          {contextLost && (
            <div className="app-context-fallback">
              <WebGLFallback reason="context-lost" />
              <button type="button" onClick={() => window.location.reload()}>
                Перезагрузить страницу
              </button>
            </div>
          )}

          <p className="app-scene-status" role="status" ref={statusRef}>
            {continuous
              ? `Непрерывная сцена${focused ? ` · ${level === 'PLANET_SYSTEM' ? systemTitle : focused.names.ru}` : ''}`
              : focusedId === 'sun'
                ? 'Солнце · изучение'
                : LEVEL_LABELS[level]}
            {hoveredId && <> · наведено: {objectRegistry.get(hoveredId)?.body.names.ru}</>}
          </p>

          {continuous && (
            <details
              className="app-layers"
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return;
                event.currentTarget.open = false;
                event.stopPropagation();
                event.currentTarget.querySelector('summary')?.focus();
              }}
            >
              <summary>Слои</summary>
              <div className="app-layer-panel">
                <label className="app-map-light">
                  <input
                    type="checkbox"
                    checked={showBelt}
                    onChange={(event) => setShowBelt(event.target.checked)}
                  />{' '}
                  Пояс астероидов
                </label>
                <label className="app-map-light">
                  <input
                    type="checkbox"
                    checked={showRings}
                    onChange={(event) => setShowRings(event.target.checked)}
                  />{' '}
                  Кольца
                </label>
                {REGIONS.map((region) => (
                  <label key={region.id} className="app-map-light">
                    <input
                      type="checkbox"
                      checked={regions[region.id]}
                      onChange={(event) => setRegions((r) => ({ ...r, [region.id]: event.target.checked }))}
                    />{' '}
                    {region.name}
                    {region.id === 'oort' && ' (схема)'}
                  </label>
                ))}
                {POPULATION_GROUPS.map((group) => (
                  <label key={group} className="app-map-light">
                    <input
                      type="checkbox"
                      checked={populations[group]}
                      onChange={(event) => setPopulations((s) => ({ ...s, [group]: event.target.checked }))}
                    />
                    <span style={{ color: POPULATION_COLORS[group] }}>{POPULATION_LABELS[group]}</span>
                  </label>
                ))}
                <p>
                  {POPULATION_DISCLOSURE} На мобильном показано до64 точек каждого слоя. Выбранные модели
                  доступны отдельно.
                </p>
                {populationSamples.map((group) => (
                  <a key={group.id} href={group.sourceUrl} target="_blank" rel="noreferrer">
                    {POPULATION_LABELS[group.id as keyof typeof POPULATION_LABELS]} · {group.records.length}{' '}
                    точек · JPL
                  </a>
                ))}
                {REGIONS.map((region) => (
                  <details key={region.id} className="app-region-info">
                    <summary>{region.name}: что это</summary>
                    <ul>
                      {region.facts.map((fact) => (
                        <li key={fact.text}>{fact.text}</li>
                      ))}
                    </ul>
                    <p>{REGION_DISCLOSURES[region.id]}</p>
                    <a href={region.source} target="_blank" rel="noreferrer">
                      Источник · NASA Science
                    </a>
                  </details>
                ))}
                <p>{BELT_DISCLOSURE}</p>
                <a href={STRUCTURE_SOURCES.belt} target="_blank" rel="noreferrer">
                  О поясе · NASA
                </a>
              </div>
            </details>
          )}

          <div className="app-scene-footer" ref={footerRef}>
            {level === 'BODY_DETAIL' && <div className="app-surface-toolbar">{studyLightControl}</div>}
            {continuous &&
              systemPlanet &&
              objectRegistry.featuredMoons(systemPlanet.id).length > 0 &&
              level !== 'PLANET_SYSTEM' && (
                <div className="app-scene-controls">
                  <button type="button" onClick={() => void engine.enterPlanetSystem(systemPlanet.id)}>
                    {systemPlanet.id === 'earth' ? 'Система Земля—Луна' : `Система: ${systemPlanet.names.ru}`}
                  </button>
                </div>
              )}
            {(focused?.kind === 'planet' || focused?.kind === 'dwarf_planet') &&
              level === 'PLANET_SYSTEM' && (
                <div className="app-scene-controls">
                  <button type="button" onClick={() => void engine.enterBodyDetail(focused.id)}>
                    {continuous
                      ? focused.id === 'earth'
                        ? 'Рассмотреть Землю'
                        : `Рассмотреть: ${focused.names.ru}`
                      : 'Рассмотреть планету'}
                  </button>
                </div>
              )}
            <div className="app-mobile-controls">
              <button
                type="button"
                aria-controls="object-navigation"
                aria-expanded={mobilePanel === 'objects'}
                onClick={() => setMobilePanel(mobilePanel === 'objects' ? null : 'objects')}
              >
                Объекты
              </button>
              <button
                type="button"
                aria-controls="object-inspector"
                aria-expanded={mobilePanel === 'facts'}
                onClick={() => setMobilePanel(mobilePanel === 'facts' ? null : 'facts')}
              >
                Карточка
              </button>
            </div>
            <div className="app-scene-controls">
              {continuous && (
                <button
                  type="button"
                  aria-pressed={paused}
                  onClick={() => useEngineStore.getState().setPaused(!paused)}
                >
                  {paused ? 'Продолжить орбиты' : 'Пауза орбит'}
                </button>
              )}
              {webglAvailable && (
                <button
                  type="button"
                  onClick={() => engine.resetCamera()}
                  aria-label="Сбросить ракурс"
                  title="Перетаскивайте сцену для вращения; колесо приближает и меняет план. На сенсорном экране: один палец — вращение, два — масштаб."
                >
                  ↺ Ракурс
                </button>
              )}
              <button
                type="button"
                onClick={() => void engine.zoomOut()}
                disabled={path.length === 0 && (!continuous || focusedId === null)}
              >
                Назад
              </button>
              <button
                type="button"
                onClick={() => void engine.resetView()}
                disabled={path.length === 0 && focusedId === null}
              >
                Ко всей системе
              </button>
            </div>

            {/* The interface is required to admit when the view is not to scale. */}
            {(continuous || distortion.isDistorted) && (
              <p className="app-scene-honesty">
                {continuous ? PROTOTYPE_DISCLOSURE : distortion.description}
              </p>
            )}
          </div>
        </main>

        <aside
          id="object-inspector"
          className={`app-inspector ${mobilePanel === 'facts' ? 'mobile-panel-open' : ''}`}
          aria-label="Карточка объекта"
        >
          <button className="mobile-panel-close" type="button" onClick={() => setMobilePanel(null)}>
            Закрыть карточку
          </button>
          {focused ? (
            <BodyCard id={focused.id} />
          ) : (
            <p className="app-placeholder">Выберите объект в сцене.</p>
          )}
          {continuous && (
            <details className="app-card-note">
              <summary>Масштаб прототипа</summary>
              <p>{coordinateMapper.prototypeScaleDescription()}</p>
            </details>
          )}
        </aside>
      </div>
      {catalogue.route && (
        <SatelliteCatalogue
          route={catalogue.route}
          onChange={catalogue.update}
          onClose={() => catalogue.close()}
          onModel={(id) => {
            catalogue.navigate(`/${objectRegistry.require(id).path.join('/')}`);
            selectSearchResult(id);
            requestAnimationFrame(() => sceneRef.current?.focus({ preventScroll: true }));
          }}
          onSystem={(id) => {
            catalogue.navigate(`/${id}`);
            setMobilePanel(null);
            setSearchQuery('');
            useEngineStore.getState().setHovered(null);
            sceneRef.current?.focus({ preventScroll: true });
            void engine.enterPlanetSystem(id);
            requestAnimationFrame(() => sceneRef.current?.focus({ preventScroll: true }));
          }}
        />
      )}
    </div>
  );
}

const REGION_DISCLOSURES: Record<Region['id'], string> = {
  kuiper: KUIPER_DISCLOSURE,
  heliosphere: HELIOSPHERE_DISCLOSURE,
  oort: OORT_DISCLOSURE,
};

const LEVEL_LABELS: Record<string, string> = {
  SOLAR_SYSTEM: 'Солнечная система',
  PLANET_SYSTEM: 'Система планеты',
  BODY_DETAIL: 'Изучение тела',
};

/**
 * Placeholder inspector.
 *
 * Deliberately shows only fields the catalogue actually has a source for — a
 * gap in the data shows up as a missing row, not as an invented number.
 */
function BodyCard({ id }: { id: string }) {
  const surfaceStyle = useEngineStore((s) => s.surfaceStyle);
  const continuous = useEngineStore((s) => s.continuous);
  const body = objectRegistry.require(id).body;
  const map = surfaceMaps[id];

  const friendly = friendlyFacts(body);
  const rows: Array<[string, string]> = [];
  if (body.physical.radiusKm !== null)
    rows.push(
      body.kind === 'small_body'
        ? [
            'Радиус по диаметру',
            new Intl.NumberFormat('ru', { maximumSignificantDigits: 5 }).format(
              body.physical.radiusKm < 1 ? body.physical.radiusKm * 1000 : body.physical.radiusKm,
            ) + (body.physical.radiusKm < 1 ? ' м' : ' км'),
          ]
        : ['Радиус', `${format(body.physical.radiusKm)} км`],
    );
  if (body.physical.massKg !== null) rows.push(['Масса', `${body.physical.massKg.toExponential(3)} кг`]);
  if (body.physical.densityGCm3 !== null) rows.push(['Плотность', `${body.physical.densityGCm3} г/см³`]);
  if (body.physical.surfaceGravityMs2 !== null) {
    rows.push(['Гравитация', `${body.physical.surfaceGravityMs2} м/с²`]);
  }
  if (body.orbit?.semiMajorAxisKm != null) {
    rows.push(['Большая полуось', `${format(body.orbit.semiMajorAxisKm)} км`]);
  }
  if (body.orbit?.orbitalPeriodDays != null) {
    rows.push(['Период обращения', `${formatDays(body.orbit.orbitalPeriodDays)} сут`]);
  }
  if (body.orbit?.eccentricity != null) rows.push(['Эксцентриситет', String(body.orbit.eccentricity)]);

  const sources = [...new Set(body.provenance.map((entry) => entry.source))];

  return (
    <article>
      <h2 className="app-card-title">{body.names.ru}</h2>
      <p className="app-card-subtitle">
        {kindLabel(body)} · {body.names.en}
      </p>
      {body.highlights.length > 0 && (
        <section className="app-highlights" aria-label="Интересно знать">
          <h3 className="app-card-section">Интересно знать</h3>
          <ul>
            {body.highlights.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </section>
      )}
      {friendly.length > 0 && (
        <>
          <h3 className="app-card-section">Главное в цифрах</h3>
          <dl className="app-friendly">
            {friendly.map((fact) => (
              <div key={fact.label} className="app-friendly-row">
                <dt>{fact.label}</dt>
                <dd>
                  {fact.value}
                  {fact.hint && <span className="app-friendly-hint">{fact.hint}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {body.kind === 'small_body' && (
        <p className="app-card-note">
          Малое тело ·{' '}
          {body.classification?.groups
            .map(
              (group) =>
                ({
                  main_belt: 'Главный пояс',
                  near_earth: 'Околоземные астероиды',
                  trojan: 'Троянцы Юпитера',
                  centaur: 'Кентавры',
                })[group],
            )
            .join(', ')}
          . Размер — половина принятого справочного диаметра, форма модели условная. Числа SBDB могут
          относиться к давним измерениям.
        </p>
      )}
      <details className="app-card-details">
        <summary>Как это нарисовано</summary>
        {id === 'chariklo' && (
          <p className="app-card-note">У Харикло есть кольца; их визуализация ещё не добавлена.</p>
        )}
        {['jupiter', 'uranus', 'neptune', 'saturn'].includes(id) && (
          <p className="app-card-note app-art-disclosure">
            Расстояния спутников сжаты логарифмически; орбиты учебные, не текущая эфемерида.
            {id === 'saturn' && ' Дополнительно сохранён условный зазор над кольцами в перицентре.'}
            {['jupiter', 'saturn'].includes(id) &&
              ' Далёкие спутники показаны условными точками, отдельные траектории — при выборе.'}
            {' Неизвестный радиус не означает измеренный размер условной сферы.'}
          </p>
        )}
        {isSchematicBody(id) && (
          <p className="app-card-note app-art-disclosure">
            Условное размещение: проверенная орбита в этом наборе не задана. Спутник неподвижен относительно
            родителя, линия орбиты не показана. Размер условный; это не наблюдённое положение или форма.
          </p>
        )}
        {body.kind === 'moon' && body.parentId === 'neptune' && (
          <p className="app-card-note app-art-disclosure">
            Семейство Нептуна: средние элементы описывают учебную орбиту, не точное положение даже на исходную
            эпоху. Расстояния сжаты логарифмически.
            {body.physical.radiusKm === null
              ? ' Радиус в этом наборе не принят; размер сферы выбран только для видимости.'
              : ' Малая модель увеличена для видимости; её форма условна.'}
          </p>
        )}
        {body.kind === 'moon' && body.parentId === 'uranus' && body.id.startsWith('uranus-') && (
          <p className="app-card-note app-art-disclosure">
            Семейство Урана: средние элементы задают учебную орбиту, не точное положение. Расстояния сжаты
            логарифмически.
            {body.physical.radiusKm === null
              ? ' Радиус в этом наборе не принят; размер сферы условный.'
              : ' Радиус — историческое среднее IAU2015 из PCK, не современная точная модель формы.'}
          </p>
        )}
        {body.kind === 'moon' &&
          !isSchematicBody(id) &&
          ['jupiter', 'saturn'].includes(body.parentId ?? '') &&
          (body.id.startsWith('jupiter-') || body.id.startsWith('saturn-')) && (
            <p className="app-card-note app-art-disclosure">
              Средние элементы задают учебную орбиту, не точное положение. Расстояния сжаты логарифмически.
              Вдали спутники показаны условными точками; траектории нерегулярных — при выборе.
              {body.parentId === 'saturn' &&
                ' Обмен орбитами Януса и Эпиметея и резонансы здесь не моделируются.'}
              {body.physical.radiusKm === null
                ? ' Радиус в этом наборе не принят; размер сферы условный.'
                : ' Средний радиус по JPL не описывает форму; сфера увеличена для видимости.'}
            </p>
          )}
        {id === 'haumea' && (
          <p className="app-card-note">
            Хаумеа вытянута. Здесь показан условный эллипсоид: пропорции и ориентация художественные, не
            измеренная трёхосная модель. Табличный средний радиус не описывает её полную форму; кольцо ещё не
            визуализировано.
          </p>
        )}
        <h3 className="app-card-section">Визуальные материалы</h3>
        {continuous && ATMOSPHERE_HALOS[id] && <p className="app-card-note">{ATMOSPHERE_HALO_DISCLOSURE}</p>}
        {continuous && surfaceStyle === 'illustrated' && supportsIllustration(id) && (
          <p className="app-card-note app-art-disclosure">{ILLUSTRATED_DISCLOSURE}</p>
        )}
        {hasRingModel(id) && (
          <p className="app-card-note">
            {id === 'saturn' || id === 'uranus' ? (
              'Кольца: художественный профиль, не измеренная карта. Полосы, прозрачность и наклон условные.'
            ) : (
              <>
                Кольца: радиальные размеры по{' '}
                <a
                  href={id === 'jupiter' ? STRUCTURE_SOURCES.jupiter : STRUCTURE_SOURCES.neptune}
                  target="_blank"
                  rel="noreferrer"
                >
                  источнику
                </a>
                . Яркость и тонкие линии усилены для изучения, ориентация условная;{' '}
                {id === 'neptune'
                  ? 'дуги — иллюстрация, не положение на сегодня.'
                  : 'пылевые кольца показаны условно, без измеренной фотометрии.'}
              </>
            )}{' '}
            Геометрические тени планеты и колец рассчитаны для направленного света; рассеяние в частицах,
            точная оптическая толщина и актуальная ориентация оси не моделируются.
          </p>
        )}
        {continuous && id !== 'sun' && !hasActiveMap(id) ? (
          <div className="app-card-note">
            <p>{PROCEDURAL_DISCLOSURE}</p>
            {id === 'titan' && map && (
              <details>
                <summary>Карта поверхности в инфракрасном свете</summary>
                <a href={map.source} target="_blank" rel="noreferrer">
                  {map.name}
                </a>
                <p>{map.description}</p>
                <p>
                  {map.credit} · карта сохранена в проекте; в видимом свете Титан скрыт оранжевой дымкой,
                  поэтому она не показана на модели.
                </p>
              </details>
            )}
          </div>
        ) : id === 'sun' ? (
          <div className="app-card-note">
            <p>{SOLAR_DISCLOSURE}</p>
            <p>
              <a href={SOLAR_REFERENCES.granulation} target="_blank" rel="noreferrer">
                Грануляция и пятна · NSO / Inouye
              </a>
              {' · '}
              <a href={SOLAR_REFERENCES.layers} target="_blank" rel="noreferrer">
                Слои Солнца · NASA
              </a>
            </p>
            <details>
              <summary>Прежняя УФ-карта · архив</summary>
              <a href={map!.source} target="_blank" rel="noreferrer">
                {map!.name}
              </a>
              <p>{map!.description}</p>
              <p>{map!.credit} · карта сохранена в проекте, сейчас не используется для диска.</p>
            </details>
          </div>
        ) : map ? (
          <div className="app-card-note">
            <a href={map.source} target="_blank" rel="noreferrer">
              {map.name}
            </a>
            <p>{map.description}</p>
            {id === 'earth' && (
              <p>
                <a href={surfaceMaps['earth-clouds']!.source} target="_blank" rel="noreferrer">
                  Источник облаков · NASA Blue Marble 2002
                </a>
                {' · '}
                <a href={surfaceMaps['earth-water']!.source} target="_blank" rel="noreferrer">
                  Маска воды · Natural Earth (public domain)
                </a>
              </p>
            )}
            <p>
              {map.credit} ·{' '}
              <a href={map.licenseUrl} target="_blank" rel="noreferrer">
                {map.license}
              </a>
            </p>
            <p>
              Quasarium: уменьшение и WebP-сжатие. При сбое загрузки используется художественная замена.
              Ориентация и освещение учебные; не текущий вид с Земли.
            </p>
            {(id === 'jupiter' || id === 'saturn') && (
              <details>
                <summary>Благодарности OPAL</summary>
                <p>
                  Использованы данные NASA/ESA HST, программа OPAL (PI: Amy Simon, GO13937), архив STScI,
                  управляемый AURA по контракту NASA NAS 5-26555.{' '}
                  <a href="https://doi.org/10.17909/T9G593" target="_blank" rel="noreferrer">
                    DOI: 10.17909/T9G593
                  </a>{' '}
                  ·{' '}
                  <a href="https://archive.stsci.edu/hlsp/opal" target="_blank" rel="noreferrer">
                    OPAL и публикации Simon et al. 2015 / Wong et al. 2020
                  </a>
                  .
                </p>
              </details>
            )}
          </div>
        ) : (
          <p className="app-card-note">Художественная визуализация. Проверенная карта пока не подключена.</p>
        )}
      </details>

      <details className="app-card-details">
        <summary>Точные данные и источники</summary>
        <dl className="app-facts">
          {rows.map(([label, value]) => (
            <div key={label} className="app-fact">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <h3 className="app-card-section">Источники</h3>
        <ul className="app-sources">
          {sources.map((source) => (
            <li key={source}>
              <a
                href={body.provenance.find((entry) => entry.source === source)!.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                {source}
              </a>
            </li>
          ))}
        </ul>

        {body.todo.length > 0 && (
          <p className="app-card-note">
            Часть характеристик ещё не проверена или неизвестна. Пустое поле не означает нулевое значение.
          </p>
        )}
      </details>
    </article>
  );
}

function format(value: number): string {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value);
}

/**
 * Periods span from a third of a day (Phobos) to 165 years (Neptune), so a
 * fixed number of decimals is wrong at one end or the other. Showing a derived
 * value to thirteen digits would also imply a precision the source never had.
 */
function formatDays(days: number): string {
  const digits = days < 10 ? 3 : days < 1000 ? 2 : 0;
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(days);
}
