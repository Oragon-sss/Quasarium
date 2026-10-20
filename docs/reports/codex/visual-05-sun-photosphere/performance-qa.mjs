import { chromium, expect } from '@playwright/test';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpus } from 'node:os';

// External production-only probe: no instrumentation is shipped to visitors.
// Frame intervals are browser/renderer cadence, NOT GPU timestamp queries.
const baseURL = process.env.PERF_URL ?? 'http://127.0.0.1:4173';
const directory = 'docs/reports/codex/visual-05-sun-photosphere';
mkdirSync(directory, { recursive: true });
const browser = await chromium.connectOverCDP(process.env.PERF_CDP ?? 'http://127.0.0.1:9345');
const result = { measuredAt: new Date().toISOString(),
  sourceSHA: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  workingTreeDirty: !!execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim(),
  buildFiles: readdirSync('dist/assets').filter(name => /\.(js|css)$/.test(name)).sort().map(name => ({
    name, sha256: createHash('sha256').update(readFileSync(`dist/assets/${name}`)).digest('hex') })),
  browser: browser.version(), cpu: cpus()[0]?.model, baseURL,
  limitations: ['Local production HTTP, not hosted latency or field Web Vitals.',
    'Narrow DPR=3 viewport on desktop GPU is NOT a physical phone.',
    'WebGL wrappers add small unquantified overhead; no true GPU timing.',
    'Texture bytes are logical RGBA8+mip allocation estimates, not driver VRAM.',
    'CDP heap samples use forced GC for comparability, not normal visitor behavior.'],
  samples: [], cycles: [], errors: [] };

function installProbe() {
  const probe = window.__perfProbe = { draws: 0, triangles: 0, firstDrawMs: null,
    lastMapUploadMs: null, textures: new Map(), buffers: new Map(), programs: new Set(), renderer: '' };
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const gl = original.apply(this, args);
    if (!gl || !String(args[0]).startsWith('webgl') || gl.__profiled) return gl;
    gl.__profiled = true;
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    probe.renderer = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    const boundTextures = new Map(), boundBuffers = new Map();
    let active = gl.TEXTURE0;
    const wrap = (name, observe) => {
      const fn = gl[name];
      if (!fn) return;
      gl[name] = function (...values) { const value = fn.apply(this, values); observe(values, value); return value; };
    };
    wrap('activeTexture', ([unit]) => { active = unit; });
    wrap('bindTexture', ([target, texture]) => { boundTextures.set(`${active}:${target}`, texture); });
    wrap('createTexture', (_, texture) => { probe.textures.set(texture, { width: 0, height: 0, bytes: 0 }); });
    wrap('deleteTexture', ([texture]) => { probe.textures.delete(texture); });
    const allocation = (target, width, height, levels) => {
      const texture = boundTextures.get(`${active}:${target}`);
      if (!texture) return;
      let bytes = 0, w = width, h = height;
      for (let level = 0; level < levels; level++) { bytes += w * h * 4; w = Math.max(1, Math.floor(w / 2)); h = Math.max(1, Math.floor(h / 2)); }
      probe.textures.set(texture, { width, height, bytes });
    };
    wrap('texStorage2D', ([target, levels, , width, height]) => allocation(target, width, height, levels));
    wrap('texImage2D', values => {
      if (values[1] !== 0) return;
      const image = values.length === 6 ? values[5] : null;
      allocation(values[0], image?.width ?? values[3], image?.height ?? values[4], 1);
      if (image?.width >= 1024) probe.lastMapUploadMs = performance.now();
    });
    wrap('texSubImage2D', values => {
      if (values.some(value => value?.width >= 1024)) probe.lastMapUploadMs = performance.now();
    });
    wrap('generateMipmap', ([target]) => {
      const data = probe.textures.get(boundTextures.get(`${active}:${target}`));
      if (data) allocation(target, data.width, data.height, 1 + Math.floor(Math.log2(Math.max(data.width, data.height))));
    });
    wrap('createBuffer', (_, buffer) => { probe.buffers.set(buffer, 0); });
    wrap('bindBuffer', ([target, buffer]) => { boundBuffers.set(target, buffer); });
    wrap('bufferData', ([target, data]) => { const buffer = boundBuffers.get(target); if (buffer) probe.buffers.set(buffer, typeof data === 'number' ? data : data?.byteLength ?? 0); });
    wrap('deleteBuffer', ([buffer]) => { probe.buffers.delete(buffer); });
    wrap('createProgram', (_, program) => { probe.programs.add(program); });
    wrap('deleteProgram', ([program]) => { probe.programs.delete(program); });
    const draw = (mode, count, instances = 1) => {
      probe.firstDrawMs ??= performance.now();
      probe.draws++;
      probe.triangles += (mode === gl.TRIANGLES ? count / 3 : mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN ? Math.max(0, count - 2) : 0) * instances;
    };
    wrap('drawElements', ([mode, count]) => draw(mode, count));
    wrap('drawArrays', ([mode, , count]) => draw(mode, count));
    wrap('drawElementsInstanced', ([mode, count, , , instances]) => draw(mode, count, instances));
    wrap('drawArraysInstanced', ([mode, , count, instances]) => draw(mode, count, instances));
    return gl;
  };
  const vitals = window.__labVitals = { lcpMs: null, cls: 0, longTasks: [] };
  for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
    try { new PerformanceObserver(list => { for (const entry of list.getEntries()) {
      if (type === 'largest-contentful-paint') vitals.lcpMs = entry.startTime;
      if (type === 'layout-shift' && !entry.hadRecentInput) vitals.cls += entry.value;
      if (type === 'longtask') vitals.longTasks.push({ start: entry.startTime, duration: entry.duration });
    }}).observe({ type, buffered: true }); } catch { /* report null if unsupported */ }
  }
}

async function resources(page, client) {
  await client.send('HeapProfiler.collectGarbage');
  const heap = await client.send('Runtime.getHeapUsage');
  return page.evaluate(heapUsedBytes => {
    const p = window.__perfProbe;
    return { heapUsedBytes, textures: p.textures.size,
      textureRGBA8EstimateBytes: [...p.textures.values()].reduce((sum, data) => sum + data.bytes, 0),
      textureSizes: [...p.textures.values()].filter(data => data.width > 1).map(({ width, height }) => [width, height]),
      buffers: p.buffers.size, bufferBytes: [...p.buffers.values()].reduce((sum, bytes) => sum + bytes, 0), programs: p.programs.size };
  }, heap.usedSize);
}

async function frameWindow(page) {
  return page.evaluate(() => new Promise(resolve => {
    const p = window.__perfProbe, start = performance.now();
    const intervals = [], calls = [], triangles = [];
    let previous = null, oldDraws = p.draws, oldTriangles = p.triangles;
    function tick(now) {
      if (previous !== null) { intervals.push(now - previous); calls.push(p.draws - oldDraws); triangles.push(p.triangles - oldTriangles); }
      previous = now; oldDraws = p.draws; oldTriangles = p.triangles;
      if (now - start < 5000) return requestAnimationFrame(tick);
      const percentile = (values, q) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.ceil(values.length * q) - 1)];
      resolve({ frames: intervals.length, durationMs: now - start,
        cadenceFPS: 1000 * intervals.length / intervals.reduce((sum, value) => sum + value, 0),
        frameMsP50: percentile(intervals, .5), frameMsP95: percentile(intervals, .95),
        over33ms: intervals.filter(value => value > 33.4).length,
        callsP50: percentile(calls, .5), callsP95: percentile(calls, .95),
        trianglesP50: percentile(triangles, .5), trianglesP95: percentile(triangles, .95),
        zeroDrawCallbacks: calls.filter(value => value === 0).length });
    }
    requestAnimationFrame(tick);
  }));
}

const routes = ['/sun', '/earth/detail'];
try {
  for (const profile of [{ name: 'desktop', viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 },
    { name: 'narrow', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }]) {
    const context = await browser.newContext({ viewport: profile.viewport, deviceScaleFactor: profile.deviceScaleFactor, reducedMotion: 'no-preference' });
    await context.addInitScript(installProbe);
    const page = await context.newPage(), client = await context.newCDPSession(page);
    // Controller-level interception also disables HTTP cache; a separate CDP
    // session alone can be superseded by the controller's network session.
    await page.route('**/*', route => route.continue());
    await client.send('Network.enable'); await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    await client.send('Performance.enable');
    page.on('pageerror', error => result.errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') result.errors.push(message.text()); });
    let transferBytes = 0;
    client.on('Network.loadingFinished', event => { transferBytes += event.encodedDataLength; });
    for (const [index, route] of [...routes, '/sun'].entries()) {
      transferBytes = 0;
      const response = await page.goto(baseURL + route, { waitUntil: 'networkidle' });
      if (!response?.ok()) throw new Error('Production route failed: ' + route);
      await page.waitForFunction(() => window.__perfProbe?.draws > 0);
      await page.waitForTimeout(4000); // includes 3s AssetManager grace; measure steady state
      const before = await client.send('Performance.getMetrics');
      const frame = await frameWindow(page);
      const after = await client.send('Performance.getMetrics');
      const value = (metrics, name) => metrics.metrics.find(metric => metric.name === name)?.value ?? 0;
      const state = await resources(page, client);
      const environment = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        return { renderer: window.__perfProbe.renderer, firstDrawMs: window.__perfProbe.firstDrawMs,
          lastMapUploadMs: window.__perfProbe.lastMapUploadMs, labVitals: window.__labVitals,
          canvas: { cssWidth: canvas.clientWidth, cssHeight: canvas.clientHeight, width: canvas.width, height: canvas.height },
          devDiagnosticsPresent: !!canvas.dataset.diagnostics,
          overflow: document.documentElement.scrollWidth > innerWidth,
          resources: performance.getEntriesByType('resource').map(entry => ({ path: new URL(entry.name).pathname, bytes: entry.encodedBodySize, transferBytes: entry.transferSize, decodedBytes: entry.decodedBodySize, durationMs: entry.duration })),
          surfaceRequests: performance.getEntriesByType('resource').filter(entry => entry.name.includes('/surfaces/')).map(entry => ({ path: new URL(entry.name).pathname, bytes: entry.encodedBodySize, durationMs: entry.duration })) };
      });
      if (environment.devDiagnosticsPresent || environment.overflow) throw new Error('Not production or horizontal overflow');
      await expect(page.getByLabel('Стиль поверхности', { exact: true })).toHaveCount(0);
      await expect(page.getByText(/Пробный иллюстративный вид/)).toHaveCount(0);
      const sample = { profile: profile.name, deviceScaleFactor: profile.deviceScaleFactor, route, repeat: index >= routes.length,
        transferBytes, mainThreadTaskMs: 1000 * (value(after, 'TaskDuration') - value(before, 'TaskDuration')), ...frame, ...state, ...environment };
      result.samples.push(sample);
      if (index < routes.length) await page.screenshot({ path: `${directory}/perf-${profile.name}-${route.replaceAll('/', '-').replace(/^-|-$/g, '') || 'solar'}.png` });
      console.log(JSON.stringify({ profile: profile.name, route, fps: frame.cadenceFPS, p95: frame.frameMsP95, MiB: state.textureRGBA8EstimateBytes / 1048576 }));
    }
    if (profile.name === 'desktop') {
      await page.goto(baseURL + '/earth');
      await page.waitForTimeout(4500);
      // The persistent world lazily uploads a LOD's GPU buffers on first draw.
      // Keep the cold value, then warm the exact round trip before comparing.
      result.coldCycleStart = await resources(page, client);
      await page.getByRole('button', { name: 'Солнце', exact: true }).last().click();
      await page.waitForURL('**/sun');
      await page.waitForTimeout(4500);
      await page.getByRole('button', { name: 'Земля', exact: true }).last().click();
      await page.waitForURL('**/earth/detail');
      await page.getByRole('button', { name: 'Система Земля—Луна', exact: true }).click();
      await page.waitForURL('**/earth');
      await page.waitForTimeout(4500);
      await page.getByRole('button', { name: 'Луна', exact: true }).last().click();
      await page.waitForURL('**/earth/moon');
      await page.waitForTimeout(4500);
      await page.getByRole('button', { name: 'Назад', exact: true }).click();
      await page.waitForURL('**/earth');
      await page.waitForTimeout(4500);
      result.cycles.push({ count: 0, ...await resources(page, client) });
      for (let count = 1; count <= 20; count++) {
        await page.getByRole('button', { name: 'Солнце', exact: true }).last().click();
        await page.waitForURL('**/sun');
        await page.waitForTimeout(250);
        await page.getByRole('button', { name: 'Земля', exact: true }).last().click();
        await page.waitForURL('**/earth/detail');
        await page.getByRole('button', { name: 'Система Земля—Луна', exact: true }).click();
        await page.waitForURL('**/earth');
        await page.getByRole('button', { name: 'Луна', exact: true }).last().click();
        await page.waitForURL('**/earth/moon');
        await page.getByRole('button', { name: 'Назад', exact: true }).click();
        await page.waitForURL('**/earth');
        if (count % 5 === 0) {
          await page.waitForTimeout(4500);
          result.cycles.push({ count, ...await resources(page, client) });
        }
      }
      const first = result.cycles[0];
      if (result.cycles.some(sample => sample.textures > first.textures || sample.buffers !== first.buffers || sample.bufferBytes !== first.bufferBytes))
        throw new Error('Retained WebGL allocation growth');
      await expect(page.locator('canvas')).toBeVisible();
    }
    await context.close();
  }
} catch (error) {
  result.failure = error.message;
  throw error;
} finally {
  await browser.close();
  writeFileSync(`${directory}/measurements.json`, JSON.stringify(result, null, 2) + '\n');
}
if (result.errors.length) throw new Error(result.errors.join('\n'));
console.log(JSON.stringify({ samples: result.samples.length, cycles: result.cycles, errors: result.errors }, null, 2));
