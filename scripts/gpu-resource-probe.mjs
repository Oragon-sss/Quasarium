// External measurement only. Never imported by the application.
export function gpuProbe() {
  window.__e2GPU = [];
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const gl = original.apply(this, args);
    if (!gl || !String(args[0]).startsWith('webgl') || gl.__e2Counted) return gl;
    gl.__e2Counted = true;
    const stats = {
      buffers: 0,
      bytes: 0,
      programs: 0,
      shaders: 0,
      textures: 0,
      draws: 0,
      renderer: '',
      textureEvents: [],
    };
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    stats.renderer = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    window.__e2GPU.push(stats);
    const objects = new WeakMap(),
      sizes = new WeakMap(),
      bound = new Map();
    const wrap = (name, observe) => {
      const fn = gl[name];
      gl[name] = function (...values) {
        const result = fn.apply(this, values);
        observe(values, result);
        return result;
      };
    };
    for (const [type, key] of [
      ['Buffer', 'buffers'],
      ['Program', 'programs'],
      ['Shader', 'shaders'],
      ['Texture', 'textures'],
    ]) {
      wrap(`create${type}`, (_, value) => {
        if (value) {
          objects.set(value, key);
          stats[key]++;
        }
      });
      wrap(`delete${type}`, ([value]) => {
        if (!value || !objects.has(value)) return;
        stats[key]--;
        if (key === 'buffers') stats.bytes -= sizes.get(value) ?? 0;
        objects.delete(value);
        sizes.delete(value);
      });
    }
    wrap('bindBuffer', ([target, buffer]) => bound.set(target, buffer ? new WeakRef(buffer) : null));
    wrap('bufferData', ([target, data]) => {
      const buffer = bound.get(target)?.deref();
      if (!buffer || !objects.has(buffer)) return;
      const bytes = typeof data === 'number' ? data : (data?.byteLength ?? 0);
      stats.bytes += bytes - (sizes.get(buffer) ?? 0);
      sizes.set(buffer, bytes);
    });
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
      wrap(name, () => stats.draws++);
    const textureSources = new WeakMap(),
      textureBindings = new Map();
    wrap('bindTexture', ([target, value]) => textureBindings.set(target, value ? new WeakRef(value) : null));
    const recordTexture = (values) => {
      const texture = textureBindings.get(values[0])?.deref(),
        url = values.at(-1)?.src;
      if (texture && typeof url === 'string' && textureSources.get(texture) !== url) {
        textureSources.set(texture, url);
        stats.textureEvents.push({ event: 'upload', url, time: performance.now() });
      }
    };
    wrap('texImage2D', recordTexture);
    wrap('texSubImage2D', recordTexture);
    wrap('deleteTexture', ([value]) => {
      const url = value ? textureSources.get(value) : null;
      if (url) stats.textureEvents.push({ event: 'delete', url, time: performance.now() });
    });
    return gl;
  };
}
