// Usage: node scripts/render-home-hero.mjs <baseUrl> <out.png>
// Renders the home-page hero from our own atlas scene: interface hidden,
// labels hidden, a fixed camera view. Convert to WebP afterwards.
import { chromium } from '@playwright/test';

const [base = 'http://localhost:5173', out = 'hero.png'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 2400, height: 1350 }, deviceScaleFactor: 1 });
await page.goto(base + '/atlas', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__quasariumQA?.useEngineStore.getState().hasRenderer, null, {
  timeout: 60000,
});
await page.addStyleTag({
  content: `.app-topbar,.app-sidebar,.app-details,aside,.app-scene-footer,.app-layers,.scene-label-layer,
    [role=status],.mobile-panel-toggle{display:none!important}
    .app-shell,.app-body,.app-scene{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important}`,
});
// A slightly raised, closer view: the inner planets, the belt and the giants' orbits.
await page.waitForTimeout(1500);
await page.evaluate(
  ({ zoom, polar, turn }) => {
    const store = window.__quasariumQA.useEngineStore;
    // Panels are hidden: no insets, the Sun in the frame centre.
    store
      .getState()
      .setViewport({ width: innerWidth, height: innerHeight }, { top: 0, bottom: 0, left: 0, right: 0 });
    const s = store.getState();
    store.setState({
      camera: { ...s.camera, lookAtX: 0, lookAtY: 0, lookAtZ: 0, offsetX: 0, offsetY: 0 },
      view: { ...s.view, polar, azimuth: s.view.azimuth + turn, zoom },
      autoFrame: false,
    });
  },
  {
    zoom: Number(process.env.HERO_ZOOM ?? 0.13),
    polar: Number(process.env.HERO_POLAR ?? 1.2),
    turn: Number(process.env.HERO_TURN ?? 3.6),
  },
);
await page.waitForTimeout(9000);
await page.locator('canvas').screenshot({ path: out });
await browser.close();
console.log('hero rendered:', out);
