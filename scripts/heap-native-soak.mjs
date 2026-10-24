// Minimal CDP control: no Playwright, UtilityScript, Network domain, or WebGL probe.
import { mkdirSync, writeFileSync, createWriteStream, readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

if (typeof WebSocket === 'undefined') throw new Error('This standalone diagnostic requires Node.js 22+ with native WebSocket');

const label = process.env.HEAP_LABEL ?? 'native-300';
const catalogue = process.env.HEAP_SCOPE === 'catalogue';
const lateWindow = process.env.HEAP_PHASE === 'late';
if (process.env.HEAP_PHASE && !['late', 'baseline'].includes(process.env.HEAP_PHASE)) throw new Error('Invalid HEAP_PHASE');
if (lateWindow && !catalogue) throw new Error('Late window requires catalogue scope');
if (process.env.HEAP_SCOPE && !['catalogue', 'earth-moon'].includes(process.env.HEAP_SCOPE)) throw new Error('Invalid HEAP_SCOPE');
const count = Number(process.env.HEAP_CYCLES ?? 300);
const inputDelayMs = Number(process.env.HEAP_INPUT_DELAY_MS ?? 350);
const snapshots = process.env.HEAP_SNAPSHOTS !== '0';
const snapshotCycles = (process.env.HEAP_SNAPSHOT_CYCLES ?? `120,${count}`).split(',').map(Number);
if (!/^[a-zA-Z0-9_-]+$/.test(label)) throw new Error('Invalid HEAP_LABEL');
if (!Number.isInteger(count) || count < 20 || count > 1000 || count % 20 !== 0) throw new Error('Invalid HEAP_CYCLES');
if (!Number.isInteger(inputDelayMs) || inputDelayMs < 0 || inputDelayMs > 2000) throw new Error('Invalid HEAP_INPUT_DELAY_MS');
if (snapshots && snapshotCycles.some(value => !Number.isInteger(value) || value < 0 || value > count || (value !== 10 && value % 20 !== 0))) throw new Error('Invalid HEAP_SNAPSHOT_CYCLES');
const directory = lateWindow ? 'docs/reports/codex/p0-03-late-memory' : catalogue ? 'docs/reports/codex/p0-02-lod-bound' : 'docs/reports/codex/stage-05-native-heap';
const privateDirectory = '.sites-runtime/heap';
const bodies = readdirSync('src/data/bodies').filter(name => name.endsWith('.json'))
  .map(name => JSON.parse(readFileSync(`src/data/bodies/${name}`, 'utf8')));
const planets = bodies.filter(body => body.kind === 'planet').sort((a, b) => a.orbit.semiMajorAxisKm - b.orbit.semiMajorAxisKm);
const journey = [bodies.find(body => body.id === 'sun'), ...planets.flatMap(planet => [planet,
  ...bodies.filter(body => body.parentId === planet.id)])].map(body => ({ name: body.names.ru,
  path: body.id === 'sun' ? '/sun' : body.kind === 'planet' ? `/${body.id}/detail` : `/${body.parentId}/${body.id}` }));
if (catalogue && journey.length !== 26) throw new Error('Review catalogue scope before running');
mkdirSync(directory, { recursive: true }); mkdirSync(privateDirectory, { recursive: true });
const version = await (await fetch('http://127.0.0.1:9339/json/version')).json();
const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
let nextId = 0, sessionId, browserContextId, snapshotStream;
const pending = new Map(), enabledDomains = new Set();
const result = { label, count, snapshots, snapshotCycles: snapshots ? snapshotCycles : [],
  scope: catalogue ? 'catalogue' : 'earth-moon', journey: catalogue ? journey : undefined,
  runnerSHA256: createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex'),
  buildFiles: readdirSync('dist/assets').filter(name => /\.(js|css)$/.test(name)).map(name => ({ name,
    sha256: createHash('sha256').update(readFileSync(`dist/assets/${name}`)).digest('hex') })),
  sourceSHA: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  browser: version.Browser, startedAt: new Date().toISOString(),
  method: { viewport: { width: 1440, height: 960 }, cache: 'normal HTTP cache', forcedGC: true,
    cleanupWaitMs: 4500, inputDelayMs, reducedMotion: 'no-preference',
    input: catalogue ? 'Runtime DOM activation of normal navigation handlers; not manual UX' : 'CDP Input mouse events at measured button coordinates',
    instrumentation: 'No Playwright/UtilityScript, no Network domain, no PerformanceObserver/WebGL wrapper; CDP Runtime/Page/HeapProfiler remain attached' },
  samples: [], idle: [], teardown: [], errors: [] };
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id); clearTimeout(request.timer);
    if (message.error) request.reject(new Error(`${request.method}: ${message.error.message}`)); else request.resolve(message.result);
  } else if (message.sessionId === sessionId) {
    if (message.method === 'Runtime.exceptionThrown') result.errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    if (message.method === 'HeapProfiler.addHeapSnapshotChunk') snapshotStream?.write(message.params.chunk);
  }
});
socket.addEventListener('close', () => {
  for (const request of pending.values()) { clearTimeout(request.timer); request.reject(new Error('CDP connection closed')); }
  pending.clear();
});
function send(method, params = {}, target = sessionId) {
  const id = ++nextId;
  if (method.endsWith('.enable')) enabledDomains.add(method.split('.')[0]);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 60000);
    pending.set(id, { resolve, reject, timer, method });
    socket.send(JSON.stringify({ id, method, params, ...(target ? { sessionId: target } : {}) }));
  });
}
async function evaluate(expression) {
  const data = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (data.exceptionDetails) throw new Error(data.exceptionDetails.text);
  return data.result.value;
}
async function waitRoute(path) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      const history = await send('Page.getNavigationHistory');
      if (new URL(history.entries[history.currentIndex].url).pathname === path) return;
    } catch (error) {
      // The initial navigation can briefly switch renderer processes.
      if (!error.message.includes('Not attached to an active page')) throw error;
    }
    await delay(100);
  }
  throw new Error(`Route did not reach ${path}`);
}
async function buttonPosition(name) {
  const position = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(name)}); if (!b || b.disabled) return null; const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
  if (!position) throw new Error(`Button unavailable: ${name}`);
  return position;
}
async function click(position, route) {
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, ...position, ...(type === 'mouseMoved' ? {} : { button: 'left', clickCount: 1 }) });
  }
  await waitRoute(route);
  // Allow the UI to commit; this is rapid navigation, not full camera settlement.
  // The 4.5-second sample wait covers transition and resource cleanup.
  await delay(inputDelayMs);
}
async function sample(cycles) {
  await delay(4500);
  await send('HeapProfiler.collectGarbage');
  const value = { cycles, ...await send('Runtime.getHeapUsage'), ...await send('Memory.getDOMCounters'),
    ...await evaluate(`({ historyEntries: history.length, resourceEntries: performance.getEntriesByType('resource').length, probePresent: !!window.__perfProbe, devDiagnosticsPresent: !!document.querySelector('canvas')?.dataset.diagnostics })`) };
  result.samples.push(value); console.log(JSON.stringify(value));
  if (snapshots && snapshotCycles.includes(cycles)) await snapshot(cycles);
}
async function snapshot(labelSuffix) {
    snapshotStream = createWriteStream(`${privateDirectory}/${label}-${labelSuffix}.heapsnapshot`);
    const stream = snapshotStream;
    try { await send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); }
    finally { snapshotStream = undefined; await new Promise(resolve => stream.end(resolve)); }
}
async function catalogueTour(waitMs = inputDelayMs) {
  for (const { name, path } of [...journey, { name: 'Ко всей системе', path: '/' }]) {
    await evaluate(`(() => { const name=${JSON.stringify(name)}; const scope=name==='Ко всей системе' ? document : document.querySelector('nav[aria-label="Навигация по объектам"]'); const button=[...scope.querySelectorAll('button')].find(b=>b.textContent.trim()===name); if(!button || button.disabled) throw Error('Missing navigation: '+name); button.click(); return true; })()`);
    await waitRoute(path);
    await delay(waitMs);
  }
}
try {
  ({ browserContextId } = await send('Target.createBrowserContext'));
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  for (const domain of ['Page', 'Runtime', 'HeapProfiler']) await send(`${domain}.enable`);
  await send('Page.navigate', { url: `http://127.0.0.1:4173/${catalogue ? '' : 'earth'}` });
  await waitRoute(catalogue ? '/' : '/earth'); await delay(1500);
  if (!await evaluate(`!!document.querySelector('canvas')?.width`)) throw new Error('Canvas unavailable');
  await sample(catalogue ? -1 : 0);
  if (catalogue) {
    await catalogueTour(4000);
    for (let i = 0; i < 5; i++) await catalogueTour();
    await sample(0);
    for (let cycles = 1; cycles <= count; cycles++) {
      await catalogueTour();
      if (cycles === 10 || cycles % 20 === 0) await sample(cycles);
    }
  } else {
    const moon = await buttonPosition('Луна');
    await click(moon, '/earth/moon');
    const back = await buttonPosition('Назад');
    await click(back, '/earth');
    for (let cycles = 2; cycles <= count; cycles++) {
      await click(moon, '/earth/moon'); await click(back, '/earth');
      if (cycles === 10 || cycles % 20 === 0) await sample(cycles);
    }
  }
  for (let seconds = 15; seconds <= 45; seconds += 15) {
    await delay(15000); await send('HeapProfiler.collectGarbage');
    result.idle.push({ seconds, ...await send('Runtime.getHeapUsage'), ...await send('Memory.getDOMCounters') });
  }
  if (lateWindow) {
    // A full document exit, not a pretend React unmount. No renderer references
    // or remote object handles are retained by this diagnostic.
    await send('Page.navigate', { url: 'about:blank' });
    for (const seconds of [5, 15]) {
      await delay(seconds === 5 ? 5000 : 10000);
      await send('HeapProfiler.collectGarbage');
      const value = { seconds, ...await send('Runtime.getHeapUsage'), ...await send('Memory.getDOMCounters'),
        url: await evaluate('location.href') };
      if (value.url !== 'about:blank') throw new Error('Document exit failed');
      result.teardown.push(value); console.log(JSON.stringify({ teardown: value }));
    }
    if (snapshots) await snapshot('blank');
  }
  if (result.errors.length) throw new Error(result.errors.join('\n'));
} catch (error) { result.failure = error.message; throw error; }
finally {
  result.enabledDomains = [...enabledDomains]; result.finishedAt = new Date().toISOString();
  if (browserContextId) await send('Target.disposeBrowserContext', { browserContextId }, null).catch(error => { result.cleanupError = error.message; });
  socket.close(); writeFileSync(`${directory}/${label}.json`, JSON.stringify(result, null, 2) + '\n');
}
console.log(JSON.stringify({ label, samples: result.samples.length, idle: result.idle, errors: result.errors }, null, 2));
