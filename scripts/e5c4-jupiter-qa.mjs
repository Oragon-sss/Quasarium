import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gpuProbe} from './gpu-resource-probe.mjs';
const root='docs/reports/codex/e5c4-jupiter';mkdirSync(root,{recursive:true});
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const base='http://127.0.0.1:4173';
const choices=[['jupiter','Юпитер'],['jupiter-iau-16','Метида'],['jupiter-iau-5','Амальтея'],['jupiter-iau-6','Гималия'],['jupiter-iau-8','Пасифе'],['jupiter-iau-62','Валетудо'],['jupiter-s-2024-j1','S/2024 J1']];
const result={browser:'',method:'Production software Chromium, representative visual routes and bounded exact GPU allocation comparison after identical warmed journeys; not late heap or physical-device/VRAM qualification.',runnerSHA256:hash('scripts/e5c4-jupiter-qa.mjs'),build:readdirSync('dist/assets').filter(f=>/\.(js|css)$/.test(f)).map(file=>({file,sha256:hash('dist/assets/'+file)})),captures:[],resources:[],errors:[]};
const browser=await chromium.launch({headless:true});result.browser=browser.version();
async function capture(page,file){
 if(result.errors.length)throw Error(result.errors.join('\n'));
 const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,dev:!!window.__quasariumQA||!!document.querySelector('canvas')?.dataset.diagnostics}));
 if(state.overflow||state.dev)throw Error('Invalid production frame '+file);
 await page.screenshot({path:root+'/'+file});result.captures.push({file,sha256:hash(root+'/'+file)});
}
async function choose(page,name){
 const objects=page.getByRole('button',{name:'Объекты',exact:true});if(await objects.isVisible())await objects.click();
 await page.getByRole('searchbox',{name:'Найти объект',exact:true}).fill(name);
 await page.getByRole('navigation',{name:'Навигация по объектам'}).getByRole('button',{name:new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))}).click();
 await page.waitForTimeout(1200);
}
async function sample(page,label){
 await page.waitForTimeout(1500);
 const value=await page.evaluate(()=>window.__e2GPU.filter(x=>x.draws>0).map(({buffers,bytes,programs,shaders,textures,renderer})=>({buffers,bytes,programs,shaders,textures,renderer})));
 result.resources.push({label,gpu:value});return JSON.stringify(value);
}
try{
 for(const [kind,viewport] of [['desktop',{width:1600,height:1000}],['mobile',{width:393,height:727}]]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});await context.addInitScript(gpuProbe);
  const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|webgl|compile/i.test(m.text()))result.errors.push(m.text());});
  await page.goto(base);await page.locator('canvas').waitFor();await page.waitForTimeout(1800);await capture(page,kind+'-overview.png');
  for(const [id,name] of choices){await choose(page,name);await capture(page,kind+'-'+id+'.png');
   if(id==='jupiter-s-2024-j1'){
    const card=page.getByRole('button',{name:'Карточка',exact:true});if(await card.isVisible())await card.click();
    await page.getByText(/Радиус в этом наборе не принят/).scrollIntoViewIfNeeded();await capture(page,kind+'-unknown-radius-note.png');
    const close=page.getByRole('button',{name:'Закрыть карточку',exact:true});if(await close.isVisible())await close.click();
   }
  }
  for(const [id,name] of [['sun','Солнце'],['earth','Земля'],['moon','Луна']]){await choose(page,name);await capture(page,kind+'-regression-'+id+'.png');}
  if(kind==='desktop'){
   const cycle=async()=>{for(const [,name] of choices)await choose(page,name);await choose(page,'Юпитер');};
   for(let i=0;i<3;i++)await cycle();const baseline=await sample(page,'baseline');
   for(let i=1;i<=5;i++){await cycle();if(i===3||i===5)if(await sample(page,'cycle-'+i)!==baseline)throw Error('Retained GPU allocations changed');}
  }
  await context.close();
 }
 if(result.errors.length)throw Error(result.errors.join('\n'));
}catch(e){result.failure=e.message;throw e;}
finally{writeFileSync(root+'/qa.json',JSON.stringify(result,null,2)+'\n');writeFileSync(root+'/review.html',`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>E5-C4 · Юпитер</title><style>body{background:#10091c;color:#eee;font:16px system-ui;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}img{width:100%}a{color:#bfaaff}figure{margin:0}</style><h1>E5-C4 · семейство Юпитера</h1><p>Средние учебные орбиты, условные формы. Не текущая эфемерида. Локальная production-сборка; владелец и реальные устройства ещё не проверяли.</p><main>${result.captures.map(c=>`<figure><a href="${c.file}"><img src="${c.file}" alt="${c.file}"></a><figcaption>${c.file}</figcaption></figure>`).join('')}</main></html>`);await browser.close();}
