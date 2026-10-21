// External production QA. Never imported by the application.
import { chromium, expect } from '@playwright/test';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, createWriteStream } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const mode = process.env.P0_MODE ?? 'gpu';
const cycles = Number(process.env.P0_CYCLES ?? 100);
if (!['gpu', 'native', 'recovery'].includes(mode) || !Number.isInteger(cycles) || cycles < 20 || cycles > 300)
  throw new Error('Invalid mode/count');
const directory = 'docs/reports/codex/p0-01-stability';
mkdirSync(directory, { recursive: true });
mkdirSync('.sites-runtime/p0-heaps', { recursive: true });
const bodies = readdirSync('src/data/bodies').filter(name => name.endsWith('.json'))
  .map(name => JSON.parse(readFileSync(`src/data/bodies/${name}`, 'utf8')));
const planets = bodies.filter(body => body.kind === 'planet').sort((a,b) => a.orbit.semiMajorAxisKm - b.orbit.semiMajorAxisKm);
const journey = [bodies.find(body => body.id === 'sun'), ...planets.flatMap(planet => [planet,
  ...bodies.filter(body => body.parentId === planet.id)])].map(body => ({ name: body.names.ru,
  path: body.id === 'sun' ? '/sun' : body.kind === 'planet' ? `/${body.id}/detail` : `/${body.parentId}/${body.id}` }));
if (journey.length !== 26) throw new Error('Update the explicit test scope if the catalogue changes');

// WeakMaps do not keep native WebGL objects alive. No renderer objects are exposed.
function probe() {
  window.__p0 = { contexts: [] };
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const gl = original.apply(this, args);
    if (!gl || !String(args[0]).startsWith('webgl') || gl.__p0) return gl;
    gl.__p0 = true;
    const stats = { draws: 0, epoch: 0, buffers: 0, bytes: 0, programs: 0, shaders: 0, textures: 0,
      creates: {}, deletes: {}, lost: 0, restored: 0, renderer: '' };
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    stats.renderer = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    window.__p0.contexts.push(stats);
    let objects = new WeakMap(), sizes = new WeakMap();
    const bound = new Map();
    const wrap = (name, observe) => {
      const original = gl[name];
      gl[name] = function (...values) { const result = original.apply(this, values); observe(values, result); return result; };
    };
    for (const [type, key] of [['Buffer','buffers'],['Program','programs'],['Shader','shaders'],['Texture','textures']]) {
      wrap(`create${type}`, (_, value) => { if (!value) return; objects.set(value, key); stats[key]++;
        stats.creates[key] = (stats.creates[key] ?? 0) + 1; });
      wrap(`delete${type}`, ([value]) => { if (!value || !objects.has(value)) return;
        stats[key]--; stats.deletes[key] = (stats.deletes[key] ?? 0) + 1;
        if (key === 'buffers') stats.bytes -= sizes.get(value) ?? 0;
        objects.delete(value); sizes.delete(value); });
    }
    wrap('bindBuffer', ([target, buffer]) => { bound.set(target, buffer ? new WeakRef(buffer) : null); });
    wrap('bufferData', ([target, data]) => {
      const buffer = bound.get(target)?.deref();
      if (!buffer || !objects.has(buffer)) return;
      const bytes = typeof data === 'number' ? data : data?.byteLength ?? 0;
      stats.bytes += bytes - (sizes.get(buffer) ?? 0); sizes.set(buffer, bytes);
    });
    for (const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
      wrap(name, () => { stats.draws++; });
    this.addEventListener('webglcontextlost', () => { stats.lost++; });
    this.addEventListener('webglcontextrestored', () => {
      // Loss invalidates objects without delete calls. Start a new counted epoch,
      // preserving create/delete totals and event history, not mislabelling it a leak.
      stats.restored++; stats.epoch++; objects = new WeakMap(); sizes = new WeakMap(); bound.clear();
      for (const key of ['buffers','bytes','programs','shaders','textures']) stats[key] = 0;
    }, true); // Reset before Three's bubbling restore handler rebuilds the GPU state.
    return gl;
  };
}

const browser = await chromium.connectOverCDP(process.env.P0_CDP ?? 'http://127.0.0.1:9347');
const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: 'no-preference' });
if (mode !== 'native') await context.addInitScript(probe);
const page = await context.newPage(), client = await context.newCDPSession(page);
page.setDefaultTimeout(15000);
page.setDefaultNavigationTimeout(30000);
const result = { startedAt: new Date().toISOString(), mode, cycles, journey,
  runnerSHA256: createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex'),
  sourceSHA: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  dirty: !!execFileSync('git', ['status','--porcelain'], { encoding: 'utf8' }).trim(), browser: browser.version(),
  buildFiles: readdirSync('dist/assets').filter(name => /\.(js|css)$/.test(name)).map(name => ({name,
    sha256: createHash('sha256').update(readFileSync(`dist/assets/${name}`)).digest('hex')})),
  method: { input: 'Programmatic DOM button activation invokes normal application handlers; not a manual usability test.',
    gpuProbe: mode !== 'native', weakResourceKeys: true, forcedGC: true,
    waitBetweenSelectionsMs: 100, viewport: [1440,960],
    limits: 'Desktop only, Playwright/CDP attached; counts are not driver VRAM. No claim about all engines/devices.' },
  samples: [], idle: [], recovery: [], errors: [] };
page.on('pageerror', error => result.errors.push(error.message));
async function sample(label) {
  await page.waitForTimeout(4500);
  await client.send('HeapProfiler.collectGarbage');
  const heap = await client.send('Runtime.getHeapUsage'), dom = await client.send('Memory.getDOMCounters');
  const state = await page.evaluate(() => ({ contexts: window.__p0?.contexts ?? null,
    history: history.length, resources: performance.getEntriesByType('resource').length,
    overflow: document.documentElement.scrollWidth > innerWidth,
    dev: !!window.__quasariumQA || !!document.querySelector('canvas')?.dataset.diagnostics }));
  const value = { label, heap, dom, ...state }; console.log(JSON.stringify(value)); return value;
}
async function tour(wait = 100) {
  for (const {name,path} of journey) {
    await page.evaluate(name => {
      const button = [...document.querySelectorAll('nav button')].find(button => button.textContent.trim() === name);
      if (!button) throw new Error(`Missing body: ${name}`); button.click();
    }, name);
    await page.waitForURL('**'+path); await page.waitForTimeout(wait);
  }
  await page.getByRole('button', {name:'Ко всей системе', exact:true}).click();
  await page.waitForURL('http://127.0.0.1:4173/'); await page.waitForTimeout(wait);
}
async function snapshot(label) {
  const stream = createWriteStream(`.sites-runtime/p0-heaps/${mode}-${label}.heapsnapshot`);
  const listener = ({chunk}) => stream.write(chunk);
  client.on('HeapProfiler.addHeapSnapshotChunk', listener);
  try { await client.send('HeapProfiler.takeHeapSnapshot', {reportProgress:false}); }
  finally { client.off('HeapProfiler.addHeapSnapshotChunk',listener); await new Promise(resolve => stream.end(resolve)); }
}
try {
  await page.goto('http://127.0.0.1:4173/', {waitUntil:'networkidle'});
  await expect(page.locator('canvas')).toBeVisible();
  result.cold = await sample('cold');
  if (mode === 'recovery') {
    await page.getByRole('navigation', {name:'Навигация по объектам'}).getByRole('button', {name:'Земля',exact:true}).click();
    await page.waitForTimeout(5000);
    for (let i=0;i<5;i++) {
      await page.locator('canvas').evaluate(canvas => {
        const gl = canvas.getContext('webgl2'), extension = gl.getExtension('WEBGL_lose_context');
        if (!extension) throw new Error('Context extension unavailable');
        canvas.__restore = () => extension.restoreContext(); extension.loseContext();
      });
      await expect(page.getByRole('alert')).toContainText('Графический контекст потерян');
      await page.getByRole('navigation', {name:'Навигация по объектам'}).getByRole('button', {name:i%2?'Земля':'Титан',exact:true}).click();
      await page.waitForTimeout(1000);
      const drawsBefore = await page.evaluate(() => Math.max(...window.__p0.contexts.map(s=>s.draws)));
      await page.locator('canvas').evaluate(canvas => canvas.__restore());
      await expect(page.getByRole('alert')).toHaveCount(0);
      await page.waitForFunction(before => window.__p0.contexts.some(s => s.draws>before && s.restored>0), drawsBefore);
      await page.waitForTimeout(6000);
      result.recovery.push(await sample(i+1));
    }
  } else {
    await tour(4000); result.slowWarm = await sample('slow-warm');
    for (let i=0;i<5;i++) await tour();
    result.samples.push(await sample(0));
    if (mode === 'native') await snapshot('start');
    for (let i=1;i<=cycles;i++) {
      await tour();
      if (i%10===0 || i===cycles) result.samples.push(await sample(i));
    }
    if (mode === 'native') await snapshot('end');
    for (let i=1;i<=3;i++) { await page.waitForTimeout(15000); result.idle.push(await sample(`idle-${i*15}`)); }
    if (mode === 'gpu') {
      const signature = sample => sample.contexts.filter(s => s.draws>0).map(({buffers,bytes,programs,shaders,textures}) => ({buffers,bytes,programs,shaders,textures}));
      const first = JSON.stringify(signature(result.samples[0]));
      if (result.samples.some(value => JSON.stringify(signature(value))!==first)) throw new Error('Live GPU-resource growth after exact-path warmup');
    }
  }
  if (result.errors.length) throw new Error(result.errors.join('\n'));
  if ([...result.samples,...result.idle,...result.recovery].some(s => s.dev || s.overflow)) throw new Error('Not production or overflow');
} catch (error) { result.failure = error.message; throw error; }
finally {
  result.endedAt = new Date().toISOString();
  writeFileSync(`${directory}/${mode}.json`, JSON.stringify(result,null,2)+'\n');
  await context.close(); await browser.close();
}
