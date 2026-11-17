import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { browseSatellites, satelliteLabel, satelliteSnapshot } from '@data/satelliteBrowser';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { hasActiveMap } from '@visual/bodies/surfaceStyles';
import type { CatalogueRoute } from './routes/useSatelliteCatalogueRoute';
import './SatelliteCatalogue.css';

const SatelliteParameters = lazy(() => import('./SatelliteParameters'));

const activeIds = new Set(objectRegistry.all.filter((body) => body.kind === 'moon').map((body) => body.id));
const parentName = (id: string) => objectRegistry.require(id).body.names.ru;
const sourceName = (id: string) =>
  id === 'jpl-discovery'
    ? 'NASA/JPL — открытия спутников'
    : id === 'jpl-small-body'
      ? 'NASA/JPL — каталог спутников малых тел'
      : 'NASA — справочные сведения';

export default function SatelliteCatalogue({
  route,
  onChange,
  onClose,
  onModel,
  onSystem,
}: {
  route: CatalogueRoute;
  onChange: (route: CatalogueRoute) => void;
  onClose: () => void;
  onModel: (id: string) => void;
  onSystem: (id: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const lastRow = useRef<string | null>(null);
  const restoreFocus = useRef(true);
  const results = useMemo(() => browseSatellites(route, activeIds), [route]);
  const selected = satelliteSnapshot.satellites.find((row) => row.id === route.id);
  const active = selected && activeIds.has(selected.id);
  const name = selected ? (objectRegistry.get(selected.id)?.body.names.ru ?? satelliteLabel(selected)) : '';
  useEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    return () => {
      dialog.close();
      requestAnimationFrame(() => {
        if (!restoreFocus.current) return;
        const trigger = document.getElementById('satellite-catalogue-open');
        if (trigger?.getClientRects().length) trigger.focus();
        else document.querySelector<HTMLButtonElement>('button[aria-controls="object-navigation"]')?.focus();
      });
    };
  }, []);
  useEffect(() => {
    if (route.id) {
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
      headingRef.current?.focus({ preventScroll: true });
    } else {
      const row = lastRow.current ? document.getElementById(`satellite-row-${lastRow.current}`) : null;
      (row ?? dialogRef.current?.querySelector<HTMLInputElement>('input[type="search"]'))?.focus();
    }
  }, [route.id]);
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    // Filtering/pagination starts at the first row; returning from a record restores its row focus.
  }, [results.page, route.host, route.query, route.availability]);
  const filter = (change: Partial<CatalogueRoute>) => onChange({ ...route, ...change, page: 1, id: null });
  const changePage = (page: number) => {
    onChange({ ...route, page });
    requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ block: 'start' });
      resultRef.current?.focus({ preventScroll: true });
    });
  };
  return (
    <dialog
      className="satellite-dialog"
      ref={dialogRef}
      aria-labelledby="satellite-catalogue-title"
      onKeyDownCapture={(event) => {
        if (event.key === 'Tab') {
          const controls = [
            ...event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not([disabled]), input, select, a[href], [tabindex]:not([tabindex="-1"])',
            ),
          ].filter((el) => el.getClientRects().length > 0);
          const first = controls[0],
            last = controls.at(-1);
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="satellite-dialog__header">
        <div>
          <h2 id="satellite-catalogue-title">Спутники Солнечной системы</h2>
          <p>465 подтверждённых записей · срез {satelliteSnapshot.asOf}</p>
        </div>
        <button type="button" aria-label="Закрыть каталог" onClick={onClose}>
          <span className="satellite-close-icon" aria-hidden="true">
            ×
          </span>
          <span className="satellite-close-label">Закрыть каталог</span>
        </button>
      </header>
      <div className="satellite-dialog__body" ref={bodyRef}>
        <section hidden={route.id !== null} aria-label="Список спутников">
          <p className="satellite-intro">
            Восемь планет и пять выбранных карликовых планет. Модели доступны для {activeIds.size} спутников;
            ещё {satelliteSnapshot.satellites.length - activeIds.size} записей ждут добавления в сцену.
          </p>
          <div className="satellite-filters">
            <label>
              Имя или обозначение
              <input
                type="search"
                maxLength={120}
                value={route.query}
                onChange={(event) => filter({ query: event.target.value })}
                placeholder="Европа, Himalia, S/2010 J 1…"
              />
            </label>
            <label>
              Семейство
              <select
                value={satelliteSnapshot.hosts.some((host) => host.id === route.host) ? route.host : 'all'}
                onChange={(event) => filter({ host: event.target.value })}
              >
                <option value="all">Все семейства — 465</option>
                {satelliteSnapshot.hosts.map((host) => (
                  <option key={host.id} value={host.id}>
                    {parentName(host.id)} — {host.count}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Доступность
              <select
                value={route.availability}
                onChange={(event) =>
                  filter({ availability: event.target.value as CatalogueRoute['availability'] })
                }
              >
                <option value="all">Все записи</option>
                <option value="model">Есть модель — {activeIds.size}</option>
                <option value="catalogue">
                  Только каталог — {satelliteSnapshot.satellites.length - activeIds.size}
                </option>
              </select>
            </label>
          </div>
          <p className="satellite-search-help">
            Ищите по официальному имени или обозначению. Для доступных моделей работают также русские
            названия.
          </p>
          <p role="status" tabIndex={-1} ref={resultRef} className="satellite-result-count">
            Найдено: {results.total}. Страница {results.page} из {results.pages}.
          </p>
          {results.total === 0 ? (
            <div className="satellite-empty">
              <h3>Записей не найдено</h3>
              <p>
                {route.host !== 'all' &&
                satelliteSnapshot.hosts.find((host) => host.id === route.host)?.count === 0
                  ? 'В выбранном семействе нет подтверждённых спутников в этом срезе каталога.'
                  : 'Измените имя, обозначение или фильтры.'}
              </p>
              <button type="button" onClick={() => filter({ host: 'all', query: '', availability: 'all' })}>
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <ul className="satellite-list">
              {results.rows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    id={`satellite-row-${row.id}`}
                    onClick={() => {
                      lastRow.current = row.id;
                      onChange({ ...route, id: row.id, page: results.page });
                    }}
                  >
                    <span className="satellite-row-name">
                      {objectRegistry.get(row.id)?.body.names.ru ?? satelliteLabel(row)}
                    </span>
                    <span>
                      {parentName(row.parentId)}
                      {row.designations.length > 0 && row.iauName ? ` · ${row.designations.join(', ')}` : ''}
                    </span>
                    <span
                      className="satellite-badge"
                      data-availability={activeIds.has(row.id) ? 'model' : 'catalogue'}
                    >
                      {activeIds.has(row.id) ? 'Есть модель' : 'Запись каталога'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <nav className="satellite-pagination" aria-label="Страницы каталога">
            <button type="button" disabled={results.page <= 1} onClick={() => changePage(results.page - 1)}>
              Предыдущая страница
            </button>
            <span>
              {results.page} / {results.pages}
            </span>
            <button
              type="button"
              disabled={results.page >= results.pages}
              onClick={() => changePage(results.page + 1)}
            >
              Следующая страница
            </button>
          </nav>
        </section>
        {route.id !== null && (
          <section aria-label="Запись спутника">
            <button type="button" onClick={() => onChange({ ...route, id: null })}>
              К списку спутников
            </button>
            <h3 className="satellite-detail-title" tabIndex={-1} ref={headingRef}>
              {selected ? name : 'Запись не найдена'}
            </h3>
            {selected ? (
              <>
                <p className="satellite-badge" data-availability={active ? 'model' : 'catalogue'}>
                  {active ? 'Есть модель' : 'Запись каталога'}
                </p>
                <p>
                  {active
                    ? hasActiveMap(selected.id)
                      ? 'Модель доступна в сцене с картой поверхности по снимкам. Источники указаны в её карточке.'
                      : 'В сцене есть модель; поверхность нарисована условно, настоящей карты для неё нет.'
                    : 'Идентичность и принадлежность подтверждены источником. Доступные параметры приведены ниже; модель ещё не добавлена, положение в сцене для этой записи не задаётся.'}
                </p>
                <dl className="satellite-facts">
                  <dt>Родительское тело</dt>
                  <dd>{parentName(selected.parentId)}</dd>
                  <dt>Официальное имя</dt>
                  <dd>{selected.iauName ?? 'Не присвоено'}</dd>
                  <dt>Обозначения</dt>
                  <dd>{selected.designations.join(', ') || 'В этой записи не указаны'}</dd>
                  <dt>Номер IAU</dt>
                  <dd>{selected.iauNumber ?? 'В этой записи не указан'}</dd>
                  <dt>Идентификатор записи</dt>
                  <dd>{selected.id}</dd>
                  <dt>Подтверждение</dt>
                  <dd>Подтверждён на {satelliteSnapshot.asOf}</dd>
                </dl>
                <Suspense fallback={<p role="status">Загружаются параметры…</p>}>
                  <SatelliteParameters id={selected.id} />
                </Suspense>
                <h4>Источники идентичности</h4>
                <ul className="satellite-sources">
                  {[...new Set(selected.evidence.map((e) => e.sourceId))].map((id) => {
                    const source = satelliteSnapshot.sources.find((s) => s.id === id)!;
                    return (
                      <li key={id}>
                        <a href={source.url} target="_blank" rel="noreferrer">
                          {sourceName(id)}
                        </a>{' '}
                        · {source.retrievedAt}
                      </li>
                    );
                  })}
                </ul>
                <div className="satellite-actions">
                  {active && (
                    <button
                      type="button"
                      onClick={() => {
                        restoreFocus.current = false;
                        onModel(selected.id);
                      }}
                    >
                      Открыть модель
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      restoreFocus.current = false;
                      onSystem(selected.parentId);
                    }}
                  >
                    К системе: {parentName(selected.parentId)}
                  </button>
                </div>
              </>
            ) : (
              <p>
                Проверьте идентификатор в ссылке или вернитесь к списку. Модель для неизвестной записи не
                создаётся.
              </p>
            )}
          </section>
        )}
      </div>
    </dialog>
  );
}
