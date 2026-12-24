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

test('each indoor map has working lighting and renders with the roof on', async ({ page }) => {
  await open(page);
  const { SCENES } = await import('../../src/world/scenes');
  for (const scene of Object.values(SCENES).filter(s => s.indoor)) {
    const calls = await page.evaluate(async s => {
      const { stage } = window.redline;
      await stage.load(s, s.times[0]!);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return stage.renderer.info.render.calls;
    }, scene);
    expect(calls, scene.name).toBeGreaterThan(0);
  }
});

test('replacing a defeated foe in the next wave leaves one actor and one set of health bars', async ({ page }) => {
  await openStory(page, 'siding-2', tale([]));
  await expect(page.locator('.dialogue')).toBeVisible();
  const counts = await page.evaluate(async () => {
    const { stage, heroes } = window.redline;
    const count = () => [stage.world.children.length, stage.units.size, stage.overlay.querySelectorAll('.plate').length];
    const foe = { ...heroes[0]!, id: 'foe-0', side: 'foe' as const };
    const start = count();
    await stage.addUnit(foe);
    const single = count(), first = stage.units.get(foe.id)!;
    first.actor.fall();
    await stage.addUnit(foe);
    const again = count();
    stage.removeUnit(foe.id);
    return { start, single, again, removed: count(), remains: !!first.actor.root.parent };
  });
  expect(counts.again).toEqual(counts.single);
  expect(counts.removed).toEqual(counts.start);
  expect(counts.remains).toBe(false);
});

test('leaving before a model loads cancels that entrance, and the latest appearance wins', async ({ page }) => {
  await openStory(page, 'siding-2', tale([]));
  await expect(page.locator('.dialogue')).toBeVisible();
  const result = await page.evaluate(async () => {
    const { stage, heroes } = window.redline;
    const foe = { ...heroes[0]!, id: 'foe-0', side: 'foe' as const };
    const pending = stage.addUnit(foe);
    stage.removeUnit(foe.id);
    await pending;
    const canceled = !stage.units.has(foe.id);
    const rat = { ...foe, look: { ...foe.look, body: 'rat' as const } };
    await Promise.all([stage.addUnit(foe), stage.addUnit(rat)]);
    return { canceled, body: stage.units.get(foe.id)!.actor.look.body };
  });
  expect(result).toEqual({ canceled: true, body: 'rat' });
});

test('removing repeated waves releases their generated geometry after each wave', async ({ page }) => {
  await openStory(page, 'siding-2', tale([]));
  await expect(page.locator('.dialogue')).toBeVisible();
  const samples = await page.evaluate(async () => {
    const { stage, heroes } = window.redline;
    const foe = { ...heroes[0]!, id: 'foe-0', side: 'foe' as const, look: { ...heroes[0]!.look, body: 'rat' as const } };
    const frame = () => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    const history = [];
    for (let i = 0; i < 9; i++) {
      await stage.addUnit(foe);
      await frame();
      stage.removeUnit(foe.id);
      await frame();
      history.push(stage.renderer.info.memory.geometries);
    }
    return history;
  });
  expect(samples.at(-1), JSON.stringify(samples)).toBeLessThanOrEqual(samples[0]! + 1);
});
