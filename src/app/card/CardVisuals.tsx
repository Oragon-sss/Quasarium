import type { CSSProperties } from 'react';
import type { CelestialBody } from '@data/schema/celestialBody';
import { hasActiveMap, surfaceStyleOf } from '@visual/bodies/surfaceStyles';
import { surfaceUrl } from '@visual/bodies/surfaceMaps';
import { times, type FactIcon, type SizeComparison } from '@app/bodyFacts';

/**
 * A small portrait of the body for the card header: its real surface map when
 * the atlas has one, otherwise the colours of its disclosed model. Decorative.
 */
export function BodyPortrait({ body, size = 72 }: { body: CelestialBody; size?: number }) {
  const style: CSSProperties = { width: size, height: size };
  if (body.kind === 'star')
    return <span className="card-portrait card-portrait-sun" style={style} aria-hidden="true" />;
  if (hasActiveMap(body.id))
    return (
      <span
        className="card-portrait card-portrait-map"
        style={{ ...style, backgroundImage: `url(${surfaceUrl(body.id, 'low')})` }}
        aria-hidden="true"
      />
    );
  const [light, dark] = surfaceStyleOf(body.id).colors;
  return (
    <span
      className="card-portrait"
      style={{ ...style, background: `radial-gradient(circle at 35% 32%, ${light} 0%, ${dark} 78%)` }}
      aria-hidden="true"
    />
  );
}

/**
 * Two discs drawn to the true ratio of the sourced diameters. A disc never
 * shrinks below a visible dot; the caption states the exact comparison.
 */
export function SizeCompare({ body, comparison }: { body: CelestialBody; comparison: SizeComparison }) {
  const box = 116;
  const big = Math.max(1, comparison.ratio);
  const bodyD = Math.max(3, (comparison.ratio / big) * box);
  const refD = Math.max(3, (1 / big) * box);
  const genitive = comparison.referenceId === 'earth' ? 'Земли' : 'Луны';
  const caption =
    comparison.ratio > 0.9 && comparison.ratio < 1.1
      ? `${body.names.ru} почти такого же размера, как ${comparison.referenceName}`
      : comparison.ratio >= 1
        ? `${body.names.ru} ${times(comparison.ratio)} больше ${genitive}`
        : `${body.names.ru} ${times(1 / comparison.ratio)} меньше ${genitive}`;
  return (
    <figure className="card-size">
      <div className="card-size-stage" style={{ minHeight: box + 48 }}>
        <span className="card-size-item">
          <span className="card-size-disc card-size-body" style={{ width: bodyD, height: bodyD }}>
            <BodyPortrait body={body} size={bodyD} />
          </span>
          <span className="card-size-label">{body.names.ru}</span>
        </span>
        <span className="card-size-item">
          <span
            className={`card-size-disc card-size-ref card-size-${comparison.referenceId}`}
            style={{ width: refD, height: refD }}
          />
          <span className="card-size-label">{comparison.referenceName}</span>
        </span>
      </div>
      <figcaption>{caption}. Размеры кругов — в настоящей пропорции.</figcaption>
    </figure>
  );
}

const ICONS: Record<FactIcon, string> = {
  diameter: 'M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3',
  mass: 'M6 20h12l-2-11H8L6 20zM9 9a3 3 0 0 1 6 0',
  gravity: 'M12 4v12M8 12l4 4 4-4M5 20h14',
  spin: 'M20 12a8 8 0 1 1-3-6.2M20 4v5h-5',
  orbit: 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5z',
  distance: 'M4 17l5-5 4 4 7-8M15 8h5v5',
  temperature: 'M10 4a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0V4z',
  tilt: 'M12 3v18M7 6l10 12M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0',
  air: 'M4 9h11a3 3 0 1 0-3-3M4 15h14a3 3 0 1 1-3 3M4 12h8',
  rings: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M2 13c2 2 6 3 10 3s8-1 10-3',
  moons: 'M9 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M19 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
};

export function FactIconGlyph({ icon }: { icon: FactIcon }) {
  return (
    <svg className="card-fact-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[icon]} />
    </svg>
  );
}
