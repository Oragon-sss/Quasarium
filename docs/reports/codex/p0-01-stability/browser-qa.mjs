import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const directory = 'docs/reports/codex/p0-01-stability';
mkdirSync(directory,{recursive:true});
const browser = await chromium.connectOverCDP('http://127.0.0.1:9347');
const results = [];
try {
  for (const profile of [{name:'desktop',viewport:{width:1440,height:960},deviceScaleFactor:1},
    {name:'narrow',viewport:{width:390,height:844},deviceScaleFactor:3}]) {
    const context = await browser.newContext(profile);
    const page = await context.newPage(), errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try {
      await page.addInitScript(() => {
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(...args){
          const gl=original.apply(this,args);
          if(gl && String(args[0]).startsWith('webgl') && !gl.__drawProbe){
            gl.__drawProbe=true; const stats={draws:0}; this.__draws=stats;
            for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
              const fn=gl[key];gl[key]=function(...values){stats.draws++;return fn.apply(this,values);};
            }
          } return gl;
        };
      });
      await page.goto('http://127.0.0.1:4173/earth/detail',{waitUntil:'networkidle'});
      await page.waitForTimeout(4500);
      await page.screenshot({path:`${directory}/${profile.name}-earth-final.png`});
      await page.locator('canvas').evaluate(canvas=>{
        const gl=canvas.getContext('webgl2'), extension=gl.getExtension('WEBGL_lose_context');
        canvas.__restore=()=>extension.restoreContext();extension.loseContext();
      });
      await expect(page.getByRole('alert')).toContainText('Графический контекст потерян');
      await expect(page.getByRole('button',{name:'Перезагрузить страницу'})).toBeVisible();
      const lost = await page.evaluate(()=>{const el=document.querySelector('.app-context-fallback');const r=el.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,alert:{x:r.x,y:r.y,width:r.width,height:r.height},dev:!!window.__quasariumQA};});
      await page.screenshot({path:`${directory}/${profile.name}-lost-final.png`});
      await page.locator('canvas').evaluate(canvas=>canvas.__restore());
      await expect(page.getByRole('alert')).toHaveCount(0);
      const before=await page.locator('canvas').evaluate(canvas=>canvas.__draws.draws);
      await expect.poll(()=>page.locator('canvas').evaluate(canvas=>canvas.__draws.draws)).toBeGreaterThan(before);
      await page.waitForTimeout(4500);
      await page.screenshot({path:`${directory}/${profile.name}-restored-final.png`});
      // Test the real user-visible reload escape hatch on a moon deep link.
      await page.goto('http://127.0.0.1:4173/saturn/titan',{waitUntil:'networkidle'});
      await page.waitForTimeout(1500);
      await page.locator('canvas').evaluate(canvas=>canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
      await page.getByRole('button',{name:'Перезагрузить страницу'}).click();
      await expect(page).toHaveURL(/\/saturn\/titan$/);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(page.locator('canvas')).toBeVisible();
      await expect.poll(()=>page.locator('canvas').evaluate(canvas=>canvas.__draws?.draws??0)).toBeGreaterThan(0);
      results.push({profile:profile.name,loss:lost,restoredDraws:true,reloadPreservedRoute:true,errors});
      if(lost.overflow||lost.dev||errors.length)throw new Error('QA failure');
    } finally {await context.close();}
  }
} finally {await browser.close();writeFileSync(`${directory}/browser-final-results.json`,JSON.stringify(results,null,2)+'\n');}
