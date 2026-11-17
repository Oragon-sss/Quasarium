import { objectRegistry } from '@core/engine/ObjectRegistry';
import type { CelestialBody } from '@data/schema/celestialBody';

/**
 * Reader-facing numbers: the same sourced values as the technical table, only
 * re-expressed against familiar scales (Earth, days, years, °C). Nothing here
 * adds data; a missing source value simply produces no row.
 */
export interface FriendlyFact {
  label: string;
  value: string;
  hint?: string;
}

const AU_KM = 149_597_870.7;
const YEAR_DAYS = 365.25;

const n = (value: number, digits = 1) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(value);

/** Russian count word after "в N": 2,5 раза · 3 раза · 5 раз · 11 раз · 22 раза. */
function times(value: number): string {
  const digits = value < 10 ? 1 : 0;
  const rounded = Number(value.toFixed(digits));
  const whole = Number.isInteger(rounded);
  const mod10 = rounded % 10;
  const mod100 = rounded % 100;
  const word = !whole || (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) ? 'раза' : 'раз';
  return `в ${n(rounded, digits)} ${word}`;
}

/** "в 95 раз тяжелее Земли" / "в 9,3 раза легче Земли" / "почти как у Земли". */
function compare(ratio: number, more: string, less: string, same: string): string {
  if (ratio > 0.9 && ratio < 1.1) return same;
  return ratio >= 1 ? `${times(ratio)} ${more}` : `${times(1 / ratio)} ${less}`;
}

function duration(hours: number): string {
  const h = Math.abs(hours);
  if (h < 48) return `${n(h)} ч`;
  const days = h / 24;
  if (days < 2 * YEAR_DAYS) return `${n(days, days < 10 ? 1 : 0)} земных суток`;
  return `${n(days / YEAR_DAYS)} земного года`;
}

function period(days: number): string {
  if (days < 2) return `${n(days * 24)} ч`;
  if (days < 2 * YEAR_DAYS) return `${n(days, days < 10 ? 1 : 0)} земных суток`;
  return `${n(days / YEAR_DAYS)} земного года`;
}

function distance(km: number, fromSun: boolean): string {
  if (fromSun) {
    const au = km / AU_KM;
    return km >= 1e9
      ? `${n(km / 1e9, 2)} млрд км · ${n(au)} а. е.`
      : `${n(km / 1e6, 0)} млн км · ${n(au, 2)} а. е.`;
  }
  return km >= 1e6 ? `${n(km / 1e6, 2)} млн км` : `${n(km / 1000, 0)} тыс. км`;
}

export function kindLabel(body: CelestialBody): string {
  if (body.kind === 'star') return 'Звезда';
  if (body.kind === 'planet') return 'Планета';
  if (body.kind === 'dwarf_planet') return 'Карликовая планета';
  if (body.kind === 'moon') {
    const parent = body.parentId ? objectRegistry.get(body.parentId)?.body : undefined;
    return parent ? `Спутник · ${parent.names.ru}` : 'Спутник';
  }
  return 'Малое тело';
}

export function friendlyFacts(body: CelestialBody): FriendlyFact[] {
  const earth = objectRegistry.require('earth').body;
  const facts: FriendlyFact[] = [];
  const p = body.physical;
  const e = body.environment;
  const isEarth = body.id === 'earth';

  if (p.radiusKm !== null && body.kind !== 'small_body') {
    const diameter = p.radiusKm * 2;
    facts.push({
      label: 'Диаметр',
      value: diameter >= 100 ? `${n(diameter, 0)} км` : `${n(diameter)} км`,
      ...(isEarth || !earth.physical.radiusKm
        ? {}
        : {
            hint: compare(
              p.radiusKm / earth.physical.radiusKm,
              'больше Земли',
              'меньше Земли',
              'почти как Земля',
            ),
          }),
    });
  }
  if (p.radiusKm !== null && body.kind === 'small_body')
    facts.push({
      label: 'Радиус',
      value: p.radiusKm < 1 ? `${n(p.radiusKm * 1000, 2)} м` : `${n(p.radiusKm, 1)} км`,
      hint: 'половина справочного диаметра; форма неправильная',
    });
  if (p.massKg !== null && !isEarth && earth.physical.massKg)
    facts.push({
      label: 'Масса',
      value: compare(p.massKg / earth.physical.massKg, 'тяжелее Земли', 'легче Земли', 'почти как у Земли'),
    });
  if (p.surfaceGravityMs2 !== null && earth.physical.surfaceGravityMs2) {
    const pct = (p.surfaceGravityMs2 / earth.physical.surfaceGravityMs2) * 100;
    facts.push({
      label: 'Сила тяжести',
      value: `${n(p.surfaceGravityMs2)} м/с²`,
      ...(isEarth ? {} : { hint: `${n(pct, 0)}% от земной: рюкзак 10 кг весил бы как ${n(pct / 10)} кг` }),
    });
  }
  if (p.rotationPeriodHours !== null)
    facts.push({
      label: body.kind === 'star' ? 'Оборот вокруг оси' : 'Оборот вокруг оси (сутки)',
      value: duration(p.rotationPeriodHours),
      ...(p.rotationPeriodHours < 0 ? { hint: 'вращается в обратную сторону' } : {}),
    });
  if (body.orbit?.orbitalPeriodDays != null && body.kind !== 'star')
    facts.push({
      label: body.parentId === 'sun' ? 'Год (оборот вокруг Солнца)' : 'Оборот вокруг планеты',
      value: period(body.orbit.orbitalPeriodDays),
    });
  if (body.orbit?.semiMajorAxisKm != null)
    facts.push({
      label: body.parentId === 'sun' ? 'Среднее расстояние от Солнца' : 'Среднее расстояние от планеты',
      value: distance(body.orbit.semiMajorAxisKm, body.parentId === 'sun'),
      ...(body.parentId === 'sun'
        ? {
            hint: `свет Солнца летит сюда ${(() => {
              const min = body.orbit.semiMajorAxisKm / 299_792.458 / 60;
              return min < 60 ? `${n(min, 0)} мин` : `${n(min / 60)} ч`;
            })()}`,
          }
        : {}),
    });
  if (e.meanTemperatureK !== null) {
    const c = e.meanTemperatureK - 273.15;
    facts.push({
      label: body.kind === 'star' ? 'Температура поверхности' : 'Средняя температура',
      value: `${c > 0 ? '+' : c < 0 ? '−' : ''}${n(Math.abs(c), 0)} °C`,
      ...(['jupiter', 'saturn', 'uranus', 'neptune'].includes(body.id)
        ? { hint: 'на уровне облаков: твёрдой поверхности нет' }
        : {}),
    });
  }
  if (p.axialTiltDeg !== null)
    facts.push({
      label: 'Наклон оси',
      value: `${n(p.axialTiltDeg)}°`,
      ...(p.axialTiltDeg > 90 ? { hint: 'больше 90°: вращение обратное' } : {}),
    });
  if (e.atmosphere !== null) facts.push({ label: 'Атмосфера', value: e.atmosphere });
  if (e.hasRings !== null && body.kind !== 'star')
    facts.push({ label: 'Кольца', value: e.hasRings ? 'есть' : 'нет' });
  if (body.satellites?.knownCount != null)
    facts.push({
      label: 'Известных спутников',
      value: String(body.satellites.knownCount),
      ...(body.satellites.knownCountAsOf ? { hint: `по данным на ${body.satellites.knownCountAsOf}` } : {}),
    });
  return facts;
}
