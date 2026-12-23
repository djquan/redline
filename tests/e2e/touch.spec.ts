import type { Page } from '@playwright/test';
import { begin, enter, expect, open, openStory, tale, test } from './play';

/** Viewports in CSS pixels, browser bars already taken off. A Fold's width changes with its display size setting, so both ends are here. */
const SCREENS = { 'cover, small text': [475, 660], 'cover, large text': [412, 570], 'cover on its side': [751, 390], 'unfolded upright': [704, 850], 'unfolded on its side': [933, 610], phone: [390, 660] } as const;

test.use({ hasTouch: true, isMobile: true });

/** Buttons a finger could not reach, either off the screen or under something else. */
const lost = (page: Page, within: string) => page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(`${q} button:not(:disabled)`)].filter((b) => {
  const r = b.getBoundingClientRect();
  if (!r.width) return false;
  const x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y);
  return x < 0 || y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || !(top && (b.contains(top) || top.contains(b)));
}).map((b) => b.textContent), within);

/** Waits for the camera to stop gliding, so a square is still where it was measured. */
const settled = (page: Page) => page.evaluate(async () => {
  const at = () => { const { battle, stage } = window.redline; return stage.screenOf(battle!.e.active!.pos); };
  for (let was = at(), still = 0; still < 5;) { await new Promise((r) => setTimeout(r, 40)); const now = at(); still = Math.hypot(now.x - was.x, now.y - was.y) < 0.2 ? still + 1 : 0; was = now; }
});

async function startFight(page: Page, settings: Record<string, unknown> = {}) {
  await open(page, 7, settings);
  await page.getByRole('button', { name: /^Sandbox/ }).tap();
  await page.getByRole('button', { name: 'Fight', exact: true }).tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await settled(page);
}
/** Squares the active hero can reach, clear of every panel by more than a fingertip. */
const openSquares = (page: Page) => page.evaluate(() => {
  const { battle, stage } = window.redline, e = battle!.e, me = e.active!, bare = (x: number, y: number) => document.elementFromPoint(x, y)?.tagName === 'CANVAS';
  return [...e.walks(me, e.speed(me)).values()].reverse().filter((w) => w.path.length > 1).map((w) => ({ cell: w.path.at(-1)!, at: stage.screenOf(w.path.at(-1)!), id: me.id }))
    .filter(({ at: { x, y } }) => [[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]].every(([dx, dy]) => bare(x + dx!, y + dy!)));
});
const openSquare = async (page: Page) => { const [first] = await openSquares(page); if (!first) throw new Error('Every reachable square is covered'); return first; };
const where = (page: Page, id: string) => page.evaluate((x) => window.redline.battle!.e.get(x).pos, id);

for (const [name, [width, height]] of Object.entries(SCREENS)) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });
    test('every way in fits on the title screen', async ({ page }) => {
      await startFight(page);
      await page.evaluate((t) => { const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!); Object.assign(s, { chapter: 'crypt', tale: t, trail: { tale: t, luck: [], entries: [] } }); localStorage.setItem(k, JSON.stringify(s)); }, tale(['maren']));
      await page.reload();
      await expect(page.locator('.route button')).toHaveCount(9);
      expect(await lost(page, '.route')).toEqual([]);
    });
    test('notes can be reached and written by touch, wherever you are', async ({ page }) => {
      await openStory(page, 'crypt', tale(['maren', 'brannoch', 'pip']), 7, { notes: true });
      const talk = page.locator('.dialogue:visible'), pad = page.locator('.pad'), jot = page.locator('.jot:visible');
      const write = async (words: string, button = jot) => { await expect(button).toHaveCount(1); await button.tap(); await pad.locator('textarea').fill(words); expect(await lost(page, '.pad')).toEqual([]); await pad.getByRole('button', { name: 'Keep it' }).tap(); await expect(pad).toHaveCount(0); };
      await talk.waitFor({ timeout: 60_000 });
      expect(await lost(page, '.exit')).toEqual([]);
      await write('while talking');
      while (!(await page.locator('.end:visible').count())) { const fight = page.locator('[data-choice=fight]:visible'); await (await fight.count() ? fight : page.locator('.dialogue:visible .choices button').first()).tap({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(80); }
      expect(await lost(page, '.track .aside')).toEqual([]);
      await write('while fighting');
      await page.locator('.track').getByRole('button', { name: /^Leave/ }).tap();
      await write('over a question', page.locator('.over .jot:visible'));
      await page.getByRole('button', { name: 'Save and leave' }).tap();
      await expect(page.locator('.route button').first()).toBeVisible();
      expect(await lost(page, '.title')).toEqual([]);
      await page.getByRole('button', { name: 'Notes', exact: true }).tap();
      await expect(page.locator('.notes li')).toHaveCount(3);
      expect(await page.evaluate(() => document.querySelector('.notebook')!.scrollWidth <= innerWidth)).toBe(true);
    });
    test('opening a table works by touch', async ({ page }) => {
      await open(page);
      await page.getByRole('button', { name: /^Play together/ }).tap();
      const all = async () => { for (const b of await page.locator('.together button').all()) { await b.scrollIntoViewIfNeeded(); await b.tap({ trial: true }); } expect(await page.evaluate(() => document.querySelector('.together')!.scrollWidth <= innerWidth)).toBe(true); };
      await all();
      await page.getByRole('button', { name: 'Open a table' }).tap();
      await expect(page.locator('.code')).toHaveText(/^[A-Z]{6}$/);
      await all();
      await page.getByRole('button', { name: 'Close the table' }).tap();
      await expect(page.getByRole('button', { name: 'Open a table' })).toBeVisible();
    });
    test('a whole evening at camp works by touch', async ({ page }) => {
      const ends = { timeout: 60_000 }, talk = page.locator('.dialogue:visible');
      await openStory(page, 'siding', tale(['maren', 'brannoch', 'pip', 'grukka', 'fizzwick', 'ilyrene'], (w) => { w.earn(60); w.flag('seats'); }));
      await talk.waitFor(ends);
      expect(await lost(page, '.dialogue')).toEqual([]);
      const through = async () => { while (await talk.count()) { expect(await lost(page, '.dialogue')).toEqual([]); await talk.locator('.choices button').first().tap(); await page.waitForTimeout(80); } };
      await through();
      await page.locator('.marker').first().waitFor(ends);
      expect(await page.locator('.marker').count()).toBe(8);
      const boxes = await page.locator('.marker').evaluateAll((els) => els.map((e) => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { left, right, top, bottom, name: e.textContent }; }));
      expect(boxes.flatMap((a, i) => boxes.slice(i + 1).flatMap((b) => (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom ? [`${a.name} over ${b.name}`] : [])))).toEqual([]);
      const visit = async (who: string) => { await page.evaluate((w) => [...document.querySelectorAll<HTMLElement>('.marker')].find((m) => m.textContent!.includes(w))!.click(), who); await talk.waitFor(ends); await through(); };
      await visit('Pip');
      await visit('carriage');
      await expect(page.locator('.word')).toContainText('You: ');
      await expect(page.locator('.word')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.marker', { hasText: 'Pip' })).toHaveCount(0);
      expect(await page.evaluate(() => window.redline.stage.units.has('pip'))).toBe(true);
      await page.getByRole('button', { name: 'The story so far' }).tap();
      expect(await lost(page, '.story-so-far .head')).toEqual([]);
      await expect(page.locator('.story-so-far [data-mate]')).toHaveCount(6);
      await page.getByRole('button', { name: 'Close' }).tap();
      await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.marker')].at(-1)!.click());
      await expect(talk).toContainText('Some of the others are still up', ends);
      await talk.locator('.choices button', { hasText: 'Lie down' }).tap();
      await talk.waitFor(ends);
      await through();
      const growth = page.getByRole('dialog', { name: 'Next level' });
      await growth.waitFor(ends);
      await expect(growth.locator('section')).toHaveCount(7);
      await page.goBack();
      await expect(growth).toBeVisible();
      const learn = growth.locator('[data-grow=maren] [role=radio]').nth(1);
      await learn.scrollIntoViewIfNeeded(); await learn.tap();
      await expect(learn).toHaveAttribute('aria-checked', 'true');
      const learned = await learn.locator('b').innerText(), all = growth.getByRole('button', { name: 'That’s everyone' });
      await all.scrollIntoViewIfNeeded(); await all.tap();
      const bench = page.getByRole('dialog', { name: 'Who’s coming with you?' });
      await bench.waitFor(ends);
      await bench.locator('[data-mate=maren]').tap();
      await bench.locator('[data-mate=ilyrene]').scrollIntoViewIfNeeded();
      await bench.locator('[data-mate=ilyrene]').tap();
      await expect(bench.locator('[aria-pressed=true]')).toHaveCount(3);
      await expect(bench.locator('[data-mate=grukka]')).toBeDisabled();
      const go = bench.getByRole('button', { name: 'Go with 3' });
      await go.scrollIntoViewIfNeeded(); await go.tap();
      await talk.waitFor(ends);
      expect(await page.evaluate(() => window.redline.heroes.map((c) => c.id))).toEqual(['you', 'brannoch', 'pip', 'ilyrene']);
      await page.getByRole('button', { name: 'The story so far' }).tap();
      await expect(page.locator('.story-so-far')).toContainText('Level 2');
      await expect(page.locator('.story-so-far')).toContainText(`${learned}, Maren Holt.`);
    });
    test('choosing who to be fits', async ({ page }) => {
      await open(page);
      await page.getByRole('button', { name: /Begin the story/ }).tap();
      await expect(page.locator('.member')).toHaveCount(4);
      expect(await lost(page, '.party-screen .head')).toEqual([]);
      await page.goBack();
      await begin(page);
      await expect(page.locator('.dialogue')).toContainText('Copper Kettle', { timeout: 60_000 });
    });
    test('every fight control is reachable, and a tap previews before it commits', async ({ page }) => {
      await startFight(page);
      expect(await lost(page, '.bar .row')).toEqual([]);
      const goal = await openSquare(page), start = await where(page, goal.id);
      await page.touchscreen.tap(goal.at.x, goal.at.y);
      await expect(page.locator('.tip .go')).toHaveText('Move here');
      expect(await where(page, goal.id)).toEqual(start);
      expect(await lost(page, '.tip')).toEqual([]);
      await page.locator('.tip .go').tap();
      await expect.poll(() => where(page, goal.id)).toEqual(goal.cell);
    });
  });
}

test.describe('on the cover screen', () => {
  test.use({ viewport: { width: 475, height: 660 } });

  test('a second tap on the same square also commits', async ({ page }) => {
    await startFight(page);
    const goal = await openSquare(page);
    await page.touchscreen.tap(goal.at.x, goal.at.y);
    await expect(page.locator('.tip .go')).toBeVisible();
    await page.touchscreen.tap(goal.at.x, goal.at.y);
    await expect.poll(() => where(page, goal.id)).toEqual(goal.cell);
  });

  test('full screen hides the browser, and gives it back', async ({ page }) => {
    await open(page);
    const full = page.getByRole('button', { name: 'Full screen' }), filled = () => page.evaluate(() => !!document.fullscreenElement);
    await full.tap(); await expect.poll(filled).toBe(true);
    await full.tap(); await expect.poll(filled).toBe(false);
  });

  for (const [what, option, reply] of [['the answer to a question', 'Come back how', 'a river with a roof on it'], ['a roll', 'Study the thing', 'rolls Society']] as const) test(`tapping a choice shows ${what}, and waits`, async ({ page }) => {
    const talk = page.locator('.dialogue:visible'), pick = talk.locator('.choices button', { hasText: option });
    await open(page);
    await begin(page);
    await talk.waitFor({ timeout: 60_000 });
    while (await talk.count()) { await talk.getByRole('button').first().tap(); await page.waitForTimeout(80); }
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.marker')].find((m) => m.textContent!.includes('Hob'))!.click());
    await talk.waitFor({ timeout: 60_000 });
    while (!(await pick.count())) { await talk.getByRole('button').first().tap(); await page.waitForTimeout(80); }
    await pick.tap();
    await page.waitForTimeout(400);
    await expect(talk).toContainText(reply);
  });

  test('somebody who trusts you has a move of their own', async ({ page }) => {
    test.setTimeout(240_000);
    await openStory(page, 'local', tale(['maren', 'pip'], (w) => { w.flag('seats'); w.tale.level = 3; w.regard('pip', 3); w.hear(); }), 7, { challenge: 'easy' });
    const next = page.locator('.dialogue:visible, .end:visible').first(), wants = [/Tollgate Bridge/, /Buy them a minute/];
    for (;;) {
      await next.waitFor({ timeout: 60_000 });
      if (await page.locator('.end:visible').count()) {
        if (await page.evaluate(() => window.redline.battle!.e.active!.id === 'pip')) break;
        await page.locator('.end:visible').tap(); await page.waitForTimeout(300); continue;
      }
      const buttons = page.locator('.dialogue .choices button'), want = buttons.filter({ hasText: wants[0]! }).or(buttons.filter({ hasText: wants[1]! }));
      await ((await want.count()) ? want.first() : buttons.first()).tap();
    }
    const spots = () => page.evaluate(() => ['pip', 'maren'].map((id) => ({ ...window.redline.battle!.e.get(id).pos }))), before = await spots();
    await page.locator('[data-action=signature]').tap();
    const at = await page.evaluate(() => { const { stage, battle } = window.redline, { pos } = battle!.e.get('maren'); stage.look(pos, true); return new Promise<{ x: number; y: number }>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(stage.screenOf(pos))))); });
    await page.touchscreen.tap(at.x, at.y - 10);
    await expect(page.locator('.tip')).toContainText('You swap squares');
    expect(await lost(page, '.tip')).toEqual([]);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await page.locator('.tip .go').tap();
    await expect.poll(spots).toEqual([before[1], before[0]]);
    await expect(page.locator('[data-action=signature]')).toHaveAttribute('aria-disabled', 'true');
  });

  test('in a crowd, the second tap still means the foe that was picked', async ({ page }) => {
    await startFight(page);
    const spots = await page.evaluate(() => {
      const { battle, stage } = window.redline, e = battle!.e, me = e.active!, foe = e.enemies(me)[0]!, friend = e.creatures.find((c) => c.side === me.side && c !== me)!;
      const free = (p: { x: number; y: number }) => e.grid.open(p) && !e.creatures.some((c) => c.pos.x === p.x && c.pos.y === p.y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const f = { x: me.pos.x + dx, y: me.pos.y + dy }, a = { x: f.x + dx, y: f.y + dy };
        if (!free(f) || !free(a)) continue;
        foe.pos = f; friend.pos = a; stage.place(foe.id, f); stage.place(friend.id, a);
        const p = stage.screenOf(f), q = stage.screenOf(a);
        return { foe: { x: p.x, y: p.y - 12 }, between: { x: p.x + (q.x - p.x) * 0.7, y: p.y - 12 + (q.y - p.y) * 0.7 } };
      }
      throw new Error('No room beside the hero');
    });
    const answers = () => page.evaluate(() => window.redline.battle!.line.answers.length), before = await answers();
    await page.touchscreen.tap(spots.foe.x, spots.foe.y);
    await expect(page.locator('.tip .odds')).toBeVisible();
    expect(await answers()).toBe(before);
    await page.touchscreen.tap(spots.between.x, spots.between.y);
    await expect.poll(answers).toBeGreaterThan(before);
  });

  /** Puts one foe where the hero can walk up and hit it but not hit it yet, and says where that is on screen. */
  const outOfReach = (page: Page) => page.evaluate(async () => {
    const { battle, stage } = window.redline, e = battle!.e, me = e.active!, foe = e.enemies(me)[0]!;
    const spot = [...e.walks(me, e.speed(me)).values()].map((w) => w.path.at(-1)!).filter((p) => !e.occupant(p) && e.gap(me, foe, me.pos) > 0 && Math.max(Math.abs(p.x - me.pos.x), Math.abs(p.y - me.pos.y)) === 3)[0]!;
    foe.pos = spot; stage.place(foe.id, spot); stage.look(spot, true);
    await new Promise((r) => setTimeout(r, 600));
    const p = stage.screenOf(spot);
    return { id: foe.id, me: me.id, x: p.x, y: p.y - 12 };
  });

  test('tapping a foe out of reach walks up and strikes it', async ({ page }) => {
    await startFight(page);
    const at = await outOfReach(page);
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator('.tip .go')).toContainText('Move, then');
    await expect(page.locator('.tip .odds')).toBeVisible();
    await expect(page.locator('.tip')).toContainText('feet first');
    await page.locator('.tip .go').tap();
    await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.filter((a) => typeof a === 'object').map((a) => (a as { action: string }).action.split(':')[0]))).toEqual(['stride', 'strike']);
  });

  test('the red button does what it says after the map has moved', async ({ page }) => {
    await startFight(page);
    const at = await outOfReach(page), name = await page.evaluate((id) => window.redline.battle!.e.get(id).name, at.id);
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator('.tip > b')).toHaveText(name);
    await page.evaluate(async () => { const { stage, battle } = window.redline; stage.look(battle!.e.creatures.find((c) => c.side === 'party' && c !== battle!.e.active)!.pos, true); await new Promise((r) => setTimeout(r, 300)); });
    await page.locator('.tip .go').tap();
    await expect.poll(() => page.evaluate(() => { const a = window.redline.battle!.line.answers.find((x) => typeof x === 'object' && x.action.startsWith('strike')); return typeof a === 'object' ? a.target?.creatures : null; })).toEqual([at.id]);
  });

  test('the square hidden behind a foe can be picked with Stride', async ({ page }) => {
    await startFight(page);
    const at = await page.evaluate(async () => {
      const { battle, stage } = window.redline, e = battle!.e, me = e.active!, foe = e.enemies(me)[0]!;
      const reach = new Set([...e.walks(me, e.speed(me)).values()].map((w) => w.path.at(-1)!).map((p) => `${p.x},${p.y}`));
      const spot = [...reach].map((k) => k.split(',').map(Number) as [number, number]).map(([x, y]) => ({ x, y })).find((p) => !e.occupant(p) && !e.occupant({ x: p.x - 1, y: p.y - 1 }) && reach.has(`${p.x - 1},${p.y - 1}`) && Math.max(Math.abs(p.x - me.pos.x), Math.abs(p.y - me.pos.y)) === 2)!;
      foe.pos = spot; stage.place(foe.id, spot); stage.look(spot, true);
      const cell = { x: spot.x - 1, y: spot.y - 1 };
      return { cell, id: me.id, open: !!e.journey(me, cell, 1) };
    });
    expect(at.open).toBe(true);
    await page.getByRole('tab', { name: 'Move' }).tap();
    await page.locator('[data-action=stride]').tap();
    await settled(page);
    const spot = await page.evaluate((c) => window.redline.stage.screenOf(c), at.cell);
    await page.touchscreen.tap(spot.x, spot.y);
    await expect(page.locator('.tip .go')).toHaveText('Stride');
    await page.locator('.tip .go').tap();
    await expect.poll(() => where(page, at.id)).toEqual(at.cell);
  });

  test('every open square in reach answers a tap, even behind a friend', async ({ page }) => {
    await startFight(page);
    const squares = await openSquares(page), deaf = [];
    let tapped = 0;
    for (const s of squares) {
      if (!(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', s.at))) continue;
      tapped++;
      await page.touchscreen.tap(s.at.x, s.at.y); if ((await page.locator('.tip .go').textContent({ timeout: 500 }).catch(() => null)) !== 'Move here') deaf.push(s.cell);
    }
    expect(deaf).toEqual([]);
    expect(tapped).toBeGreaterThan(12);
  });

  test('unfolding in the middle of a fight keeps the fight and the hero in view', async ({ page }) => {
    await startFight(page);
    const before = await page.evaluate(() => window.redline.battle!.e.active!.id);
    await page.setViewportSize({ width: 933, height: 610 });
    await settled(page);
    const seen = await page.evaluate(() => { const { battle, stage } = window.redline, at = stage.screenOf(battle!.e.active!.pos), c = document.querySelector('canvas')!; return { id: battle!.e.active!.id, canvas: [c.clientWidth, c.clientHeight], under: document.elementFromPoint(at.x, at.y)?.tagName }; });
    expect(seen).toEqual({ id: before, canvas: [933, 610], under: 'CANVAS' });
  });

  test('two fingers zoom without spending an action', async ({ page }) => {
    await startFight(page);
    const read = () => page.evaluate(() => { const { battle, stage } = window.redline, p = battle!.e.active!.pos, a = stage.screenOf(p), b = stage.screenOf({ x: p.x + 1, y: p.y }); return { square: Math.hypot(a.x - b.x, a.y - b.y), actions: battle!.e.active!.turn.actions }; });
    const before = await read(), cdp = await page.context().newCDPSession(page), fingers = (gap: number) => [{ x: 237 - gap, y: 300, id: 0 }, { x: 237 + gap, y: 300, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(40) });
    for (const gap of [50, 60, 70, 80]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(gap) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const after = await read();
    expect(after.square / before.square).toBeGreaterThan(1.5);
    expect(after.actions).toBe(before.actions);
  });

  test('half folded, the controls and the map keep to their own halves', async ({ page }) => {
    await startFight(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 704, height: 932, deviceScaleFactor: 1, mobile: true, displayFeature: { orientation: 'horizontal', offset: 466, maskLength: 0 } });
    await settled(page);
    const seen = await page.evaluate(() => ({ bar: document.querySelector('.bar')!.getBoundingClientRect().top, hero: window.redline.stage.screenOf(window.redline.battle!.e.active!.pos).y }));
    expect(seen.bar).toBeGreaterThanOrEqual(466);
    expect(seen.hero).toBeLessThan(466);
  });
});

test.describe('lessons', () => {
  test.use({ viewport: { width: 475, height: 660 } });
  test('the first turn explains itself, once', async ({ page }) => {
    await startFight(page);
    const lesson = page.locator('.lesson');
    await expect(lesson).toContainText('Tap a square');
    expect(await lost(page, '.lesson')).toEqual([]);
    const goal = await openSquare(page);
    await page.touchscreen.tap(goal.at.x, goal.at.y);
    await expect(lesson).toBeHidden();
    await page.locator('.tip .go').tap();
    await expect(page.locator('.end:visible')).toBeVisible();
    await expect(page.locator('.lesson:visible', { hasText: 'Tap a square' })).toHaveCount(0);
  });
  test('can be turned off', async ({ page }) => {
    await enter(page);
    await page.getByRole('button', { name: 'Main menu' }).tap();
    await page.getByRole('button', { name: /^Settings/ }).tap();
    await page.locator('.boost', { hasText: 'Lessons' }).getByRole('button', { name: 'Off' }).tap();
    await page.getByRole('button', { name: 'Done' }).tap();
    await page.getByRole('button', { name: /^Sandbox/ }).tap();
    await page.getByRole('button', { name: 'Fight', exact: true }).tap();
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.lesson')).toBeHidden();
  });
});

test('a hurt friend’s card is a target for healing, and says what the spell would restore', async ({ page }) => {
  await startFight(page);
  await page.evaluate(() => { const { e } = window.redline.battle!; e.get('maren').hp = 3; for (const c of e.creatures) if (c.side === 'foe') { c.maxHp = c.hp = 500; c.attacks = c.attacks.map((a) => ({ ...a, bonus: -40 })); } });
  await page.keyboard.press('e');
  await expect(async () => {
    const who = await page.evaluate(() => window.redline.battle!.e.active!.id);
    if (who !== 'brannoch') { await page.keyboard.press('e'); await page.waitForTimeout(300); }
    expect(who).toBe('brannoch');
    await expect(page.locator('.end:visible')).toBeVisible();
  }).toPass({ timeout: 60_000 });
  await page.evaluate(() => { const { e } = window.redline.battle!; e.get('maren').pos = [...e.walks(e.get('brannoch'), 5).values()].find((w) => w.cost > 0)!.path.at(-1)!; });
  await page.getByRole('tab', { name: 'Magic' }).tap();
  const aim = async () => { await page.locator('[data-action^="cast:heal"]').nth(1).tap(); await page.locator('.party-rail .hero').first().tap(); };
  await aim();
  await page.keyboard.press('Escape');
  await expect(page.locator('.tip')).toBeHidden();
  await aim();
  await expect(page.locator('.tip .effect')).toContainText(/Restores/);
  await expect(page.locator('.dossier')).toBeHidden();
  await page.locator('.party-rail .hero').first().tap();
  await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('maren').hp)).toBeGreaterThan(3);
});

test('poking the busker does nothing to them or to the fight', async ({ page }) => {
  await startFight(page);
  await page.evaluate(() => { const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!); s.fights.sandbox.plan.twist = 'busker'; s.fights.sandbox.answers = []; localStorage.setItem(k, JSON.stringify(s)); });
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => { const { battle, stage } = window.redline; stage.look(battle!.e.pitch!, true); });
  await page.waitForTimeout(1200);
  const at = await page.evaluate(() => { const { battle, stage } = window.redline; return stage.screenOf(battle!.e.pitch!); });
  const answers = () => page.evaluate(() => window.redline.battle!.line.answers.length), before = await answers();
  await page.touchscreen.tap(at.x, at.y - 12);
  await page.touchscreen.tap(at.x, at.y - 12);
  expect(await answers()).toBe(before);
  await page.getByRole('tab', { name: 'Move' }).tap();
  await expect(page.locator('[data-action=stride]')).toBeEnabled();
});

test.describe('on the cover screen', () => {
  test.use({ viewport: { width: 475, height: 660 } });
  test('aiming a cone keeps everyone in it clear of the panel', async ({ page }) => {
    await startFight(page);
    const wizard = () => page.evaluate(() => window.redline.battle!.e.active?.id === 'ilyrene');
    for (let i = 0; i < 12 && !(await wizard()); i++) { await page.locator('.end:visible').tap(); await page.waitForTimeout(500); await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 }); }
    expect(await wizard()).toBe(true);
    await page.evaluate(() => { const { battle, stage } = window.redline, { e } = battle!, me = e.active!, foe = e.enemies(me)[0]!; me.pos = { x: 8, y: 6 }; foe.pos = { x: 10, y: 8 }; for (const c of [me, foe]) stage.place(c.id, c.pos); stage.look(me.pos, true); });
    await settled(page);
    await page.getByRole('tab', { name: 'Magic' }).tap();
    await page.locator('[data-action="cast:breathe-fire:0"]').tap();
    const spot = (x: number, y: number) => page.evaluate((p) => window.redline.stage.screenOf(p), { x, y });
    await settled(page);
    const at = await spot(9, 7);
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator('.tip .go')).toHaveText('Breathe Fire');
    await settled(page);
    expect((await spot(10, 8)).y).toBeLessThan((await page.locator('.tip').boundingBox())!.y);
  });
});

test.describe('while a hero acts', () => {
  test.use({ viewport: { width: 475, height: 660 } });
  test('the map stays where it is', async ({ page }) => {
    await startFight(page);
    await page.getByRole('tab', { name: 'Skills' }).tap();
    await page.locator('[data-action=demoralize]').tap();
    await settled(page);
    await page.evaluate(() => {
      const w = window as unknown as { seen: number[] }, { stage, battle } = window.redline, hero = battle!.e.active!;
      w.seen = []; const watch = () => { w.seen.push(stage.screenOf({ x: 8, y: 6 }).y); if (battle!.e.active === hero) requestAnimationFrame(watch); }; watch();
    });
    const answers = () => page.evaluate(() => window.redline.battle!.line.answers.length), before = await answers();
    const foe = await page.evaluate(() => { const { battle, stage } = window.redline, e = battle!.e, f = e.enemies(e.active!)[0]!; f.pos = { x: e.active!.pos.x + 2, y: e.active!.pos.y }; stage.place(f.id, f.pos); return stage.screenOf(f.pos); });
    await page.touchscreen.tap(foe.x, foe.y - 10);
    await page.locator('.tip .go').tap();
    await expect.poll(answers).toBeGreaterThan(before);
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
    const swing = await page.evaluate(() => { const { seen } = window as unknown as { seen: number[] }; return Math.max(...seen) - Math.min(...seen); });
    expect(swing).toBeLessThan(12);
  });
  test('somebody on the ground is offered a way up, and warned what it costs', async ({ page }) => {
    await startFight(page);
    await page.evaluate(() => { for (const c of window.redline.battle!.e.creatures) if (c.side === 'party') c.effects.push({ id: 'prone', name: 'prone', source: c.id, condition: { id: 'prone', value: 1 } }); else { c.feats.add('reactive-strike'); c.feats.delete('zombie-slow'); } });
    const who = () => page.evaluate(() => window.redline.battle!.e.active?.id), first = await who();
    await page.locator('.end:visible').tap();
    await expect.poll(async () => (await page.locator('.end:visible').count()) && (await who()) !== first, { timeout: 60_000 }).toBe(true);
    await page.evaluate(() => { const { battle, stage } = window.redline, e = battle!.e, me = e.active!; for (const c of e.creatures) if (c !== me) { c.pos = { x: 20, y: c.pos.y }; stage.place(c.id, c.pos); } const f = e.enemies(me)[0]!; f.reaction = true; f.pos = { x: me.pos.x - 1, y: me.pos.y }; stage.place(f.id, f.pos); stage.look(me.pos, true); });
    await settled(page);
    const spot = await page.evaluate(() => { const { battle, stage } = window.redline, p = battle!.e.active!.pos; return stage.screenOf({ x: p.x + 1, y: p.y + 1 }); });
    await page.touchscreen.tap(spot.x, spot.y);
    await expect(page.locator('.tip')).toContainText('is on the ground');
    await expect(page.locator('.tip')).toContainText('gets a Reactive Strike');
    await expect(page.locator('.tip .go')).toHaveText('Stand up');
    await page.getByRole('tab', { name: 'Move' }).tap();
    const answers = () => page.evaluate(() => window.redline.battle!.line.answers.length), before = await answers();
    await page.locator('[data-action=stand]').tap();
    await expect(page.locator('.tip')).toContainText('gets a Reactive Strike');
    expect(await answers()).toBe(before);
    await page.locator('.tip .go').tap();
    await expect.poll(answers).toBeGreaterThan(before);
  });
});

test('a second swing at the same foe is one tap, and a third has to be asked for', async ({ page }) => {
  await startFight(page, { lessons: false });
  const maren = () => page.evaluate(() => window.redline.battle!.e.active?.id === 'maren');
  for (let i = 0; i < 12 && !(await maren()); i++) { await page.locator('.end:visible').tap(); await page.waitForTimeout(500); await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 }); }
  expect(await maren()).toBe(true);
  await page.evaluate(() => { const { battle, stage } = window.redline, e = battle!.e, me = e.active!, f = e.enemies(me)[0]!; me.pos = { x: 8, y: 8 }; f.pos = { x: 9, y: 8 }; f.maxHp = f.hp = 500; for (const c of [me, f]) stage.place(c.id, c.pos); stage.look(me.pos, true); });
  await settled(page);
  const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 9, y: 8 })), swings = () => page.evaluate(() => window.redline.battle!.e.active!.turn.attacks);
  await page.touchscreen.tap(at.x, at.y - 10);
  await page.locator('.tip .go').tap();
  await expect.poll(swings).toBe(1);
  await expect(page.locator('.tip .go')).toHaveText('Longsword', { timeout: 20_000 });
  await page.locator('.tip .go').tap();
  await expect.poll(swings).toBe(2);
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.tip .go:visible')).toHaveCount(0);
});
