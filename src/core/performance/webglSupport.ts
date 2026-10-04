/**
 * WebGL availability check.
 *
 * The 2D fallback is part of the product, not a courtesy (docs/08-accessibility.md):
 * if the scene cannot render, every object must still be reachable through
 * search, lists, breadcrumbs and the inspector.
 */
export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return false;

  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}
