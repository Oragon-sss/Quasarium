import { useEffect } from 'react';
import { engine, useEngineStore } from '@core/engine/engineStore';
import { isPrototypeBody } from '@core/scale/CoordinateMapper';
import { objectRegistry } from '@core/engine/ObjectRegistry';

interface SceneTool {
  name: string;
  description: string;
  inputSchema: object;
  annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
  execute(input: unknown): unknown | Promise<unknown>;
}

/** Optional browser tools reuse the same navigation as the visible controls. */
export function useSceneTools() {
  useEffect(() => {
    const context = (
      document as Document & {
        modelContext?: {
          registerTool(tool: SceneTool, options: { signal: AbortSignal }): void | Promise<void>;
        };
      }
    ).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    const tools: SceneTool[] = [
      {
        name: 'read_scene',
        description: 'Read the current scale, selected body and navigation path.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, untrustedContentHint: false },
        execute: () => engine.getState(),
      },
      {
        name: 'navigate_to_body',
        description: 'Navigate to a catalogued body and wait for the visible scene to settle.',
        inputSchema: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: false, untrustedContentHint: false },
        async execute(input) {
          if (
            !input ||
            typeof input !== 'object' ||
            !('id' in input) ||
            typeof input.id !== 'string' ||
            Object.keys(input).length !== 1 ||
            !objectRegistry.has(input.id) ||
            (useEngineStore.getState().continuous && !isPrototypeBody(input.id))
          )
            throw new Error('Unknown body or invalid input');
          const body = objectRegistry.require(input.id).body;
          if (body.kind === 'star') {
            await engine.resetView();
            await engine.focusObject(body.id);
          } else if (body.kind === 'planet') await engine.enterPlanetSystem(body.id);
          else await engine.enterBodyDetail(body.id);
          return engine.getState();
        },
      },
    ];
    for (const tool of tools) {
      try {
        void Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => undefined);
      } catch {
        /* Unsupported optional browser tools must not disrupt the atlas. */
      }
    }
    return () => lifecycle.abort();
  }, []);
}
