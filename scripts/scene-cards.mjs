/** Photographs every scene for the sandbox menu. Run `npm run cards` after changing a scene. */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { port: 5182 } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 560, height: 420 } });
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
    await window.redline.stage.load(SCENES[scene], SCENES[scene].times[0]);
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
