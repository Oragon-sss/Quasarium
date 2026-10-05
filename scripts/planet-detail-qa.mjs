import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const directory = 'docs/reports/codex/stage-04-detail';
mkdirSync(directory, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9335');
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if(message.type() === 'error') errors.push(message.text()); });
const measurements = [];
for (const [id, width, height, minimum] of [
  ['earth',1440,960,4096], ['jupiter',1440,960,3600], ['saturn',1440,960,1800],
  ['earth',390,844,2048], ['jupiter',390,844,2048], ['saturn',390,844,1024],
]) {
  await page.setViewportSize({width,height});
  await page.goto(`http://127.0.0.1:5173/${id}/detail`);
  await page.waitForFunction(minimum => {
    const canvas = document.querySelector('canvas');
    const maps = JSON.parse(canvas?.dataset.surfaces ?? '[]');
    return maps.length === 1 && maps[0].mapped && maps[0].width >= minimum;
  },minimum);
  await page.waitForTimeout(4000);
  await page.getByRole('slider',{name:'Поворот карты'}).fill('180');
  await page.waitForTimeout(300);
  const data = await page.locator('canvas').evaluate(canvas => ({
    surfaces: JSON.parse(canvas.dataset.surfaces), diagnostics: JSON.parse(canvas.dataset.diagnostics), renderer:canvas.dataset.renderer,
    state:window.__quasariumQA.engine.getState(), overflow:document.documentElement.scrollWidth > innerWidth,
  }));
  if(data.overflow || data.state.level !== 'BODY_DETAIL') throw new Error('Wrong detail state');
  if(width < 768 && data.surfaces[0].width > 2048) throw new Error('Mobile exceeds 2K');
  measurements.push({id,width,height,...data});
  await page.screenshot({path:`${directory}/${id}-${width}.png`});
  await page.getByRole('button',{name:'Назад',exact:true}).click();
  await page.waitForURL(`**/${id}`);
}
await page.setViewportSize({width:1440,height:960});
await page.goto('http://127.0.0.1:5173/earth');
const cycles = [];
for(let index=0; index<20; index++) {
  await page.getByRole('button',{name:'Рассмотреть планету',exact:true}).click();
  await page.waitForURL('**/earth/detail');
  await page.getByRole('button',{name:'Назад',exact:true}).click();
  await page.waitForURL('**/earth');
  if(index%5===4) {
    await page.waitForTimeout(4500);
    cycles.push(await page.locator('canvas').evaluate(canvas=>JSON.parse(canvas.dataset.diagnostics)));
  }
}
await page.close(); await browser.close();
writeFileSync(`${directory}/measurements.json`,JSON.stringify({measurements,cycles,errors},null,2)+'\n');
if(errors.length) throw new Error(errors.join('\n'));
if(cycles.at(-1).textures > cycles[0].textures || cycles.at(-1).geometries > cycles[0].geometries) throw new Error('Retained resources grow');
console.log(JSON.stringify({views:measurements.map(x=>({id:x.id,width:x.width,map:x.surfaces[0].width})),cycles,errors},null,2));
