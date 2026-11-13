import snapshot from '../../data/catalogues/satellite-parameters-2026-11-12.json';
import type { Measurement, SatelliteParameters as Parameters } from '../../scripts/satellite-parameters';

const records = new Map((snapshot.records as Parameters[]).map((r) => [r.id, r]));
const format = (n: number) => new Intl.NumberFormat('ru', { maximumSignificantDigits: 12 }).format(n);
const measure = (m: Measurement | null) =>
  m === null
    ? 'Не опубликовано в этой таблице'
    : `${m.upperLimit ? '< ' : ''}${format(m.value)}${m.sigma === null ? '' : ` ± ${format(m.sigma)}`}${m.value === 0 ? ' (округление источника)' : ''}`;
const frames = {
  ecliptic: 'Эклиптика',
  equatorial: 'Экваториальная плоскость',
  Laplace: 'Локальная плоскость Лапласа',
};

export default function SatelliteParameters({ id }: { id: string }) {
  const record = records.get(id);
  if (!record) return <p>Параметры для этой записи не импортированы.</p>;
  return (
    <section aria-label="Научные параметры спутника" className="satellite-parameters">
      <h4>Размеры и орбита</h4>
      <p>
        Таблицы JPL проверены {snapshot.retrievedAt}. Данные справочные; наличие параметров не означает
        готовность модели.
      </p>
      <h5>Физические параметры</h5>
      {record.physical ? (
        <>
          <dl className="satellite-facts">
            <dt>Средний радиус, км</dt>
            <dd>{measure(record.physical.radiusKm)}</dd>
            <dt>GM, км³/с²</dt>
            <dd>{measure(record.physical.gmKm3S2)}</dd>
            <dt>Средняя плотность, г/см³</dt>
            <dd>{measure(record.physical.densityGCm3)}</dd>
          </dl>
          <p>
            ± — опубликованная погрешность; &lt; — верхний предел. Радиус эквивалентен объёму сферы, а
            плотность вычислена JPL, это не модель формы. GM — гравитационный параметр, не масса в
            килограммах.
          </p>
        </>
      ) : (
        <p>
          В выбранной таблице JPL физические параметры не опубликованы. Размер, масса и форма не
          предполагаются.
        </p>
      )}
      <p>
        <a href={snapshot.sources.physical} target="_blank" rel="noreferrer">
          JPL — физические параметры и ссылки на измерения
        </a>
      </p>
      <h5>Средние орбитальные элементы</h5>
      <p>
        Описывают общую форму и ориентацию орбиты. Это не точная эфемерида и не положение спутника сейчас.
        Углы относятся к указанной плоскости, их нельзя напрямую сравнивать между разными системами отсчёта.
      </p>
      {record.orbits.length === 0 ? (
        <p>В выбранной таблице JPL орбитальные элементы не опубликованы.</p>
      ) : (
        record.orbits.map((o) => (
          <div key={`${o.model}-${o.frame}-${o.epochTdb}`} className="satellite-orbit-solution">
            <h5>
              Набор {o.model} · {frames[o.frame]}
            </h5>
            <dl className="satellite-facts">
              <dt>Эпоха, TDB</dt>
              <dd>{o.epochTdb}</dd>
              <dt>Большая полуось, км</dt>
              <dd>{format(o.aKm)}</dd>
              <dt>Эксцентриситет</dt>
              <dd>{format(o.e)}</dd>
              <dt>Период, суток</dt>
              <dd>{format(o.periodDays)}</dd>
              <dt>Наклонение, °</dt>
              <dd>{format(o.inclinationDeg)}</dd>
              <dt>Долгота восходящего узла, °</dt>
              <dd>{format(o.nodeDeg)}</dd>
              <dt>Аргумент перицентра, °</dt>
              <dd>{format(o.periapsisDeg)}</dd>
              <dt>Средняя аномалия на эпоху, °</dt>
              <dd>{format(o.meanAnomalyDeg)}</dd>
              {o.poleRaDeg !== null && (
                <>
                  <dt>Полюс плоскости RA / Dec, °</dt>
                  <dd>
                    {format(o.poleRaDeg)} / {format(o.poleDecDeg!)}
                  </dd>
                </>
              )}
              <dt>Код JPL</dt>
              <dd>{o.code}</dd>
            </dl>
          </div>
        ))
      )}
      {record.orbits.length > 1 && (
        <p>
          Источник публикует несколько решений. Сохранены все наборы; для модели Пака принят URA184,
          альтернативный URA182 доступен для сравнения.
        </p>
      )}
      <p>
        <a href={snapshot.sources.elements} target="_blank" rel="noreferrer">
          JPL — средние элементы, определения плоскостей и ограничения
        </a>
      </p>
    </section>
  );
}
