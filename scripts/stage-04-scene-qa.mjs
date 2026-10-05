import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const directory = 'docs/reports/codex/stage-04';
mkdirSync(directory, { recursive: true });
const browser = process.env.SCENE_QA_CDP
  ? await chromium.connectOverCDP(process.env.SCENE_QA_CDP)
  : await chromium.launch({ channel: 'msedge', headless: true });
// This CDP endpoint belongs exclusively to our isolated headless QA profile.
// Failed runs can otherwise leave canvases alive and exhaust Chromium's context limit.
if (process.env.SCENE_QA_CDP) {
  for (const oldPage of browser.contexts().flatMap(context => context.pages())) {
    if (oldPage.url().startsWith('http://127.0.0.1:5173')) await oldPage.close();
  }
}
let page;
const errors = [];
let currentCase = 'initialization';
async function freshPage(width = 1440, height = 960) {
  if (page) { page.removeAllListeners(); await page.close(); }
  page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.on('pageerror', error => errors.push(`${currentCase}: ${error.stack ?? error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`${currentCase}: ${message.text()}`); });
}
const measurements = [];
for (const [name, route, width, height] of [
  ['solar-system', '/', 1440, 960], ['sun-closeup', '/', 1440, 960],
  ['earth', '/earth', 1440, 960], ['jupiter', '/jupiter', 1440, 960], ['europa', '/jupiter/europa', 1440, 960],
  ['moon', '/earth/moon', 1440, 960], ['saturn', '/saturn', 1440, 960],
  ['titan', '/saturn/titan', 1440, 960], ['mobile-system', '/', 390, 844], ['mobile-earth', '/earth', 390, 844], ['mobile-sun', '/', 390, 844],
]) {
  currentCase = name;
  if (!page) { await freshPage(width, height); await page.goto('http://127.0.0.1:5173/'); }
  await page.setViewportSize({ width, height });
  await page.waitForSelector('canvas');
  await page.waitForFunction(() => !!window.__quasariumQA);
  await page.evaluate(async route => {
    const { engine } = window.__quasariumQA;
    const ids = route.split('/').filter(Boolean);
    if (ids.length > 1) await engine.enterBodyDetail(ids[1]);
    else if (ids.length === 1) await engine.enterPlanetSystem(ids[0]);
    else await engine.resetView();
  }, route);
  if (name.includes('sun')) await page.evaluate(async () => {
    await window.__quasariumQA.engine.focusObject('sun');
  });
  await page.waitForTimeout(4000);
  if (name === 'mobile-earth') {
    await page.getByRole('button', {name:'Объекты', exact:true}).click();
    await page.getByRole('button', {name:'Луна', exact:true}).click();
    await page.waitForURL('**/earth/moon');
    await page.getByRole('button', {name:'Карточка', exact:true}).click();
    await page.getByRole('heading', {name:'Луна', exact:true}).waitFor({state:'visible'});
    await page.waitForTimeout(4000);
  }
  const data = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    return { state: window.__quasariumQA.engine.getState(), renderer: canvas.dataset.renderer, surfaces: JSON.parse(canvas.dataset.surfaces ?? '[]'), diagnostics: JSON.parse(canvas.dataset.diagnostics ?? '{}'),
      overflow: document.documentElement.scrollWidth > innerWidth };
  });
  if (data.overflow) throw new Error(`${name}: horizontal overflow`);
  if (['earth', 'jupiter', 'saturn'].includes(name) && (!data.surfaces.some(surface => surface.mapped && surface.width >= 1024) || data.diagnostics.textures < 1)) throw new Error(`${name}: map not used by GPU`);
  if (name.includes('sun') && data.state.focusedId !== 'sun') throw new Error(`${name}: wrong focus`);
  measurements.push({ name, ...data });
  await page.screenshot({ path: `${directory}/${name}.png` });
}
await page.keyboard.press('Escape');
// Return repeatedly through all three levels and compare retained GPU resources.
await page.setViewportSize({ width: 1440, height: 960 });
await page.evaluate(async () => { await window.__quasariumQA.engine.enterPlanetSystem('earth'); });
await page.waitForTimeout(1700);
const cycles = [];
currentCase = 'navigation-cycles';
for (let i = 0; i < 20; i++) {
  await page.evaluate(async () => {
    const { engine } = window.__quasariumQA;
    await engine.enterBodyDetail('moon');
  });
  await page.waitForURL('**/earth/moon');
  await page.evaluate(async () => {
    const { engine } = window.__quasariumQA;
    await engine.zoomOut();
  });
  await page.waitForURL('**/earth');
  await page.waitForTimeout(100);
  if (i % 5 === 4) {
    await page.waitForTimeout(4000);
    const snapshot = await page.evaluate(() => ({
      ...JSON.parse(document.querySelector('canvas').dataset.diagnostics),
      state: window.__quasariumQA.engine.getState(),
    }));
    if (snapshot.state.level !== 'PLANET_SYSTEM' || snapshot.state.focusedId !== 'earth') throw new Error('Wrong cycle baseline');
    cycles.push(snapshot);
  }
}
// Freeze navigation but enable normal animation for an indicative desktop timing sample.
await page.emulateMedia({ reducedMotion: 'no-preference' });
await page.evaluate(async () => { await window.__quasariumQA.engine.resetView(); });
await page.waitForTimeout(2000);
const frames = await page.evaluate(() => new Promise(resolve => {
  const samples = []; let previous = performance.now();
  function measure(now) { samples.push(now-previous); previous=now;
    if(samples.length < 180) requestAnimationFrame(measure);
    else { samples.sort((a,b)=>a-b); resolve({ p50: samples[90], p95: samples[171] }); }
  } requestAnimationFrame(measure);
}));
page.removeAllListeners();
await page.close();
await browser.close();
writeFileSync(`${directory}/measurements.json`, JSON.stringify({ measurements, cycles, frames, errors }, null, 2));
if (errors.length) throw new Error(errors.join('\n'));
if (cycles.length && cycles.at(-1).geometries > cycles[0].geometries + 2) throw new Error('Geometry count grows after repeated navigation');
if (cycles.length && cycles.at(-1).textures > cycles[0].textures) throw new Error('Texture count grows after repeated navigation');
console.log(JSON.stringify({ measurements, cycles, frames }, null, 2));
