/** Photographs every scene for the sandbox menu. Run `npm run cards` after changing a scene. */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { port: 5182 } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 560, height: 420 }, reducedMotion: 'reduce' });
await mkdir('public/scenes', { recursive: true });
await page.goto('http://localhost:5182/?seed=1');
await page.addStyleTag({ content: '#ui, .stage-overlay { display: none !important; }' });
await page.waitForFunction(() => window.redline.heroes.length > 0);
const ids = await page.evaluate(async () => Object.keys((await import('/src/world/scenes.ts')).SCENES));
const selected = process.argv.slice(2);
for (const id of selected) if (!ids.includes(id)) throw new Error(`Unknown scene ${id}`);
for (const id of selected.length ? selected : ids) {
  await page.evaluate(async (scene) => {
    const { SCENES } = await import('/src/world/scenes.ts');
    const { stage } = window.redline;
    await stage.load(SCENES[scene], scene === 'mall' || scene === 'georgetown' ? 'dusk' : SCENES[scene].times[0]);
    // Frame the landmark that distinguishes the location at thumbnail size.
    const view = {
      siding: [9.6, 7.6, 1.18],
      window: [9.5, 4.45, 0.83],
      studio: [9.3, 2, 0.86],
      tavern: [5.9, 4.7, 1.15],
      metro: [7.15, 2.4, 1.13],
      mall: [8, 1, 2.6],
      georgetown: [12.3, 3, 1.36],
      carriage: [6.6, 4.1, 0.78],
      glass: [8.25, 1.95, 0.84],
      bridge: [6, 6.1, 1.08],
      hall: [10.8, 4.35, 1.13],
      lecture: [10.65, 3.78, 0.93],
      roofs: [10.5, 5.4, 1.7],
      exchange: [9.3, 1.6, 1.25],
      birthday: [10.3, 2.8, 1.3],
      distance: [10.5, 0.64, 1.17],
      lock: [10.3, 2.3, 1.48],
      first: [10, 0.8, 1.75],
      zero: [10.25, 2.5, 1.81],
      green: [10.6, 3.2, 1.51],
      saucer: [14.65, 4.8, 1.35],
      lowfell: [11, 3.55, 1.58],
      runout: [13.65, 2, 1.43],
      composing: [9.45, 2.25, 1.14],
      recess: [10.3, 5.4, 1.64],
      bakery: [7, 3.5, 1.19],
      library: [7.5, 4.4, 1.46],
      school: [8.35, 1.8, 1.08],
      depot: [9.6, 2.55, 1.17],
      laundry: [8.4, 1.5, 1.1],
      market: [10.7, 1, 1.5],
      plover: [10.1, 0.3, 1.16],
      loft: [5.25, 1.25, 0.97],
      kitchen: [8.54, 2.34, 0.95],
      tidecourt: [9.63, 2.45, 0.88],
      orchard: [10.05, 3.78, 1.24],
      kiln: [9.4, 2.9, 1.12],
      annuity: [9.4, 4.2, 1.28],
      yard: [10.8, 3.16, 1.1],
    }[scene];
    if (view) stage.survey({ x: view[0], y: view[1] }, view[2]);
  }, id);
  await page.waitForTimeout(800);
  const png = (await page.screenshot()).toString('base64');
  const webp = await page.evaluate(async (data) => {
    const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    canvas.getContext('2d').drawImage(img, 0, 0);
    return canvas.toDataURL('image/webp', 0.82).split(',')[1];
  }, png);
  await writeFile(`public/scenes/${id}.webp`, Buffer.from(webp, 'base64'));
}
await browser.close();
await server.close();
