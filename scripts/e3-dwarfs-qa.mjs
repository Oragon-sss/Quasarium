// External production qualification. Never bundled or injected into the app source.
import { chromium, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const directory = 'docs/reports/codex/e3-dwarf-systems';
mkdirSync(directory, { recursive: true });
const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const bodies = readdirSync('src/data/bodies')
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(readFileSync(`src/data/bodies/${file}`, 'utf8')));
const journey = [
  bodies.find((body) => body.id === 'sun'),
  ...bodies
    .filter((body) => body.kind === 'planet' || body.kind === 'dwarf_planet')
    .sort((a, b) => a.orbit.semiMajorAxisKm - b.orbit.semiMajorAxisKm)
    .flatMap((planet) => [planet, ...bodies.filter((body) => body.parentId === planet.id)]),
];
if (journey.length !== 40) throw new Error('Update explicit qualification scope');
function gpuProbe() {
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
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge',
  headless: true,
});
const result = {
  method:
    'Production build, actual browser rendering; automated input, not owner acceptance. Weak resource keys; counts are not driver VRAM. Desktop soak, mobile viewport only.',
  startedAt: new Date().toISOString(),
  browser: browser.version(),
  journey: journey.map((body) => ({ id: body.id, name: body.names.ru })),
  runnerSHA256: hash('scripts/e3-dwarfs-qa.mjs'),
  buildFiles: readdirSync('dist/assets')
    .filter((name) => /\.(js|css)$/u.test(name))
    .map((name) => ({ name, sha256: hash(`dist/assets/${name}`) })),
  captures: [],
  fps: [],
  warmupFPS: [],
  resources: [],
  errors: [],
};
const scenes = [
  ['overview', '/'],
  ['ceres', '/ceres/detail'],
  ['pluto', '/pluto/detail'],
  ['eris', '/eris/detail'],
  ['haumea', '/haumea/detail'],
  ['makemake', '/makemake/detail'],
  ...bodies
    .filter((body) => ['pluto', 'eris', 'haumea', 'makemake'].includes(body.parentId))
    .map((body) => [body.id, `/${body.parentId}/${body.id}`]),
  ['jupiter', '/jupiter/detail'],
  ['neptune', '/neptune/detail'],
  ['saturn', '/saturn/detail'],
  ['uranus', '/uranus/detail'],
  ['earth', '/earth/detail'],
  ['moon', '/earth/moon'],
  ['sun', '/sun'],
];
const fpsJourney = ['Плутон', 'Хаумеа', 'Эрида', 'Макемаке', 'Церера', 'Земля', 'Солнце'];
async function select(page, name, wait = 100) {
  await page
    .getByRole('navigation', { name: 'Навигация по объектам' })
    .getByRole('button', { name, exact: true })
    .click();
  await page.waitForTimeout(wait);
}
async function measureFPS(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        let count = 0,
          first = 0;
        const tick = (now) => {
          if (!first) first = now;
          count++;
          if (now - first < 2000) requestAnimationFrame(tick);
          else
            resolve({
              frames: count - 1,
              elapsedMs: now - first,
              fps: ((count - 1) * 1000) / (now - first),
            });
        };
        requestAnimationFrame(tick);
      }),
  );
}
try {
  for (const [kind, viewport] of [
    ['desktop', { width: 1600, height: 1000 }],
    ['mobile', { width: 393, height: 851 }],
  ]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', (error) => result.errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && /shader|WebGL|compile/iu.test(message.text()))
        result.errors.push(message.text());
    });
    for (const [name, path] of scenes) {
      await page.goto(`http://127.0.0.1:4173${path}`);
      await expect(page.locator('canvas')).toBeVisible();
      await page.waitForTimeout(name === 'earth' ? 5000 : 1800);
      const state = await page.evaluate(() => ({
        dev: !!window.__quasariumQA || !!document.querySelector('canvas')?.dataset.diagnostics,
        overflow: document.documentElement.scrollWidth > innerWidth,
      }));
      if (state.dev || state.overflow) throw new Error(`Not production or overflow: ${kind}/${name}`);
      const file = `${kind}-${name}.png`;
      await page.screenshot({ path: `${directory}/${file}` });
      result.captures.push({ file, sha256: hash(`${directory}/${file}`) });
      if (name === 'overview') {
        await page.locator('.app-layers summary').click();
        await page.getByRole('checkbox', { name: 'Пояс астероидов', exact: true }).uncheck();
        await page.locator('.app-layers summary').click();
        const off = `${kind}-belt-off.png`;
        await page.screenshot({ path: `${directory}/${off}` });
        result.captures.push({ file: off, sha256: hash(`${directory}/${off}`) });
      }
      if (['jupiter', 'neptune'].includes(name)) {
        await page.getByRole('checkbox', { name: 'Учебный свет', exact: true }).uncheck();
        const night = `${kind}-${name}-sunlight.png`;
        await page.screenshot({ path: `${directory}/${night}` });
        result.captures.push({ file: night, sha256: hash(`${directory}/${night}`) });
      }
    }
    await context.close();
  }
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'no-preference',
  });
  await context.addInitScript(gpuProbe);
  const page = await context.newPage();
  page.on('pageerror', (error) => result.errors.push(error.message));
  await page.goto('http://127.0.0.1:4173/');
  await page.getByRole('button', { name: 'Пауза орбит', exact: true }).click();
  const normalizeAt = async (name) => {
    // A culled mesh need not upload its replacement low tier to WebGL. Render the
    // low-detail overview first, then the same terminal view, past the lease grace.
    await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
    await page.waitForTimeout(6000);
    await select(page, name, 6000);
  };
  const snapshot = async (label) => {
    // AssetManager releases unused texture tiers after a 3000 ms grace period.
    // Measure past two grace periods instead of comparing transient retained tiers.
    await page.waitForTimeout(6000);
    const state = await page.evaluate(() => ({
      label: '',
      route: location.pathname,
      textureEvents: window.__e2GPU.flatMap((value) => value.textureEvents),
      gpu: window.__e2GPU
        .filter((value) => value.draws > 0)
        .map(({ buffers, bytes, programs, shaders, textures, renderer }) => ({
          buffers,
          bytes,
          programs,
          shaders,
          textures,
          renderer,
        })),
    }));
    state.label = label;
    result.resources.push(state);
    console.log(JSON.stringify(state));
  };
  await snapshot('cold');
  for (const body of journey) await select(page, body.names.ru, 1800);
  for (let i = 0; i < 5; i++) for (const body of journey) await select(page, body.names.ru);
  await snapshot('before-slow-path-warmup');
  // Compare matching terminal views: detail LOD may allocate/dispose different live resources.
  // Prewarm both normalizations as well as the FPS path: overview -> terminal
  // can lazily upload a medium sphere LOD that detail-only tours never draw.
  for (let i = 0; i < 3; i++) {
    await normalizeAt(journey.at(-1).names.ru);
    await snapshot(i === 0 ? 'terminal-prewarm' : `terminal-baseline-${i}`);
    for (const name of fpsJourney) {
      await select(page, name, 2000);
      result.warmupFPS.push({ round: i + 1, name, ...(await measureFPS(page)) });
    }
    await normalizeAt('Солнце');
    await snapshot(i === 0 ? 'sun-prewarm' : `sun-baseline-${i}`);
    for (const body of journey) await select(page, body.names.ru);
  }
  const sunSignature = JSON.stringify(
    result.resources.find((sample) => sample.label === 'sun-baseline-1').gpu,
  );
  if (JSON.stringify(result.resources.at(-1).gpu) !== sunSignature)
    throw new Error('Live GPU resources grew between repeated Sun baselines');
  const terminalBaselines = result.resources.filter((sample) => sample.label.startsWith('terminal-baseline-'));
  if (JSON.stringify(terminalBaselines[0].gpu) !== JSON.stringify(terminalBaselines[1].gpu))
    throw new Error('Live GPU resources changed between repeated terminal baselines');
  await normalizeAt(journey.at(-1).names.ru);
  await snapshot('warm-0');
  for (let i = 1; i <= 20; i++) {
    for (const body of journey) await select(page, body.names.ru);
    if (i === 10 || i === 20) {
      await normalizeAt(journey.at(-1).names.ru);
      await snapshot(`warm-${i}`);
    }
  }
  const signature = JSON.stringify(result.resources.find((sample) => sample.label === 'warm-0').gpu);
  if (
    result.resources
      .filter((sample) => sample.label.startsWith('warm-'))
      .some((sample) => JSON.stringify(sample.gpu) !== signature)
  )
    throw new Error('Live GPU resources grew after warm-up');
  for (const name of fpsJourney) {
    await select(page, name, 2000);
    const timing = await measureFPS(page);
    result.fps.push({ name, ...timing });
  }
  await normalizeAt('Солнце');
  await snapshot('post-fps');
  if (JSON.stringify(result.resources.at(-1).gpu) !== sunSignature)
    throw new Error('Live GPU resources grew on the warmed FPS path');
  await page.locator('.app-layers summary').click();
  await page.getByRole('checkbox', { name: 'Пояс астероидов', exact: true }).uncheck();
  await page.getByRole('checkbox', { name: 'Кольца', exact: true }).uncheck();
  await snapshot('hidden');
  if (JSON.stringify(result.resources.at(-1).gpu) !== sunSignature)
    throw new Error('Hiding layers changed retained GPU resources');
  await page.getByRole('checkbox', { name: 'Пояс астероидов', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Кольца', exact: true }).check();
  await snapshot('shown');
  if (JSON.stringify(result.resources.at(-1).gpu) !== sunSignature)
    throw new Error('Visibility toggles changed retained GPU resources');
  for (const body of journey) await select(page, body.names.ru);
  await normalizeAt(journey.at(-1).names.ru);
  await snapshot('return-to-warm');
  if (JSON.stringify(result.resources.at(-1).gpu) !== signature)
    throw new Error('Live GPU resources grew after returning to the original terminal view');
  if (result.errors.length) throw new Error(result.errors.join('\n'));
  await context.close();
} catch (error) {
  result.failure = error.message;
  throw error;
} finally {
  result.endedAt = new Date().toISOString();
  writeFileSync(`${directory}/qa.json`, JSON.stringify(result, null, 2) + '\n');
  writeFileSync(
    `${directory}/review.html`,
    `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Quasarium · E3</title><style>body{background:#10091c;color:#e8e1ef;font:16px system-ui;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}img{width:100%;border:1px solid #493552}a{color:#c3b0e4}figure{margin:0}figcaption{padding:8px}</style><h1>E3 · карликовые системы</h1><p>Снимки локальной production-сборки. Новые модели условные; четыре спутника размещены схематично, их орбиты не выдуманы. Личная приёмка и физические телефоны остаются открыты.</p><main>${result.captures.map(({ file }) => `<figure><a href="${file}"><img src="${file}" alt="${file}"></a><figcaption>${file}</figcaption></figure>`).join('')}</main></html>`,
  );
  await browser.close();
}
