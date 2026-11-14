import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { auditSystem } from '../../../scripts/system-audit';
import type { SatelliteParameters } from '../../../scripts/satellite-parameters';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { coordinateMapper, PROTOTYPE_IDS, isSchematicBody } from '@core/scale/CoordinateMapper';
import { satelliteSnapshot, browseSatellites } from '@data/satelliteBrowser';

const parameters = JSON.parse(
  readFileSync('data/catalogues/satellite-parameters-2026-11-12.json', 'utf8'),
) as { records: SatelliteParameters[] };
describe('whole expanded system reconciliation', () => {
  it('rejects missing membership, wrong parents and duplicate featured links across packages', () => {
    const bodies = objectRegistry.all;
    expect(auditSystem(bodies, satelliteSnapshot, parameters.records).errors).toEqual([]);
    const wrong = structuredClone(bodies);
    wrong.find((body) => body.id === 'moon')!.parentId = 'mars';
    expect(auditSystem(wrong, satelliteSnapshot, parameters.records).errors).toContain(
      'missing or mismatched model: moon',
    );
    const duplicate = structuredClone(bodies);
    duplicate.find((body) => body.id === 'jupiter')!.satellites!.featured.push('io');
    expect(auditSystem(duplicate, satelliteSnapshot, parameters.records).errors).toContain(
      'featured membership: jupiter',
    );
    expect(
      auditSystem(
        bodies.filter((body) => body.id !== 'titan'),
        satelliteSnapshot,
        parameters.records,
      ).errors,
    ).toContain('missing or mismatched model: titan');
  });

  it('covers every family through all catalogue pages and both language searches', () => {
    const ids = new Set(PROTOTYPE_IDS);
    for (const host of satelliteSnapshot.hosts) {
      const options = { host: host.id, query: '', availability: 'model' as const, page: 1 };
      const first = browseSatellites(options, ids);
      expect(first.total, host.id).toBe(host.count);
      const rows = Array.from(
        { length: first.pages },
        (_, index) => browseSatellites({ ...options, page: index + 1 }, ids).rows,
      ).flat();
      expect(new Set(rows.map((row) => row.id)).size, host.id).toBe(host.count);
      for (const row of rows) {
        const body = objectRegistry.require(row.id).body;
        for (const name of [body.names.ru, body.names.en])
          expect(
            objectRegistry.search(name).map((body) => body.id),
            name,
          ).toContain(row.id);
      }
    }
  });

  it('keeps every family finite and inside its camera envelope across clock extremes', () => {
    const clocks = [-365250, 0, 365250];
    for (const host of satelliteSnapshot.hosts) {
      const envelope = coordinateMapper.prototypeSystemRadius(host.id);
      expect(Number.isFinite(envelope), host.id).toBe(true);
      for (const moon of objectRegistry.featuredMoons(host.id)) {
        const positions = clocks.map((day) => coordinateMapper.prototypeLocalPosition(moon.id, day));
        for (const p of positions) {
          expect(Object.values(p).every(Number.isFinite), moon.id).toBe(true);
          expect(
            Math.hypot(p.x, p.y, p.z) + coordinateMapper.prototypeRadius(moon.id),
            moon.id,
          ).toBeLessThanOrEqual(envelope);
        }
        if (isSchematicBody(moon.id)) expect(positions[0], moon.id).toEqual(positions[2]);
      }
    }
  });
});
