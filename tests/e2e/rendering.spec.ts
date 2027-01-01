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

test('the Kettle steams until motion is reduced and leaves its furnishings behind in Tollgate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openStory(page, 'kettle', tale([]));
  await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
  const survey = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const room = stage.world;
    const steam = room.getObjectByName('kettle-steam');
    const mesh = (o: import('three').Object3D): o is import('three').Mesh => 'isMesh' in o && o.isMesh === true;
    if (!steam || !mesh(steam)) throw new Error('Missing steam at the hearth');
    const dust = room.getObjectByName('lamplight');
    if (!dust || !mesh(dust)) throw new Error('Missing moth at the door');
    const wings = dust.geometry.getAttribute('position');
    const points = steam.geometry.getAttribute('position');
    const bend = () => points.getX(Math.floor(points.count / 2));
    const tables = room.getObjectByName('last-orders');
    const colors = new Set<string>();
    tables?.traverse(part => {
      if (!mesh(part)) return;
      const paint = part.geometry.getAttribute('color');
      if (!paint) return;
      for (let i = 0; i < paint.count; i++) colors.add([paint.getX(i), paint.getY(i), paint.getZ(i)].join());
    });
    const start = bend(), moth = wings.getY(1), first = stage.renderer.info.render.frame;
    while (stage.renderer.info.render.frame < first + 5) await new Promise(requestAnimationFrame);
    return {
      steaming: start !== bend(), fluttering: moth !== wings.getY(1),
      windows: room.getObjectsByProperty('name', 'tollgate-at-night').length,
      candles: tables?.getObjectsByProperty('name', 'flame').length,
      colors: colors.size,
      crown: room.getObjectByName('little-crown')?.visible,
    };
  });
  const { colors, ...room } = await survey();
  expect(colors).toBeGreaterThanOrEqual(5);
  expect(room).toEqual({ steaming: true, fluttering: true, windows: 4, candles: 3, crown: false });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => window.redline.stage.reduced)).toBe(true);
  expect(await survey()).toMatchObject({ steaming: false, fluttering: false });
  // The planks use transparency at the edges. Check the actual image so they
  // cannot silently paint over the projection when the camera moves.
  const blue = await page.evaluate(async () => {
    const { stage } = window.redline;
    stage.survey({ x: 2, y: 2 }, 0.64);
    const light = stage.world.getObjectByName('leaded-moonlight')!;
    const canvas = stage.renderer.domElement;
    const gl = stage.renderer.getContext();
    const rgba = new Uint8Array(128 * 128 * 4);
    const exposure = async (lit: boolean) => {
      light.visible = lit;
      const first = stage.renderer.info.render.frame;
      while (stage.renderer.info.render.frame < first + 2) await new Promise(requestAnimationFrame);
      gl.readPixels(canvas.width / 2 - 64, canvas.height / 2 - 64, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      let sum = 0;
      for (let i = 2; i < rgba.length; i += 4) sum += rgba[i]!;
      return sum;
    };
    return await exposure(true) - await exposure(false);
  });
  expect(blue).toBeGreaterThan(1000);
  const { SCENES } = await import('../../src/world/scenes');
  expect(await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'dusk');
    return ['tollgate-at-night', 'last-orders', 'kettle-door', 'kettle-steam', 'leaded-moonlight', 'lamplight'].filter(name => stage.world.getObjectByName(name));
  }, SCENES.ruin!)).toEqual([]);
});

test('the Kettle spoon follows Brannoch’s hand and settles in Tern’s bowl with reduced motion', async ({ page }) => {
  await openStory(page, 'kettle', tale([]));
  await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const offer = await page.evaluate(async () => {
    const { stage } = window.redline;
    stage.showObject('feed-tern', true);
    await stage.wait(2);
    const spoon = stage.world.getObjectByName('tapping-spoon')!;
    const hand = stage.units.get('brannoch')!.actor.grip('main')!;
    const gap = spoon.getWorldPosition(spoon.position.clone()).distanceTo(hand.getWorldPosition(hand.position.clone()));
    stage.showObject('feed-tern', false);
    return gap;
  });
  expect(offer).toBeLessThan(0.01);
  const swing = () => page.evaluate(async () => {
    const { stage } = window.redline, spoon = stage.world.getObjectByName('tapping-spoon')!;
    let high = -Infinity;
    stage.knock();
    const start = performance.now();
    do {
      await new Promise(requestAnimationFrame);
      high = Math.max(high, spoon.rotation.z);
    } while (performance.now() - start < 460);
    return high;
  });
  expect(await swing()).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => window.redline.stage.reduced)).toBe(true);
  expect(await swing()).toBeCloseTo(-0.07);
});

test('the forest changes at dusk and winter stays across the ford, even on a return trip', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openStory(page, 'thornwood', tale([]));
  await expect(page.locator('.dialogue')).toContainText('watchpost at Thornwood');
  const { SCENES } = await import('../../src/world/scenes');
  const weather = (name: string) => page.evaluate(async name => {
    const { world, renderer } = window.redline.stage;
    const drift = world.getObjectByName(name) as import('three').Mesh;
    const points = drift.geometry.getAttribute('position');
    const x = points.getX(0), start = renderer.info.render.frame;
    while (renderer.info.render.frame < start + 4) await new Promise(requestAnimationFrame);
    let maxZ = 0;
    for (let i = 0; i < points.count; i++) maxZ = Math.max(maxZ, points.getZ(i));
    return { moving: drift.visible && x !== points.getX(0), maxZ };
  }, name);
  expect((await weather('thornwood-fireflies')).moving).toBe(true);
  const pot = await page.evaluate(() => {
    const { world } = window.redline.stage;
    const fire = world.getObjectByName('cousins-fire')!;
    const at = fire.getWorldPosition(fire.position.clone());
    const lamps = world.getObjectsByProperty('type', 'PointLight');
    return !!fire.getObjectByName('cousins-steam') && lamps.some(lamp => lamp.position.distanceTo(at) < 1);
  });
  expect(pot).toBe(true);
  await page.evaluate(scene => window.redline.stage.load(scene, 'dusk'), SCENES.creek!);
  const snow = await weather('far-bank-snow');
  expect(snow.moving).toBe(true);
  expect(snow.maxZ).toBeGreaterThan(10);
  expect(snow.maxZ).toBeLessThan(14);
  expect(await page.evaluate(() => {
    const { world } = window.redline.stage;
    const trees = world.getObjectsByProperty('name', 'winter-pine');
    return {
      frosted: trees.length > 0 && trees.every(tree => tree.getWorldPosition(tree.position.clone()).z < 14),
      holly: world.getObjectsByProperty('name', 'park-holly').length,
      fireflies: !!world.getObjectByName('thornwood-fireflies'),
    };
  })).toEqual({ frosted: true, holly: 2, fireflies: false });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => window.redline.stage.world.getObjectByName('far-bank-snow')?.visible)).toBe(false);
  expect(await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'day');
    const world = stage.world;
    return ['far-bank-snow', 'winter-pine', 'thornwood-fireflies', 'bracken'].filter(name => world.getObjectByName(name));
  }, SCENES.ruin!)).toEqual(['bracken']);
});

test('camp embers rise until reduced motion hides them, and car tyres meet the ground', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openStory(page, 'siding-2', tale([]));
  await expect(page.locator('.dialogue')).toBeVisible();
  const embers = await page.evaluate(async () => {
    const stage = window.redline.stage;
    const sparks = stage.world.getObjectByName('brazier-embers') as import('three').Mesh;
    const points = sparks.geometry.getAttribute('position');
    const y = points.getY(0), frame = stage.renderer.info.render.frame;
    while (stage.renderer.info.render.frame < frame + 4) await new Promise(requestAnimationFrame);
    return sparks.visible && points.getY(0) !== y;
  });
  expect(embers).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => window.redline.stage.world.getObjectByName('brazier-embers')?.visible)).toBe(false);
  const { SCENES } = await import('../../src/world/scenes');
  const cars = await page.evaluate(async scene => {
    const stage = window.redline.stage;
    await stage.load(scene, 'night');
    const wheels: number[] = [];
    stage.world.traverse(o => {
      if (!o.name.includes('_wheel_front_left')) return;
      const wheel = o as import('three').Mesh;
      wheel.geometry.computeBoundingBox();
      const center = wheel.geometry.boundingBox!.min.clone();
      wheels.push(wheel.localToWorld(center).y);
    });
    return { wheels, sparks: !!stage.world.getObjectByName('brazier-embers') };
  }, SCENES.georgetown!);
  expect(cars.sparks).toBe(false);
  expect(cars.wheels).toHaveLength(5);
  for (const y of cars.wheels) expect(y).toBeCloseTo(0, 2);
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

test('both platform edges pulse together and stay lit with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page);
  await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    stage.showObject('platform-alert', true);
  }, SCENES.metro!);
  const brightness = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const lights = stage.world.getObjectByName('platform-alert') as import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>;
    const values = [];
    for (let i = 0; i < 8; i++) {
      await new Promise(requestAnimationFrame);
      values.push(lights.material.opacity);
    }
    return new Set(values).size;
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(brightness).toBeGreaterThan(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(brightness).toBe(1);
  expect(await page.evaluate(() => {
    const lights = window.redline.stage.world.getObjectByName('platform-alert') as import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>;
    return lights.visible && lights.material.opacity > 0.5;
  })).toBe(true);
});

test('the river flows below Tollgate Bridge and through Rock Creek, then rests with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { quality: 'high' });
  const sample = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const water = stage.world.getObjectByName('river-current') as import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>;
    const uv = water.material.map!.offset;
    const x = uv.x, info = stage.renderer.info.render, frame = info.frame;
    while (info.frame < frame + 5) await new Promise(requestAnimationFrame);
    return { moving: x !== uv.x, arches: !!stage.world.getObjectByName('bridge-arches'), calls: info.calls };
  });
  for (const id of ['bridge', 'creek'] as const) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(async scene => {
      const { stage } = window.redline;
      await stage.load(scene, 'night');
      stage.survey({ x: 12, y: 7 }, 1.65);
    }, SCENES[id]!);
    const moving = await sample();
    expect(moving).toMatchObject({ moving: true, arches: id === 'bridge' });
    expect(moving.calls).toBeLessThan(150);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => page.evaluate(() => window.redline.stage.reduced)).toBe(true);
    expect((await sample()).moving).toBe(false);
  }
});

test('rain falls outside the lecture hall and stops under reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 7, { quality: 'high' });
  await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    stage.survey({ x: 10, y: 3 }, 1.2);
  }, SCENES.lecture!);
  const moving = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const pane = stage.world.getObjectByName('academy-rain') as import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>;
    const offset = pane.material.map!.offset, start = offset.y;
    const info = stage.renderer.info.render, frame = info.frame;
    while (info.frame < frame + 5) await new Promise(requestAnimationFrame);
    return start !== offset.y;
  });
  expect(await moving()).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => window.redline.stage.reduced)).toBe(true);
  expect(await moving()).toBe(false);
});

test('M Street keeps its four shops and street dressing within the scenery draw budget', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 7, { quality: 'high' });
  const view = await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    stage.survey({ x: 13, y: 7.5 }, 1.6);
    const render = stage.renderer.info.render, first = render.frame;
    while (render.frame < first + 4) await new Promise(requestAnimationFrame);
    const missing = ['shop-0', 'shop-2', 'shop-4', 'shop-6', 'police-passenger', 'tollgate-luggage']
      .filter(id => !stage.world.getObjectByName(id)?.visible);
    return { missing, calls: render.calls };
  }, SCENES.georgetown!);
  expect(view.missing).toEqual([]);
  expect(view.calls).toBeLessThan(210);
});

test('Mall flags and water follow reduced motion and the horizon leaves with the scene', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 7, { quality: 'high' });
  await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'dusk');
    stage.survey({ x: 9, y: 4 }, 1.6);
  }, SCENES.mall!);
  const observe = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const flags = stage.world.getObjectByName('mall-flags') as import('three').Mesh;
    const pool = stage.world.getObjectByName('mall-ripples') as import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>;
    const uv = pool.material.map!.offset, cloth = flags.geometry.getAttribute('position');
    const start = uv.x, fold = cloth.getZ(1), render = stage.renderer.info.render, first = render.frame;
    while (render.frame < first + 5) await new Promise(requestAnimationFrame);
    return { flowing: start !== uv.x, waving: fold !== cloth.getZ(1), calls: render.calls };
  });
  const moving = await observe();
  expect(moving).toMatchObject({ flowing: true, waving: true });
  expect(moving.calls).toBeLessThan(135);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => window.redline.stage.reduced)).toBe(true);
  expect(await observe()).toMatchObject({ flowing: false, waving: false });
  expect(await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    return ['mall-skyline', 'mall-flags', 'mall-ripples', 'toll-door', 'ghost-tower'].filter(id => stage.world.getObjectByName(id));
  }, SCENES.metro!)).toEqual([]);
});

test('the night mail steams and rejects the letter unless motion is reduced', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    stage.survey({ x: 11, y: 7 }, 1.52);
    stage.showObject('return-letter', true);
  }, SCENES.yard!);
  const sample = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const steam = stage.world.getObjectByName('coach-steam') as import('three').Mesh;
    const vertices = steam.geometry.getAttribute('position');
    const start = vertices.getX(18), first = stage.renderer.info.render.frame;
    while (stage.renderer.info.render.frame < first + 4) await new Promise(requestAnimationFrame);
    return { steaming: start !== vertices.getX(18), z: stage.world.getObjectByName('nells-letter')!.position.z };
  });
  expect((await sample()).steaming).toBe(true);
  const answer = () => page.evaluate(async () => {
    const { stage } = window.redline;
    stage.showObject('yard-call', true);
    const lever = stage.world.getObjectByName('yard-hammer')!;
    let swing = 0;
    const start = performance.now();
    while (performance.now() - start < 1550) {
      await new Promise(requestAnimationFrame);
      swing = Math.max(swing, Math.abs(lever.rotation.z));
    }
    return swing;
  });
  expect(await answer()).toBeGreaterThan(0.1);
  await expect.poll(async () => (await sample()).z, { intervals: [100], timeout: 10_000 }).toBeLessThan(4.5);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(sample).toEqual({ steaming: false, z: expect.closeTo(4.76) });
  expect(await answer()).toBe(0);
  await page.evaluate(scene => window.redline.stage.load(scene, 'night'), SCENES.metro!);
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('night-post'))).toBe(false);
});

test('the skyline moves with the carriage and holds still with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page);
  await page.evaluate(scene => window.redline.stage.load(scene, 'night'), SCENES.carriage!);
  const moved = () => page.evaluate(async () => {
    const { stage } = window.redline;
    const skyline = stage.world.getObjectByName('city-lights') as import('three').Mesh<import('three').PlaneGeometry, import('three').MeshBasicMaterial>;
    const steam = stage.world.getObjectByName('coffee-steam') as import('three').Mesh;
    const uv = skyline.material.map!.offset, vertices = steam.geometry.getAttribute('position');
    const start = uv.x, vapor = vertices.getX(18), first = stage.renderer.info.render.frame;
    while (stage.renderer.info.render.frame < first + 4) await new Promise(requestAnimationFrame);
    return { skyline: uv.x !== start, steam: vertices.getX(18) !== vapor };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await moved()).toEqual({ skyline: true, steam: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await moved()).toEqual({ skyline: false, steam: false });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => window.redline.stage.blackout(true));
  expect(await moved()).toEqual({ skyline: false, steam: true });
});

test('the crypt doors admit carriage light and leave the same scattered fares with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 7, { pace: 1 });
  const openDoors = () => page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    stage.pause(false);
    stage.survey({ x: 11, y: 2.5 }, 0.52);
    const flight = stage.openExit(true);
    const tickets = stage.world.getObjectsByProperty('name', 'fare-stub');
    let airborne = false;
    const light = stage.world.getObjectByName('carriage-light')!;
    while (light.scale.x < 1 || !light.parent?.visible) {
      await new Promise(requestAnimationFrame);
      if (tickets.some(o => o.visible && o.position.y > 0.4)) airborne = true;
    }
    await flight;
    const gl = stage.renderer.getContext(), rgba = new Uint8Array(48 * 48 * 4);
    const exposure = async (on: boolean) => {
      light.visible = on;
      const frame = stage.renderer.info.render.frame;
      while (stage.renderer.info.render.frame < frame + 2) await new Promise(requestAnimationFrame);
      gl.readPixels(gl.drawingBufferWidth / 2 - 24, gl.drawingBufferHeight / 2 - 24, 48, 48, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      let total = 0;
      for (let i = 1; i < rgba.length; i += 4) total += rgba[i]!;
      return total;
    };
    return { airborne, landed: tickets.map(o => o.position.toArray()), light: await exposure(true) - await exposure(false) };
  }, SCENES.crypt!);
  const moving = await openDoors();
  expect(moving.airborne).toBe(true);
  expect(moving.landed).toHaveLength(4);
  expect(moving.light).toBeGreaterThan(1000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => window.redline.stage.reduced)).toBe(true);
  const still = await openDoors();
  expect(still.airborne).toBe(false);
  expect(still.landed).toEqual(moving.landed);
  expect(still.light).toBeGreaterThan(1000);
});

test('treasure close-ups release their paper and models and leave the map chest in place', async ({ page }) => {
  await open(page);
  const { SCENES } = await import('../../src/world/scenes');
  const result = await page.evaluate(async ({ ruin, crypt }) => {
    const { stage } = window.redline;
    stage.pause(false);
    const memory = async () => {
      const { info } = stage.renderer;
      const start = info.render.frame;
      while (info.render.frame < start + 3) await new Promise(requestAnimationFrame);
      return { ...info.memory };
    };
    await stage.load(ruin, 'dusk');
    await stage.lid({ x: 10, y: 5 }, true, false);
    const chest = stage.world.getObjectByName('chest_lid')!;
    const position = () => chest.getWorldPosition(chest.position.clone()).toArray();
    const before = position();
    const baseline = await memory();
    stage.showTreasure(true, 'Blue Mail Tube', false);
    const during = await memory();
    const inShot = stage.world.getObjectByName('story-closeup')?.getObjectByName('chest_lid') === chest;
    stage.showTreasure(false, undefined, false);
    const after = await memory();
    const restored = position();
    stage.showTreasure(true, undefined, true);
    await memory();
    await stage.load(crypt, 'night');
    return { before, restored, inShot, baseline, during, after, leaked: !!stage.world.getObjectByName('story-closeup') };
  }, { ruin: SCENES.ruin!, crypt: SCENES.crypt! });
  expect(result.inShot).toBe(true);
  expect(result.restored).toEqual(result.before);
  expect(result.during.textures).toBeGreaterThan(result.baseline.textures);
  expect(result.after).toEqual(result.baseline);
  expect(result.leaked).toBe(false);
});

test('turning story pages releases the paper, stamps and shared coins even on a fast advance', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { quality: 'high' });
  const readings = await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'day');
    const { render, memory } = stage.renderer.info;
    const measure = async () => {
      const start = render.frame;
      while (render.frame < start + 3) await new Promise(requestAnimationFrame);
      return { ...memory };
    };
    const baseline = await measure();
    const pages = [
      'kitchen-picture', 'paper-bridge', 'mill-silk', 'mill-purse', { pica: 'type' },
      { filedLabel: 'signed' }, 'printers-cuff', { typeNotice: 'bell' }, { typeNotice: 'bike' },
      { stationPrint: 'reply-bike' }, { stationPrint: 'selas-mill' }, { stationPrint: { lecturer: 'Ada Bell' } },
    ] as const;
    const shown = [];
    for (const page of pages) {
      const view = stage.perform(page, 'you')!;
      const during = await measure();
      view.dispose();
      const after = await measure();
      shown.push({ page, drew: during.geometries > baseline.geometries, after });
    }
    const old = stage.perform('printers-cuff', 'you')!;
    await measure();
    const current = stage.perform({ typeNotice: 'bike' }, 'you')!;
    old.dispose();
    await measure();
    const visible = !!stage.world.getObjectByName('notice-type') && !stage.world.getObjectByName('sids-paw');
    current.dispose();
    return { shown, baseline, visible, final: await measure() };
  }, SCENES.first!);
  for (const { page, drew, after } of readings.shown) {
    expect(drew, JSON.stringify(page)).toBe(true);
    expect(after, JSON.stringify(page)).toEqual(readings.baseline);
  }
  expect(readings.visible).toBe(true);
  expect(readings.final).toEqual(readings.baseline);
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

test('the wolf and the rat plant four paws, run and settle with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { MONSTER_LOOKS } = await import('../../src/rules/data/monster-looks');
  await open(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const motion = await page.evaluate(async ({ scene, beasts }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    const frame = async () => {
      const info = stage.renderer.info.render, start = info.frame;
      while (info.frame < start + 5) await new Promise(requestAnimationFrame);
    };
    await frame();
    const before = stage.renderer.info.render.calls;
    for (const [i, look] of beasts.entries()) await stage.addFigure(look.body, look, { x: 10 + i * 2, y: 8 }, { x: 13, y: 11 });
    await frame();
    const calls = stage.renderer.info.render.calls - before;
    const world = stage.world;
    const tails = () => world.getObjectsByProperty('name', 'animal-tail').map(o => o.rotation.y);
    const pos = tails();
    await frame();
    const quiet = JSON.stringify(tails()) === JSON.stringify(pos);
    for (const beast of beasts) stage.units.get(beast.body)!.actor.walk();
    const legs = world.getObjectsByProperty('name', 'animal-leg');
    let steps = false;
    for (let n = 0; n < 6 && !steps; n++) {
      await frame();
      steps = legs.length === 8 && legs.every(l => Math.abs(l.rotation.x) > 0.01);
    }
    for (const beast of beasts) stage.removeUnit(beast.body);
    return { quiet, steps, calls, cleared: tails().length === 0 };
  }, { scene: SCENES.metro!, beasts: [MONSTER_LOOKS.wolf!, MONSTER_LOOKS.rat!] });
  expect(motion).toMatchObject({ quiet: true, steps: true, cleared: true });
  expect(motion.calls).toBeLessThan(40);
});

test('the party and recurring speakers wear distinct single-draw costume pieces on their rigs', async ({ page }) => {
  const { PREMADES } = await import('../../src/rules/premades');
  const { HOB, VELL, WET_HAT } = await import('../../src/story/people');
  const { SCENES } = await import('../../src/world/scenes');
  const { BIRDIE } = await import('../../src/story/depot');
  const cast = [...PREMADES, HOB, VELL, WET_HAT, BIRDIE].map(p => p.look);
  const pieces = ['eleven-buckles', 'labelled-pockets', 'forge-braids', 'scholar_Hat',
    'trackers-mantle', 'travelling-lute', 'kettle-apron', 'academy-stole', 'wet-hat', 'side-plaits'];
  await open(page);
  const outfits = await page.evaluate(async ({ scene, cast, pieces }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    return Promise.all(cast.map(async (look, i) => {
      const id = String(i);
      await stage.addFigure(id, look, { x: 5 + i, y: 6 }, { x: 9, y: 9 });
      const piece = stage.units.get(id)!.actor.root.getObjectByName(pieces[i]!)!;
      return [piece.parent?.name, piece.children.length];
    }));
  }, { scene: SCENES.metro!, cast, pieces });
  expect(outfits).toEqual(['chest', 'chest', 'head', 'head', 'chest', 'chest', 'chest', 'chest', 'head', 'head'].map(name => [name, 1]));
});

test('changing worn finds keeps the rig and weapons, releases geometry and clears on scene change', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  await open(page, 7, { reduceMotion: true });
  const outcome = await page.evaluate(async ({ scene, look }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'day');
    const frame = () => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    const at = { x: 9, y: 6 }, facing = { x: 10, y: 7 };
    stage.look(at, true);
    const add = async () => {
      await stage.addFigure('model', look, at, facing, { holding: { main: 'sword' } });
      return stage.units.get('model')!.actor;
    };
    const actor = await add();
    const hand = actor.grip('main')!, weapon = hand.children.find(p => p.userData.gear);
    const memory = stage.renderer.info.memory;
    await frame();
    const base = memory.geometries;
    let maxExtra = 0, identical = true;
    for (const outfit of [['vest', 'badge'], ['kit', 'lantern'], ['green-laces'], ['boots', 'green-laces'], ['gloves', 'spark']]) {
      stage.dress('model', outfit);
      await frame();
      const pieces = actor.root.getObjectsByProperty('name', 'worn-' + outfit[0]);
      stage.dress('model', [...outfit]);
      identical &&= pieces.length > 0 && pieces.every(p => p.parent && p.children.length === 1);
      maxExtra = Math.max(maxExtra, memory.geometries - base);
      stage.dress('model', []);
      await frame();
    }
    const after = memory.geometries;
    const stillHeld = !!weapon && hand.children.includes(weapon);
    stage.dress('model', ['vest']);
    stage.removeUnit('model');
    const recreated = !!(await add()).root.getObjectByName('worn-vest');
    await stage.load(scene, 'night');
    const reset = !(await add()).root.getObjectByName('worn-vest');
    return { maxExtra, base, after, identical, stillHeld, recreated, reset };
  }, { scene: SCENES.metro!, look: PREMADES[0]!.look });
  expect(outcome).toMatchObject({ identical: true, stillHeld: true, recreated: true, reset: true });
  expect(outcome.maxExtra).toBeGreaterThan(0);
  expect(outcome.maxExtra).toBeLessThanOrEqual(3);
  expect(outcome.after).toBeLessThanOrEqual(outcome.base);
});

test('every Last Train find and story gift has a visible model and stowing it releases its buffers', async ({ page }) => {
  const { BOONS } = await import('../../src/rules/boons');
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  await open(page, 7, { reduceMotion: true });
  const result = await page.evaluate(async ({ scene, finds, look }) => {
    const { stage } = window.redline, info = stage.renderer.info;
    await stage.load(scene, 'day');
    const at = { x: 9, y: 6 };
    stage.look(at, true);
    await stage.addFigure('fitting', look, at, { x: 8, y: 5 }, { holding: { main: 'sword', off: 'steel-shield' } });
    const actor = stage.units.get('fitting')!.actor;
    const frame = () => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    const equipment = () => {
      const meshes: string[] = [];
      actor.root.traverseVisible(part => { if (part.userData.gear) meshes.push(part.uuid); });
      return meshes;
    };
    await frame();
    const base = info.memory.geometries, textures = info.memory.textures, held = equipment();
    const missing = [], layers = [];
    let peak = 0;
    for (const id of finds) {
      stage.dress('fitting', [id]);
      await frame();
      const found = actor.root.getObjectsByProperty('name', 'worn-' + id);
      if (!found.length || !found.every(o => o.visible && o.children.some(child => child.visible && 'geometry' in child))) missing.push(id);
      if (id === 'coat') layers.push(found.map(o => o.parent!.name).sort());
      peak = Math.max(peak, info.memory.geometries - base);
    }
    stage.dress('fitting', []);
    await frame();
    return { missing, layers, peak, held, after: equipment(), remaining: info.memory.geometries - base, maps: info.memory.textures - textures };
  }, { scene: SCENES.metro!, finds: Object.keys(BOONS), look: PREMADES[0]!.look });
  expect(result.missing).toEqual([]);
  expect(result.layers).toEqual([['chest', 'lowerarml', 'lowerarmr']]);
  expect(result.held).toHaveLength(2);
  expect(result.after).toEqual(result.held);
  expect(result.peak).toBeGreaterThan(0);
  expect(result.peak).toBeLessThanOrEqual(3);
  expect(result.remaining).toBeLessThanOrEqual(0);
  expect(result.maps).toBeLessThanOrEqual(0);
});

test('the Rush Hour scarf unfurls at speed, stays pinned and rests under reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  await open(page, 7, { pace: 1 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(async ({ scene, look }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'day');
    stage.look({ x: 9, y: 6 }, true);
    stage.dress('scout', ['dash', 'coat']);
    await stage.addFigure('scout', look, { x: 9, y: 6 }, { x: 8, y: 5 });
  }, { scene: SCENES.metro!, look: PREMADES[0]!.look });
  const ends = () => page.evaluate(() => {
    const { stage } = window.redline;
    const cloth = stage.units.get('scout')!.actor.root.getObjectByName('scarf-ends') as import('three').Mesh;
    const pos = cloth.geometry.getAttribute('position');
    return { anchor: (pos.getZ(0) + pos.getZ(1)) / 2, tip: pos.getZ(pos.count - 1), height: pos.getY(pos.count - 1) };
  });
  const before = await ends();
  await page.evaluate(() => window.redline.stage.units.get('scout')!.actor.walk());
  await expect.poll(async () => (await ends()).height).toBeGreaterThan(before.height + 0.19);
  expect((await ends()).anchor).toBeCloseTo(before.anchor, 4);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => (await ends()).height).toBeLessThan(before.height + 0.1);
  const resting = await ends();
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect(await ends()).toEqual(resting);
});

test('the quilt uses a patch of its wearer’s shirt, lifts in motion and hangs still under the mail tube', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  await open(page, 7, { pace: 1 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const outfit = await page.evaluate(async ({ scene, look }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'day');
    stage.look({ x: 9, y: 6 }, true);
    await stage.addFigure('nurse', look, { x: 9, y: 6 }, { x: 8, y: 5 });
    const actor = stage.units.get('nurse')!.actor;
    const cape = actor.root.getObjectsByProperty('visible', true).find(o => /_(Cape|Cloak)$/.test(o.name))!;
    stage.dress('nurse', ['quilt', 'dash']);
    const cloth = actor.root.getObjectByName('patchwork') as import('three').Mesh;
    const colors = cloth.geometry.getAttribute('color');
    let matching = 0;
    for (let i = 0; i < colors.count; i++) {
      if (colors.getX(i) === 0 && colors.getY(i) === 1 && colors.getZ(i) === 0) matching++;
    }
    const covered = !cape.visible;
    stage.dress('nurse', []);
    const restored = cape.visible && !actor.root.getObjectByName('patchwork');
    stage.dress('nurse', ['quilt', 'dash']);
    actor.walk();
    return { matching, covered, restored };
  }, { scene: SCENES.metro!, look: { ...PREMADES.find(h => h.id === 'maren')!.look, cloth: '#00ff00' } });
  expect(outfit).toMatchObject({ covered: true, restored: true });
  expect(outfit.matching).toBeGreaterThan(0);
  const lift = () => page.evaluate(() => window.redline.stage.units.get('nurse')!.actor.root.getObjectByName('patchwork')!.rotation.x);
  await expect.poll(lift).toBeGreaterThan(0.19);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(lift).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(lift).toBeGreaterThan(0.19);
  await page.evaluate(async () => {
    const { stage } = window.redline;
    stage.dress('nurse', ['quilt', 'mail-tube']);
    await stage.wait(0.3);
  });
  expect(await lift()).toBe(0);
});

test('a diagonal cut steps into reach without moving the tile, and respects reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { pace: 1 });
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const result = await page.evaluate(async scene => {
      const { stage, heroes } = window.redline;
      const captain = heroes.find(c => c.id === 'maren')!;
      await stage.load(scene, 'night');
      const unit = (await stage.addUnit({ ...captain, pos: { x: 8, y: 7 } }))!;
      await stage.addUnit({ ...heroes[1]!, id: 'other', pos: { x: 9, y: 6 } });
      const feet = unit.actor.root.position.clone();
      const body = unit.actor.root.getObjectByName('actor-body')!;
      await stage.strike(captain.id, 'other', captain.attacks[0]!, 3, () => {});
      const trail = stage.effects.root.getObjectByName('blade-trail');
      const contact = {
        step: body.position.length(), trail: !!trail, anchored: unit.actor.root.position.equals(feet),
        overTiles: stage.effects.root.renderOrder > unit.ring.renderOrder,
      };
      await stage.wait(0.64);
      return { ...contact, settled: body.position.length() === 0 && !stage.effects.root.children.length };
    }, SCENES.metro!);
    expect(result).toMatchObject({ trail: !reduced, anchored: true, overTiles: true, settled: true });
    if (reduced) expect(result.step).toBe(0);
    else expect(result.step).toBeGreaterThan(0.5);
  }
});

test('a short blade and a long spear meet the same target and their trails follow the actual tips', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  const { toCreature } = await import('../../src/rules/character');
  const fighters = ['dagger', 'spear', 'maul', 'hatchet', 'glaive'].map(main => toCreature({
    ...PREMADES.find(p => p.id === (main === 'dagger' ? 'pip' : main === 'hatchet' ? 'grukka' : 'maren'))!,
    hands: main === 'hatchet' ? { main, off: main } : { main },
  }));
  await open(page, 7, { pace: 1 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const hits = await page.evaluate(async ({ scene, fighters }) => {
    const { stage, heroes } = window.redline;
    await stage.load(scene, 'night');
    const target = (await stage.addUnit({ ...heroes[0]!, id: 'other', pos: { x: 9, y: 6 } }))!;
    const hits = [];
    // Reuse the title party's IDs straight away. Its last model to finish
    // loading must not turn these new actors in the middle of an attack.
    for (const [i, c] of fighters.entries()) {
      const hand = i === 3 ? 'off' : 'main';
      const attack = c.attacks.find(a => a.hand === hand && !a.range)!;
      const { actor, ring, proxy } = (await stage.addUnit({ ...c, pos: { x: 8, y: 7 } }))!;
      const start = actor.root.position.clone();
      const grip = actor.grip(hand)!;
      const tip = start.clone().set(0, [0.981, 2.06, 1.71, 0.971, 2.325][i]!, 0);
      await stage.strike(c.id, 'other', attack, 2, () => {});
      grip.localToWorld(tip);
      const trace = stage.effects.root.children[0] as import('three').Mesh | undefined;
      const vertices = trace?.geometry.getAttribute('position');
      let nearest = Infinity;
      const point = tip.clone();
      if (vertices && trace) {
        for (let j = 0; j < vertices.count; j++) {
          point.fromBufferAttribute(vertices, j);
          nearest = Math.min(nearest, trace.localToWorld(point).distanceTo(tip));
        }
      }
      const gap = tip.setY(0).distanceTo(target.actor.root.position);
      const fixed = actor.root.position.equals(start) && ring.position.x === 0 && proxy.position.z === 0;
      await stage.wait(0.76);
      hits.push({ gap, nearest, fixed, name: trace?.name, clear: !stage.effects.root.children.length });
    }
    return hits;
  }, { scene: SCENES.metro!, fighters });
  expect(hits.map(h => h.name)).toEqual(['thrust-trail', 'thrust-trail', 'hammer-trail', 'blade-trail', 'blade-trail']);
  for (const h of hits) {
    expect(h).toMatchObject({ fixed: true, clear: true });
    expect(h.nearest, h.name).toBeLessThan(0.26);
  }
  for (const h of hits.slice(0, 2)) expect(h.gap).toBeLessThan(0.37);
});

test('the defender clears a missed stroke before contact and plants their feet back on their own tile', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { pace: 1 });
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const result = await page.evaluate(async scene => {
      const { stage, heroes } = window.redline;
      await stage.load(scene, 'night');
      const captain = heroes.find(c => c.id === 'maren')!;
      const a = (await stage.addUnit({ ...captain, pos: { x: 8, y: 7 } }))!.actor;
      const b = (await stage.addUnit({ ...captain, id: 'guard', pos: { x: 9, y: 6 } }))!.actor;
      const feet = b.root.position.clone(), away = feet.clone().sub(a.root.position).normalize();
      b.face(a.root.position.x, a.root.position.z, true);
      const head = b.root.getObjectByName('head')!;
      const distance = () => head.getWorldPosition(feet.clone()).sub(feet).dot(away);
      await stage.wait(0.25);
      const start = distance();
      await stage.strike(captain.id, 'guard', captain.attacks[0]!, 1, () => {});
      const missedBy = distance() - start;
      const fixed = b.root.position.equals(feet);
      await stage.wait(0.66);
      return { missedBy, fixed, settled: Math.abs(distance() - start) < 0.09 };
    }, SCENES.metro!);
    if (reduced) expect(Math.abs(result.missedBy)).toBeLessThan(0.09);
    else expect(result.missedBy).toBeGreaterThan(0.34);
    expect(result).toMatchObject({ fixed: true, settled: true });
  }
});

test('a wolf keeps its footing through the miss cue instead of dodging twice', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { spawnMonster } = await import('../../src/rules/monster');
  await open(page, 7, { pace: 1 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const steps = await page.evaluate(async ({ scene, wolf }) => {
    const { stage, heroes } = window.redline;
    await stage.load(scene, 'night');
    const captain = heroes.find(c => c.id === 'maren')!;
    await stage.addUnit({ ...captain, pos: { x: 8, y: 7 } });
    const { actor } = (await stage.addUnit({ ...wolf, pos: { x: 9, y: 6 } }))!;
    const body = actor.root.getObjectByName('actor-body')!;
    await stage.strike(captain.id, wolf.id, captain.attacks[0]!, 1, () => {});
    const clear = body.position.length();
    actor.dodge();
    const cue = body.position.length();
    await stage.wait(0.4);
    const rest = body.position.length();
    // At ten frames a second the wind-up starts between frames.
    actor.brace(0.33, true);
    for (let i = 0; i < 4; i++) actor.tick(0.1);
    return { clear, cue, rest, slow: body.position.length() };
  }, { scene: SCENES.ruin!, wolf: spawnMonster('wolf', 0) });
  expect(steps.clear).toBeGreaterThan(0.31);
  expect(steps.cue).toBe(steps.clear);
  expect(steps.rest).toBe(0);
  expect(steps.slow).toBeGreaterThan(0.31);
});

test('a sweep leads with the boot, a grapple with the free hand and a shove with the shield', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  const { toCreature } = await import('../../src/rules/character');
  const captain = PREMADES.find(b => b.id === 'maren')!;
  const free = toCreature({ ...captain, hands: { main: 'longsword' } });
  await open(page, 7, { pace: 1 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const poses = await page.evaluate(async ({ scene, free, shield }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    const mark = (await stage.addUnit({ ...free, id: 'other', pos: { x: 9, y: 6 } }))!.actor.root.position;
    const poses = [];
    for (const move of ['trip', 'grapple', 'shove'] as const) {
      const unit = (await stage.addUnit({ ...(move === 'shove' ? shield : free), pos: { x: 8, y: 7 } }))!;
      const { actor } = unit, foot = actor.root.getObjectByName('footl')!, hand = actor.grip('off')!;
      const feet = actor.root.position.clone();
      await stage.maneuver(free.id, 'other', move, 2);
      const leg = foot.getWorldPosition(feet.clone()), arm = hand.getWorldPosition(feet.clone());
      const raised = leg.y;
      poses.push({ raised, foot: leg.setY(0).distanceTo(mark), hand: arm.setY(0).distanceTo(mark),
        shield: hand.children.some(o => o.visible && !!o.userData.gear),
        clean: actor.root.position.equals(feet) && stage.effects.root.children.length === 0 });
      await stage.wait(0.5);
    }
    return poses;
  }, { scene: SCENES.metro!, free, shield: toCreature(captain) });
  expect(poses.every(p => p.clean)).toBe(true);
  expect(poses[0]!.raised).toBeGreaterThan(0.22);
  expect(poses[0]!.foot).toBeLessThan(poses[0]!.hand);
  expect(poses[1]!.shield).toBe(false);
  expect(poses[2]!.shield).toBe(true);
  for (const p of poses.slice(1)) expect(p.hand).toBeLessThan(0.63);
});

test('a guard steps to the near shoulder, takes the blow and returns to the same raised stance', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { pace: 1 });
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const result = await page.evaluate(async scene => {
      const { stage, heroes } = window.redline;
      await stage.load(scene, 'night');
      const captain = heroes.find(c => c.id === 'maren')!;
      const guard = (await stage.addUnit({ ...captain, pos: { x: 3, y: 7 } }))!.actor;
      const ally = (await stage.addUnit({ ...captain, id: 'friend', pos: { x: 4, y: 7 } }))!.actor;
      await stage.addUnit({ ...captain, id: 'threat', pos: { x: 5, y: 7 } });
      const start = guard.root.position.clone(), body = guard.root.getObjectByName('actor-body')!;
      guard.face(ally.root.position.x, ally.root.position.z, true);
      await stage.wait(0.33);
      const down = guard.blockPoint(false);
      guard.defend(true, false, ally);
      await stage.wait(0.36);
      const raised = guard.blockPoint(false);
      await stage.intercept('maren', 'friend', 'threat', false);
      const chip = stage.effects.root.getObjectByName('shield-impact')!;
      const atGrip = chip.position.distanceTo(guard.blockPoint(false));
      const step = body.position.length(), fixed = guard.root.position.equals(start), scale = chip.scale.x;
      guard.defend(true, false);
      await stage.wait(0.09);
      const spread = chip.scale.x - scale;
      await stage.wait(0.68);
      const returned = guard.blockPoint(false).distanceTo(raised);
      const clear = !guard.root.getObjectByName('guard-link') && !chip.parent && body.position.length() === 0;
      guard.defend(false, true);
      await stage.wait(0.46);
      const lowered = guard.blockPoint(false).distanceTo(down);
      const ward = guard.root.getObjectByName('glass-ward')!;
      await stage.intercept('maren', 'maren', 'threat', true);
      const glass = stage.effects.root.getObjectByName('shield-impact')!;
      const contact = glass.position.distanceTo(ward.getWorldPosition(start.clone()));
      stage.tactical(false);
      await stage.wait(0.42);
      return { atGrip, step, fixed, spread, returned, clear, lowered, up: down.distanceTo(raised), contact, spent: !ward.parent && !glass.parent };
    }, SCENES.metro!);
    expect(result).toMatchObject({ fixed: true, clear: true, spent: true });
    expect(result.atGrip).toBeLessThan(0.01);
    expect(result.contact).toBeLessThan(0.01);
    expect(result.up).toBeGreaterThan(0.32);
    expect(result.returned).toBeLessThan(0.12);
    expect(result.lowered).toBeLessThan(0.12);
    if (reduced) expect(result).toMatchObject({ step: 0, spread: 0 });
    else {
      expect(result.step).toBeGreaterThan(1);
      expect(result.spread).toBeGreaterThan(0.1);
    }
  }
});

test('wear travels with the shield through a swap, with no cracks on another copy', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page);
  const result = await page.evaluate(async scene => {
    const { stage, heroes } = window.redline;
    await stage.load(scene, 'night');
    const captain = heroes.find(c => c.id === 'maren')!;
    const other = (await stage.addUnit({ ...captain, id: 'friend', pos: { x: 4, y: 7 } }))!.actor;
    const marks = [];
    for (const [hp, mark] of [[19, 'dented'], [10, 'broken'], [0, 'shattered']] as const) {
      const { actor } = (await stage.addUnit({ ...captain, shield: { ...captain.shield!, hp }, pos: { x: 3, y: 7 } }))!;
      const name = mark + '-shield', hand = actor.grip('off')!, damaged = hand.getObjectByName(name);
      const isolated = !!damaged && !other.root.getObjectByName(name);
      await actor.equip({ main: 'bow' });
      const gone = !hand.getObjectByName(name);
      await actor.equip({ main: 'sword', shield: 'steel-shield' });
      marks.push(isolated && gone && !hand.getObjectByName(name) && hand.children.some(o => o.userData.gear && o.visible));
    }
    return marks;
  }, SCENES.metro!);
  expect(result).toEqual([true, true, true]);
});

test('projectiles match the weapon and release the temporary shot and launcher', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  const { toCreature } = await import('../../src/rules/character');
  const hero = PREMADES.find(p => p.id === 'grukka')!;
  const shots = ['hatchet', 'spear', 'shortbow', 'crossbow'].map(main =>
    toCreature({ ...hero, hands: { main } }).attacks.find(a => a.range)!);
  await open(page, 7, { pace: 1 });
  const result = await page.evaluate(async ({ scene, shots }) => {
    const { stage, heroes } = window.redline;
    await stage.load(scene, 'night');
    const unit = (await stage.addUnit({ ...heroes[0]!, id: 'thrower', pos: { x: 6, y: 7 } }))!;
    await stage.addUnit({ ...heroes[1]!, id: 'other', pos: { x: 10, y: 7 } });
    const gear = () => unit.actor.root.getObjectsByProperty('visible', true).filter(o => o.userData.gear).length;
    const before = gear(), flights = [];
    for (const shot of shots) {
      let flight: string | undefined, clearedHand = false;
      const capture = () => {
        flight = stage.effects.root.children.find(o => o.name.startsWith('flying-'))?.name;
        clearedHand = gear() < before;
      };
      stage.effects.root.addEventListener('childadded', capture);
      await stage.strike('thrower', 'other', shot, 2, () => {});
      stage.effects.root.removeEventListener('childadded', capture);
      flights.push({ flight, clearedHand, restored: gear() === before && !stage.effects.root.children.length });
    }
    return flights;
  }, { scene: SCENES.metro!, shots });
  expect(result).toEqual(['axe', 'spear', 'arrow', 'quarrel'].map(name => ({
    flight: 'flying-' + name, clearedHand: true, restored: true,
  })));
});

test('connected slicks cover their shared edge, leave dry tiles clear and drain on a scene change', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const result = await page.evaluate(async ({ metro, next }) => {
    const { stage } = window.redline, { renderer, world } = stage;
    await stage.load(metro, 'night');
    stage.survey({ x: 9, y: 10.5 }, 0.51);
    const gl = renderer.getContext(), canvas = renderer.domElement;
    const frame = async () => {
      const start = renderer.info.render.frame;
      while (renderer.info.render.frame < start + 3) await new Promise(requestAnimationFrame);
    };
    // Two occupied squares, their join, and the dry ground on the far side.
    const read = async () => {
      await frame();
      return [8.42, 9, 9.67, 10.2].map(x => {
        const p = stage.project(world.position.clone().set(x * 2, 0.035, 21));
        const pixels = new Uint8Array(8 * 8 * 4);
        gl.readPixels(p.x * canvas.width / canvas.clientWidth - 4, canvas.height - p.y * canvas.height / canvas.clientHeight - 4, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let red = 0;
        for (let i = 0; i < pixels.length; i += 4) red += pixels[i]!;
        return red;
      });
    };
    const a = { x: 8, y: 10 }, b = { x: 9, y: 10 };
    const dry = await read();
    const base = renderer.info.render.calls;
    stage.slicken([a, b], []);
    const water = await read(), waterCalls = renderer.info.render.calls - base;
    const rings = world.getObjectByName('splash-rings') as import('three').InstancedMesh;
    const still = rings.instanceMatrix.version;
    await frame();
    const frozen = still === rings.instanceMatrix.version;
    stage.slicken([], [a, b, a]);
    const oil = await read();
    const squares = (world.getObjectByName('oil-surface') as import('three').Mesh).geometry.getAttribute('position').count / 4;
    const memory = renderer.info.memory.geometries;
    for (let i = 0; i < 4; i++) {
      stage.slicken([a], [b]); await frame();
      stage.slicken([], [a, b]); await frame();
    }
    const extra = renderer.info.memory.geometries - memory;
    await stage.load(next, 'night');
    const cleared = !world.getObjectByName('october-repair') && !world.getObjectByName('splash-rings')
      && !world.getObjectByName('water-surface')?.visible && !world.getObjectByName('oil-surface')?.visible;
    return { dry, water, oil, waterCalls, squares, extra, frozen, cleared };
  }, { metro: SCENES.metro!, next: SCENES.tavern! });
  // One draw for the entire water surface and one for the ceiling splashes.
  expect(result).toMatchObject({ squares: 2, extra: 0, waterCalls: 2, frozen: true, cleared: true });
  for (const sample of [result.water, result.oil]) {
    for (let i = 0; i < 3; i++) expect(Math.abs(sample[i]! - result.dry[i]!)).toBeGreaterThan(200);
    expect(sample[3]).toBe(result.dry[3]);
  }
});

test('big spell footprints and burning oil stay batched and clear on a scene change', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { burst } = await import('../../src/rules/grid');
  const { SPELLS } = await import('../../src/rules/data/spells');
  const cells = burst({ x: 10, y: 7 }, 30);
  await open(page, 7, { pace: 0.1 });
  const result = await page.evaluate(async ({ scene, cells, spell }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    const info = stage.renderer.info;
    const frame = async () => {
      const start = info.render.frame;
      while (info.render.frame < start + 3) await new Promise(requestAnimationFrame);
      return info.render.calls;
    };
    const base = await frame();
    const origin = stage.world.position.clone().set(21, 1, 15);
    stage.effects.spell(spell, origin, [], cells, undefined);
    stage.effects.tick(0.39);
    const area = await frame() - base;
    const lit = stage.world.getObjectByName('light-motes')?.visible;
    stage.effects.clear();
    const memory = info.memory.geometries;
    for (let i = 0; i < 4; i++) {
      stage.burn(cells);
      await frame();
    }
    const oil = await frame() - base;
    const leaked = info.memory.geometries - memory;
    await stage.load(scene, 'night');
    return { area, lit, oil, leaked, clear: !stage.world.getObjectByName('oil-flames') && !stage.effects.root.children.length };
  }, { scene: SCENES.metro!, spell: SPELLS.heal!, cells });
  expect(result).toMatchObject({ lit: true, oil: 2, clear: true });
  expect(result.area).toBeGreaterThanOrEqual(2);
  expect(result.area).toBeLessThanOrEqual(3);
  expect(result.leaked).toBeLessThanOrEqual(2);
});

test('electricity fades without blinking and repeated shards take separate paths', async ({ page }) => {
  const { PITCH } = await import('../../src/render/projection');
  const { SCENES } = await import('../../src/world/scenes');
  const { SPELLS } = await import('../../src/rules/data/spells');
  await open(page);
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const result = await page.evaluate(async ({ scene, spells, pitch }) => {
      const { stage } = window.redline;
      await stage.load(scene, 'night');
      const fx = stage.effects;
      const from = stage.world.position.clone().set(13, 1, 15), to = from.clone().setX(21);
      fx.spell(spells.arc, from, [to], [], undefined);
      const arc = fx.root.getObjectByName('electric-discharge') as import('three').Mesh<import('three').BufferGeometry, import('three').Material>;
      let fading = true;
      for (let i = 0; i < 19; i++) {
        const previous = arc.material.opacity;
        fx.tick(0.02);
        fading &&= arc.visible && arc.material.opacity <= previous;
      }
      fx.clear();
      fx.spell(spells.barrage, from, [to, to, to], [], undefined);
      fx.tick(0.16);
      const shards = fx.root.getObjectsByProperty('name', 'light-missile');
      const paths = new Set(shards.map(shard => {
        const line = shard.getObjectByName('comet-tail') as import('three').Mesh;
        const vertices = line.geometry.getAttribute('position');
        return vertices.getY(Math.floor(vertices.count / 2));
      }));
      const flying = shards.filter(s => s.children.some(o => o.visible && o.name !== 'comet-tail')).length;
      fx.clear();
      const low = from.clone().setY(0.55), close = low.clone().set(15, 0.45, 13);
      const fan = (count: number) => {
        fx.spell(spells.barrage, low, Array.from({ length: count }, () => close.clone()), [], undefined);
        fx.tick(0.16);
        const lines = fx.root.getObjectsByProperty('name', 'comet-tail') as import('three').Mesh[];
        const positions = lines.map(line => line.geometry.getAttribute('position'));
        const height = positions.map(v => {
          const i = Math.floor(v.count / 2);
          return v.getY(i) * Math.cos(pitch) - (v.getX(i) + v.getZ(i)) * Math.sin(pitch) * Math.SQRT1_2;
        });
        const floor = Math.min(...positions.map(v => Math.min(...Array.from({ length: v.count }, (_, i) => v.getY(i)))));
        fx.clear();
        return { paths: new Set(height).size, width: Math.max(...height) - Math.min(...height), floor };
      };
      const nine = fan(9);
      fx.spell(spells.barrage, low, [close, to, close.clone()], [], undefined);
      fx.tick(0.16);
      const split = fx.root.getObjectsByProperty('name', 'comet-tail') as import('three').Mesh[];
      const ends = split.map(line => {
        const v = line.geometry.getAttribute('position');
        return Math.round(v.getX(v.count - 1));
      });
      fx.clear();
      fx.spell(spells.shield, from, [from], [], undefined);
      fx.tick(0.25);
      const ward = fx.root.getObjectByName('spell-ward')?.visible;
      const particles = fx.root.children.filter(o => o.type === 'Points').length;
      fx.tick(2);
      return { fading, paths: paths.size, flying, ward, particles, remaining: fx.root.children.length, nine, ends };
    }, { scene: SCENES.metro!, pitch: PITCH, spells: { arc: SPELLS['electric-arc']!, barrage: SPELLS['force-barrage']!, shield: SPELLS.shield! } });
    expect(result).toMatchObject({ fading: true, paths: 3, flying: reduced ? 0 : 3, ward: true, particles: reduced ? 0 : 1, remaining: 0 });
    expect(result.nine.paths).toBe(9);
    expect(result.nine.floor).toBeGreaterThan(0);
    expect(result.nine.width).toBeGreaterThan(2);
    expect(result.nine.width).toBeLessThan(4);
    expect(result.ends.sort()).toEqual([15, 15, 21]);
  }
});

test('the night express covers the warned lane in one pass and stays still with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { pace: 0.1 });
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const result = await page.evaluate(async scene => {
      const { stage } = window.redline;
      await stage.load(scene, 'night');
      const fx = stage.effects, width = scene.map[0]!.length;
      stage.light(6, 3, width);
      const warning = stage.world.getObjectByName('express-warning')!;
      const draw = async () => {
        const start = stage.renderer.info.render.frame;
        while (stage.renderer.info.render.frame < start + 3) await new Promise(requestAnimationFrame);
        return stage.renderer.info.render.calls;
      };
      const base = await draw();
      fx.express(6, 3, width);
      const train = fx.root.getObjectByName('night-express') as import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>;
      let disposed = 0;
      train.geometry.addEventListener('dispose', () => disposed++);
      train.material.addEventListener('dispose', () => disposed++);
      fx.tick(0.24);
      const start = train.position.x;
      fx.tick(0.23);
      const moving = train.position.x > start, linedUp = train.position.z === warning.position.z;
      const calls = await draw() - base, opacity = train.material.opacity;
      fx.tick(1.2);
      return { moving, linedUp, calls, opacity, disposed, remaining: fx.root.children.length };
    }, SCENES.metro!);
    expect(result).toMatchObject({ moving: !reduced, linedUp: true, calls: 1, disposed: 2, remaining: 0 });
    expect(result.opacity).toBeGreaterThan(0.3);
    expect(result.opacity).toBeLessThan(1);
  }
});

test('live cables keep a steady bolt on every hazard in three draws with reduced motion', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { reduceMotion: true });
  const result = await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    stage.look({ x: 10, y: 8 }, true);
    const frame = async () => {
      const info = stage.renderer.info, start = info.render.frame;
      while (info.render.frame < start + 4) await new Promise(requestAnimationFrame);
      return info.render.calls;
    };
    const base = await frame();
    stage.wire([4, 6, 8, 10, 12].map(x => ({ x, y: 5 })));
    const calls = await frame() - base;
    const mesh = stage.world.getObjectByName('live-bolts') as import('three').InstancedMesh<import('three').BufferGeometry, import('three').Material>;
    const before = mesh.material.opacity;
    await frame();
    const steady = mesh.visible && mesh.material.opacity === before && before > 0.8;
    await stage.load(scene, 'night');
    return { count: mesh.count, calls, steady, clear: !stage.world.getObjectByName('live-cables') };
  }, SCENES.metro!);
  expect(result).toEqual({ count: 5, calls: 3, steady: true, clear: true });
});

test('the cab press lines up with every shared find and leaves a single print on the wearer', async ({ page }) => {
  const { FINDS } = await import('../../src/rules/boons');
  const { STAMPS } = await import('../../src/rules/stamps');
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  await open(page, 7, { reduceMotion: true });
  const result = await page.evaluate(async ({ scene, look, finds, stamps }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'day');
    const at = { x: 9, y: 6 };
    stage.look(at, true);
    await stage.addFigure('model', look, at, { x: 8, y: 5 });
    const actor = stage.units.get('model')!.actor;
    const frame = () => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    await frame();
    const memory = stage.renderer.info.memory, base = { ...memory };
    const issues: string[] = [];
    for (const [index, id] of finds.entries()) {
      const stamp = stamps[index % stamps.length]!;
      stage.stampPress(id, true, stamp, false);
      stage.dress('model', [id], { [id]: stamp });
      await frame();
      const bed = stage.world.getObjectByName('glove-box');
      const die = bed?.getObjectByName('press-die');
      const print = bed?.getObjectByName('in-press-' + id)?.getObjectByName('ink-' + stamp);
      if (!bed || !die || !print?.visible) issues.push(id + ': missing print');
      else {
        const contact = bed.worldToLocal(print.getWorldPosition(print.position.clone()));
        if (Math.abs(contact.x - die.position.x) > 0.0001 || Math.abs(contact.x) > 1.16 ||
          Math.abs(contact.y) > 0.86 || contact.z < 0) issues.push(id + ': missed die');
      }
      const marks = actor.root.getObjectsByProperty('name', 'ink-' + stamp);
      if (marks.length !== 1 || marks[0]?.parent?.name !== 'worn-' + id) issues.push(id + ': worn print');
      stage.dress('model', [id]);
      if (actor.root.getObjectByName('ink-' + stamp)) issues.push(id + ': old print');
      stage.stampPress(id, false, undefined, false);
      stage.dress('model', []);
    }
    await frame();
    return { issues, geometry: memory.geometries - base.geometries, textures: memory.textures - base.textures };
  }, {
    scene: SCENES.metro!, look: PREMADES[0]!.look, finds: FINDS.filter(id => id !== 'boots'),
    stamps: Object.keys(STAMPS) as (keyof typeof STAMPS)[],
  });
  expect(result.issues).toEqual([]);
  expect(result.geometry).toBeLessThanOrEqual(0);
  expect(result.textures).toBeLessThanOrEqual(0);
});

test('throwing the second hatchet leaves the first in Grukka’s right hand', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  const { toCreature } = await import('../../src/rules/character');
  const grukka = toCreature(PREMADES.find(b => b.id === 'grukka')!);
  await open(page, 7, { pace: 1 });
  const result = await page.evaluate(async ({ scene, grukka }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    const actor = (await stage.addUnit({ ...grukka, pos: { x: 3, y: 7 } }))!.actor;
    await stage.addUnit({ ...grukka, id: 'other', pos: { x: 7, y: 7 } });
    const held = () => (['main', 'off'] as const).map(hand => actor.grip(hand)!.children.some(o => o.userData.gear && o.visible));
    const observed: boolean[][] = [];
    const capture = () => { if (stage.effects.root.getObjectByName('flying-axe')) observed.push(held()); };
    stage.effects.root.addEventListener('childadded', capture);
    for (const hand of ['off', 'main']) {
      await stage.strike(grukka.id, 'other', grukka.attacks.find(a => a.hand === hand && a.range)!, 2, () => {});
      observed.push(held());
    }
    stage.effects.root.removeEventListener('childadded', capture);
    return observed;
  }, { scene: SCENES.metro!, grukka });
  expect(result).toEqual([[true, false], [true, true], [false, true], [true, true]]);
});

test('the draw hand pulls the string and the same arrow leaves the bow, even at speed', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { PREMADES } = await import('../../src/rules/premades');
  const { toCreature } = await import('../../src/rules/character');
  const { spawnMonster } = await import('../../src/rules/monster');
  const pip = PREMADES.find(p => p.id === 'pip')!;
  const archers = [toCreature({ ...pip, hands: { main: 'shortbow' } }), spawnMonster('skeleton-guard', 0)];
  await open(page, 7, { pace: 1 });
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const shots = await page.evaluate(async ({ scene, archers, pace }) => {
      const { stage } = window.redline;
      await stage.load(scene, 'night');
      stage.options.pace = pace;
      const shots = [];
      await stage.addUnit({ ...archers[0]!, id: 'mark', pos: { x: 8, y: 7 } });
      for (const c of archers) {
        const actor = (await stage.addUnit({ ...c, pos: { x: 4, y: 7 } }))!.actor;
        const shot = c.attacks.find(a => a.model === 'bow')!;
        const find = (name: string) => actor.root.getObjectByName(name);
        const start = actor.root.position.clone();
        let pull = 0, contact = Infinity, bend = 0, jump = Infinity, reused = false, wake = false;
        let carried: import('three').Object3D | undefined;
        const flight = () => {
          const flying = stage.effects.root.getObjectByName('flying-arrow')!;
          const shaft = flying.getObjectByName('arrow')!;
          reused = shaft === carried;
          jump = start.distanceTo(shaft.getWorldPosition(start.clone()));
          wake = flying.children.length > 1;
        };
        stage.effects.root.addEventListener('childadded', flight);
        const cues: string[] = [];
        await stage.strike(c.id, 'mark', shot, 2, cue => {
          cues.push(cue);
          if (cue !== 'shot') return;
          const grip = actor.grip('main')!.getWorldPosition(start.clone());
          const nock = find('nock')!;
          contact = nock.getWorldPosition(start.clone()).distanceTo(grip);
          pull = -nock.position.y;
          bend = find('stave')!.scale.y;
          carried = find('arrow')!;
          carried.getWorldPosition(start);
        });
        stage.effects.root.removeEventListener('childadded', flight);
        const restored = c.id === 'pip' ? find('bowstring')?.visible && find('stave')?.scale.y === 1
          : !find('bow') && actor.grip('main')!.children.some(o => o.userData.gear && o.visible);
        shots.push({ cues, pull, contact, bend, jump, reused, wake, restored, clear: !find('nock') && !find('arrow') && !stage.effects.root.children.length });
        stage.removeUnit(c.id);
      }
      return shots;
    }, { scene: SCENES.metro!, archers, pace: reduced ? 9 : 1 });
    for (const shot of shots) {
      expect(shot).toMatchObject({ cues: ['draw', 'shot'], restored: true, reused: true, clear: true, wake: !reduced });
      expect(shot.contact).toBeLessThan(0.01);
      expect(shot.pull).toBeGreaterThan(0.74);
      expect(shot.bend).toBeGreaterThan(1.16);
      expect(shot.jump).toBeLessThan(0.01);
    }
  }
});

test('the shambler, commuter and stalker keep their silhouettes on the move and after a fall', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { spawnMonster } = await import('../../src/rules/monster');
  await open(page, 7);
  const cast = await page.evaluate(async ({ scene, foes }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    const cast = [];
    for (const foe of foes) {
      const { actor } = (await stage.addUnit({ ...foe, pos: { x: 8, y: 7 } }))!;
      const origin = actor.root.position;
      actor.face(origin.x, origin.z + 1, true);
      const position = (joint: string) => actor.root.getObjectByName(joint)!.getWorldPosition(origin.clone()).sub(origin);
      const reach = () => position('handslotl').z;
      const mounting = (name: string) => actor.root.getObjectByName(name)?.parent?.name;
      actor.tick(0.35);
      const idle = reach();
      actor.walk(); actor.tick(0.25);
      const moving = reach();
      actor.step(); actor.tick(0.14);
      const stepping = reach();
      actor.rest(); actor.lie(true); actor.tick(0.4);
      const low = position('head').y;
      actor.lie(false); actor.tick(0.4);
      cast.push({ idle, moving, stepping, low, up: position('head').y, back: reach(), shroud: mounting('burial-cloth'),
        coin: mounting('ferry-coin'), phones: mounting('rush-hour-headphones'), claws: mounting('talons'), fangs: mounting('stalker-fangs') });
      stage.removeUnit(foe.id);
    }
    return cast;
  }, { scene: SCENES.metro!, foes: ['zombie-shambler', 'plague-zombie', 'ghoul-stalker'].map((id, i) => spawnMonster(id, i)) });
  expect(cast[0]).toMatchObject({ shroud: 'chest', coin: 'head' });
  expect(cast[1]).toMatchObject({ phones: 'head' });
  expect(cast[2]).toMatchObject({ claws: 'handslotl', fangs: 'head' });
  for (const pose of cast) {
    expect(pose.up).toBeGreaterThan(pose.low + 0.45);
    expect(Math.min(pose.idle, pose.moving, pose.stepping, pose.back)).toBeGreaterThan(0.34);
  }
});

test('Jaws, Claw and Fist land with the right body part while the sword stays back', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { spawnMonster } = await import('../../src/rules/monster');
  const foes = ['plague-zombie', 'zombie-shambler', 'ghoul-stalker', 'skeletal-champion', 'wight', 'ruffian-foe', 'goblin-pyro']
    .map((id, i) => spawnMonster(id, i));
  await open(page, 7, { pace: 2 });
  for (const still of [false, true]) {
    await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
    const contacts = await page.evaluate(async ({ scene, foes, still }) => {
      const { stage, heroes } = window.redline;
      await stage.load(scene, 'night');
      const mark = (await stage.addUnit({ ...heroes.find(c => c.id === 'maren')!, pos: { x: 9, y: 6 } }))!.actor.root.position;
      const contacts = [];
      for (const foe of foes) {
        const { actor } = (await stage.addUnit({ ...foe, pos: { x: 8, y: 7 } }))!;
        const origin = actor.root.position.clone(), body = actor.root.getObjectByName('actor-body')!;
        const armed = !!foe.attacks[0]!.model;
        for (const attack of foe.attacks.filter(a => a.traits.includes('unarmed'))) {
          const bite = attack.name === 'Jaws';
          const point = bite ? body.getObjectByName('head')! : actor.grip(armed || attack.name === 'Claw' ? 'off' : 'main')!;
          const at = () => point.localToWorld(bite ? origin.clone().set(0, 0.22, 0.51) : origin.clone().set(0, 0.14, 0));
          const cues: string[] = [];
          await stage.strike(foe.id, 'maren', attack, 2, cue => cues.push(cue));
          const contact = at(), height = contact.y, gap = contact.setY(0).distanceTo(mark);
          const travel = body.position.length(), trail = stage.effects.root.children.some(o => o.name.endsWith('-trail'));
          const weaponGap = armed ? actor.grip('main')!.localToWorld(origin.clone().set(0, 1, 0)).setY(0).distanceTo(mark) : null;
          await stage.wait(0.84);
          const returned = !body.position.length() && actor.root.position.equals(origin);
          let miss = null;
          if (!still && foe === foes[0]) {
            await stage.strike(foe.id, 'maren', attack, 1, () => {});
            miss = at().setY(0).distanceTo(mark);
            await stage.wait(0.84);
          }
          contacts.push({ name: foe.name + ' ' + attack.name, bite, cues, gap, height, travel, trail, weaponGap, returned, miss });
        }
        stage.removeUnit(foe.id);
      }
      return contacts;
    }, { scene: SCENES.metro!, foes, still });
    expect(contacts).toHaveLength(10);
    for (const hit of contacts) {
      expect(hit.cues, hit.name).toEqual([hit.bite ? 'bite' : 'swing']);
      expect(hit.trail, hit.name).toBe(false);
      expect(hit.returned, hit.name).toBe(true);
      if (still) expect(hit.travel, hit.name).toBe(0);
      else {
        expect(hit.gap, hit.name).toBeLessThan(0.56);
        expect(hit.height, hit.name).toBeGreaterThan(0.59);
        expect(hit.height, hit.name).toBeLessThan(1.65);
        if (hit.weaponGap !== null) expect(hit.weaponGap, hit.name).toBeGreaterThan(1.2);
        if (hit.miss !== null) expect(hit.miss, hit.name).toBeGreaterThan(1);
      }
    }
  }
});

test('the Skeletal Giant lowers its horns and the Zombie Brute reaches with its fist', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { spawnMonster } = await import('../../src/rules/monster');
  await open(page, 7, { pace: 2 });
  for (const still of [false, true]) {
    await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
    const hits = await page.evaluate(async ({ scene, foes, still }) => {
      const { stage, heroes } = window.redline;
      await stage.load(scene, 'night');
      const mark = (await stage.addUnit({ ...heroes.find(c => c.id === 'maren')!, pos: { x: 10, y: 6 } }))!.actor.root.position;
      const hits = [];
      for (const foe of foes) {
        const horns = foe.attacks.length > 1;
        const { actor } = (await stage.addUnit({ ...foe, pos: { x: horns ? 8 : 7, y: 7 } }))!;
        const origin = actor.root.position.clone(), body = actor.root.getObjectByName('actor-body')!;
        const tip = actor.root.getObjectByName(horns ? 'horn-tip' : 'knuckle');
        if (!tip) throw new Error('Missing contact point for ' + foe.name);
        const at = () => tip.getWorldPosition(origin.clone());
        const before = at().y;
        await stage.strike(foe.id, 'maren', foe.attacks.at(-1)!, 2, () => {});
        const contact = at();
        const trail = stage.effects.root.children.some(o => o.name === 'blade-trail');
        const travel = body.position.length();
        await stage.wait(0.85);
        const returned = body.position.length() === 0 && actor.root.position.equals(origin);
        hits.push({ before, trail, travel, y: contact.y, gap: contact.setY(0).distanceTo(mark), returned });
        if (horns && !still) {
          // The taller wielder has to finish the cut below a rider's head.
          stage.place(foe.id, { x: 7, y: 8 });
          await stage.strike(foe.id, 'maren', foe.attacks[0]!, 2, () => {});
          const blade = actor.grip('main')!.localToWorld(origin.clone().set(0, 2.325, 0));
          const height = blade.y, distance = blade.setY(0).distanceTo(mark);
          if (height > 2 || height < 0.5 || distance > 0.65) throw new Error(`Glaive contact at height ${height}, gap ${distance}`);
          await stage.wait(0.85);
        }
        stage.removeUnit(foe.id);
      }
      return hits;
    }, { scene: SCENES.metro!, still, foes: [spawnMonster('skeletal-giant', 0), spawnMonster('zombie-brute', 1)] });
    expect(hits[0]!.before).toBeGreaterThan(hits[0]!.y + 1.4);
    for (const hit of hits) {
      expect(hit.trail).toBe(false);
      expect(hit.returned).toBe(true);
      if (still) expect(hit.travel).toBe(0);
      else {
        expect(hit.gap).toBeLessThan(0.76);
        expect(hit.y).toBeGreaterThan(0.55);
        expect(hit.y).toBeLessThan(1.98);
      }
    }
  }
});

test('fangs, stinger and pseudopod reach a diagonal defender without moving the creature’s square', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { spawnMonster } = await import('../../src/rules/monster');
  await open(page, 7, { pace: 2 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const results = await page.evaluate(async ({ scene, foes }) => {
    const { stage, heroes } = window.redline;
    await stage.load(scene, 'night');
    const mark = (await stage.addUnit({ ...heroes.find(c => c.id === 'maren')!, pos: { x: 9, y: 6 } }))!.actor.root.position;
    const hits = [];
    for (const foe of foes) {
      const { actor } = (await stage.addUnit({ ...foe, pos: { x: 8, y: 7 } }))!;
      const origin = actor.root.position.clone(), body = actor.root.getObjectByName('actor-body')!;
      const at = () => actor.root.getObjectByName('strike-point')!.getWorldPosition(origin.clone());
      const cues: string[] = [];
      await stage.strike(foe.id, 'maren', foe.attacks[0]!, 2, cue => cues.push(cue));
      const contact = at();
      await stage.wait(0.48);
      const returned = body.position.length() === 0 && actor.root.position.equals(origin);
      actor.lie(true); actor.tick(0);
      const height = () => actor.root.getObjectByName('ooze-body')?.scale.y ?? at().y;
      const low = height();
      actor.lie(false); actor.tick(0);
      const up = height();
      actor.fall(true);
      const down = at();
      actor.tick(0.8);
      const settled = down.distanceTo(at());
      hits.push({ name: foe.name, cues, y: contact.y, gap: contact.setY(0).distanceTo(mark), returned, low, up, settled });
      stage.removeUnit(foe.id);
    }
    return hits;
  }, { scene: SCENES.metro!, foes: ['giant-rat', 'wolf', 'sewer-ooze', 'imp'].map((id, i) => spawnMonster(id, i)) });
  expect(results.flatMap(hit => hit.cues)).toEqual(['bite', 'bite', 'surge', 'sting']);
  for (const hit of results) {
    expect(hit.y, hit.name).toBeGreaterThan(0.33);
    expect(hit.gap, hit.name).toBeLessThan(0.79);
    expect(hit.returned, hit.name).toBe(true);
    expect(hit.low, hit.name).toBeLessThan(hit.up);
    expect(hit.settled, hit.name).toBeLessThan(0.001);
  }
});

test('reduced motion keeps a biting wolf planted and settles the fall immediately', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { spawnMonster } = await import('../../src/rules/monster');
  await open(page, 7, { pace: 1 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const result = await page.evaluate(async ({ scene, wolf }) => {
    const { stage, heroes } = window.redline;
    await stage.load(scene, 'night');
    const target = (await stage.addUnit({ ...heroes[0]!, pos: { x: 9, y: 6 } }))!;
    const { actor } = (await stage.addUnit({ ...wolf, pos: { x: 8, y: 7 } }))!;
    const mark = target.actor.root.position;
    actor.face(mark.x, mark.z, true);
    const at = () => actor.root.getObjectByName('animal-head')!.getWorldPosition(mark.clone());
    await stage.wait(0.06);
    const before = at();
    await stage.strike(wolf.id, heroes[0]!.id, wolf.attacks[0]!, 2, () => {});
    const during = at();
    actor.fall();
    await stage.wait(0.05);
    const down = at();
    await stage.wait(0.6);
    return { reach: before.distanceTo(during), drop: before.y - down.y, drift: down.distanceTo(at()) };
  }, { scene: SCENES.metro!, wolf: spawnMonster('wolf', 0) });
  expect(result.reach).toBeLessThan(0.01);
  expect(result.drop).toBeGreaterThan(0.6);
  expect(result.drift).toBeLessThan(0.001);
});

test('a burst waits for its projectile and can be cleared in flight', async ({ page }) => {
  const { SPELLS } = await import('../../src/rules/data/spells');
  await open(page);
  for (const still of [false, true]) {
    await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
    const result = await page.evaluate(spell => {
      const { stage } = window.redline, fx = stage.effects;
      const from = stage.world.position.clone().set(13, 1, 15), to = from.clone().setX(21);
      const cast = () => fx.spell(spell, from, [], [{ x: 10, y: 7 }], to);
      const visible = () => fx.root.getObjectByName('spell-acid')?.visible;
      const hit = cast();
      fx.tick(0.15);
      const early = visible();
      fx.tick(hit - 0.15);
      const landed = visible();
      fx.clear();
      cast();
      fx.tick(0.1);
      fx.clear();
      fx.tick(0.3);
      return { early, landed, remaining: fx.root.children.length };
    }, SPELLS['caustic-blast']!);
    expect(result).toEqual({ early: still, landed: true, remaining: 0 });
  }
});

test('a returning staff strikes with its head, follows the moving hand back, and survives an interrupted flight', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { SPELLS } = await import('../../src/rules/data/spells');
  await open(page);
  for (const still of [false, true]) {
    await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
    const result = await page.evaluate(async ({ spell, scene }) => {
      const { stage, heroes } = window.redline;
      await stage.load(scene, 'night');
      const { actor } = (await stage.addUnit({ ...heroes[0]!, pos: { x: 3, y: 7 } }))!;
      await actor.equip({ main: 'staff' });
      const from = stage.middle(heroes[0]!.id), target = from.clone().setX(from.x + 8);
      const cast = actor.cast(false), fx = stage.effects;
      actor.tick(cast.hit);
      const held = cast.gear!;
      const hit = fx.spell(spell, from, [target], [], undefined, cast);
      const staff = fx.root.getObjectByName('returning-weapon');
      const threw = !!staff && !held.visible;
      fx.tick(hit);
      const tip = staff?.localToWorld(from.clone().set(0, 1, 0)).distanceTo(target);
      const gap = staff?.position.distanceTo(target);
      actor.tick(hit * 1.99);
      fx.tick(hit * 0.99);
      const caught = staff?.position.distanceTo(held.getWorldPosition(from.clone()));
      fx.clear();
      return { threw, tip, gap, caught, restored: held.visible && held.parent === actor.grip('main') && !fx.root.children.length };
    }, { spell: SPELLS['hand-of-the-apprentice']!, scene: SCENES.metro! });
    expect(result).toMatchObject({ threw: !still, restored: true });
    if (!still) {
      expect(result.gap).toBeGreaterThan(0.9);
      expect(result.tip).toBeLessThan(0.42);
      expect(result.caught).toBeLessThan(0.25);
    }
  }
});

test('class spells have separate silhouettes, settle under reduced motion and release their geometry', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { burst } = await import('../../src/rules/grid');
  const { SPELLS } = await import('../../src/rules/data/spells');
  const spells = ['gravity-well', 'dawn-bell', 'miss-a-beat'].map(id => SPELLS[id]!);
  await open(page, 5, { pace: 0.1 });
  const results = await page.evaluate(async ({ spells, scene, cells }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'night');
    const { world, effects, renderer } = stage;
    const at = { x: 8, y: 6 };
    stage.look(at, true);
    const frame = async () => {
      const start = renderer.info.render.frame;
      while (renderer.info.render.frame < start + 2) await new Promise(requestAnimationFrame);
      return renderer.info.render.calls;
    };
    const base = await frame(), start = renderer.info.memory.geometries;
    const center = world.position.clone().set(17, 1, 13);
    const results = [];
    for (const still of [false, true]) for (const spell of spells) {
      stage.options.reduceMotion = still;
      const point = spell.id === 'gravity-well' ? center.clone().setY(0.4) : undefined;
      const bard = spell.id === 'miss-a-beat';
      effects.spell(spell, center, [center.clone().setX(19), center.clone().setZ(15)], bard ? [] : cells, point);
      effects.tick(0.48);
      const extra = (await frame()) - base;
      const models = effects.root.getObjectsByProperty('name', spell.id);
      // The map floor uses transparent cutouts. A nested group with a
      // lower render order is painted under it, even at the right height.
      const orders: number[] = [];
      for (const model of models) model.traverse(o => { if (o.type === 'Group') orders.push(o.renderOrder); });
      const overFloor = orders.every(n => n >= effects.root.renderOrder);
      const poses = () => models.flatMap(m => m.children.map(obj => obj.matrixWorld.toArray()));
      const first = JSON.stringify(poses());
      effects.tick(0.15);
      await frame();
      const moving = JSON.stringify(poses()) !== first;
      effects.tick(4);
      await frame();
      results.push({ spell: spell.id, models: models.length, overFloor, extra, still, moving, left: effects.root.children.length, leaked: renderer.info.memory.geometries - start });
    }
    return results;
  }, { spells, scene: SCENES.metro!, cells: burst({ x: 8, y: 6 }, 10) });
  for (const result of results) {
    expect(result.models, result.spell).toBe(result.spell === 'miss-a-beat' ? 2 : 1);
    expect(result.overFloor, result.spell).toBe(true);
    expect(result.moving, result.spell).toBe(!result.still);
    expect(result.extra, result.spell).toBeLessThanOrEqual(18);
    expect(result.left).toBe(0);
    expect(result.leaked).toBeLessThanOrEqual(1);
  }
});

test('the night ferry swims under the platform, with an independent return light for each lamp', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page);
  await page.evaluate(async scene => {
    const { stage } = window.redline;
    await stage.load(scene, 'dusk');
    await stage.ferry(2, false);
  }, SCENES.saucer!);
  const deck = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    return ['saucer-head', 'saucer-paddle', 'lit-star', 'lit-gull', 'lit-bell'].map(id => world.getObjectByName(id)?.visible);
  });
  expect(await deck()).toEqual([true, true, true, true, false]);
  await page.evaluate(() => window.redline.stage.ferry(3, false));
  expect(await deck()).toEqual([true, true, true, true, true]);
});

test('ranged creatures stay on their squares while a hook, coal or spark crosses the gap', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  const { spawnMonster } = await import('../../src/rules/monster');
  const monsters = ['mudhook', 'receiver', 'red-kite', 'night-shift', 'bell-ray'].map((name, i) => spawnMonster(name, i));
  await open(page, 7, { pace: 1 });
  const shots = await page.evaluate(async ({ scene, monsters }) => {
    const { stage } = window.redline;
    await stage.load(scene, 'dusk');
    await stage.addUnit({ ...monsters[1]!, id: 'target', pos: { x: 2, y: 3 } });
    const result = [];
    for (const monster of monsters) {
      const { actor } = (await stage.addUnit({ ...monster, pos: { x: 13, y: 4 } }))!;
      const body = actor.root.getObjectByName('actor-body')!;
      const flight: string[] = [];
      const capture = () => {
        const shot = stage.effects.root.children.find(o => o.name.startsWith('flying-'));
        if (shot) flight.push(shot.name);
      };
      stage.effects.root.addEventListener('childadded', capture);
      let travel = 0;
      const swing = stage.strike(monster.id, 'target', monster.attacks.find(a => a.range)!, 2, () => {});
      let done = false;
      void swing.then(() => { done = true; });
      do {
        await new Promise(requestAnimationFrame);
        travel = Math.max(travel, body.position.length());
      } while (!done);
      await swing;
      stage.effects.root.removeEventListener('childadded', capture);
      result.push({ model: !!actor.root.getObjectByName(monster.look.body), flight, stayed: travel < 1 });
      stage.removeUnit(monster.id);
    }
    return result;
  }, { scene: SCENES.saucer!, monsters });
  expect(shots).toEqual(['anchor', 'hook', 'towline', 'coal', 'spark'].map(name =>
    ({ model: true, flight: ['flying-' + name], stayed: true })));
});

test('the Memory Works has three numbered fires without duplicating the inn’s kettle', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { quality: 'high' });
  for (const id of ['kiln', 'tavern']) {
    const view = await page.evaluate(async scene => {
      const { stage } = window.redline;
      await stage.load(scene, scene.times[0]!);
      const render = stage.renderer.info.render, start = render.frame;
      while (render.frame < start + 5) await new Promise(requestAnimationFrame);
      const furnaces = [1, 2, 3].filter(n => stage.world.getObjectByName('furnace-' + n));
      return { calls: render.calls, furnaces, steam: !!stage.world.getObjectByName('kettle-steam'),
        racks: stage.world.getObjectsByProperty('name', 'shift-rack').length };
    }, SCENES[id]!);
    expect.soft(view.furnaces).toEqual(id === 'kiln' ? [1, 2, 3] : []);
    expect.soft(view.steam).toBe(id === 'tavern');
    expect.soft(view.racks).toBe(id === 'kiln' ? 1 : 0);
    if (id === 'kiln') expect.soft(view.calls).toBeLessThan(180);
  }
});

test('only the camp fire builds the cookware and animates supper steam', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { quality: 'high' });
  for (const [id, fires, meals] of [['siding', 1, 1], ['kiln', 3, 0], ['zero', 2, 0]] as const) {
    const kitchen = await page.evaluate(async scene => {
      const { stage } = window.redline;
      await stage.load(scene, scene.times[0]!);
      const count = (name: string) => stage.world.getObjectsByProperty('name', name).length;
      return { fires: count('camp-brazier'), pots: count('supper-pot'), pans: count('bread-pan'), steam: count('supper-steam') };
    }, SCENES[id]!);
    expect.soft(kitchen, id).toEqual({ fires, pots: meals, pans: meals, steam: meals });
  }
});

test('the exchange, orchard, birthday, club and court keep their moving parts within the scene budget', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { quality: 'high' });
  for (const [id, limit] of [['exchange', 135], ['orchard', 140], ['birthday', 185], ['annuity', 165], ['tidecourt', 120]] as const) {
    const result = await page.evaluate(async scene => {
      const { stage } = window.redline;
      await stage.load(scene, scene.times[0]!);
      const render = stage.renderer.info.render, start = render.frame;
      while (render.frame < start + 5) await new Promise(requestAnimationFrame);
      const count = (name: string) => stage.world.getObjectsByProperty('name', name).length;
      // Eleven resting receivers and wires are baked into the fixed casings.
      const phones = stage.world.getObjectsByProperty('name', 'payphone');
      const active = phones.filter(p => p.getObjectByName('exchange-receiver') && p.getObjectByName('phone-cord'));
      return { calls: render.calls, triangles: render.triangles, phones: phones.length,
        working: active.map(p => [p.position.x, p.position.z]), handsets: count('blue-receiver') + count('exchange-receiver'),
        cords: count('phone-cord'), trunk: count('straight-trunk'), candles: count('cake-flame-0'),
        dinner: count('joe-supper'), orders: count('club-orders'), lid: count('last-plate'), crowns: count('little-crown'),
        singers: count('chorister'), bubbles: count('singing-bubble'), needles: count('air-gauge') };
    }, SCENES[id]!);
    if (id === 'exchange') expect(result).toMatchObject({ phones: 12, working: [[3, 15]], handsets: 1, cords: 1 });
    if (id === 'orchard') expect(result.trunk).toBe(1);
    if (id === 'birthday') expect(result.candles).toBe(1);
    if (id === 'annuity') expect(result).toMatchObject({ dinner: 1, orders: 1, lid: 1, crowns: 0 });
    if (id === 'tidecourt') {
      expect(result).toMatchObject({ singers: 10, bubbles: 10, needles: 2 });
      expect.soft(result.triangles).toBeLessThan(100_000);
    }
    expect(result.triangles).toBeGreaterThan(30_000);
    expect.soft(result.calls, id).toBeLessThan(limit);
  }
});

test('leaving Room Nine for the school train releases the classroom textures', async ({ page }) => {
  const { SCENES } = await import('../../src/world/scenes');
  await open(page, 7, { quality: 'high' });
  const counts = await page.evaluate(async scenes => {
    const { stage } = window.redline;
    const { render, memory } = stage.renderer.info;
    const trips = [];
    for (let trip = 0; trip < 3; trip++) {
      for (const scene of scenes) {
        await stage.load(scene, scene.times[0]!);
        const start = render.frame;
        while (render.frame < start + 3) await new Promise(requestAnimationFrame);
      }
      trips.push(memory.textures);
    }
    return trips;
  }, [SCENES.school!, SCENES.runout!]);
  expect(counts).toEqual([counts[0], counts[0], counts[0]]);
});
