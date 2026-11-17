import type { Group } from 'three';

/**
 * Live logical groups of the rendered bodies, keyed by body id. Written by
 * BodyMarkers, read by labels and highlights in the frame loop, so neither has
 * to traverse the whole scene graph every frame.
 */
export const sceneBodies = new Map<string, Group>();
