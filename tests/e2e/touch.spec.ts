import { invite } from '../../src/game/passengers';
import { settle as settlePassage } from '../../src/game/aboard';
import { positions } from '../../src/game/formation';
import { SCENES } from '../../src/world/scenes';
import { DRILLS, drillPlan } from '../../src/game/drills';
import { board, clear, entry, give, lineup, rider, stops } from '../../src/game/run';
import { Timeline } from '../../src/game/timeline';
import { SeededRng } from '../../src/rules/core';
import { PREMADES, randomBuild, outfit, restyle, settle } from '../../src/rules/premades';
import type { Page } from '@playwright/test';
import { begin, enter, expect, open, openStory, playFight, saved, tale, test } from './play';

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
    test('credits open the bundled licenses by touch', async ({ page }) => {
      await open(page);
      await page.getByRole('button', { name: /^Credits/ }).tap();
      const [licenses] = await Promise.all([
        page.waitForEvent('popup'),
        page.getByRole('link', { name: 'Licenses and credits' }).tap(),
      ]);
      await expect(licenses).toHaveURL(/\/licenses\.txt$/);
      const text = await licenses.locator('body').innerText();
      expect(text).toContain('Red Line © 2026');
      expect(text).toContain('Pathfinder NPC Core');
      const extraCredits = text.split('Additional writing credits for Pathfinder NPC Core')[1]?.split('\n## ')[0] ?? '';
      for (const writer of ['James Case', 'Jason Keeley', 'Maryssa Lagervall', 'Michael Sayre', 'Landon Winkler']) {
        expect(extraCredits).toContain(writer);
      }
      expect(text).toContain('SIL OPEN FONT LICENSE');
      expect(text).toContain('three.js authors');
      await licenses.close();
      await page.getByRole('button', { name: 'Done' }).tap();
      await expect(page.locator('.route')).toBeVisible();
    });
    test('opening a table works by touch', async ({ page }) => {
      await open(page);
      await page.getByRole('button', { name: /^Play together/ }).tap();
      await expect(page.locator('.together')).toContainText('Anyone with the code');
      await expect(page.locator('.together')).toContainText('hero’s name and biography');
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
      await expect(page.locator('.marker')).toHaveCount(9);
      await expect(page.locator('.marker', { hasText: 'Your trunk' })).toBeVisible();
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
      await expect(page.locator('.member .opening')).toHaveCount(3);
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
      await expect(page.locator('.tip .budget')).toHaveText('1 action · 2 left');
      expect(await where(page, goal.id)).toEqual(start);
      expect(await lost(page, '.tip')).toEqual([]);
      await page.locator('.tip .go').tap();
      await expect.poll(() => where(page, goal.id)).toEqual(goal.cell);
    });
  });
}

test.describe('on the cover screen', () => {
  test.use({ viewport: { width: 475, height: 660 } });

  for (const width of [344, 412, 475]) test(`a second tap on the same square also commits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 412 ? 570 : 660 });
    await startFight(page);
    const goal = await openSquare(page);
    await page.touchscreen.tap(goal.at.x, goal.at.y);
    await expect(page.locator('.tip .go')).toBeVisible();
    expect(await page.evaluate(p => document.elementFromPoint(p.x, p.y)?.tagName, goal.at)).toBe('CANVAS');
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
    expect(await page.evaluate(p => document.elementFromPoint(p.x, p.y)?.tagName, at)).toBe('CANVAS');
    await expect(page.locator('.tip .budget')).toHaveText('2 actions · 1 left');
    for (const [width, height] of [[344, 660], [412, 570], [475, 660], [751, 390]] as const) {
      await page.setViewportSize({ width, height });
      const overlap = await page.locator('.tip').evaluate(el => {
        const controls = el.querySelector('.commit')!.getBoundingClientRect();
        return [...el.children].filter(c => !c.matches('.commit') && c.getBoundingClientRect().right > controls.left).map(x => x.textContent);
      });
      expect(overlap).toEqual([]);
    }
    await expect(page.locator('.tip .budget')).toBeVisible();
    expect(await lost(page, '.tip')).toEqual([]);
    await page.getByRole('button', { name: 'Cancel preview' }).tap();
    await expect(page.locator('.tip')).not.toBeVisible();
    expect(await page.evaluate(() => window.redline.battle!.line.answers)).toEqual([]);
    await page.setViewportSize({ width: 475, height: 660 });
    await settled(page);
    const aim = await page.evaluate(id => window.redline.stage.screenOf(window.redline.battle!.e.get(id).pos), at.id);
    await page.touchscreen.tap(aim.x, aim.y - 12);
    await expect(page.locator('.tip .go')).toContainText('Move, then');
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
    await expect(lesson).toContainText('reaction');
    await expect(lesson).toContainText('diamond');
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
    await expect(page.locator('.tip .budget')).toHaveText('2 actions · 1 left');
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

test.describe('protect saved progress on the cover screen', () => {
  test.use({ viewport: { width: 390, height: 660 } });

  test('an import can be backed up, cancelled and confirmed by touch', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: /^Settings/ }).tap();
    const load = page.locator('input[type=file]');
    await load.setInputFiles('docs/audit/motorman-before.json');
    const dialog = page.getByRole('dialog', { name: 'Replace your save?' });
    await expect(dialog).toContainText('stop 6');
    const [backup] = await Promise.all([page.waitForEvent('download'), dialog.getByText('Download current save').tap()]);
    expect(backup.suggestedFilename()).toBe('red-line-save.json');
    await dialog.getByText('Cancel').tap();
    await expect(dialog).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run)).toBeFalsy();
    await load.setInputFiles('docs/audit/motorman-before.json');
    await dialog.getByText('Replace save', { exact: true }).tap();
    await expect(page.getByRole('button', { name: /^Last Train.*stop 6/ })).toBeVisible();
    expect(await page.evaluate(() => !!localStorage.getItem('redline.save.previous'))).toBe(true);
  });

  test('a full browser warns immediately, allows export and retries the save', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: /^Settings/ }).tap();
    await page.evaluate(() => {
      for (let size = 4_000_000; size; size = Math.floor(size / 2)) {
        try { for (let i = 0; ; i++) localStorage.setItem('fill-' + size + '-' + i, 'x'.repeat(size)); }
        catch { /* Fill the remaining space with smaller entries. */ }
      }
    });
    await page.getByText('Quick', { exact: true }).tap();
    const warning = page.getByRole('alert');
    await expect(warning).toContainText('couldn’t save');
    const [file] = await Promise.all([page.waitForEvent('download'), warning.getByText('Download unsaved game').tap()]);
    expect(file.suggestedFilename()).toBe('red-line-save.json');
    await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('fill-')).forEach(k => localStorage.removeItem(k)));
    await warning.getByText('Retry saving').tap();
    await expect(warning).toBeHidden();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).settings.pace)).toBe(1.6);
  });
});

test.describe('keeping edits and context on the cover', () => {
  test.use({ viewport: { width: 475, height: 660 } });

  test('party visits keep the Sandbox draft and update its budget', async ({ page }) => {
    await enter(page);
    await page.locator('[data-scene=tavern]').tap();
    await page.locator('[data-goal=hold]').tap();
    await page.locator('[data-foe=giant-rat]').tap();
    const scroll = () => page.locator('.sandbox, .menagerie, .places').evaluateAll(xs => xs.map(x => [x.scrollTop, x.scrollLeft]));
    await page.locator('.menagerie').evaluate(x => x.scrollTop = 150);
    const before = await scroll();
    await page.getByRole('button', { name: 'Party', exact: true }).tap();
    await page.getByRole('button', { name: 'Dismiss' }).last().tap();
    await page.getByRole('button', { name: 'Done' }).tap();
    await expect(page.locator('.place.on')).toContainText('Copper Kettle');
    await expect(page.locator('[data-goal=hold]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.foes')).toContainText('Giant Rat ×3');
    await expect(page.locator('.threat')).toContainText('party of 3');
    await expect.poll(scroll).toEqual(before);
    await page.getByRole('button', { name: 'Party', exact: true }).tap();
    await page.goBack();
    await expect(page.locator('.foes')).toContainText('Giant Rat ×3');
  });

  test('choosing again keeps a typed name and gear, and Forget has an undo', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: /^Party/ }).tap();
    await page.locator('[data-hero=maren]').getByRole('button', { name: 'Edit' }).tap();
    const stop = (name: string) => page.locator('.stations').getByRole('button', { name, exact: true }).tap();
    await stop('Appearance');
    await page.getByLabel('Name', { exact: true }).fill('Tollgate');
    await stop('Gear');
    await page.locator('[data-pick=main-dagger]').tap();
    await stop('Ancestry');
    await page.locator('[data-pick=human]').tap();
    await expect(page.locator('.sheet h2')).toHaveText('Tollgate');
    await page.locator('[data-pick=dwarf]').tap();
    await expect(page.locator('.sheet h2')).toHaveText('Tollgate');
    await stop('Class');
    await page.locator('[data-pick=fighter]').tap();
    await stop('Gear');
    await expect(page.locator('[data-pick=main-dagger]')).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Join the party' }).tap();
    await page.locator('[data-hero=maren]').getByRole('button', { name: 'Dismiss' }).tap();
    await page.getByRole('button', { name: 'Choose a hero' }).tap();
    await page.getByRole('button', { name: 'Forget', exact: true }).tap();
    await expect(page.locator('[data-pick=maren]')).toContainText('Maren Holt');
    await page.getByRole('button', { name: /Undo.*Tollgate/ }).tap();
    await page.locator('[data-pick=maren]').tap();
    await expect(page.locator('[data-hero=maren]')).toContainText('Tollgate');
  });

  test('the chair reply and recruitment survive a reload in the recap and notes', async ({ page }) => {
    await open(page, 7, { notes: true });
    await begin(page);
    for (let i = 0; i < 3; i++) await page.locator('.dialogue .next').tap();
    await page.getByRole('button', { name: /soldier drinking/ }).tap();
    await page.locator('.dialogue .next').tap();
    await page.locator('[data-choice=drink]').tap();
    await expect(page.locator('.dialogue')).toContainText('Maren approves');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('got a shield', { timeout: 30000 });
    await page.getByRole('button', { name: 'The story so far' }).tap();
    const recap = page.locator('.story-so-far');
    await expect(recap).toContainText('chair was taken');
    await expect(recap).toContainText('got a shield');
    await expect(recap).toContainText('Maren joins you.');
    await expect(recap).toContainText('Maren approves.');
    await expect(recap).toContainText('Warden Vane');
    await expect(recap.locator('[data-mate=maren]')).toHaveCount(1);
    await recap.getByRole('button', { name: 'Close' }).tap();
    await page.locator('.exit .jot').tap();
    await page.getByLabel('Your note').fill('The chair');
    await page.getByRole('button', { name: 'Keep it' }).tap();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.notes.v1')!)[0].picks)).toEqual(['I was about to ask if that chair was taken.']);
  });

  test('notes distinguish a Sandbox walk from the train platform', async ({ page }) => {
    await open(page, 7, { notes: true });
    const write = async (words: string) => {
      await page.locator('.jot:visible').tap({ timeout: 10000 });
      await page.getByLabel('Your note').fill(words);
      await page.getByRole('button', { name: 'Keep it' }).tap();
    };
    await page.getByRole('button', { name: /^Sandbox/ }).tap();
    await page.getByRole('button', { name: 'Walk around' }).tap();
    await page.getByRole('button', { name: 'Start the fight' }).waitFor();
    await write('Here');
    const notes = () => page.evaluate(() => JSON.parse(localStorage.getItem('redline.notes.v1')!));
    expect((await notes())[0]).toMatchObject({ where: 'Sandbox, Farragut North', doing: 'Walking around' });
    await page.getByRole('button', { name: 'Back to setup' }).tap();
    await page.getByRole('button', { name: 'Main menu' }).tap();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await page.getByRole('button', { name: 'Leave it' }).tap();
    await write('There');
    expect((await notes())[1]).toMatchObject({ where: 'Last Train, Gallery Place', doing: 'Choosing a ticket' });
  });
});

test.describe('solo encounters', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  test('solo rolls explain unavailable tiers and tickets rate the actual fight', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: /^Party/ }).tap();
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Dismiss' }).last().tap();
    await page.getByRole('button', { name: 'Done' }).tap();
    await page.getByRole('button', { name: /^Sandbox/ }).tap();
    await expect(page.locator('[data-roll=low]')).toBeDisabled();
    await expect(page.locator('[data-roll=trivial]')).toBeDisabled();
    await expect(page.locator('[data-roll=severe]')).toBeDisabled();
    await expect(page.locator('.builder')).toContainText('Moderate is the easiest');
    await page.locator('[data-scene]').first().tap();
    await expect(page.locator('[data-roll=severe]')).toBeEnabled();
    await page.locator('[data-roll=severe]').tap();
    await expect(page.locator('.threat b')).toHaveText('Severe');
    await page.locator('[data-roll=moderate]').tap();
    await expect(page.locator('.threat b')).toHaveText('Moderate');
    await expect(page.getByRole('button', { name: 'Fight', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Main menu' }).tap();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await page.getByRole('button', { name: 'Leave it' }).tap();
    await expect(page.locator('.terms strong')).toHaveText(['Moderate', 'Moderate']);
    await expect(page.locator('.ticket .prize').first()).toContainText('vending machine');
  });
});

test.describe('an older ticket', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  test('a rider can leave an unusable find behind and finish choosing a stop', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await page.getByRole('button', { name: 'Leave it' }).tap();
    await expect(page.locator('.ticket')).toHaveCount(2);
    await page.evaluate(() => {
      const key = 'redline.save.v1', s = JSON.parse(localStorage.getItem(key)!);
      s.run.riders = [s.run.riders[1]];
      s.run.found = 'kit';
      localStorage.setItem(key, JSON.stringify(s));
    });
    await page.reload();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await expect(page.locator('.find')).toContainText('First Aid Kit');
    await page.getByRole('button', { name: 'Leave it', exact: true }).tap({ timeout: 5000 });
    await expect(page.locator('.ticket')).toHaveCount(2);
    await expect(page.locator('.seat .found')).toHaveCount(0);
    await page.reload();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await expect(page.locator('.ticket')).toHaveCount(2);
  });
});

test.describe('the field medic', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  test('Brannoch can put away his shield and tend a wound by touch', async ({ page }) => {
    await startFight(page);
    await expect(page.locator('.whose')).toContainText('Brannoch');
    await page.evaluate(() => { window.redline.battle!.e.active!.hp -= 4; });
    await page.getByRole('tab', { name: 'Gear' }).tap();
    await page.locator('[data-action=swap]').tap({ timeout: 5000 });
    await expect.poll(() => page.evaluate(() => window.redline.battle!.e.active!.freeHand)).toBe(true);
    await page.getByRole('tab', { name: 'Skills' }).tap();
    await page.locator('[data-action=battle-medicine]').tap();
    await expect(page.locator('.tip')).toContainText('Battle Medicine');
    await page.locator('.party-rail .hero').nth(2).tap();
    await page.locator('.tip .go').tap();
    await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('brannoch').used.has('battle-medicine'))).toBe(true);
  });
});

test('a lost graphics context offers a touch recovery without losing the save', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 660 });
  await open(page, 7, { quality: 'high' });
  await begin(page);
  await expect(page.locator('.dialogue')).toBeVisible();
  await page.evaluate(() => {
    const context = window.redline.stage.renderer.getContext();
    const loss = context.getExtension('WEBGL_lose_context');
    if (!loss) throw Error('This Chrome cannot exercise WebGL context recovery');
    loss.loseContext();
  });
  const recovery = page.getByRole('dialog', { name: 'Graphics interrupted' });
  await expect(recovery).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(recovery).toBeVisible();
  const copy = page.waitForEvent('download');
  await recovery.getByRole('button', { name: 'Download a copy' }).tap();
  expect((await copy).suggestedFilename()).toBe('red-line-save.json');
  await Promise.all([
    page.waitForEvent('domcontentloaded'),
    recovery.getByText('Reload with simple graphics').tap(),
  ]);
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).settings.quality)).toBe('low');
});

test('narrow battle controls show all vitals and leave room for actions across resizes', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 882 });
  await startFight(page);
  const collisions = () => page.evaluate(() => {
    const spill = [...document.querySelectorAll<HTMLElement>('.party-rail .hp, .whose b, .left, .hero')].filter(el => {
      const r = el.getBoundingClientRect();
      return !r.width || r.right > innerWidth || el.scrollWidth > el.clientWidth + 1;
    }).map(el => el.textContent);
    const actions = document.querySelector('.left')!.getBoundingClientRect();
    for (const next of document.querySelectorAll('.luck button, .bar-top .row button')) {
      const r = next.getBoundingClientRect();
      if (actions.right > r.left && actions.bottom > r.top && actions.top < r.bottom) spill.push(next.textContent);
    }
    return spill;
  });
  for (const [width, height] of [[344, 882], [360, 800], [882, 344], [704, 850], [344, 882]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(collisions).toEqual([]);
    expect(await lost(page, '.party-rail')).toEqual([]);
  }
  await page.getByRole('button', { name: 'Reaction ready' }).tap();
  await expect(page.locator('.tip')).toContainText('One quick response');
  await page.locator('.luck button').tap();
  await expect(page.locator('.tip .budget')).toContainText('0 actions');
  await page.getByRole('button', { name: 'Use it' }).tap();
  // The bar disappears during the Hero Point animation, then returns without the spent point.
  await expect(page.locator('.bar:not(:has(.luck button)) .left')).toBeVisible();
  await expect.poll(collisions).toEqual([]);
  const log = page.getByRole('button', { name: 'Combat log' });
  await expect(log).toBeVisible();
  await log.tap();
  await expect(log).toHaveAttribute('aria-expanded', 'true');
  await log.press('Enter');
  await expect(log).toHaveAttribute('aria-expanded', 'false');
  await page.locator('.line button').first().tap();
  await expect(page.locator('.dossier h2')).toHaveText('Brannoch Emberhand');
  await page.getByRole('button', { name: 'Close', exact: true }).tap();
  await settled(page);
  const pointer = page.locator('.pointer:visible').first();
  expect(await lost(page, '.stage-overlay')).toEqual([]);
  await expect(pointer).toHaveAccessibleName(/Show (Giant Rat|Rush-Hour Dead|Zombie Shambler)/);
  await pointer.tap({ timeout: 5000 });
});

test.describe('the Night Window', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  test('find the clues, sign the claim and call M Street by touch', async ({ page }) => {
    test.setTimeout(120_000);
    await openStory(page, 'window', tale([]));
    const talk = page.locator('.dialogue:visible');
    const tap = async (text: string) => talk.getByRole('button', { name: new RegExp(text) }).tap();
    await tap('Continue');
    await tap('Look around');
    for (const [label, clue] of [['Red lunch tin', 'Two rings'], ['Blue telephone', '10¢'], ['Drawer W', 'DESCRIPTION']] as const) {
      await page.locator('.marker', { hasText: label }).tap();
      await expect(talk).toContainText(clue);
      await tap('Continue');
      await expect(page.locator('.marker', { hasText: label })).toHaveCount(0);
    }
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.marker')).toHaveCount(1);
    await page.locator('.marker', { hasText: 'Ring for service' }).tap();
    for (let i = 0; i < 5; i++) await tap('Continue');
    await tap('Sign for Carol');
    await tap('her signature');
    await expect(talk).toContainText('part-time work');
    for (let i = 0; i < 3; i++) await tap('Continue');
    await expect(talk).toContainText('Carol Whitlock');
  });

  test('Carol can take the children off M Street without a fight', async ({ page }) => {
    await openStory(page, 'street', tale([], w => w.flag('minute-returned')));
    const talk = page.locator('.dialogue:visible');
    await expect(talk).toBeVisible();
    const next = talk.getByRole('button', { name: 'Continue' });
    const call = talk.getByRole('button', { name: /Carol, start with the children/ });
    for (let i = 0; i < 20; i++) {
      await next.or(call).waitFor();
      if (await call.isVisible()) break;
      await next.tap();
    }
    await call.tap();
    await expect(talk).toContainText('O Street');
  });

  test('the borrowed minute can be wound and replayed from Gear', async ({ page }) => {
    await startFight(page);
    await page.evaluate(() => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      const hero = s.fights.sandbox.plan.party.find((r: { build: { id: string } }) => r.build.id === 'brannoch');
      hero.boons = ['minute'];
      localStorage.setItem(k, JSON.stringify(s));
    });
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /Back to the fight/ }).tap();
      await expect(page.locator('.whose')).toContainText('Brannoch');
    };
    await resume();
    const gear = page.getByRole('tab', { name: 'Gear' });
    const status = () => page.evaluate(() => {
      const b = window.redline.battle!.e.get('brannoch');
      return [b.turn.actions, b.heroPoints, b.used.has('borrowed-minute')];
    });
    for (const actions of [2, 1]) {
      await gear.tap();
      await page.locator('[data-action=swap]').tap();
      await expect.poll(status).toEqual([actions, 1, false]);
    }
    await gear.tap();
    await page.locator('[data-action=borrowed-minute]').tap();
    await expect.poll(status).toEqual([2, 0, true]);
    await resume();
    expect(await status()).toEqual([2, 0, true]);
  });
});

test('a defeated hero can let their friends go alive and keep that choice after reload', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'street', tale(['maren', 'pip'], w => w.flag('seats')), 11, { challenge: 'hard' });
  const talk = page.locator('.dialogue:visible');
  const next = async () => {
    const choices = talk.locator('[data-choice=aside], [data-choice=stop]');
    const stand = talk.locator('[data-choice=aside]');
    await (await stand.count() ? stand : await choices.count() ? choices.first() : talk.locator('.choices button').first()).tap();
  };
  for (let i = 0; i < 35; i++) {
    await page.locator('.dialogue:visible, .end:visible, .modal:visible').first().waitFor();
    if (await page.locator('.modal:visible').count()) break;
    if (await talk.count()) await next();
    else { await page.locator('.end:visible').tap(); await page.waitForTimeout(400); }
  }
  await page.getByRole('button', { name: 'Let them go alive' }).tap({ timeout: 10_000 });
  await expect(talk).toContainText('stand aside');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('stand aside');
  await next();
  await next();
  await expect(talk).toContainText('Down the hill');
  const { tale: t } = await saved(page);
  expect(t.bonds.maren.standing).toBe('gone');
  expect(t.bonds.pip.standing).toBe('gone');
  expect(t.slain).toEqual([]);
  expect(t.falls).toBe(1);
  expect(t.aboard).toBe(6);
});

test('tapping an object itself works as well as its label', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'window', tale([]));
  await page.getByRole('button', { name: 'Continue', exact: true }).tap();
  await page.getByRole('button', { name: /Look around/ }).tap();
  await expect(page.locator('.marker')).toHaveCount(4);
  const at = await page.evaluate(async () => {
    const { stage } = window.redline, tin = { x: 5, y: 6 };
    stage.look(tin, true);
    await new Promise(r => setTimeout(r, 700));
    return stage.screenOf(tin);
  });
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, at)).toBe('CANVAS');
  await page.touchscreen.tap(at.x, at.y);
  await expect(page.locator('.dialogue:visible')).toContainText('dented red tin', { timeout: 8000 });
});

function trainDue(redirect = false) {
  const t = new Timeline({
    scene: 'metro', time: 'night', seed: 9,
    party: ['maren', 'ilyrene', 'pip', 'brannoch'].map((id, i) => ({
      build: PREMADES.find(b => b.id === id)!, at: { x: Math.min(i + 1, 3), y: (redirect ? [6, 6, 11, 7] : [6, 6, 8, 9])[i]! },
      state: !redirect && id === 'brannoch' ? { hp: 3, items: { 'healing-potion': 1 } } : {},
    })),
    foes: [{ id: 'wight', name: 'The Motorman', hp: 500, feats: ['conducts'], at: { x: 21, y: 5 } }],
  });
  while (!('winner' in t.step) && t.e.round <= 3) {
    if ('event' in t.step) { t.proceed(); continue; }
    const ask = t.step.ask;
    if (t.e.express !== null && ask.kind === 'turn' && ask.id === 'brannoch') return t.save();
    t.answer(ask.kind === 'turn' ? { action: 'end' } : false);
  }
  throw new Error('No train called');
}

test('the Move and Gear tabs point to a rescue and a potion while the express is due', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  await page.evaluate(fight => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.fights = { sandbox: fight };
    localStorage.setItem(k, JSON.stringify(s));
  }, trainDue());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Brannoch');
  };
  await resume();
  const pip = page.locator('.party-rail .hero', { hasText: 'Pip' });
  const move = page.getByRole('tab', { name: 'Move' }), gear = page.getByRole('tab', { name: 'Gear' });
  await expect(pip).toHaveClass(/in-lane/);
  await expect(move).toHaveAttribute('title', /Pull Clear/);
  await expect(gear).toHaveAttribute('title', /Healing Potion/);
  await move.tap();
  await page.locator('[data-action=pull-clear]').tap();
  await pip.tap();
  await expect(page.locator('.tip')).toContainText('to safety');
  await page.locator('.tip .go').tap();
  await expect(pip).not.toHaveClass(/in-lane/);
  await expect(move).not.toHaveAttribute('title', /Pull Clear/);
  await gear.tap();
  await page.locator('[data-action="item:healing-potion"]').tap();
  await page.locator('.party-rail .here').tap();
  await page.locator('.tip .go').tap();
  await expect(gear).not.toHaveAttribute('title', /Healing Potion/);
  await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('brannoch').hp)).toBeGreaterThan(3);
  await resume();
  await expect(pip).not.toHaveClass(/in-lane/);
  expect(await page.evaluate(() => window.redline.battle!.e.get('brannoch').turn.actions)).toBe(1);
});

test('the retirement card marks a single tappable ticket on the cover screen', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  const run = board(PREMADES.slice(0, 4), 32, null, false, 'easy');
  run.cleared = 1;
  run.aboard = null;
  const signer = stops(run).find(s => s.signer)!.signer!;
  await page.evaluate(r => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.run = r;
    localStorage.setItem(k, JSON.stringify(s));
  }, run);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  await expect(page.locator('.retirement')).toContainText('0 of 3 signed');
  await expect(page.locator('.signer')).toHaveText('Signature · ' + signer.name);
  await page.locator('.ticket', { has: page.locator('.signer') }).tap();
  await expect(page.locator('.end:visible')).toBeVisible();
  await expect(page.locator('.end')).toBeEnabled();
});

test('give the retirement card by touch, keep the Motorman alive and record the ending once', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await open(page);
  const run = board([PREMADES[0]!], 9, null, false, 'easy');
  run.cleared = 5;
  run.signatures = [1, 2, 4];
  run.aboard = null;
  const { goal, foes } = lineup(stops(run)[0]!);
  const t = new Timeline({ scene: 'metro', time: 'night', seed: 7, challenge: 'easy', goal,
    party: [{ build: run.riders[0]!.build, at: { x: 3, y: 6 } }],
    foes: [{ ...foes[0]!, at: { x: 4, y: 6 } }] });
  while (!('winner' in t.step)) {
    if ('event' in t.step) { t.proceed(); continue; }
    if (t.step.ask.kind === 'turn' && t.e.express !== null) break;
    t.answer(t.step.ask.kind === 'turn' ? { action: 'end' } : true);
  }
  run.at = 0;
  await page.evaluate(({ run, fight }) => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.run = run; s.fights = { run: fight };
    localStorage.setItem(k, JSON.stringify(s));
  }, { run, fight: t.save() });
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  const gear = page.getByRole('tab', { name: 'Gear' });
  await expect(gear).toHaveAttribute('title', 'Give the card');
  await gear.tap();
  await page.locator('[data-action=give-card]').tap();
  await page.getByRole('button', { name: 'The Motorman', exact: true }).tap();
  await expect(page.locator('.tip')).toContainText('He retires');
  await page.locator('.tip .go').tap();
  await expect(page.locator('.dialogue')).toContainText('forgotten');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continue' }).tap();
  await expect(page.locator('.modal')).toContainText('including the driver');
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  await expect(page.locator('.logbook li')).toHaveCount(1);
  await expect(page.locator('.logbook li')).toContainText('Motorman retired');
});

test.describe('Night School', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  for (const id of DRILLS.map(d => d.id)) {
    test('open and replay ' + id + ' without losing the Sandbox draft', async ({ page }) => {
      await enter(page);
      const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
      await page.locator('[data-scene=mall]').tap();
      await tap('Practice');
      await expect(page.getByRole('heading', { name: 'Night School' })).toBeVisible();
      await expect(page.locator('[data-drill=' + id + ']')).toContainText('For a star');
      await page.locator('[data-drill=' + id + ']').tap();
      const ready = () => expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
      await ready();
      const savedPlan = () => page.evaluate(() => window.redline.battle!.line.plan);
      const plan = await savedPlan();
      expect(plan.drill).toBe(id);
      await page.locator('.end').tap();
      await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
      await ready();
      await page.locator('.track').getByRole('button', { name: /^Leave/ }).tap();
      await expect(page.locator('.modal')).toContainText(DRILLS.find(d => d.id === id)!.extra);
      await tap('Retry same opening');
      await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length)).toBe(0);
      await ready();
      expect(await savedPlan()).toEqual(plan);
      await page.locator('.track').getByRole('button', { name: /^Leave/ }).tap();
      await tap('Save and leave');
      await expect(page.locator('[data-scene=mall]')).toHaveAttribute('aria-pressed', 'true');
      await tap('Practice');
      await expect(page.locator('.syllabus')).toContainText(`0 of ${DRILLS.length} cleared`);
      await page.locator('[data-drill=cellar]').tap();
      await tap('Never mind');
      await tap('Back to setup');
      await expect(page.locator('[data-scene=mall]')).toHaveAttribute('aria-pressed', 'true');
    });
  }
});

test('the three Heal buttons explain their reach and cost on the cover screen', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await startFight(page);
  await page.getByRole('tab', { name: 'Magic' }).tap();
  const forms = page.locator('[data-action^="cast:heal:"]');
  for (const [i, name] of ['Touch', '30 ft', 'All'].entries()) {
    const form = forms.nth(i);
    await expect(form).toHaveText(new RegExp(name));
    await expect(form).toHaveAccessibleName(new RegExp('Heal.*' + name + '.*' + (i + 1) + ' action'));
    await form.scrollIntoViewIfNeeded();
    expect(await form.evaluate(b => b.scrollWidth <= b.clientWidth + 1)).toBe(true);
  }
  await expect(page.locator('.forms', { has: forms.first() })).toContainText('+8 HP');
});

test.describe('Dead Letters', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  async function advance(page: Page, until: string, select = true) {
    const next = page.locator('.dialogue:visible button', { hasText: 'Continue' });
    const target = page.getByRole('button', { name: new RegExp(until) });
    for (let i = 0; i < 70; i++) {
      await next.or(target).first().waitFor();
      if (await target.isVisible()) { if (select) await target.tap(); return; }
      await next.tap();
    }
    throw new Error('Never reached ' + until);
  }

  for (const send of [true, false]) test(`a hand for the last car, ${send ? 'sign the tag' : 'keep your name'}`, async ({ page }) => {
    const start = tale(['maren', 'brannoch', 'pip'], w => {
      for (const key of ['minute-returned', 'night-mail', 'sent-knight', 'hands']) w.flag(key);
      for (const m of w.mates) w.regard(m, 4);
      w.bond('brannoch').heart = 'together';
    });
    await openStory(page, 'doors', start, 7, { largeText: true });
    await advance(page, 'Ask Rita');
    await advance(page, 'Send me', false);
    const post = page.locator('[data-choice=post]');
    await expect(post).toContainText('Even Brannoch');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(post).toBeVisible();
    await page.locator(send ? '[data-choice=post]' : '[data-choice=stay-here]').tap();
    await advance(page, 'Read your letter');
    const mail = page.locator('.depot article');
    await expect(mail).toContainText('To Tam Ashby');
    await expect(mail).toContainText(send ? 'No Return Address' : 'Hold the Door');
    expect((await saved(page)).endings).toEqual([send ? 'forward' : 'open']);
    if (send) {
      await page.locator('[data-letter="forward"]').tap();
      await expect(mail).toContainText('side of the pencil');
    } else {
      await page.getByRole('button', { name: 'Clue for sealed letter 9' }).tap();
      await expect(page.getByRole('button', { name: 'Clue for sealed letter 9' })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.sorting [aria-pressed=true]')).toHaveCount(1);
      await expect(mail).toContainText('Eckington Yard');
      await expect(mail).not.toContainText('No Return Address');
    }
  });
  test('the final choice posts a letter, other envelopes are sealed and a reload keeps the name', async ({ page }) => {
    await openStory(page, 'doors', tale([]));
    await advance(page, 'Tear out the lever');
    await advance(page, 'Read your letter');
    const paper = page.locator('.depot article');
    await expect(paper).toContainText('To Tam Ashby');
    await expect(paper).toContainText('Maintenance, night crew');
    await expect(page.locator('.depot')).not.toContainText('The Dean’s Lecture');
    await expect(page.locator('.depot')).not.toContainText('Osric Vell');
    await page.getByRole('button', { name: 'Clue for sealed letter 6' }).tap();
    await expect(paper).toContainText('Osric Vell');
    await expect(paper).not.toContainText('visiting faculty');
    await page.getByRole('button', { name: 'Lights Out' }).tap();
    await expect(paper).toContainText('NIGHTLIGHT');
    await page.getByRole('button', { name: 'Main menu' }).tap();
    await page.reload();
    await page.getByRole('button', { name: 'Dead Letters' }).tap();
    await expect(paper).toContainText('To Tam Ashby');
    expect((await saved(page)).endings).toEqual(['dark']);
  });

  test('the collection fits folded and unfolded and an older save can read all eight letters', async ({ page }) => {
    await open(page, 7, { notes: true });
    const names = ['nonstop', 'exchange', 'relieved', 'open', 'terminus', 'dean', 'seated', 'dark'];
    await page.evaluate(endings => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, endings }));
    }, names);
    await page.reload();
    for (const [width, height] of Object.values(SCREENS)) {
      await page.setViewportSize({ width, height });
      await expect(page.getByRole('button', { name: 'Dead Letters' })).toBeInViewport();
      expect(await lost(page, '.title')).toEqual([]);
    }
    await page.getByRole('button', { name: 'Dead Letters' }).tap();
    for (const id of names) {
      await page.locator('[data-letter=' + id + ']').tap();
      await expect(page.locator('.depot article')).toHaveAttribute('data-open', id);
      await expect(page.locator('.depot article')).toContainText('To the passenger');
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Dead Letters' })).toBeVisible();
  });
});

test('find a signal, move next to it and turn it green with Gear on a foldable', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await enter(page);
  await page.locator('[data-goal=signal]').tap();
  await page.getByRole('button', { name: 'Fight', exact: true }).tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.lesson')).toContainText('Two green lights');
  await page.getByRole('button', { name: 'Got it' }).tap();
  const find = page.getByRole('button', { name: 'Find a signal, 0 of 2 lit' });
  await find.tap();
  await settled(page);
  const from = await page.evaluate(() => window.redline.stage.screenOf(window.redline.battle!.e.signals[0]!.at));
  await find.tap();
  await settled(page);
  const later = await page.evaluate(() => window.redline.stage.screenOf(window.redline.battle!.e.signals[0]!.at));
  expect(Math.hypot(from.x - later.x, from.y - later.y)).toBeGreaterThan(40);
  await find.tap();
  await settled(page);
  await page.getByRole('tab', { name: 'Move' }).tap();
  await page.locator('[data-action=stride]').tap();
  await settled(page);
  const at = await page.evaluate(() => {
    const { stage, battle } = window.redline, e = battle!.e, c = e.active!;
    const walk = [...e.walks(c, e.speed(c)).values()].filter(w => e.nearbySignal(w.path.at(-1)!) === e.signals[0]).sort((a,b) => a.cost - b.cost)[0];
    return walk && stage.screenOf(walk.path.at(-1)!);
  });
  expect(at).toBeTruthy();
  await page.touchscreen.tap(at!.x, at!.y);
  await page.locator('.tip .go').tap({ timeout: 4000 });
  const gear = page.getByRole('tab', { name: 'Gear' });
  await expect(gear).toHaveAttribute('title', 'Light signal');
  await gear.tap();
  await page.locator('[data-action=light-signal]').tap();
  await expect(page.locator('.find-signal')).toContainText('1/2 lit');
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).tap();
  await expect(page.locator('.find-signal')).toContainText('1/2 lit');
  expect(await page.evaluate(() => window.redline.battle!.e.signals.map(s => s.lit))).toEqual([true, false]);
});

for (const [route, reply, result] of [['countersign', 'send-on', 'five legs'], ['show-receipt', 'send-knight', 'stamp for the extra weight'], ['show-receipt', 'send-button', 'when I was seven'], ['walk-away', '', 'starts tapping']] as const) {
  test(`Eckington Yard by touch · ${reply || route}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 412, height: 570 });
    const told = tale(['maren', 'brannoch', 'ilyrene', 'grukka', 'pip'], w => w.flag('minute-returned'));
    if (route === 'countersign') told.you = deliveryHero();
    await openStory(page, 'local', told);
    const talk = page.locator('.dialogue:visible');
    const pick = async (id: string) => {
      const target = talk.locator(`[data-choice="${id}"]`);
      for (let i = 0; i < 14; i++) {
        const next = talk.locator('button.next');
        await next.or(target).first().waitFor();
        if (await target.count()) { await target.tap(); return; }
        await next.tap();
      }
      throw new Error(`Could not reach ${id}`);
    };
    await pick('yard');
    await pick(route);
    if (reply) await pick(reply);
    await expect(talk).toContainText(result);
  });
}

test('all ten camp destinations stay clear of the menu while folding and the exit shows where you are walking', async ({ page }) => {
  test.setTimeout(110_000);
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'pip', 'grukka', 'fizzwick', 'ilyrene'], w => w.flag('vell-spared')), 7, { pace: 1 });
  const talk = page.locator('.dialogue:visible');
  await talk.waitFor();
  while (await talk.count()) { await talk.locator('button').first().tap(); await page.waitForTimeout(80); }
  await expect(page.locator('.marker')).toHaveCount(10);
  for (const [width, height] of [[568, 320], [320, 470], [751, 390], [412, 570], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const obscured = await page.locator('.marker').evaluateAll(ms => ms.flatMap(m => {
      const r = m.getBoundingClientRect();
      for (const x of [r.left + 6, r.right - 6]) for (const y of [r.top + 6, r.bottom - 6]) {
        if (document.elementFromPoint(x, y)?.closest('.marker') !== m) return [m.textContent];
      }
      return [];
    }));
    expect.soft(obscured, String(width)).toEqual([]);
  }
  const rest = page.locator('.marker', { hasText: 'Lie down' });
  await expect(rest).toHaveAttribute('data-purpose', 'exit');
  await rest.tap();
  await expect(rest).toHaveAttribute('aria-current', 'location');
  await expect(talk).toContainText('still up');
});

test('the journal lists the people who would help at the doors, including the night mail', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding-3', tale(['maren', 'pip', 'grukka', 'fizzwick'], w => {
    w.regard('maren', 4); w.flag('riders-saved'); w.flag('denise-trusts'); w.flag('night-mail');
    w.flag('hands'); w.flag('song'); w.flag('seats'); w.flag('vell-relief'); w.flag('vell-spared');
  }));
  await page.getByRole('button', { name: 'The story so far' }).tap();
  const notes = page.getByRole('region', { name: 'At the doors' });
  await expect(notes).toContainText('Maren, Denise, Ray, Rita Bell');
  await expect(notes).toContainText('Bring Fizzwick');
  await expect(notes).toContainText('Vell');
  expect(await notes.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.getByRole('button', { name: 'Close' }).tap();
  await expect(page.locator('.dialogue')).toBeVisible();
});

test('Guard Ally survives a reload, asks the shield bearer and dents the right shield', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 3, { reactions: 'ask' });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 3,
    party: ['maren', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 4 + i, y: 6 } })),
    foes: [{ id: 'orc-scrapper', at: { x: 6, y: 6 } }],
  });
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.fights = { sandbox: f };
    localStorage.setItem(k, JSON.stringify(s));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Maren');
  };
  await resume();
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action=guard-ally]').tap();
  await page.locator('.party-rail .hero', { hasText: 'Pip' }).tap();
  await page.locator('.tip .go').tap();
  const guard = page.locator('.party-rail .hero', { hasText: 'Maren' });
  await expect(guard).toHaveAccessibleName(/Guarding Pip/);
  await resume();
  await expect(guard).toHaveAccessibleName(/Guarding Pip/);
  await page.locator('.end').tap();
  const block = page.getByRole('button', { name: /Use Guard Ally/ });
  await expect(block).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(/Block 5 of 6 damage to Pip/)).toBeVisible();
  await block.tap();
  await expect.poll(() => page.evaluate(() => window.redline.battle?.e.get('maren').shield?.hp)).toBe(19);
  await expect(guard).not.toHaveAccessibleName(/Guarding Pip/);
});

test('a fallen friend shows the actual recovery check and First Aid leaves them stable after reload', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 12);
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 12,
    party: [
      { build: PREMADES.find(b => b.id === 'ilyrene')!, at: { x: 4, y: 6 }, state: { items: {} } },
      { build: PREMADES.find(b => b.id === 'maren')!, at: { x: 5, y: 6 }, state: { hp: 1 } },
    ],
    foes: [{ id: 'orc-scrapper', at: { x: 6, y: 6 } }],
  });
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.fights = { sandbox: f };
    localStorage.setItem(k, JSON.stringify(s));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Ilyrene');
  };
  await resume();
  const patient = page.locator('.party-rail .hero', { hasText: 'Maren' }), note = page.locator('.dossier .triage');
  await patient.tap();
  await expect(note).toContainText('Dying 1 of 4 · Recovery DC 10 · Toughness');
  await expect(note).toContainText('Skills → First Aid');
  await note.tap();
  const skills = page.getByRole('tab', { name: 'Skills' });
  await expect(skills).toHaveAttribute('title', 'First Aid');
  await skills.tap();
  await page.locator('[data-action=first-aid]').tap();
  await patient.tap();
  await expect(page.locator('.tip')).toContainText('Critical failure increases dying');
  await page.locator('.tip .go').tap();
  await expect(patient).toHaveAccessibleName(/wounded 1/);
  await resume();
  await patient.tap();
  await expect(note).toContainText('Stable · Unconscious');
  await expect(note).not.toContainText('First Aid');
});

test('large story type and reduced camera motion survive reload and rotation', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 7);
  const choose = async (name: string) => {
    const button = page.getByRole('button', { name, exact: true });
    await button.tap();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toBeFocused();
  };
  await page.getByRole('button', { name: /^Settings/ }).tap();
  await choose('Larger');
  await choose('Reduced');
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/large-text/);
  await expect(page.locator('html')).toHaveClass(/reduce-motion/);
  await begin(page);
  const talk = page.locator('.dialogue:visible');
  await expect(talk).toContainText('Copper Kettle');
  for (const [width, height] of [[412, 570], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    expect(await talk.evaluate(el => Number.parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(21);
    expect(await talk.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  for (let i = 0; i < 3; i++) await talk.locator('.next').tap();
  const marker = page.locator('.marker[data-purpose=lead]');
  await marker.tap();
  await expect(talk).toContainText('Warden Vane');
  await page.reload();
  await page.getByRole('button', { name: /^Settings/ }).tap();
  await choose('Standard');
  await choose('System');
  await expect(page.locator('html')).not.toHaveClass(/large-text|reduce-motion/);
});

async function reach(page: Page, selector: string) {
  const next = page.locator('.dialogue:visible .next'), target = page.locator(selector);
  for (let i = 0; i < 16; i++) {
    await next.or(target).first().waitFor({ timeout: 12_000 });
    if (await target.isVisible()) { await target.tap(); return; }
    await next.tap();
  }
  throw new Error('Never reached ' + selector);
}

test.describe('Last Fare at the Siding', () => {
  test('lose a hand, try again and spend the winnings without leaving the cab', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'siding', tale(['maren', 'pip'], w => { w.earn(15); }));
    await reach(page, '.marker:has-text("horseless")');
    await reach(page, '[data-choice=meter]');
    await reach(page, '[data-choice=coin-1]');
    await expect(page.locator('.dialogue')).toContainText('cab plays 5');
    await reach(page, '[data-choice=replay]');
    await expect(page.locator('.fare-coin')).toHaveCount(5);
    await reach(page, '[data-choice=tip-please]');
    await expect(page.locator('.suggested')).toHaveText('3Hint');
    await reach(page, '[data-choice=coin-3]');
    await reach(page, '[data-choice=coin-2]');
    await reach(page, '[data-choice=pay]');
    await reach(page, '[data-choice=vest]');
    await page.locator('.marker:visible').first().waitFor();
    await expect(page.getByRole('button', { name: /horseless/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'The story so far' }).tap();
    await expect(page.locator('body')).toContainText('grey mare');
  });

  test('the last hand fits, remembers every coin and pays Miss May once', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'siding-3', tale([], w => {
      for (const id of ['meter', 'fare-0', 'fare-1']) w.flag(id);
    }), 41, { largeText: true });
    await reach(page, '.marker:has-text("horseless")');
    await reach(page, '[data-choice=meter]');
    const meter = page.locator('.cab-meter');
    await expect(meter).toContainText('Fare left 15');
    for (const [width, height] of [[344, 580], [412, 570], [751, 390], [704, 850]] as const) {
      await page.setViewportSize({ width, height });
      expect(await page.locator('.fare-game').evaluate(x => x.scrollWidth <= x.clientWidth)).toBe(true);
      expect(await lost(page, '.fare-game')).toEqual([]);
    }
    await reach(page, '[data-choice=coin-5]');
    await expect(meter).toContainText('You 5 · Cab 1');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(meter).toContainText('You 5 · Cab 1');
    await expect(page.locator('[data-choice=coin-5]')).toHaveCount(0);
    await reach(page, '[data-choice=coin-4]');
    await reach(page, '[data-choice=coin-3]');
    await reach(page, '[data-choice=no]');
    await page.locator('.marker:visible').first().waitFor();
    await page.getByRole('button', { name: 'The story so far' }).tap();
    await expect(page.locator('body')).toContainText('first break');
  });

  test('you can walk away with the original fare and no claim on the prize', async ({ page }) => {
    await page.setViewportSize({ width: 751, height: 390 });
    await openStory(page, 'siding-2', tale([], w => { w.earn(20); }));
    await reach(page, '.marker:has-text("horseless")');
    await reach(page, '[data-choice=meter]');
    await reach(page, '[data-choice=put-away]');
    await expect(page.locator('[data-choice=no]')).toContainText('20 of 25');
    await expect(page.locator('[data-choice=pay]')).toHaveCount(0);
  });
});

for (const [id, kind] of [['maren', 'match'], ['ilyrene', 'spell']] as const) {
  test(`ignite empty oil by touch with a ${kind} and see it burning after a reload`, async ({ page }) => {
    await page.setViewportSize({ width: 704, height: 850 });
    await open(page, 21, { lessons: false, reduceMotion: true });
    const drill = DRILLS.find(d => d.id === 'oil')!;
    const savedFight = new Timeline(drillPlan(drill, [PREMADES.find(b => b.id === id)!], 'normal')).save();
    await page.evaluate(f => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, savedFight);
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /Back to the fight/ }).tap();
      await page.locator('.end:visible').waitFor();
    };
    await resume();
    await page.getByRole('tab', { name: kind === 'match' ? 'Gear' : 'Magic' }).tap();
    await page.locator(kind === 'match' ? '[data-action=match]' : '[data-action^="cast:breathe-fire:"]').tap();
    const point = { x: 8, y: 6 };
    const at = await page.evaluate(async p => {
      window.redline.stage.look(p, true);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return window.redline.stage.screenOf(p);
    }, point);
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator('.tip')).toContainText('Oil burns for two rounds');
    await expect(page.locator('.tip')).toContainText('Burns Captain Wick for 1–6');
    const burning = () => page.evaluate(at => {
      const e = window.redline.battle!.e;
      return e.burning(e.active!, at);
    }, point);
    expect(await burning()).toBe(false);
    await page.locator('.tip .go').tap();
    await expect.poll(burning).toBe(true);
    await page.locator('.end:visible').waitFor();
    await resume();
    expect(await burning()).toBe(true);
    expect(await page.evaluate(() => window.redline.battle!.e.active!.turn.actions)).toBe(kind === 'match' ? 2 : 1);
  });
}

function deliveryHero() {
  const rng = new SeededRng(22), roll = () => rng.next();
  const b = randomBuild('you', roll, { ancestry: 'human', cls: 'courier' });
  return restyle(outfit(settle({ ...b, name: 'Nona Bell', subclass: 'post-road', classFeats: ['emergency-parcel'] }, roll)));
}

test('create a Courier, choose a route and open the story with a satchel', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  await page.getByRole('button', { name: /Begin the story/ }).tap();
  await page.getByRole('button', { name: 'Create a hero' }).tap();
  await page.locator('[data-pick=courier]').tap();
  await expect(page.locator('.stop-body')).toContainText('Running Start');
  await page.locator('[data-pick=post-road]').tap();
  await page.locator('[data-pick=back-streets]').tap();
  await page.locator('.stations').getByRole('button', { name: 'Training' }).tap();
  const feat = page.locator('[data-pick=emergency-parcel]');
  if (await feat.getAttribute('aria-pressed') !== 'true') await feat.tap();
  await page.getByRole('button', { name: 'Join the party' }).tap();
  await page.locator('.dialogue:visible').waitFor();
  const { tale: { you } } = await saved(page);
  expect([you.cls, you.subclass]).toEqual(['courier', 'back-streets']);
  expect(you.classFeats).toContain('emergency-parcel');
  expect(you.look.features).toContain('satchel');
});

for (const action of ['relay', 'emergency-parcel']) {
  test(`Courier can run, use ${action} and reload on the same turn`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await open(page, 3, { lessons: false, reduceMotion: true });
    const t = new Timeline({
      scene: 'metro', time: 'night', seed: 3,
      party: [
        { build: deliveryHero(), at: { x: 2, y: 8 } },
        { build: PREMADES.find(b => b.id === 'maren')!, at: { x: 6, y: 8 }, state: { hp: 3 } },
      ],
      foes: [{ id: 'wolf', at: { x: 14, y: 8 } }],
    });
    while ('event' in t.step) t.proceed();
    expect(t.e.active?.id).toBe('you');
    await page.evaluate(f => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, t.save());
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /Back to the fight/ }).tap();
      await expect(page.locator('.whose')).toContainText('Nona Bell');
    };
    await resume();
    await expect(page.locator('.whose .running')).toHaveText('Run 3');
    await expect(page.locator('.bar .hint')).toContainText('Move 3 squares');
    const at = await page.evaluate(async () => {
      const p = { x: 5, y: 8 }, stage = window.redline.stage;
      stage.look(p, true);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return stage.screenOf(p);
    });
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator('.tip .go')).toContainText('Move here');
    await page.locator('.tip .go').tap();
    await expect(page.locator('.whose .running')).toBeVisible();
    await expect(page.locator('.whose .running')).toHaveText('+1d8');
    await expect(page.locator('.bar .hint')).toContainText('+1d8');
    await page.getByRole('tab', { name: 'Attack' }).tap();
    await page.locator(`[data-action="${action}"]`).tap();
    await page.locator('.party-rail .hero', { hasText: 'Maren' }).tap();
    await expect(page.locator('.tip')).toContainText('1d8');
    await page.locator('.tip .go').tap();
    const result = () => page.evaluate(() => {
      const e = window.redline.battle!.e, m = e.get('maren');
      return { actions: e.active!.turn.actions, hp: m.hp, held: m.effects.some(x => x.id === 'momentum'), spent: !e.get('you').effects.some(x => x.id === 'momentum') };
    });
    await expect.poll(async () => (await result()).spent).toBe(true);
    await page.locator('.end:visible').waitFor();
    const after = await result();
    expect(after.actions).toBe(action === 'relay' ? 2 : 1);
    expect(after.held).toBe(action === 'relay');
    expect(after.hp > 3).toBe(action === 'emergency-parcel');
    await resume();
    expect(await result()).toEqual(after);
  });
}

for (const take of [true, false]) {
  test(`Keep Watch follows Pip across a reload and Grukka can ${take ? 'intercept' : 'save her reaction'}`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await open(page, 1, { lessons: false, reactions: 'ask' });
    const fight = new Timeline({
      scene: 'metro', time: 'night', seed: 1,
      party: ['grukka', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 3 + i, y: 7 } })),
      foes: [{ id: 'wolf', at: { x: 8, y: 7 } }],
    });
    await page.evaluate(f => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, fight.save());
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /Back to the fight/ }).tap();
    };
    await resume();
    await page.getByRole('tab', { name: 'Gear' }).tap();
    await page.locator('[data-action=swap]').tap();
    await page.locator('.whose [aria-label="2 actions"]').waitFor();
    await page.getByRole('tab', { name: 'Attack' }).tap();
    await expect(page.locator('.acts')).toContainText('Shortbow');
    await page.locator('[data-action=watch]').tap();
    await page.locator('.party-rail .hero', { hasText: 'Pip' }).tap();
    await expect(page.locator('.tip')).toContainText('Shortbow');
    await page.locator('.tip .go').tap();
    const guard = page.locator('.party-rail .hero', { hasText: 'Grukka' });
    await expect(guard).toHaveAccessibleName(/Watching Pip/);
    await page.locator('.end').tap();
    const prompt = page.locator('.prompt');
    await expect(prompt).toContainText('Wolf closes on Pip');
    await resume();
    await expect(prompt).toContainText('Wolf closes on Pip');
    await expect(guard).toHaveAccessibleName(/Watching Pip/);
    const response = prompt.getByRole('button', { name: take ? /Use Keep Watch/ : /Save it/ });
    await expect(response).toBeInViewport({ ratio: 1 });
    await response.tap();
    await expect(page.locator('.whose')).toContainText(take ? 'Pip' : 'Grukka');
    const state = () => page.evaluate(() => {
      const e = window.redline.battle!.e;
      return [e.get('grukka').reaction, e.get('foe-0').hp, e.get('pip').hp > 0];
    });
    expect(await state()).toEqual([!take, take ? 9 : fight.e.get('foe-0').hp, take]);
    const after = await state();
    await resume();
    await expect(page.locator('.whose')).toContainText(take ? 'Pip' : 'Grukka');
    expect(await state()).toEqual(after);
  });
}

test('Platform Zero is a third ticket and a greeting survives a reload on the cover', async ({ page }) => {
  test.setTimeout(80_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 72);
  const run = board([PREMADES[0]!], 9, null, false, 'easy');
  run.cleared = 2;
  run.aboard = null;
  run.signatures = [1];
  await page.evaluate(run => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run }));
  }, run);
  await page.reload();
  const boardAgain = page.getByRole('button', { name: /^Last Train/ });
  await boardAgain.tap();
  await expect(page.locator('.ticket')).toHaveCount(2);
  const ticket = page.getByRole('button', { name: /^Platform Zero/ });
  await expect(ticket).toContainText('No signature');
  await ticket.tap();
  await expect(page.locator('.dialogue')).toContainText('reflection');
  const next = page.getByRole('button', { name: 'Continue' });
  await next.tap();
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('The other Maren Holt');
  await next.tap();
  const end = page.locator('.end:visible');
  await expect(end).toBeEnabled();
  await page.reload();
  await boardAgain.tap();
  await expect(end).toBeEnabled();
  await expect(page.locator('.goal')).toContainText('Speak your name');
  const skills = page.getByRole('tab', { name: 'Skills' });
  if (!await skills.getAttribute('title')) {
    await end.tap();
    await expect(end).toBeEnabled();
  }
  await expect(skills).toHaveAttribute('title', 'Speak your name');
  await skills.tap();
  await page.locator('[data-action=speak-name]').tap();
  await page.getByRole('button', { name: 'The other Maren Holt', exact: true }).tap();
  await expect(page.locator('.tip')).toContainText('fight ends here');
  await page.locator('.tip .go').tap();
  await expect(page.locator('.modal')).toContainText('Two trains');
  await page.getByRole('button', { name: 'Back aboard' }).tap();
  await expect(page.locator('.find')).toContainText('Half a Ticket');
  await page.getByRole('button', { name: 'Take it' }).tap();
  await expect(page.locator('.find')).toHaveCount(0);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run);
  expect(state).toMatchObject({ other: 'Maren Holt', cleared: 3, signatures: [1], found: null, riders: [{ boons: ['half-ticket'] }] });
  await expect(ticket).toHaveCount(0);
});

test('Change Places trades squares, survives reload and cannot be spent again', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await open(page);
  const run = board([PREMADES[0]!], 9, null, false, 'easy');
  run.cleared = 3;
  run.riders[0]!.boons.push('half-ticket');
  run.other = 'Maren Holt';
  run.been = ['yard', 'carriage', 'glass'];
  run.aboard = null;
  run.at = 0;
  const a = { x: 4, y: 6 }, b = { x: 7, y: 6 };
  const t = new Timeline({ scene: 'carriage', time: 'night', seed: 7, challenge: 'easy',
    party: [{ ...run.riders[0]!, at: a }], foes: [{ id: 'zombie-shambler', name: 'Straphanger', at: b }] });
  while ('event' in t.step) t.proceed();
  await page.evaluate(({ run, fight }) => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run, fights: { run: fight } }));
  }, { run, fight: t.save() });
  const gear = page.getByRole('tab', { name: 'Gear' });
  const action = page.locator('[data-action=change-places]');
  const positions = () => page.evaluate(() => ['maren', 'foe-0'].map(id => window.redline.battle!.e.get(id).pos));
  for (const repeat of [false, true]) {
    await page.reload();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await gear.tap();
    if (!repeat) {
      expect(await positions()).toEqual([a, b]);
      await action.tap();
      await page.getByRole('button', { name: 'Straphanger', exact: true }).tap();
      await expect(page.locator('.tip')).toContainText('Trade squares');
      await page.locator('.tip .go').tap();
    }
    await expect(action).toHaveAttribute('aria-disabled', 'true');
    expect(await positions()).toEqual([b, a]);
  }
});

test('edge arrows identify foes at 344px and return to the same hero without acting', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 882 });
  await startFight(page);
  const who = () => page.evaluate(() => {
    const { stage, battle } = window.redline, e = battle!.e, c = e.active!;
    return { name: c.name, actions: c.turn.actions, at: stage.screenOf(c.pos) };
  });
  const before = await who();
  const cues = await page.evaluate(() => {
    const { stage, battle } = window.redline, e = battle!.e;
    return e.enemies(e.active!).flatMap(c => {
      const p = stage.units.get(c.id)!.pointer;
      return p.hidden ? [] : [{ label: p.getAttribute('aria-label'), text: p.innerText, name: c.name, feet: e.gap(e.active!, c) }];
    });
  });
  expect(cues.length).toBeGreaterThanOrEqual(2);
  expect(new Set(cues.map(c => c.text)).size).toBe(cues.length);
  for (const cue of cues) {
    expect(cue.label).toContain(cue.name);
    expect(cue.label).toContain(cue.feet + ' feet');
    expect(cue.text).toContain(cue.feet + '′');
  }
  for (const cue of cues.slice(0, 2)) {
    await page.getByRole('button', { name: cue.label!, exact: true }).tap();
    await settled(page);
    const back = page.getByRole('button', { name: 'Return to ' + before.name });
    await expect(back).toBeVisible();
    expect(await lost(page, '.stage-overlay')).toEqual([]);
    const there = await page.evaluate(name => {
      const { stage, battle } = window.redline;
      return stage.screenOf(battle!.e.creatures.find(c => c.name === name)!.pos);
    }, cue.name);
    expect(there.x).toBeGreaterThan(80);
    expect(there.x).toBeLessThan(264);
    await back.tap();
    await settled(page);
    await expect(back).toBeHidden();
    const after = await who();
    expect(after.actions).toBe(before.actions);
    expect(after.name).toBe(before.name);
    expect(Math.abs(after.at.x - 172)).toBeLessThan(18);
  }
});

test('a short cover leaves a strip of usable map under the log during the first lesson', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await startFight(page);
  const room = await page.evaluate(() => {
    const bottom = document.querySelector('.log')!.getBoundingClientRect().bottom;
    const top = document.querySelector('.lesson')!.getBoundingClientRect().top;
    return top - bottom;
  });
  expect(room).toBeGreaterThan(60);
  await page.getByRole('button', { name: 'Got it' }).tap();
  await settled(page);
  expect(await page.locator('.pointer:visible').count()).toBeGreaterThanOrEqual(2);
  expect(await lost(page, '.stage-overlay')).toEqual([]);
});

test('a returning guest whose table closed can get back to their own chapter by touch', async ({ context, browser }) => {
  const page = await context.newPage();
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt');
  const host = await browser.newPage();
  try {
    await open(host);
    await host.getByRole('button', { name: /^Play together/ }).click();
    await host.getByRole('button', { name: 'Open a table' }).click();
    const code = await host.locator('.code').innerText();
    await page.goto('/?join=' + code);
    await page.getByLabel('Your name').fill('Kit');
    await page.getByRole('button', { name: 'Sit down' }).tap();
    await expect(page.locator('.dialogue')).toContainText('You’ve got a chair');
    await page.goto('about:blank');
    await host.getByRole('button', { name: 'Close the table' }).click();
    await expect(host.getByRole('button', { name: 'Open a table' })).toBeVisible();
    const closed = page.waitForResponse('/table/' + code);
    await page.goto('/?join=' + code);
    expect((await closed).status()).toBe(404);
    await expect(page.getByRole('status')).toContainText('Your own story');
    await page.getByRole('button', { name: 'Main menu' }).tap();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toBeVisible();
    expect((await saved(page)).chapter).toBe('crypt');
    expect(await page.pageErrors()).toEqual([]);
  } finally { await host.close(); }
});

test('assign the front rank, preview both tickets and play the saved formation on the cover', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  const run = board(PREMADES.slice(0, 4), 14);
  run.aboard = null;
  await page.evaluate(run => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run }));
  }, run);
  await page.reload();
  const ride = page.getByRole('button', { name: /^Last Train/ });
  await ride.tap();
  const plan = page.getByRole('button', { name: /^Formation/ });
  await expect(plan).toContainText('Automatic');
  await plan.tap();
  const draft = page.getByRole('dialog', { name: 'Marching order' });
  const style = (name: string) => draft.getByRole('button', { name, exact: true });
  const maps = draft.locator('canvas');
  await expect(maps).toHaveCount(2);
  const overview = await maps.first().boundingBox();
  await draft.getByRole('button', { name: /^Enlarge/ }).first().tap();
  await expect(draft.locator('canvas:visible')).toHaveCount(1);
  const detail = await maps.first().boundingBox();
  expect(detail!.width).toBeGreaterThan(overview!.width * 1.6);
  const clearOfControls = async () => {
    const map = await draft.locator('canvas:visible').boundingBox();
    const row = await draft.locator('.panel > .row').boundingBox();
    const panel = await draft.locator('.panel').boundingBox();
    expect(map!.y).toBeGreaterThanOrEqual(panel!.y);
    expect(map!.y + map!.height).toBeLessThanOrEqual(row!.y);
  };
  await clearOfControls();
  await expect(draft).toContainText(/Cover|Rough ground|Hazard/);
  await draft.getByRole('button', { name: /^Shrink/ }).tap();
  await style('Close ranks').tap();
  await expect(maps).toHaveCount(2);
  const tight = await maps.first().evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await style('Spread out').tap();
  for (const [width, height] of [[412, 570], [751, 390], [344, 570], [568, 320], [704, 850], [933, 610]] as const) {
    await page.setViewportSize({ width, height });
    await draft.getByRole('button', { name: /^Enlarge/ }).last().tap();
    await clearOfControls();
    if (width === 412 || width === 704) {
      await page.setViewportSize(width === 412 ? { width: 568, height: 320 } : { width: 933, height: 610 });
      await expect(async () => clearOfControls()).toPass({ timeout: 3_000 });
    }
    await draft.getByRole('button', { name: /^Shrink/ }).tap();
  }
  await page.setViewportSize({ width: 412, height: 570 });
  expect(await maps.first().evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(tight);
  await draft.getByRole('button', { name: /Ilyrene Vash/ }).tap();
  await draft.getByRole('button', { name: /Maren Holt/ }).tap();
  await expect(draft.locator('.march button').first()).toContainText('Ilyrene');
  expect(await draft.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await style('Set formation').tap();
  await expect(plan).toContainText('Ilyrene');
  await page.reload();
  await ride.tap();
  await expect(plan).toContainText('Spread out');
  await plan.tap();
  await style('Automatic').tap();
  await style('Cancel').tap();
  await expect(plan).toContainText('Ilyrene');
  await plan.tap();
  await style('Automatic').press('Enter');
  await expect(style('Automatic')).toBeFocused();
  await style('Set formation').press('Enter');
  await expect(plan).toContainText('Automatic');
  await expect(plan).toBeFocused();
  await plan.press('Enter');
  await draft.getByRole('button', { name: /Ilyrene Vash/ }).press('Enter');
  await draft.getByRole('button', { name: /Maren Holt/ }).press('Enter');
  await expect(style('Close ranks')).toHaveAttribute('aria-pressed', 'true');
  await style('Spread out').press('Enter');
  await style('Set formation').press('Enter');
  await expect(plan).toContainText('Ilyrene');
  await page.locator('.ticket').first().tap();
  await expect(page.locator('.end:visible')).toBeEnabled({ timeout: 45_000 });
  const opening = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('redline.save.v1')!);
    return { formation: s.run.formation, scene: s.fights.run.plan.scene, party: s.fights.run.plan.party };
  });
  expect(opening.party.map((p: { build: { id: string } }) => p.build.id)).toEqual(run.riders.map(r => r.build.id));
  const at = positions(SCENES[opening.scene]!, opening.formation);
  for (const p of opening.party) expect(p.at).toEqual(at[opening.formation.order.indexOf(p.build.id)]);
});

test('a stop shows what went into recovery and who is offering the next potion', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  const run = board(PREMADES.slice(0, 4), 112);
  run.riders[0]!.state.items = { 'healing-potion': 1 };
  const party = run.riders.map(rider);
  const lead = party[0]!;
  lead.hp = 0;
  lead.items['healing-potion'] = 0;
  const cleric = party[2]!.caster!;
  cleric.font!.left--;
  run.at = 0;
  clear(run, party);
  run.aboard = null;
  await page.evaluate(run => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run }));
  }, run);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  const seat = page.locator('.seat').first(), last = seat.locator('.recovery');
  await expect(last).toContainText('21 → 0 HP');
  await expect(last).toContainText('11 HP back');
  await expect(last).toContainText('1 potion used');
  await expect(last).toContainText('1 potion found');
  await expect(last).toContainText('+1 wound');
  await expect(page.locator('.seat').nth(2).locator('.recovery')).toContainText('1 spell spent');
  await seat.getByRole('button', { name: /Drink a potion/ }).tap();
  await expect(seat.locator('.hp')).not.toHaveText('11 / 21');
  await expect(last).toContainText('11 HP back');
  await expect(seat.getByRole('button', { name: /Drink Ilyrene’s potion/ })).toBeVisible();
  await seat.getByRole('button', { name: /Drink Ilyrene’s potion/ }).tap();
  await expect(page.locator('.seat').nth(3)).toContainText('2 potions');
});

test('a trusted friend teaches a move at the Siding and it survives camp and combat reloads', async ({ page }) => {
  test.setTimeout(135_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding-3', tale(['maren', 'brannoch', 'pip', 'grukka', 'fizzwick', 'ilyrene'], w => {
    w.tale.level = 2;
    w.regard('maren', 6);
    w.regard('pip', 3);
    w.regard('grukka', 2);
  }), 17, { challenge: 'easy' });
  const through = async (selector: string) => {
    const target = page.locator(selector), next = page.locator('.dialogue:visible .choices button');
    for (let i = 0; i < 50; i++) {
      await target.or(next).first().waitFor({ timeout: 18_000 });
      if (await target.count()) return;
      const leave = next.filter({ hasText: /Lie down|find another way|isn’t leaving/ });
      await (await leave.count() ? leave : next).first().tap();
    }
    throw new Error('Could not reach ' + selector);
  };
  await through('.marker:visible');
  await page.getByRole('button', { name: 'Lie down' }).tap();
  await through('.growth');
  await page.getByRole('button', { name: 'That’s everyone' }).tap();
  const bench = page.locator('.bench');
  const who = (m: string) => bench.locator(`button[data-mate="${m}"]`);
  const lesson = (m: string) => bench.locator(`button[data-slot="lesson-${m}"]`);
  await expect(lesson('grukka')).toHaveCount(0);
  await expect(lesson('maren')).toHaveCount(0);
  await who('maren').tap();
  await who('pip').tap();
  await lesson('pip').tap();
  await expect(lesson('pip')).toHaveAttribute('aria-pressed', 'true');
  await lesson('maren').tap();
  await expect(lesson('pip')).toHaveAttribute('aria-pressed', 'false');
  await expect(bench.locator('.learned')).toContainText('Hold the Gate');
  await who('maren').tap();
  await expect(bench.locator('.learned')).toHaveCount(0);
  await who('maren').tap();
  await who('pip').tap();
  await who('grukka').tap();
  await lesson('maren').tap();
  await page.setViewportSize({ width: 704, height: 850 });
  await expect(lesson('maren')).toHaveAttribute('aria-pressed', 'true');
  await page.setViewportSize({ width: 1160, height: 820 });
  await expect.poll(() => lost(page, '.bench .lessons')).toEqual([]);
  await page.setViewportSize({ width: 412, height: 570 });
  await bench.getByRole('button', { name: 'Go with 3' }).tap();
  await expect(page.locator('.dialogue')).toContainText('shoulder under mine');
  const choice = (await saved(page)).trail.entries.findLast(x => x.k === 'muster');
  expect(choice).toMatchObject({ teacher: 'maren', who: ['brannoch', 'pip', 'grukka'] });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('shoulder under mine', { timeout: 15_000 });
  await page.getByRole('button', { name: 'The story so far' }).tap();
  await expect(page.locator('.story-so-far .learned')).toContainText('Maren taught you Hold the Gate');
  await page.getByRole('button', { name: 'Close' }).tap();
  await through('.end:visible');
  const turn = page.locator('.end:visible');
  for (let i = 0; i < 5; i++) {
    await turn.waitFor({ timeout: 30_000 });
    if (await page.evaluate(() => window.redline.battle!.e.active?.id === 'you')) break;
    await turn.tap();
    await page.waitForTimeout(200);
  }
  const learned = page.locator('[data-action=signature]');
  await expect(learned).toContainText('Hold the Gate');
  const actions = () => page.evaluate(() => window.redline.battle!.e.get('you').turn.actions);
  const before = await actions();
  await learned.tap();
  await expect(page.locator('.tip')).toContainText('Tam Ashby');
  await expect(page.locator('.tip')).not.toContainText('No foes caught');
  const confirm = page.getByRole('button', { name: 'Use Hold the Gate' });
  await expect(confirm).toHaveAttribute('aria-description', `1 action · ${before - 1} left`);
  await confirm.tap();
  await expect.poll(actions).toBe(before - 1);
  await expect(learned).toHaveAttribute('aria-disabled', 'true');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(learned).toHaveAttribute('aria-disabled', 'true', { timeout: 30_000 });
  expect(await actions()).toBe(before - 1);
});

test.describe('Below the Dial', () => {
  test.use({ viewport: { width: 412, height: 570 } });

  async function tapThrough(page: Page, target: string) {
    const next = page.locator('.dialogue:visible .next'), button = page.locator(target);
    for (let i = 0; i < 25; i++) {
      await next.or(button).first().waitFor({ timeout: 15_000 });
      if (await button.isVisible()) { await button.tap(); return; }
      await next.tap();
    }
    throw new Error('Never reached ' + target);
  }

  async function visit(page: Page) {
    await openStory(page, 'siding-2', tale([], w => {
      w.tale.letter = { id: 'dark', to: 'Fran' };
      w.tale.level = 2;
      w.flag('radio-invited');
    }), 32, { largeText: true, reduceMotion: true, challenge: 'easy' });
    await tapThrough(page, '.marker:has-text("Lie down")');
    await tapThrough(page, '[data-choice=no]');
    await tapThrough(page, '.bench .primary');
    await tapThrough(page, '.marker:has-text("Open microphone")');
    await expect(page.locator('[data-choice=match]')).toHaveCount(0);
  }

  test('only an opened letter starts a return trip, and backing out preserves the current adventure', async ({ page }) => {
    await openStory(page, 'doors', tale([]));
    await page.getByRole('button', { name: 'Leave story' }).tap();
    await page.evaluate(() => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, endings: ['open'], post: { open: 'Fran' } }));
    });
    await page.reload();
    await page.getByRole('button', { name: 'Dead Letters' }).tap();
    await page.getByRole('button', { name: 'Clue for sealed letter 1', exact: true }).tap();
    await expect(page.locator('[data-carry]')).toHaveCount(0);
    await page.locator('[data-letter=open]').tap();
    const start = page.locator('[data-carry=open]');
    await start.tap();
    await page.locator('[data-answer=stay]').tap();
    await start.tap();
    await page.locator('[data-answer=go]').tap();
    await page.getByRole('button', { name: 'Back', exact: true }).tap();
    expect((await saved(page)).chapter).toBe('doors');
    await start.tap();
    await page.locator('[data-answer=go]').tap();
    await page.locator('.member[data-hero] button').first().tap();
    await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
    expect((await saved(page)).tale.letter).toEqual({ id: 'open', to: 'Fran' });
    await page.getByRole('button', { name: 'The story so far' }).tap();
    await expect(page.getByRole('region', { name: 'Below the Dial' })).toContainText('Fran');
  });

  test('read both clues, resume at the microphone, recover from a wrong answer and promise a hand', async ({ page }) => {
    await visit(page);
    await page.locator('[data-choice=listen]').tap();
    await expect(page.locator('.marker')).toHaveCount(3);
    expect(await lost(page, '.stage-overlay')).toEqual([]);
    await tapThrough(page, '.marker:has-text("Blue telephone")');
    await expect(page.locator('.dialogue')).toContainText('Two short flashes');
    await tapThrough(page, '.marker:has-text("Dispatch case")');
    await expect(page.locator('.dialogue')).toContainText('take the steps');
    await tapThrough(page, '.marker:has-text("Open microphone")');
    await page.locator('[data-choice=match]').tap();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.locator('[data-choice=guess-0]').tap();
    await tapThrough(page, '.marker:has-text("Open microphone")');
    await page.locator('[data-choice=match]').tap();
    await page.locator('[data-choice=answer]').tap();
    await tapThrough(page, '.dialogue:has-text("when you come to those doors") .next');
    await expect.poll(async () => (await saved(page)).tale.flags).toContain('radio-air');
  });

  test('a private call still introduces the caller and gives a keepsake', async ({ page }) => {
    await visit(page);
    await page.locator('[data-choice=private]').tap();
    await expect(page.locator('.dialogue')).toContainText('Vic, maintenance');
    await tapThrough(page, '.dialogue:has-text("hear trouble") .next');
    await expect.poll(async () => (await saved(page)).tale.flags).toContain('radio-line');
    const { tale: end } = await saved(page);
    expect(end.finds[end.you.id]).toContain('earpiece');
  });

  test('defend the studio from static and resume in the same room', async ({ page }) => {
    await visit(page);
    await page.setViewportSize({ width: 751, height: 390 });
    await page.locator('[data-choice=defend]').tap();
    await tapThrough(page, '.dialogue:has-text("Give me three rounds") .next');
    await expect(page.locator('.end:visible')).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.end:visible')).toBeVisible();
    expect(await page.evaluate(() => window.redline.battle!.e.goal)).toMatchObject({ kind: 'hold', rounds: 3 });
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).fights.story.plan.scene)).toBe('studio');
  });

  test('Studio B is also selectable for a Sandbox fight', async ({ page }) => {
    await enter(page);
    const card = page.locator('[data-scene=studio]');
    await card.tap();
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => card.locator('img').evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(0);
  });
});

test('call Crossfire, reload, then let Pip take the opposite angle on a folded screen', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 33, { lessons: false, reduceMotion: true });
  await page.getByRole('button', { name: /^Sandbox/ }).tap();
  await page.getByRole('button', { name: 'Practice', exact: true }).tap();
  await page.locator('[data-drill=crossfire]').tap();
  await expect(page.locator('.whose')).toContainText('Maren');
  await page.locator('[data-action=crossfire]').tap();
  const target = page.getByRole('button', { name: 'The heckler', exact: true });
  await target.tap();
  await expect(page.locator('.tip')).toContainText('+3');
  await expect(page.locator('.tip')).toContainText('Pip');
  await page.locator('.tip .go').tap();
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await page.locator('.end:visible').tap();
  await expect(page.locator('.whose')).toContainText('Pip');
  await page.locator('[data-action="strike:main:shortsword"]').tap();
  await target.tap();
  await expect(page.locator('.tip')).toContainText('+3 Crossfire');
  await expect(page.locator('.tip .go')).toBeInViewport({ ratio: 1 });
  await page.locator('.tip .go').tap();
  await expect.poll(() => page.evaluate(() => window.redline.battle?.line.credit)).toBe(true);
});

test.describe('travelling companions', () => {
  test.use({ viewport: { width: 412, height: 570 } });

  for (const [id, name] of [['pigeon', 'Ida and Sixpence'], ['corner', 'Mae Quick'], ['supper', 'Tomas Vale']]) {
    test(`give up the first find for ${name} and keep the same tickets across a reload`, async ({ page }) => {
      await open(page, 33, { largeText: true });
      const line = page.getByRole('button', { name: /^Last Train/ });
      await line.tap();
      await page.locator('.companions summary').tap();
      const guest = page.locator('[data-passenger=' + id + ']');
      await expect(guest).toContainText(name!);
      await guest.tap();
      await expect(page.locator('.seatmate')).toContainText(name!);
      await expect(page.locator('.companions')).toHaveCount(0);
      const before = await page.locator('.ticket').allTextContents();
      expect(before).toHaveLength(2);
      await page.reload();
      await line.tap();
      await expect(page.locator('.seatmate')).toContainText('0 of 3 conversations');
      await expect(page.locator('.ticket')).toHaveText(before);
      expect(await page.locator('.line-screen').evaluate(x => x.scrollWidth <= x.clientWidth)).toBe(true);
    });
  }

  test('a meal, a gift and a return ticket survive result screens and the logbook', async ({ page }) => {
    const run = board(PREMADES.slice(0, 4), 812, null, false, 'hard');
    invite(run, 'supper');
    for (let i = 0; i < 3; i++) {
      run.at = 0; clear(run, run.riders.map(rider));
      if (run.found) give(run, null);
      if (!i) { settlePassage(run, 'right'); run.aboard = null; }
    }
    const previous = { ...structuredClone(run), cleared: 6, passenger: { id: 'supper' as const, replies: [0, 1, 1] as [0, 1, 1] } };
    await open(page);
    await page.evaluate(state => {
      const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...save, ...state }));
    }, { run, rides: [entry(previous, '2026-12-12')] });
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /^Last Train/ }).tap();
    };
    await resume();
    await expect(page.locator('.passage')).toContainText('empty bowls');
    await page.locator('[data-choice=left]').tap();
    await expect(page.locator('.told')).toContainText('a potato');
    await resume();
    await expect(page.locator('.told')).toContainText('a potato');
    await page.getByRole('button', { name: 'Carry on' }).tap();
    await expect(page.locator('.find')).toContainText('Tomas’s Lunch Tin');
    await page.locator('.seat button').first().tap();
    await expect(page.locator('.seatmate')).toContainText('2 of 3');
    await page.getByRole('button', { name: 'Give up' }).tap();
    await page.locator('[data-answer=go]').tap();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await expect(page.locator('.logbook')).toContainText('The menu is a yard long');
    await expect(page.locator('.logbook')).toContainText('2 of 3 conversations');
    await page.locator('[data-rebook="1"]').tap();
    await expect(page.getByRole('status').filter({ hasText: 'Return ticket' })).toContainText('Dec');
    await page.locator('.companions summary').tap();
    await page.locator('[data-passenger=corner]').tap();
    await expect(page.locator('.seatmate')).toContainText('Mae Quick');
    expect(await page.evaluate(() => {
      const { run } = JSON.parse(localStorage.getItem('redline.save.v1')!);
      return [run.seed, run.challenge, run.cleared, run.riders[0].boons];
    })).toEqual([812, 'hard', 0, []]);
  });

  test('pass a hot supper to an injured friend, then reload without refilling it', async ({ page }) => {
    await open(page, 7, { lessons: false });
    const t = new Timeline({
      scene: 'metro', time: 'night', seed: 1,
      party: ['grukka', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 3 + i, y: 7 }, ...(i ? { state: { hp: 1 } } : { boons: ['tiffin'] }) })),
      foes: [{ id: 'wolf', at: { x: 8, y: 7 } }],
    });
    await page.evaluate(f => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, t.save());
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /Back to the fight/ }).tap();
      await page.getByRole('tab', { name: 'Gear' }).tap();
    };
    await resume();
    const lunch = page.locator('[data-action=share-supper]');
    await lunch.tap();
    await page.locator('.party-rail .hero', { hasText: 'Pip' }).tap();
    await expect(page.locator('.tip')).toContainText('1d8+5');
    await page.locator('.tip .go').tap();
    await expect(lunch).toHaveAttribute('aria-disabled', 'true');
    await resume();
    await expect(lunch).toHaveAttribute('aria-disabled', 'true');
    expect(await page.evaluate(() => window.redline.battle!.e.get('pip').hp)).toBeGreaterThan(1);
  });
});

test('divert the express by touch, check for friendly fire and keep the new track after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 7, { lessons: false, reduceMotion: true });
  await page.evaluate(fight => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: fight } }));
  }, trainDue(true));
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Brannoch');
  };
  await resume();
  const gear = page.getByRole('tab', { name: 'Gear' }), points = page.locator('[data-action=switch-track]');
  await expect(gear).toHaveAttribute('title', 'Throw the switch');
  await gear.tap();
  await points.tap();
  const choose = async (y: number) => {
    const pt = await page.evaluate(async y => {
      const { stage } = window.redline;
      const at = { x: 4, y };
      stage.look(at, true);
      // The camera recenters as the action list folds away.
      let before;
      do {
        before = stage.screenOf(at).y;
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      } while (Math.abs(before - stage.screenOf(at).y) > 0.25);
      return stage.screenOf(at);
    }, y);
    await page.touchscreen.tap(pt.x, pt.y);
  };
  await choose(11);
  const tip = page.locator('.tip');
  await expect(tip).toContainText('Also threatens Pip');
  await expect(tip).toContainText('2 actions · 1 left');
  const lane = () => page.evaluate(() => window.redline.battle!.e.express);
  expect(await lane()).toBe(5);
  await choose(9);
  await expect(tip).toContainText('New express lane');
  await expect(tip).not.toContainText('Pip');
  await expect(tip.locator('.go')).toBeInViewport({ ratio: 1 });
  await tip.locator('.go').tap();
  await expect.poll(lane).toBe(8);
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await resume();
  expect(await lane()).toBe(8);
  await gear.tap();
  await expect(points).toHaveCount(0);
  await expect(page.locator('.party-rail .in-lane')).toHaveCount(0);
  await expect(page.locator('.train-due')).toContainText('Train due');
  await page.getByRole('tab', { name: 'Move' }).tap();
  await page.locator('[data-action=step]').tap();
  await choose(8);
  await expect(tip).toContainText('The express is coming through here');
});

test.describe('Bell Street', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  for (const [origin, bill, door] of [['partner', 'paid', 'front'], ['lodger', 'favor', 'back-stair'], ['thief', 'table', 'front']] as const) {
    test(`the ${origin} can answer Bess by touch, settle with ${bill} and keep one key`, async ({ page }) => {
      test.setTimeout(90_000);
      const start = tale(['pip'], w => { w.earn(15); w.regard('pip', 4); });
      await openStory(page, 'siding', start);
      await reach(page, '.marker:has-text("Your trunk")');
      await reach(page, '[data-choice=' + origin + ']');
      await reach(page, '.marker:has-text("Lie down")');
      await expect(page.locator('[data-choice=sleep]')).toBeVisible();
      const after = (await saved(page)).tale;
      expect(after.flags).toContain('bell-' + origin);
      await openStory(page, 'siding-2', after);
      await reach(page, '.marker:has-text("Bess’s reply")');
      await reach(page, '[data-choice=' + bill + ']');
      await expect.poll(async () => (await saved(page)).trail.entries).toContainEqual({ k: 'choose', id: bill });
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await reach(page, '.marker:has-text("Lie down")');
      await expect(page.locator('[data-choice=sleep]')).toBeVisible();
      const paid = (await saved(page)).tale;
      expect(paid.silver).toBe(bill === 'paid' ? 0 : 15);
      expect(paid.deeds.filter(x => x.includes('Bell Street'))).toHaveLength(2);
      await openStory(page, 'siding-3', paid);
      await reach(page, '.marker:has-text("Two keys")');
      await reach(page, '[data-choice=' + door + ']');
      await reach(page, '.marker:has-text("Lie down")');
      await expect(page.locator('[data-choice=sleep]')).toBeVisible();
      expect((await saved(page)).tale.finds.you).toEqual([door + '-key']);
    });
  }

  for (const front of [true, false]) test(`use ${front ? 'Open House' : 'Out the Back'} in combat and reload`, async ({ page }) => {
    await open(page, 7, { lessons: false, reduceMotion: true });
    const t = new Timeline({
      scene: 'metro', time: 'night', seed: 1,
      party: ['grukka', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 3 + i, y: 7 }, boons: i ? [] : [front ? 'front-key' : 'back-stair-key'] })),
      foes: [{ id: 'wolf', at: { x: 8, y: 7 } }],
    });
    await page.evaluate(f => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, t.save());
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /Back to the fight/ }).tap();
      await page.getByRole('tab', { name: front ? 'Gear' : 'Move' }).tap();
    };
    const key = page.locator(front ? '[data-action=open-house]' : '[data-action=out-the-back]');
    await resume();
    await key.tap();
    if (front) {
      await page.locator('.party-rail .hero', { hasText: 'Pip' }).tap();
      await expect(page.locator('.tip')).toContainText('+2 status');
    } else {
      const p = await page.evaluate(async () => {
        const { stage } = window.redline;
        const at = { x: 3, y: 4 };
        stage.look(at, true);
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return stage.screenOf(at);
      });
      await page.touchscreen.tap(p.x, p.y);
      await expect(page.locator('.tip')).toContainText('15 feet');
    }
    await page.locator('.tip .go').tap();
    await expect(key).toHaveAttribute('aria-disabled', 'true');
    await resume();
    await expect(key).toHaveAttribute('aria-disabled', 'true');
    if (front) expect(await page.evaluate(() => window.redline.battle!.e.get('pip').effects.map(x => x.id))).toContain('open-house');
    else expect(await page.evaluate(() => window.redline.battle!.e.get('grukka').pos)).toEqual({ x: 3, y: 4 });
  });
});

test('compare a Crossfire angle before moving and see the same bonus after the Step', async ({ page }) => {
  await page.setViewportSize({ width: 475, height: 660 });
  const drill = DRILLS.find(d => d.id === 'crossfire')!;
  const plan = drillPlan(drill, ['maren', 'pip', 'brannoch', 'grukka'].map(id => PREMADES.find(p => p.id === id)!), 'normal');
  plan.party[1]!.at = { x: 10, y: 7 };
  await open(page, 33, { reduceMotion: true, lessons: false });
  await page.evaluate(fight => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: fight } }));
  }, new Timeline(plan).save());
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await expect(page.locator('.whose')).toContainText('Maren');
  await page.locator('[data-action=crossfire]').tap();
  const target = page.getByRole('button', { name: 'The heckler', exact: true });
  await target.tap();
  await page.locator('.tip .go').tap();
  await page.locator('.end:visible').tap();
  await expect(page.locator('.whose')).toContainText('Pip');
  await page.getByRole('tab', { name: 'Move' }).tap();
  await page.locator('[data-action=step]').tap();
  const p = await page.evaluate(async () => {
    const { stage } = window.redline;
    const at = { x: 9, y: 7 };
    stage.look(at, true);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return stage.screenOf(at);
  });
  await page.touchscreen.tap(p.x, p.y);
  await expect(page.locator('.tip')).toContainText('+3 Crossfire against The heckler');
  await page.locator('.tip .go').tap();
  await page.getByRole('tab', { name: 'Attack' }).tap();
  await page.locator('[data-action="strike:main:shortsword"]').tap();
  await target.tap();
  await expect(page.locator('.tip')).toContainText('+3 Crossfire');
});

test('the sorting office stamps replies and pairs both channels into a final note', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 17, { largeText: true });
  await page.evaluate(() => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, endings: ['open', 'dark', 'dean'], post: { open: 'Otto', dark: 'Anne', dean: 'Gill' },
      replies: { open: { line: 'Penny', air: 'Roy' }, dark: { air: 'Leah' } } }));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Dead Letters' }).tap();
  await expect(page.locator('.post-office')).toContainText('3 of 18 replies');
  await expect(page.locator('[data-letter=open]')).toContainText('Both replies');
  await expect(page.locator('[data-letter=dark]')).toContainText('On air');
  await expect(page.locator('[data-letter=dean]')).toContainText('Unanswered');
  await page.locator('[data-letter=dark]').tap();
  await expect(page.locator('.reply-slip')).toContainText('private call');
  await expect(page.locator('.after-hours')).toHaveCount(0);
  await page.locator('[data-letter=open]').tap();
  await expect(page.locator('.after-hours')).toContainText('left hands');
  await expect(page.locator('.reply-slip')).toContainText('Private call · Penny');
  await expect(page.locator('.reply-slip')).toContainText('On air · Roy');
  const clue = page.getByRole('button', { name: 'Clue for sealed letter 9' });
  await clue.tap();
  await expect(clue).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.after-hours')).toHaveCount(0);
  await expect(page.locator('[data-carry]')).toHaveCount(0);
  expect(await page.locator('.depot').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('practice a lost Last Train fight without replacing another save or changing the logbook', async ({ page }) => {
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 5, { lessons: false, reduceMotion: true, reactions: 'always' });
  const run = board([PREMADES[0]!], 9, null, false, 'normal');
  run.cleared = 5;
  run.at = 0;
  run.aboard = null;
  run.passenger = { id: 'pigeon', replies: [0, 1, 0] };
  const { goal, foes } = lineup(stops(run)[0]!);
  const t = new Timeline({ scene: 'metro', time: 'night', seed: 7, challenge: 'normal', goal,
    party: [{ build: run.riders[0]!.build, state: { hp: 1 }, boons: ['band'], at: { x: 3, y: 6 } }],
    foes: [{ ...foes[0]!, at: { x: 4, y: 6 } }] });
  const old = new Timeline(drillPlan(DRILLS[0]!, [PREMADES[0]!], 'easy')).save();
  await page.evaluate(({ run, fight, old }) => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run, fights: { run: fight, sandbox: old } }));
  }, { run, fight: t.save(), old });
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!));
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  async function lose() {
    const next = page.locator('.dialogue:visible .next'), end = page.locator('.end:visible');
    for (let i = 0; i < 30; i++) {
      await page.locator('.end:visible,.dialogue:visible .next,.modal:visible').first().waitFor();
      if (await page.locator('.modal:visible').count()) return;
      if (await next.count()) await next.tap();
      else await end.tap();
    }
    throw new Error('The driver never reached the rider');
  }
  await lose();
  const modal = page.locator('.modal');
  await expect(modal).toContainText('Off the train at Fort Totten');
  await expect(modal).toContainText('Sixpence');
  const before = await read();
  expect(before.rides).toHaveLength(1);
  expect(before.run).toBeNull();
  await modal.locator('[data-answer=practice]').tap();
  await modal.locator('[data-answer=stay]').tap();
  expect((await read()).fights.sandbox).toEqual(old);
  await modal.locator('[data-answer=practice]').tap();
  await modal.locator('[data-answer=go]').tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 15_000 });
  expect((await read()).fights.sandbox.plan).toEqual({ ...t.plan, rehearsal: true });
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await lose();
  await expect(modal).toContainText('Practice');
  await modal.locator('[data-answer=same]').tap();
  await expect(page.locator('.end:visible')).toBeVisible();
  await lose();
  await modal.locator('[data-answer=home]').tap();
  const after = await read();
  expect(after.rides).toEqual(before.rides);
  expect(after.farthest).toBe(before.farthest);
  expect(after.run).toBeNull();
  expect(after.fights.sandbox).toBeUndefined();
});

test('changing direction lets companions already in place stop running', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await open(page, 7, { pace: 1 });
  await page.getByRole('button', { name: /^Sandbox/ }).tap();
  await page.locator('[data-scene=ruin]').tap();
  await page.getByRole('button', { name: 'Walk around' }).tap();
  await expect(page.getByRole('button', { name: 'Back to setup' })).toBeVisible();
  const moods = await page.evaluate(async () => {
    const { stage, heroes } = window.redline;
    heroes.forEach((c, i) => { c.pos = { x: 3, y: 1 + i }; stage.place(c.id, c.pos); });
    const go = (x: number, y: number) => stage.onClick({ cell: { x, y }, x: 0, y: 0, unit: null, touch: true }, 0);
    const animations = () => heroes.map(c => Reflect.get(stage.units.get(c.id)!.actor, 'mood'));
    go(16, 2);
    await stage.wait(0.45);
    const running = animations();
    go(5, 1);
    await stage.wait(1.5);
    return { running, stopped: animations() };
  });
  expect(moods.running.slice(1)).toContain('walk');
  expect(moods.stopped).toEqual(['idle', 'idle', 'idle', 'idle']);
});

test('the Conductor encounter explains the stakes and identifies the target on a folded screen', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt');
  await expect(page.locator('.dialogue')).toContainText('Osric Vell', { timeout: 20000 });
  await reach(page, '[data-choice=fight]');
  await reach(page, '.lesson:has-text("Bring the Conductor to 0 HP") button');
  await expect(page.locator('.goal')).toHaveText('Defeat the Conductor');
  await page.locator('.goal button').tap();
  await expect(page.locator('.plate .target-name')).toHaveText('The Conductor');
  await expect.poll(() => page.evaluate(() => {
    const label = document.querySelector('.plate .target-name')!.getBoundingClientRect();
    return Math.abs(label.x + label.width / 2 - innerWidth / 2) < 2 && label.top > document.querySelector('.log')!.getBoundingClientRect().bottom;
  })).toBe(true);
  expect(await lost(page, '.goal')).toEqual([]);
});

test('Thornwood spoils and the chest survive Continue without paying twice', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'thornwood', tale(['maren', 'brannoch']), 7, { challenge: 'easy', lessons: false });
  await reach(page, '[data-choice=fight]');
  await page.locator('.dialogue .next').tap();
  await page.locator('.end:visible').waitFor({ timeout: 30000 });
  await playFight(page);
  await expect(page.locator('.dialogue .news')).toContainText('Battle loot');
  await reach(page, '[data-choice=sorry]');
  const chest = page.getByRole('button', { name: 'Open chest' });
  await reach(page, '.marker:has-text("Open chest")');
  await expect(page.locator('.dialogue')).toContainText('Express Boots');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('+10 feet of Speed', { timeout: 20000 });
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('chest_lid')!.rotation.x)).toBeLessThan(-1);
  await page.locator('.dialogue .next').tap();
  const down = page.getByRole('button', { name: 'Go down' });
  await expect(down).toBeVisible();
  const after = (await saved(page)).tale;
  const fight = (await saved(page)).trail.entries.find(e => e.k === 'fight')!;
  expect(fight.defeated).toBeGreaterThan(0);
  expect(after.silver).toBe(3 * fight.defeated!);
  expect(after.finds.you).toEqual(['boots']);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(down).toBeVisible({ timeout: 20000 });
  await expect(chest).toHaveCount(0);
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('chest_lid')!.rotation.x)).toBeLessThan(-1);
  await down.tap();
  await expect.poll(async () => (await saved(page)).chapter).toBe('crypt');
  expect((await saved(page)).tale).toMatchObject({ silver: after.silver, finds: after.finds });
});

test('Grukka has one swing, one throw, and a separate two-weapon move', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 1, { lessons: false });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 1,
    party: ['grukka', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 3 + i, y: 7 } })),
    foes: [{ id: 'wolf', at: { x: 3, y: 6 } }],
  });
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
  }, fight.save());
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  const hatchets = page.locator('.acts [data-action^="strike:"][data-action*="hatchet"]');
  await expect(hatchets.locator('.name')).toHaveText(['Hatchet', 'Throw hatchet']);
  await expect(page.locator('[data-action=twin-takedown]')).toBeVisible();
  await hatchets.first().tap();
  await expect(hatchets.first()).toHaveClass(/chosen/);
  await hatchets.last().tap();
  await expect(hatchets.last()).toHaveClass(/chosen/);
  await page.locator('.line .foe button').first().tap();
  await expect(page.locator('.tip .go')).toContainText('Throw hatchet');
  await page.locator('.tip .go').tap();
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers)).toContainEqual(expect.objectContaining({ action: 'strike:main:hatchet:thrown' }));
});

test('a pre-loot save can open the Thornwood chest by tapping its lid', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  await page.evaluate(t => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    const entries = [
      { k: 'scene', id: 'ruin' }, { k: 'choose', id: 'fight' },
      { k: 'fight', falls: 0, fallen: ['Dreg', 'Nettle'], living: 2 },
      { k: 'choose', id: 'sorry' }, { k: 'say' }, { k: 'say' }, { k: 'say' },
    ];
    localStorage.setItem(k, JSON.stringify({ ...s, chapter: 'thornwood', tale: t, trail: { tale: t, luck: [], entries } }));
  }, tale(['maren', 'brannoch']));
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.marker:has-text("Open chest")')).toBeVisible({ timeout: 20000 });
  const at = await page.evaluate(async () => {
    const { stage } = window.redline;
    stage.look({ x: 10, y: 5 }, true);
    await stage.wait(2);
    const lid = stage.world.getObjectByName('chest_lid')!;
    return stage.project(lid.localToWorld(lid.position.clone().set(0, 0.5, 0.55)));
  });
  await page.touchscreen.tap(at.x, at.y);
  await expect(page.locator('.dialogue')).toContainText('Express Boots');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.marker:has-text("Go down")')).toBeVisible();
  expect((await saved(page)).tale.silver).toBe(5);
});

test('@cloud a private invitation works by touch, only the host can close it, and solo works at capacity', async ({ page, browser, request }) => {
  const site = 'http://127.0.0.1:8788';
  await page.goto(site);
  await page.getByRole('button', { name: /^Play together/ }).tap();
  await page.getByLabel('Your name').fill('Kit');
  await page.getByRole('button', { name: 'Open a table' }).tap();
  const code = await page.locator('.code').innerText();
  expect(code).toMatch(/^[A-Z]{12}$/);
  const link = await page.getByLabel('Link to this table').inputValue();
  expect(link).toBe(site + '/#join=' + code);
  for (const [width, height] of Object.values(SCREENS)) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.code')).toBeVisible();
    expect(await page.evaluate(() => document.querySelector('.together')!.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Close the table' }).tap({ trial: true });
  }
  const guest = await browser.newPage({ hasTouch: true, viewport: { width: 412, height: 570 } });
  try {
    await guest.goto(link);
    await expect(guest.getByLabel('Table code')).toHaveValue(code);
    await guest.getByLabel('Your name').fill('Bob');
    await guest.getByRole('button', { name: 'Sit down' }).tap();
    await expect(page.locator('.together')).toContainText('Here with you: Bob');
    expect((await request.delete(site + '/table/' + code, { headers: { Origin: site } })).status()).toBe(405);
    expect((await request.post(site + '/table', { headers: { Origin: 'https://other.invalid' } })).status()).toBe(403);
    const rejected = await guest.evaluate(async room => {
      const socket = new WebSocket('ws://' + location.host + '/table/' + room, ['redline', 'seat.' + crypto.randomUUID()]);
      return new Promise<number>(resolve => {
        socket.onopen = () => socket.send(JSON.stringify({ name: 'Third seat', build: 'test', after: 0 }));
        socket.onmessage = e => { if (JSON.parse(e.data).ready) socket.send(JSON.stringify({ close: true })); };
        socket.onclose = e => resolve(e.code);
      });
    }, code);
    expect(rejected).toBe(4403);
    await page.reload();
    await expect(page.locator('.company')).toContainText('With Bob');
    await page.getByRole('button', { name: /^Play together/ }).tap();
    await expect(page.locator('.code')).toHaveText(code);
    await expect(page.locator('.together')).toContainText('Bob');
    await page.getByRole('button', { name: 'Close the table' }).tap();
    await expect(guest.locator('.modal')).toContainText('The table is gone');
    await guest.goto('about:blank');
    await guest.goto(link);
    await guest.getByRole('button', { name: 'Sit down' }).tap({ timeout: 10_000 });
    await expect(guest.getByRole('status')).toContainText('no table with that code');
  } finally { await guest.close(); }
  await page.getByRole('button', { name: 'Open a table' }).tap();
  await expect(page.getByRole('status')).toContainText('host a local game');
  await page.getByRole('button', { name: 'Main menu' }).tap();
  await page.getByRole('button', { name: /^Begin the story/ }).tap();
  await expect(page.locator('.member[data-hero]').first()).toBeVisible();
});
