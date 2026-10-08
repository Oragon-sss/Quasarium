import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync, createWriteStream } from 'node:fs';
import { execFileSync } from 'node:child_process';

const label = process.env.HEAP_LABEL ?? 'minimal-120';
const count = Number(process.env.HEAP_CYCLES ?? 120);
const snapshots = process.env.HEAP_SNAPSHOTS !== '0';
const snapshotCycles = (process.env.HEAP_SNAPSHOT_CYCLES ?? `20,${count}`).split(',').map(Number);
if (!/^[a-zA-Z0-9_-]+$/.test(label)) throw new Error('HEAP_LABEL must be a filename-safe label');
if (!Number.isInteger(count) || count < 20 || count > 1000 || count % 20 !== 0) throw new Error('HEAP_CYCLES must be a multiple of 20 between 20 and 1000');
if (snapshotCycles.some(value => !Number.isInteger(value) || value < 0 || value > count || (value !== 10 && value % 20 !== 0))) throw new Error('Snapshot cycles must correspond to sampled checkpoints');
const directory = 'docs/reports/codex/stage-05-heap';
const privateDirectory = '.sites-runtime/heap';
mkdirSync(directory, { recursive: true }); mkdirSync(privateDirectory, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9338');
const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: 'no-preference' });
const page = await context.newPage(), client = await context.newCDPSession(page);
const result = { label, count, snapshots, snapshotCycles: snapshots ? snapshotCycles : [],
  sourceSHA: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  startedAt: new Date().toISOString(), browser: browser.version(),
  method: { url: 'http://127.0.0.1:4173/earth', viewport: { width: 1440, height: 960 },
    reducedMotion: 'no-preference', cache: 'normal HTTP cache', forcedGC: true, cleanupWaitMs: 4500,
    instrumentation: 'CDP heap/DOM sampling only; no WebGL wrapper or PerformanceObserver' },
  samples: [], idle: [], errors: [] };
page.on('pageerror', error => result.errors.push(error.message));
await client.send('HeapProfiler.enable');

async function sample(cycles) {
  await page.waitForTimeout(4500);
  await client.send('HeapProfiler.collectGarbage');
  const heap = await client.send('Runtime.getHeapUsage');
  const dom = await client.send('Memory.getDOMCounters');
  const data = await page.evaluate(() => ({ historyEntries: history.length,
    resourceEntries: performance.getEntriesByType('resource').length,
    probePresent: !!window.__perfProbe, devDiagnosticsPresent: !!document.querySelector('canvas')?.dataset.diagnostics }));
  const value = { cycles, ...heap, ...dom, ...data };
  result.samples.push(value); console.log(JSON.stringify(value));
  if (snapshots && snapshotCycles.includes(cycles)) {
    const stream = createWriteStream(`${privateDirectory}/${label}-${cycles}.heapsnapshot`);
    const listener = ({ chunk }) => stream.write(chunk);
    client.on('HeapProfiler.addHeapSnapshotChunk', listener);
    try { await client.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); }
    finally { client.off('HeapProfiler.addHeapSnapshotChunk', listener); await new Promise(resolve => stream.end(resolve)); }
  }
}

try {
  const response = await page.goto('http://127.0.0.1:4173/earth', { waitUntil: 'networkidle' });
  if (!response?.ok()) throw new Error('Production preview unavailable');
  await expect(page.locator('canvas')).toBeVisible();
  await sample(0);
  for (let cycles = 1; cycles <= count; cycles++) {
    await page.getByRole('button', { name: 'Луна', exact: true }).click();
    await page.waitForURL('**/earth/moon');
    await page.getByRole('button', { name: 'Назад', exact: true }).click();
    await page.waitForURL('**/earth');
    if (cycles === 10 || cycles % 20 === 0) await sample(cycles);
  }
  // Keep the same mounted scene but stop navigating: distinguish persistent
  // retention from delayed cleanup and the cost of recording history.
  for (let seconds = 15; seconds <= 45; seconds += 15) {
    await page.waitForTimeout(15000);
    await client.send('HeapProfiler.collectGarbage');
    result.idle.push({ seconds, ...await client.send('Runtime.getHeapUsage'), ...await client.send('Memory.getDOMCounters') });
  }
} catch (error) { result.failure = error.message; throw error; }
finally {
  await context.close(); await browser.close();
  writeFileSync(`${directory}/${label}.json`, JSON.stringify(result, null, 2) + '\n');
}
if (result.errors.length) throw new Error(result.errors.join('\n'));
console.log(JSON.stringify({ label, samples: result.samples.length, idle: result.idle, errors: result.errors }, null, 2));
