import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const directory = 'docs/reports/codex/visual-foundation';
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
const tokens = JSON.parse(readFileSync('src/styles/tokens.json', 'utf8'));
const css = readFileSync('src/styles/tokens.css', 'utf8') + '\ninput::placeholder{color:var(--text-secondary);opacity:1}';
const swatches = Object.entries(tokens).slice(0, 10).map(([name, color]) => `<div class="swatch"><div style="background:${color};height:72px;border-radius:8px"></div><p>${name}<br><span>${color}</span></p></div>`).join('');
const board = `<!doctype html><html lang="ru"><meta charset="utf-8"><title>Quasarium — визуальная система</title><style>${css}
*{box-sizing:border-box}body{margin:0;padding:48px;background:var(--space-black);color:var(--text-primary);font:16px/1.55 var(--font-sans)}h1{font-size:36px;margin:8px 0}h2{font-size:22px}.eyebrow{color:var(--solar-gold);letter-spacing:.14em}.swatches{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}.swatch p{margin:8px 0 0;font-size:14px}.swatch span,.secondary{color:var(--text-secondary)}.samples{display:grid;grid-template-columns:1fr 1fr;gap:24px}.backdrop{padding:24px;border-radius:16px;background:var(--gradient-environment)}.bright{background:linear-gradient(100deg,#fff,#ffb45a)}.panel{padding:24px;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:var(--radius-lg);box-shadow:var(--panel-shadow)}button,input{font:inherit;color:inherit;border:1px solid var(--control-border);border-radius:8px;padding:10px 16px;background:transparent;min-height:44px}input{width:100%;margin-top:12px}.states{display:flex;gap:12px;flex-wrap:wrap}.hover{background:var(--control-hover)}.selected{background:var(--control-selected);color:var(--solar-gold);border-color:var(--solar-orange)}.focus{outline:2px solid var(--focus-ring);outline-offset:3px}.disabled{color:var(--text-disabled);border-style:dashed}.cta{background:var(--gradient-cta);padding:4px;border:0}.cta span{display:block;background:var(--cta-label-bg);border-radius:5px;padding:8px 14px}.meta{margin-top:24px;font-size:14px;color:var(--text-secondary)}
</style><div class="eyebrow">QUASARIUM / ВИЗУАЛЬНАЯ СИСТЕМА 01</div><h1>Солнечный свет. Глубокий космос.</h1><p class="secondary">Точная палитра · прозрачные поверхности · спокойная типографика</p><div class="swatches">${swatches}</div><h2>Панель над тёмной сценой и солнечным светом</h2><div class="samples">${['', 'bright'].map(cls => `<div class="backdrop ${cls}"><section class="panel"><h2>Европа</h2><p class="secondary">Основные спутники Юпитера</p><p>Радиус <strong>1 560,8 км</strong></p><div class="states"><button class="selected">Обзор</button><button class="hover">Источники</button></div><input aria-label="Поиск" placeholder="Найти небесное тело"></section></div>`).join('')}</div><h2>Состояния управления</h2><div class="panel states"><button>Обычное</button><button class="hover">Наведение</button><button class="selected">Выбрано</button><button class="focus">Фокус</button><button class="disabled" disabled>Недоступно</button><button class="cta"><span>Исследовать</span></button></div><p class="meta">Системный шрифт · основной текст 16 px · подписи 14 px · метаданные 13 px · touch 44 px<br>Контрольный белый фон проверяет читаемость без помощи размытия. Это образец компонентов, не финальная композиция сайта.</p></html>`;
writeFileSync(`${directory}/design-system.html`, board);
await page.setContent(board);
await page.screenshot({ path: `${directory}/design-system.png`, fullPage: true });
await page.setViewportSize({ width: 2048, height: 1400 });
await page.screenshot({ path: 'assets/inbox/kimi/tokens/palette-preview.png', fullPage: true });

const errors = [];
page.on('pageerror', error => errors.push(error.message));
const measurements = [];
for (const [name, width, height, fontSize] of [
  ['desktop', 1440, 960, 16], ['mobile', 390, 844, 16], ['text-200', 1440, 960, 32],
]) {
  await page.setViewportSize({ width, height });
  await page.goto('http://localhost:5173/earth/moon');
  await page.getByRole('status').waitFor();
  await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, fontSize);
  await page.waitForTimeout(750);
  const measured = await page.evaluate(async () => {
    const { useEngineStore } = await import('/src/core/engine/engineStore.ts');
    const scene = document.querySelector('.app-scene').getBoundingClientRect();
    const canvas = document.querySelector('canvas');
    const state = useEngineStore.getState();
    return { scene: { width: scene.width, height: scene.height }, viewport: state.viewport,
      insets: state.insets, canvas: Boolean(canvas), overflow: document.documentElement.scrollWidth > innerWidth };
  });
  if (!measured.canvas || measured.overflow || Math.abs(measured.scene.width - measured.viewport.width) > 1) {
    throw new Error(`${name}: failed layout check ${JSON.stringify(measured)}`);
  }
  measurements.push({ name, ...measured });
  await page.screenshot({ path: `${directory}/${name}.png`, fullPage: true });
}
await browser.close();
if (errors.length) throw new Error(errors.join('\n'));
writeFileSync(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2) + '\n');
console.log(JSON.stringify(measurements, null, 2));
