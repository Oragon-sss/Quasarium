// Usage: node scripts/measure-interaction.mjs <baseUrl> <label>
// Same scripted session on two builds: idle overview, a 4 s drag, then
// hovering over the side panel. Reports rAF frame-interval percentiles and
// main-thread task time. Headless Chromium uses software WebGL, so absolute
// numbers are pessimistic; the comparison between builds is what matters.
import { chromium } from '@playwright/test';

const [base, label] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__quasariumQA?.useEngineStore.getState().hasRenderer, null, { timeout: 60000 });
await page.waitForTimeout(4000);

async function phase(name, action) {
  await page.evaluate(() => {
    window.__perf = { frames: [], last: performance.now(), stop: false, tasks: 0 };
    const obs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__perf.tasks += e.duration;
    });
    obs.observe({ entryTypes: ['longtask'] });
    window.__perf.obs = obs;
    const tick = (t) => {
      window.__perf.frames.push(t - window.__perf.last);
      window.__perf.last = t;
      if (!window.__perf.stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const started = Date.now();
  await action();
  const elapsed = Date.now() - started;
  const result = await page.evaluate(() => {
    window.__perf.stop = true;
    window.__perf.obs.disconnect();
    const f = window.__perf.frames.slice(2).sort((a, b) => a - b);
    const q = (p) => f[Math.min(f.length - 1, Math.floor(p * f.length))];
    return { frames: f.length, p50: q(0.5), p95: q(0.95), longTaskMs: window.__perf.tasks };
  });
  const heap = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0);
  console.log(
    JSON.stringify({
      label,
      phase: name,
      fps: +((result.frames / elapsed) * 1000).toFixed(1),
      p50: +result.p50.toFixed(1),
      p95: +result.p95.toFixed(1),
      longTaskMs: Math.round(result.longTaskMs),
      heapMB: +(heap / 1048576).toFixed(1),
    }),
  );
}

const canvas = await page.locator('canvas').boundingBox();
const cx = canvas.x + canvas.width / 2,
  cy = canvas.y + canvas.height / 2;

await phase('idle', () => page.waitForTimeout(4000));
await phase('drag', async () => {
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 0; i < 160; i++) {
    await page.mouse.move(cx + 200 * Math.sin(i / 12), cy + 60 * Math.cos(i / 9));
    await page.waitForTimeout(25);
  }
  await page.mouse.up();
});
const names = ['Меркурий', 'Венера', 'Земля', 'Марс', 'Юпитер', 'Сатурн', 'Уран', 'Нептун', 'Плутон', 'Церера'];
await phase('hover-panel', async () => {
  const nav = page.getByRole('navigation', { name: 'Навигация по объектам' });
  for (let round = 0; round < 3; round++)
    for (const name of names) {
      await nav.getByRole('button', { name, exact: true }).first().hover();
      await page.waitForTimeout(120);
    }
});
await browser.close();
