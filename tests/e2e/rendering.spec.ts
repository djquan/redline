import { expect, open, openStory, tale, test } from './play';

test('opaque screens stop rendering the map and the next fight draws again', async ({ page }) => {
  await open(page);
  const frame = () => page.evaluate(() => window.redline.stage.renderer.info.render.frame);
  for (const label of [/^Sandbox/, /^Practice$/, /^Back to setup$/]) {
    await page.getByRole('button', { name: label }).click();
    const first = await frame();
    await page.waitForTimeout(400);
    expect(await frame()).toBe(first);
  }
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  const fighting = await frame();
  await expect.poll(frame).toBeGreaterThan(fighting);
});

test('moving the camera past a crowd leaves hidden health bars alone', async ({ page }) => {
  await openStory(page, 'doors', tale([]));
  await expect(page.locator('.dialogue')).toBeVisible();
  expect(await page.locator('.plate').count()).toBeGreaterThan(15);
  const writes = await page.evaluate(async () => {
    const { stage } = window.redline;
    let changes = 0;
    const observer = new MutationObserver(batch => { changes += batch.length; });
    for (const plate of document.querySelectorAll('.plate')) observer.observe(plate, { attributes: true, attributeFilter: ['style'] });
    const start = stage.renderer.info.render.frame;
    stage.look({ x: 2, y: 5 });
    while (stage.renderer.info.render.frame - start < 10) await new Promise(requestAnimationFrame);
    observer.disconnect();
    return changes;
  });
  expect(writes).toBe(0);
});

test('the system motion preference turns travel into a cut and suppresses camera shake', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('html')).toHaveClass(/reduce-motion/);
  const positions = await page.evaluate(async () => {
    const stage = window.redline.stage;
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    const point = { x: 3, y: 8 };
    stage.look(point); stage.shake(1);
    await frame(); await frame();
    const after = stage.screenOf(point);
    stage.look(point, true);
    await frame(); await frame();
    return [after, stage.screenOf(point)];
  });
  expect(positions[0]).toEqual(positions[1]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('html')).not.toHaveClass(/reduce-motion/);
});

test('the last car has a city outside the windows, and the lit cars stay within the drawing budget', async ({ page }) => {
  await open(page, 7, { quality: 'high' });
  const { SCENES } = await import('../../src/world/scenes');
  for (const id of ['carriage', 'yard', 'metro']) {
    const render = await page.evaluate(async scene => {
      const { stage } = window.redline;
      await stage.load(scene, 'night');
      const d = stage.renderer.info.render;
      const first = d.frame;
      while (d.frame < first + 5) await new Promise(requestAnimationFrame);
      return { calls: d.calls, triangles: d.triangles, city: !!stage.world.getObjectByName('city-lights') };
    }, SCENES[id]!);
    expect(render.calls, id).toBeLessThan(id === 'yard' ? 260 : 160);
    expect(render.triangles, id).toBeGreaterThan(1000);
    expect(render.city, id).toBe(id === 'carriage');
  }
});

test('the skyline moves with the carriage and holds still with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page);
  await page.evaluate(scene => window.redline.stage.load(scene, 'night'), SCENES.carriage!);
  const moved = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const skyline = stage.world.getObjectByName('city-lights') as import('three').Mesh<import('three').PlaneGeometry, import('three').MeshBasicMaterial>;
    const uv = skyline.material.map!.offset;
    const start = uv.x, first = stage.renderer.info.render.frame;
    while (stage.renderer.info.render.frame < first + 4) await new Promise(requestAnimationFrame);
    return uv.x !== start;
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await moved()).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await moved()).toBe(false);
});
