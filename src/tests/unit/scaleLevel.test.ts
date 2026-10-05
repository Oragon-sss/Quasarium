import { describe, expect, it } from 'vitest';
import {
  enter,
  fromRoute,
  INITIAL_SCALE_STATE,
  levelForPath,
  reset,
  toRoute,
  zoomOut,
} from '@core/scale/scaleLevel';

describe('scale level machine', () => {
  it('encodes planet inspection inside the existing third scale', () => {
    const state = enter(enter(INITIAL_SCALE_STATE, 'earth'), 'earth');
    expect(state.level).toBe('BODY_DETAIL');
    expect(toRoute(state)).toBe('/earth/detail');
    expect(fromRoute('/earth/detail')).toEqual(state);
    expect(zoomOut(state)).toEqual(fromRoute('/earth'));
  });
  it('starts at the solar system with an empty path', () => {
    expect(INITIAL_SCALE_STATE.level).toBe('SOLAR_SYSTEM');
    expect(INITIAL_SCALE_STATE.path).toEqual([]);
  });

  it('derives the level from the path length', () => {
    expect(levelForPath([])).toBe('SOLAR_SYSTEM');
    expect(levelForPath(['jupiter'])).toBe('PLANET_SYSTEM');
    expect(levelForPath(['jupiter', 'europa'])).toBe('BODY_DETAIL');
  });

  it('descends one level at a time', () => {
    const planet = enter(INITIAL_SCALE_STATE, 'jupiter');
    expect(planet.level).toBe('PLANET_SYSTEM');

    const moon = enter(planet, 'europa');
    expect(moon.level).toBe('BODY_DETAIL');
    expect(moon.path).toEqual(['jupiter', 'europa']);
  });

  it('does not descend past body detail', () => {
    const moon = enter(enter(INITIAL_SCALE_STATE, 'jupiter'), 'europa');
    expect(enter(moon, 'anything')).toBe(moon);
  });

  it('zooms out exactly one level', () => {
    const moon = enter(enter(INITIAL_SCALE_STATE, 'saturn'), 'titan');
    const planet = zoomOut(moon);

    expect(planet.level).toBe('PLANET_SYSTEM');
    expect(planet.path).toEqual(['saturn']);
    expect(zoomOut(planet).level).toBe('SOLAR_SYSTEM');
  });

  it('treats zoom out at the top as a no-op, not an error', () => {
    expect(zoomOut(INITIAL_SCALE_STATE)).toBe(INITIAL_SCALE_STATE);
  });

  it('completes the reference round trip earth -> moon -> back -> back', () => {
    const earth = enter(INITIAL_SCALE_STATE, 'earth');
    const moon = enter(earth, 'moon');

    expect(moon.level).toBe('BODY_DETAIL');
    expect(zoomOut(moon)).toEqual(earth);
    expect(zoomOut(zoomOut(moon))).toEqual(INITIAL_SCALE_STATE);
  });

  it('round-trips through the URL representation', () => {
    const moon = enter(enter(INITIAL_SCALE_STATE, 'jupiter'), 'europa');

    expect(toRoute(moon)).toBe('/jupiter/europa');
    expect(fromRoute('/jupiter/europa')).toEqual(moon);
    expect(fromRoute('/')).toEqual(INITIAL_SCALE_STATE);
  });

  it('ignores extra url segments rather than failing', () => {
    expect(fromRoute('/jupiter/europa/surface/crater').path).toEqual(['jupiter', 'europa']);
  });

  it('resets to the top', () => {
    expect(reset()).toEqual(INITIAL_SCALE_STATE);
  });

  it('never mutates the state it is given', () => {
    const frozen = Object.freeze({ ...INITIAL_SCALE_STATE });
    enter(frozen, 'mars');
    expect(frozen.path).toEqual([]);
  });
});
