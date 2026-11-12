import { useEffect } from 'react';
import { engine, useEngineStore } from '@core/engine/engineStore';
import { objectRegistry } from '@core/engine/ObjectRegistry';
import { PROTOTYPE_IDS } from '@core/scale/CoordinateMapper';

/**
 * The whole atlas, reachable from the keyboard.
 *
 * Not an accessibility afterthought: docs/08-accessibility.md makes the canvas
 * one way to navigate rather than the only one, and this is the other way.
 * The bindings match the table in that document.
 */
export function useKeyboardNavigation(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Never steal keys from a text field.
      const target = event.target as HTMLElement | null;
      // Native catalogue dialog owns arrows, Home, Escape and its focus trap.
      if (document.querySelector('dialog[open]')) return;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      // Native controls own activation. A stale scene hover must not hijack
      // Enter/Space intended for a search result, link or checkbox label.
      if (
        (event.key === 'Enter' || event.key === ' ') &&
        target?.closest('button, a, select, [role="button"]')
      )
        return;

      const state = useEngineStore.getState();

      switch (event.key) {
        case 'Escape':
        case 'Backspace': {
          event.preventDefault();
          void engine.zoomOut();
          break;
        }

        case 'Home': {
          event.preventDefault();
          void engine.resetView();
          break;
        }

        case 'ArrowRight':
        case 'ArrowLeft': {
          event.preventDefault();
          const siblings = state.continuous
            ? PROTOTYPE_IDS.map((id) => objectRegistry.require(id).body)
            : objectRegistry.visibleAt(state.scale.level, state.focusedId);
          if (siblings.length === 0) break;

          const selectable = siblings.filter((body) => body.id !== state.focusedId || siblings.length === 1);
          const currentIndex = selectable.findIndex((body) => body.id === state.hoveredId);
          const step = event.key === 'ArrowRight' ? 1 : -1;
          const nextIndex = (currentIndex + step + selectable.length) % selectable.length;
          const next = selectable[nextIndex];

          if (next) state.setHovered(next.id);
          break;
        }

        case 'Enter':
        case ' ': {
          const hovered = state.hoveredId;
          if (!hovered) break;
          event.preventDefault();

          const body = objectRegistry.require(hovered).body;
          if (state.continuous) {
            void engine.selectBody(body.id);
          } else if (
            (body.kind === 'planet' || body.kind === 'dwarf_planet') &&
            state.scale.level === 'SOLAR_SYSTEM'
          ) {
            void engine.enterPlanetSystem(body.id);
          } else if (body.kind === 'moon') {
            void engine.enterBodyDetail(body.id);
          } else {
            void engine.focusObject(body.id);
          }
          break;
        }

        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
