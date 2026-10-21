/** Observe the existing context: never create a second renderer to test it. */
export function observeGraphicsContext(canvas: HTMLCanvasElement, changed: (lost: boolean) => void) {
  const lost = (event: Event) => {
    // Opt into restoration, including on browsers without Three's listener.
    event.preventDefault();
    changed(true);
  };
  const restored = () => changed(false);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return () => {
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  };
}
