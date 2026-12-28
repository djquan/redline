import { LAST_STOPS } from '../../src/story/last-word';
import type { Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { toCreature } from '../../src/rules/character';
import { BOONS } from '../../src/rules/boons';
import { SHARED_FINDS } from '../../src/story/pack';
import { TRACES } from '../../src/story/receipts';
import type { End } from '../../src/story/letters';
import { JOBS, acceptJob, jobIds, mailTicket } from '../../src/game/jobs';
import { farewell, invite } from '../../src/game/passengers';
import { fresh } from '../../src/game/saved';
import { PASSAGES, passageOf, settle as settlePassage } from '../../src/game/aboard';
import { positions } from '../../src/game/formation';
import { SCENES } from '../../src/world/scenes';
import { DRILLS, drillPlan } from '../../src/game/drills';
import { board, clear, departures, entry, give, lineup, rider, stops } from '../../src/game/run';
import { type FightPlan, Timeline } from '../../src/game/timeline';
import { SeededRng } from '../../src/rules/core';
import { PREMADES, randomBuild, outfit, restyle, settle } from '../../src/rules/premades';
import type { Page } from '@playwright/test';
import { begin, enter, expect, open, openStory, playFight, prepareStory, saved, tale, test, worn } from './play';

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
const settled = (page: Page, focus?: { x: number; y: number }) => page.evaluate(async point => {
  const { stage } = window.redline;
  if (point) stage.look(point, true);
  const at = () => stage.screenOf(point ?? window.redline.battle!.e.active!.pos);
  // Timers can run several times between slow WebGL frames on hosted runners.
  // Check the total drift over the window, including the last part of a slow pan.
  let anchor = at(), since = performance.now(), frames = 0;
  for (;;) {
    const time = await new Promise<number>(resolve => requestAnimationFrame(resolve));
    const now = at();
    if (Math.hypot(now.x - anchor.x, now.y - anchor.y) >= 0.2) {
      anchor = now;
      since = time;
      frames = 0;
    } else if (++frames >= 5 && time - since >= 200) return;
  }
}, focus);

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
      const review = growth.getByRole('button', { name: 'Review all 7' });
      await expect(review).toBeInViewport({ ratio: 1 });
      await review.tap();
      await expect(growth.locator('[data-review]')).toHaveCount(7);
      const maren = growth.locator('[data-review=maren]');
      await maren.tap();
      await expect(growth.locator('[data-grow=maren] [aria-checked=true]')).toBeFocused();
      await expect(growth.locator('[data-grow=maren] header')).toBeInViewport({ ratio: 1 });
      const learn = growth.locator('[data-grow=maren] [role=radio]').nth(1);
      await learn.scrollIntoViewIfNeeded(); await learn.tap();
      await expect(learn).toHaveAttribute('aria-checked', 'true');
      const learned = await learn.locator('b').innerText(), all = growth.getByRole('button', { name: 'That’s everyone' });
      await review.tap();
      await expect(maren).toContainText(learned);
      await growth.getByRole('button', { name: 'All talents' }).tap();
      await expect(learn).toHaveAttribute('aria-checked', 'true');
      await review.tap();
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
      await expect(talk).toContainText('Farragut North');
      expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('departures')?.userData.lines)).toEqual(['FARRAGUT NORTH']);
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
    await expect(page.locator('.tip .go')).toHaveText('Move here');
    // The picked square can be anywhere above the action bar, including
    // directly under the old position of the Move here or Cancel button.
    expect(await page.locator('.tip').evaluate(el => el.getBoundingClientRect().top
      >= document.querySelector('.bar')!.getBoundingClientRect().top)).toBe(true);
    expect(await lost(page, '.tip')).toEqual([]);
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

test('the Sandbox portraits keep ears, wings, horns and tall hats inside the frame', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await enter(page);
  const cropped = (selector: string) => page.locator(selector).evaluateAll(async nodes => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const clipped: string[] = [];
    for (const img of nodes as HTMLImageElement[]) {
      await img.decode();
      const w = canvas.width = img.naturalWidth, h = canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);
      const edge = (x: number, y: number, dx: number, dy: number) =>
        ctx.getImageData(x, y, dx, dy).data.some((value, i) => i % 4 === 3 && value > 32);
      if (edge(0, 0, w, 1) || edge(0, 0, 1, h) || edge(w - 1, 0, 1, h) || (img.classList.contains('full') && edge(0, h - 1, w, 1))) {
        clipped.push(img.alt || img.closest('button')!.dataset.foe!);
      }
    }
    return clipped;
  });
  await expect(page.locator('.critter .face:not([src])')).toHaveCount(0);
  await expect(page.locator('[data-foe=skeletal-giant] .face[src]')).toHaveCount(1);
  expect.soft(await cropped('.critter .face')).toEqual([]);
  await page.getByRole('button', { name: 'Party', exact: true }).tap();
  await expect(page.locator('.member .face.full[src]')).toHaveCount(4);
  expect.soft(await cropped('.member .face.full')).toEqual([]);
  await page.locator('[data-hero=ilyrene]').getByRole('button', { name: 'Dismiss' }).tap();
  await page.getByRole('button', { name: 'Choose a hero' }).tap();
  await expect(page.locator('[data-pick=ilyrene] .face[src]')).toHaveCount(1);
  await expect(page.locator('.benched .face:not([src])')).toHaveCount(0);
  expect(await cropped('.benched .face')).toEqual([]);
});

async function resumeMelee(page: Page, seed: number, foes: FightPlan['foes'], reduceMotion = true) {
  await page.setViewportSize({ width: 344, height: 570 });
  await open(page, seed, { pace: 1, lessons: false, reduceMotion, largeText: true });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed, challenge: 'easy',
    party: [{ build: PREMADES.find(p => p.id === 'maren')!, at: { x: 9, y: 6 } }],
    foes,
  }).save();
  await page.evaluate(fight => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: fight } }));
  }, fight);
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await page.locator('.end:visible').waitFor();
}

const resumeGiants = (page: Page) => resumeMelee(page, 1, [
  { id: 'skeletal-giant', at: { x: 9, y: 4 } }, { id: 'zombie-brute', at: { x: 6, y: 6 } },
]);

const resumeCrowd = (page: Page, still = true) => resumeMelee(page, 2, [
  { id: 'plague-zombie', at: { x: 9, y: 5 } }, { id: 'ghoul-stalker', at: { x: 8, y: 6 } },
  { id: 'zombie-shambler', at: { x: 10, y: 5 } },
], still);

test('damage, saves and misses stay with their targets and clear nearby faces as the camera moves', async ({ page }) => {
  await resumeCrowd(page, false);
  for (const [width, height, still] of [[751, 390, true], [344, 570, false], [320, 480, true], [704, 850, false]] as const) {
    await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
    await page.setViewportSize({ width, height });
    await page.locator('.float').last().waitFor({ state: 'detached' });
    await settled(page, { x: 9.5, y: 6.5 });
    const samples = await page.evaluate(async () => {
      const { stage } = window.redline;
      const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      const read = () => {
        const boxes = [...stage.overlay.querySelectorAll('.float')].map(e => e.getBoundingClientRect());
        const overlap = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const clear = boxes.every((b, i) => b.width > 0 && !boxes.slice(i + 1).some(r => overlap(r, b)) &&
          document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.tagName === 'CANVAS' &&
          [...stage.units.values()].every(({ actor, plate }) => {
            const { x, y } = stage.project(actor.root.getObjectByName('head')!.getWorldPosition(actor.root.position.clone()));
            return !overlap(b, plate.getBoundingClientRect()) && !overlap(b, new DOMRect(x - 5, y - 5, 10, 10));
          }));
        const center = (b: DOMRect) => b.x + b.width / 2;
        const bar = stage.units.get('maren')!.plate.getBoundingClientRect();
        return { count: boxes.length, clear, dx: center(boxes[0]!) - center(bar) };
      };
      stage.float('maren', 'Miss', 'info');
      stage.float('maren', '−17!', 'crit');
      stage.float('foe-0', 'Saved', 'good');
      await frame(); await frame();
      const before = read();
      stage.look({ x: 8.5, y: 7.5 }, true);
      await frame(); await frame();
      const after = read();
      stage.float('foe-1', 'Crit save', 'good');
      stage.float('foe-2', '−13!', 'crit');
      await frame(); await frame();
      const names = [...stage.overlay.querySelectorAll('.combat-text')].map(group => group.getAttribute('aria-label'));
      return { before, after, crowd: read(), names };
    });
    for (const result of [samples.before, samples.after]) expect.soft(result, String(width)).toMatchObject({ count: 3, clear: true });
    expect.soft(Math.abs(samples.before.dx - samples.after.dx), String(width)).toBeLessThan(2);
    expect.soft(samples.crowd, String(width)).toMatchObject({ count: 5, clear: true });
    expect.soft(samples.names).toEqual(['Maren Holt', 'Rush-Hour Dead', 'Ghoul Stalker', 'Zombie Shambler']);
  }
  await expect(page.locator('.combat-text')).toHaveCount(0);
  await page.locator('.end:visible').tap();
  await expect(page.locator('.float.hurt[data-for=maren]').first()).toHaveText('−5', { timeout: 15_000 });
});

/** Inspect the clipped portion of the initiative strip, including its scroll ends. */
const visibleTurns = (page: Page) => page.locator('.line').evaluate(rail => {
  const view = rail.getBoundingClientRect();
  const visible = [...rail.querySelectorAll('button')].map(b => b.getBoundingClientRect())
    .filter(b => b.right > view.left + 1 && b.left < view.right - 1);
  return visible.every(b => b.left >= view.left - 1 && b.right <= view.right + 1 && b.width >= 41.5 && b.height >= 44)
    ? visible.length : -1;
});

test('four full initiative portraits fit on the smallest phones and the last opens its dossier', async ({ page }) => {
  await resumeCrowd(page);
  for (const [width, height] of [[320, 480], [568, 320], [344, 570]] as const) {
    await page.setViewportSize({ width, height });
    await settled(page);
    expect.soft(await visibleTurns(page), String(width)).toBe(4);
  }
  const last = page.locator('.line button').last();
  const name = await last.getAttribute('aria-label');
  await last.tap();
  await expect(page.locator('.dossier h2')).toHaveText(name!);
});

test('in a close melee the health bars leave the next face clear on a folded phone', async ({ page }) => {
  await resumeCrowd(page);
  for (const [width, height] of [[344, 570], [751, 390], [704, 850], [320, 480]] as const) {
    await page.setViewportSize({ width, height });
    await settled(page);
    const view = await page.evaluate(() => {
      const { stage } = window.redline;
      const units = [...stage.units.values()];
      const heads = units.map(({ actor }) => stage.project(actor.root.getObjectByName('head')!.getWorldPosition(actor.root.position.clone())));
      const bars = units.map(({ plate }) => plate.getBoundingClientRect());
      const blocked = heads.filter(({ x, y }) => bars.some(b => x > b.left - 5 && x < b.right + 5 && y > b.top - 5 && y < b.bottom + 5));
      const visible = bars.every(b => document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.tagName === 'CANVAS');
      return { count: heads.length, visible, blocked, widths: bars.map(b => b.width), rider: heads[units.indexOf(stage.units.get('foe-0')!)]! };
    });
    expect.soft(view.count).toBe(4);
    expect.soft(view.visible, String(width)).toBe(true);
    expect.soft(view.blocked, String(width)).toEqual([]);
    expect.soft(Math.min(...view.widths)).toBeGreaterThanOrEqual(16);
    if (width === 344) {
      await page.touchscreen.tap(view.rider.x, view.rider.y);
      await expect(page.locator('.tip')).toContainText('Rush-Hour Dead');
      await page.keyboard.press('Escape');
    }
  }
});

test('nearby giants clear the initiative log and their own health bars after a fold', async ({ page }) => {
  await resumeGiants(page);
  for (const [width, height] of [[344, 570], [751, 390], [704, 850], [320, 480], [344, 570]] as const) {
    await page.setViewportSize({ width, height });
    await settled(page);
    const view = await page.evaluate(() => {
      const { stage } = window.redline;
      return ['foe-0', 'foe-1'].map(id => {
        const { actor, plate } = stage.units.get(id)!;
        const mark = actor.root.getObjectByName('horn-tip') ?? actor.root.getObjectByName('head')!;
        const at = stage.project(mark.getWorldPosition(mark.position.clone()));
        const bar = plate.getBoundingClientRect();
        return { id, clear: document.elementFromPoint(at.x, at.y)?.tagName === 'CANVAS',
          visible: document.elementFromPoint(bar.x + bar.width / 2, bar.y + bar.height / 2)?.tagName === 'CANVAS',
          gap: at.y - bar.bottom, x: at.x, y: at.y };
      });
    });
    for (const foe of view) {
      expect.soft(foe, String(width)).toMatchObject({ clear: true, visible: true });
      expect.soft(foe.gap, String(width)).toBeGreaterThan(1);
    }
    if (width === 344) {
      await page.touchscreen.tap(view[1]!.x, view[1]!.y);
      await expect(page.locator('.tip')).toContainText('Zombie Brute');
      await page.keyboard.press('Escape');
    }
  }
});

test('change gear after falling in the crypt, then retry with the vest on', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'crypt', tale(['pip'], w => {
    w.tale.pack = [{ id: 'vest', source: 'Thornwood chest' }];
  }), 7, { lessons: false, largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=fight]');
  const end = page.locator('.end:visible'), report = page.getByRole('dialog', { name: 'The party falls' });
  await reach(page, '.end:visible');
  const health = () => page.evaluate(() => window.redline.battle!.e.get('you').maxHp);
  const base = await health();
  for (let turns = 0; turns < 40; turns++) {
    await end.or(report).first().waitFor({ timeout: 30_000 });
    if (await report.count()) break;
    await end.tap();
  }
  const change = report.getByRole('button', { name: 'Change gear' });
  await expect(change).toBeVisible();
  await expect(report.getByRole('button', { name: 'Try with one fewer foe' })).toBeVisible();
  for (const [width, height] of [[320, 480], [751, 390], [704, 850], [568, 320], [344, 545]] as const) {
    await page.setViewportSize({ width, height });
    expect.soft(await lost(page, 'dialog.modal .recap + .row'), String(width)).toEqual([]);
    await expect(report.locator('h2')).toBeInViewport({ ratio: 1 });
  }
  await change.tap();
  const pack = page.getByRole('dialog', { name: 'Party inventory' });
  await pack.getByRole('button', { name: 'Equip Safety Vest' }).tap();
  await expect(pack.getByRole('status')).toContainText('equipped Safety Vest');
  await pack.getByRole('button', { name: 'Close', exact: true }).tap();
  await expect(report).toBeVisible();
  await change.tap();
  await expect(pack.locator('[data-find=vest]')).toContainText('Equipped · Tam Ashby');
  await page.keyboard.press('Escape');
  await expect(report).toBeVisible();
  await report.getByRole('button', { name: 'Try again', exact: true }).tap();
  await end.waitFor({ timeout: 30_000 });
  expect(await health()).toBe(base + 6);
  expect((await saved(page)).tale.equipped).toEqual({ vest: 'you' });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await end.waitFor({ timeout: 30_000 });
  expect(await health()).toBe(base + 6);
});

test('the defeat report leaves every rematch choice on screen and retries the same opening', async ({ page }) => {
  await resumeGiants(page);
  const opening = () => page.evaluate(() => {
    const { e, line } = window.redline.battle!;
    return { seed: line.plan.seed, mark: line.mark, active: e.active!.id, cast: e.creatures.map(c => [c.id, c.pos, c.hp]) };
  });
  const before = await opening();
  await page.locator('.end:visible').tap();
  const dialog = page.getByRole('dialog', { name: 'The party falls' });
  await expect(dialog).toContainText('34 damage');
  for (const [width, height] of [[320, 480], [751, 390], [704, 850], [568, 320], [344, 570]] as const) {
    await page.setViewportSize({ width, height });
    expect.soft(await lost(page, 'dialog.modal .panel'), String(width)).toEqual([]);
    const summary = dialog.locator('summary');
    await summary.tap();
    await expect(dialog.locator('.loss')).toContainText('Zombie Brute');
    await expect(dialog.locator('.loss .face[src]')).toBeInViewport({ ratio: 1 });
    expect.soft(await lost(page, 'dialog.modal .panel'), String(width)).toEqual([]);
    expect.soft(await dialog.evaluate(el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await summary.tap();
  }
  await expect(dialog).not.toContainText('potion');
  await expect(dialog).toContainText('21 HP at full health');
  await dialog.getByRole('button', { name: 'Retry same opening' }).tap();
  await page.locator('.end:visible').waitFor();
  expect(await opening()).toEqual(before);
});

test('a landscape skill description leaves the target clear for a critical Shove onto a live wire', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await open(page, 29, { pace: 3, lessons: false });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 29, twist: 'live',
    party: [{ build: PREMADES.find(p => p.id === 'maren')!, at: { x: 1, y: 8 } }],
    foes: [{ id: 'giant-rat', hp: 80, at: { x: 2, y: 8 } }],
  }).save();
  await page.evaluate(fight => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: fight } }));
  }, fight);
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await page.getByRole('tab', { name: 'Skills' }).tap();
  await page.locator('[data-action=shove]').tap();
  await settled(page);
  const target = await page.evaluate(() => {
    const { battle, stage } = window.redline;
    const at = stage.screenOf(battle!.e.get('foe-0').pos);
    return { ...at, clear: document.elementFromPoint(at.x, at.y)?.tagName === 'CANVAS' };
  });
  expect(target.clear).toBe(true);
  await page.touchscreen.tap(target.x, target.y);
  await expect(page.locator('.tip .go')).toHaveText('Shove');
  const hit = page.evaluate(() => new Promise<number>(resolve => {
    const { stage } = window.redline;
    const contact = () => {
      if (!stage.effects.root.getObjectByName('electric-discharge')) return;
      stage.effects.root.removeEventListener('childadded', contact);
      resolve(stage.middle('foe-0').x);
    };
    stage.effects.root.addEventListener('childadded', contact);
  }));
  await page.locator('.tip .go').tap();
  expect(await hit).toBe(9); // Centre of the wire at (4, 8), before the rat falls back.
  await expect(page.locator('.end:visible')).toBeEnabled();
  expect(await where(page, 'foe-0')).toEqual({ x: 3, y: 8 });
  expect(await page.evaluate(() => window.redline.battle!.e.get('foe-0').hp)).toBe(71);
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

  test('a transferred save identifies the story hero, the platform and the album before replacing anything', async ({ page }) => {
    await open(page);
    const before = await saved(page);
    const run = board(PREMADES.slice(0, 4), 714);
    invite(run, 'nightshift');
    run.at = 0;
    clear(run, run.riders.map(rider));
    const told = tale(['pip']);
    const copy = { ...fresh(), run, chapter: 'farragut', tale: told, trail: { tale: told, luck: [], entries: [] }, album: ['vest', 'boots'] };
    await page.getByRole('button', { name: /^Settings/ }).tap();
    await page.locator('input[type=file]').setInputFiles({
      name: 'red-line-save.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(copy)),
    });
    const dialog = page.getByRole('dialog', { name: 'Replace your save?' });
    await expect(dialog).toContainText('Tam Ashby');
    await expect(dialog).toContainText('Farragut North');
    await expect(dialog).toContainText('After Gallery Place, next stop 2 of 6');
    await expect(dialog).toContainText('2 finds');
    expect(await lost(page, 'dialog.import')).toEqual([]);
    expect(await saved(page)).toEqual(before);
    await dialog.getByRole('button', { name: 'Replace save' }).tap();
    await expect(page.getByRole('button', { name: /^Continue/ })).toContainText('Farragut North');
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    await expect(page.locator('.map .here')).toHaveText('Gallery Place');
    await expect(page.locator('.passage')).toContainText('Rosa Peña');
  });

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

test('title shortcuts never cover a destination, even with notes and letters', async ({ page }) => {
  await open(page, 7, { notes: true });
  await page.evaluate(() => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), endings: ['nonstop'] }));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Dead Letters' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[344, 570], [320, 480], [475, 606], [568, 320], [704, 850], [751, 390], [933, 610]] as const) {
    await page.setViewportSize({ width, height });
    const collisions = await page.locator('.title').evaluate(menu => {
      const buttons = [...menu.querySelectorAll('button')].filter(b => b.offsetWidth);
      const bounds = buttons.map(b => b.getBoundingClientRect());
      return buttons.filter((_, i) => bounds.some((b, j) => i !== j && b.left < bounds[i]!.right &&
        bounds[i]!.left < b.right && b.top < bounds[i]!.bottom && bounds[i]!.top < b.bottom)).map(b => b.innerText);
    });
    expect(collisions, `Overlapping destinations at ${width}`).toEqual([]);
    expect(await lost(page, '.title')).toEqual([]);
    expect(await page.locator('.title').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});

test('Party fits a narrow phone turned sideways, including the last hero', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).tap();
  const party = page.locator('.party-screen');
  expect(await party.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await party.getByRole('button', { name: 'Swap' }).last().tap();
  await expect(page.getByRole('dialog', { name: 'Waiting at the bar' })).toBeVisible();
});

test('taking a note in the pack or journal leaves Close reachable', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'kettle', tale([]), 7, { notes: true, largeText: true });
  await page.locator('.dialogue .next').waitFor();
  for (const [open, title] of [['Pack', 'Party inventory'], ['The story so far', 'The story so far']] as const) {
    await page.getByRole('button', { name: open, exact: true }).tap();
    const panel = page.getByRole('dialog', { name: title });
    await panel.waitFor();
    for (const [width, height] of [[344, 570], [320, 480], [475, 606], [568, 320], [751, 390], [933, 610]] as const) {
      await page.setViewportSize({ width, height });
      expect(await lost(page, '.screens .modal .head'), title + ' at ' + width).toEqual([]);
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.setViewportSize({ width: 344, height: 570 });
    await panel.getByRole('button', { name: 'Write a note' }).tap();
    await page.getByLabel('Your note').fill(title);
    await page.getByRole('button', { name: 'Keep it' }).tap();
    await panel.getByRole('button', { name: 'Close' }).tap();
    await expect(panel).toHaveCount(0);
  }
});

test.describe('keeping edits and context on the cover', () => {
  test.use({ viewport: { width: 475, height: 660 } });

  test('every Sandbox location has a matching photo and tapping the photo selects it', async ({ page }) => {
    await enter(page);
    const photos = page.locator('.places [data-scene] img');
    await expect(photos).toHaveCount(Object.keys(SCENES).length);
    const cards = await photos.evaluateAll(images => Promise.all(images.map(async image => {
      if (!(image instanceof HTMLImageElement)) throw new Error('Missing scene photo');
      await image.decode();
      return {
        scene: image.closest('button')?.dataset.scene,
        path: new URL(image.currentSrc).pathname,
        ratio: image.naturalWidth / image.naturalHeight,
      };
    })));
    expect(cards).toEqual(Object.keys(SCENES).map(scene => ({ scene, path: `/scenes/${scene}.webp`, ratio: 4 / 3 })));
    for (const id of Object.keys(SCENES)) {
      const card = page.locator(`[data-scene="${id}"]`);
      await card.locator('img').tap();
      await expect(card).toHaveAttribute('aria-pressed', 'true');
      await expect(card).toBeInViewport({ ratio: 0.99 });
      const scene = SCENES[id]!, about = page.locator('.sandbox .about');
      await expect(about.locator('p')).toHaveText(scene.blurb);
      await expect(about.locator('.region')).toHaveText(scene.place);
      await expect(about.locator('button')).toHaveCount(scene.times.length === 1 ? 0 : scene.times.length);
      expect(await about.evaluate(el => el.scrollHeight <= el.clientHeight + 1), scene.name).toBe(true);
    }
  });

  test('Sandbox time controls stay clear of the encounter on a folded phone', async ({ page }) => {
    await open(page, 7, { largeText: true, reduceMotion: true });
    await page.getByRole('button', { name: /^Sandbox/ }).tap();
    const box = page.locator('.sandbox'), times = box.locator('.about .chips');
    await page.locator('[data-scene=mall]').tap();
    for (const [width, height] of [[475, 606], [320, 480], [344, 570], [751, 390], [704, 850], [933, 610]] as const) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      await times.evaluate(el => el.scrollIntoView({ block: 'center' }));
      const gap = await box.evaluate(el => el.querySelector('.builder h3')!.getBoundingClientRect().top
        - el.querySelector('.about .chips')!.getBoundingClientRect().bottom);
      expect(gap, `Space below time controls at ${width}`).toBeGreaterThanOrEqual(8);
      expect(await lost(page, '.about')).toEqual([]);
      expect(await lost(page, '.sandbox .head .row')).toEqual([]);
      for (const time of ['Dusk', 'Night', 'Day']) {
        const button = times.getByRole('button', { name: time });
        await button.tap();
        await expect(button).toHaveAttribute('aria-pressed', 'true');
      }
      expect(await box.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.locator('[data-scene=metro]').tap();
    await expect(times).toHaveCount(0);
    await expect(box.locator('.about p')).toHaveText(SCENES.metro!.blurb);
  });

  test('adding a new foe keeps the same card under your finger and shows its count', async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 570 });
    await open(page, 7, { largeText: true, reduceMotion: true });
    await page.getByRole('button', { name: /^Sandbox/ }).tap();
    const card = page.locator('[data-foe=wight]');
    await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const top = () => card.evaluate(el => el.getBoundingClientRect().top);
    const before = await top();
    for (let n = 1; n <= 2; n++) {
      await card.tap();
      expect(Math.abs(await top() - before)).toBeLessThan(2);
      await expect(card).toContainText('×' + n);
    }
    const review = page.getByRole('button', { name: 'Review foes', exact: true });
    await expect(review).toContainText('6 of 10');
    await expect(review).toBeInViewport({ ratio: 1 });
    await review.tap();
    await expect(page.locator('.threat')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.threat b')).toHaveText('Beyond extreme');
    const xpLines = await page.locator('.threat span').evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    });
    expect(xpLines, 'Keep XP and party size on one line under a long difficulty label').toBe(1);
    await page.getByRole('button', { name: 'Remove Barrow Wight', exact: true }).tap();
    await expect(card).toContainText('×1');
    await page.getByRole('button', { name: 'Remove Barrow Wight', exact: true }).tap();
    await expect(card).not.toContainText('×');
  });

  test('a full enemy list keeps a way back to the roster on a short screen', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await enter(page);
    const card = page.locator('[data-foe=giant-rat]');
    await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await card.focus();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Enter');
      if (i < 5) await expect(card).toBeFocused();
    }
    await expect(card).toBeDisabled();
    const review = page.getByRole('button', { name: 'Review foes' });
    await expect(review).toBeFocused();
    await expect(review).toContainText('10 of 10');
    await expect(page.locator('.foe-heading h3')).toContainText('Roster full');
    await expect(page.locator('.foe-heading')).toBeInViewport({ ratio: 1 });
    await review.tap();
    await expect(page.locator('.threat')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.foes')).toContainText('Giant Rat ×8');
  });

  test('keyboard edits stay on the selected Sandbox control after the roster redraws', async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 570 });
    await enter(page);
    const remove = page.getByRole('button', { name: 'Remove Giant Rat', exact: true });
    for (const button of [
      page.locator('[data-scene=mall]'),
      page.getByRole('button', { name: 'Dusk', exact: true }),
      page.locator('[data-goal=hold]'),
      remove,
    ]) {
      await button.press('Enter');
      await expect(button).toBeFocused();
      await expect(button).toBeInViewport({ ratio: 0.98 });
    }
    await page.keyboard.press('Enter');
    await expect(remove).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Who’s waiting' })).toBeFocused();
    const roll = page.locator('[data-roll]:enabled').first();
    await roll.press('Enter');
    await expect(roll).toBeFocused();
    await expect(roll).toBeInViewport({ ratio: 0.98 });
  });

  test('Sandbox keeps the fight controls and roster close on a wide screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await enter(page);
    await expect(page.locator('.threat')).toBeInViewport();
    const photos = page.locator('.places');
    const next = page.getByRole('button', { name: 'More locations' });
    const prev = page.getByRole('button', { name: 'Previous locations' });
    await next.tap();
    await expect.poll(() => photos.evaluate(el => el.scrollLeft)).toBeGreaterThan(200);
    await prev.tap();
    await expect.poll(() => photos.evaluate(el => el.scrollLeft)).toBe(0);
    const last = photos.locator('button').last();
    await last.tap();
    await expect(last).toBeInViewport({ ratio: 0.98 });
    await expect(last).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-goal=hold]').tap();
    expect(await lost(page, '.sandbox .head')).toEqual([]);
    await page.setViewportSize({ width: 344, height: 570 });
    await expect(next).toBeHidden();
    await expect(prev).toBeHidden();
    expect(await lost(page, '.sandbox .head .row')).toEqual([]);
  });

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
    await expect(recap.locator('.chapter-print img')).toHaveAttribute('src', 'scenes/tavern.webp');
    await expect(recap.locator('.chapter-print')).toContainText('The Copper Kettle');
    await expect(recap.locator('.current-page .answer')).toContainText('chair was taken');
    await expect(recap.locator('.last-line b')).toHaveText('Maren Holt');
    await expect(recap.locator('.last-line .face')).toBeVisible();
    await expect(recap.locator('.last-line')).toContainText('got a shield');
    await expect(recap.locator('.recent li')).toContainText(['Maren joins you.', 'Maren approves.']);
    await expect(recap.locator('.lead')).toContainText('Warden Vane');
    await expect(recap.locator('[data-mate=maren]')).toContainText('With you');
    await recap.locator('.chapter-log summary').tap();
    const log = recap.getByRole('list', { name: 'Earlier dialogue' });
    await expect(log).toContainText('Copper Kettle');
    const filter = recap.getByLabel('Show dialogue');
    await filter.selectOption('choices');
    await expect(log.locator('li')).toHaveCount(1);
    await expect(log).toContainText('chair was taken');
    await expect(log).not.toContainText('Copper Kettle');
    await filter.selectOption('Maren Holt');
    await expect(log).toContainText('Maren Holt');
    await expect(log).not.toContainText('got a shield');
    await filter.selectOption('all');
    await expect(log).toContainText('Copper Kettle');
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

test('lost property and tickets show who can use a find before you commit', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  const run = board(PREMADES.slice(0, 4), 6300600);
  await page.evaluate(r => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run: r }));
  }, run);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  const gloves = page.locator('.passage [data-choice=gloves]');
  await expect(gloves).toContainText('Brannoch');
  await expect(gloves).not.toContainText('Maren');
  await expect(page.locator('.passage [data-choice=boots]')).toContainText('Anyone');
  await expect(page.locator('.passage .find-art')).toHaveCount(3);
  expect(await page.evaluate(() => document.querySelector('.line-screen')!.scrollWidth <= innerWidth)).toBe(true);
  await gloves.tap();
  await expect(page.locator('.find')).toContainText('Night Nurse’s Gloves');
  await expect(page.locator('.seat button:enabled')).toHaveCount(1);
  const healer = page.locator('.seat', { hasText: 'Brannoch' });
  await healer.getByRole('button', { name: 'Take it' }).tap();
  await expect(healer.locator('.found')).toContainText('Night Nurse’s Gloves');
  await expect(page.locator('.ticket .prize .wearers')).toHaveCount(1);
  await page.setViewportSize({ width: 751, height: 390 });
  await expect(page.locator('.ticket .prize .wearers')).toHaveText(/Anyone|Can use|Only/);
  expect(await page.evaluate(() => document.querySelector('.line-screen')!.scrollWidth <= innerWidth)).toBe(true);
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
    const swap = page.locator('[data-action=swap]');
    await expect(swap.locator('[data-gear=fist]')).toBeVisible();
    await swap.tap({ timeout: 5000 });
    await expect.poll(() => page.evaluate(() => window.redline.battle!.e.active!.freeHand)).toBe(true);
    await expect(swap).toHaveAccessibleName(/Switch to Warhammer and Steel Shield/);
    expect(await swap.locator('svg').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-gear')))).toEqual(['warhammer', 'steel-shield']);
    await page.getByRole('tab', { name: 'Skills' }).tap();
    await page.locator('[data-action=battle-medicine]').tap();
    await expect(page.locator('.tip')).toContainText('Battle Medicine');
    await page.locator('.party-rail .hero').nth(2).tap();
    await page.locator('.tip .go').tap();
    await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('brannoch').used.has('battle-medicine'))).toBe(true);
    await expect(page.locator('#combat-log')).toContainText('Brannoch Emberhand tends to their own wounds');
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

/** Touch the model at its real height instead of tapping its pin or aiming at the floor. */
async function tapFind(page: Page, object: string, rise = 0) {
  await page.locator('.marker').first().waitFor();
  const point = await page.evaluate(({ object, rise }) => {
    const { stage } = window.redline, model = stage.world.getObjectByName(object)!;
    const p = stage.project(model.localToWorld(model.position.clone().set(0, rise, 0)));
    return { ...p, clear: model.visible && document.elementFromPoint(p.x, p.y) === stage.renderer.domElement };
  }, { object, rise });
  expect(point.clear, object).toBe(true);
  await page.touchscreen.tap(point.x, point.y);
}

test('the two objects on the platform benches can be picked up by touching them', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 540 });
  await openStory(page, 'farragut', tale(['maren', 'grukka', 'ilyrene']));
  await reach(page, '.dialogue:has-text("cup") .next');
  await tapFind(page, 'lost-collar');
  await expect(page.locator('.dialogue')).toContainText('BISCUIT');
  await page.locator('.dialogue .next').tap();
  await page.locator('.dialogue .next').tap();
  await tapFind(page, 'paper-boat');
  await expect(page.locator('.dialogue')).toContainText('ferry timetable');
});

test('the three lamp emblems on the Mall respond to a finger in the right order', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'mall', tale(['maren', 'grukka', 'ilyrene'], w => w.flag('paper-boat')));
  await reach(page, '.dialogue:has-text("Try the lamps") .next');
  for (const [lamp, line] of [['bell', 'clear note'], ['gull', 'gull lifts off'], ['star', 'NIGHT FERRY PASS']] as const) {
    await tapFind(page, 'beacon-' + lamp, 3.1);
    await expect(page.locator('.dialogue')).toContainText(line);
    await page.locator('.dialogue .next').tap();
  }
});

test('turning the phone during a camera move finishes at the same framing as turning it first', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 540 });
  await openStory(page, 'street', tale([]));
  await expect(page.locator('.dialogue:visible')).toContainText('Georgetown');
  // Use the same move as the close-up of the LAST TRAIN board.
  await page.evaluate(() => window.redline.stage.survey({ x: 13.31, y: 2.31 }, 0.52));
  const span = () => page.evaluate(() => {
    const { stage } = window.redline;
    return (stage.screenOf({ x: 13, y: 2 }).x - stage.screenOf({ x: 10, y: 5 }).x) / innerHeight;
  });
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(span).toBeCloseTo(0.71, 1);
  await page.setViewportSize({ width: 344, height: 540 });
  await expect.poll(span).toBeCloseTo(0.53, 1);
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(span).toBeCloseTo(0.71, 1);
});

test.describe('the Night Window', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  const onCounter = (page: Page) => page.evaluate(() => window.redline.stage.world.getObjectByName('unclaimed-minute')?.visible);

  for (const [source, way, item] of [['map', 'post-key', 'green-laces'], ['receipt', 'tie-line', 'mail-tube'], ['search', 'post-key', 'green-laces']] as const) {
    test('a lost front door behind the drawers · ' + source, async ({ page }) => {
      await openStory(page, 'window', tale(['maren', 'pip', 'ilyrene'], w => {
        w.flag('riders-saved');
        if (source === 'map') w.tale.pack = [{ id: 'exits', source: 'Battle' }];
        if (source === 'receipt') w.flag('returned-exits');
      }), 7, { largeText: true, reduceMotion: source === 'receipt' });
      await reach(page, '[data-choice=investigate]');
      const mark = page.locator('.marker:has-text("Red seam")');
      if (source === 'search') {
        await expect(mark).toHaveCount(0);
        for (const label of ['Red lunch tin', 'Blue telephone', 'Drawer W']) {
          await page.locator('.marker', { hasText: label }).tap();
          await page.locator('.dialogue .next').tap();
          if (label === 'Blue telephone') await reach(page, '.dialogue:has-text("I like this country") .next');
        }
      }
      await expect(mark).toBeVisible();
      for (const [width, height] of [[751, 390], [704, 850], [344, 545]] as const) {
        await page.setViewportSize({ width, height });
        await expect(mark).toBeInViewport();
        await expect.poll(() => lost(page, '.stage-overlay')).toEqual([]);
      }
      if (source === 'map') await tapFind(page, 'orchard-handle');
      else await mark.tap();
      await expect(page.locator('.dialogue')).toContainText(source === 'receipt' ? 'receipt' : source === 'map' ? 'Exit Map' : 'three times');
      await reach(page, '[data-choice=read-tag]');
      await expect(page.locator('.dialogue')).toContainText('14 Orchard Place');
      await expect.poll(() => readableInsert(page, 'orchard-envelope')).toBe(true);
      await reach(page, '[data-choice=turn-plate]');
      const door = () => page.evaluate(() => {
        const { stage } = window.redline;
        const visible = (name: string) => {
          const part = stage.world.getObjectByName(name);
          if (!part?.visible) return false;
          const { x, y } = stage.project(part.getWorldPosition(part.position.clone()));
          return document.elementFromPoint(x, y) === stage.renderer.domElement;
        };
        return { number: visible('orchard-14'), tube: visible('orchard-tube'), lace: visible('orchard-lace') };
      });
      for (const [width, height] of [[568, 320], [704, 850], [344, 545]] as const) {
        await page.setViewportSize({ width, height });
        await expect.poll(door, { message: 'The presents should be in view at ' + width }).toEqual({ number: true, tube: true, lace: true });
      }
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect.poll(door).toEqual({ number: true, tube: true, lace: true });
      await page.locator('.dialogue .next').tap();
      await expect.poll(() => readableInsert(page, 'orchard-note')).toBe(true);
      await reach(page, '[data-choice=' + way + ']');
      await expect(page.locator('.dialogue')).toContainText(BOONS[item]!.name);
      await expect.poll(door).toEqual({ number: true, tube: false, lace: false });
      await expect.poll(async () => (await worn(page)).some(x => x.startsWith('you/' + item + '/'))).toBe(true);
      await reach(page, '.dialogue:has-text("ECKINGTON YARD") .next');
      await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
      await expect(mark).toHaveCount(0);
      expect((await saved(page)).tale.finds.you).toEqual([item]);
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
      await expect(mark).toHaveCount(0);
      expect((await saved(page)).tale.finds.you).toEqual([item]);
    });
  }

  test('leave the drawer, come back and see which keepsake finishes a set', async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 545 });
    await openStory(page, 'window', tale(['brannoch', 'pip', 'maren'], w => {
      w.flag('returned-exits');
      w.tale.finds.you = ['boots'];
    }), 7, { largeText: true, reduceMotion: true });
    await reach(page, '[data-choice=investigate]');
    const seam = page.locator('.marker:has-text("Red seam")');
    await seam.tap();
    await reach(page, '[data-choice=leave-drawer]');
    await expect(seam).toBeVisible();
    await seam.tap();
    await reach(page, '[data-choice=turn-plate]');
    await reach(page, '.dialogue:has-text("Dear Post Office") .next');
    const send = page.locator('[data-choice=post-key]');
    await expect(send).toContainText('Completes Express Service');
    await expect(send).toContainText('+5 feet');
    await send.tap();
    await reach(page, '.dialogue:has-text("ECKINGTON YARD") .next');
    await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
    await expect(seam).toHaveCount(0);
    expect((await saved(page)).tale.finds.you).toEqual(['boots', 'green-laces']);
  });

  for (const first of ['Drawer W', 'Red lunch tin']) test(`a ticket under the tray survives folding and Continue, starting with ${first}`, async ({ page }) => {
    test.setTimeout(90_000);
    await openStory(page, 'window', tale([], w => w.flag('claim-slip')), 7, { largeText: true, reduceMotion: first === 'Drawer W' });
    await reach(page, '[data-choice=investigate]');
    const tray = page.locator('.marker', { hasText: 'Lift the tray' });
    for (const label of [first, first === 'Drawer W' ? 'Red lunch tin' : 'Drawer W']) {
      await expect(page.locator('.marker').first()).toBeVisible();
      await expect(tray).toHaveCount(0);
      await page.locator('.marker', { hasText: label }).tap();
      const file = label === 'Drawer W';
      await expect(page.locator('.dialogue:visible')).toContainText(file ? 'LIFT THE TRAY' : 'Two rings');
      const faces = file ? ['whitlock-file', 'crypt-stub'] : ['lunch-note'];
      for (const [width, height] of [[412, 570], [751, 390], [704, 850], [344, 540]] as const) {
        await page.setViewportSize({ width, height });
        for (const face of faces) await expect.poll(() => readableInsert(page, face), { message: face + ' at ' + width }).toBe(true);
      }
      await page.locator('.dialogue .next').tap();
    }
    await expect(tray).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(tray).toBeVisible();
    await tapFind(page, 'lunch-tin', 1.5);
    await expect(page.locator('.dialogue:visible')).toContainText('Yellow Room');
    await expect.poll(() => readableInsert(page, 'admit-two')).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect.poll(() => readableInsert(page, 'admit-two')).toBe(true);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
    await expect(tray).toHaveCount(0);
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('Yellow Room');
    await expect(page.locator('.story-items')).toContainText('M Street');
    expect((await saved(page)).tale.deeds.filter(s => s.includes('Yellow Room'))).toHaveLength(1);
  });

  test('tap the drawer pull, receiver, lunch tin, sneaker and brass service bell themselves', async ({ page }) => {
    await openStory(page, 'window', tale([], w => w.flag('riders-saved')));
    await reach(page, '[data-choice=investigate]');
    for (const [model, height, clue] of [
      ['drawer-w', 0, 'DESCRIPTION'], ['payphone', 2.5, '10¢'], ['lunch-tin', 1.5, 'Two rings'],
      ['unclaimed-sneaker', 0, 'green coat'], ['service-bell', 0, 'wife’s claim'],
    ] as const) {
      await tapFind(page, model, height);
      await expect(page.locator('.dialogue:visible')).toContainText(clue);
      await page.locator('.dialogue .next').tap();
    }
  });

  test('looking around shows the actual finds on both screens of a foldable', async ({ page }) => {
    await openStory(page, 'window', tale(['maren', 'brannoch', 'pip'], w => w.flag('riders-saved')), 7, { largeText: true });
    await reach(page, '[data-choice=investigate]');
    await expect(page.locator('.marker')).toHaveCount(5);
    const view = () => page.evaluate(() => {
      const { stage, heroes } = window.redline;
      const cells = [heroes[0]!.pos, { x: 5, y: 6 }, { x: 9, y: 11 }, { x: 10, y: 0 }, { x: 14, y: 8 }, { x: 9, y: 5 }];
      const points = cells.map(p => stage.screenOf(p));
      const offscreen = points.filter(p => p.x < 10 || p.y < 68 || p.x > innerWidth - 10 || p.y > innerHeight - 10);
      const hidden = ['unclaimed-sneaker', 'drawer-w'].filter(name => {
        const prop = stage.world.getObjectByName(name)!;
        const p = stage.project(prop.getWorldPosition(prop.position.clone()));
        return !prop.visible || document.elementFromPoint(p.x, p.y) !== stage.renderer.domElement;
      });
      return [...offscreen, ...hidden];
    });
    for (const [width, height] of [[412, 570], [704, 850], [751, 390], [344, 540]] as const) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await expect.poll(view, { message: String(width) }).toEqual([]);
      await expect.poll(() => lost(page, '.stage-overlay'), { message: String(width) }).toEqual([]);
    }
    const tin = await page.evaluate(() => window.redline.stage.screenOf({ x: 5, y: 6 }));
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, tin)).toBe('CANVAS');
    await page.touchscreen.tap(tin.x, tin.y);
    await expect(page.locator('.dialogue:visible')).toContainText('dented red tin');
  });

  test('a pinch takes over from the opening view and survives folding the phone', async ({ page }) => {
    await openStory(page, 'window', tale([]));
    await reach(page, '[data-choice=investigate]');
    await expect(page.locator('.marker')).toHaveCount(4);
    const span = () => page.evaluate(() => {
      const { stage } = window.redline;
      return stage.screenOf({ x: 10, y: 0 }).x - stage.screenOf({ x: 9, y: 11 }).x;
    });
    const before = await span(), touch = await page.context().newCDPSession(page);
    const fingers = (gap: number) => [{ x: 206 - gap, y: 482, id: 0 }, { x: 206 + gap, y: 482, id: 1 }];
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(40) });
    for (const gap of [50, 60, 70, 80]) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(gap) });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(span).toBeGreaterThan(before * 1.5);
    for (const [width, height] of [[704, 850], [412, 570]] as const) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    }
    expect(await span()).toBeGreaterThan(before * 1.5);
    await reach(page, '.marker:has-text("Blue telephone")');
    await expect(page.locator('.dialogue')).toContainText('10¢');
  });

  test('one red sneaker goes from the bench to the pack to the fourth helper on the doors', async ({ page }) => {
    test.setTimeout(120_000);
    const riders = tale([], w => {
      for (const key of ['riders-saved', 'denise-trusts', 'night-mail', 'hands']) w.flag(key);
    });
    await openStory(page, 'window', riders, 7, { largeText: true });
    await reach(page, '[data-choice=investigate]');
    await reach(page, '.marker:has-text("Red sneaker")');
    await expect(page.locator('.dialogue')).toContainText('green coat');
    const bench = () => page.evaluate(() => {
      const stage = window.redline.stage, shoe = stage.world.getObjectByName('unclaimed-sneaker');
      if (!shoe?.visible) return false;
      const p = stage.project(shoe.getWorldPosition(shoe.position.clone()));
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    });
    await expect.poll(bench).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('green coat');
    await expect.poll(bench).toBe(true);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
    expect(await bench()).toBe(false);
    await expect(page.locator('.marker:has-text("Red sneaker")')).toHaveCount(0);
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('Red sneaker');
    await page.locator('.pack [data-back]').tap();
    const found = (await saved(page)).tale;
    expect(found.flags).toContain('red-sneaker');
    await page.setViewportSize({ width: 704, height: 850 });
    await openStory(page, 'last-train', found);
    await reach(page, '[data-choice=nice]');
    await reach(page, '.dialogue:has-text("double knot") .next');
    await expect(page.locator('.speaker-name')).toHaveText('Jules Porter');
    const shoes = () => page.evaluate(() => window.redline.stage.units.get('extra-jules')?.actor.root.getObjectsByProperty('name', 'red-sneaker').length);
    expect(await shoes()).toBe(2);
    await expect(page.locator('[data-choice=jules-door]')).toBeInViewport();
    await expect(page.locator('[data-choice=jules-stairs]')).toBeInViewport();
    await page.locator('[data-choice=jules-door]').tap();
    await reach(page, '.dialogue:has-text("That’s my train") .next');
    const promised = (await saved(page)).tale;
    expect(promised.flags).toContain('jules-door');
    expect(promised.flags).not.toContain('red-sneaker');
    await openStory(page, 'doors', promised);
    await reach(page, '[data-choice=hold]');
    await expect(page.locator('.dialogue')).toContainText('another hand');
    expect(await shoes()).toBe(2);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('Jules');
  });

  test('Ray already brought back the shoe, and Jules can help people up the stairs instead', async ({ page }) => {
    await page.setViewportSize({ width: 751, height: 390 });
    const t = tale([], w => { w.flag('boarding-call'); w.flag('riders-saved'); });
    await openStory(page, 'window', t);
    await reach(page, '[data-choice=investigate]');
    await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
    await expect(page.locator('.marker:has-text("Red sneaker")')).toHaveCount(0);
    await openStory(page, 'last-train', t);
    await reach(page, '[data-choice=jules-stairs]');
    await expect(page.locator('.dialogue')).toContainText('handrail');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('handrail');
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('kept the line moving');
    expect(await page.evaluate(() => window.redline.stage.units.has('extra-jules'))).toBe(false);
    expect((await saved(page)).tale.flags).toContain('jules-stairs');
  });

  test('taking the watch clears the counter, including on Continue', async ({ page }) => {
    await openStory(page, 'window', tale([]));
    await reach(page, '[data-choice=investigate]');
    await page.locator('.marker', { hasText: 'Ring for service' }).tap();
    expect(await onCounter(page)).toBe(true);
    expect(await worn(page)).not.toContain('you/minute/chest');
    await reach(page, '[data-choice=pocket]');
    await expect(page.locator('.dialogue')).toContainText('little screw');
    expect(await onCounter(page)).toBe(false);
    expect(await worn(page)).toContain('you/minute/chest');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('little screw');
    expect(await onCounter(page)).toBe(false);
    expect(await worn(page)).toContain('you/minute/chest');
  });
  test('walking from Drawer W brings the whole party to the customer side of the counter', async ({ page }) => {
    await openStory(page, 'window', tale(['maren', 'brannoch', 'fizzwick']), 7, { largeText: true });
    await reach(page, '[data-choice=investigate]');
    await page.locator('.marker:has-text("Drawer W")').tap();
    await expect(page.locator('.dialogue:visible')).toContainText('DESCRIPTION');
    await page.locator('.dialogue .next').tap();
    await page.locator('.marker:has-text("Ring for service")').tap();
    const atBell = async () => {
      await expect(page.locator('.dialogue:visible')).toContainText('wife’s claim');
      await expect.poll(() => page.evaluate(() => {
        const { stage, heroes } = window.redline;
        const clerk = stage.units.get('extra-arthur')!.actor.root.position;
        return heroes.every((c, i) => {
          const u = stage.units.get(c.id)!;
          if (u.ring.visible !== (i === 0)) return false;
          const root = u.actor.root;
          const toward = Math.atan2(clerk.x - root.position.x, clerk.z - root.position.z);
          return Math.cos(toward - root.getObjectByName('actor-body')!.rotation.y) > 0.98;
        });
      })).toBe(true);
      const cells = await page.evaluate(() => window.redline.heroes.map(c => c.pos));
      expect(cells[0]).toEqual({ x: 9, y: 6 });
      expect(new Set(cells.map(p => p.x + ',' + p.y)).size).toBe(4);
      expect(cells.every(p => p.y >= 6 && p.y <= 8 && p.x >= 8 && p.x <= 11)).toBe(true);
      return cells;
    };
    const before = await atBell();
    await page.setViewportSize({ width: 751, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    expect(await atBell()).toEqual(before);
  });

  test('find the clues, sign the claim and call M Street by touch', async ({ page }) => {
    test.setTimeout(120_000);
    await openStory(page, 'window', tale([]));
    const talk = page.locator('.dialogue:visible');
    const tap = async (text: string) => talk.getByRole('button', { name: new RegExp(text) }).tap();
    await tap('Continue');
    await tap('Look around');
    const props = await page.evaluate(() => {
      const set = window.redline.stage.world;
      return ['drawer-w', 'unclaimed-minute', 'suitcase', 'payphone'].filter(name => !!set.getObjectByName(name));
    });
    expect(props).toHaveLength(4);
    for (const [label, clue] of [['Red lunch tin', 'Two rings'], ['Blue telephone', '10¢'], ['Drawer W', 'DESCRIPTION']] as const) {
      await page.locator('.marker', { hasText: label }).tap();
      await expect(talk).toContainText(clue);
      if (label === 'Drawer W') {
        await expect.poll(() => readableInsert(page, 'whitlock-file')).toBe(true);
        expect(await readableInsert(page, 'crypt-stub')).toBe(false);
        await expect(talk).not.toContainText('TRAY');
      }
      if (label === 'Blue telephone') {
        await expect.poll(() => readableInsert(page, 'phone-plate')).toBe(true);
        await expect.poll(() => page.evaluate(() => {
          const phone = window.redline.stage.world.getObjectByName('payphone')!;
          const body = phone.children.find(o => 'material' in o);
          return body && 'material' in body ? (body.material as { opacity: number }).opacity : 0;
        })).toBeGreaterThan(0.95);
      }
      await tap('Continue');
      await expect(page.locator('.marker', { hasText: label })).toHaveCount(0);
    }
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.marker')).toHaveCount(2);
    await expect(page.locator('.marker', { hasText: 'Red seam' })).toBeVisible();
    await page.locator('.marker', { hasText: 'Ring for service' }).tap();
    for (let i = 0; i < 5; i++) await tap('Continue');
    await tap('Sign for Carol');
    await tap('her signature');
    await expect(talk).toContainText('part-time work');
    for (let i = 0; i < 3; i++) await tap('Continue');
    await expect(talk).toContainText('Carol Whitlock');
    expect(await onCounter(page)).toBe(false);
  });

  for (const still of [true, false]) test(`the Whitlocks share the receiver through Continue, reduced motion ${still}`, async ({ page }) => {
    test.setTimeout(90_000);
    await openStory(page, 'window', tale(['maren']), 7, { largeText: true, reduceMotion: still });
    await reach(page, '[data-choice=investigate]');
    await page.locator('.marker:has-text("Ring for service")').tap();
    await reach(page, '[data-choice=return]');
    await page.locator('[data-choice=two-rings]').tap();
    const talk = page.locator('.dialogue:visible'), next = talk.locator('.next');
    await expect(talk).toContainText('ring twice');
    const held = () => page.evaluate(() => {
      const { stage } = window.redline, arthur = stage.units.get('extra-arthur')!.actor;
      const phone = stage.world.getObjectByName('payphone')!;
      const receiver = phone.getObjectByName('blue-receiver');
      const head = arthur.root.getObjectByName('head')!;
      const location = (o: typeof head) => o.getWorldPosition(o.position.clone());
      if (!receiver) return;
      const ear = location(head), grip = location(receiver), hand = location(arthur.grip('main')!);
      const visible = [ear, grip, location(phone).setY(2.2)].every(v => {
        const p = stage.project(v.clone());
        return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
      });
      const part = receiver.children.find(c => 'material' in c);
      const solid = !!part && 'material' in part && (part.material as { opacity: number }).opacity > 0.95;
      return { near: grip.distanceTo(ear) < 0.93, held: hand.distanceTo(grip) < 0.23, visible, solid };
    });
    const talking = { near: true, held: true, visible: true, solid: true };
    await expect.poll(held).toEqual(talking);
    expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('whitlocks-minute')?.visible)).toBe(true);
    await next.tap();
    await expect(talk).toContainText('He hangs up');
    await expect.poll(held).toMatchObject({ near: false, held: false });
    await next.tap();
    await expect(talk).toContainText('Are you in safe');
    await expect.poll(held).toEqual(talking);
    await next.tap();
    await expect(talk).toContainText('Yes, love.');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText('Yes, love.');
    for (const [width, height] of [[344, 540], [751, 390], [704, 850]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(held, { message: 'Call at ' + width }).toEqual(talking);
    }
    await next.tap();
    await expect(talk).toContainText('kitchen done');
    await next.tap();
    await next.tap();
    await expect(talk).toContainText('laughing');
    await expect.poll(held).toEqual(talking);
    await next.tap();
    await expect(talk).toContainText('I did that kitchen');
    await expect.poll(held).toMatchObject({ near: false, held: false });
    await next.tap();
    await expect.poll(async () => (await saved(page)).tale.flags).toContain('minute-returned');
  });

  for (const partner of ['hob', 'you', 'skip']) test(`Carol’s Tuesday lesson on M Street, with ${partner}`, async ({ page }) => {
    test.setTimeout(90_000);
    await openStory(page, 'street', tale(['maren'], w => {
      w.flag('minute-returned');
      w.flag('dance-card');
    }), 7, { largeText: true, reduceMotion: partner === 'hob' });
    await reach(page, '[data-choice=neighbors]');
    await reach(page, '.dialogue:has-text("ADMIT TWO") .next');
    await page.locator(`[data-choice=dance-${partner}]`).tap();
    const talk = page.locator('.dialogue:visible');
    await expect(talk).toContainText(partner === 'skip' ? 'coat' : 'Kick');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText(partner === 'skip' ? 'coat' : 'Kick');
    const { flags } = (await saved(page)).tale;
    expect(flags).toContain('dance-returned');
    expect(flags).not.toContain('dance-card');
    if (partner === 'skip') {
      expect(flags).not.toContain('dance-hob');
      expect(flags).not.toContain('dance-you');
      return;
    }
    for (const [width, height] of [[412, 570], [751, 390], [344, 540], [704, 850]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.evaluate(id => {
        const { stage } = window.redline;
        return ['extra-carol', id].every(key => {
          const a = stage.units.get(key)?.actor;
          if (!a?.root.visible) return false;
          return [0, a.height].every(y => {
            const p = stage.project(a.root.position.clone().setY(y));
            return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
          });
        });
      }, partner === 'hob' ? 'extra-hob' : 'you')).toBe(true);
    }
    await talk.locator('.next').tap();
    await expect(talk).toContainText(partner === 'hob' ? 'Hob' : 'Arthur');
    await talk.locator('.next').tap();
    await expect(talk).toContainText('LAST TRAIN');
    expect((await saved(page)).tale.flags).toContain('dance-' + partner);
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
    await reach(page, '.dialogue:has-text("get some glasses") .next');
    await expect(talk).toContainText('LAST TRAIN');
    const board = () => page.evaluate(() => {
      const { stage } = window.redline, sign = stage.world.getObjectByName('departures');
      if (!sign || sign.userData.lines[0] !== 'LAST TRAIN') return false;
      const ends = [-2.6, 2.6].map(x => stage.project(sign.localToWorld(sign.position.clone().set(x, 0, 0))));
      return ends.every(p => document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS')
        && ends[1]!.x - ends[0]!.x > Math.min(innerWidth, innerHeight) * 0.39;
    });
    await expect.poll(board).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText('LAST TRAIN');
    for (const [width, height] of [[344, 540], [751, 390], [704, 850]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(board, { message: 'Last train at ' + width }).toBe(true);
    }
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

test('Grukka leaves her shared gear behind without a bounty or random drop', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 751, height: 570 });
  await openStory(page, 'street', tale(['grukka', 'maren', 'brannoch'], w => {
    for (const f of ['seats', 'grukka-oath', 'maren-sum', 'brannoch-sum']) w.flag(f);
    w.tale.level = 4;
    w.tale.pack = [{ id: 'vest', source: 'Battle' }];
    w.tale.equipped = { vest: 'grukka' };
  }), 19, { challenge: 'easy', lessons: false });
  await reach(page, '[data-choice=aside]');
  await reach(page, '[data-choice=try]');
  await page.locator('.end:visible').waitFor({ timeout: 30_000 });
  const before = (await saved(page)).tale.silver;
  await playFight(page);
  const talk = page.locator('.dialogue:visible');
  await expect(talk).toContainText('Grukka’s little hatchet');
  await expect(talk).toContainText('Safety Vest returned to the pack');
  await expect(talk).not.toContainText('Battle loot');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('Grukka’s little hatchet');
  await talk.locator('.next').tap();
  await expect(talk).toContainText('Down the hill');
  const { tale: after } = await saved(page);
  expect(after.silver).toBe(before);
  expect(after.equipped).toEqual({});
  expect(after.pack?.map(f => f.id)).toEqual(['vest']);
  expect(after.bonds.grukka.standing).toBe('dead');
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
  await expect(page.locator('.modal')).toContainText('continue without them');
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

function trainDue(redirect = false, retirement = false) {
  const t = new Timeline({
    scene: 'metro', time: 'night', seed: 9,
    party: ['maren', 'ilyrene', 'pip', 'brannoch'].map((id, i) => ({
      build: PREMADES.find(b => b.id === id)!, at: { x: Math.min(i + 1, 3), y: (redirect ? [6, 6, 11, 7] : [6, 6, 8, 9])[i]! },
      ...(!redirect && (id === 'pip' || id === 'brannoch') && { cookWith: id === 'pip' ? 'brannoch' : 'pip' }),
      state: !redirect && id === 'brannoch' ? { hp: 3, items: { 'healing-potion': 1 } } : {},
    })),
    ...(retirement && { goal: { kind: 'leader' as const, id: 'foe-0' } }),
    foes: [{ id: 'wight', name: 'The Motorman', hp: 500, feats: retirement ? ['conducts', 'retirement'] : ['conducts'], at: { x: 21, y: 5 } }],
  });
  while (!('winner' in t.step) && t.e.round <= 3) {
    if ('event' in t.step) { t.proceed(); continue; }
    const ask = t.step.ask;
    if (t.e.express !== null && ask.kind === 'turn' && ask.id === 'brannoch') return t.save();
    t.answer(ask.kind === 'turn' ? { action: 'end' } : false);
  }
  throw new Error('No train called');
}

test('the express remains visible beside a tappable hurry button in landscape', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await open(page, 9, { lessons: false, pace: 2 });
  await page.evaluate(fight => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: fight } }));
  }, trainDue());
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await expect(page.locator('.whose')).toContainText('Brannoch');
  await page.evaluate(() => {
    const { stage } = window.redline;
    const capture = async () => {
      if (!stage.effects.root.getObjectByName('night-express')) return;
      await stage.wait(0.23);
      stage.pause(true);
      stage.effects.root.removeEventListener('childadded', capture);
      const train = stage.effects.root.getObjectByName('night-express');
      if (train) train.userData.captured = true;
    };
    stage.effects.root.addEventListener('childadded', capture);
  });
  const hurry = page.getByRole('button', { name: /Tap to hurry/ });
  for (let i = 0; i < 4; i++) {
    await page.locator('.end:visible').tap();
    await page.locator('.end:visible, button.waiting:visible').first().waitFor();
    if (await hurry.isVisible()) break;
  }
  await expect(hurry).toBeVisible();
  await page.waitForFunction(() => window.redline.stage.effects.root.getObjectByName('night-express')?.userData.captured);
  await expect(page.locator('.bar')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await page.evaluate(() => document.elementFromPoint(600, 190)?.tagName)).toBe('CANVAS');
  const box = (await hurry.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.y).toBeGreaterThan(250);
  await hurry.tap();
  await expect(hurry).toBeHidden();
  await page.evaluate(() => window.redline.stage.pause(false));
  await expect(page.locator('.end:visible')).toBeEnabled({ timeout: 15_000 });
  expect(await page.evaluate(() => window.redline.stage.haste)).toBe(1);
});

test('a signed retirement card leaves the train warning clear of the first hero', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, 9, { lessons: false, reduceMotion: true });
  await page.evaluate(fight => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: fight } }));
  }, trainDue(true, true));
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await expect(page.locator('.whose')).toContainText('Brannoch');
  await expect(page.locator('.goal')).toContainText('give him the card');
  const train = page.locator('.train-due'), panel = page.locator('.dossier');
  for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [751, 390], [360, 640]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => train.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.bottom <= document.querySelector('.party-rail')!.getBoundingClientRect().top &&
        el.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
    }), { timeout: 2500 }).toBe(true);
    await train.tap();
    await expect(panel).toContainText('On the tracks');
    await panel.getByRole('button', { name: 'Back to the fight' }).tap();
  }
});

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
    await expect(page.locator('.whose')).toContainText('Brannoch', { timeout: 20_000 });
  };
  await resume();
  const pip = page.locator('.party-rail .hero', { hasText: 'Pip' });
  const move = page.getByRole('tab', { name: 'Move' }), gear = page.getByRole('tab', { name: 'Gear' });
  await expect(pip).toHaveClass(/in-lane/);
  await expect(move).toHaveAttribute('title', /Pull Clear/);
  await expect(gear).toHaveAttribute('title', /Healing Potion/);
  await move.tap();
  // Trading places is legal, but would put Brannoch under the train.
  const swap = page.locator('[data-action=make-room]');
  await expect(swap).toBeEnabled();
  await expect(swap).not.toHaveClass(/suggested/);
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

function driverInView(page: Page) {
  return page.evaluate(() => {
    const { stage } = window.redline;
    const root = stage.units.get('foe-0')!.actor.root;
    const head = root.getObjectByName('head')!;
    const face = stage.project(head.localToWorld(head.position.clone().set(0, 0.4, 0.44)));
    const watch = root.getObjectByName('pocket-watch');
    return watch?.visible && watch.getWorldPosition(watch.position.clone()).y > 1.19 &&
      stage.project(root.position.clone()).y - face.y > 55 &&
      document.elementFromPoint(face.x, face.y)?.tagName === 'CANVAS';
  });
}

test('the Motorman checks his watch at Fort Totten, then returns to his combat square', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 344, height: 570 });
  await open(page, 7, { largeText: true });
  const run = board(PREMADES.slice(0, 4), 9, null, false, 'easy');
  run.cleared = 5; run.aboard = null; run.signatures = [1, 2, 4];
  run.other = run.riders[1]!.build.name;
  await page.evaluate(r => {
    const k = 'redline.save.v1';
    localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), run: r }));
  }, run);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  await page.locator('.ticket').tap();
  await expect(page.locator('.dialogue')).toContainText('a message for you');
  await expect.poll(() => driverInView(page)).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('other line');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Tickets, please.');
  expect(await page.evaluate(() => {
    const { world } = window.redline.stage;
    return [world.getObjectByName('october-repair')?.visible ?? false,
      ...world.getObjectsByProperty('name', 'station-name').map(sign => (sign as Mesh<PlaneGeometry, MeshStandardMaterial>).material.name)];
  })).toEqual([false, 'FORT TOTTEN', 'FORT TOTTEN']);
  for (const [width, height] of [[344, 570], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const root = stage.units.get('foe-0')!.actor.root;
      const watch = root.getObjectByName('pocket-watch');
      if (!watch?.visible) return false;
      const face = root.getObjectByName('head')!;
      const at = (o: typeof face) => stage.project(o.getWorldPosition(o.position.clone()));
      const p = at(face);
      return at(root).y - p.y > 52 && [at(watch), p].every(({ x, y }) => document.elementFromPoint(x, y)?.tagName === 'CANVAS');
    })).toBe(true);
  }
  for (let i = 0; i < 3; i++) await page.locator('.dialogue .next').tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate(() => {
    const { stage, battle } = window.redline;
    const root = stage.units.get('foe-0')!.actor.root;
    const cell = stage.screenOf(battle!.e.get('foe-0').pos), actual = stage.project(root.position.clone());
    return !root.getObjectByName('pocket-watch')?.visible && Math.hypot(cell.x - actual.x, cell.y - actual.y) < 1;
  })).toBe(true);
});

/** Resume just before the winning blow so we see the full walk to the exit. */
async function winAtGate(page: Page, run: ReturnType<typeof board>) {
  await page.setViewportSize({ width: 344, height: 570 });
  await open(page, 7, { largeText: true, lessons: false, reduceMotion: true });
  run.cleared = 5;
  run.aboard = null;
  run.signatures = [2];
  const { goal, foes } = lineup(stops(run)[0]!);
  const hero = run.riders[0]!;
  const t = new Timeline({ scene: 'metro', time: 'night', seed: 7, challenge: 'easy', goal,
    party: [{ build: hero.build, boons: hero.boons, at: { x: 3, y: 6 } }],
    foes: [{ ...foes[0]!, hp: 1, at: { x: 4, y: 6 } }] });
  while (!('winner' in t.step)) {
    if ('event' in t.step) { t.proceed(); continue; }
    if (t.step.ask.kind === 'turn') break;
    t.answer(true);
  }
  run.at = 0;
  await page.evaluate(({ run, fight }) => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run, fights: { run: fight } }));
  }, { run, fight: t.save() });
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.locator('.acts [data-action^="strike:main:"]').first().tap();
  await page.getByRole('button', { name: 'The Motorman', exact: true }).tap();
  await page.locator('.tip .go').tap();
  await expect(page.locator('.dialogue')).toContainText('End of the line');
  const next = () => page.getByRole('button', { name: 'Continue' }).tap();
  await next();
  await next();
  await expect(page.locator('.dialogue')).toContainText('sets it on the gate');
  return next;
}

test('the winning rider lays down the cap in view and Ray looks up from it at the gate', async ({ page }) => {
  const run = board([PREMADES[0]!], 9, null, false, 'easy');
  const next = await winAtGate(page, run);
  const framed = (id: string) => page.evaluate(id => {
    const { stage } = window.redline;
    const root = stage.units.get(id)!.actor.root, head = root.getObjectByName('head')!;
    const cap = stage.world.getObjectByName('driver-cap')!;
    const crown = cap.localToWorld(cap.position.clone().set(0, 1, 0));
    const face = head.localToWorld(head.position.clone().set(0, 0.37, 0.49));
    const forward = head.getWorldDirection(head.position.clone());
    const points = [face, crown].map(p => stage.project(p));
    return cap.visible && forward.x + forward.z > 0.7 && points[1]!.x - points[0]!.x > 40 &&
      points.every(p => document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS') &&
      root.position.distanceTo(cap.getWorldPosition(cap.position.clone())) < 2.4;
  }, id);
  await expect.poll(() => framed(run.riders[0]!.build.id)).toBe(true);
  await next();
  await expect(page.locator('.dialogue')).toContainText('nobody aboard');
  await next();
  await expect(page.locator('.speaker-name')).toHaveText('Ray Castellano');
  for (const [width, height] of [[344, 570], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => framed('relief-driver')).toBe(true);
  }
  await next();
  await expect(page.locator('.modal h2')).toHaveText('End of the line');
});

for (const [item, answer, gift, id, feature, line] of [
  ['kit', 'keep', 'thermos', 'daughter', 'ward-stitch', 'perfect one on her sleeve'],
  ['kit', 'return', 'thermos', 'daughter', 'dellas-tea', 'two sugars'],
  ['maul', 'keep', 'coil', 'apprentice', 'work-glove', 'hold the ladder'],
  ['maul', 'return', 'coil', 'apprentice', 'thumbs-up', 'back of his glove'],
  ['token', 'keep', 'compass', 'neighbour', 'shut-window', 'painted that shut'],
  ['token', 'return', 'compass', 'neighbour', 'paper-house', 'sleep in the chimney'],
] as const) {
  test(`the gate shows the consequence of choosing to ${answer} the ${item}`, async ({ page }) => {
    const run = board([PREMADES[0]!], 9, null, false, 'easy');
    run.claim = { item, answer };
    run.riders[0]!.boons = [answer === 'keep' ? item : gift];
    const next = await winAtGate(page, run);
    await next();
    await expect(page.locator('.dialogue')).toContainText('nobody aboard');
    await next();
    await expect(page.locator('.speaker-name')).toHaveText('Ray Castellano');
    await next();
    await expect(page.locator('.dialogue')).toContainText(line);
    for (const [width, height] of [[344, 570], [751, 390]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.evaluate(({ id, feature, family }) => {
        const { stage } = window.redline;
        const root = stage.units.get(id)!.actor.root;
        const father = stage.units.get('electrician')?.actor.root;
        const prop = root.getObjectByName(feature);
        if (!prop || !!father !== family || !root.visible) return false;
        const people = father ? [root, father] : [root];
        return people.every(actor => {
          const head = actor.getObjectByName('head')!;
          const point = head.localToWorld(head.position.clone().set(0, 0.38, 0.46));
          const p = stage.project(point), q = stage.project(prop.getWorldPosition(prop.position.clone()));
          const front = head.getWorldDirection(head.position.clone());
          if (feature === 'paper-house') {
            // The right eave used to cover the child's eyes.
            const roof = stage.project(prop.localToWorld(prop.position.clone().set(0.43, 0.23, 0)));
            if (roof.x + 8 >= p.x) return false;
          }
          return front.x + front.z > 0.5 && Math.hypot(p.x - q.x, p.y - q.y) > 20 &&
            [p, q].every(pt => document.elementFromPoint(pt.x, pt.y)?.tagName === 'CANVAS');
        });
      }, { id, feature, family: item === 'maul' && answer === 'keep' })).toBe(true);
    }
    await next();
    await expect(page.locator('.modal h2')).toHaveText('End of the line');
    expect(await page.evaluate(({ id, feature }) =>
      !!window.redline.stage.units.get(id)?.actor.root.getObjectByName(feature), { id, feature })).toBe(false);
  });
}

for (const [id, plusOne, keepsake, echo] of [
  ['pigeon', 'hal', 'dish-of-peas', 'number-four'],
  ['nightshift', 'luz', 'yellow-radio', 'night-nursery'],
  ['corner', 'lou', 'rent-tin', 'round-light'],
  ['supper', null, 'long-menu', 'sunrise-cart'],
] as const) {
  for (const back of [false, true]) {
    test(`one last look at ${id} on the ${back ? 'return' : 'first'} trip shows who and what came along`, async ({ page }) => {
      const run = board([PREMADES[0]!], 9, null, false, 'easy');
      run.passenger = { id, replies: [0, 1, 0], ...(back && { previous: [1, 0, 1] }) };
      const next = await winAtGate(page, run);
      await next();
      await expect(page.locator('.dialogue')).toContainText('nobody aboard');
      await next();
      await expect(page.locator('.speaker-name')).toHaveText('Ray Castellano');
      await next();
      await expect(page.locator('.dialogue')).toContainText('one last look');
      const detail = back ? echo : keepsake;
      const check = (last: boolean) => page.evaluate(({ plusOne, detail, last }) => {
        const { stage } = window.redline;
        const prop = stage.world.getObjectByName(detail);
        if (!prop?.visible) return false;
        const inView = (p: { x: number; y: number }) => document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
        if (!inView(stage.project(prop.getWorldPosition(prop.position.clone())))) return false;
        if (plusOne === 'hal') {
          const pigeon = stage.world.getObjectByName('sixpence-head');
          if (!pigeon || !inView(stage.project(pigeon.getWorldPosition(pigeon.position.clone())))) return false;
        }
        if (plusOne === 'lou') {
          const hands = ['mae-glove', 'lou-glove'].map(name => {
            const g = stage.world.getObjectByName(name)!;
            return g.getWorldPosition(g.position.clone());
          });
          const gap = hands[0]!.distanceTo(hands[1]!);
          if (last ? gap < 0.4 || gap > 0.55 : gap < 0.61) return false;
        }
        if (detail === 'night-nursery') {
          const luz = stage.units.get('luz')!.actor;
          const arms = luz.grip('main')!.getWorldPosition(prop.position.clone());
          arms.lerp(luz.grip('off')!.getWorldPosition(prop.position.clone()), 0.5);
          if (arms.distanceTo(prop.getWorldPosition(prop.position.clone())) > 0.19) return false;
        }
        const faces: number[] = [];
        for (const id of plusOne ? ['seatmate', plusOne] : ['seatmate']) {
          const actor = stage.units.get(id)?.actor;
          const head = actor?.root.getObjectByName('head');
          if (!actor?.root.visible || !head) return false;
          const p = stage.project(head.localToWorld(head.position.clone().set(0, 0.4, 0.47)));
          const front = head.getWorldDirection(head.position.clone());
          if (!inView(p) || front.x + front.z < 0.45) return false;
          faces.push(p.x);
        }
        return faces.length === 1 || Math.abs(faces[0]! - faces[1]!) > 34;
      }, { plusOne: back && id === 'supper' ? 'schoolgirl' : plusOne, detail, last });
      await expect.poll(() => check(false)).toBe(true);
      await next();
      await expect(page.locator('.dialogue')).toContainText(farewell(run.passenger));
      for (const [width, height] of [[751, 390], [704, 850]] as const) {
        await page.setViewportSize({ width, height });
        await expect.poll(() => check(true)).toBe(true);
      }
      await next();
      await expect(page.locator('.modal h2')).toHaveText('End of the line');
      expect(await page.evaluate(name => !!window.redline.stage.world.getObjectByName(name), detail)).toBe(false);
    });
  }
}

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
  for (const [width, height] of [[412, 570], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.train-due')).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      const box = (q: string) => document.querySelector(q)!.getBoundingClientRect();
      return box('.party-rail').top >= box('.track').bottom &&
        (box('.log').height === 0 || box('.log').top >= box('.party-rail').bottom);
    })).toBe(true);
  }
  await page.getByRole('button', { name: 'Stop the Motorman or give him the card' }).tap();
  await gear.tap();
  await page.locator('[data-action=give-card]').tap();
  await page.getByRole('button', { name: 'The Motorman', exact: true }).tap();
  await expect(page.locator('.tip')).toContainText('He retires');
  await page.locator('.tip .go').tap();
  await expect(page.locator('.dialogue')).toContainText('forgotten');
  await expect(page.locator('.speaker-name')).toHaveText('The Motorman');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('express-warning')?.visible)).toBe(false);
  await page.getByRole('button', { name: 'Continue' }).tap();
  await expect(page.locator('.dialogue')).toContainText('choir');
  const card = () => page.evaluate(() => {
    const paper = window.redline.stage.world.getObjectByName('retirement-card');
    if (!paper) return null;
    // Check the ink itself. Lou and Sol signed on the left, only the choir on the right.
    const ink = ['left', 'right'].flatMap(side => {
      const leaf = paper.getObjectByName('card-' + side) as Mesh<PlaneGeometry, MeshBasicMaterial>;
      const canvas = leaf.material.map!.image as HTMLCanvasElement;
      return [0, 1].map(row => {
        const section = canvas.getContext('2d')!.getImageData(40, row * canvas.height / 2 + 36, canvas.width - 80, canvas.height / 2 - 72);
        return section.data.some((value, i) => i % 4 === 1 && value < 120);
      });
    });
    return [ink, paper.getObjectByName('card-fold')!.rotation.y > 3];
  });
  await expect.poll(card).toEqual([[true, true, false, true], false]);
  await page.getByRole('button', { name: 'Continue' }).tap();
  await expect(page.locator('.dialogue')).toContainText('old crease');
  await expect.poll(card).toEqual([[true, true, false, true], true]);
  await page.getByRole('button', { name: 'Continue' }).tap();
  await expect(page.locator('.dialogue')).toContainText('watches his train');
  expect(await card()).toBeNull();
  for (const [width, height] of [[344, 570], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const sign = stage.world.getObjectByName('station-name')!;
      const hand = stage.units.get('foe-0')!.actor.grip('main')!;
      const head = stage.units.get('foe-0')!.actor.root.getObjectByName('head')!;
      const palm = hand.getWorldPosition(hand.position.clone()), face = head.getWorldPosition(head.position.clone());
      return palm.y > face.y && stage.project(palm).x - stage.project(face).x > 10 &&
        [-1, 1].every(edge => {
          const p = stage.project(sign.localToWorld(sign.position.clone().set(edge * 5.6, 0.9, 0)));
          return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
        });
    })).toBe(true);
  }
  await page.getByRole('button', { name: 'Continue' }).tap();
  await expect(page.locator('.modal')).toContainText('including the driver');
  expect(await page.evaluate(() => window.redline.stage.units.has('foe-0'))).toBe(false);
  expect(await page.evaluate(() => ['driver-cap', 'train-cars'].map(id => window.redline.stage.world.getObjectByName(id)?.visible))).toEqual([false, false]);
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

  test('the passenger who shared your seat writes when your ten minutes are up', async ({ page }) => {
    await openStory(page, 'doors', tale([]));
    await reach(page, '.dialogue:has-text("last word") .next');
    await expect(page.locator('.dialogue')).toContainText('paper cup');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline, cup = stage.world.getObjectByName('paper-cup')!;
      const p = stage.project(cup.getWorldPosition(cup.position.clone()));
      return p.x > 60 && p.x < innerWidth - 60 && p.y > 70 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top - 30;
    })).toBe(true);
    await reach(page, '[data-choice=sit]');
    for (const resume of [false, true]) {
      if (resume) {
        await page.reload();
        await page.getByRole('button', { name: /^Continue/ }).tap();
      }
      await expect(page.locator('.dialogue')).toContainText('I was keeping it for you');
      expect(await page.evaluate(() => {
        const { units, world } = window.redline.stage;
        return !!units.get('you')!.actor.root.getObjectByName('seated-rider') && !!world.getObjectByName('tea-flask')
          && world.getObjectByName('reserved')!.visible && !world.getObjectByName('ten-minutes')!.visible;
      })).toBe(true);
    }
    await reach(page, '.dialogue:has-text("TEN MINUTES EACH") .next');
    expect(await page.evaluate(() => {
      const { world } = window.redline.stage;
      return world.getObjectByName('ten-minutes')!.visible && !world.getObjectByName('reserved')!.visible;
    })).toBe(true);
    await expect(page.locator('.dialogue')).toContainText('whole car taking turns');
    await advance(page, 'Read your letter');
    await expect(page.locator('.depot article')).toContainText('Your ten minutes are up');
  });

  test('the express seats its passengers, with Hessa and Wren side by side', async ({ page }) => {
    await openStory(page, 'doors', tale(['brannoch'], w => w.board(w.seats - 1)));
    await reach(page, '[data-choice=sit]');
    await expect(page.locator('.dialogue')).toContainText('people sitting down');
    expect(await page.evaluate(() => {
      const { units, world } = window.redline.stage;
      const hess = units.get('hessa')!.actor.root, wren = units.get('wren')!.actor.root;
      return world.getObjectsByProperty('name', 'seated-rider').length === 18 &&
        !!hess.getObjectByName('seated-rider') && !!wren.getObjectByName('seated-rider') && hess.position.distanceTo(wren.position) < 2;
    })).toBe(true);
  });

  test('pulling the lever leaves the last car dark even on Continue', async ({ page }) => {
    await openStory(page, 'doors', tale([]));
    await reach(page, '[data-choice=break]');
    for (const resume of [false, true]) {
      if (resume) {
        await page.reload();
        await page.getByRole('button', { name: /^Continue/ }).tap();
      }
      await expect(page.locator('.dialogue')).toContainText('The lights go out');
      await expect.poll(() => page.evaluate(() => {
        const { world } = window.redline.stage;
        const lamps = world.getObjectsByProperty('type', 'PointLight') as import('three').PointLight[];
        return lamps.length === 4 && lamps.every(lamp => lamp.intensity === 0);
      })).toBe(true);
    }
  });

  for (const send of [true, false]) test(`a hand for the last car, ${send ? 'sign the tag' : 'keep your name'}`, async ({ page }) => {
    const start = tale(['maren', 'brannoch', 'pip'], w => {
      for (const key of ['minute-returned', 'night-mail', 'sent-knight', 'hands']) w.flag(key);
      for (const m of w.mates) w.regard(m, 4);
      w.bond('brannoch').heart = 'together';
      if (!send) w.flag('crown');
      else w.flag('brass-catch');
    });
    await openStory(page, 'doors', start, 7, { largeText: true });
    await advance(page, send ? 'Ask Rita about the catch' : 'Ask Rita if you can');
    await expect(page.locator('.speaker-name')).toHaveText('Rita Bell');
    await expect(page.locator('.dialogue')).toContainText(send ? 'I know that catch' : 'hand on the glass');
    await advance(page, 'Send me', false);
    const post = page.locator('[data-choice=post]');
    await expect(post).toContainText('Even Brannoch');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(post).toBeVisible();
    await expect(page.locator('.speaker-name')).toHaveText('Rita Bell');
    await page.locator(send ? '[data-choice=post]' : '[data-choice=stay-here]').tap();
    await page.locator('.dialogue .next').tap();
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
    const doorway = () => page.evaluate(() => {
      const { world } = window.redline.stage;
      return world.getObjectByName('doors-right')!.position.x - world.getObjectByName('doors-left')!.position.x;
    });
    const gap = () => page.evaluate(() => {
      const { units } = window.redline.stage;
      const hero = units.get('you')!.actor.root, maren = units.get('maren')!.actor.root;
      return { apart: hero.position.distanceTo(maren.position), atDoors: hero.position.z < 8 && maren.position.z < 8 };
    });
    expect(await doorway()).toBe(0);
    expect((await gap()).atDoors).toBe(true);
    expect((await gap()).apart).toBeLessThan(1.5);
    for (let move = 0; move < 3; move++) await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('Doors opening');
    expect(await doorway()).toBeGreaterThan(3);
    expect((await gap()).apart).toBeGreaterThan(2.8);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('Doors opening');
    expect(await doorway()).toBeGreaterThan(3);
    expect((await gap()).apart).toBeGreaterThan(2.8);
    if (send) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('holding their hands out');
      const rain = await stationFrame(page);
      expect(rain.pocket).toBe(false);
      expect((await stationFrame(page)).light).not.toEqual(rain.light);
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('Rita hooks');
      const together = () => page.evaluate(() => {
        const { stage, heroes } = window.redline;
        const you = stage.units.get(heroes[0]!.id)!.actor;
        const rita = stage.units.get('extra-rita')?.actor;
        if (!rita || rita.root.position.distanceTo(you.root.position) > 2.8) return false;
        return [you.root.getObjectByName('head'), rita.root.getObjectByName('head'), you.root.getObjectByName('return-address')].every(part => {
          if (!part?.visible) return false;
          const p = stage.project(part.getWorldPosition(part.position.clone()));
          return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
        });
      });
      await expect.poll(together).toBe(true);
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.speaker-name')).toHaveText('Rita Bell');
      expect((await stationFrame(page)).textures).toBeLessThan(rain.textures);
      await expect.poll(together).toBe(true);
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('He’s kept his thumb there');
      const mailed = () => page.evaluate(() => window.redline.stage.world.getObjectByName('brass-knight')?.visible);
      expect(await mailed()).toBe(false);
      const atCatch = () => page.evaluate(() => {
        const { stage, heroes } = window.redline;
        const father = stage.units.get('extra-nell-dad')?.actor;
        const hero = stage.units.get(heroes[0]!.id)?.actor;
        const knight = stage.world.getObjectByName('white-knight');
        const catchPlate = stage.world.getObjectByName('brass-catch');
        return [hero?.root.getObjectByName('head'), father?.root.getObjectByName('head'), knight, catchPlate].every(part => {
          if (!part?.visible) return false;
          const p = stage.project(part.getWorldPosition(part.position.clone()));
          return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
        });
      });
      await expect.poll(atCatch).toBe(true);
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(page.locator('.dialogue')).toContainText('He’s kept his thumb there');
      expect(await mailed()).toBe(false);
      await expect.poll(atCatch).toBe(true);
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('You put yours on ME TOO');
      await expect.poll(() => page.evaluate(() => {
        const { stage, heroes } = window.redline;
        const father = stage.units.get('extra-nell-dad')!.actor, hero = stage.units.get(heroes[0]!.id)!.actor;
        const bolt = stage.world.getObjectByName('brass-catch')!;
        const position = bolt.getWorldPosition(bolt.position.clone());
        const hands = [father.grip('off')!, hero.grip('main')!];
        return hero.root.getObjectByName('return-address')?.visible
          && hands.every(hand => position.distanceTo(hand.getWorldPosition(position.clone())) < 0.48)
          && bolt.getObjectByName('catch-tongue')!.rotation.z < -1.5;
      })).toBe(true);
      for (const [width, height] of [[344, 545], [751, 390], [704, 850], [412, 570]] as const) {
        await page.setViewportSize({ width, height });
        await expect.poll(atCatch, { message: String(width) }).toBe(true);
      }
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('Please have your tickets');
      await expect.poll(() => page.evaluate(() => {
        const { stage } = window.redline;
        const riders = [...stage.units.keys()].filter(id => id.startsWith('extra-mail-'));
        return riders.length >= 4 && !!stage.world.getObjectByName('open-coach')?.visible
          && !stage.world.getObjectByName('mail-threshold');
      })).toBe(true);
      const onBoard = () => page.evaluate(() => {
        const passenger = window.redline.stage.units.get('extra-mail-4')!.actor.root;
        return passenger.visible && passenger.position.y > 0.92;
      });
      await expect.poll(onBoard).toBe(false);
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('Is anybody there?');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('just because he can');
      await expect.poll(onBoard).toBe(true);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect.poll(onBoard).toBe(false);
      await page.locator('.dialogue .next').tap();
      await expect.poll(() => readableInsert(page, 'nine-hundred')).toBe(true);
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect.poll(() => readableInsert(page, 'nine-hundred')).toBe(true);
      await page.locator('.dialogue .next').tap();
      await expect.poll(() => readableInsert(page, 'found-tag')).toBe(true);
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('Are you looking for somebody');
      await expect.poll(together).toBe(true);
    }
    await reach(page, '.dialogue:has-text("Copper Kettle") .next');
    expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('little-crown')!.visible)).toBe(!send);
    await advance(page, 'Read your letter');
    const mail = page.locator('.depot article');
    await expect(mail).toContainText('To Tam Ashby');
    await expect(mail).toContainText(send ? 'No Return Address' : 'Hold the Door');
    expect((await saved(page)).endings).toEqual([send ? 'forward' : 'open']);
    if (send) {
      await page.locator('[data-letter="forward"]').tap();
      await expect(mail).toContainText('side of the pencil');
      await expect(mail).toContainText('Love, Nell');
    } else {
      await page.getByRole('button', { name: 'Clue for sealed letter 9' }).tap();
      await expect(page.getByRole('button', { name: 'Clue for sealed letter 9' })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.sorting [aria-pressed=true]')).toHaveCount(1);
      await expect(mail).toContainText('Eckington Yard');
      await expect(mail).not.toContainText('No Return Address');
    }
  });
  test('a return ticket separates the first recipient from a new reply on another letter', async ({ page }) => {
    const told = tale([], w => {
      w.tale.letter = { id: 'open', to: 'Fran' };
      w.flag('radio-line');
    });
    await prepareStory(page, 'doors', told, 7, { largeText: true });
    await page.evaluate(() => {
      const key = 'redline.save.v1', s = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...s, endings: ['open', 'dark'], post: { open: 'Fran', dark: 'Orrin Slate' } }));
    });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await advance(page, 'Tear out the lever');
    await advance(page, 'Read your reply', false);
    const stub = page.locator('.journey-ticket');
    await expect(stub).toContainText('Return trip');
    await expect(stub).toContainText('2 of 9 found');
    await expect(stub).toContainText('Lights Out');
    await expect(stub).toContainText('Tam Ashby');
    await expect(stub).toContainText('Original letter addressed to Orrin Slate');
    await expect(stub).toContainText('New reply filed with Hold the Door');
    for (const [width, height] of [[412, 570], [568, 320], [751, 390]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => lost(page, '.modal .panel')).toEqual([]);
    }
    await page.getByRole('button', { name: 'Read your reply' }).tap();
    await expect(page.locator('[data-reply=line]')).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator('[data-reply=line]')).toBeFocused();
    await expect(page.locator('.depot .address')).toContainText('Fran');
    await expect(page.locator('.reply-slip')).toContainText('Private call · Tam Ashby');
    await page.locator('[data-letter=dark]').tap();
    await expect(page.locator('.depot .address')).toContainText('Orrin Slate');
  });

  test('the old driver’s letter hints at a second delivery and jumps to it on a return trip', async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 545 });
    const t = tale([], w => {
      w.flag('denise-trusts');
      w.tale.letter = { id: 'dark', to: 'Fran' };
      w.flag('radio-air');
    });
    await prepareStory(page, 'doors', t, 7, { largeText: true, reduceMotion: true });
    await page.evaluate(() => {
      const key = 'redline.save.v1', s = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...s, endings: ['dark', 'relieved'], post: { dark: 'Fran', relieved: 'Molly' } }));
    });
    await page.reload();
    await page.getByRole('button', { name: 'Dead Letters' }).tap();
    await expect(page.locator('.depot article')).toContainText('one other pair of hands');
    await expect(page.locator('.enclosure')).toHaveCount(0);
    await page.locator('[data-letter=sealed]').first().tap();
    await expect(page.locator('.depot article')).not.toContainText('one other pair of hands');
    await page.locator('.depot [data-back]').tap();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await reach(page, '[data-choice=try]');
    await advance(page, 'Read the enclosure', false);
    await expect(page.locator('.journey-ticket')).toContainText('Molly');
    await expect(page.locator('.journey-ticket')).toContainText('Tam Ashby');
    for (const [width, height] of [[344, 545], [568, 320], [751, 390]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => lost(page, '.modal .panel')).toEqual([]);
    }
    await page.getByRole('button', { name: 'Read the enclosure' }).tap();
    await expect(page.locator('.enclosure')).toBeFocused();
    await expect(page.locator('.enclosure small')).toBeInViewport();
    await expect(page.locator('.enclosure')).toContainText('Tam Ashby');
    await expect(page.locator('.depot .address')).toContainText('Molly');
    await expect(page.locator('[data-letter=relieved]')).toContainText('Enclosed');
    await expect(page.locator('[data-letter=dark]')).toContainText('On air');
    await expect(page.locator('.depot article')).not.toContainText('one other pair of hands');
  });

  test('the note under the seat follows the next passenger through Dead Letters and into their pack', async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 545 });
    await openStory(page, 'doors', tale(['ilyrene', 'pip'], w => {
      w.flag('cause'); w.board(18); w.heart('ilyrene', 'together');
    }), 7, { reduceMotion: true, largeText: true });
    await reach(page, '[data-choice=love]');
    await advance(page, 'Read your letter', false);
    await expect(page.locator('.journey-ticket')).toContainText('A note under the seat');
    await page.locator('.modal .primary').tap();
    await expect(page.locator('.enclosure')).toContainText('From Ilyrene to Tam Ashby');
    await page.reload();
    await page.setViewportSize({ width: 751, height: 390 });
    await page.getByRole('button', { name: 'Dead Letters' }).tap();
    await expect(page.locator('.enclosure')).toContainText('They’re standing together');
    await page.locator('[data-carry=exchange]').tap();
    await page.locator('.member[data-hero] button').first().tap();
    await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
    expect((await saved(page)).tale.letter?.farewell).toEqual({ from: 'ilyrene', to: 'Tam Ashby' });
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('Put a one on a cold window');
  });

  test('carry the late slip from Mouse out of Dead Letters and into a fresh campaign', async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 545 });
    await openStory(page, 'doors', tale([], w => w.flag('denise-trusts')), 4, { reduceMotion: true, largeText: true });
    await reach(page, '[data-choice=try]');
    await advance(page, 'Read your letter', false);
    await expect(page.locator('.journey-ticket')).toContainText('Delay slip from Mouse');
    await page.locator('.modal .primary').tap();
    const slip = page.locator('.enclosure');
    await expect(slip).toContainText('Tam Ashby');
    await expect(slip).toContainText('two minutes');
    await page.reload();
    await page.setViewportSize({ width: 751, height: 390 });
    await page.getByRole('button', { name: 'Dead Letters' }).tap();
    await expect(slip).toContainText('Farragut North');
    await page.locator('[data-letter=sealed]').first().tap();
    await expect(slip).toHaveCount(0);
    await page.locator('[data-letter=relieved]').tap();
    await page.locator('[data-carry=relieved]').tap();
    await page.locator('.member[data-hero] button').first().tap();
    await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
    expect((await saved(page)).tale.letter).toEqual({ id: 'relieved', to: 'Tam Ashby', enclosure: 'Tam Ashby' });
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('Delay slip from Mouse');
  });

  test('the last train posts the letter before the same party crosses into Act II', async ({ page }) => {
    await openStory(page, 'doors', tale([], w => { w.tale.level = 4; }));
    await advance(page, 'Tear out the lever');
    await advance(page, 'Continue to Act II');
    await expect(page.locator('.dialogue')).toContainText('Three weeks later');
    await expect(page.locator('.dialogue')).toContainText('floorboards');
    const after = await saved(page);
    expect(after.chapter).toBe('other-side');
    expect(after.tale.ending).toBe('dark');
    expect(after.endings).toEqual(['dark']);
    expect(after.chapters.at(-1)?.id).toBe('doors');
    await reach(page, '[data-choice=platform]');
    await reach(page, '[data-choice=pear]');
    await expect(page.locator('.dialogue')).toContainText('stem');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('stem');
    await expect.poll(() => page.evaluate(() => window.redline.stage.units.has('extra-ada'))).toBe(true);
    expect((await saved(page)).endings).toEqual(['dark']);
  });

  test('the final choice posts a letter, other envelopes are sealed and a reload keeps the name', async ({ page }) => {
    await openStory(page, 'doors', tale([]));
    await advance(page, 'Tear out the lever');
    await advance(page, 'Read your letter', false);
    const stub = page.locator('.journey-ticket');
    await expect(stub).toContainText('New ending');
    await expect(stub).toContainText('Lights Out');
    await expect(stub).toContainText('Tam Ashby');
    await expect(page.locator('.modal .primary')).toHaveText('Read your letter');
    await page.locator('.modal .primary').tap();
    const paper = page.locator('.depot article');
    await expect(paper).toContainText('To Tam Ashby');
    await expect(paper).toContainText('Maintenance, night crew');
    await expect(paper.locator('.address')).toBeInViewport();
    await expect(page.locator('.depot')).not.toContainText('The Dean’s Lecture');
    await expect(page.locator('.depot')).not.toContainText('Osric Vell');
    await page.getByRole('button', { name: 'Clue for sealed letter 6' }).tap();
    await expect(paper).toContainText('Osric Vell');
    await expect(paper).not.toContainText('visiting faculty');
    await page.getByRole('button', { name: 'Lights Out' }).tap();
    await expect(paper).toContainText('NIGHTLIGHT');
    await page.locator('.chapter-log summary').tap();
    await page.getByLabel('Show dialogue').selectOption('choices');
    await expect(page.getByRole('list', { name: 'Earlier dialogue' })).toContainText('Tear out the lever');
    await page.getByRole('button', { name: 'Main menu' }).tap();
    await page.reload();
    await page.getByRole('button', { name: 'Dead Letters' }).tap();
    await expect(paper).toContainText('To Tam Ashby');
    expect((await saved(page)).endings).toEqual(['dark']);
    await page.locator('.chapter-log summary').tap();
    await expect(page.locator('.chapter-log ol')).toContainText('Tear out the lever');
    await page.getByRole('button', { name: 'Main menu' }).tap();
    await begin(page);
    await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
    expect((await saved(page)).chapters).toEqual([]);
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

for (const [help, news] of [['post-key', 'a biscuit'], ['tie-line', 'a jumper']] as const) {
  test('Kit’s address gets the mail through at Eckington Yard · ' + help, async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 545 });
    await openStory(page, 'local', tale(['maren', 'pip', 'grukka'], w => w.flag('orchard-' + help)), 7, { largeText: true });
    await reach(page, '[data-choice=yard]');
    await reach(page, '.dialogue:has-text("since 1912") .next');
    const order = page.locator('[data-choice=orchard-order]');
    await expect(order).toContainText('No fight');
    await expect(order).toBeInViewport({ ratio: 0.98 });
    await order.tap();
    const talk = page.locator('.dialogue');
    await expect(talk).toContainText('four sacks');
    await talk.locator('.next').tap();
    await expect(talk).toContainText('green');
    expect(await page.evaluate(() => window.redline.stage.world.getObjectsByProperty('name', 'signal-green').length)).toBe(2);
    await page.setViewportSize({ width: 704, height: 850 });
    await talk.locator('.next').tap();
    await expect(talk).toContainText(news);
    await talk.locator('.next').tap();
    await expect(talk).toContainText('pianos');
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('Gran’s home');
  });
}

for (const [route, reply, result] of [['countersign', 'send-on', 'five legs'], ['show-receipt', 'send-knight', 'stamp for the extra weight'], ['show-receipt', 'send-button', 'when I was seven'], ['walk-away', '', 'starts tapping']] as const) {
  test(`Eckington Yard by touch · ${reply || route}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 412, height: 570 });
    const told = tale(['maren', 'brannoch', 'ilyrene', 'grukka', 'pip'], w => w.flag('minute-returned'));
    if (route === 'countersign') told.you = deliveryHero();
    if (reply === 'send-knight') await page.emulateMedia({ reducedMotion: 'reduce' });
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
    const yard = () => page.evaluate(() => {
      const { world, units } = window.redline.stage;
      return { gold: world.getObjectsByProperty('name', 'signal-gold').length,
        green: world.getObjectsByProperty('name', 'signal-green').length,
        people: [...units.keys()].filter(id => id.startsWith('extra-')).length };
    });
    await expect(talk).toContainText('GEORGETOWN');
    const board = () => page.evaluate(() => {
      const sign = window.redline.stage.world.getObjectByName('departures')!;
      const p = window.redline.stage.project(sign.getWorldPosition(sign.position.clone()));
      return { text: sign.userData.lines, visible: document.elementFromPoint(p.x, p.y)?.tagName };
    });
    await expect.poll(board).toMatchObject({ text: expect.arrayContaining(['GEORGETOWN', 'Eckington Yard']), visible: 'CANVAS' });
    if (reply === 'send-button') {
      await pick('rules');
      await expect(talk).toContainText('What happened there');
      await reach(page, '.dialogue:has-text("You may find") .next');
      await expect(talk).toContainText('Two stops left');
      await expect(talk.locator('[data-choice=skip]')).toContainText('Leave the other stops behind');
    }
    await pick('yard');
    await expect(talk).toContainText('NIGHT MAIL');
    expect(await yard()).toEqual({ gold: 2, green: 0, people: 5 });
    const post = () => page.evaluate(() => {
      const { world } = window.redline.stage;
      const letter = world.getObjectByName('nells-letter')!;
      return {
        caps: world.getObjectsByProperty('name', 'mail-cap').length,
        coat: !!world.getObjectByName('dispatch-coat'), seated: !!world.getObjectByName('cart-seat'),
        letter: letter.visible, atCart: letter.position.z > 6,
        board: world.getObjectByName('folded-chessboard')!.visible,
        button: world.getObjectByName('four-hole-button')!.visible,
        sketch: world.getObjectByName('five-legs')!.visible,
        packed: world.getObjectByName('brass-knight')!.position.x < 17,
      };
    });
    expect(await post()).toMatchObject({ caps: 5, coat: true, seated: false, letter: true, atCart: false, board: false });
    if (reply === 'send-knight') {
      await talk.locator('.next').tap();
      await expect(talk).toContainText('sitting down');
      await talk.locator('.next').tap();
      await expect(talk).toContainText('You sit on the edge');
      expect(await post()).toMatchObject({ seated: true, atCart: true });
      await page.setViewportSize({ width: 751, height: 390 });
      await talk.locator('.next').tap();
      await expect(talk).toContainText('two green lamps');
      await expect.poll(() => page.evaluate(() => {
        const { stage } = window.redline;
        const actor = stage.units.get('extra-0')!.actor;
        const face = stage.project(actor.root.position.clone().setY(actor.height * 0.74));
        const name = document.querySelector('.speaker-name')!.getBoundingClientRect();
        const clear = face.y > name.bottom || face.x < name.left || face.x > name.right;
        return clear && [face, stage.screenOf({ x: 8, y: 5 }), stage.screenOf({ x: 12, y: 9 })]
          .every(p => document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS');
      })).toBe(true);
      await page.setViewportSize({ width: 412, height: 570 });
    }
    if (route === 'show-receipt' || route === 'countersign') {
      await reach(page, '.dialogue:has-text("since 1912") .next');
      const first = talk.locator('[data-choice]').first();
      await expect(first).toHaveAttribute('data-choice', route);
      await expect(first).toContainText('No fight');
      await expect(first).toBeInViewport({ ratio: 0.98 });
    }
    await pick(route);
    if (route === 'show-receipt') {
      await expect(talk).toContainText('Arthur Whitlock · on the phone');
      const listening = () => page.evaluate(() => {
        const { stage, heroes } = window.redline;
        const hero = stage.units.get(heroes[0]!.id)!.actor;
        const receiver = stage.world.getObjectByName('yard-receiver')!;
        const ear = receiver.getWorldPosition(receiver.position.clone());
        const head = hero.root.getObjectByName('head')!.getWorldPosition(ear.clone());
        const visible = [ear, head].every(point => {
          const p = stage.project(point.clone());
          return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
        });
        return visible && ear.distanceTo(head) < 1 && ear.distanceTo(hero.grip('main')!.getWorldPosition(ear.clone())) < 0.1;
      });
      await expect.poll(listening).toBe(true);
      await talk.locator('.next').tap();
      await expect(talk).toContainText('Two rings');
      await expect.poll(listening).toBe(false);
      expect(await yard()).toMatchObject({ gold: 2, green: 0 });
      const phone = () => page.evaluate(() => {
        const { stage } = window.redline;
        return ['yard-bells', 'yard-plate', 'yard-receiver'].every(name => {
          const part = stage.world.getObjectByName(name);
          if (!part?.visible) return false;
          const { x, y } = stage.project(part.getWorldPosition(part.position.clone()));
          return document.elementFromPoint(x, y) === stage.renderer.domElement;
        });
      });
      for (const [width, height] of [[412, 570], [751, 390], [704, 850], [344, 545]] as const) {
        await page.setViewportSize({ width, height });
        await expect.poll(phone, { message: String(width) }).toBe(true);
      }
      if (reply === 'send-button') {
        await page.reload();
        await page.getByRole('button', { name: /^Continue/ }).tap();
        await expect(talk).toContainText('Two rings');
        await expect.poll(phone).toBe(true);
        expect(await yard()).toMatchObject({ gold: 2, green: 0 });
      }
      await talk.locator('.next').tap();
      await expect(talk).toContainText('lamps go green');
      expect(await yard()).toMatchObject({ gold: 0, green: 2 });
      await page.setViewportSize({ width: 412, height: 570 });
    }
    if (reply === 'send-button' || reply === 'send-knight') {
      await reach(page, '.dialogue:has-text("used to do pianos") .next');
      const insert = async (name: string) => {
        for (const [width, height] of [[344, 545], [751, 390], [704, 850], [412, 570]] as const) {
          await page.setViewportSize({ width, height });
          await expect.poll(() => readableInsert(page, name), { message: name + ' at ' + width }).toBe(true);
        }
      };
      await insert('room-seven');
      await talk.locator('.next').tap();
      await insert('nell-note');
      if (reply === 'send-button') {
        await pick('pencil-rubbing');
        await insert('catch-outline');
        await page.reload();
        await page.getByRole('button', { name: /^Continue/ }).tap();
        await expect.poll(() => readableInsert(page, 'catch-outline')).toBe(true);
        await talk.locator('.next').tap();
        await insert('me-too');
        await reach(page, '.dialogue:has-text("where her dad is") .next');
        await expect(talk.locator('[data-choice]')).toHaveCount(3);
        await expect(talk.locator('[data-choice=pencil-rubbing]')).toHaveCount(0);
        expect(await readableInsert(page, 'me-too')).toBe(false);
        await page.locator('.open-pack').tap();
        await expect(page.locator('.story-items')).toContainText('The brass catch');
        await expect(page.locator('.story-items')).toContainText('platform side');
        await page.reload();
        await page.getByRole('button', { name: /^Continue/ }).tap();
        await expect(talk.locator('[data-choice]')).toHaveCount(3);
      }
    }
    if (reply) await pick(reply);
    await expect(talk).toContainText(result);
    expect(await post()).toMatchObject({
      seated: false, letter: true, atCart: true, board: !!reply,
      button: reply === 'send-button', sketch: reply === 'send-on', packed: reply === 'send-knight',
    });
    if (reply) expect(await yard()).toEqual({ gold: 0, green: 2, people: 5 });
    if (reply === 'send-knight') {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(talk).toContainText(result);
      expect(await post()).toMatchObject({ seated: false, board: true, packed: true });
      await talk.locator('.next').tap();
      await expect(talk).toContainText('Rita puts it in the slot');
      await expect.poll(post).toMatchObject({ letter: false, board: false });
    }
    if (reply === 'send-button') {
      await reach(page, '.dialogue:has-text("One name has gone") .next');
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(page.locator('[data-choice=bridge]')).toBeVisible();
      await expect(talk).toContainText('Last stop before Georgetown');
      expect((await board()).text).toContain('Tollgate Bridge');
      expect((await board()).text).not.toContain('Eckington Yard');
    }
  });
}

test('the same fire is visible on all three nights at the Siding', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  for (const chapter of ['siding', 'siding-2', 'siding-3']) {
    await openStory(page, chapter, tale(['brannoch']));
    await expect(page.locator('.dialogue:visible')).toContainText(/fire/i);
    const campsite = () => page.evaluate(() => {
      const { world } = window.redline.stage;
      return ['camp-cups', 'siding-pines', 'siding-platform', 'siding-rails'].map(name => !!world.getObjectByName(name)?.visible);
    });
    const expected = [chapter !== 'siding', chapter !== 'siding-3', chapter === 'siding-3', true];
    expect(await campsite()).toEqual(expected);
    if (chapter === 'siding-3') {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(page.locator('.dialogue:visible')).toContainText('more platform');
      expect(await campsite()).toEqual(expected);
    }
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const hearth = stage.world.getObjectByName('camp-brazier');
      if (!hearth?.getObjectByName('flame')) return false;
      const { x, y } = stage.screenOf({ x: 9, y: 7 });
      return document.elementFromPoint(x, y)?.tagName === 'CANVAS';
    }), { timeout: 3500 }).toBe(true);
    await reach(page, '.marker:has-text("Brannoch")');
    if (chapter !== 'siding-2') await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toContainText('Brannoch');
  }
});

// A prop can exist in the scene graph and still be tiny, off-screen or behind the dialogue.
async function campShot(page: Page, name: string) {
  await expect.poll(() => page.evaluate(key => {
    const { stage } = window.redline;
    const prop = stage.world.getObjectByName(key);
    if (!prop?.visible) return false;
    let rendered = false;
    prop.traverseVisible(part => { if ('isMesh' in part) rendered = true; });
    const at = prop.getWorldPosition(prop.position.clone());
    at.y += key === 'burnt-stew' ? 2.27 : key === 'saved-place' ? 0.8 : 0.15;
    const { x, y } = stage.project(at.clone());
    const radius = stage.project(at.setX(at.x + 1)).x - x;
    return rendered && radius > Math.min(innerWidth, innerHeight) * 0.089 &&
      Math.abs(x - innerWidth / 2) < innerWidth * 0.16 && document.elementFromPoint(x, y)?.tagName === 'CANVAS';
  }, name), { message: name }).toBe(true);
}

// Read the chalk inside the roof on the actual frame. A saved smudge can
// otherwise hide the B even after the player has written it back in.
async function initials(page: Page) {
  return page.evaluate(async () => {
    const { stage } = window.redline;
    const canvas = stage.renderer.domElement, gl = stage.renderer.getContext();
    const frame = stage.renderer.info.render.frame;
    while (stage.renderer.info.render.frame === frame) await new Promise(requestAnimationFrame);
    const slate = stage.world.getObjectByName('blue-slate')!;
    const point = (x: number, y: number) => stage.project(slate.localToWorld(slate.position.clone().set(x / 256 - 1, 0.75 - y / 256, 0)));
    return [148, 211].map(x => {
      const tl = point(x - 22, 139), br = point(x + 22, 190);
      const sx = canvas.width / canvas.clientWidth, sy = canvas.height / canvas.clientHeight;
      const width = Math.round((br.x - tl.x) * sx), height = Math.round((br.y - tl.y) * sy);
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(tl.x * sx, canvas.height - br.y * sy, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let ink = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i]! > 170 && pixels[i + 1]! > 160) ink++;
      return ink / (width * height);
    });
  });
}

for (const [choice, width, height] of [['path', 344, 545], ['light', 751, 390]] as const) {
  test(`the blue house gets a ${choice} from the companions at camp at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'siding-2', tale(['grukka', 'maren', 'brannoch', 'pip', 'ilyrene']), 7, { largeText: true, reduceMotion: choice === 'light' });
    const mark = page.locator('.marker', { hasText: 'Blue house' });
    const talk = page.locator('.dialogue:visible'), next = talk.locator('.next');
    await next.tap();
    await expect(mark).toBeInViewport();
    await expect.poll(() => lost(page, '.stage-overlay')).toEqual([]);
    await mark.tap();
    await expect(talk).toContainText('Pip and Ilyrene');
    await next.tap();
    const check = async () => {
      await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
      await expect.poll(() => page.evaluate(() => {
        const { stage } = window.redline;
        const face = stage.world.getObjectByName('blue-slate');
        if (!face) return false;
        const heads = ['pip', 'ilyrene'].map(m => stage.units.get(m)!.actor.root.getObjectByName('head')!);
        const p = [face, ...heads].map(o => stage.project(o.getWorldPosition(o.position.clone())));
        return p.every(pt => document.elementFromPoint(pt.x, pt.y) === stage.renderer.domElement) &&
          p[1]!.x < p[0]!.x - 20 && p[0]!.x < p[2]!.x - 20;
      })).toBe(true);
    };
    await check();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await check();
    await next.tap();
    await expect(page.locator('.speaker-name')).toHaveText('Ilyrene Vash');
    await next.tap();
    await expect(talk).toContainText('M ST');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const clue = stage.world.getObjectByName('house-request')!;
      const at = clue.getWorldPosition(clue.position.clone());
      const p = stage.project(at);
      return clue.visible && document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS' &&
        stage.project(clue.localToWorld(clue.position.clone().set(1, 0, 0))).x - p.x > 58;
    })).toBe(true);
    await expect.poll(async () => Math.min(...await initials(page))).toBeGreaterThan(0.08);
    await next.tap();
    await page.locator('[data-choice=house-' + choice + ']').tap();
    await expect(talk).toContainText(choice === 'path' ? 'chalk' : 'window');
    await expect.poll(() => page.evaluate(key => window.redline.stage.world.getObjectByName(key)?.visible, 'house-' + choice)).toBe(true);
    await next.tap();
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    await expect(mark).toHaveCount(0);
    await expect.poll(async () => (await saved(page)).tale.flags).toContain('house-' + choice);
    const { bonds } = (await saved(page)).tale;
    expect([bonds.pip.regard, bonds.ilyrene.regard]).toEqual(choice === 'light' ? [1, 1] : [0, 0]);
    await page.locator('.open-pack').tap();
    await expect(page.locator('[data-icon=chalk]')).toContainText('Pip and Ilyrene');
  });
}

for (const [width, height, id, stop] of [[344, 545, 'bed-wolf', 'Forest Glen'], [751, 390, 'bed-trees', 'Shady Grove']] as const) {
  test(`Aldis reads a bedtime story about ${stop} at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'siding-3', tale(['maren', 'brannoch', 'grukka', 'pip', 'ilyrene', 'fizzwick'], w => {
      for (const flag of ['house-pip-ilyrene', 'house-path', 'house-open', 'street-peace']) w.flag(flag);
      if (id === 'bed-wolf') w.flag('aldis');
    }), 7, { largeText: true, reduceMotion: id === 'bed-trees' });
    const talk = page.locator('.dialogue:visible'), next = talk.locator('.next');
    const mark = page.locator('.marker:has-text("First bed")');
    await next.tap();
    await expect(mark).toBeVisible();
    await expect(page.locator('.marker:has-text("Unfinished path")')).toHaveCount(0);
    await mark.tap();
    await expect(talk).toContainText('timetable');
    const visible = () => page.evaluate(() => {
      const { stage } = window.redline;
      const atBed = ['extra-aldis', 'extra-miriam', 'extra-rake'].map(key => stage.units.get(key)!.actor.root);
      const book = atBed[0]!.getObjectByName('red-line-timetable')!;
      if (stage.units.get('grukka')!.actor.root.visible || !atBed[2]!.getObjectByName('garden-rake')) return false;
      return [...atBed.map(o => o.getObjectByName('head')!), book].every(o => {
        const p = stage.project(o.getWorldPosition(o.position.clone()));
        return o.visible && document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
      });
    });
    await expect.poll(visible).toBe(true);
    if (id === 'bed-wolf') await expect(talk).toContainText('gate');
    for (const name of ['Aldis Marsh', 'Ruth', 'Miriam']) {
      await next.tap();
      await expect(page.locator('.speaker-name')).toHaveText(name);
      await expect.poll(visible).toBe(true);
    }
    await next.tap();
    const decision = page.locator('[data-choice=' + id + ']');
    await expect(decision).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(decision).toBeVisible();
    await expect.poll(() => lost(page, '.dialogue')).toEqual([]);
    await decision.tap();
    await expect(talk).toContainText(stop);
    await expect.poll(visible).toBe(true);
    await next.tap();
    await expect(page.locator('.speaker-name')).toHaveText('Ruth');
    await next.tap();
    await expect(talk).toContainText('sleep');
    await page.setViewportSize({ width: 704, height: 850 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText('sleep');
    await expect.poll(visible).toBe(true);
    await next.tap();
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    await expect(mark).toHaveCount(0);
    expect((await saved(page)).tale.deeds.filter(s => s.includes('Aldis') && s.includes(stop))).toHaveLength(1);
    const drawing = page.locator('.marker:has-text("Ruth’s drawing")');
    await drawing.tap();
    await expect(talk).toContainText(stop);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText(stop);
    const ink = await page.evaluate(id => {
      const { stage } = window.redline;
      const side = stage.world.getObjectByName(id);
      if (!side?.visible || !('material' in side)) return;
      const p = stage.project(side.getWorldPosition(side.position.clone()));
      if (document.elementFromPoint(p.x, p.y) !== stage.renderer.domElement) return;
      const paper = (side.material as import('three').MeshBasicMaterial).map?.image;
      if (paper instanceof HTMLCanvasElement) return paper.toDataURL();
    }, id);
    expect(ink).toBeTruthy();
    await next.tap();
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    await expect(drawing).toHaveCount(0);
    await page.locator('.open-pack').tap();
    const chalk = page.locator('[data-icon=chalk]');
    await expect(chalk).toContainText(stop);
    await expect(chalk.locator('canvas')).toBeVisible();
    expect(await chalk.locator('canvas').evaluate((o, ink) => o instanceof HTMLCanvasElement && o.toDataURL() === ink, ink)).toBe(true);
  });
}

for (const [choice, width, height, address] of [['left', 344, 545, 'Button Row'], ['right', 751, 390, 'Ten Steps']] as const) {
  test(`Pip and Ilyrene give the blue house an address at ${width} · ${choice}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'siding-3', tale(['maren', 'pip', 'ilyrene'], w => {
      w.flag('house-pip-ilyrene'); w.flag('house-light');
    }), 7, { largeText: true, reduceMotion: choice === 'right' });
    const talk = page.locator('.dialogue:visible'), next = talk.locator('.next');
    await next.tap();
    const plate = page.locator('.marker:has-text("Name the house")');
    await expect(plate).toBeVisible();
    await plate.tap();
    await expect(talk).toContainText('write');
    await next.tap();
    await expect(talk).toContainText('Button Row');
    await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
    await next.tap();
    await expect(talk).toContainText('Ten Steps');
    await expect(page.locator('.speaker-name')).toHaveText('Ilyrene Vash');
    await next.tap();
    await expect(talk).toContainText('brass plate');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText('brass plate');
    await expect.poll(() => lost(page, '.dialogue')).toEqual([]);
    await page.locator('[data-choice=house-' + choice + ']').tap();
    await expect(talk).toContainText(address);
    const sign = () => page.evaluate(() => {
      const { stage } = window.redline;
      const board = stage.world.getObjectByName('house-address');
      if (!board?.visible) return;
      const at = board.getWorldPosition(board.position.clone());
      const p = stage.project(at);
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement ? board.userData.address : null;
    });
    await expect.poll(sign).toBe(address);
    await page.setViewportSize({ width: 704, height: 850 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText(address);
    await expect.poll(sign).toBe(address);
    await next.tap();
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    await expect(plate).toHaveCount(0);
    await page.locator('.open-pack').tap();
    await expect(page.locator('[data-icon=chalk]')).toContainText(address);
    await expect(page.locator('[data-icon=chalk]')).toContainText('Pip and Ilyrene');
  });
}

for (const fate of ['gone', 'dead', 'both', 'unused'] as const) {
  test(`at the last fire the slate remembers who is missing and where the road ended · ${fate}`, async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 540 });
    await openStory(page, 'siding-3', tale(['maren', 'brannoch', 'pip'], w => {
      w.flag('house-maren-brannoch'); w.flag(fate === 'unused' ? 'house-path' : 'house-light');
      w.flag('street-peace');
      if (fate === 'gone') { w.flag('bridge-told'); w.part('brannoch', 'gone'); }
      if (fate === 'dead' || fate === 'both') w.part('brannoch', 'dead');
      if (fate === 'both') w.part('maren', 'gone');
    }), 7, { largeText: true, reduceMotion: true });
    const talk = page.locator('.dialogue:visible');
    await talk.locator('.next').tap();
    const look = page.locator('.marker', { hasText: fate === 'unused' ? 'Unfinished path' : 'Still lit' });
    await look.tap();
    const text = { gone: 'The fire’s yours', dead: 'curtains', both: 'initials', unused: 'your wrist' }[fate];
    await expect(talk).toContainText(text);
    await page.setViewportSize({ width: 751, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText(text);
    await expect(page.locator('[data-choice^=house-]')).toHaveCount(0);
    const result = await page.evaluate(() => {
      const { stage } = window.redline;
      const seen = (name: string) => !!stage.world.getObjectByName(name)?.visible;
      return [seen('house-note'), seen('house-curtains'), seen('slate-chalk'), stage.units.has('maren'), stage.units.has('brannoch')];
    });
    expect(result).toEqual([fate === 'gone', fate === 'dead', fate !== 'unused', fate !== 'both', fate === 'unused']);
    await talk.locator('.next').tap();
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    await expect(look).toHaveCount(0);
    if (fate === 'unused') {
      await page.locator('.open-pack').tap();
      await expect(page.locator('[data-icon=chalk]')).toContainText('your wrist');
    }
  });
}

for (const choice of ['light', 'path']) test(`the chalk survives the bridge confession without calling Brannoch back from the Kettle · ${choice}`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding-2', tale(['grukka', 'pip', 'ilyrene', 'maren', 'brannoch'], w => {
    w.regard('maren', 4);
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=tell]');
  await reach(page, '.marker:has-text("Blue house")');
  await expect(page.locator('.dialogue')).toContainText('stopped at the B');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('stopped at the B');
  await expect.poll(async () => (await initials(page))[0]).toBeGreaterThan(0.1);
  expect((await initials(page))[1]).toBeLessThan(0.08);
  await reach(page, '[data-choice=house-' + choice + ']');
  await expect(page.locator('.dialogue')).toContainText(choice === 'light' ? 'the B back' : 'pocket the blue chalk');
  if (choice === 'light') await expect.poll(async () => (await initials(page))[1]).toBeGreaterThan(0.15);
  else expect((await initials(page))[1]).toBeLessThan(0.08);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  const story = (await saved(page)).tale;
  expect(story.bonds.brannoch.standing).toBe('gone');
  expect(story.flags.includes('house-smudged')).toBe(choice === 'path');
  expect(await page.evaluate(() => window.redline.stage.units.has('brannoch'))).toBe(false);
  await openStory(page, 'siding-3', story, 7, { reduceMotion: true });
  await page.locator('.dialogue:visible .next').tap();
  await expect.poll(() => page.evaluate(() => window.redline.stage.world.getObjectByName('house-smudge')?.visible)).toBe(choice === 'path');
});

for (const [width, height, fate] of [[344, 545, 'dead'], [751, 390, 'gone']] as const) {
  test(`one red knot and an empty place when Pip is ${fate} at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'siding-2', tale(['maren', 'pip'], w => {
      w.tale.aid = { healer: 'pip', patient: 'maren', method: 'healing', raised: false };
      w.flag('two-knots');
      if (fate === 'dead') {
        w.muster(['pip']);
        w.part('pip', 'dead'); w.bury('pip'); w.board(1); w.flag('paid-pip');
      } else w.regard('pip', -4);
    }), 7, { largeText: true, reduceMotion: width === 751 });
    const talk = page.locator('.dialogue:visible');
    await reach(page, fate === 'dead' ? '.dialogue:has-text("pockets") .next' : '.dialogue:has-text("cloth") .next');
    const check = async () => {
      await expect(talk).toContainText(fate === 'dead' ? 'roster' : 'road');
      await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
      await expect.poll(() => page.evaluate(() => {
        const { stage } = window.redline;
        const seat = stage.world.getObjectByName('empty-place');
        if (!seat || stage.units.has('pip')) return false;
        const head = stage.units.get('maren')!.actor.root.getObjectByName('head')!;
        return [seat, head].every(o => {
          const pt = stage.project(o.getWorldPosition(o.position.clone()));
          return document.elementFromPoint(pt.x, pt.y) === stage.renderer.domElement;
        });
      })).toBe(true);
      expect((await worn(page)).filter(id => id.includes('/knots/'))).toEqual(['maren/knots/lowerarmr']);
    };
    await check();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await check();
    await talk.locator('.next').tap();
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('empty-place'))).toBe(false);
    await page.locator('.open-pack').tap();
    await expect(page.locator('[data-icon=knots]')).toContainText(fate === 'dead' ? 'Pip died' : 'Pip left');
    await expect(page.locator('[data-icon=knots]')).toContainText('Maren still wears');
  });
}

test('an earlier departure on M Street never invents a goodbye at camp', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding-3', tale(['maren', 'pip'], w => {
    w.tale.aid = { healer: 'pip', patient: 'maren', method: 'healing', raised: false };
    w.flag('two-knots');
    w.part('pip', 'gone');
  }), 7, { reduceMotion: true });
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.dialogue:visible')).toContainText('If Pip comes back');
});

test('a friend still gets a word in before the surviving partner speaks', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'siding-2', tale(['maren', 'pip', 'brannoch'], w => {
    w.tale.aid = { healer: 'pip', patient: 'maren', method: 'healing', raised: false };
    w.flag('two-knots');
    w.part('pip', 'dead'); w.bury('pip'); w.board(1); w.flag('paid-pip');
  }), 7, { reduceMotion: true });
  await reach(page, '.dialogue:has-text("pockets") .next');
  await expect(page.locator('.dialogue:visible')).toContainText('a few words for Pip');
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.dialogue:visible')).toContainText('roster');
});

test('returning from the pool together changes how the pair take the next watch', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'siding-2', tale(['pip', 'maren'], w => {
    w.tale.aid = { healer: 'maren', patient: 'pip', method: 'healing', raised: false };
    w.flag('two-knots'); w.flag('knot-held'); w.flag('withdrew-maren');
  }), 7, { largeText: true, reduceMotion: true });
  const next = page.locator('.dialogue:visible .next');
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await expect(page.locator('.dialogue')).toContainText('pool');
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
  await expect(page.locator('.dialogue')).toContainText('first watch');
  await next.tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  const flags = (await saved(page)).tale.flags;
  expect(flags).toContain('pool-watch');
  expect(flags).toContain('knot-thanks');
});

test('each farewell frames what that companion left by the fire, even after folding and Continue', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const departing = [
    ['maren', 'shield', 'saved-place'], ['brannoch', 'one cup', 'washed-cup'], ['grukka', 'tracks', 'grukka-trail'],
    ['pip', 'cloth', 'returned-things'], ['fizzwick', 'Verse nine', 'verse-nine'], ['ilyrene', 'crossed out', 'crossed-name'],
  ] as const;
  await openStory(page, 'siding-2', tale(departing.map(([m]) => m), w => {
    for (const [m] of departing) w.regard(m, -5);
  }));
  const talk = page.locator('.dialogue:visible');
  for (const [m, line, item] of departing) {
    await talk.locator('.next').tap();
    await expect(talk).toContainText(line);
    await campShot(page, item);
    if (m === 'fizzwick') {
      await page.setViewportSize({ width: 412, height: 570 });
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(talk).toContainText(line);
      await campShot(page, item);
    }
  }
  expect(await page.evaluate(() => [...window.redline.stage.units.keys()])).toEqual(['you']);
  await talk.locator('.next').tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('camp-cups')?.visible)).toBe(false);
});

for (const [m, line, item] of [
  ['maren', 'face down', 'fallen-shield'], ['brannoch', 'two cups', 'two-cups'], ['grukka', 'burnt', 'burnt-stew'],
  ['ilyrene', 'coffee ring', 'method-page'], ['fizzwick', 'quiet', 'silent-lute'], ['pip', 'pockets', 'check-pockets'],
] as const) test(`the second camp remembers the toll paid with ${m}`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  if (m !== 'grukka') await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStory(page, 'siding-2', tale(['maren', 'brannoch', 'grukka', 'pip', 'ilyrene', 'fizzwick'], w => {
    w.bury(m); w.part(m, 'dead'); w.flag('paid-' + m); w.board(1);
    if (m === 'grukka') w.flag('cooked-bread');
  }));
  const talk = page.locator('.dialogue:visible');
  await talk.locator('.next').tap();
  await expect(talk).toContainText(line);
  expect(await page.evaluate(who => window.redline.stage.units.has(who), m)).toBe(false);
  const bowed = () => page.evaluate(() => window.redline.stage.units.get('brannoch')!.actor.root.getObjectByName('head')!.rotation.x);
  if (item === 'check-pockets') await expect.poll(bowed).toBeGreaterThan(0.44);
  else await campShot(page, item);
  if (m === 'brannoch') expect(await page.evaluate(() => {
    const { world } = window.redline.stage;
    const cups = world.getObjectByName('two-cups')!;
    return [cups.getObjectByName('smiths-cup')?.visible, cups.getObjectByName('friends-cup')?.visible, world.getObjectByName('camp-cups')?.visible];
  })).toEqual([true, true, false]);
  if (m === 'ilyrene' || m === 'grukka') {
    await page.setViewportSize({ width: 751, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText(line);
    await campShot(page, item);
  }
  await talk.locator('.next').tap();
  if (item === 'check-pockets') await expect.poll(bowed).toBeLessThan(0.35);
  if (m === 'grukka') {
    await reach(page, '.marker:has-text("Tend the pan")');
    expect(await page.evaluate(() => {
      const { world } = window.redline.stage;
      return [!!world.getObjectByName('burnt-stew')?.visible, world.getObjectByName('bread-pan')?.visible];
    })).toEqual([false, true]);
  }
});

test('a friend who has walked out is absent from the farewell, even after reloading', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'siding-2', tale(['brannoch', 'maren'], w => w.regard('maren', -5)));
  await page.locator('.dialogue .next').tap();
  const check = async () => {
    await expect(page.locator('.dialogue')).toContainText('Maren’s gone');
    const campers = await page.evaluate(() => [...window.redline.stage.units.keys()]);
    expect(campers).toContain('brannoch');
    expect(campers).not.toContain('maren');
  };
  await check();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await check();
  await reach(page, '.marker:has-text("Brannoch")');
  await expect(page.locator('.speaker-name')).toContainText('Brannoch');
});

for (const read of [false, true]) test(`the first camp remembers the three volunteers when they ${read ? 'board' : 'go home'}`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'fizzwick', 'ilyrene'], w => {
    for (const flag of ['seats', 'cause', 'vell-spared', read ? 'names-read' : 'names-spared']) w.flag(flag);
    if (read) w.board(3);
  }), 1, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("Past the doors") .next');
  await expect(page.locator('.speaker-name')).toContainText('Grukka');
  const clear = () => page.evaluate(() => {
    const { stage, heroes } = window.redline;
    const head = (id: string) => {
      const mesh = stage.units.get(id)!.actor.root.getObjectByName('head')!;
      return stage.project(mesh.getWorldPosition(mesh.position.clone()));
    };
    const a = head('grukka'), b = head(heroes[0]!.id);
    return Math.abs(a.x - b.x) > 45 && document.elementFromPoint(a.x, a.y) === stage.renderer.domElement;
  });
  await expect.poll(clear).toBe(true);
  await reach(page, '.marker:has-text("Osric Vell")');
  const talk = page.locator('.dialogue:visible');
  await expect(talk).toContainText(read ? 'Ede and Lisbet' : 'stairs');
  await talk.locator('.next').tap();
  await expect(talk).toContainText(read ? 'two seats' : 'all night');
  await reach(page, '.marker:has-text("Lie down")');
  await expect(talk).toContainText('Talk to a companion to cook together');
  await talk.locator('[data-choice=sleep]').tap();
  await reach(page, '.dialogue:has-text("boarded since") .next');
  const seats = read ? 'Sixteen seats' : 'Nineteen seats';
  await expect(talk).toContainText(seats);
  await expect(talk.locator('[data-choice=still]')).toContainText('fill the train');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText(seats);
  await talk.locator(read ? '[data-choice=still]' : '[data-choice=out]').tap();
  await expect(talk).toContainText(read ? 'Yes. You did.' : 'get off here');
  expect((await saved(page)).trail.entries.at(-1)).toEqual({ k: 'choose', id: read ? 'still' : 'out' });
});

test('at a full second camp the names stay near the right faces through a fold with large text', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding-2', tale(['fizzwick', 'brannoch', 'ilyrene', 'maren', 'pip', 'grukka'], w => {
    w.flag('vell-spared'); w.flag('bell-lodger'); w.flag('cooked-dumplings');
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.marker')).toHaveCount(12);
  for (const [width, height] of [[320, 480], [751, 390], [412, 570], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const misplaced = await page.evaluate(() => {
      const { stage } = window.redline;
      const buttons = [...document.querySelectorAll<HTMLElement>('.marker')];
      return [...stage.units].flatMap(([id, { actor }]) => {
        if (id === 'you') return [];
        const r = buttons.find(b => b.innerText.toLowerCase().includes(id))!.getBoundingClientRect();
        const head = actor.root.getObjectByName('head')!;
        const p = stage.project(head.getWorldPosition(head.position.clone()));
        const gap = Math.hypot(Math.max(0, r.left - p.x, p.x - r.right), Math.max(0, r.top - p.y, p.y - r.bottom));
        if (document.elementFromPoint(p.x, p.y)?.closest('.marker')) return [id + ' hidden'];
        return gap > (innerWidth <= 344 ? 100 : 70) ? [id + ' ' + Math.round(gap) + 'px'] : [];
      });
    });
    expect.soft(misplaced, String(width)).toEqual([]);
    expect.soft(await lost(page, '.stage-overlay'), String(width)).toEqual([]);
  }
});

for (const night of [1, 2]) test(`all ${night === 1 ? 'ten' : 'twelve'} camp destinations stay clear of the menu while folding and the exit shows where you are walking`, async ({ page }) => {
  test.setTimeout(110_000);
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, night === 1 ? 'siding' : 'siding-2', tale(['maren', 'brannoch', 'pip', 'grukka', 'fizzwick', 'ilyrene'], w => {
    w.flag('vell-spared');
    if (night === 2) { w.flag('bell-lodger'); w.flag('cooked-bread'); }
  }), 7, { pace: 1 });
  const talk = page.locator('.dialogue:visible');
  await talk.waitFor();
  while (await talk.count()) { await talk.locator('button').first().tap(); await page.waitForTimeout(80); }
  await expect(page.locator('.marker')).toHaveCount(night === 1 ? 10 : 12);
  for (const [width, height] of [[568, 320], [320, 470], [751, 390], [412, 570], [344, 610], [704, 850]] as const) {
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
    const covered = await page.evaluate(() => {
      const { stage } = window.redline;
      return [...stage.units].flatMap(([id, { actor }]) => {
        const head = actor.root.getObjectByName('head')!;
        const p = stage.project(head.localToWorld(head.position.clone().set(0, 0.35, 0.4)));
        const label = document.elementFromPoint(p.x, p.y)?.closest('.marker');
        return label ? [`${label.textContent} covers ${id}`] : [];
      });
    });
    expect.soft(covered, String(width)).toEqual([]);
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

test('a Shield spell survives Continue, then fades at the start of the caster’s next turn', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 3);
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 3,
    party: [{ build: PREMADES.find(b => b.id === 'ilyrene')!, at: { x: 3, y: 7 } }],
    foes: [{ id: 'zombie-shambler', at: { x: 19, y: 7 } }],
  }, [{ action: 'cast:shield:0' }]);
  expect(fight.e.get('ilyrene').effects.some(x => x.id === 'shield-spell')).toBe(true);
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.fights = { sandbox: f };
    localStorage.setItem(k, JSON.stringify(s));
  }, fight.save());
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  const ward = () => page.evaluate(() => !!window.redline.stage.units.get('ilyrene')?.actor.root.getObjectByName('glass-ward'));
  await expect.poll(ward).toBe(true);
  await page.locator('.end').tap();
  await expect.poll(() => page.evaluate(() => window.redline.battle?.e.round)).toBe(2);
  await expect.poll(ward).toBe(false);
});

test('Guard Ally survives a reload, asks the shield bearer and dents the right shield', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 3, { reactions: 'ask' });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 3,
    party: ['maren', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 4 + i, y: 7 } })),
    foes: [{ id: 'orc-scrapper', at: { x: 6, y: 7 } }],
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
  const shows = (name: string) => page.evaluate(key => !!window.redline.stage.units.get('maren')?.actor.root.getObjectByName(key), name);
  expect(await shows('guard-link')).toBe(true);
  await resume();
  await expect.poll(() => shows('guard-link')).toBe(true);
  await expect(guard).toHaveAccessibleName(/Guarding Pip/);
  await page.locator('.end').tap();
  const block = page.getByRole('button', { name: /Use Guard Ally/ });
  await expect(block).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(/Block 5 of 6 damage to Pip/)).toBeVisible();
  await block.tap();
  await expect.poll(() => page.evaluate(() => window.redline.battle?.e.get('maren').shield?.hp)).toBe(19);
  await expect.poll(() => shows('dented-shield')).toBe(true);
  expect(await shows('guard-link')).toBe(false);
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
  test('browse without paying, resume at the taxi and buy exactly one personal keepsake', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'siding', tale(['pip'], w => w.earn(46)));
    await reach(page, '.marker:has-text("horseless")');
    await expect(page.locator('.dialogue')).toContainText('50 silver per passenger');
    await expect.poll(() => page.evaluate(() => {
      const stage = window.redline.stage, meter = stage.world.getObjectByName('taxi-meter')!;
      const p = stage.project(meter.getWorldPosition(meter.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName;
    })).toBe('CANVAS');
    await page.locator('.open-pack').tap();
    await page.locator('.pack-views').getByText('Story').tap();
    await expect(page.locator('.story-items')).toContainText('One ticket covers the whole crew');
    await page.locator('.pack [data-back]').tap();
    await reach(page, '[data-choice=pay]');
    await reach(page, '[data-choice=back]');
    await expect(page.locator('[data-choice=pay]')).toContainText('46');
    await reach(page, '[data-choice=pay]');
    await reach(page, '.dialogue:has-text("back door") .next');
    await expect(page.locator('[data-choice=vest]')).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.locator('[data-choice=vest]').tap();
    await page.locator('.marker:visible').first().waitFor();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.locator('.marker:visible').first().waitFor();
    await page.locator('.open-pack').tap();
    await expect(page.locator('.pack .head')).toContainText('21 silver');
    await page.locator('.pack-views').getByText('Equipped').tap();
    await expect(page.locator('.pack-items .pack-info')).toHaveCount(1);
    await expect(page.locator('.pack-items')).toContainText('Safety Vest');
    await expect(page.locator('.pack-items')).toContainText('Taxi');
    await expect(page.locator('.pack-items')).toContainText('Always active');
    await expect(page.locator('.pack-items')).toContainText('0/2 shared');
    await page.locator('.pack [data-back]').tap();
    await page.locator('.marker:has-text("Lie down")').tap();
    await expect(page.locator('.dialogue')).toBeVisible();
    const after = (await saved(page)).tale;
    expect(after.silver).toBe(21);
    expect(after.finds.you).toEqual(['vest']);
    expect(after.deeds.filter(s => s.includes('Safety Vest'))).toHaveLength(1);
  });

  test('lose a hand, try again and spend the winnings without leaving the cab', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'siding', tale(['maren', 'pip'], w => { w.earn(15); }));
    await reach(page, '.marker:has-text("horseless")');
    await expect(page.locator('[data-choice=meter]')).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      const p = window.redline.stage.screenOf({ x: 18, y: 5 });
      return document.elementFromPoint(p.x, p.y)?.tagName;
    })).toBe('CANVAS');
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
    expect(await worn(page)).toContain('you/reins/chest');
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
    const visibleSet = page.evaluate(() => new Promise<boolean>(resolve => {
      const fx = window.redline.stage.effects.root;
      function observe() {
        if (!fx.getObjectByName('spell-fire')) return;
        fx.removeEventListener('childadded', observe);
        const bar = document.querySelector('.bar:has(.performing)');
        resolve(!!bar && getComputedStyle(bar).backgroundColor === 'rgba(0, 0, 0, 0)');
      }
      fx.addEventListener('childadded', observe);
    }));
    await page.locator('.tip .go').tap();
    expect(await visibleSet).toBe(true);
    await expect.poll(burning).toBe(true);
    await page.locator('.end:visible').waitFor();
    await resume();
    expect(await burning()).toBe(true);
    expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('oil-flames')?.visible)).toBe(true);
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

test('Platform Zero shows the matching rider, double and torn tickets before returning the party to formation', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await open(page, 72, { reduceMotion: true, largeText: true });
  const run = board([PREMADES[3]!, ...PREMADES.slice(0, 3)], 9, null, false, 'easy');
  run.cleared = 2;
  run.aboard = null;
  await page.evaluate(run => {
    const k = 'redline.save.v1';
    localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), run }));
  }, run);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  await page.getByRole('button', { name: /^Platform Zero/ }).tap();
  const next = page.getByRole('button', { name: 'Continue' });
  await expect(page.locator('.dialogue')).toContainText('reflection');
  const pair = (ticket: boolean) => page.evaluate(({ ticket, hero }) => {
    const { stage } = window.redline;
    const faces: number[] = [];
    if (!stage.world.getObjectByName('sliding-glass')) return false;
    for (const id of [hero, 'foe-0']) {
      const actor = stage.units.get(id)!.actor;
      const head = actor.root.getObjectByName('head')!;
      const face = stage.project(head.localToWorld(head.position.clone().set(0, 0.4, 0.47)));
      const front = head.getWorldDirection(head.position.clone());
      if (!actor.root.visible || front.x + front.z < 0.45 || document.elementFromPoint(face.x, face.y)?.tagName !== 'CANVAS') return false;
      const feet = stage.project(actor.root.position.clone());
      if (feet.y > document.querySelector('.dialogue')!.getBoundingClientRect().top - 3) return false;
      faces.push(face.x);
      const stub = actor.root.getObjectByName('two-trains');
      if (ticket !== !!stub?.visible) return false;
      if (ticket && stub) {
        const paper = stub.getWorldPosition(head.position.clone());
        const hand = actor.grip(id === hero ? 'off' : 'main')!.getWorldPosition(head.position.clone());
        const at = stage.project(paper.clone());
        if (paper.distanceTo(hand) > 0.38 || document.elementFromPoint(at.x, at.y)?.tagName !== 'CANVAS') return false;
      }
    }
    return faces[1]! - faces[0]! > 45;
  }, { ticket, hero: run.riders[0]!.build.id });
  await expect.poll(() => pair(false)).toBe(true);
  await next.tap();
  await expect.poll(() => pair(true)).toBe(true);
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('The other Ilyrene Vash');
  for (const [width, height] of [[344, 570], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => pair(true)).toBe(true);
  }
  await next.tap();
  await expect(page.locator('.end:visible')).toBeEnabled();
  await expect.poll(() => page.evaluate(() => {
    const { stage, battle } = window.redline;
    if (stage.world.getObjectByName('sliding-glass') || stage.world.getObjectByName('two-trains')) return false;
    return stage.units.size === 8 && [...stage.units].every(([id, { actor }]) => {
      const { x, y } = battle!.e.get(id).pos;
      return actor.root.visible && actor.root.position.x === 2 * x + 1 && actor.root.position.z === 2 * y + 1;
    });
  })).toBe(true);
});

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
  await expect(page.locator('.speaker-name')).toHaveText('The other Maren Holt');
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
  const aboard = page.getByRole('button', { name: 'Back aboard' });
  for (const [width, height] of [[320, 480], [751, 390], [704, 850], [412, 570]] as const) {
    await page.setViewportSize({ width, height });
    await expect(aboard).toBeInViewport({ ratio: 1 });
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const panel = document.querySelector('.modal .panel')!;
      const view = document.querySelector('.modal .cutaway')?.getBoundingClientRect();
      const report = panel.querySelector('.recap')!;
      if (!view || view.width < 220 || view.height < 125 || report.scrollWidth > report.clientWidth + 1) return false;
      for (const th of report.querySelectorAll('thead th')) {
        const range = document.createRange();
        range.selectNodeContents(th);
        if (range.getClientRects().length > th.textContent!.split(' ').length) return false;
      }
      const stub = stage.units.get('maren')!.actor.root.getObjectByName('two-trains');
      if (!stub?.visible) return false;
      return [stub, ...['maren', 'foe-0'].map(id => stage.units.get(id)!.actor.root.getObjectByName('head')!)].every(node => {
        const p = stage.project(node.getWorldPosition(node.position.clone()));
        return p.x > view.left && p.x < view.right && p.y > view.top && p.y < view.bottom;
      });
    })).toBe(true);
  }
  await page.locator('.recap summary').tap();
  await expect(page.locator('.recap .fight-report')).toHaveAttribute('open', '');
  await expect(aboard).toBeInViewport({ ratio: 1 });
  await aboard.tap();
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('sliding-glass'))).toBe(false);
  await expect(page.locator('.find')).toContainText('Half a Ticket');
  await page.getByRole('button', { name: 'Take it' }).tap();
  await expect(page.locator('.find')).toHaveCount(0);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run);
  expect(state).toMatchObject({ other: 'Maren Holt', cleared: 3, signatures: [1], found: null, riders: [{ boons: ['half-ticket'] }] });
  await expect(ticket).toHaveCount(0);
});

test('winning Platform Zero by force leaves the ticket underfoot and the other seat empty', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await open(page, 7, { largeText: true, reduceMotion: true, lessons: false });
  const run = board([PREMADES[0]!], 9, null, false, 'easy');
  run.cleared = 2;
  run.aboard = null;
  run.at = 2;
  const { foes } = lineup(departures(run)[2]!);
  const t = new Timeline({ scene: 'glass', time: 'night', seed: 1, challenge: 'easy',
    party: [{ ...run.riders[0]!, at: { x: 6, y: 6 } }],
    foes: [{ ...foes[0]!, hp: 1, at: { x: 7, y: 6 } }] });
  await page.evaluate(({ run, fight }) => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run, fights: { run: fight } }));
  }, { run, fight: t.save() });
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  await page.locator('.acts [data-action^="strike:main:"]').first().tap();
  await page.getByRole('button', { name: 'The other Maren Holt', exact: true }).tap();
  await page.locator('.tip .go').tap();
  await expect(page.locator('.modal')).toContainText('empty seats');
  await expect(page.locator('.stage-overlay .bubble')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const hero = stage.units.get('maren')!.actor.root;
    const ticket = hero.getObjectByName('two-trains');
    if (!ticket || stage.units.get('foe-0')!.actor.root.visible) return false;
    const stub = ticket.getWorldPosition(ticket.position.clone()), p = stage.project(stub.clone());
    const cut = document.querySelector('.cutaway')!.getBoundingClientRect();
    return stub.y < 0.12 && stub.distanceTo(hero.position) < 0.85 &&
      p.y < cut.bottom && p.x > cut.left && p.x < cut.right;
  })).toBe(true);
  await page.getByRole('button', { name: 'Back aboard' }).tap();
  await expect(page.locator('.find')).toContainText('Half a Ticket');
});

test('Make Room changes places without crossing through the other cook and stays spent after a fold', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await open(page, 7, { lessons: false, pace: 1 });
  const a = { x: 4, y: 5 }, b = { x: 6, y: 5 };
  const t = new Timeline({ scene: 'mall', time: 'day', seed: 57,
    party: [
      { build: PREMADES.find(h => h.id === 'maren')!, at: a, cookWith: 'brannoch' },
      { build: PREMADES.find(h => h.id === 'brannoch')!, at: b, cookWith: 'maren' },
    ], foes: [{ id: 'giant-rat', at: { x: 15, y: 5 } }] });
  while ('event' in t.step) t.proceed();
  const partner = t.e.active!.id === 'maren' ? 'Brannoch' : 'Maren';
  await page.evaluate(fight => {
    const k = 'redline.save.v1';
    localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), fights: { sandbox: fight } }));
  }, t.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await page.getByRole('tab', { name: 'Move' }).tap();
  };
  const action = page.locator('[data-action=make-room]');
  const move = page.getByRole('tab', { name: 'Move' });
  await resume();
  await expect(move).toHaveAttribute('title', 'Make Room');
  await expect(action).toHaveClass(/suggested/);
  await expect(action).toBeVisible();
  await page.setViewportSize({ width: 320, height: 480 });
  await page.getByRole('tab', { name: 'Attack' }).tap();
  await expect(move.locator('.cue')).toBeInViewport({ ratio: .99 });
  await move.tap();
  await expect(action).toBeInViewport({ ratio: .99 });
  await page.setViewportSize({ width: 704, height: 850 });
  await action.tap();
  await page.locator('.party-rail .hero', { hasText: partner }).tap();
  await expect(page.locator('.tip')).toContainText('Trade squares');
  const pass = page.evaluate(() => new Promise<number>(resolve => {
    const { stage } = window.redline;
    let closest = Infinity;
    const track = () => {
      const a = stage.middle('maren'), b = stage.middle('brannoch');
      closest = Math.min(closest, a.setY(0).distanceTo(b.setY(0)));
      if (a.x > b.x) resolve(closest);
      else requestAnimationFrame(track);
    };
    track();
  }));
  await page.locator('.tip .go').tap();
  expect(await pass).toBeGreaterThan(1.35);
  await expect(action).toHaveAttribute('aria-disabled', 'true');
  await page.setViewportSize({ width: 344, height: 545 });
  await resume();
  await expect(action).toHaveAttribute('aria-disabled', 'true');
  await expect(move.locator('.cue')).toHaveCount(0);
  await page.locator('.party-rail .hero', { hasText: partner }).tap();
  await expect(page.locator('.dossier .teamwork')).toContainText('Used this fight');
  const after = await page.evaluate(() => window.redline.battle!.e.creatures.filter(c => c.side === 'party').map(c => [c.pos, c.used.has('make-room')]));
  expect(after).toEqual([[b, true], [a, true]]);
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
      const exchange = page.evaluate(() => new Promise<number>(resolve => {
        const { stage } = window.redline;
        let closest = Infinity;
        const track = () => {
          const a = stage.middle('maren'), b = stage.middle('foe-0');
          closest = Math.min(closest, a.setY(0).distanceTo(b.setY(0)));
          if (a.x > b.x) resolve(closest);
          else requestAnimationFrame(track);
        };
        track();
      }));
      await page.locator('.tip .go').tap();
      expect(await exchange).toBeCloseTo(6);
    }
    await expect(action).toHaveAttribute('aria-disabled', 'true');
    expect(await positions()).toEqual([b, a]);
  }
});

test('off-screen foe names stay put when enemies line up on the same edge', async ({ page }) => {
  await page.setViewportSize({ width: 1266, height: 940 });
  await startFight(page);
  const samples = await page.evaluate(async () => {
    const { stage, battle } = window.redline, e = battle!.e;
    // Two squares along the same isometric diagonal project to the same height.
    const foes = e.enemies(e.active!);
    stage.setInsets({ left: 0, right: 0, top: 0, bottom: 0 });
    stage.hideRing(e.active!.id);
    for (const foe of foes.slice(2)) stage.hideRing(foe.id);
    const labels = foes.slice(0, 2).map((foe, i) => {
      stage.place(foe.id, { x: 15 + i, y: 5 - i });
      return stage.units.get(foe.id)!.pointer;
    });
    stage.look({ x: 4, y: 16 }, true);
    await new Promise(r => setTimeout(r, 1100));
    const frames: number[][] = [];
    for (let i = 0; i < 32; i++) {
      // The last fraction of a pixel of camera travel must not swap the nearest free slots.
      stage.look({ x: 4 + i * 0.0005, y: 16 }, true);
      await new Promise(requestAnimationFrame);
      frames.push(labels.map(label => label.getBoundingClientRect().top));
    }
    return frames.slice(2);
  });
  expect(samples[0]).toHaveLength(2);
  for (const [a, b] of samples) {
    expect(Math.min(a!, b!)).toBeGreaterThan(0);
    expect(Math.abs(a! - b!)).toBeGreaterThanOrEqual(44);
  }
  for (const i of [0, 1]) {
    const positions = samples.map(frame => frame[i]!);
    expect(Math.max(...positions) - Math.min(...positions)).toBeLessThanOrEqual(1);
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
    w.flag('cooked-stew');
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
  await expect(bench.locator('.cook-pair')).toContainText('Bring Grukka and Pip');
  await expect(bench.locator('.cook-pair')).toBeInViewport({ ratio: 1 });
  await expect(lesson('grukka')).toHaveCount(0);
  await expect(lesson('maren')).toHaveCount(0);
  await who('maren').tap();
  await who('pip').tap();
  await expect(lesson('pip').locator('svg[data-move=pip]')).toBeVisible();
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
  await expect(bench.locator('.cook-pair')).toContainText('Make Room under Move');
  await lesson('maren').tap();
  await page.setViewportSize({ width: 320, height: 480 });
  await expect(bench.locator('.row .learned')).toHaveText('Borrowed · Hold the Gate');
  await expect(bench.locator('.row .lineup')).toBeInViewport({ ratio: 1 });
  await expect(bench.locator('.row .learned')).toBeInViewport({ ratio: 1 });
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
  await expect(page.locator('.story-so-far .cook-pair')).toContainText('Make Room under Move');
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
  await expect(learned.locator('svg[data-move=maren]')).toBeVisible();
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
  expect(await page.evaluate(() => window.redline.battle!.e.creatures.filter(c => c.cookWith).map(c => [c.id, c.cookWith]).sort()))
    .toEqual([['grukka', 'pip'], ['pip', 'grukka']]);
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

  async function visit(page: Page, id: End = 'dark') {
    await openStory(page, 'siding-2', tale([], w => {
      w.tale.letter = { id, to: 'Fran' };
      w.tale.level = 2;
      w.flag('radio-invited');
    }), 32, { largeText: true, reduceMotion: true, challenge: 'easy' });
    await tapThrough(page, '.marker:has-text("Lie down")');
    await tapThrough(page, '[data-choice=no]');
    await tapThrough(page, '.bench .primary');
    await expect(page.locator('.dialogue')).toContainText('Back at the taxi');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const radio = stage.world.getObjectByName('taxi-radio');
      if (!radio?.visible) return false;
      const p = stage.project(radio.position.clone());
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    })).toBe(true);
    await tapThrough(page, '.marker:has-text("Open microphone")');
    expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('on-air')?.visible)).toBe(true);
    await expect(page.locator('[data-choice=match]')).toHaveCount(0);
    await expect(page.locator('.speaker-name')).toHaveText('Lou Finch');
    await expect(page.locator('.speaker-name')).toBeInViewport();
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

  test('the phone, dispatch case and mixing desk in Studio B all work by touch', async ({ page }) => {
    await visit(page);
    await page.locator('[data-choice=listen]').tap();
    await tapFind(page, 'payphone', 2.5);
    await expect(page.locator('.dialogue')).toContainText('Two short flashes');
    await page.locator('.dialogue .next').tap();
    await tapFind(page, 'dispatch-case', 1.5);
    await expect(page.locator('.dialogue')).toContainText('take the steps');
    await page.locator('.dialogue .next').tap();
    await page.setViewportSize({ width: 704, height: 850 });
    await tapFind(page, 'mixing-desk', 1.4);
    await expect(page.locator('[data-choice=match]')).toBeVisible();
  });

  test('read both clues, resume at the microphone, recover from a wrong answer and promise a hand', async ({ page }) => {
    await visit(page);
    await page.locator('[data-choice=listen]').tap();
    await expect(page.locator('.marker')).toHaveCount(3);
    expect(await lost(page, '.stage-overlay')).toEqual([]);
    await tapThrough(page, '.marker:has-text("Blue telephone")');
    await expect(page.locator('.dialogue')).toContainText('Two short flashes');
    await expect(page.locator('.dialogue h2')).toContainText('on the phone');
    await expect(page.locator('.speaker-name')).toHaveCount(0);
    await tapThrough(page, '.marker:has-text("Dispatch case")');
    await expect(page.locator('.dialogue')).toContainText('take the steps');
    await tapThrough(page, '.marker:has-text("Open microphone")');
    await page.locator('[data-choice=listen]').tap();
    await expect(page.locator('.marker')).toHaveCount(3);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.marker:has-text("Dispatch case")')).toBeVisible();
    await tapThrough(page, '.marker:has-text("Blue telephone")');
    await expect(page.locator('.dialogue')).toContainText('Two short flashes');
    await tapThrough(page, '.marker:has-text("Open microphone")');
    await page.locator('[data-choice=match]').tap();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.getByRole('button', { name: 'The story so far' }).tap();
    const log = page.getByRole('region', { name: 'Below the Dial' });
    await expect(log).toContainText('Two short flashes');
    await expect(log).toContainText('take the steps');
    await page.getByRole('button', { name: 'Close', exact: true }).tap();
    await page.locator('[data-choice=guess-0]').tap();
    await tapThrough(page, '.marker:has-text("Open microphone")');
    await page.locator('[data-choice=match]').tap();
    await page.locator('[data-choice=answer]').tap();
    await tapThrough(page, '.dialogue:has-text("when you come to those doors") .next');
    await expect.poll(async () => (await saved(page)).tale.flags).toContain('radio-air');
  });

  test('Lou and her name both fit between the story controls and a long choice', async ({ page }) => {
    await visit(page);
    for (const [width, height] of [[412, 570], [751, 390], [344, 882]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.evaluate(() => {
        const { stage } = window.redline;
        const actor = stage.units.get('extra-0')!.actor;
        const head = stage.project(actor.root.position.clone().setY(actor.height));
        const name = document.querySelector('.speaker-name')!.getBoundingClientRect();
        const panel = document.querySelector('.dialogue')!.getBoundingClientRect();
        return name.bottom < head.y && head.y < panel.top &&
          [name.left + 4, name.right - 4].every(x => document.elementFromPoint(x, name.top + name.height / 2)?.tagName === 'CANVAS');
      })).toBe(true);
    }
  });

  for (const [id, caller, clue, answer] of [
    ['open', 'Dot, the girl with the crayons', 'lost a glove holding the door for me', 'Fox.'],
    ['dean', 'Sela, home from school', 'professor went looking for a book', 'The green guide.'],
    ['forward', 'Nell, Room 7', 'the person who brought him back', 'The side of the pencil.'],
  ] as const) test(`a letter brings back the right caller and clue — ${caller}`, async ({ page }) => {
    await visit(page, id);
    await page.locator('[data-choice=private]').tap();
    await expect(page.locator('.dialogue h2')).toHaveText(caller + ' · on the phone');
    await expect(page.locator('.dialogue')).toContainText(clue);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText(answer);
  });

  test('recognize Dot at the Fox drawer and read back her call without revealing her next line', async ({ page }) => {
    await visit(page, 'open');
    const story = page.getByRole('button', { name: 'The story so far' });
    const recap = page.locator('.story-so-far');
    const earlier = recap.getByRole('button', { name: 'Earlier lines' });
    await page.locator('[data-choice=private]').tap();
    await expect(page.locator('.dialogue h2')).toContainText('on the phone');
    await story.tap();
    await expect(recap.locator('.last-line .face')).toHaveCount(0);
    await expect(earlier).toHaveCount(0);
    await recap.locator('[data-back]').tap();
    await tapThrough(page, '[data-choice=investigate]');
    await tapThrough(page, '.marker:has-text("Fox drawer")');
    await expect(page.locator('.dialogue')).toContainText('Under F');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.setViewportSize({ width: 344, height: 545 });
    await tapThrough(page, '.dialogue:has-text("Under F") .next');
    await expect(page.locator('.speaker-name')).toHaveText('Dot');
    await story.tap();
    await expect(recap.locator('.last-line .face')).toBeVisible();
    await earlier.tap();
    const log = recap.locator('.chapter-log');
    await expect(log.getByLabel('Show dialogue')).toHaveValue('Dot');
    await expect(log.locator('li').first()).toBeFocused();
    await expect(log.locator('li .byline').first()).toBeInViewport({ ratio: 1 });
    await expect(log.locator('li')).toHaveCount(2);
    await expect(log.locator('ol')).toContainText('lost a glove holding the door for me');
    await expect(log.locator('ol')).not.toContainText('Lou Finch');
    await expect(recap).not.toContainText('That’s my friend’s hand');
    await page.setViewportSize({ width: 751, height: 390 });
    await log.getByLabel('Show dialogue').selectOption('all');
    await expect(log.locator('ol')).toContainText('Lou Finch');
    await log.getByRole('searchbox').fill('studio');
    await earlier.tap();
    await expect(log.getByRole('searchbox')).toHaveValue('');
    await expect(log.locator('li .byline').first()).toBeInViewport({ ratio: 1 });
    await expect(log.locator('li')).toHaveCount(2);
    await recap.locator('[data-back]').tap();
    await expect(page.locator('.dialogue')).toContainText('I know your voice');
  });

  test('a private call still introduces the caller and gives a keepsake', async ({ page }) => {
    await visit(page);
    await page.locator('[data-choice=private]').tap();
    await expect(page.locator('.dialogue')).toContainText('Vic, maintenance');
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('Take the steps.');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('PRIVATE');
    expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('on-air')?.visible)).toBe(false);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('breakfast');
    await tapThrough(page, '.dialogue:has-text("hear trouble") .next');
    await expect.poll(async () => (await saved(page)).tale.flags).toContain('radio-line');
    const { tale: end } = await saved(page);
    expect(end.finds[end.you.id]).toContain('earpiece');
    expect(await worn(page)).toContain('you/earpiece/head');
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

test.describe('named finds at Union Station', () => {
  test.use({ viewport: { width: 412, height: 570 } });
  for (const [seed, id, name, gift, answer] of [
    [15, 'vest', 'Della Moss', 'Della’s Thermos', 'return'],
    [1, 'maul', 'Frank Calder', 'Frank’s Spare Coil', 'keep'],
    [3, 'token', 'Cleo Park', 'Cleo’s Compass', 'return'],
  ] as const) {
    test(`${name} recognizes the tag and remembers the ${answer} choice`, async ({ page }) => {
      await open(page, 7, { largeText: true });
      const run = board(PREMADES.slice(0, 4), seed);
      const resume = async (ride?: typeof run) => {
        if (ride) await page.evaluate(run => {
          const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
          localStorage.setItem(key, JSON.stringify({ ...save, run }));
        }, ride);
        await page.reload();
        await page.getByRole('button', { name: /^Last Train/ }).tap();
      };
      await resume(run);
      const tagged = page.locator('.claim', { has: page.locator('.name-tag') });
      await expect(tagged).toHaveAttribute('data-choice', id);
      await expect(tagged).toContainText(name);
      await tagged.tap();
      await page.locator('.seat button:enabled').first().tap();
      await expect(page.locator('.claim-note')).toContainText('Union Station');
      const underway: typeof run = await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run);
      for (let i = 0; i < 2; i++) {
        underway.at = 0;
        clear(underway, underway.riders.map(rider));
        underway.aboard = null;
      }
      await resume(underway);
      const offer = page.locator('.exchange');
      await expect(offer).toContainText(name);
      await expect(offer).toContainText(gift);
      if (id === 'vest') await expect(offer).toContainText('27/27 → 21/21 HP');
      await expect(offer.locator('.find-art')).toHaveCount(2);
      const tickets = await page.locator('.tickets button').allTextContents();
      expect(tickets).toHaveLength(3);
      for (const width of [412, 751]) {
        await page.setViewportSize({ width, height: width === 412 ? 570 : 390 });
        expect(await offer.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      }
      await page.locator('[data-claim=' + answer + ']').tap();
      const status = offer.getByRole('status');
      await expect(status).toContainText(answer === 'return' ? gift : 'kept');
      const message = await status.innerText();
      await resume();
      await expect(status).toHaveText(message);
      await expect(offer.locator('button')).toHaveCount(0);
      await expect(page.locator('.tickets button')).toHaveText(tickets);
      await page.getByRole('button', { name: 'Give up' }).tap();
      await page.locator('[data-answer=go]').tap();
      await page.getByRole('button', { name: /^Last Train/ }).tap();
      await expect(page.locator('.logbook .souvenir')).toContainText(name);
      await page.locator('[data-rebook="0"]').tap();
      await expect(tagged).toHaveAttribute('data-choice', id);
      await expect(page.locator('.exchange')).toHaveCount(0);
    });
  }
});

test.describe('travelling companions', () => {
  test.use({ viewport: { width: 412, height: 570 } });

  test('a supper conversation previews full pockets and reports the actual recovery once', async ({ page }) => {
    const run = board(PREMADES.slice(0, 4), 812);
    invite(run, 'supper');
    run.at = 0;
    clear(run, run.riders.map(rider));
    run.riders.forEach(r => { r.state.heroPoints = 3; });
    run.riders[1]!.state.hp! -= 2;
    await open(page);
    await page.evaluate(run => {
      const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...save, run }));
    }, run);
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /^Last Train/ }).tap();
    };
    await resume();
    await expect(page.locator('[data-choice=left]')).toContainText('Everyone already has 3 Hero Points');
    await expect(page.locator('[data-choice=right]')).toContainText('Pip Underlark recovers 2 HP');
    await page.locator('[data-choice=right]').tap();
    const gains = page.locator('.passage .gains');
    await expect(gains).toHaveText('Pip Underlark recovered 2 HP.');
    await resume();
    await expect(gains).toHaveText('Pip Underlark recovered 2 HP.');
    await page.getByRole('button', { name: 'Carry on' }).tap();
    await expect(page.locator('.seatmate')).toContainText('1 of 3 conversations');
  });

  for (const [id, name] of [['pigeon', 'Ida and Sixpence'], ['corner', 'Mae Quick'], ['supper', 'Tomas Vale'], ['nightshift', 'Rosa Peña']]) {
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

  for (const [width, height] of [[412, 570], [751, 390]] as const) {
    test(`a finished ride opens a second story and remembers the first one at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, 273, { largeText: true });
      const original = board(PREMADES.slice(0, 4), 87);
      invite(original, 'supper');
      for (let stop = 0; stop < 6; stop++) {
        original.at = 0;
        clear(original, original.riders.map(rider));
        if (original.found) give(original, null);
        if (original.aboard) {
          settlePassage(original, 'right');
          original.aboard = null;
          if (original.found) give(original, 0);
        }
      }
      const resume = async () => {
        await page.reload();
        await page.getByRole('button', { name: /^Last Train/ }).tap();
      };
      await page.evaluate(ride => {
        const k = 'redline.save.v1';
        localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), rides: [ride] }));
      }, entry(original, '2026-12-25'));
      await resume();
      await page.getByRole('button', { name: 'Tonight’s train' }).tap();
      await page.locator('.companions summary').tap();
      await expect(page.locator('[data-sequel]')).toHaveCount(0);
      await page.getByRole('button', { name: 'Any train' }).tap();
      await page.locator('.companions summary').tap();
      const next = page.locator('[data-sequel=supper]');
      await expect(next).toContainText('A Table for One');
      await expect(page.locator('[data-card=supper]')).toContainText('extra stop for seconds');
      await next.tap();
      await resume();
      await expect(page.locator('.seatmate')).toContainText('A Table for One');
      const run: typeof original = await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run);
      expect(run.passenger?.previous).toEqual([1, 1, 1]);
      for (let stop = 0; stop < 3; stop++) {
        run.at = 0;
        clear(run, run.riders.map(rider));
        if (run.found) give(run, null);
        if (!stop) { settlePassage(run, 'left'); run.aboard = null; }
      }
      await page.evaluate(run => {
        const k = 'redline.save.v1';
        localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), run }));
      }, run);
      await resume();
      await expect(page.locator('.map [aria-current]')).toHaveText('Union Station');
      await page.locator('.passage .conversation-book summary').tap();
      await expect(page.locator('.conversation-book')).toContainText('sunrise');
      await page.locator('[data-choice=right]').tap();
      await expect(page.locator('.gains')).toContainText('Everyone received 1 potion');
      await resume();
      await expect(page.locator('.told')).toContainText('coffee cups');
      await page.getByRole('button', { name: 'Carry on' }).tap();
      await expect(page.locator('.map [aria-current]')).toHaveText('Rhode Island Avenue');
      await page.locator('.seatmate .conversation-book summary').tap();
      await expect(page.locator('.conversation-book')).toContainText('Union Station');
      await expect(page.locator('.conversation-book')).toContainText('coffee cups');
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
    await expect(page.locator('.map [aria-current]')).toHaveText('Union Station');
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

  test('lend an action over the radio and keep the pending call through a reload', async ({ page }) => {
    await open(page, 7, { lessons: false });
    const t = new Timeline({
      scene: 'metro', time: 'night', seed: 1,
      party: ['grukka', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 3 + i, y: 7 }, boons: i ? [] : ['radio'] })),
      foes: [{ id: 'wolf', at: { x: 21, y: 7 } }],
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
    const radio = page.locator('[data-action=call-ahead]');
    await radio.tap();
    await page.locator('.party-rail .hero', { hasText: 'Pip' }).tap();
    await expect(page.locator('.tip')).toContainText('+1 action next turn');
    await page.locator('.tip .go').tap();
    await expect(radio).toHaveAttribute('aria-disabled', 'true');
    await resume();
    await expect(radio).toHaveAttribute('aria-disabled', 'true');
    const turn = () => page.evaluate(() => {
      const e = window.redline.battle!.e;
      return { active: e.active?.id, actions: e.active?.turn.actions, waiting: e.get('pip').effects.some(x => x.id === 'encore') };
    });
    expect(await turn()).toEqual({ active: 'grukka', actions: 2, waiting: true });
    await page.locator('.end:visible').tap();
    await expect.poll(turn).toEqual({ active: 'pip', actions: 4, waiting: false });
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
    // On the first restore the Motorman finishes his turn before the action bar appears.
    await expect(page.locator('.whose')).toContainText('Brannoch', { timeout: 15_000 });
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
  const warning = await page.evaluate(() => {
    const lane = window.redline.stage.world.getObjectByName('express-warning') as import('three').Mesh<import('three').PlaneGeometry, import('three').MeshBasicMaterial>;
    return { visible: lane.visible, paint: !!lane.material.map, opacity: lane.material.opacity, start: lane.position.z - lane.scale.z / 2 };
  });
  expect(warning).toMatchObject({ visible: true, paint: true, start: 16 });
  expect(warning.opacity).toBeLessThan(1);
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
  test('a forgotten partner keeps their half of the sign and Nell gets her opponent back', async ({ page }) => {
    const start = tale(['maren', 'brannoch', 'pip'], w => {
      for (const key of ['minute-returned', 'night-mail', 'sent-knight', 'hands', 'bell-partner', 'bell-paid', 'bell-front', 'voice-home']) w.flag(key);
      w.tale.letter = { id: 'open', to: 'Fran' };
      w.flag('radio-air');
      for (const m of w.mates) w.regard(m, 4);
    });
    await openStory(page, 'doors', start);
    await reach(page, '[data-choice=forward]');
    await reach(page, '[data-choice=post]');
    await reach(page, '.dialogue:has-text("Doors opening") .next');
    await reach(page, '.dialogue:has-text("They say it back") .next');
    await reach(page, '.dialogue:has-text("The pigeon found you anyway") .next');
    await expect(page.locator('.dialogue h2')).toHaveText('Dot, the girl with the crayons · in the reply');
    await reach(page, '.dialogue:has-text("The sign on Bell Street") .next');
    await expect(page.locator('.dialogue')).toContainText('I gave them the bigger half');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.locator('.dialogue:has-text("The sign on Bell Street") .next').tap();
    await expect(page.locator('.dialogue')).toContainText('I gave them the bigger half');
    await reach(page, '.dialogue:has-text("Across the board her father") .next');
  });

  test('tap the trunk lid, resume inside it and carry the Bell Street key back to camp', async ({ page }) => {
    await openStory(page, 'siding', tale(['pip', 'brannoch', 'grukka', 'maren']));
    await page.locator('.dialogue:has-text("brazier") .next').tap();
    await expect(page.locator('.marker:has-text("Your trunk")')).toBeVisible();
    await settled(page, { x: 3, y: 10 });
    const tap = await page.evaluate(() => {
      const { stage } = window.redline;
      const lid = stage.world.getObjectByName('chest_lid')!;
      return stage.project(lid.localToWorld(lid.position.clone().set(0, 0.18, 0.52)));
    });
    await page.touchscreen.tap(tap.x, tap.y);
    const lid = () => page.evaluate(() => window.redline.stage.world.getObjectByName('chest_lid')!.rotation.x);
    await expect(page.locator('.dialogue')).toContainText('brass key');
    expect(await lid()).toBeLessThan(-1);
    const lining = () => page.evaluate(() => {
      const lid = window.redline.stage.world.getObjectByName('chest_lid')!;
      return ['bakery-print', 'bess-note'].map(name => lid.getObjectByName(name)?.visible);
    });
    expect(await lining()).toEqual([true, false]);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('brass key');
    expect(await lid()).toBeLessThan(-1);
    expect(await lining()).toEqual([true, false]);
    await reach(page, '[data-choice=lodger]');
    await expect.poll(lining).toEqual([true, true]);
    await reach(page, '.dialogue:has-text("thumbprint") .next');
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    expect(await lid()).toBe(0);
    await page.getByRole('button', { name: 'Pack', exact: true }).tap();
    await expect(page.locator('.pack-items')).toContainText('Bell Street key');
    await expect(page.locator('.pack-items')).toContainText('small bed');
    expect((await saved(page)).tale.silver).toBe(0);
  });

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
      await expect(page.locator('.dialogue')).toContainText('Both halves have teeth');
      expect(await page.evaluate(() => ['bess-note', 'bakery-key', 'spare-key'].every(name => window.redline.stage.world.getObjectByName(name)?.visible))).toBe(true);
      await reach(page, '[data-choice=' + door + ']');
      await reach(page, '.marker:has-text("Lie down")');
      await expect(page.locator('[data-choice=sleep]')).toBeVisible();
      expect((await saved(page)).tale.finds.you).toEqual([door + '-key']);
      expect(await worn(page)).toEqual(['you/' + door + '-key/chest']);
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
      if (await next.count()) {
        await expect(page.locator('.speaker-name')).toHaveText('The Motorman');
        await expect.poll(() => driverInView(page)).toBe(true);
        expect(await page.evaluate(() => [...window.redline.stage.units.values()].some(u => u.ring.visible))).toBe(false);
        await next.tap();
      } else await end.tap();
    }
    throw new Error('The driver never reached the rider');
  }
  await lose();
  const modal = page.locator('.modal');
  await expect(modal).toContainText('Off the train at Fort Totten');
  await expect(modal).toContainText('Sixpence');
  const report = modal.locator('.fight-report');
  await report.locator('summary').tap();
  await expect(report.locator('.loss')).toContainText('1 HP');
  await expect(report.locator('.loss')).toBeInViewport();
  const details = await report.innerText();
  await report.locator('summary').tap();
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
  await report.locator('summary').tap();
  expect(await report.innerText()).toBe(details);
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

test('Ilyrene catches the rider’s sleeve before the Conductor calls the stops, including on Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt', tale(['maren', 'brannoch', 'pip']), 7, { reduceMotion: true });
  const warning = page.locator('.dialogue:has-text("catches your sleeve")');
  const contact = () => page.evaluate(() => {
    const { stage, heroes } = window.redline;
    const lead = stage.units.get(heroes[0]!.id)!, elf = stage.units.get('ilyrene')!.actor;
    const bottom = document.querySelector('.dialogue')!.getBoundingClientRect().top;
    const world = (bone: import('three').Object3D) => bone.getWorldPosition(bone.position.clone());
    const cuff = world(lead.actor.root.getObjectByName('wristl')!), hand = world(elf.grip('main')!);
    const heads = [lead.actor, elf].map(a => stage.project(world(a.root.getObjectByName('head')!)));
    return !lead.ring.visible && lead.actor.root.visible && elf.root.visible && hand.distanceTo(cuff) < 0.17
      && heads[1]!.x > heads[0]!.x + 42 && heads.every(h => h.x > 40 && h.x < innerWidth - 40 && h.y > 58 && h.y < bottom - 30)
      && stage.project(world(elf.grip('off')!)).x > heads[1]!.x + 15;
  });
  await expect(warning).toBeVisible({ timeout: 20_000 });
  await expect.poll(contact).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(contact).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(warning).toBeVisible();
  await expect.poll(contact).toBe(true);
  await warning.locator('.next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('The Conductor');
  expect(await page.evaluate(() => {
    const { heroes, stage } = window.redline;
    const c = heroes[0]!, hero = stage.units.get(c.id)!;
    return hero.ring.visible && hero.actor.root.position.x === 2 * c.pos.x + 1 && hero.actor.root.position.z === 2 * c.pos.y + 1
      && hero.actor.grip('main')!.children.some(o => o.userData.gear && o.visible);
  })).toBe(true);
  await page.locator('.dialogue .next').tap();
  const stops = () => page.evaluate(() => window.redline.stage.world.getObjectByName('stops-called')?.children.filter(c => c.visible).length ?? 0);
  await expect.poll(stops).toBe(3);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Ilyrene Vash');
  expect(await stops()).toBe(0);
});

for (const [seed, decoded] of [[1, true], [7, false]] as const) test(`reading Vell’s sheet reveals ${decoded ? 'the route' : 'his hesitation'} even after Continue`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt', tale(['maren']), seed, { largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=ask]');
  await reach(page, '.dialogue:has-text("Say people") .next');
  const stop = page.locator('[data-choice=stop]');
  await expect(stop).toContainText('25%');
  await page.locator('[data-choice=what]').tap();
  const dialogue = page.locator('.dialogue');
  await expect(dialogue).toContainText(decoded ? 'Success' : 'Failure');
  const pageInView = () => page.evaluate(route => {
    const { stage } = window.redline;
    const sheet = stage.world.getObjectByName(route ? 'vell-map' : 'vell-register')!;
    const mark = sheet.localToWorld(sheet.position.clone().set(route ? 0.13 : -0.29, route ? -0.39 : -0.16, 0));
    const p = stage.project(mark);
    const ring = sheet.getObjectByName('route-end');
    return !!ring === route && p.x > 45 && p.x < innerWidth - 45 && p.y > 55 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top - 15;
  }, decoded);
  for (const resumed of [false, true]) {
    if (resumed) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
    }
    await expect(dialogue).toContainText(decoded ? 'Shady Grove' : 'blot of ink');
    await expect.poll(pageInView).toBe(true);
  }
  await reach(page, decoded ? '.dialogue:has-text("Eleven years") .next' : '.dialogue:has-text("blot of ink") .next');
  await expect(page.locator('[data-choice=what]')).toHaveCount(0);
  await expect(page.locator('[data-choice=help]')).toContainText('Decide about the names next');
  await expect(stop).toContainText('40%');
  await expect(stop).toContainText(decoded ? 'Shady Grove' : 'Tomas');
  const { tale: story } = await saved(page);
  expect(story.flags.includes('knows-map')).toBe(decoded);
  expect(story.deeds.filter(d => d.includes('Shady Grove'))).toHaveLength(decoded ? 1 : 0);
  expect(story.bonds.ilyrene.regard).toBe(decoded ? 1 : 0);
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('route-end'))).toBe(false);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items').getByText('Sketch of the red line', { exact: true })).toHaveCount(decoded ? 1 : 0);
  if (decoded) await expect(page.locator('.story-items')).toContainText('Shady Grove');
  await page.locator('.pack [data-back]').tap();
  await stop.tap();
  await expect(dialogue).toContainText('rolls Diplomacy');
});

for (const answer of ['read', 'not']) test(`three people wait by the altar, survive Continue and remember the decision (${answer})`, async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt', tale(['maren']));
  await reach(page, '[data-choice=ask]');
  await reach(page, '[data-choice=help]');
  await reach(page, '.dialogue:has-text("I’m Ede") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Ede');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Lisbet');
  await page.locator('.dialogue:has-text("our mum") .next').tap();
  const writing = () => page.evaluate(() => {
    const { stage } = window.redline;
    const sheet = stage.world.getObjectByName('vell-register') as import('three').Mesh<import('three').PlaneGeometry, import('three').MeshBasicMaterial>;
    const paper = sheet.material.map!.image as HTMLCanvasElement;
    const pixels = paper.getContext('2d')!.getImageData(26, 145, 166, 95).data;
    let names = 0, red = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i]! < 90) names++;
      if (pixels[i]! > 100 && pixels[i]! < 170 && pixels[i + 1]! < 65) red++;
    }
    const tomas = stage.units.get('extra-Tomas')?.actor;
    const held = !!tomas?.grip('off')!.getObjectByName('vell-register') && !!tomas.grip('main')!.getObjectByName('vell-pencil');
    const p = stage.project(sheet.getWorldPosition(sheet.position.clone()));
    return { names: names > 100, first: red > 100, held, inFrame: p.x > 65 && p.x < innerWidth - 65 && p.y > 100 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top - 75 };
  });
  const first = page.locator('.dialogue:has-text("he writes FIRST") .next');
  await expect(first).toBeVisible();
  await expect.poll(writing).toMatchObject({ names: true, first: true, held: true, inFrame: true });
  if (answer === 'read') {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(first).toBeVisible();
    await expect.poll(writing).toMatchObject({ names: true, first: true, held: true, inFrame: true });
  }
  await first.tap();
  const choice = page.locator('[data-choice=' + answer + ']');
  await expect(choice).toBeVisible();
  const count = () => page.evaluate(() => {
    const stage = window.redline.stage;
    const top = document.querySelector('.dialogue')!.getBoundingClientRect().top;
    return ['Tomas', 'Ede', 'Lisbet'].filter(name => {
      const unit = stage.units.get('extra-' + name);
      if (!unit?.actor.root.visible) return false;
      const p = unit.actor.root.position.clone();
      p.y += unit.actor.height * 0.6;
      const { x, y } = stage.project(p);
      return x > 8 && x < innerWidth - 8 && y > 48 && y < top;
    }).length;
  });
  await expect.poll(count).toBe(3);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(choice).toBeVisible();
  await expect.poll(count).toBe(3);
  expect(await writing()).toMatchObject({ names: true, first: true, held: false });
  await choice.tap();
  await page.locator('.dialogue .next').tap();
  await expect.poll(count).toBe(0);
  const read = answer === 'read';
  await expect.poll(writing).toMatchObject({ names: !read, first: !read, held: false, ...(read && { inFrame: true }) });
  await openStory(page, 'doors', tale([], w => w.flag(read ? 'names-read' : 'names-spared')));
  if (read) {
    await reach(page, '.dialogue:has-text("You’ve never heard his voice") .next');
    await expect(page.locator('.speaker-name')).toHaveText('Tomas');
    await page.locator('.dialogue:has-text("it’s good to talk") .next').tap();
  } else await reach(page, '[data-choice=sit]');
  await reach(page, read ? '.dialogue:has-text("You said our names together") .next' : '.dialogue:has-text("all three on one tab") .next');
});

for (const [mates, effect, detail, enemies] of [
  [[], 'Weaken the Conductor', 'grips the altar', 1],
  [['maren', 'brannoch'], 'Drive off one guard', 'skeleton', 2],
  [['maren', 'brannoch', 'pip'], 'Stop reinforcements', 'stairs', 3],
] as const) test(`Doors closing tells a party of ${mates.length + 1} what the words will do`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  const source = mates.length ? 'Vane' : 'Tern';
  await openStory(page, 'crypt', tale([...mates], w => w.flag(mates.length ? 'vane-truth' : 'tern-knock')), 7, { largeText: true });
  await reach(page, '.dialogue:has-text("Those are stops") .next');
  const doors = page.locator('[data-choice=doors]');
  await expect(doors).toContainText(`${source}’s words · ${effect}`);
  await doors.tap();
  await expect(page.locator('.dialogue')).toContainText(detail);
  if (!mates.length) await expect(page.locator('.dialogue')).not.toContainText('Footsteps');
  await reach(page, '.dialogue:has-text("The spell breaks") .next');
  await expect(page.locator('.lesson')).toContainText('Bring the Conductor to 0 HP', { timeout: 20_000 });
  await expect(page.locator('.lesson')).toContainText('Tap a square to preview');
  expect(await lost(page, '.lesson')).toEqual([]);
  const fight = await page.evaluate(() => {
    const { e } = window.redline.battle!;
    return { foes: e.creatures.filter(c => c.side === 'foe').length, later: e.late.length, health: e.get('foe-0').maxHp };
  });
  expect(fight).toMatchObject({ foes: enemies, later: 0 });
  if (!mates.length) expect(fight.health).toBeLessThan(14); // Vell has 14 HP against a solo hero before the interruption.
  if (mates.length === 2) {
    await page.locator('.lesson button').tap();
    await page.setViewportSize({ width: 704, height: 850 });
    await settled(page);
    const square = await openSquare(page);
    await page.touchscreen.tap(square.at.x, square.at.y);
    await expect(page.locator('.tip .go')).toBeVisible();
    await page.locator('.tip .go').tap();
    await expect.poll(() => where(page, square.id)).toEqual(square.cell);
    await expect(page.locator('.lesson')).toContainText('Each diamond');
    await expect(page.locator('.lesson')).not.toContainText('Tap a square to preview');
  }
});

test('Doors closing leaves a small party facing the Conductor alone', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt', tale(['fizzwick'], w => w.flag('tern-knock')));
  const foes = () => page.evaluate(() => [...window.redline.stage.units.keys()].filter(k => k.startsWith('foe-')).sort());
  await expect(page.locator('.dialogue')).toContainText('Osric Vell', { timeout: 20_000 });
  expect(await foes()).toEqual(['foe-0', 'foe-1']);
  await reach(page, '.dialogue:has-text("Those are stops") .next');
  await expect(page.locator('[data-choice=doors]')).toContainText('Face the Conductor alone');
  await page.locator('[data-choice=doors]').tap();
  await expect(page.locator('.dialogue')).toContainText('The chant breaks');
  await expect(page.locator('.dialogue')).toContainText('cultist');
  expect(await foes()).toEqual(['foe-0']);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '.dialogue:has-text("Stand clear") .next');
  await expect(page.locator('.dialogue')).toContainText('The spell breaks when he falls');
  expect(await foes()).toEqual(['foe-0']);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.lesson')).toContainText('Bring the Conductor to 0 HP', { timeout: 20_000 });
  await expect(page.locator('.lesson')).not.toContainText('other enemies');
  await expect(page.locator('.goal')).toHaveText('Defeat the Conductor');
  expect(await foes()).toEqual(['foe-0']);
});

test('the Conductor encounter explains the stakes and identifies the target on a folded screen', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt');
  await expect(page.locator('.dialogue')).toContainText('Osric Vell', { timeout: 20000 });
  await reach(page, '.dialogue:has-text("Those are stops") .next');
  await reach(page, '[data-choice=fight]');
  await reach(page, '.lesson:has-text("Bring the Conductor to 0 HP"):has-text("ignore the other enemies") button');
  await expect(page.locator('.goal')).toHaveText('Defeat the Conductor');
  await page.locator('.goal button').tap();
  await expect(page.locator('.plate .target-name')).toHaveText('The Conductor');
  await expect.poll(() => page.evaluate(() => {
    const label = document.querySelector('.plate .target-name')!.getBoundingClientRect();
    return Math.abs(label.x + label.width / 2 - innerWidth / 2) < 2 && label.top > document.querySelector('.log')!.getBoundingClientRect().bottom;
  })).toBe(true);
  expect(await lost(page, '.goal')).toEqual([]);
  await page.evaluate(() => {
    const { stage } = window.redline;
    // Exercise the crowded edge with the Conductor's model arriving last.
    const [id, target] = [...stage.units].find(([, u]) => u.pointer.classList.contains('leader'))!;
    stage.units.delete(id);
    stage.units.set(id, target);
    stage.look({ x: 1, y: 16 }, true);
  });
  const arrow = page.locator('.pointer.leader');
  await expect(arrow).toBeVisible();
  await expect(page.getByRole('button', { name: /^Return to Brannoch/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Return to Brannoch/ }).locator('b')).toHaveText('Brann');
  await expect(arrow).toHaveAccessibleName(/Show The Conductor/);
  await expect(arrow.locator('b')).toHaveText('Vell');
  // The side fits three pointers here. The fourth still needs its own usable spot.
  const checkPointers = async () => {
    await settled(page, { x: 1, y: 16 });
    const pins = page.locator('.pointer:visible');
    await expect(pins).toHaveCount(4);
    expect(await pins.evaluateAll(items => {
      const boxes = items.map(item => item.getBoundingClientRect());
      return boxes.every((a, i) => items[i]!.contains(document.elementFromPoint(a.x + 22, a.y + 22)) &&
        boxes.every((b, j) => i === j || Math.abs(a.x - b.x) >= 44 || Math.abs(a.y - b.y) >= 44));
    })).toBe(true);
  };
  await checkPointers();
  await page.setViewportSize({ width: 344, height: 545 });
  await checkPointers();
  const guard = page.getByRole('button', { name: /Show Skeleton Guard 1 off-screen/ });
  await expect(guard.locator('b span')).toHaveText('1');
  expect(await guard.evaluate(el => {
    const digit = el.querySelector('b span')!.getBoundingClientRect(), button = el.getBoundingClientRect();
    const word = el.querySelector('b')!;
    return digit.right <= button.right && digit.top >= button.top && digit.height >= 11 &&
      digit.bottom <= word.getBoundingClientRect().top + 1 && word.scrollWidth <= word.clientWidth;
  })).toBe(true);
  await expect(page.locator('.plate .target-name')).toBeHidden();
  await arrow.tap();
  await expect(page.locator('.plate .target-name')).toBeInViewport();
  await page.setViewportSize({ width: 344, height: 882 });
  await settled(page, { x: 1, y: 16 });
  const cultist = page.getByRole('button', { name: /Show Riftbound Cultist off-screen/ });
  await expect(cultist.locator('b')).toHaveText('Cultist');
  expect(await cultist.locator('b').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('the Turnstile Coat replaces Maren’s cape, changes hands and restores her buckles', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'thornwood', tale(['maren', 'grukka'], w => {
    w.tale.pack = [{ id: 'coat', source: 'Battle' }];
  }), 7, { reduceMotion: true });
  const wearer = (id: string) => ['chest', 'lowerarml', 'lowerarmr'].map(bone => id + '/coat/' + bone);
  const layers = () => page.evaluate(() => {
    const { stage } = window.redline;
    const captain = stage.units.get('maren')!.actor.root, scout = stage.units.get('grukka')!.actor.root;
    return [captain.getObjectByName('eleven-buckles')!.visible,
      captain.getObjectsByProperty('visible', true).some(o => /_(Cape|Cloak)$/.test(o.name)),
      scout.getObjectByName('trackers-mantle')!.visible];
  });
  const pack = page.locator('.pack');
  const tap = (name: string) => pack.getByRole('button', { name, exact: true }).tap();
  await page.locator('.open-pack').tap();
  expect(await layers()).toEqual([true, true, true]);
  await tap('Maren Holt');
  await tap('Equip Turnstile Coat');
  expect(await worn(page)).toEqual(wearer('maren'));
  expect(await layers()).toEqual([false, false, true]);
  await tap('Close');
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.locator('.open-pack').tap();
  expect(await worn(page)).toEqual(wearer('maren'));
  await tap('Grukka Two-Rivers');
  await tap('Transfer Turnstile Coat');
  expect(await worn(page)).toEqual(wearer('grukka'));
  expect(await layers()).toEqual([true, true, false]);
  await tap('Stow Turnstile Coat');
  expect(await worn(page)).toEqual([]);
  expect(await layers()).toEqual([true, true, true]);
});

test('the four Pack filters stay on one line at the narrowest fold', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openStory(page, 'siding-3', tale(['maren', 'pip', 'ilyrene'], w => {
    w.flag('house-pip-ilyrene'); w.flag('house-light'); w.flag('house-left');
  }), 7, { largeText: true });
  await page.locator('.dialogue:visible').waitFor();
  await page.locator('.open-pack').tap();
  const filters = page.locator('.pack-views button');
  await expect(filters).toHaveCount(4);
  for (const [width, height] of [[320, 480], [344, 540], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    const broken = await filters.evaluateAll(buttons => buttons.filter(b => {
      const label = document.createRange();
      label.selectNodeContents(b);
      return label.getClientRects().length !== 1 || b.getBoundingClientRect().width < 44 || b.scrollWidth > b.clientWidth;
    }).map(b => b.textContent));
    expect.soft(broken, String(width)).toEqual([]);
  }
  await page.locator('.pack-views').getByText('Equipped').tap();
  await expect(page.locator('.pack-items')).toContainText('no finds equipped');
  await page.locator('.pack-views').getByText('Story').tap();
  await expect(page.locator('[data-icon=chalk]')).toContainText('Button Row');
});

test('the pack and sheet show the same keepsakes you can see on your hero after a fold', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  const finds = ['minute', 'earpiece', 'reins', 'front-key'];
  await openStory(page, 'siding-3', tale(['pip'], w => {
    w.tale.finds.you = finds;
    w.tale.finds.pip = ['back-stair-key'];
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  const drawings = (panel: string) => pack.locator(panel + ' .souvenir:has(svg.find-art)').evaluateAll(items =>
    items.map(entry => entry.getAttribute('data-icon')));
  await pack.getByRole('button', { name: 'Equipped', exact: true }).tap();
  expect(await drawings('.pack-items')).toEqual(finds);
  await expect(pack.locator('.pack-items')).toContainText('0/2 shared');
  await page.setViewportSize({ width: 751, height: 390 });
  await pack.getByRole('button', { name: 'Character sheet' }).tap();
  expect(await drawings('.pack-profile')).toEqual(finds);
  const picture = () => pack.locator('.turn-outfit img[src]').evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0, clipped = false;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i]! < 128) continue;
      const x = (i >> 2) % canvas.width, y = Math.floor((i >> 2) / canvas.width);
      if (Math.min(x, y, canvas.width - x, canvas.height - y) <= 3) clipped = true;
      painted++;
    }
    return { painted, clipped };
  });
  const front = await picture();
  expect(front.clipped).toBe(false);
  expect(front.painted).toBeGreaterThan(10000);
  await pack.getByRole('button', { name: /^Turn around/ }).tap();
  const reverse = await picture();
  expect(reverse.clipped).toBe(false);
  expect(reverse.painted).toBeGreaterThan(10000);
  expect(reverse.painted).not.toEqual(front.painted);
  await page.setViewportSize({ width: 344, height: 570 });
  await pack.getByRole('button', { name: /^Face forward/ }).tap();
  expect(await picture()).toEqual(front);
  await pack.getByRole('button', { name: 'Pip Underlark' }).tap();
  expect(await drawings('.pack-profile')).toEqual(['back-stair-key']);
  await pack.getByRole('button', { name: 'Inventory', exact: true }).tap();
  expect(await drawings('.pack-items')).toEqual(['back-stair-key']);
  await expect(pack.locator('.pack-items')).toContainText('Out the Back');
  expect(await pack.locator('.pack-items').evaluate(p => p.scrollWidth <= p.clientWidth + 1)).toBe(true);
  await pack.getByRole('button', { name: 'Close' }).tap();
  expect(await worn(page)).toEqual(['pip/back-stair-key/chest', 'you/earpiece/head', 'you/front-key/chest', 'you/minute/chest', 'you/reins/chest']);
});

test('a hero can equip, transfer and stow a find, inspect the sheet and resume with gear', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 882 });
  await openStory(page, 'thornwood', tale(['maren'], w => {
    w.tale.pack = [{ id: 'vest', source: 'Battle' }, { id: 'badge', source: 'Thornwood chest' }];
  }));
  const openPack = page.getByRole('button', { name: 'Pack', exact: true });
  await openPack.tap();
  const panel = page.getByRole('dialog', { name: 'Party inventory' });
  const click = (name: string) => panel.getByRole('button', { name, exact: true }).tap();
  const outfit = () => panel.locator('.turn-outfit img[src]').getAttribute('src');
  const plain = await outfit();
  await click('Equip Safety Vest');
  expect(await outfit() === plain).toBe(false);
  expect(await worn(page)).toEqual(['you/vest/chest']);
  await click('Equipped');
  await expect(panel.locator('[data-find=vest]')).toBeVisible();
  await expect(panel.locator('[data-find=badge]')).toHaveCount(0);
  await click('Gear');
  await expect(panel.locator('.pack-items')).toContainText('Supplies for each fight');
  await click('All');
  await click('Character sheet');
  await expect(panel.locator('.pack-profile')).toContainText('Safety Vest');
  await click('Maren Holt');
  await click('Inventory');
  const captain = await outfit();
  await click('Transfer Safety Vest');
  expect(await outfit() === captain).toBe(false);
  expect(await worn(page)).toEqual(['maren/vest/chest']);
  const buckles = () => page.evaluate(() => window.redline.stage.units.get('maren')!.actor.root.getObjectByName('eleven-buckles')!.visible);
  expect(await buckles()).toBe(false);
  await expect(panel.locator('[data-find=vest]')).toContainText('Equipped · Maren Holt');
  await click('Close');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await openPack.tap();
  await expect(panel.locator('[data-find=vest]')).toContainText('Equipped · Maren Holt');
  await click('Maren Holt');
  expect(await worn(page)).toEqual(['maren/vest/chest']);
  const dressed = await outfit();
  await click('Stow Safety Vest');
  expect(await outfit() === dressed).toBe(false);
  expect(await worn(page)).toEqual([]);
  expect(await buckles()).toBe(true);
  await expect(panel.locator('[data-find=vest]')).toContainText('In the pack');
  for (const [width, height] of [[344, 882], [751, 390], [933, 610], [1266, 730]] as const) {
    await page.setViewportSize({ width, height });
    expect(await panel.evaluate(p => [...p.querySelectorAll('.panel, .pack-body, section')].every(s => s.scrollWidth <= s.clientWidth + 1))).toBe(true);
    await expect(panel.getByRole('button', { name: 'Close' })).toBeInViewport();
    // Scroll past the finds to the last supply. Changing categories must
    // still be possible without scrolling the entire pack back to the top.
    await panel.locator('.pack-items .pack-info').last().scrollIntoViewIfNeeded();
    await expect(panel.getByRole('button', { name: 'Gear', exact: true })).toBeInViewport({ ratio: 1, timeout: 1500 });
    await click('Gear');
    await expect(panel.getByText('Carried gear', { exact: true })).toBeInViewport({ ratio: 1 });
    await click('All');
  }
  await click('Close');
});

for (const [chapter, id, name] of [['thornwood', 'fizzwick', 'Dreg, take it OUT'], ['crypt', 'ilyrene', 'It’s WHEE-ton']] as const) {
  test(`${chapter} shows the speaker on the map before the first choice`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 740 });
    await openStory(page, chapter);
    const dialogue = page.locator('.dialogue:visible');
    for (let i = 0; i < 6; i++) {
      await dialogue.waitFor();
      const line = await dialogue.innerText();
      if (line.includes(name)) break;
      if (chapter === 'crypt' && line.includes('Each name sets the bell swinging')) {
        await expect.poll(() => page.evaluate(() => {
          const stage = window.redline.stage;
          const pages = ['vell-map', 'vell-register'].map(name => {
            const sheet = stage.world.getObjectByName(name)!;
            return stage.project(sheet.getWorldPosition(sheet.position.clone()));
          });
          return pages[1]!.x - pages[0]!.x > 24 && pages.every(p => p.x > 20 && p.x < innerWidth - 20 &&
            p.y > 60 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top - 20);
        })).toBe(true);
      }
      await dialogue.locator('.next').tap();
    }
    await expect(dialogue).toContainText(name);
    await expect.poll(() => page.evaluate(id => {
      const stage = window.redline.stage, unit = stage.units.get(id);
      if (!unit || !unit.actor.root.visible || !unit.plate.hidden) return false;
      const p = stage.project(stage.middle(id));
      return p.x > 40 && p.x < innerWidth - 40 && p.y > 60 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top;
    }, id)).toBe(true);
  });
}

for (const wolf of [false, true]) {
  test('Maren counts the group she can see at Thornwood ' + (wolf ? 'with a wolf' : 'without a wolf'), async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'thornwood', tale(wolf ? ['maren', 'brannoch'] : ['maren']));
    await reach(page, '.dialogue:has-text("Dreg, take it OUT") .next');
    await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
    expect(await page.evaluate(() => [...window.redline.stage.units.keys()].filter(id => id.startsWith('foe-')).length)).toBe(wolf ? 3 : 2);
    expect((await page.locator('.dialogue').innerText()).includes('wolf')).toBe(wolf);
    await reach(page, '[data-choice=fight]');
    await expect(page.locator('.dialogue')).toContainText('Nettle');
    expect((await page.locator('.dialogue').innerText()).includes('wolf')).toBe(wolf);
  });
}

test('Brannoch’s last line about Hessa fits above the fold on a short phone', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'kettle', tale([]), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.marker:has-text("dwarf by the fire")');
  await reach(page, '[data-choice=pray]');
  await page.locator('.dialogue .next').tap();
  const panel = page.locator('.dialogue');
  await expect(panel).toContainText('I still save up things to tell her.');
  await expect.poll(() => panel.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await panel.locator('.next').tap();
  await expect(panel.locator('[data-choice=sorry]')).toBeVisible();
});

test('a short phone points to the rest of Vane’s briefing and a tap reveals the last line', async ({ page }) => {
  await page.setViewportSize({ width: 520, height: 295 });
  await openStory(page, 'kettle', tale([]), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.marker:has-text("Warden Vane")');
  const panel = page.locator('.dialogue'), choices = panel.locator('.choices');
  await panel.locator('.next').tap();
  await expect(panel).toContainText('Ninety years');
  const cue = () => choices.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return style.opacity === '1' && style.content.includes('More');
  });
  await expect.poll(cue).toBe(true);
  const box = (await choices.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + 22);
  await expect.poll(cue).toBe(false);
  await expect(panel).toContainText('The goblins are the ones I understand.');
  expect(await panel.evaluate(el => {
    const end = el.getBoundingClientRect().bottom;
    return el.scrollHeight - el.clientHeight - el.scrollTop <= 1 && end <= innerHeight &&
      el.querySelector('.next')!.getBoundingClientRect().bottom <= end;
  })).toBe(true);
  await panel.locator('.next').tap();
  await expect(page.locator('[data-choice=press]')).toBeVisible();
});

test('a short phone shows Fizzwick’s whole warning and Continue at large text', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'thornwood', tale(['maren']), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("Goblins, by the far wall") .next');
  const panel = page.locator('.dialogue'), next = panel.locator('.next');
  await expect(panel).toContainText('Dreg, take it OUT');
  for (const [width, height] of [[568, 320], [751, 390], [344, 545], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => panel.evaluate(el => el.scrollHeight - el.clientHeight), { message: String(width) }).toBeLessThanOrEqual(1);
    await expect(next).toBeInViewport({ ratio: 1 });
    await expect(panel.locator('.words > p')).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 568, height: 320 });
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await next.tap();
  await expect(panel.locator('[data-choice=talk]')).toBeVisible();
});

async function checkConversation(page: Page, ...ids: string[]) {
  for (const [width, height] of [[344, 545], [568, 320], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.locator('.speaker-name').evaluate((el, ids) => {
      const { stage } = window.redline, tag = el.getBoundingClientRect();
      if (tag.top < 0 || tag.bottom > document.querySelector('.dialogue')!.getBoundingClientRect().top ||
          document.elementFromPoint(tag.left + tag.width / 2, tag.top + tag.height / 2)?.tagName !== 'CANVAS') return false;
      return ids.every(id => {
        const actor = stage.units.get(id)!.actor;
        if (!actor.root.visible) return false;
        const { x, y } = stage.project(actor.root.position.clone().setY(actor.root.position.y + actor.height * 0.74));
        return document.elementFromPoint(x, y)?.tagName === 'CANVAS' &&
          (x < tag.left || x > tag.right || y < tag.top || y > tag.bottom);
      });
    }, ids), { message: String(width) }).toBe(true);
  }
}

test('Maren’s name leaves the other side of the conversation visible at Thornwood', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'thornwood', tale(['maren']), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("Dreg, take it OUT") .next');
  const name = page.locator('.speaker-name');
  await expect(name).toHaveText('Maren Holt');
  await checkConversation(page, 'maren', 'you');
});

test('Grukka’s invitation leaves the listener in view above the three replies', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'kettle', tale([]), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.marker:has-text("orc watching")');
  await reach(page, '[data-choice=boots]');
  await reach(page, '.dialogue:has-text("Six Wardens went into that ruin") .next');
  await expect(page.locator('[data-choice=share]')).toBeVisible();
  await checkConversation(page, 'grukka', 'you');
  await page.locator('[data-choice=share]').tap();
  await expect(page.locator('.dialogue')).toContainText('I’ll cook');
});

test('Brannoch can see Maren when she lets the bridge go by', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'local', tale(['maren', 'brannoch', 'grukka']), 3, { largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=skip]');
  await expect(page.locator('.dialogue')).toContainText('Tollgate Bridge.');
  await checkConversation(page, 'brannoch', 'maren');
  await reach(page, '[data-choice=later]');
  await expect(page.locator('.dialogue')).toContainText('We never have');
  await checkConversation(page, 'brannoch', 'maren');
});

test('Dreg has the glowing phone in his mouth until Fizzwick objects, even after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'thornwood', tale([]));
  await reach(page, '.dialogue:has-text("watchpost at Thornwood") .next');
  const phoneInShot = () => page.evaluate(() => {
    const stage = window.redline.stage;
    const phone = stage.units.get('foe-0')?.actor.root.getObjectByName('dreg-phone');
    if (!phone?.visible || phone.parent?.name !== 'head' || !stage.world.getObjectByName('cousins-fire')?.visible) return false;
    const bard = stage.units.get('fizzwick')!.actor.root.position;
    if (Math.hypot(bard.x - 29, bard.z - 13) > 3) return false;
    const p = stage.project(phone.getWorldPosition(phone.position.clone()));
    return p.x > 16 && p.x < innerWidth - 16 && p.y > 40 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top;
  });
  await expect(page.locator('.dialogue')).toContainText('something that glows');
  await expect.poll(phoneInShot).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('something that glows');
  await expect.poll(phoneInShot).toBe(true);
  await reach(page, '.dialogue:has-text("Dreg, take it OUT") .next');
  await expect(page.locator('[data-choice=fight]')).toBeVisible();
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('dreg-phone')?.visible)).toBeFalsy();
});

test('the glass lights first and the message arrives on the second page after Thornwood', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await prepareStory(page, 'thornwood', tale(['maren']), 7, { reduceMotion: true });
  await page.evaluate(() => {
    const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
    save.trail.entries = [
      { k: 'scene', id: 'ruin' }, { k: 'choose', id: 'talk', passed: true, by: 'you' },
    ];
    localStorage.setItem(key, JSON.stringify(save));
  });
  const notification = () => page.evaluate(() => window.redline.stage.world.getObjectByName('black-glass')
    ?.getObjectByName('save-me-a-plate')?.visible);
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
  };
  const next = page.locator('.dialogue .next');
  await resume();
  await expect(page.locator('.dialogue')).toContainText('Nettle found it');
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('NO SERVICE');
  expect(await notification()).toBe(false);
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('bell swings');
  expect(await notification()).toBeUndefined();
  await page.evaluate(() => {
    const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
    save.trail.entries.push({ k: 'fight', falls: 0, fallen: [], living: 0 }, { k: 'say' });
    localStorage.setItem(key, JSON.stringify(save));
  });
  await resume();
  await expect(page.locator('.dialogue')).toContainText('wipe the black glass');
  expect(await notification()).toBe(false);
  await page.setViewportSize({ width: 751, height: 390 });
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('Save me a plate');
  expect(await notification()).toBe(true);
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('slab slides back');
  expect(await notification()).toBeUndefined();
});

test('after a successful scare only Fizzwick stays at the crate, including on Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await prepareStory(page, 'thornwood', tale(['maren', 'brannoch', 'pip']));
  await page.evaluate(() => {
    const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
    save.trail.entries = [{ k: 'scene', id: 'ruin' }, { k: 'choose', id: 'scare', passed: true, by: 'pip' }];
    localStorage.setItem(key, JSON.stringify(save));
  });
  for (const line of ['Two goblins bolt. A wolf', 'That was wonderful']) {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText(line);
    const cast = await page.evaluate(() => [...window.redline.stage.units.keys()].sort());
    expect(cast).toEqual(['brannoch', 'fizzwick', 'maren', 'pip', 'you']);
    await page.locator('.dialogue .next').tap();
    if (line === 'Two goblins bolt. A wolf') await expect(page.locator('.dialogue')).toContainText('That was wonderful');
  }
  await expect(page.locator('.dialogue')).toContainText('the bell swings');
});

test('when Fizzwick recognizes Pip both faces and the raised boot stay in view after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await prepareStory(page, 'thornwood', tale(['pip', 'maren']), 7, { reduceMotion: true });
  await page.evaluate(() => {
    const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
    save.trail.entries = [
      { k: 'scene', id: 'ruin' }, { k: 'choose', id: 'scare', passed: true, by: 'pip' },
      { k: 'fight', falls: 0, fallen: [], living: 0 },
    ];
    localStorage.setItem(key, JSON.stringify(save));
  });
  for (const width of [412, 751]) {
    if (width === 751) await page.setViewportSize({ width, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    if (width === 412) {
      await expect(page.locator('.dialogue')).toContainText('it has verses');
      await page.locator('.dialogue .next').tap();
    }
    await expect(page.locator('.dialogue')).toContainText('sole of his boot');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const bottom = document.querySelector('.dialogue')!.getBoundingClientRect().top;
      const pip = stage.units.get('pip')!.actor.root, fizz = stage.units.get('fizzwick')!.actor.root;
      const joint = (actor: typeof pip, name: string) => actor.getObjectByName(name)!.getWorldPosition(actor.position.clone());
      const feet = [joint(pip, 'footl'), joint(pip, 'footr')];
      const lifted = Math.abs(feet[0]!.y - feet[1]!.y) > 0.1;
      const visible = [joint(pip, 'head'), joint(fizz, 'head'), ...feet].every(point => {
        const { x, y } = stage.project(point);
        return x > 15 && x < innerWidth - 15 && y > 40 && y < bottom - 5;
      });
      let armed = false;
      for (const actor of [pip, fizz]) actor.traverseVisible(part => { if (part.userData.gear) armed = true; });
      const rings = ['pip', 'fizzwick'].some(id => stage.units.get(id)!.ring.visible);
      return { lifted, visible: visible && pip.visible && fizz.visible, armed, rings };
    })).toEqual({ lifted: true, visible: true, armed: false, rings: false });
  }
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('what they were fighting over');
  expect(await page.evaluate(() => {
    const { units } = window.redline.stage;
    const pip = units.get('pip')!.actor.root;
    const here = [...units.values()].every(unit => unit.actor.root.visible);
    return here && pip.position.x < 20 && pip.getObjectsByProperty('visible', true).some(part => part.userData.gear);
  })).toBe(true);
});

for (const lost of [['Dreg'], ['Nettle'], ['Dreg', 'Nettle']]) {
  test('Fizzwick takes a bell only from the fallen at Thornwood · ' + lost.join(' and '), async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 638 });
    await prepareStory(page, 'thornwood', tale(['maren', 'brannoch']), 7, { reduceMotion: true, largeText: true });
    await page.evaluate(fallen => {
      const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
      save.trail.entries = [
        { k: 'scene', id: 'ruin' }, { k: 'choose', id: 'talk', passed: true, by: 'you' },
        { k: 'fight', falls: 0, fallen, living: fallen.length },
      ];
      localStorage.setItem(key, JSON.stringify(save));
    }, lost);
    const bells = () => page.evaluate(() => {
      const { stage } = window.redline;
      const bard = stage.units.get('fizzwick')!.actor.root;
      const held: string[] = [];
      bard.traverseVisible(part => { if (part.name.startsWith('boot-bell-')) held.push(part.name.slice(10)); });
      const bodies = ['Dreg', 'Nettle'].filter(name => {
        const body = stage.units.get('extra-' + name)?.actor.root;
        if (!body?.visible) return false;
        const head = body.getObjectByName('head')!.getWorldPosition(body.position.clone());
        const { x, y } = stage.project(head.clone());
        return head.y < 0.65 && x > 10 && x < innerWidth - 10 && y < document.querySelector('.dialogue')!.getBoundingClientRect().top;
      });
      return { bodies, held: held.sort() };
    });
    for (const text of ['brass bell', 'Give me a minute']) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(page.locator('.dialogue')).toContainText(text);
      await expect.poll(bells).toEqual({ bodies: lost, held: lost });
      await page.setViewportSize({ width: 751, height: 390 });
      await expect.poll(bells).toEqual({ bodies: lost, held: lost });
      await page.locator('.dialogue .next').tap();
      if (text === 'brass bell') await expect(page.locator('.dialogue')).toContainText('Give me a minute');
    }
    await expect(page.locator('.dialogue')).toContainText('wipe the black glass');
    await expect.poll(bells).toEqual({ bodies: [], held: [] });
    expect(await page.evaluate(() => [...window.redline.stage.units.keys()].filter(id => id.startsWith('extra-')))).toEqual([]);
  });
}

test('Fizzwick puts his hands up and stays down if killed, including on Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await prepareStory(page, 'thornwood', tale(['maren', 'brannoch']));
  await page.evaluate(() => {
    const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
    save.trail.entries = [
      { k: 'scene', id: 'ruin' }, { k: 'choose', id: 'fight' },
      { k: 'fight', falls: 0, fallen: ['Dreg', 'Nettle'], living: 2 },
    ];
    localStorage.setItem(key, JSON.stringify(save));
  });
  const pose = () => page.evaluate(() => {
    const root = window.redline.stage.units.get('fizzwick')!.actor.root;
    const height = (name: string) => root.getObjectByName(name)!.getWorldPosition(root.position.clone()).y;
    const head = height('head');
    return head < 0.65 ? 'fallen' : Math.min(height('handslotl'), height('handslotr')) > head ? 'surrender' : 'standing';
  });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('puts his hands up');
  await expect.poll(pose).toBe('surrender');
  await reach(page, '[data-choice=finish]');
  await expect(page.locator('.dialogue')).toContainText('one humming');
  await expect.poll(pose).toBe('fallen');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('one humming');
  await expect.poll(pose).toBe('fallen');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('center of the car');
  expect(await pose()).toBe('fallen');
});

/** Read the stamped parcel the player sees, against what this fight actually rolled. */
async function inspectTreasure(page: Page, paper: 'boot-note' | 'fare-slip') {
  const loot = (await saved(page)).trail.entries.find(e => e.k === 'fight')?.loot;
  const id = loot?.chest, stamp = id && loot?.stamps?.[id];
  const paperGoods = page.locator('.dialogue .news [data-drop]');
  if (id) {
    await expect(paperGoods).toHaveAttribute('data-drop', id);
    await expect(paperGoods.locator('svg')).toBeVisible();
    await expect(paperGoods).toContainText(BOONS[id]!.text);
    await expect(paperGoods.locator('canvas[data-stamp]')).toHaveAttribute('data-stamp', stamp!);
    await expect.poll(() => page.evaluate(() =>
      window.redline.stage.world.getObjectByName('parcel-seal')?.userData.stamp)).toBe(stamp);
  } else await expect(paperGoods).toHaveCount(0);
  await expect.poll(() => page.evaluate(paper => {
    const { stage } = window.redline;
    const note = stage.world.getObjectByName(paper);
    const label = stage.world.getObjectByName('parcel-label');
    if (!note?.visible || (paper === 'boot-note' && note.parent?.name !== 'express-boots')) return null;
    for (const part of [note, label]) {
      if (!part) continue;
      const p = stage.project(part.getWorldPosition(part.position.clone()));
      if (Math.abs(p.x - innerWidth / 2) > innerWidth / 4 || document.elementFromPoint(p.x, p.y) !== stage.renderer.domElement) return null;
    }
    return { label: label?.userData.label ?? null, wrapped: !!stage.world.getObjectByName('timetable-parcel') };
  }, paper)).toEqual({ label: id ? BOONS[id]!.name : null, wrapped: !!id });
}

const emptyChest = (page: Page) => page.evaluate(() => {
  const { world } = window.redline.stage;
  const chest = world.getObjectByName('chest_lid');
  return !!chest && chest.rotation.x < -1 && chest.getWorldPosition(chest.position.clone()).y === 0.5
    && !['fare-slip', 'timetable-parcel', 'express-boots'].some(name => world.getObjectByName(name)?.visible);
});

test('the crypt fare chest opens once and its slip matches Drawer W at the Night Window', async ({ page }) => {
  test.setTimeout(170_000);
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'crypt', tale(['maren', 'brannoch']), 7, { challenge: 'easy', lessons: false });
  await reach(page, '[data-choice=fight]');
  await reach(page, '.dialogue:has-text("Mind the lamp oil") .next');
  await page.locator('.end:visible').waitFor({ timeout: 30_000 });
  await playFight(page);
  // Attacking immediately skips Vell’s explanation. His own death must still count.
  await reach(page, '.dialogue:has-text("A death near the line fills a seat") .next');
  await expect(page.locator('.dialogue')).toContainText('cross one off for Osric');
  await reach(page, '.dialogue:has-text("The far wall opens") .next');
  const cryptOpen = () => page.evaluate(() => {
    const wall = window.redline.stage.world;
    return wall.getObjectByName('crypt-gap')?.visible && wall.getObjectByName('crypt-passengers')?.visible && wall.getObjectByName('crypt-right')!.position.x > 2.8
      && wall.getObjectByName('carriage-draft')?.visible && wall.getObjectsByProperty('name', 'fare-stub').length === 4
      && wall.getObjectByName('altar-left')!.position.x < -1.8 && wall.getObjectByName('altar-right')!.position.x > 1.8;
  });
  expect(await cryptOpen()).toBe(true);
  const slip = () => page.evaluate(() => window.redline.stage.world.getObjectByName('fare-slip')?.visible);
  expect(await slip()).toBe(false);
  expect(await page.evaluate(() => [...window.redline.stage.units].some(([id, u]) => id.startsWith('foe-') && u.ring.visible))).toBe(false);
  await reach(page, '.marker:has-text("Open fare chest")');
  await expect(page.locator('.dialogue')).toContainText('Drawer W');
  await expect(page.locator('.dialogue')).toContainText('ties it to a parcel');
  expect(await slip()).toBe(true);
  await inspectTreasure(page, 'fare-slip');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Drawer W');
  expect(await cryptOpen()).toBe(true);
  expect(await slip()).toBe(true);
  await inspectTreasure(page, 'fare-slip');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('chest_lid')?.rotation.x)).toBeLessThan(-1);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.marker')).toHaveCount(1);
  expect(await emptyChest(page)).toBe(true);
  const after = await saved(page);
  const fight = after.trail.entries.find(e => e.k === 'fight')!;
  expect(fight.loot?.chest).toBeTruthy();
  const chestItem = after.tale.pack!.find(f => f.id === fight.loot!.chest)!;
  expect(chestItem.stamp).toBeTruthy();
  expect(chestItem.stamp).toBe(fight.loot!.stamps![chestItem.id]);
  expect(after.tale.pack?.filter(f => f.source === 'Crypt chest').map(f => f.id)).toEqual([fight.loot!.chest]);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.pack-items')).toContainText('Crypt chest');
  await expect(page.locator(`[data-find="${chestItem.id}"] .pack-stamp`)).toBeVisible();
  await expect(page.locator('.story-items')).toContainText('Drawer W');
  await page.locator('.pack [data-back]').tap();
  await page.locator('.marker:has-text("Through the doors")').tap();
  await expect.poll(async () => (await saved(page)).chapter, { timeout: 15_000 }).toBe('siding');
  const carried = (await saved(page)).tale;
  await openStory(page, 'window', carried);
  await reach(page, '[data-choice=investigate]');
  await reach(page, '.marker:has-text("Drawer W")');
  await expect(page.locator('.dialogue')).toContainText('torn edge');
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items')).toContainText('Carol Whitlock');
});

for (const [id, name, marker, first, role] of [
  ['maren', 'Maren', 'soldier drinking', 'what', 'Fighter'],
  ['brannoch', 'Brannoch', 'dwarf by the fire', 'pray', 'Cleric'],
  ['grukka', 'Grukka', 'orc watching', 'boots', 'Ranger'],
  ['pip', 'Pip', 'under a table', 'buy', 'Rogue'],
] as const) {
  test(`an invitation at the Kettle can wait for a second visit · ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'kettle', tale([]), 7, { largeText: true });
    await reach(page, `.marker:has-text("${marker}")`);
    await reach(page, `[data-choice=${first}]`);
    await reach(page, '[data-choice=no]');
    const back = page.getByRole('button', { name: `Ask ${name} again` });
    await reach(page, '.marker:has-text("Warden Vane")');
    await reach(page, '[data-choice=yes]');
    await reach(page, '.marker:has-text("north road")');
    await reach(page, '[data-choice=stay]');
    await expect(back).toBeVisible();
    const before = (await saved(page)).tale.bonds[id];
    expect(before.standing).toBe('unmet');
    await page.setViewportSize({ width: 751, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await back.tap();
    const hire = page.locator('[data-choice=come]');
    await expect(hire).toContainText(role);
    await expect(page.locator('.speaker-name')).toContainText(name);
    await page.locator('[data-choice=no]').tap();
    await back.tap();
    await hire.tap();
    await expect(page.locator('.dialogue')).toContainText(`${name} joins you`);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.marker:has-text("north road")')).toBeVisible();
    await expect(back).toHaveCount(0);
    const { tale: t, trail } = await saved(page);
    expect(t.bonds[id]).toMatchObject({ standing: 'along', regard: before.regard });
    expect(trail.entries.filter(e => e.k === 'choose' && e.id === first)).toHaveLength(1);
    expect(await page.evaluate(() => window.redline.heroes.map(h => h.id))).toEqual(['you', id]);
  });
}

test('the north road lets a solo traveller call back friends already sent to camp', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'kettle', tale(['maren', 'brannoch', 'grukka'], w => w.flag('briefed')), 7, { largeText: true });
  await reach(page, '.marker:has-text("under a table")');
  await reach(page, '[data-choice=buy]');
  await reach(page, '[data-choice=come]');
  const bench = page.locator('.bench');
  for (const id of ['maren', 'brannoch', 'grukka']) await bench.locator(`[data-mate=${id}]`).tap();
  await bench.getByRole('button', { name: 'Go alone' }).tap();
  await expect(page.locator('.dialogue')).toContainText('Maren, Brannoch, Grukka, and Pip will wait for you at camp.');
  await reach(page, '.marker:has-text("north road")');
  await expect(page.locator('[data-choice=recall]')).toBeVisible();
  await expect(page.locator('.dialogue')).not.toContainText('Ask around first');
  await page.locator('[data-choice=recall]').tap();
  await expect(bench).toBeVisible();
  await expect(bench.locator('[aria-pressed=true]')).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await bench.locator('[data-mate=brannoch]').tap();
  await bench.getByRole('button', { name: 'Go with 1' }).tap();
  await expect(page.locator('.dialogue')).toContainText('watchpost at Thornwood', { timeout: 15_000 });
  expect(await page.evaluate(() => window.redline.heroes.map(h => h.id))).toEqual(['you', 'brannoch']);
  expect((await saved(page)).tale.bonds.maren.standing).toBe('camp');
});

test('the four late arrivals remember being turned down at the Kettle', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'siding', tale([], w => {
    for (const m of ['maren', 'brannoch', 'grukka', 'pip']) w.flag('declined-' + m);
  }));
  await reach(page, '.dialogue:has-text("forest floor") .next');
  for (const [who, words] of [['Maren', 'left me to it'], ['Brannoch', 'finished the broth'], ['Grukka', 'took the ridge'], ['Pip', 'hands in my pockets']] as const) {
    await expect(page.locator('.dialogue')).toContainText(words);
    await expect(page.locator('.speaker-name')).toContainText(who);
    await page.locator('.dialogue .next').tap();
  }
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
});

test('Pip emerges with the purse, returns it and leaves the card table when hired', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStory(page, 'kettle', tale([]));
  const props = () => page.evaluate(() => {
    const { stage } = window.redline;
    const pip = stage.units.get('pip')!.actor.root;
    return {
      boots: !!stage.world.getObjectByName('peeking-boots')?.visible,
      shown: pip.getObjectByName('actor-body')!.visible,
      seated: !!pip.getObjectByName('under-table'),
      purse: !!pip.getObjectByName('borrowed-purse')?.visible,
    };
  });
  await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
  expect(await props()).toMatchObject({ boots: true, shown: false });
  await reach(page, '.marker:has-text("under a table")');
  await expect(page.locator('.dialogue')).toContainText('lift the tablecloth');
  expect(await props()).toEqual({ boots: false, shown: true, seated: true, purse: true });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('lift the tablecloth');
  expect(await props()).toMatchObject({ shown: true, purse: true });
  await reach(page, '[data-choice=buy]');
  await reach(page, '.dialogue:has-text("given everything back") .next');
  expect(await props()).toMatchObject({ purse: false });
  await reach(page, '[data-choice=come]');
  await reach(page, '.dialogue:has-text("In front!") .next');
  await expect(page.locator('.marker:has-text("Warden Vane")')).toBeVisible();
  expect(await props()).toEqual({ boots: false, shown: true, seated: false, purse: false });
});

test('Hob shows both sides of the card and puts it away after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStory(page, 'kettle', tale([]));
  const side = () => page.evaluate(() => {
    const stage = window.redline.stage, card = stage.world.getObjectByName('hob-card');
    if (!card?.visible) return 'away';
    const p = stage.project(card.getWorldPosition(card.position.clone()));
    if (document.elementFromPoint(p.x, p.y)?.tagName !== 'CANVAS') return 'covered';
    return card.rotation.z ? 'back' : 'front';
  });
  await reach(page, '.marker:has-text("Hob Arden")');
  await reach(page, '.dialogue:has-text("one with the purse") .next');
  await expect(page.locator('[data-choice=look]')).toBeVisible();
  await expect.poll(side).toBe('front');
  await page.locator('[data-choice=look]').tap();
  await expect.poll(side).toBe('back');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('turns it over');
  await expect.poll(side).toBe('back');
  await page.locator('.dialogue .next').tap();
  await expect.poll(side).toBe('away');
});

test('Grukka reads the fading trail and the rider shows a clean sole, also on Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'kettle', tale([]), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("orc watching")');
  await expect(page.locator('.dialogue')).toContainText('At the floor behind you');
  const paired = () => page.evaluate(() => {
    const { stage } = window.redline;
    const head = (id: string) => {
      const bone = stage.units.get(id)!.actor.root.getObjectByName('head')!;
      return stage.project(bone.getWorldPosition(bone.position.clone()));
    };
    const a = head('you'), b = head('grukka'), bottom = document.querySelector('.dialogue')!.getBoundingClientRect().top;
    const tracks = stage.world.getObjectByName('fading-steps')!;
    const step = stage.project(tracks.localToWorld(tracks.position.clone().set(1.1, 0, 0)));
    return a.x > 35 && b.x > a.x + 50 && b.x < innerWidth - 30 && [a, b].every(h => h.y > 55 && h.y < bottom - 24)
      && step.x > 0 && step.x < a.x - 20 && step.y < bottom && stage.units.get('grukka')!.actor.root.visible;
  });
  await expect.poll(paired).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Grukka Two-Rivers');
  await expect.poll(paired).toBe(true);
  await page.locator('[data-choice=boots]').tap();
  const clean = () => page.evaluate(() => {
    const { stage } = window.redline, lead = stage.units.get('you')!;
    const foot = (side: string) => {
      const bone = lead.actor.root.getObjectByName('foot' + side)!;
      return bone.getWorldPosition(bone.position.clone());
    };
    const sole = foot('r'), p = stage.project(sole.clone());
    return sole.y > foot('l').y + 0.15 && !lead.ring.visible && !stage.units.get('grukka')!.actor.root.visible
      && document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
  });
  await expect.poll(clean).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('They’re clean');
  await expect.poll(clean).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect.poll(paired).toBe(true);
  await reach(page, '[data-choice=come]');
  await reach(page, '.dialogue:has-text("Same reason") .next');
  await expect(page.locator('.marker:has-text("Warden Vane")')).toBeVisible();
  expect(await page.evaluate(() => {
    const { stage, heroes } = window.redline;
    return heroes.length === 2 && heroes.every(c => {
      const root = stage.units.get(c.id)!.actor.root;
      return root.visible && root.position.x === 2 * c.pos.x + 1 && root.position.z === 2 * c.pos.y + 1;
    });
  })).toBe(true);
});

test('the rider lifts the other boot so a belt lantern cannot cover the sole', async ({ page }) => {
  await page.setViewportSize({ width: 475, height: 660 });
  await openStory(page, 'kettle', tale(['maren', 'pip'], w => {
    w.tale.pack = [{ id: 'lantern', source: 'Battle' }];
    w.tale.equipped = { lantern: 'you' };
    w.find('you', 'boots', 'Express Boots');
  }));
  await reach(page, '.marker:has-text("orc watching")');
  await reach(page, '[data-choice=boots]');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline, root = stage.units.get('you')!.actor.root;
    const at = (name: string) => root.getObjectByName(name)!.getWorldPosition(root.position.clone());
    const left = at('footl'), right = at('footr');
    if (left.y < right.y + 0.19) return false;
    const shoe = stage.project(left), lamp = stage.project(at('worn-lantern'));
    return shoe.x - lamp.x > 48 && !!root.getObjectByName('footl')!.getObjectByName('worn-boots')
      && !stage.units.get('pip')!.actor.root.visible && document.elementFromPoint(shoe.x, shoe.y)?.tagName === 'CANVAS';
  })).toBe(true);
});

for (const chapter of ['siding', 'siding-2']) test(`Maren and her dented shield stay in the shot at ${chapter}, including on Continue`, async ({ page }) => {
  const first = chapter === 'siding';
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, chapter, tale(['maren', 'brannoch', 'pip']), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Maren")');
  const talk = page.locator('.dialogue');
  await expect(talk).toContainText('hammering');
  const framed = () => page.evaluate(working => {
    const { stage } = window.redline;
    const shield = stage.world.getObjectByName('maren-shield'), hammer = stage.world.getObjectByName('repair-hammer');
    const head = stage.units.get('maren')?.actor.root.getObjectByName('head');
    const rider = stage.units.get('you')?.actor.root.getObjectByName('head');
    if (!shield || !head || !rider || !shield.visible || !!hammer !== working) return false;
    const normal = shield.getWorldDirection(shield.position.clone());
    if (working ? normal.y < 0 : normal.y > -0.95) return false;
    const label = document.querySelector('.speaker-name')?.getBoundingClientRect();
    return [head, rider, shield, ...(hammer ? [hammer] : [])].every(o => {
      const p = stage.project(o.getWorldPosition(o.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS'
        && (!label || p.x < label.left || p.x > label.right || p.y < label.top || p.y > label.bottom);
    });
  }, first);
  await expect.poll(framed).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('hammering');
  await expect.poll(framed).toBe(true);
  await talk.locator('.next').tap();
  await expect(talk.locator('h2')).toHaveText('Maren Holt');
  await expect.poll(framed).toBe(true);
  await page.setViewportSize({ width: 320, height: 480 });
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect.poll(framed).toBe(true);
  if (first) {
    await talk.locator('[data-choice=why]').tap();
    await expect(talk).toContainText('The hammer stops');
    await expect.poll(framed).toBe(true);
  }
  await reach(page, '.marker:has-text("Lie down")');
  expect(await page.evaluate(() => ['repair-hammer', 'maren-shield'].some(n => window.redline.stage.world.getObjectByName(n)))).toBe(false);
});

test('the hammer reaches the dent, then rests there when Maren hears the question', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 710 });
  await openStory(page, 'siding', tale(['maren']), 7, { reduceMotion: false });
  await reach(page, '.marker:has-text("Maren")');
  await expect(page.locator('.dialogue')).toContainText('hammering');
  const distance = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    const hammer = world.getObjectByName('repair-hammer')!, shield = world.getObjectByName('maren-shield')!;
    const face = hammer.localToWorld(hammer.position.clone().set(0.57, -0.212, 0));
    const dent = shield.localToWorld(shield.position.clone().set(0.37, 0.36, 0.07));
    return face.distanceTo(dent);
  });
  await expect.poll(distance, { intervals: [50] }).toBeGreaterThan(0.24);
  await expect.poll(distance, { intervals: [50] }).toBeLessThan(0.09);
  await reach(page, '[data-choice=why]');
  await expect(page.locator('.dialogue')).toContainText('The hammer stops');
  await expect.poll(distance).toBeLessThan(0.09);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Who was on the bridge');
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect(await distance()).toBeLessThan(0.09);
});

for (const stay of [true, false]) test(`Maren crosses camp to tell Brannoch herself and he ${stay ? 'stays' : 'leaves'} after Continue`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'siding-2', tale(['maren', 'brannoch', 'pip'], w => {
    w.regard('maren', 4);
    if (stay) w.regard('brannoch', 1);
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=tell]');
  const talk = page.locator('.dialogue');
  const next = talk.locator('.next');
  const pair = () => page.evaluate(() => {
    const { stage } = window.redline;
    const heads = ['maren', 'brannoch'].map(id => {
      const head = stage.units.get(id)!.actor.root.getObjectByName('head')!;
      return head.getWorldPosition(head.position.clone());
    });
    const label = document.querySelector('.speaker-name')?.getBoundingClientRect();
    return heads[0]!.distanceTo(heads[1]!) < 3 && heads.every(head => {
      const p = stage.project(head);
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS'
        && (!label || p.x < label.left || p.x > label.right || p.y < label.top || p.y > label.bottom);
    });
  });
  await next.tap();
  await expect(talk).toContainText('straight across the camp');
  await expect.poll(pair).toBe(true);
  await next.tap();
  await expect(talk).toContainText('Red scarf.');
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('Red scarf.');
  await expect.poll(pair).toBe(true);
  await next.tap();
  await expect(talk).toContainText('somebody’s child');
  await expect.poll(pair).toBe(true);
  await next.tap();
  if (stay) await next.tap();
  await expect(talk).toContainText(stay ? 'Sit down, lass' : 'I can’t sit at a fire');
  await expect.poll(pair).toBe(true);
  await next.tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  await expect(page.locator('.marker:has-text("Brannoch")')).toHaveCount(stay ? 1 : 0);
  expect(await page.evaluate(() => {
    const { units, world } = window.redline.stage;
    return [units.get('maren')!.actor.root.position.x > 16, units.has('brannoch'), !!world.getObjectByName('log-by-the-fire')];
  })).toEqual([stay, stay, stay]);
  if (stay) {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.locator('.marker:has-text("Brannoch")').tap();
    await expect(talk).toContainText('nothing to say about bridges');
  }
});

test('tell Brannoch yourself, then bring both friends from the log to the pot and back', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding-2', tale(['maren', 'brannoch', 'pip'], w => {
    w.regard('maren', 5);
    w.regard('brannoch', 4);
  }));
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=keep]');
  await reach(page, '.marker:has-text("Brannoch")');
  await reach(page, '[data-choice=bridge]');
  await reach(page, '.dialogue:has-text("Sit down, lass") .next');
  const together = () => page.evaluate(() => {
    const { units, world } = window.redline.stage;
    const left = units.get('maren')!.actor.root.position, right = units.get('brannoch')!.actor.root.position;
    return !!world.getObjectByName('log-by-the-fire') && left.distanceTo(right) < 2;
  });
  await expect.poll(together).toBe(true);
  await reach(page, '.marker:has-text("Cook together")');
  await page.locator('[data-choice=dumplings]').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  expect(await page.evaluate(() => ['maren', 'brannoch'].map(id => {
    const at = window.redline.stage.units.get(id)!.actor.root.position;
    return [at.x, at.z];
  }))).toEqual([[17, 15], [21, 15]]);
  await reach(page, '.dialogue:has-text("scrap of bark") .next');
  await expect.poll(together).toBe(true);
});

for (const visit of ['first night', 'Hessa’s cup', 'both cups', 'red wool']) test(`Brannoch by the fire keeps the right memento in hand through Continue · ${visit}`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  const first = visit === 'first night', shared = visit === 'both cups', tea = shared || visit === 'Hessa’s cup';
  const story = tale(['maren', 'brannoch', 'pip'], w => {
    if (shared) w.heart('brannoch', 'together');
    if (tea) { w.flag('hessa-met'); w.flag('hessa-cups'); }
  });
  if (first) {
    const rng = new SeededRng(5);
    story.you = randomBuild('you', () => rng.next(), { cls: 'wizard', ancestry: 'elf' });
  }
  await openStory(page, first ? 'siding' : 'siding-3', story, 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Brannoch")');
  const talk = page.locator('.dialogue');
  const line = first ? 'two cups' : tea ? 'Hessa’s cup' : 'strip of red wool';
  await expect(talk).toContainText(line);
  const close = () => page.evaluate(({ first, tea, shared }) => {
    const { stage } = window.redline;
    if (first && stage.units.get('you')!.actor.root.getObjectByName('Mage_Hat')!.rotation.x > -0.75) return false;
    const head = stage.units.get('brannoch')!.actor.root.getObjectByName('head')!;
    const items = first ? ['smiths-cup', 'hessa-cup', 'friends-cup'] : [tea ? 'hessa-cup' : 'red-wool'];
    if (shared) items.push('friends-cup');
    if (tea && Boolean(stage.world.getObjectByName('friends-cup')) !== shared) return false;
    const held = stage.units.get('brannoch')!.actor.root.getObjectByName('handr')!;
    if (!held.getObjectByName(first ? 'friends-cup' : items[0]!)) return false;
    return [head, ...items.map(id => stage.world.getObjectByName(id))].every(item => {
      if (!item?.visible) return false;
      const p = stage.project(item.getWorldPosition(item.position.clone()));
      const label = document.querySelector('.speaker-name')?.getBoundingClientRect();
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS'
        && (!label || p.x < label.left || p.x > label.right || p.y < label.top || p.y > label.bottom);
    });
  }, { first, tea, shared });
  await expect.poll(close).toBe(true);
  if (tea) {
    if (shared) await expect(talk).toContainText('Yours is warming');
    await expect.poll(() => page.evaluate(() => {
      const { actor } = window.redline.stage.units.get('brannoch')!;
      const head = actor.root.getObjectByName('head')!, cup = actor.root.getObjectByName('hessa-cup')!;
      const lip = head.localToWorld(head.position.clone().set(0, 0.06, 0.54));
      return lip.distanceTo(cup.localToWorld(cup.position.clone().set(-0.03, 0.44, 0.22)));
    })).toBeLessThan(0.12);
  }
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText(line);
  await expect.poll(close).toBe(true);
  await talk.locator('.next').tap();
  await expect(talk.locator('h2')).toHaveText('Brannoch Emberhand');
  await expect.poll(close).toBe(true);
  for (const [width, height] of [[751, 390], [344, 570]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => talk.evaluate(panel => panel.scrollHeight - panel.clientHeight)).toBeLessThanOrEqual(1);
    await expect.poll(close).toBe(true);
  }
  await talk.locator(first ? '[data-choice=tell]' : '[data-choice=go]').tap();
  await expect.poll(close).toBe(true);
  await reach(page, '.marker:has-text("Lie down")');
  if (first) {
    expect(await page.evaluate(() => window.redline.stage.units.get('you')!.actor.root.getObjectByName('Mage_Hat')!.rotation.x)).toBeCloseTo(-Math.PI / 12);
  }
  expect(await page.evaluate(() => ['hessa-cup', 'red-wool'].some(name => window.redline.stage.world.getObjectByName(name)))).toBe(false);
});

test('a place for three on the second morning survives Continue', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'siding-2', tale(['maren', 'brannoch', 'pip'], w => {
    w.heart('brannoch', 'spark');
    w.regard('brannoch', 6);
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Brannoch")');
  await reach(page, '[data-choice=cup]');
  const talk = page.locator('.dialogue');
  const cups = () => page.evaluate(() => {
    const { stage } = window.redline;
    const stone = stage.world.getObjectByName('tea-stone');
    if (!stone || !stage.world.getObjectByName('log-by-the-fire')) return [];
    return stone.children.filter(o => o.name.endsWith('-cup') && o.visible).filter(o => {
      const p = stage.project(o.getWorldPosition(o.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    }).map(o => o.name).sort();
  });
  await expect(talk).toContainText('I told her about you');
  await expect.poll(cups).toEqual(['friends-cup', 'smiths-cup']);
  await talk.locator('.next').tap();
  await expect(talk).toContainText('three cups');
  await expect.poll(cups).toEqual(['friends-cup', 'hessa-cup', 'smiths-cup']);
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('three cups');
  await expect.poll(cups).toEqual(['friends-cup', 'hessa-cup', 'smiths-cup']);
  await reach(page, '.marker:has-text("Lie down")');
  expect(await cups()).toEqual([]);
});

test('two veterans share a drink in silence across Maren’s table, including on Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'kettle', tale([]), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("soldier drinking")');
  await reach(page, '[data-choice=salute]');
  const seated = () => page.evaluate(() => {
    const { stage } = window.redline, cup = stage.world.getObjectByName('second-drink')!;
    const shield = stage.world.getObjectByName('maren-shield')!;
    const onScreen = (o: import('three').Object3D) => {
      const p = stage.project(o.getWorldPosition(o.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    };
    const you = stage.units.get('you')!, maren = stage.units.get('maren')!;
    return cup.visible && shield.visible && shield.getWorldPosition(shield.position.clone()).y < 0.9
      && !you.ring.visible && you.actor.root.position.x < 18 && maren.actor.root.position.x > 20
      && [cup, shield, you.actor.root.getObjectByName('head')!, maren.actor.root.getObjectByName('head')!].every(onScreen);
  });
  await expect(page.locator('.dialogue')).toContainText('You drink for a while');
  await expect.poll(seated).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('You drink for a while');
  await expect.poll(seated).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('North road');
  await expect.poll(seated).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.marker:has-text("Warden Vane")')).toBeVisible();
  expect(await page.evaluate(() => ['second-drink', 'maren-shield'].map(n => window.redline.stage.world.getObjectByName(n)?.visible))).toEqual([false, false]);
});

test('Maren takes the shield off her spare seat when she joins', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'kettle', tale([]));
  await reach(page, '.marker:has-text("soldier drinking")');
  await expect(page.locator('.dialogue')).toContainText('shield propped');
  const shield = () => page.evaluate(() => window.redline.stage.world.getObjectByName('maren-shield')?.visible);
  expect(await shield()).toBe(true);
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('soldiers-stool'))).toBe(true);
  await reach(page, '[data-choice=drink]');
  const height = () => page.evaluate(() => {
    const o = window.redline.stage.world.getObjectByName('maren-shield')!;
    return o.getWorldPosition(o.position.clone()).y;
  });
  await expect.poll(height).toBeGreaterThan(0.94);
  await page.locator('.dialogue .next').tap();
  await expect.poll(height).toBeLessThan(0.9);
  await reach(page, '.dialogue:has-text("I’ll see you as far as Thornwood") .next');
  await expect.poll(shield).toBe(false);
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('soldiers-stool'))).toBe(false);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.marker:has-text("Warden Vane")')).toBeVisible();
  expect(await shield()).toBe(false);
});

test('Vane leaves two marks in the ale and the payment leaves the barrel only once', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStory(page, 'kettle', tale([]));
  const table = () => page.evaluate(() => {
    const { stage } = window.redline, tally = stage.world.getObjectByName('watch-tally')!;
    return { tally: tally.visible, gone: !stage.world.getObjectByName('lost-wardens')!.visible,
      supplies: stage.world.getObjectByName('wardens-pay')!.visible };
  });
  await reach(page, '.marker:has-text("Warden Vane")');
  await expect(page.locator('.dialogue')).toContainText('I wrote');
  expect(await table()).toMatchObject({ tally: false, supplies: true });
  await reach(page, '[data-choice=press]');
  await reach(page, '.dialogue:has-text("One of them won’t stop") .next');
  await expect(page.locator('.dialogue')).toContainText('six little strokes');
  await expect.poll(table).toEqual({ tally: true, gone: true, supplies: true });
  await reach(page, '.dialogue:has-text("Before you take the north road") .next');
  await expect(page.locator('.marker:has-text("north road")')).toBeVisible();
  expect(await table()).toEqual({ tally: true, gone: true, supplies: false });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.marker:has-text("north road")')).toBeVisible();
  expect(await table()).toEqual({ tally: true, gone: true, supplies: false });
});

test('the survivor by the Kettle fire teaches the watch knock once and stays in the room', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'kettle', tale([]));
  await reach(page, '.dialogue:has-text("notice on the door") .next');
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('kettle-door'))).toBe(true);
  const spoon = page.locator('.marker:has-text("The tapping spoon")');
  await expect(spoon).toHaveCount(0);
  await page.locator('.marker:has-text("Warden Vane")').tap();
  await reach(page, '[data-choice=yes]');
  await reach(page, '.dialogue:has-text("Before you take the north road") .next');
  await expect(spoon).toHaveAttribute('data-purpose', 'lead');
  await expect(spoon).toContainText('Tern');
  await spoon.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Warden Tern');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Two short knocks');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    return ['tern-bowl', 'tapping-spoon'].every(id => {
      const part = stage.world.getObjectByName(id)!;
      const p = stage.project(part.getWorldPosition(part.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    });
  })).toBe(true);
  await reach(page, '.dialogue:has-text("Loose stone") .next');
  await expect(page.locator('.marker:has-text("north road")')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.marker:has-text("north road")')).toBeVisible();
  await expect(spoon).toHaveCount(0);
  expect(await page.evaluate(() => window.redline.stage.units.has('tern'))).toBe(true);
  expect((await saved(page)).tale.flags).toContain('tern-knock');
});

test('Tern’s knock can relieve the watch without a fight, including after a fold and reload', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'thornwood', tale(['maren'], w => w.flag('tern-knock')), 7, { largeText: true });
  await reach(page, '[data-choice=knock]');
  await reach(page, '.dialogue:has-text("saluted") .next');
  const answer = page.locator('[data-choice=relieve]');
  await expect(answer).toContainText('No fight');
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await answer.tap();
  await reach(page, '.marker:has-text("Open chest")');
  await expect(page.locator('.dialogue')).toContainText('Lucky Token');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Lucky Token');
  // The cousins are still at the fire when we return to the open chest.
  expect(await page.evaluate(() => ['foe-0', 'foe-1'].every(id => window.redline.stage.units.get(id)?.actor.root.visible))).toBe(true);
  await page.locator('.dialogue .next').tap();
  const stone = page.locator('.marker:has-text("Loose stone")');
  await expect(stone).toHaveAttribute('data-purpose', 'lead');
  await page.getByRole('button', { name: 'The story so far' }).tap();
  await expect(page.locator('.current-page .lead')).toContainText('whistle');
  await page.getByRole('button', { name: /^Close/ }).first().tap();
  await stone.tap();
  await expect(page.locator('.dialogue')).toContainText('COYLE');
  await reach(page, '.marker:has-text("Go down")');
  await expect(page.locator('.dialogue')).toContainText('Red hood');
  const { tale: t } = await saved(page);
  expect(t.bonds.fizzwick.standing).toBe('along');
  expect(t.flags).toEqual(expect.arrayContaining(['watch-relieved', 'goblin-friends', 'watch-whistle']));
  expect(t.deeds.some(line => line.startsWith('Battle loot'))).toBe(false);
  expect(t.silver).toBe(0);
  expect(t.pack).toEqual([{ id: 'token', stamp: 'dawn', source: 'Thornwood chest' }]);
});

test('the watch signal still lets you fight alongside the cousins', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'thornwood', tale(['maren', 'brannoch'], w => w.flag('tern-knock')), 7, { lessons: false });
  await reach(page, '[data-choice=knock]');
  await reach(page, '[data-choice=stand-watch]');
  await reach(page, '.dialogue:has-text("OUR stairs") .next');
  await expect.poll(() => page.evaluate(() => window.redline.battle?.e.creatures
    .filter(c => c.guest && c.side === 'party').map(c => c.name).sort())).toEqual(['Dreg', 'Nettle']);
  expect((await saved(page)).tale.flags).not.toContain('watch-relieved');
});

for (const [method, words] of [
  ['house-open', 'blue chalk'], ['watch-returned', 'whistle'], ['town-ferry', 'ferry'],
  ['street-beds', 'O Street'], ['street-keys', 'keys'], ['street-peace', 'beer'],
] as const) {
  test(`Denise hears how the party stopped the shooting on M Street · ${method}`, async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 545 });
    await openStory(page, 'last-train', tale(['maren', 'pip', 'grukka', 'fizzwick'], w => {
      w.muster(['maren', 'pip', 'grukka']);
      w.flag('street-peace'); w.flag(method);
    }), 7, { largeText: true });
    const next = page.locator('.dialogue:visible .next');
    await next.tap();
    await next.tap();
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
    await expect(page.locator('.dialogue:visible')).toContainText(words);
    await expect(page.locator('.dialogue:visible')).not.toContainText('singing');
    await expect.poll(() => lost(page, '.dialogue')).toEqual([]);
  });
}

test('the girl with the rake finishes the blue path and stops the fighting on M Street', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'street', tale(['pip', 'maren', 'grukka'], w => {
    w.flag('house-pip-ilyrene'); w.flag('house-path');
  }), 7, { largeText: true });
  await reach(page, '[data-choice=draw-road]');
  const talk = page.locator('.dialogue:visible');
  const family = async () => {
    await expect(page.locator('.speaker-name')).toHaveText('The girl with the rake');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const child = stage.units.get('extra-rake')!.actor.root;
      const mother = stage.units.get('extra-miriam')!.actor.root;
      const road = stage.world.getObjectByName('chalk-road');
      if (!road || !child.getObjectByName('garden-rake')) return false;
      return [child.getObjectByName('head')!, mother.getObjectByName('head')!, road].every(o => {
        const p = stage.project(o.getWorldPosition(o.position.clone()));
        return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
      });
    })).toBe(true);
    // Both the tarmac and the chalk use transparent textures. The tarmac can paint over the entire drawing.
    await expect.poll(() => page.evaluate(async () => {
      const { stage } = window.redline;
      const canvas = stage.renderer.domElement, gl = stage.renderer.getContext();
      const frame = stage.renderer.info.render.frame;
      while (stage.renderer.info.render.frame === frame) await new Promise(requestAnimationFrame);
      const road = stage.world.getObjectByName('chalk-road')!;
      const p = stage.project(road.localToWorld(road.position.clone().set(-0.78, 0, 0.48)));
      const pixels = new Uint8Array(12 * 12 * 4);
      gl.readPixels(p.x * canvas.width / canvas.clientWidth - 6, canvas.height - p.y * canvas.height / canvas.clientHeight - 6, 12, 12, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let blue = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 2]! > 175 && pixels[i + 2]! > pixels[i]! + 24) blue++;
      return blue;
    })).toBeGreaterThan(4);
  };
  await family();
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await family();
  await talk.locator('.next').tap();
  await expect(talk).toContainText('blue');
  await talk.locator('.next').tap();
  await expect(talk).toContainText('First bed');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const archer = stage.units.get('extra-aldis')!.actor.root, mother = stage.units.get('extra-miriam')!.actor.root;
    return [archer.getObjectByName('head')!, mother.getObjectByName('head')!, archer.getObjectByName('bow')!].every(o => {
      const p = stage.project(o.getWorldPosition(o.position.clone()));
      return o.visible && document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    });
  })).toBe(true);
  await reach(page, '.dialogue:has-text("arrow off the string") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(['house-open', 'street-peace']));
  await page.locator('.open-pack').tap();
  await page.locator('.pack-views').getByText('Story', { exact: true }).tap();
  await expect(page.locator('[data-icon=chalk]')).toContainText('two towns');
});

test('Hob keeps a place for Vane if the party saves its night ferry pass for M Street', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'street', tale(['maren', 'brannoch', 'pip'], w => {
    for (const flag of ['paper-boat', 'ferry-pass', 'toll-paid', 'watch-whistle', 'minute-returned', 'cause']) w.flag(flag);
  }), 7, { largeText: true });
  await reach(page, '[data-choice=town-ferry]');
  await expect(page.locator('.speaker-name')).toHaveText('Hob Arden');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Warden Vane');
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.speaker-name')).toHaveText('Warden Vane', { timeout: 20_000 });
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Hob Arden');
  await expect(page.locator('.dialogue')).toContainText('No crusts');
  await reach(page, '.dialogue:has-text("arrow off the string") .next');
  await page.locator('.open-pack').tap();
  await page.locator('.pack-views').getByText('Story', { exact: true }).tap();
  await expect(page.locator('.story-items')).toContainText('Ferry stub');
  await expect(page.locator('.story-items')).not.toContainText('Night ferry pass');
  const outcome = (await saved(page)).tale;
  expect(outcome.flags).toEqual(expect.arrayContaining(['street-peace', 'town-ferry']));
  expect(outcome.deeds.filter(s => s.includes('night ferry'))).toHaveLength(1);
  expect(outcome.aboard).toBe(0);
});

test('a punched ferry pass cannot be spent again on M Street', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 700 });
  await openStory(page, 'street', tale([], w => { w.flag('ferry-pass'); w.flag('ferry-crossed'); }));
  await reach(page, '.dialogue:has-text("somebody else’s to look after") .next');
  await expect(page.locator('[data-choice=talk]')).toBeVisible();
  await expect(page.locator('[data-choice=town-ferry]')).toHaveCount(0);
});

// Check the brass in the actual frame. Both stamps exist in the model even
// when Coyle covers one, and neither should end up under the dialogue.
const whistleStamps = (page: Page) => page.evaluate(async () => {
  const { stage } = window.redline;
  const plate = stage.world.getObjectByName('watch-stamps');
  if (!plate) return [];
  const canvas = stage.renderer.domElement, gl = stage.renderer.getContext();
  const frame = stage.renderer.info.render.frame;
  while (stage.renderer.info.render.frame === frame) await new Promise(requestAnimationFrame);
  return [-0.395, 0.395].map(x => {
    const p = stage.project(plate.localToWorld(plate.position.clone().set(x, 0, 0)));
    if (document.elementFromPoint(p.x, p.y) !== canvas) return 'obscured';
    const pixels = new Uint8Array(8 * 8 * 4);
    gl.readPixels(p.x * canvas.width / canvas.clientWidth - 4, canvas.height - p.y * canvas.height / canvas.clientHeight - 4, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let brass = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i]! > 180 && pixels[i + 1]! > 115) brass++;
    return brass > 8 ? 'brass' : 'covered';
  });
});

test('Nettle speaks up for the party that relieved the watch and the log remembers Coyle', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 660 });
  await openStory(page, 'street', tale([], w => {
    for (const key of ['goblin-friends', 'watch-relieved', 'watch-whistle']) w.flag(key);
  }));
  await reach(page, '.dialogue:has-text("somebody else’s to look after") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Nettle');
  await expect(page.locator('.dialogue')).toContainText('let the dead go home');
  await reach(page, '[data-choice=watch]');
  await reach(page, '.dialogue:has-text("His thumb") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Warden Coyle');
  await page.getByRole('button', { name: 'The story so far' }).tap();
  await expect(page.locator('.last-line .byline .face')).toBeVisible();
  await expect(page.locator('.last-line')).toContainText('Warden Coyle');
});

test('Coyle recognizes his brother’s whistle and stands down on M Street', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'street', tale([], w => w.flag('watch-whistle')));
  await reach(page, '[data-choice=watch]');
  await expect(page.locator('.dialogue')).toContainText('His thumb');
  await expect.poll(() => whistleStamps(page)).toEqual(['brass', 'covered']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('His thumb');
  await expect.poll(() => whistleStamps(page)).toEqual(['brass', 'covered']);
  await reach(page, '.dialogue:has-text("His thumb") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Warden Coyle');
  expect(await whistleStamps(page)).toEqual([]);
  const bows = () => page.evaluate(() => {
    const { stage } = window.redline;
    return {
      held: [...stage.units].filter(([id, u]) => id.startsWith('foe-') && u.actor.root.getObjectByName('bow')?.visible).length,
      down: stage.world.getObjectByName('lowered-bows')?.children.length ?? 0,
    };
  });
  expect(await bows()).toEqual({ held: 3, down: 0 });
  await reach(page, '.dialogue:has-text("End of watch") .next');
  expect(await bows()).toEqual({ held: 0, down: 3 });
  await reach(page, '.dialogue:has-text("arrow off the string") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(['street-peace', 'watch-returned']));
});

test('Thornwood spoils and the chest survive Continue without paying twice', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'thornwood', tale(['maren', 'brannoch'], w => w.flag('tern-knock')), 7, { challenge: 'easy', lessons: false });
  await reach(page, '[data-choice=fight]');
  const litStairs = () => page.evaluate(() => {
    const glow = window.redline.stage.world.getObjectByName('toll-light');
    if (!glow || !('intensity' in glow)) throw new Error('Missing light below the hatch');
    return Number(glow.intensity) > 0;
  });
  expect(await litStairs()).toBe(false);
  const looseStone = () => page.evaluate(() => window.redline.stage.world.getObjectByName('loose-stone')?.visible);
  expect(await looseStone()).toBe(true);
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('thornwood-bell'))).toBe(true);
  await page.locator('.dialogue .next').tap();
  await page.locator('.end:visible').waitFor({ timeout: 30000 });
  await playFight(page);
  const notice = page.locator('.dialogue .news');
  await expect(notice).toContainText('Battle loot');
  const won = (await saved(page)).trail.entries.find(e => e.k === 'fight')!;
  const checkLoot = async () => {
    await expect(notice.locator('.purse-gain')).toContainText(`+${3 * won.defeated!} silver`);
    const drops = notice.locator('[data-drop]');
    await expect(drops).toHaveCount(won.loot!.drops.length);
    for (const id of won.loot!.drops) {
      const drop = notice.locator(`[data-drop="${id}"]`);
      await expect(drop.locator('svg')).toBeVisible();
      await expect(drop).toContainText(BOONS[id]!.name);
      await expect(drop).toContainText(BOONS[id]!.text);
    }
    await expect(notice.locator(`[data-drop="${won.loot!.chest}"]`)).toHaveCount(0);
  };
  await checkLoot();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(notice).toContainText('Battle loot', { timeout: 20_000 });
  await checkLoot();
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue .purse-gain')).toHaveCount(0);
  await reach(page, '[data-choice=sorry]');
  const chest = page.getByRole('button', { name: 'Open chest' });
  await reach(page, '.marker:has-text("Loose stone")');
  expect(await litStairs()).toBe(true);
  await expect(page.locator('.dialogue')).toContainText('COYLE');
  expect(await looseStone()).toBe(false);
  await expect.poll(() => whistleStamps(page)).toEqual(['brass', 'brass']);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('COYLE');
  await expect.poll(() => whistleStamps(page)).toEqual(['brass', 'brass']);
  await reach(page, '.marker:has-text("Open chest")');
  expect(await whistleStamps(page)).toEqual([]);
  await expect(page.locator('.dialogue')).toContainText('Express Boots');
  await expect(page.locator('.dialogue')).toContainText('wrapped in a timetable');
  await inspectTreasure(page, 'boot-note');
  expect(await worn(page)).toEqual([]);
  await page.setViewportSize({ width: 751, height: 390 });
  await inspectTreasure(page, 'boot-note');
  expect(await worn(page)).toEqual([]);
  await page.setViewportSize({ width: 933, height: 610 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('+10 feet of Speed', { timeout: 20000 });
  await inspectTreasure(page, 'boot-note');
  expect(await worn(page)).toEqual([]);
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('chest_lid')!.rotation.x)).toBeLessThan(-1);
  await page.getByRole('button', { name: 'The story so far' }).tap();
  const recap = page.locator('.story-so-far');
  await expect(recap.locator('.chapter-print img')).toHaveAttribute('src', 'scenes/ruin.webp');
  await expect(recap.locator('.journey-facts')).toContainText(`${3 * won.defeated!} silver`);
  const parcel = won.loot!.chest!;
  const award = recap.locator(`[data-loot="${parcel}"]`);
  await expect(award).toContainText('Thornwood chest');
  await expect(award).toContainText(BOONS[parcel]!.name);
  await expect(award.locator('canvas')).toHaveAttribute('data-stamp', won.loot!.stamps![parcel]!);
  await expect(recap.locator('.deeds li', { hasText: 'Express Boots' }).first().locator('svg')).toBeVisible();
  await recap.getByRole('button', { name: 'Close' }).tap();
  // The parcel fits beside Continue on the fold. On a shorter screen,
  // tapping the story must reveal the item before leaving the chest.
  const panel = page.locator('.dialogue');
  await page.setViewportSize({ width: 751, height: 390 });
  await expect(panel.locator('.drop')).toBeInViewport({ ratio: 1 });
  await expect(panel.locator('.next')).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 520, height: 295 });
  await expect.poll(() => panel.evaluate(p => p.scrollHeight - p.clientHeight)).toBeGreaterThan(1);
  await panel.tap({ position: { x: 30, y: 22 } });
  await expect(panel.locator('.drop')).toBeInViewport();
  expect(await panel.evaluate(p => p.scrollTop)).toBeGreaterThan(0);
  await page.locator('.dialogue .next').tap();
  await page.setViewportSize({ width: 933, height: 610 });
  const down = page.getByRole('button', { name: 'Go down' });
  await expect(down).toBeVisible();
  expect(await emptyChest(page)).toBe(true);
  expect(await worn(page)).toEqual(['you/boots/footl', 'you/boots/footr']);
  const after = (await saved(page)).tale;
  const fight = (await saved(page)).trail.entries.find(e => e.k === 'fight')!;
  expect(fight.defeated).toBeGreaterThan(0);
  expect(after.silver).toBe(3 * fight.defeated!);
  expect(after.finds.you).toEqual(['boots']);
  expect(after.pack?.filter(f => f.source === 'Battle').map(f => f.id)).toEqual(fight.loot!.drops);
  expect(after.pack?.filter(f => f.source === 'Thornwood chest').map(f => f.id)).toEqual([fight.loot!.chest]);
  const rolled = after.pack!.find(f => f.id === fight.loot!.chest)!;
  expect(rolled.stamp).toBeTruthy();
  expect(rolled.stamp).toBe(fight.loot!.stamps![rolled.id]);
  expect(after.pack!.length).toBeGreaterThanOrEqual(2);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(down).toBeVisible({ timeout: 20000 });
  await expect(chest).toHaveCount(0);
  expect(await emptyChest(page)).toBe(true);
  expect(await worn(page)).toEqual(['you/boots/footl', 'you/boots/footr']);
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('toll-hatch')?.visible)).toBe(false);
  expect(await litStairs()).toBe(true);
  expect(await page.evaluate(() => window.redline.heroes.some(({ pos }) =>
    [11, 12].includes(pos.x) && [9, 10].includes(pos.y)))).toBe(false);
  expect((await saved(page)).tale.pack).toEqual(after.pack);
  await expect(page.locator('.marker:has-text("Loose stone")')).toHaveCount(0);
  expect(await looseStone()).toBe(false);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.pack-items')).toContainText('Thornwood Ruin');
  await page.locator('.pack').getByRole('button', { name: 'Story', exact: true }).tap();
  await expect(page.locator('.story-items')).toContainText('If the bell rings twice, run.');
  await expect(page.locator('.story-items')).toContainText('Coyle’s watch whistle');
  await expect(page.locator('.pack-item')).toHaveCount(0);
  await page.locator('.pack [data-back]').tap();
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
  await settled(page, { x: 10, y: 5 });
  const at = await page.evaluate(() => {
    const { stage } = window.redline;
    const lid = stage.world.getObjectByName('chest_lid')!;
    return stage.project(lid.localToWorld(lid.position.clone().set(0, 0.5, 0.55)));
  });
  await page.touchscreen.tap(at.x, at.y);
  await expect(page.locator('.dialogue')).toContainText('Express Boots');
  await inspectTreasure(page, 'boot-note');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.marker:has-text("Go down")')).toBeVisible();
  expect(await emptyChest(page)).toBe(true);
  expect((await saved(page)).tale.silver).toBe(5);
  await settled(page, { x: 12, y: 10 });
  const step = await page.evaluate(() => window.redline.stage.screenOf({ x: 12, y: 10 }));
  await page.touchscreen.tap(step.x, step.y);
  await expect.poll(async () => (await saved(page)).chapter).toBe('crypt');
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
    // A reconnect can take the full socket handshake window on a cold Worker.
    await expect(page.locator('.company')).toContainText('With Bob', { timeout: 20_000 });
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

test('Farragut opens on the station name, the vault and the train on a folded phone', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'farragut');
  await expect(page.locator('.dialogue')).toContainText('stone vault');
  for (const [width, height] of [[412, 570], [344, 882], [751, 390]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      return ['station-name', 'route-display'].every(id => {
        const sign = stage.world.getObjectByName(id)!;
        const p = stage.project(sign.getWorldPosition(sign.position.clone()));
        return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
      });
    })).toBe(true);
  }
});

test('the passenger Denise points out repeats a broken wave and the glass is in reach', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'farragut', tale(['brannoch'], w => w.flag('phone')), 1, { largeText: true });
  const next = page.locator('.dialogue .next');
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('far end');
  await next.tap();
  const radio = page.locator('.marker:has-text("woman with a radio")');
  await expect(radio).toHaveAttribute('data-purpose', 'lead');
  const before = await page.evaluate(() => window.redline.stage.units.get('foe-0')!.actor.root.position.toArray());
  await radio.tap();
  await expect(page.locator('.dialogue p').first()).toContainText('Denise Okafor');
  const crank = () => page.evaluate(() => {
    const { stage } = window.redline;
    const operator = stage.units.get('foe-1')!.actor.root;
    const pin = stage.world.getObjectByName('crank-pin');
    if (!pin) return null;
    const seen = ['station-radio', 'head'].map(n => operator.getObjectByName(n)!).concat(pin).every(o => {
      const p = stage.project(o.getWorldPosition(operator.position.clone()));
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    });
    return { seen, angle: pin.parent!.rotation.z, distance: operator.getObjectByName('handr')!.getWorldPosition(operator.position.clone()).distanceTo(pin.getWorldPosition(operator.position.clone())) };
  });
  const angles: number[] = [];
  await expect.poll(async () => {
    const state = await crank();
    if (!state?.seen || state.distance > 0.24) return false;
    angles.push(state.angle);
    return Math.max(...angles) - Math.min(...angles) > 0.4;
  }).toBe(true);
  await next.tap();
  const rider = () => page.evaluate(() => {
    const { stage } = window.redline;
    const root = stage.units.get('foe-0')!.actor.root;
    const point = (name: string) => stage.project(root.getObjectByName(name)!.getWorldPosition(root.position.clone()));
    const head = point('rush-hour-headphones'), hand = point('handr');
    return { visible: [head, hand].every(p => document.elementFromPoint(p.x, p.y) === stage.renderer.domElement),
      alone: !stage.units.get('foe-1')!.actor.root.visible, height: Math.round(hand.y - head.y) };
  });
  await expect(page.locator('.dialogue')).toContainText('headphones');
  await expect.poll(rider).toMatchObject({ visible: true, alone: true });
  const heights = new Set<number>();
  await expect.poll(async () => { heights.add((await rider()).height); return Math.max(...heights) - Math.min(...heights); }).toBeGreaterThan(12);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('headphones');
  for (const [width, height] of [[751, 390], [704, 850], [412, 570]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(rider).toMatchObject({ visible: true, alone: true });
  }
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  expect(await page.evaluate(() => window.redline.stage.units.get('foe-0')!.actor.root.position.toArray())).toEqual(before);
  const phone = page.locator('[data-choice=phone]');
  await expect(phone).toBeInViewport({ ratio: 1 });
  await phone.tap();
  await expect(page.locator('.dialogue')).toContainText('She reads the glass');
});

test('Denise shows the crank as she asks for six rounds, including after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'farragut', tale(['maren', 'brannoch', 'grukka'], w => w.grow({})), 11,
    { largeText: true, reduceMotion: true, lessons: false });
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=yes]');
  await reach(page, '.dialogue:has-text("shoe scrapes") .next');
  const panel = page.locator('.dialogue');
  await expect(panel).toContainText('that pipe in October');
  await panel.locator('.next').tap();
  for (const [width, height] of [[568, 320], [344, 545], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    if (width === 344) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
    }
    await expect(panel).toContainText('six rounds', { timeout: 30_000 });
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline, actor = stage.units.get('foe-1')!.actor;
      const pin = stage.world.getObjectByName('crank-pin')!;
      const grip = actor.root.getObjectByName('handr')!, point = pin.getWorldPosition(pin.position.clone());
      return actor.root.visible && grip.getWorldPosition(point.clone()).distanceTo(point) < 0.21 &&
        [actor.root.getObjectByName('head')!, pin].every(part => {
          const { x, y } = stage.project(part.getWorldPosition(point.clone()));
          return document.elementFromPoint(x, y) === stage.renderer.domElement;
        });
    })).toBe(true);
  }
});

test('Denise and the October repair tag stay in view while she warns about the leak', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'farragut', tale(['maren', 'brannoch', 'pip'], w => w.grow({})));
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=yes]');
  await reach(page, '.dialogue:has-text("shoe scrapes") .next');
  for (const [width, height] of [[412, 570], [751, 390], [344, 882], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    if (width === 751) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
    }
    await expect(page.locator('.dialogue')).toContainText('that pipe in October');
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const tag = stage.world.getObjectByName('october-repair')!;
      const actor = stage.units.get('foe-1')!.actor;
      const foot = actor.root.position.clone(), face = foot.clone().setY(actor.height * 0.75);
      return [foot, face, tag.getWorldPosition(foot.clone())].every(point => {
        const { x, y } = stage.project(point);
        return document.elementFromPoint(x, y) === stage.renderer.domElement;
      });
    })).toBe(true);
    expect(await lost(page, '.dialogue')).toEqual([]);
  }
});

async function rescuedPassengers(page: Page) {
  return page.evaluate(() => {
    const { stage } = window.redline;
    const visible = [...stage.units].filter(([id, u]) => {
      if (!id.startsWith('extra-rider-') || !u.actor.root.visible) return false;
      const pos = u.actor.root.position.clone();
      const { x, y } = stage.project(pos.setY(1.4 * u.actor.look.scale));
      return document.elementFromPoint(x, y) === stage.renderer.domElement;
    });
    const shoe = stage.world.getObjectByName('missing-shoe');
    return { passengers: visible.length, inHand: shoe?.parent?.name === 'handr' };
  });
}

for (const returned of [false, true]) test(`three short flashes bring help for the last car · ${returned ? 'receipt' : 'lamp'}`, async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'farragut', tale(['maren', 'brannoch', 'pip'], w => {
    w.grow({});
    if (returned) { w.flag('returned-lantern'); w.flag('taxi-return-0'); }
    else w.tale.pack = [{ id: 'lantern', source: 'Crypt chest', stamp: 'dawn' }];
  }), 7, { challenge: 'easy', lessons: false, reduceMotion: returned });
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=yes]');
  await reach(page, '.dialogue:has-text("six rounds") .next');
  await page.locator('.end:visible').waitFor();
  await playFight(page);
  await page.setViewportSize({ width: 412, height: 570 });
  await reach(page, '.dialogue:has-text("runs down the platform") .next');
  const lamp = page.locator('[data-choice=three-shorts]');
  await expect(lamp).toContainText(returned ? 'Receipt' : 'Track Lantern');
  await lamp.tap();
  if (returned) await expect(page.locator('.dialogue')).toContainText('my lamp back');
  await page.locator('.dialogue .next').tap();
  const light = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    const prop = world.getObjectByName('track-lamp');
    return { seen: !!prop, ink: !!prop?.getObjectByName('ink-dawn') };
  });
  await expect.poll(light).toEqual({ seen: true, ink: !returned });
  await expect(page.locator('.dialogue')).toContainText('Three short flashes');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Three short flashes');
  await expect.poll(light).toEqual({ seen: true, ink: !returned });
  const teaVisible = () => page.evaluate(() => {
    const { stage } = window.redline;
    const cart = stage.world.getObjectByName('tea-cart');
    if (!cart?.visible || !cart.getObjectByName('tea-steam')) return false;
    const { x, y } = stage.project(cart.position.clone().setY(1.6));
    return document.elementFromPoint(x, y) === stage.renderer.domElement;
  });
  await reach(page, '.dialogue:has-text("single line") .next');
  await expect.poll(teaVisible).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect.poll(() => rescuedPassengers(page)).toEqual({ passengers: 3, inHand: true });
  await reach(page, '.dialogue:has-text("man at the front") .next');
  await expect(page.locator('.dialogue')).toContainText('double up the cups');
  await expect.poll(teaVisible).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('double up the cups');
  await expect.poll(teaVisible).toBe(true);
  await reach(page, '.dialogue:has-text("sugar") .next');
  await expect(page.locator('.dialogue')).toContainText('Escalator');
  const s = await saved(page);
  expect(s.tale.flags).toEqual(expect.arrayContaining(['boarding-call', 'tea-call', 'riders-saved']));
  expect(s.trail.entries.filter(e => e.k === 'fight')).toHaveLength(1);
});

test('Denise can make a boarding call to get Ray and the passengers out without a second fight', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'farragut', tale(['maren', 'brannoch', 'pip'], w => { w.grow({}); w.flag('phone'); }), 7, { challenge: 'easy', lessons: false });
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=phone]');
  await reach(page, '.dialogue:has-text("six rounds") .next');
  await page.locator('.end:visible').waitFor();
  await playFight(page);
  await page.setViewportSize({ width: 412, height: 570 });
  await reach(page, '.dialogue:has-text("runs down the platform") .next');
  const call = page.locator('[data-choice=announce]');
  await expect(call).toContainText('Rescue all four without a fight');
  await call.tap();
  await reach(page, '.dialogue:has-text("Attention, customers") .next');
  const line = () => page.evaluate(() => {
    const { stage } = window.redline;
    const queue = [...stage.units].filter(([id]) => id.startsWith('extra-queue-'));
    return { count: queue.length, visible: queue.filter(([, u]) => {
      const { x, y } = stage.project(u.actor.root.position.clone().setY(1.4));
      return document.elementFromPoint(x, y) === stage.renderer.domElement;
    }).length, trapped: stage.world.getObjectByName('trapped-riders')!.visible };
  });
  await expect.poll(line).toEqual({ count: 5, visible: 5, trapped: true });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('dead form a line');
  await expect.poll(line).toEqual({ count: 5, visible: 5, trapped: true });
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('shoe');
  expect((await line()).trapped).toBe(false);
  await expect.poll(() => rescuedPassengers(page)).toEqual({ passengers: 3, inHand: true });
  await reach(page, '.dialogue:has-text("isn’t a train") .next');
  await expect(page.locator('.dialogue')).toContainText('explain the delay');
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('tea-cart'))).toBe(false);
  await expect(page.locator('.speaker-name')).toHaveText('Ray Castellano');
  await expect.poll(line).toEqual({ count: 5, visible: 5, trapped: false });
  await expect.poll(() => rescuedPassengers(page)).toEqual({ passengers: 0, inHand: false });
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('airport');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Escalator');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(['boarding-call', 'riders-saved', 'denise-trusts']));
  expect((await saved(page)).trail.entries.filter(e => e.k === 'fight')).toHaveLength(1);
});

test('alone at Farragut, Denise lifts the gate one notch per round and the next commuter arrives on three', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, 'farragut', tale([], w => w.grow({})), 7, { challenge: 'easy', lessons: false });
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=yes]');
  await reach(page, '.dialogue:has-text("six rounds") .next');
  const end = page.locator('.end:visible');
  await expect(end).toBeVisible();
  const gate = () => page.evaluate(() => window.redline.stage.world.getObjectByName('gate-arm')!.rotation.z);
  expect(await gate()).toBe(0);
  await end.tap();
  await expect.poll(gate).toBeCloseTo(Math.PI / 12);
  await expect(end).toBeVisible();
  await expect(page.getByRole('button', { name: /1 arriving in round 3/ })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(end).toBeVisible();
  expect(await gate()).toBeCloseTo(Math.PI / 12);
  await end.tap();
  await expect.poll(gate).toBeCloseTo(Math.PI / 6);
  await expect.poll(() => page.evaluate(() => window.redline.stage.units.has('foe-2'))).toBe(true);
});

test('Denise stays at the gate through the briefing, a saved fight and the rescue', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'farragut', tale(['maren', 'brannoch', 'pip'], w => w.grow({})), 7, { challenge: 'easy', lessons: false });
  await reach(page, '.marker:has-text("woman with a radio")');
  await expect(page.locator('.dialogue h2')).toHaveText('Denise Okafor');
  const radio = () => page.evaluate(() => {
    const { units, world } = window.redline.stage;
    return units.get('foe-1')?.actor.root.getObjectByName('station-radio')?.parent?.name === 'chest' &&
      world.getObjectsByProperty('name', 'station-radio').length === 1;
  });
  const commuter = () => page.evaluate(() => {
    const rider = window.redline.stage.units.get('foe-0')?.actor.root;
    return [rider?.getObjectByName('rush-hour-headphones')?.parent?.name, rider?.getObjectByName('commuter-bag')?.parent?.name];
  });
  expect(await radio()).toBe(true);
  expect(await commuter()).toEqual(['head', 'chest']);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue h2')).toHaveText('Denise Okafor', { timeout: 30_000 });
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  await reach(page, '[data-choice=yes]');
  await reach(page, '.dialogue:has-text("six rounds") .next');
  const goal = page.locator('.goal button');
  const atGate = async () => {
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
    await expect(goal).toContainText('Denise');
    expect(await radio()).toBe(true);
    expect(await commuter()).toEqual(['head', 'chest']);
    await expect(page.locator('.line .ally button')).toHaveAccessibleDescription('Ally · Keep alive');
    await goal.tap();
    await settled(page);
    await expect(page.locator('.target-name')).toHaveText('Denise Okafor');
    await expect(page.locator('.target-name')).toBeInViewport();
    return page.evaluate(() => {
      const { stage, battle } = window.redline;
      const guard = battle!.e.creatures.find(c => c.name === 'Denise Okafor')!;
      const p = stage.screenOf(guard.pos);
      const wet = battle!.e.spills.filter(s => s.kind === 'water').flatMap(s => [...s.cells]).sort();
      const surface = stage.world.getObjectByName('water-surface') as import('three').Mesh;
      const points = surface.geometry.getAttribute('position');
      const drawn = Array.from({ length: points.count / 4 }, (_, i) => [points.getX(i * 4) / 2, points.getZ(i * 4) / 2].join(',')).sort();
      const spray = stage.world.getObjectByName('ceiling-drips') as import('three').InstancedMesh;
      const rings = stage.world.getObjectByName('splash-rings') as import('three').InstancedMesh;
      return { at: guard.pos, onMap: stage.units.has(guard.id), visible: document.elementFromPoint(p.x, p.y)?.tagName, guest: guard.guest,
        wet, drawn, sources: spray.count + rings.count };
    });
  };
  const gate = () => page.evaluate(() => window.redline.stage.world.getObjectByName('gate-arm')!.rotation.z);
  const before = await atGate();
  expect(before.wet.length).toBeGreaterThan(0);
  expect(before.drawn).toEqual(before.wet);
  expect(before.sources).toEqual(1 + before.wet.length / 4);
  expect(await gate()).toBe(0);
  await page.evaluate(() => window.redline.stage.look({ x: 23, y: 2 }, true));
  const backToGate = page.locator('.pointer.leader');
  await expect(backToGate).toBeVisible();
  await expect(backToGate).toHaveAccessibleName(/Denise/);
  await backToGate.tap();
  await expect(backToGate).toBeHidden();
  await expect(page.locator('.target-name')).toBeInViewport();
  expect(before).toMatchObject({ guest: true, visible: 'CANVAS', onMap: true });
  expect(Math.max(Math.abs(before.at.x - 5), Math.abs(before.at.y - 10))).toBe(1);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  expect(await atGate()).toEqual(before);
  await playFight(page);
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  await expect(page.locator('.dialogue')).toContainText('Gate’s up');
  expect(await gate()).toBeCloseTo(Math.PI / 2);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Gate’s up', { timeout: 30_000 });
  expect(await gate()).toBeCloseTo(Math.PI / 2);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('runs down the platform');
  const rescue = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    return { trapped: world.getObjectByName('trapped-riders')!.visible,
      door: world.getObjectByName('rescue-right')!.position.x,
      others: world.getObjectByName('train-right')!.position.x };
  });
  expect(await rescue()).toEqual({ trapped: true, door: 0, others: 0 });
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Ray Castellano');
  await expect(page.locator('.dialogue')).toContainText('Three people still breathing');
  await expect(page.locator('[data-choice=announce]')).toHaveCount(0);
  expect(await page.evaluate(() => {
    const { world } = window.redline.stage;
    return ['driver-jacket', 'station-radio'].map(part => world.getObjectsByProperty('name', part).length);
  })).toEqual([1, 1]);
  const decision = await page.evaluate(() => localStorage.getItem('redline.save.v1')!);
  await page.locator('[data-choice=leave]').tap();
  expect(await rescue()).toEqual({ trapped: true, door: 0, others: 0 });
  await page.locator('.dialogue .next').tap();
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  // Take the other branch from the same real save and make sure only Ray's door opens.
  await page.setViewportSize({ width: 412, height: 570 });
  await page.evaluate(data => localStorage.setItem('redline.save.v1', data), decision);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '[data-choice=back]');
  await expect(page.locator('.dialogue')).toContainText('crowbar');
  expect(await rescue()).toEqual({ trapped: false, door: 0.93, others: 0 });
  await expect.poll(() => rescuedPassengers(page)).toEqual({ passengers: 3, inHand: false });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('crowbar', { timeout: 30_000 });
  expect(await rescue()).toEqual({ trapped: false, door: 0.93, others: 0 });
  await expect.poll(() => rescuedPassengers(page)).toEqual({ passengers: 3, inHand: false });
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const door = stage.world.getObjectByName('rescue-right')!;
    const panel = door.children[0] as import('three').Mesh;
    panel.geometry.computeBoundingBox();
    const center = panel.geometry.boundingBox!.getCenter(panel.position.clone());
    const p = stage.project(panel.localToWorld(center));
    return document.elementFromPoint(p.x, p.y)?.tagName;
  })).toBe('CANVAS');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Cover me');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.goal button')).toContainText('Ray');
  expect(await rescuedPassengers(page)).toEqual({ passengers: 0, inHand: false });
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('missing-shoe') === undefined)).toBe(true);
});

test('Thornwood glass is in the pack and Denise identifies the message without spoiling it first', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'farragut', tale(['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'], w => w.flag('phone')));
  const pack = page.getByRole('button', { name: 'Pack', exact: true });
  const items = page.locator('.story-items');
  const close = page.locator('.pack [data-back]');
  await pack.tap();
  await expect(items).toContainText('Black glass from Thornwood');
  await expect(items).not.toContainText('Marcus');
  expect(await page.locator('.pack .panel').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await close.tap();
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=phone]');
  await expect(page.locator('.dialogue')).toContainText('She reads the glass');
  const reading = () => page.evaluate(() => {
    const hand = window.redline.stage.world.getObjectByName('denise-hand');
    return hand?.getObjectByName('glass-thumb')?.visible && hand?.getObjectByName('save-me-a-plate')?.visible;
  });
  expect(await reading()).toBe(true);
  await pack.tap();
  await expect(items).not.toContainText('Marcus');
  await close.tap();
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Marcus');
  expect(await reading()).toBeUndefined();
  await pack.tap();
  await expect(items).toContainText('Denise’s phone');
  await expect(items).toContainText('Marcus');
  await close.tap();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await pack.tap();
  await expect(items).toContainText('Marcus');
});

for (const returned of [false, true]) test(`Pip turns the ticket over and only gives you the badge once · returned ${returned}`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'siding-2', tale(['pip', 'brannoch', 'maren'], w => {
    w.regard('pip', 2);
    if (returned) w.flag('badge-used');
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Pip")');
  const next = page.locator('.dialogue .next');
  const prop = (id: string) => page.evaluate(id => {
    const { stage } = window.redline;
    const part = stage.world.getObjectByName(id);
    if (!part?.visible) return false;
    const p = stage.project(part.getWorldPosition(part.position.clone()));
    return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
  }, id);
  await expect.poll(() => prop('cold-pocket')).toBe(true);
  await next.tap();
  await expect.poll(() => prop('one-way-ticket')).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('P hooks down');
  await expect.poll(() => page.evaluate(() =>
    window.redline.stage.world.getObjectByName('one-way-ticket')?.rotation.y ?? 0)).toBeCloseTo(Math.PI, 1);
  await next.tap();
  expect(await prop('one-way-ticket')).toBe(false);
  await next.tap();
  if (!returned) {
    await expect.poll(() => prop('tin-relief')).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect.poll(() => prop('tin-relief')).toBe(true);
    await reach(page, '.dialogue:has-text("somebody’s turn") .next');
  }
  await expect(page.locator('[data-choice=no]')).toBeVisible();
  expect(await prop('tin-relief')).toBe(false);
  await page.locator('[data-choice=no]').tap();
  const flags = (await saved(page)).tale.flags;
  expect(flags).toContain('ticket');
  expect(flags.includes('badge')).toBe(!returned);
});

test('the Tollkeeper pins the badge on you and the Motorman takes it in exchange for safe passage', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  const badge = (holder: string, partner?: string) => expect.poll(() => page.evaluate(({ holder, partner }) => {
    const { stage } = window.redline;
    const coat = stage.units.get(holder)?.actor.root;
    const pin = coat?.getObjectByName('tin-relief');
    if (!coat?.visible || !pin?.visible) return false;
    const seen = (thing: typeof pin) => {
      const p = stage.project(thing.getWorldPosition(thing.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    };
    if (!seen(pin) || !seen(coat.getObjectByName('head')!)) return false;
    if (!partner) return true;
    const other = stage.units.get(partner)?.actor.root;
    return !!other?.visible && seen(other.getObjectByName('head')!) && other.position.distanceTo(coat.position) < 2.3;
  }, { holder, partner })).toBe(true);
  await openStory(page, 'mall', tale(['pip'], w => w.regard('pip', 2)));
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await reach(page, '[data-choice=badge]');
  await badge('pip', 'foe-0');
  const next = page.locator('.dialogue .next');
  await next.tap();
  await badge('foe-0', 'pip');
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('The Tollkeeper');
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('ring of keys');
  await badge('you', 'foe-0');
  expect(await page.evaluate(() => {
    const { units } = window.redline.stage;
    const keeper = units.get('foe-0')!.actor.root;
    return !!units.get('you')!.actor.root.getObjectByName('toll-keys')
      && !keeper.getObjectByName('head')!.getObjectByName('toll-cap') && !!keeper.getObjectByName('toll-book');
  })).toBe(true);
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  expect(await page.evaluate(() => window.redline.stage.units.has('foe-0'))).toBe(false);
  const received = (await saved(page)).tale;
  await openStory(page, 'last-train', received);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items')).toContainText('Tin relief badge');
  await expect(page.locator('.story-items')).toContainText('The Tollkeeper’s keys');
  await page.locator('.pack [data-back]').tap();
  await reach(page, '[data-choice=badge]');
  await expect(page.locator('.dialogue')).toContainText('to see if it comes off');
  await badge('foe-0');
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await badge('foe-0');
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items')).not.toContainText('Tin relief badge');
  await expect(page.locator('.story-items')).toContainText('The Tollkeeper’s keys');
  await page.locator('.pack [data-back]').tap();
  await reach(page, '.dialogue:has-text("I’d stopped looking") .next');
  await expect(page.locator('.dialogue')).toContainText('sits down on the step');
  await badge('foe-0');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const guard = stage.units.get('foe-1')!.actor.root;
    const step = stage.world.getObjectByName('train-step')!;
    const punch = guard.getObjectByName('ticket-punch')!;
    const p = punch.getWorldPosition(punch.position.clone());
    const screen = stage.project(p.clone());
    return guard.visible && step.visible && guard.position.distanceTo(step.position) < 1.1
      && p.distanceTo(guard.getObjectByName('handr')!.getWorldPosition(p.clone())) < 0.18
      && document.elementFromPoint(screen.x, screen.y)?.tagName === 'CANVAS';
  })).toBe(true);
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('They’ve stopped shaking');
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('The Motorman');
  await badge('extra-driver');
  const platform = await page.evaluate(() => [...window.redline.stage.units.keys()]);
  expect(platform).toEqual(expect.arrayContaining(['extra-driver', 'extra-violet']));
  expect(platform).not.toContain('foe-0');
  await reach(page, '.marker:has-text("Step aboard")');
  await expect.poll(async () => (await saved(page)).chapter).toBe('doors');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    return !stage.world.getObjectByName('train-step')
      && !!stage.units.get('extra-driver')?.actor.root.getObjectByName('tin-relief');
  })).toBe(true);
});

test('on the express the Motorman salutes without claiming a badge', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'last-train', tale(['pip'], w => {
    w.board(18); w.flag('hands'); w.flag('badge');
  }), 7, { reduceMotion: true });
  await reach(page, '.dialogue:has-text("All seats taken") .next');
  await expect(page.locator('.dialogue')).toContainText('brim of his cap');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const root = stage.units.get('foe-0')!.actor.root;
    const tip = root.getObjectByName('handr')!.getWorldPosition(root.position.clone());
    const head = root.getObjectByName('head')!.getWorldPosition(root.position.clone());
    const p = stage.project(tip.clone());
    return tip.y > head.y + 0.3 && tip.distanceTo(head) > 0.58
      && document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS' && !root.getObjectByName('tin-relief');
  })).toBe(true);
  await page.locator('.dialogue .next').tap();
  expect((await saved(page)).tale.flags).not.toContain('motorman-badge');
});

async function expectCastInView(page: Page, ids: string[]) {
  await expect.poll(() => page.evaluate(ids => {
    const { stage } = window.redline;
    return ids.every(id => {
      const actor = stage.units.get(id)?.actor;
      if (!actor?.root.visible) return false;
      const { position } = actor.root;
      const point = (height: number) => stage.project(position.clone().setY(position.y + height * actor.look.scale));
      const face = point(1.62), waist = point(0.78);
      return Math.hypot(waist.x - face.x, waist.y - face.y) > 10 &&
        [face, waist].every(q => document.elementFromPoint(q.x, q.y)?.tagName === 'CANVAS');
    });
  }, ids)).toBe(true);
}

for (const together of [true, false]) test('Marcus and Denise share the window even across a reload · both aboard ' + together, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'doors', tale(['grukka'], w => {
    w.flag('marcus'); w.flag('riders-saved'); w.flag('street-peace'); w.flag('radio-air');
    if (together) w.bury('denise');
  }), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("empty seat") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Marcus Okafor');
  const both = ['extra-denise', 'extra-marcus'];
  await expectCastInView(page, both);
  await page.locator('.dialogue .next').tap();
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  await expect(page.locator('.dialogue')).toContainText(together ? 'off the clock' : 'got your message');
  await expectCastInView(page, both);
  await page.locator('.dialogue .next').tap();
  await expect.poll(() => page.evaluate(() => window.redline.stage.units.get('grukka')!.actor.root.visible)).toBe(true);
});

test('the Reeds hold hands between the seats even when the last car is crowded', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'doors', tale(['brannoch', 'maren', 'ilyrene'], w => {
    for (const key of ['volunteers', 'names-read', 'marcus', 'street-peace', 'night-mail']) w.flag(key);
  }), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("open it again") .next');
  await expect(page.locator('.dialogue')).toContainText('holding hands');
  await expect.poll(() => page.evaluate(() => {
    const stage = window.redline.stage;
    const a = stage.units.get('extra-violet')?.actor.root, b = stage.units.get('extra-len')?.actor.root;
    if (!a?.visible || !b?.visible) return false;
    const hand = (r: typeof a, side: string) => r.getObjectByName('hand' + side)!.getWorldPosition(r.position.clone());
    const near = Math.min(...['l', 'r'].flatMap(i => ['l', 'r'].map(j => hand(a, i).distanceTo(hand(b, j)))));
    return near < 0.28 && [a, b].every(r => {
      const p = stage.project(r.getObjectByName('head')!.getWorldPosition(r.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    });
  })).toBe(true);
  await page.locator('.dialogue .next').tap();
  const trio = ['extra-tomas', 'extra-ede', 'extra-lisbet'];
  await expectCastInView(page, trio);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Tomas');
  await expectCastInView(page, trio);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Ede');
  await expectCastInView(page, trio);
});

test('Farragut volunteers leave only after their names are read and the Reeds meet on board', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'last-train', tale([], w => { w.flag('cause'); w.flag('denise-owes'); w.board(5); }), 7, { pace: 5 });
  const platform = () => page.evaluate(() => {
    const stage = window.redline.stage, cars = stage.world.getObjectByName('train-cars')!;
    return { violet: stage.units.has('extra-violet'), train: cars.visible, x: cars.position.x, alert: stage.world.getObjectByName('platform-alert')!.visible,
      crowded: cars.getObjectByName('crowded-windows')!.visible, open: cars.getObjectByName('train-right')!.position.x > 0.9 };
  });
  const line = page.locator('.dialogue'), next = line.locator('.next');
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await next.waitFor();
  };
  await reach(page, '[data-choice=tell]');
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Violet Reed');
  expect(await platform()).toMatchObject({ violet: true, train: false, alert: true });
  await next.tap();
  await next.tap();
  await expect(line).toContainText('Thirteen people');
  await expect(line.locator('[data-choice=stop]')).toContainText('Nobody here has to die');
  await line.locator('[data-choice=read]').tap();
  await expect(line).toContainText('radio repeats');
  await resume();
  await expect(line).toContainText('radio repeats');
  expect(await platform()).toMatchObject({ violet: false, train: false, alert: true });
  await next.tap();
  await next.tap();
  await expect(line).toContainText('8:47 comes in');
  expect(await platform()).toEqual({ violet: false, train: true, alert: false, x: 0, crowded: true, open: false });
  await next.tap();
  await expect(line).toContainText('The doors open');
  await resume();
  expect(await platform()).toMatchObject({ train: true, alert: false, x: 0, crowded: true, open: true });
  expect(await page.evaluate(() => {
    const actor = window.redline.stage.units.get('foe-0')!.actor;
    return [actor.root.visible, actor.root.position.x, actor.root.position.z];
  })).toEqual([true, 29, 9]);
  await reach(page, '.dialogue:has-text("I did get up") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Violet Reed');
  await expect(line).toContainText('open it again');
});

for (const [seed, answer] of [[24, 'Back away'], [7, 'Fold the list']] as const) {
  test('asking for a single volunteer still lets you stop · ' + answer, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'last-train', tale([], w => { w.flag('cause'); w.flag('denise-owes'); w.board(17); }), seed, { pace: 5 });
    await reach(page, '[data-choice=tell]');
    if (seed === 7) {
      await reach(page, '.dialogue:has-text("finish the row") .next');
      await expect(page.locator('[data-choice=read]')).toContainText('Read Violet’s name.');
    } else await expect(page.locator('[data-choice=do]')).toContainText('Fight Denise');
    await expect(page.locator('[data-choice=stop]')).toContainText(answer);
    await page.locator('[data-choice=stop]').tap();
    await expect(page.locator('.dialogue')).toContainText('I understand');
    await reach(page, '[data-choice=tired]');
    expect(await page.evaluate(() => window.redline.stage.units.has('extra-violet'))).toBe(true);
  });
}

async function expectBootBells(page: Page, names: string[]) {
  await expectCastInView(page, ['fizzwick', ...names.map(name => 'extra-' + name)]);
  await expect.poll(() => page.evaluate(() => {
    const stage = window.redline.stage, bard = stage.units.get('fizzwick')!.actor.root;
    const held: string[] = [];
    bard.traverseVisible(part => {
      if (!part.name.startsWith('boot-bell-')) return;
      const bell = part.getWorldPosition(bard.position.clone());
      const p = stage.project(bell.clone());
      if (bell.y > 0.5 && document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS') held.push(part.name.slice(10));
    });
    return held.sort();
  })).toEqual(names);
}

test('both pairs of boots answer the bells on the last train after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'doors', tale(['fizzwick'], w => {
    w.flag('goblin-friends'); w.bury('nettle'); w.bury('dreg');
  }), 7, { reduceMotion: true, largeText: true });
  await reach(page, '.dialogue:has-text("saving that up") .next');
  await expect(page.locator('.dialogue')).toContainText('Two little bells');
  await expectBootBells(page, ['Dreg', 'Nettle']);
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expectBootBells(page, ['Dreg', 'Nettle']);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Doors closing');
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('boot-bell-Dreg'))).toBe(false);
});

for (const lost of ['nettle', 'dreg'] as const) {
  test(`Fizzwick carries the bell of a fallen ally from the fire to the train (${lost})`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'siding', tale(['fizzwick'], w => { w.flag('goblin-friends'); w.bury(lost); }));
    await reach(page, '.marker:has-text("Fizzwick")');
    await expect(page.locator('.dialogue')).toContainText(lost === 'nettle' ? 'Nettle’s boot' : 'Dreg’s boot');
    await reach(page, '.dialogue:has-text("you wear their bell") .next');
    await reach(page, '[data-choice=doomed]');
    await reach(page, '.dialogue:has-text("Two notes") .next');
    await openStory(page, 'doors', (await saved(page)).tale);
    await reach(page, lost === 'nettle' ? '.dialogue:has-text("clock as big as a house") .next' : '.dialogue:has-text("WASN’T an egg") .next');
    await expect(page.locator('.dialogue')).toContainText(lost === 'nettle' ? 'Nettle stamps twice' : 'Dreg stamps twice');
    await expectBootBells(page, [lost === 'nettle' ? 'Nettle' : 'Dreg']);
  });

  test(`Fizzwick remembers the right cousin when only ${lost} fell at Thornwood`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    const story = tale(['fizzwick'], w => { w.flag('clan-slain'); w.bury(lost); });
    await openStory(page, 'siding', story);
    await reach(page, '.marker:has-text("Fizzwick")');
    await reach(page, '[data-choice=who]');
    await expect(page.locator('.dialogue')).toContainText(lost === 'nettle' ? 'pie in the pocket' : 'wrong hat');
    await openStory(page, 'doors', story);
    await reach(page, '.dialogue:has-text("paper cup") .next');
    await expect(page.locator('.speaker-name')).toHaveText(lost === 'nettle' ? 'Nettle' : 'Dreg');
    await expect(page.locator('.dialogue')).toContainText(lost === 'nettle' ? 'clock as big as a house' : 'WASN’T an egg');
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('Doors closing');
  });
}

test('the Motorman counts the passenger who escaped through the blackboard', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'last-train', tale([], w => { w.flag('hands'); w.flag('alighted'); }));
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('A boy in a yellow coat');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    return ['extra-milo', 'extra-biscuit'].every(id => {
      const p = stage.project(stage.units.get(id)!.actor.root.position.clone().setY(0.82));
      return p.x > 35 && p.x < innerWidth - 35 && p.y > 75 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top - 22;
    });
  })).toBe(true);
  await reach(page, '.dialogue:has-text("thirty-two thousand times") .next');
  await expect(page.locator('.dialogue')).toContainText('checks his watch');
  const checking = () => page.evaluate(() => {
    const driver = window.redline.stage.units.get('foe-0')!.actor.root;
    const watch = driver.getObjectByName('pocket-watch')!, hand = driver.getObjectByName('handslotr')!;
    return watch.visible && watch.getWorldPosition(watch.position.clone()).distanceTo(hand.getWorldPosition(hand.position.clone())) < 0.2;
  });
  await expect.poll(checking).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('The Motorman');
  expect(await checking()).toBe(false);
  await expect(page.locator('.dialogue')).toContainText('where’s the fellow in the wet hat');
});

test('the Motorman stays clear of his name while you weigh his offer on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'last-train', tale([], w => w.flag('hands')), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("You’re late.") .next');
  await expect(page.locator('[data-choice=tired]')).toBeVisible();
  await expect(page.locator('.speaker-name')).toHaveText('The Motorman');
  for (const [width, height] of [[344, 545], [320, 480], [568, 320], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => {
      const stage = window.redline.stage, actor = stage.units.get('foe-0')!.actor;
      const face = stage.project(actor.root.position.clone().setY(actor.height * 0.74));
      const label = document.querySelector('.speaker-name')!.getBoundingClientRect();
      const gap = Math.max(label.left - face.x, face.x - label.right, face.y - label.bottom);
      return gap > 8 && label.left >= 0 && label.right <= innerWidth &&
        document.elementFromPoint(face.x, face.y)?.tagName === 'CANVAS' &&
        document.elementFromPoint(label.left + label.width / 2, label.top + label.height / 2)?.tagName === 'CANVAS';
    }), { message: String(width), timeout: 3000 }).toBe(true);
  }
});

test('saved riders are at the return platform and lost riders are in the last car', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'last-train', tale([], w => w.flag('riders-saved')));
  const speaker = page.locator('.speaker-name');
  const next = page.locator('.dialogue .next');
  const find = async (name: string) => {
    for (let i = 0; i < 12; i++) {
      await next.waitFor();
      if ((await page.locator('.dialogue h2').allTextContents()).includes(name)) break;
      await next.tap();
    }
    await expect(speaker).toHaveText(name);
    await expect(speaker).toBeInViewport();
  };
  await find('Denise Okafor');
  await find('Ray Castellano');
  await openStory(page, 'doors', tale([], w => { w.flag('marcus'); w.flag('riders-lost'); w.bury('dreg'); }));
  await find('Marcus Okafor');
  await find('Denise Okafor');
  await expect(page.locator('.dialogue')).toContainText('I got your message');
  await find('Ray Castellano');
  await expect(page.locator('.dialogue')).toContainText('turn round');
  await find('Dreg');
});

test('Ray remembers the reason you left, even if you changed your mind later', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'doors', tale([], w => {
    w.flag('riders-lost');
    w.flag('riders-counted');
    w.flag('marcus');
  }));
  await reach(page, '.dialogue:has-text("I got your message") .next');
  await expect(page.locator('.dialogue')).toContainText('Four fewer to find');
  await reach(page, '[data-choice=sit]');
  await reach(page, '.dialogue:has-text("never given her less than a seven") .next');
});

test('all five departures clear the story controls while choosing on a short or folded screen', async ({ page }) => {
  test.setTimeout(70_000);
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'local', tale(['maren', 'brannoch', 'pip', 'grukka', 'ilyrene', 'fizzwick'], w => {
    w.flag('returned-punch');
    w.flag('riders-saved');
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.dialogue .next').tap();
  await page.locator('.dialogue .next').tap();
  const ready = () => page.evaluate(() => {
    const stage = window.redline.stage, board = stage.world.getObjectByName('departures')!;
    const sign = board.getObjectByName('destination-list') as Mesh;
    const corners = sign.geometry.getAttribute('position');
    return board.userData.lines.length === 6 && [0, 1, 2, 3].every(i => {
      const p = stage.project(sign.localToWorld(sign.position.clone().fromBufferAttribute(corners, i)));
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    });
  });
  await page.locator('[data-choice=request]').waitFor();
  for (const [width, height] of [[344, 545], [751, 390], [820, 780], [1280, 760]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(ready).toBe(true);
  }
  await page.locator('[data-choice=request]').tap();
  await page.locator('[data-choice=back]').waitFor();
  await page.setViewportSize({ width: 320, height: 480 });
  await expect.poll(ready).toBe(true);
});

test('Pip sends medicine during the Conductor fight and Maren remembers at the Siding', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'crypt', tale(['maren', 'pip'], w => { w.tale.finds.pip = ['mail-tube']; }), 7,
    { challenge: 'easy', lessons: false, reduceMotion: true });
  await reach(page, '[data-choice=fight]');
  await reach(page, '.dialogue:has-text("Mind the lamp oil") .next');
  // Let the guards close in. Maren takes two hits before Pip gets a second turn.
  for (let i = 0; i < 3; i++) {
    await page.locator('.end:visible').tap();
    await page.waitForFunction(n => (window.redline.battle?.line.answers.length ?? 0) > n, i);
  }
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action=send-medicine]').tap();
  const p = await page.evaluate(async () => {
    const { battle, stage } = window.redline, pos = battle!.e.get('maren').pos;
    stage.look(pos, true);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return stage.screenOf(pos);
  });
  await page.touchscreen.tap(p.x, p.y);
  await page.locator('.tip button', { hasText: 'Send Medicine' }).tap();
  await expect.poll(() => page.evaluate(() => window.redline.battle?.line.report.aid?.method)).toBe('mail-tube');
  await playFight(page);
  await expect.poll(async () => (await saved(page)).trail.entries.find(e => e.k === 'fight')).toMatchObject({
    aid: { patient: 'maren', healer: 'pip', method: 'mail-tube', raised: false },
  });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '.marker:has-text("Through the doors")');
  await reach(page, '.dialogue:has-text("blue tube") .next');
  await expect(page.locator('.dialogue')).toContainText('At the bridge');
  await reach(page, '.dialogue:has-text("pockets") .next');
  await expect(page.locator('.dialogue')).toContainText('Two Knots');
  expect((await worn(page)).filter(id => id.includes('/knots/'))).toHaveLength(2);
});

test('the two promises at the Siding follow different companions when choosing the party', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'local', tale(['maren', 'brannoch', 'pip', 'grukka'], w => {
    w.afterFight({ falls: 0, fallen: [], living: 0, defeated: 0, aid: { healer: 'pip', patient: 'maren', method: 'healing', raised: false } });
    w.flag('two-knots');
    w.flag('cooked-dumplings');
  }), 7, { largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=skip]');
  await reach(page, '[data-choice=later]');
  await reach(page, '.bench [data-mate=pip]');
  const guard = page.locator('.bench .guard-pair');
  await expect(guard).toContainText('Bring Pip and Maren');
  await expect(page.locator('.bench .cook-pair')).toContainText('Make Room under Move');
  const roster = page.locator('.bench .panel');
  for (const [width, height] of [[320, 480], [568, 320], [751, 390]] as const) {
    await page.setViewportSize({ width, height });
    await roster.evaluate(el => { el.scrollTop = 0; });
    await expect.poll(() => roster.evaluate(el =>
      el.querySelector('[data-mate]')!.getBoundingClientRect().bottom <= el.querySelector('.row')!.getBoundingClientRect().top
    ), { message: `First companion is clear of the footer at ${width}`, timeout: 1500 }).toBe(true);
  }
  const lineup = roster.locator('.row .lineup');
  await expect(lineup).toHaveText('Maren and Brannoch');
  await page.locator('.bench [data-mate=brannoch]').tap();
  await page.locator('.bench [data-mate=pip]').tap();
  await expect(lineup).toHaveText('Maren and Pip');
  await expect(lineup).toBeInViewport({ ratio: 1 });
  await expect(guard).toContainText('Maren can shield Pip');
  await expect(page.locator('.bench .cook-pair')).toContainText('Bring Maren and Brannoch');
  await page.getByRole('button', { name: 'Go with 2' }).tap();
  await page.getByRole('button', { name: 'The story so far' }).tap();
  await expect(page.locator('.story-so-far .guard-pair')).toContainText('Maren can shield Pip');
  await page.getByRole('button', { name: 'Close' }).tap();
  await expect(page.locator('.dialogue')).toContainText('running express');
});

for (const [width, height] of [[344, 545], [751, 390]] as const) {
  test(`Maren calls to Pip as the red thread pulls taut at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 50, { pace: 2, lessons: false, reduceMotion: width === 751 });
    const fight = new Timeline({ scene: 'crypt', time: 'night', seed: 50,
      party: [
        { build: PREMADES.find(b => b.id === 'pip')!, at: { x: 10, y: 11 }, guardedBy: 'maren', state: { hp: 6 } },
        { build: PREMADES.find(b => b.id === 'maren')!, at: { x: 10, y: 12 } },
      ], foes: [{ id: 'wolf', at: { x: 11, y: 11 } }] });
    await page.evaluate(f => {
      const key = 'redline.save.v1', s = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, fight.save());
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Pip');
    const threadNote = page.locator('.dossier .teamwork');
    for (const friend of ['Maren', 'Pip']) {
      await page.locator('.party-rail .hero', { hasText: friend }).tap();
      await expect(threadNote).toContainText('Maren shields Pip');
      await expect(threadNote).toContainText('10 feet');
      await expect(threadNote).toContainText('4 damage');
      await page.locator('.dossier [data-back]').tap();
    }
    const caught = page.evaluate(() => new Promise(resolve => {
      const { stage } = window.redline;
      let thread = false;
      const watch = () => {
        thread ||= !!stage.effects.root.getObjectByName('knots-catch');
        const call = stage.overlay.querySelector('.bubble');
        const prevented = [...stage.overlay.querySelectorAll('.float')].find(el => el.textContent === 'Two Knots −4');
        if (call && prevented && getComputedStyle(prevented).visibility === 'visible') {
          const a = call.getBoundingClientRect(), b = prevented.getBoundingClientRect();
          const clear = a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left;
          resolve({ thread, call: call.textContent, clear });
        } else if (window.redline.battle?.e.active?.id === 'maren') resolve(null);
        else requestAnimationFrame(watch);
      };
      watch();
    }));
    await page.locator('.end:visible').tap();
    await expect(page.locator('.whose')).toContainText('Maren');
    expect(await page.evaluate(() => window.redline.battle!.line.report.caught)).toBe(true);
    expect(await caught).toEqual({ thread: true, call: 'Behind me, Pip!', clear: true });
    expect(await page.evaluate(() => window.redline.battle!.e.get('pip').hp)).toBe(2);
    await expect.poll(() => page.evaluate(() => !!window.redline.stage.effects.root.getObjectByName('knots-catch'))).toBe(false);
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Maren');
    expect(await page.evaluate(() => window.redline.battle!.line.report.caught)).toBe(true);
    await expect(page.locator('.bubble')).toHaveCount(0);
    await page.locator('.party-rail .hero', { hasText: 'Pip' }).tap();
    await expect(threadNote).toContainText('Used this fight');
  });
}

test('Pip still wears the thread in battle when Maren has gone', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'crypt', tale(['maren', 'pip'], w => {
    w.tale.aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: false };
    w.flag('two-knots');
    w.part('maren', 'gone');
  }), 7, { lessons: false, reduceMotion: true });
  await reach(page, '[data-choice=fight]');
  await reach(page, '.dialogue:has-text("Mind the lamp oil") .next');
  await expect(page.locator('.end:visible')).toHaveCount(1);
  expect((await worn(page)).filter(id => id.includes('/knots/'))).toEqual(['pip/knots/lowerarmr']);
  expect(await page.evaluate(() => window.redline.battle!.e.get('pip').guardedBy)).toBeUndefined();
});

test('after a close call Pip and Maren settle up at the fire, even after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding-2', tale(['maren', 'pip'], w => {
    w.tale.aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: false };
    w.flag('two-knots');
    w.afterFight({ falls: 0, defeated: 0, fallen: [], living: 0, caught: true });
  }), 7, { largeText: true, reduceMotion: true });
  const talk = page.locator('.dialogue:visible'), next = talk.locator('.next');
  await next.tap();
  await expect(talk).toContainText('both pockets');
  await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
  expect((await worn(page)).filter(id => id.includes('/knots/'))).toHaveLength(2);
  await next.tap();
  await expect(talk).toContainText('tomorrow');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('tomorrow');
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(() => lost(page, '.dialogue')).toEqual([]);
  await next.tap();
  await expect(page.locator('.marker')).not.toHaveCount(0);
});

test('both thread partners and their names clear the story controls on an open fold', async ({ page }) => {
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'siding-2', tale(['ilyrene', 'fizzwick'], w => {
    w.afterFight({ falls: 0, fallen: [], living: 0, defeated: 0, aid: { healer: 'ilyrene', patient: 'fizzwick', method: 'quilt', raised: false } });
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.dialogue')).toContainText('quilt');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const hat = stage.units.get('ilyrene')?.actor.root.getObjectByName('scholar_Hat');
    if (!hat) return false;
    const tip = stage.project(hat.localToWorld(hat.position.clone().set(-0.493, 1.94, -0.057)));
    return tip.y > document.querySelector('.exit')!.getBoundingClientRect().bottom;
  })).toBe(true);
  await reach(page, '.dialogue:has-text("my part") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Ilyrene Vash');
  const clear = () => page.evaluate(() => {
    const label = document.querySelector('.speaker-name')!.getBoundingClientRect();
    const bar = document.querySelector('.exit')!.getBoundingClientRect();
    return label.right < bar.left || label.top > bar.bottom;
  });
  await expect.poll(clear).toBe(true);
  await page.setViewportSize({ width: 980, height: 585 });
  await expect.poll(clear).toBe(true);
});

for (const [width, height, method] of [[344, 545, 'mail-tube'], [751, 390, 'quilt']] as const) {
  test(`two knots on the right wrists after healing with the ${method} at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'siding-2', tale(['maren', 'pip', 'brannoch'], w => {
      w.afterFight({ falls: 0, fallen: [], living: 0, defeated: 0, aid: { healer: 'pip', patient: 'maren', method, raised: true } });
    }), 5, { largeText: true, reduceMotion: width === 751 });
    const talk = page.locator('.dialogue:visible'), next = talk.locator('.next');
    await next.tap();
    await expect(talk).toContainText(method === 'mail-tube' ? 'blue tube' : 'quilt');
    const together = () => page.evaluate(() => {
      const { stage } = window.redline;
      return ['pip', 'maren'].every(id => {
        const root = stage.units.get(id)?.actor.root;
        if (!root?.visible) return false;
        const head = stage.project(root.getObjectByName('head')!.getWorldPosition(root.position.clone()));
        return document.elementFromPoint(head.x, head.y) === stage.renderer.domElement;
      });
    });
    await expect.poll(together).toBe(true);
    const thread = () => page.evaluate(() => !!window.redline.stage.world.getObjectByName('between-wrists'));
    expect(await thread()).toBe(true);
    expect((await worn(page)).some(id => id.includes('/knots/'))).toBe(false);
    await next.tap();
    await expect(talk).toContainText('At the bridge');
    await expect.poll(together).toBe(true);
    await next.tap();
    await expect(talk).toContainText('pockets');
    expect(await thread()).toBe(false);
    const knots = async () => (await worn(page)).filter(id => id.includes('/knots/')).sort();
    await expect.poll(knots).toEqual(['maren/knots/lowerarmr', 'pip/knots/lowerarmr']);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText('pockets');
    await expect.poll(together).toBe(true);
    await expect.poll(knots).toEqual(['maren/knots/lowerarmr', 'pip/knots/lowerarmr']);
    await next.tap();
    await expect(talk).toContainText('Two Knots');
    await page.locator('.open-pack').tap();
    const token = page.locator('.story-items [data-icon=knots]');
    await expect(token).toContainText('Maren prevents up to 4 damage');
    await token.scrollIntoViewIfNeeded();
    await expect(token).toBeInViewport();
    await page.locator('.pack [data-back]').tap();
    await next.tap();
    await expect(page.locator('.marker', { hasText: 'Lie down' })).toBeVisible();
    await expect.poll(knots).toHaveLength(2);
  });
}

for (const [source, width, height] of [['punch', 344, 545], ['receipt', 751, 390]] as const) {
  test(`request one extra local stop with the ${source} and keep the ticket at ${width}`, async ({ page }) => {
    test.setTimeout(100_000);
    await page.setViewportSize({ width, height });
    await openStory(page, 'local', tale(['maren', 'grukka', 'ilyrene'], w => {
      if (source === 'punch') {
        w.tale.pack = [{ id: 'punch', source: 'Crypt chest', stamp: 'porter' }];
        w.tale.equipped = { punch: 'maren' };
      } else w.flag('returned-punch');
    }), 7, { largeText: true, reduceMotion: source === 'receipt' });
    const tap = (id: string) => reach(page, '[data-choice=' + id + ']');
    const talk = page.locator('.dialogue');
    const offer = page.locator('[data-choice=request]');
    await tap('request');
    await expect(talk).toContainText('extra stop');
    await tap('back');
    await expect(talk).toContainText('Two stops left');
    await expect(offer).toContainText(source === 'punch' ? 'Ticket Punch' : 'receipt');
    if (source === 'receipt') {
      await tap('bridge');
      await tap('stand');
    }
    await tap('request');
    await tap('lecture');
    await expect(talk).toContainText('Lecture Hall B');
    await expect.poll(() => readableInsert(page, 'moon-ticket')).toBe(true);
    const before = await saved(page);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect.poll(() => readableInsert(page, 'moon-ticket')).toBe(true);
    expect((await saved(page)).trail.entries).toEqual(before.trail.entries);
    await page.locator('.open-pack').tap();
    const ticket = page.locator('.story-items [data-icon=moon]');
    await expect(ticket).toContainText('Lecture Hall B');
    if (source === 'punch') await expect(page.locator('[data-find=punch]')).toContainText('Equipped · Maren Holt');
    else await expect(page.locator('.story-items')).toContainText('Receipt · Ticket Punch');
    await page.locator('.pack [data-back]').tap();
    await tap('linnet');
    for (let i = 0; i < 14; i++) {
      await talk.locator('.next').waitFor();
      if ((await talk.innerText()).includes('waves back')) break;
      await talk.locator('.next').tap();
    }
    await expect(talk).toContainText('Ilyrene waves back');
    const waving = () => page.evaluate(() => {
      const { stage } = window.redline;
      return ['ilyrene', 'extra-wave'].every(id => {
        const root = stage.units.get(id)?.actor.root;
        if (!root?.visible) return false;
        const point = (name: string) => root.getObjectByName(name)!.getWorldPosition(root.position.clone());
        const head = stage.project(point('head'));
        const hand = id === 'extra-wave' ? 'l' : 'r';
        return document.elementFromPoint(head.x, head.y) === stage.renderer.domElement &&
          point('wrist' + hand).y > point('upperarm' + hand).y;
      });
    });
    await expect.poll(waving).toBe(true);
    if (source === 'receipt') {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(talk).toContainText('Ilyrene waves back');
      await expect.poll(waving).toBe(true);
    }
    await reach(page, '.dialogue:has-text("One name has gone") .next');
    expect(await page.evaluate(() => window.redline.stage.units.has('extra-wave'))).toBe(false);
    await expect(offer).toHaveCount(0);
    await expect(page.locator('[data-choice=lecture]')).toHaveCount(0);
    await expect(talk).toContainText(source === 'punch' ? 'Two stops left' : 'Last stop');
    if (source === 'punch') {
      await tap('bridge');
      await tap('stand');
    }
    await tap('creek');
    await tap('leave');
    await reach(page, 'button:has-text("Go with 3")');
    await reach(page, '.dialogue:has-text("running express") .next');
    await expect.poll(async () => (await saved(page)).chapter).toBe('street');
    const after = (await saved(page)).tale;
    expect(after.flags).toEqual(expect.arrayContaining(['request-lecture', 'linnet', 'maren-saw']));
    expect(after.deeds.filter(d => d.includes('request stop'))).toHaveLength(1);
  });
}

for (const route of ['linnet', 'answer', 'hold'] as const) {
  test(`the passenger appears when the blackboard opens in Lecture Hall B · ${route}`, async ({ page }) => {
    test.setTimeout(130_000);
    await page.setViewportSize({ width: 704, height: 850 });
    await openStory(page, 'local', tale(['ilyrene', 'maren', 'brannoch'], w => { w.tale.level = 3; }), 7, { challenge: 'easy' });
    await reach(page, '[data-choice=lecture]');
    const state = () => page.evaluate(() => {
      const { stage } = window.redline;
      return {
        open: stage.world.getObjectByName('lecture-gap')?.visible,
        passenger: [...stage.units.keys()].includes('abernathy'),
      };
    });
    const talk = page.locator('.dialogue:visible'), speaker = page.locator('.speaker-name');
    await expect(talk).toContainText('Rain on tall windows');
    expect(await state()).toEqual({ open: false, passenger: false });
    const lecture = () => page.evaluate(() => {
      const { world } = window.redline.stage;
      return {
        panes: world.getObjectsByProperty('name', 'academy-rain').length,
        notes: !!world.getObjectByName('vell-notes'),
        readers: world.getObjectsByProperty('name', 'library-book').length,
        chalk: world.getObjectByName('chalk')?.parent?.name === 'handslotr',
      };
    });
    expect(await lecture()).toEqual({ panes: 4, notes: true, readers: 6, chalk: true });
    await talk.locator('.next').tap();
    await expect(talk).toContainText('piece of chalk');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline, chalk = stage.world.getObjectByName('chalk')!;
      const p = stage.project(chalk.getWorldPosition(chalk.position.clone()));
      return Math.abs(p.x - innerWidth / 2) < 140 && p.y > 75 && p.y < document.querySelector('.dialogue')!.getBoundingClientRect().top - 40;
    })).toBe(true);
    await reach(page, '.dialogue:has-text("blackboard opens") .next');
    await expect(speaker).toHaveText('A woman in a drenched coat');
    expect(await state()).toEqual({ open: true, passenger: true });
    if (route === 'answer') {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(speaker).toHaveText('A woman in a drenched coat');
      expect(await state()).toEqual({ open: true, passenger: true });
      expect(await lecture()).toEqual({ panes: 4, notes: true, readers: 6, chalk: true });
    }
    await reach(page, '[data-choice=' + route + ']');
    if (route === 'linnet') {
      await expect(talk).toContainText('banister');
      expect(await page.evaluate(() => {
        const { world } = window.redline.stage, stair = world.getObjectByName('academy-stairs')!;
        return world.getObjectsByProperty('name', 'toll-book').some(o =>
          o.getWorldPosition(o.position.clone()).distanceTo(stair.position) < 2.6);
      })).toBe(true);
      await talk.locator('.next').tap();
      await expect(speaker).toHaveText('Ilyrene Vash');
      expect(await page.evaluate(() => window.redline.stage.units.get('ilyrene')?.actor.root.position.x)).toBe(33);
      return;
    }
    if (route === 'hold') {
      await reach(page, '.dialogue:has-text("riding on the outside") .next');
      await playFight(page);
      await expect(talk).toContainText('wet hat');
      expect(await state()).toEqual({ open: true, passenger: true });
      expect(await page.evaluate(() => !!window.redline.stage.units.get('wet-hat')?.actor.root.getObjectByName('bench-seat'))).toBe(true);
    }
    await reach(page, '.dialogue:has-text("Where do you get off") .next');
    await expect(speaker).toHaveText('Mrs. Abernathy');
    await expect(talk).toContainText('Van Ness');
    expect(await state()).toEqual({ open: true, passenger: true });
  });
}

test('the last car remembers Ilyrene’s passenger and who came back to help', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  const speaker = page.locator('.speaker-name');
  const riders = () => page.evaluate(() => [...window.redline.stage.units.keys()]);
  await openStory(page, 'doors', tale(['ilyrene', 'pip', 'grukka'], w => {
    w.muster(['ilyrene']);
    w.regard('pip', 5);
    w.flag('abernathy');
    w.flag('alighted');
  }));
  await reach(page, '.dialogue:has-text("paper cup") .next');
  const check = async () => {
    await expect(speaker).toHaveText('Mrs. Abernathy');
    await expect(speaker).toBeInViewport();
    await expect(page.locator('.dialogue')).toContainText('There’s that hat');
    const cast = await riders();
    expect(cast).toEqual(expect.arrayContaining(['abernathy', 'wet-hat', 'pip', 'ilyrene']));
    expect(cast).not.toContain('grukka');
    await expect.poll(() => page.evaluate(() => {
      const units = window.redline.stage.units;
      const l = units.get('ilyrene')!.actor.root, r = units.get('abernathy')!.actor.root;
      return l.position.distanceTo(r.position) < 2.1 && Math.sin(l.children[0]!.rotation.y) > 0.95 && Math.sin(r.children[0]!.rotation.y) < -0.95;
    })).toBe(true);
  };
  await check();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await check();
  await page.locator('.dialogue .next').tap();
  await expect(speaker).toHaveText('Ilyrene Vash');
  await expect(page.locator('.dialogue')).toContainText('I said I’d know you');

  await openStory(page, 'doors', tale(['ilyrene']));
  await reach(page, '.dialogue:has-text("paper cup") .next');
  await expect(speaker).toHaveText('A woman in a drenched coat');
  await expect(page.locator('.dialogue')).toContainText('Is this my stop?');
  expect(await riders()).not.toContain('wet-hat');
});

test('the Kettle keeps an empty place for the new operator, even after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'doors', tale(['maren', 'pip']));
  await reach(page, '[data-choice=drive]');
  await expect(page.locator('.dialogue')).toContainText('The cap fits');
  expect(await page.evaluate(() => {
    const { units } = window.redline.stage;
    const driver = units.get('extra-driver')!.actor.root;
    return !!units.get('you')!.actor.root.getObjectByName('operator-cap') && !!driver.getObjectByName('seated-rider') && !driver.getObjectByName('operator-cap');
  })).toBe(true);
  await reach(page, '.dialogue:has-text("Copper Kettle") .next');
  const check = async () => {
    await expect(page.locator('.dialogue')).toBeVisible();
    const guests = await page.evaluate(() => [...window.redline.stage.units.keys()]);
    expect(guests).not.toContain('you');
    expect(guests).toContain('maren');
    expect(guests).toContain('pip');
  };
  await check();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await check();
  await reach(page, '.dialogue:has-text("good evening") .next');
  await expect(page.locator('.dialogue')).toContainText('Relieved of Duty');
});

test('Pip refuses to steal the crown for you, and the pack records your theft once', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'local', tale(['pip', 'fizzwick'], w => { w.tale.level = 3; }));
  await reach(page, '[data-choice=hall]');
  await reach(page, '[data-choice=crown]');
  const talk = page.locator('.dialogue:visible');
  await expect(talk.locator('.roll')).toContainText('Tam Ashby rolls Thievery');
  await expect(talk).toContainText('purse of sixty silver');
  const check = async () => {
    expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('little-crown')!.visible)).toBe(false);
    await page.getByRole('button', { name: 'Pack', exact: true }).tap();
    await expect(page.locator('.pack .head')).toContainText('60 silver');
    await expect(page.locator('.pack-items')).toContainText('The boy’s crown');
  };
  await check();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('purse of sixty silver');
  await check();
});

test('the Coronation shows the crown, the boy and both ages of Pip through an interrupted goodbye', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'local', tale(['pip', 'fizzwick'], w => { w.tale.level = 3; }));
  await reach(page, '[data-choice=hall]');
  const talk = page.locator('.dialogue:visible');
  await expect(talk).toContainText('Trumpets');
  const display = () => page.evaluate(() => {
    const { stage } = window.redline;
    const position = (id: string) => stage.units.get(id)?.actor.root.position;
    return {
      crown: stage.world.getObjectByName('little-crown')?.visible,
      boy: !!position('young-king') && !!position('chamberlain') && !!stage.world.getObjectByName('royal-chair'),
      balcony: (position('young-pip')?.y ?? 0) > 2,
      table: position('young-fizzwick')?.z === 12 && (position('young-fizzwick')?.y ?? 0) > 1 && !!stage.world.getObjectByName('borrowed-coat'),
      aisle: position('pip')?.x === 21 && position('pip')?.z === 13,
    };
  });
  const court = { boy: true, balcony: true, table: true };
  expect(await display()).toEqual({ ...court, crown: true, aisle: false });
  const horns = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    return ['herald-trumpet', 'lowered-trumpet'].map(name => world.getObjectsByProperty('name', name).length);
  });
  expect(await horns()).toEqual([4, 0]);
  await reach(page, '[data-choice=send]');
  await expect(talk).toContainText('carpet');
  expect(await display()).toEqual({ ...court, crown: true, aisle: true });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('carpet');
  expect(await display()).toEqual({ ...court, crown: true, aisle: true });
  await talk.locator('.next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('The goblin on the table');
  await reach(page, '.dialogue:has-text("Goodbye, Fizz.") .next');
  await expect(talk).toContainText('Goodbye, Pip.');
  await reach(page, '.dialogue:has-text("empty plinth") .next');
  await expect(page.locator('[data-choice=let]')).toBeVisible();
  expect(await display()).toEqual({ ...court, crown: false, aisle: true });
  expect(await horns()).toEqual([0, 4]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('[data-choice=let]')).toBeVisible();
  expect(await display()).toEqual({ ...court, crown: false, aisle: true });
  expect(await horns()).toEqual([0, 4]);
  await page.locator('[data-choice=let]').tap();
  await expect(talk).toContainText('guard on each arm');
  await expect.poll(() => page.evaluate(() => {
    const { units } = window.redline.stage, bard = units.get('young-fizzwick')!.actor.root;
    return ['foe-0', 'foe-1'].every(id => units.get(id)!.actor.root.position.distanceTo(bard.position) < 2.2);
  })).toBe(true);
});

test('the goblin returns to take his bow after fighting the palace guards', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'local', tale(['pip', 'fizzwick', 'maren'], w => { w.tale.level = 4; }), 7, { lessons: false, challenge: 'easy' });
  for (const choice of ['hall', 'clap', 'fight']) await reach(page, '[data-choice=' + choice + ']');
  await playFight(page);
  const bow = async () => {
    await expect(page.locator('.dialogue')).toContainText('uses it to bow', { timeout: 20_000 });
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline, bard = stage.units.get('young-fizzwick')!.actor.root;
      const head = bard.getObjectByName('head')!;
      const p = stage.project(head.getWorldPosition(head.position.clone()));
      return !!bard.getObjectByName('borrowed-coat') && document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    })).toBe(true);
  };
  await bow();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await bow();
});

for (const [pick, line] of [['send', 'Pip takes the third'], ['clap', 'two more logs']] as const) {
  test(`Pip and Fizzwick finish their coronation conversation at the fire (${pick})`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 570 });
    await openStory(page, 'local', tale(['pip', 'fizzwick']));
    await reach(page, '[data-choice=hall]');
    await reach(page, '[data-choice=' + pick + ']');
    await reach(page, '[data-choice=let]');
    await reach(page, '.dialogue:has-text("a guard on each arm") .next');
    await expect.poll(async () => (await saved(page)).tale.flags).toContain(pick === 'send' ? 'pip-and-fizz' : 'hall-applause');
    await openStory(page, 'siding-3', (await saved(page)).tale);
    await reach(page, '.marker:has-text("Pip")');
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toHaveText('Fizzwick the Loud');
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText(line);
  });
}

async function resumeImmediately(page: Page) {
  // Resume as soon as the real menu appears, while the title scenery is still loading.
  await page.addInitScript(() => {
    const watch = new MutationObserver(() => {
      const resume = [...document.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith('Continue'));
      if (!resume) return;
      watch.disconnect();
      resume.click();
    });
    watch.observe(document, { childList: true, subtree: true });
  });
  await page.reload();
}

test('the same seed gives Tam the same crown roll whether Continue beats the title scenery or not', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  const start = tale(['pip', 'fizzwick'], w => { w.tale.level = 3; });
  const roll = async () => {
    await reach(page, '[data-choice=hall]');
    await reach(page, '[data-choice=crown]');
    const check = page.locator('.dialogue:visible .roll');
    await expect(check).toContainText('Tam Ashby rolls Thievery');
    return check.innerText();
  };
  await prepareStory(page, 'local', start);
  await page.waitForFunction(() => window.redline?.heroes.length > 0);
  await page.getByRole('button', { name: /^Continue/ }).tap();
  const afterLoad = await roll();
  await prepareStory(page, 'local', start);
  await resumeImmediately(page);
  expect(await roll()).toEqual(afterLoad);
});

test('immediate Continue on a cold title screen never brings the menu party into the tavern', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'kettle', tale([]));
  await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
  await resumeImmediately(page);
  await expect(page.locator('.dialogue')).toContainText('Copper Kettle', { timeout: 20_000 });
  await reach(page, '.marker:has-text("Warden Vane")');
  expect(await page.evaluate(() => window.redline.heroes.map(c => c.id))).toEqual(['you']);
  expect(await page.evaluate(() => window.redline.stage.units.has('ilyrene'))).toBe(false);
});

test('Hob and the patrons are in the Kettle before he reads your envelope', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'kettle', tale([], w => { w.tale.letter = { id: 'open', to: 'Fran' }; }));
  const patrons = async () => page.evaluate(() => [...window.redline.stage.units.keys()].sort());
  const guests = ['brannoch', 'grukka', 'hob', 'maren', 'pip', 'tern', 'vane', 'you'];
  await expect(page.locator('.dialogue')).toContainText('Copper Kettle');
  expect(await patrons()).toEqual(guests);
  for (let i = 0; i < 3; i++) await page.locator('.dialogue .next').tap();
  const hob = page.locator('.speaker-name');
  await expect(hob).toHaveText('Hob Arden');
  await expect(page.locator('.dialogue')).toContainText('Fran');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(hob).toHaveText('Hob Arden');
  expect(await patrons()).toEqual(guests);
  await reach(page, '.marker:has-text("Hob Arden")');
  await expect(hob).toHaveText('Hob Arden');
  expect(await patrons()).toEqual(guests);
  await reach(page, '[data-choice=ask]');
  await reach(page, '.marker:has-text("Hob Arden")');
  await expect(page.locator('.dialogue')).toContainText('asked for the pencil twice');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '.marker:has-text("Hob Arden")');
  await expect(page.locator('.dialogue')).toContainText('They’ll think I’ve forgotten');
  await reach(page, '.marker:has-text("Warden Vane")');
  await reach(page, '[data-choice=yes]');
  await reach(page, '.marker:has-text("Warden Vane")');
  await expect(page.locator('.dialogue')).toContainText('write to your families');
  await reach(page, '.marker:has-text("Warden Vane")');
  await expect(page.locator('.dialogue')).toContainText('I can see it from my bed');
});

test('a hero named Warden Vane never takes the Warden’s place at the barrel', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 620 });
  const hero = tale([]);
  hero.you.name = 'Warden Vane';
  await openStory(page, 'kettle', hero, 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Warden Vane")');
  const label = page.locator('.speaker-name');
  const overWarden = () => label.evaluate(el => {
    const { stage } = window.redline;
    const actor = stage.units.get('vane')!.actor;
    const x = stage.project(actor.root.position.clone()).x;
    const rect = el.getBoundingClientRect();
    return Math.abs(x - (rect.left + rect.width / 2)) < 3;
  });
  await expect(label).toHaveText('Warden Vane');
  await expect.poll(overWarden).toBe(true);
  await reach(page, '.dialogue:has-text("Ninety years") .next');
  await expect(page.locator('[data-choice=yes]')).toBeVisible();
  await page.setViewportSize({ width: 704, height: 850 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('[data-choice=yes]')).toBeVisible();
  await expect.poll(overWarden).toBe(true);
});

test('leaving and returning to a conversation at the Kettle keeps the speaker at their table', async ({ page }) => {
  await page.setViewportSize({ width: 475, height: 660 });
  const hero = tale([]);
  hero.you.name = 'Maren Holt';
  await openStory(page, 'kettle', hero);
  await reach(page, '.marker:has-text("soldier drinking")');
  await page.locator('.dialogue .next').tap();
  const speaker = page.locator('.speaker-name');
  await expect(speaker).toHaveText('Maren Holt');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(speaker).toHaveText('Maren Holt', { timeout: 20_000 });
  const talker = () => page.evaluate(() => window.redline.stage['bubble']?.id);
  expect(await talker()).toBe('maren');
  await page.locator('[data-choice=drink]').tap();
  await expect(page.locator('.dialogue')).toContainText('got a shield');
  expect(await talker()).toBe('maren');
});

test('both sides of the yellow line stay visible and Carol has her permit at the taxi', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'street', tale(['maren', 'brannoch', 'pip']));
  await expect(page.locator('.dialogue')).toContainText('A hen');
  const visible = (parts: string[]) => page.evaluate(names => {
    const { stage } = window.redline;
    return names.every(name => {
      const o = stage.units.get(name)?.actor.root ?? stage.world.getObjectByName(name);
      if (!o?.visible) return false;
      const point = stage.project(o.getWorldPosition(o.position.clone()));
      return document.elementFromPoint(point.x, point.y)?.tagName === 'CANVAS';
    });
  }, parts);
  for (const [width, height] of [[344, 570], [751, 390], [412, 570]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => visible(['extra-hob', 'permit-sign', 'police-passenger'])).toBe(true);
  }
  await reach(page, '.dialogue:has-text("well. The whole hill") .next');
  await expect(page.locator('.dialogue')).toContainText('laminated sign');
  await expect.poll(() => visible(['permit-sign', 'garden-rake'])).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('laminated sign', { timeout: 20_000 });
  await expect.poll(() => visible(['permit-sign', 'garden-rake'])).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Carol Whitlock');
  await expect.poll(() => visible(['permit-sign'])).toBe(true);
});

test('M Street shows the Thornwood ally who recognizes the party, only when she survived', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  for (const alive of [true, false]) {
    await openStory(page, 'street', tale([], w => { w.flag('goblin-friends'); if (!alive) w.bury('nettle'); }));
    const speaker = page.locator('.speaker-name');
    const next = page.locator('.dialogue .next');
    await expect(page.locator('.dialogue')).toContainText('comes up one short');
    await next.tap();
    await expect(speaker).toHaveText('Hob Arden');
    await next.tap();
    await expect(page.locator('.dialogue')).toContainText('as far as the taxi');
    await next.tap();
    await expect(speaker).toHaveText('Carol Whitlock');
    await next.tap();
    if (alive) {
      await expect(speaker).toHaveText('Nettle');
      await expect(speaker).toBeInViewport();
      await next.tap();
    }
    await expect(page.locator('.dialogue')).toContainText('lined her people up');
  }
});

test('the pack recommends a healer for the gloves and the sheet matches the next fight', async ({ page }) => {
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'crypt', tale(['brannoch', 'maren'], w => {
    w.tale.pack = [{ id: 'gloves', source: 'Battle' }, { id: 'vest', source: 'Battle' }];
  }), 7, { lessons: false });
  await page.locator('.open-pack').tap();
  const panel = page.locator('.pack');
  await expect(panel.locator('[data-find=gloves]')).toContainText('Brannoch');
  const health = panel.locator('.pack-profile .vitals dd').first();
  const base = Number(await health.innerText());
  await panel.getByRole('button', { name: 'Equip Safety Vest' }).tap();
  await expect(health).toHaveText(String(base + 6));
  await panel.getByRole('button', { name: 'Brannoch Emberhand' }).tap();
  await panel.getByRole('button', { name: 'Equip Night Nurse’s Gloves' }).tap();
  const dressed = ['brannoch/gloves/handl', 'brannoch/gloves/handr', 'you/vest/chest'];
  expect(await worn(page)).toEqual(dressed);
  await panel.locator('[data-back]').tap();
  await reach(page, '[data-choice=fight]');
  await reach(page, '.end:visible');
  expect(await worn(page)).toEqual(dressed);
  expect(await page.evaluate(() => {
    const e = window.redline.battle!.e;
    return [e.get('you').maxHp, e.get('brannoch').feats.has('healing-hands')];
  })).toEqual([base + 6, true]);
});

for (const [width, height] of [SCREENS['cover, large text'], SCREENS['unfolded upright']]) {
  test(`the Lost Property album requests an old find and the rider can inspect it at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 17, { largeText: true });
    const past = board(PREMADES.slice(0, 4), 4);
    past.riders[0]!.boons = ['vest', 'tiffin', 'whistle'];
    past.cleared = 3;
    await page.evaluate(ride => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      delete s.album;
      s.rides = [ride];
      localStorage.setItem(k, JSON.stringify(s));
    }, entry(past, '2026-12-23'));
    const platform = async () => {
      await page.reload();
      await page.getByRole('button', { name: /^Last Train/ }).tap();
    };
    await platform();
    const cover = page.locator('.album summary');
    await expect(cover).toContainText('3 /');
    await page.getByRole('button', { name: 'Tonight’s train' }).tap();
    await cover.tap();
    await expect(page.locator('.album')).toContainText('keep their own opening');
    await expect(page.locator('[data-request]')).toHaveCount(0);
    await page.locator('[data-rebook]').tap();
    await cover.tap();
    await expect(page.locator('[data-request]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Any train' }).tap();
    await cover.tap();
    await expect(page.locator('[data-keepsake=tiffin]')).toContainText('Share the ride with Tomas Vale');
    await expect(page.locator('[data-request=tiffin]')).toHaveCount(0);
    await expect(page.locator('[data-keepsake=vest]')).toContainText('Della Moss');
    await expect(page.locator('[data-keepsake=vest] .name-tag')).toHaveCSS('color', 'rgb(64, 33, 42)');
    expect(await page.locator('.line-screen').evaluate(x => x.scrollWidth <= x.clientWidth)).toBe(true);
    await page.locator('[data-request=vest]').tap();
    await expect(page.locator('.find')).toContainText('Safety Vest');
    await platform();
    await expect(page.locator('.companions, .album')).toHaveCount(0);
    await page.getByRole('button', { name: 'Take it' }).first().tap();
    await expect(page.locator('.claim-note')).toContainText('Della Moss');
    await page.locator('.carried summary').tap();
    await expect(page.locator('.carried .find-preview')).toContainText('+6 Hit Points.');
    await expect(page.locator('.carried .find-art')).toBeVisible();
    expect(await page.locator('.line-screen').evaluate(x => x.scrollWidth <= x.clientWidth)).toBe(true);
    await page.locator('.carried summary').tap();
    await expect(page.locator('.carried .find-preview')).toBeHidden();
  });
}

test('pairing finds in the pack previews a bonus, updates the sheet and carries through a resumed fight', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt', tale(['brannoch', 'maren'], w => {
    w.tale.pack = [{ id: 'badge', source: 'Battle', stamp: 'cargo' }, { id: 'sneer', source: 'Battle' }];
  }), 75, { lessons: false, largeText: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  const tap = async (name: string) => pack.getByRole('button', { name, exact: true }).tap();
  await expect(pack.locator('[data-find=badge] .pack-stamp')).toContainText('Flammable');
  await tap('Equip Transit Authority Badge');
  await expect(pack.locator('[data-find=sneer]')).toContainText('Night Watch + Transit Authority Badge');
  await tap('Equip Rider’s Glare');
  await expect(pack.locator('.pack-items > .set-effect')).toContainText('Night Watch active');
  await tap('Character sheet');
  await expect(pack.locator('.pack-profile .set-effect')).toContainText('+1 Armor Class');
  await expect(pack.locator('.pack-profile')).toContainText('extra Alchemist’s Fire');
  await tap('Inventory');
  await tap('Stow Rider’s Glare');
  await expect(pack.locator('.pack-items > .set-effect')).toHaveCount(0);
  await tap('Equip Rider’s Glare');
  await tap('Close');
  await reach(page, '[data-choice=fight]');
  await reach(page, '.end:visible');
  const active = () => page.evaluate(() => window.redline.battle!.e.get('you').finds?.map(f => f.name));
  expect(await active()).toContain('Night Watch · Set bonus');
  expect(await worn(page)).toContain('you/badge/chest');
  expect(await active()).toContain('Transit Authority Badge · Flammable');
  const supply = () => page.evaluate(() => window.redline.battle!.e.get('you').items['alchemists-fire']);
  const total = await supply();
  expect(total).toBeGreaterThan(0);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.locator('.end:visible').waitFor();
  expect(await active()).toContain('Night Watch · Set bonus');
  expect(await worn(page)).toContain('you/badge/chest');
  expect(await active()).toContain('Transit Authority Badge · Flammable');
  expect(await supply()).toBe(total);
});

test('a visible rider never gets a Return arrow over their face on a folded landscape screen', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await open(page, 7, { lessons: false, reduceMotion: true });
  const run = board(PREMADES.slice(0, 3), 71);
  run.cleared = 1;
  run.aboard = null;
  await page.evaluate(run => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run }));
  }, run);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  await page.locator('.ticket').first().tap();
  await expect(page.locator('.end:visible')).toBeVisible();
  await settled(page);
  const rider = await page.evaluate(() => {
    const { stage, battle } = window.redline;
    const { actor, pointer } = stage.units.get(battle!.e.active!.id)!;
    return { head: stage.project(actor.root.position.clone().setY(actor.height + 0.25)), back: !pointer.hidden };
  });
  const rail = await page.locator('.party-rail').boundingBox();
  expect(rider.head.y).toBeGreaterThan(rail!.y + rail!.height);
  expect(rider.back).toBe(false);
});

test('Last Train keeps the winged boots on the right rider through a stop and a reload', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 7, { lessons: false, reduceMotion: true });
  const run = board(PREMADES.slice(0, 3), 71);
  run.cleared = 1;
  run.aboard = null;
  run.riders[0]!.boons = ['boots', 'coat'];
  run.riders[1]!.boons = ['kit', 'scratcher'];
  run.riders[2]!.boons = ['spark', 'overhead'];
  await page.evaluate(run => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run }));
  }, run);
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
  };
  await resume();
  await page.locator('.ticket').first().tap();
  const [shoes, kit, coil] = run.riders.map(r => r.build.id);
  const check = async () => {
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
    expect(await worn(page)).toEqual([
      shoes + '/boots/footl', shoes + '/boots/footr', shoes + '/coat/chest', shoes + '/coat/lowerarml', shoes + '/coat/lowerarmr',
      kit + '/kit/chest', kit + '/scratcher/chest', coil + '/spark/lowerarmr', coil + '/overhead/lowerarml',
    ].sort());
  };
  await check();
  await page.setViewportSize({ width: 933, height: 610 });
  await resume();
  await check();
});

test('assigning a matching find and trading away a set update both rider and trade preview', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page);
  const run = board(PREMADES.slice(0, 2), 71);
  run.cleared = 2;
  run.aboard = null;
  run.riders[0]!.boons = ['token', 'boots'];
  run.claim = { item: 'token' };
  run.found = 'deadman';
  await page.evaluate(run => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, run }));
  }, run);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).tap();
  const seat = page.locator('.seat').first();
  await expect(seat).toContainText('Complete Last Chance');
  await seat.getByRole('button', { name: 'Take it' }).tap();
  const trade = page.locator('[data-claim=return]');
  await expect(trade).toContainText('Lose Last Chance');
  await expect(trade).toContainText('Gain Express Service');
  await expect(seat).toContainText('Last Chance active');
  await trade.tap();
  await expect(seat).toContainText('Express Service active');
  await expect(seat).not.toContainText('Last Chance active');
  await seat.locator('.carried summary').tap();
  await expect(seat.locator('.carried .find-preview')).toHaveCount(3);
  expect(await page.locator('.line-screen').evaluate(x => x.scrollWidth <= x.clientWidth)).toBe(true);
});

for (const [width, height] of [[412, 570], [933, 610]] as const) {
  test('put a find to use on the train and keep it after reloading at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const run = board(PREMADES.slice(0, 4), 1);
    run.cleared = 1;
    while (passageOf(run).id !== 'inspector') run.seed++;
    run.riders[1]!.boons.push('badge');
    run.riders[2]!.boons.push('punch');
    await open(page);
    await page.evaluate(run => {
      const key = 'redline.save.v1';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), run }));
    }, run);
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /^Last Train/ }).tap();
    };
    await resume();
    const options = page.locator('.improvise');
    await expect(options).toHaveCount(2);
    await expect(options.locator('svg')).toHaveCount(2);
    await expect(options.first()).toContainText('Pip Underlark · Transit Authority Badge');
    const tool = page.locator('[data-choice=use-punch]');
    await expect(tool).toContainText('A new find · Keep the item');
    await tool.tap();
    await expect(page.locator('.told')).toContainText('going dancing');
    const gains = page.locator('.gains'), result = await gains.innerText();
    expect(result).toContain('You found ');
    await resume();
    await expect(gains).toHaveText(result);
    await expect(options).toHaveCount(0);
    await page.getByRole('button', { name: 'Carry on' }).tap();
    await expect(page.locator('.find')).toContainText(result.slice('You found '.length, -1));
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run.riders[2].boons)).toEqual(['punch']);
  });
}

function morningLight(page: Page) {
  return page.evaluate(() => {
    const { world } = window.redline.stage;
    const key = world.getObjectByProperty('type', 'DirectionalLight') as import('three').DirectionalLight;
    const lamp = world.getObjectByProperty('type', 'PointLight') as import('three').PointLight;
    return { warm: key.color.r > key.color.b, low: key.position.y < 15, banked: lamp.intensity < 23 };
  });
}

const daylight = { warm: true, low: true, banked: true };

test('Georgetown appears in morning light after the second watch and remains readable on Continue', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'siding-2', tale([], w => { w.tale.level = 2; }));
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=no]');
  await expect(page.locator('.dialogue')).toContainText('We hope you do');
  expect(await morningLight(page)).toEqual({ warm: false, low: false, banked: false });
  await reach(page, '.growth .primary');
  const check = async () => {
    await expect(page.locator('.dialogue')).toContainText('In the morning');
    await expect.poll(() => morningLight(page)).toEqual(daylight);
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline, board = stage.world.getObjectByName('departures')!;
      const ends = [-2.6, 2.6].map(x => stage.project(board.localToWorld(board.position.clone().set(x, 0, 0))));
      return board.userData.lines[0] === 'GEORGETOWN' && ends.every(p => document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS')
        && ends[1]!.x - ends[0]!.x > Math.min(innerWidth, innerHeight) * 0.39;
    })).toBe(true);
  };
  await check();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 412, height: 570 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await check();
});

test('the last morning remembers two taxi presents and completes both sets after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding-3', tale(['maren', 'pip'], w => {
    w.regard('maren', 4);
    w.regard('pip', 4);
    w.find('maren', 'token', 'Lucky Token');
    w.flag('gift-maren-token');
    w.find('pip', 'coat', 'Turnstile Coat');
    w.flag('gift-pip-coat');
  }), 7, { reduceMotion: true, largeText: true });
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=sleep]');
  await reach(page, '[data-choice=no]');
  await reach(page, '.dialogue:has-text("We hope you do") .next');
  await expect(page.locator('.dialogue')).toContainText('dry end');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('real pocket');
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  for (const [name, set] of [['Maren Holt', 'Last Chance'], ['Pip Underlark', 'Express Service']] as const) {
    await pack.getByRole('button', { name, exact: true }).tap();
    await expect(pack.locator('.pack-items')).toContainText(set + ' active');
    await expect(pack.locator('.pack-items')).toContainText('0/2 shared slots used');
  }
});

test('the last morning names only the keepsakes that came back overnight', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 635 });
  await openStory(page, 'siding-3', tale(['maren', 'brannoch', 'pip'], w => {
    w.regard('maren', 4);
    w.regard('brannoch', 4);
    w.find('maren', 'deadman', 'Dead Man’s Handle');
  }));
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=sleep]');
  await reach(page, '[data-choice=no]');
  await reach(page, '.dialogue:has-text("We hope you do") .next');
  const talk = page.locator('.dialogue');
  await expect(talk).toContainText('Safety Vest');
  await expect.poll(() => morningLight(page)).toEqual(daylight);
  await expect(talk).not.toContainText('Dead Man’s Handle');
  await expect(talk).not.toContainText('Sharp Elbows');
  await talk.locator('.next').tap();
  await expect.poll(async () => (await saved(page)).tale.finds).toMatchObject({ maren: ['deadman'], brannoch: ['vest'] });
});

test('the last morning shows each keepsake with its owner through a fold and Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding-3', tale(['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'], w => {
    for (const m of w.mates) w.regard(m, 4);
    w.tale.level = 3;
  }), 7, { reduceMotion: true, largeText: true, quality: 'high' });
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=sleep]');
  await reach(page, '[data-choice=no]');
  await reach(page, '.dialogue:has-text("We hope you do") .next');
  const talk = page.locator('.dialogue'), next = talk.locator('.next');
  const showing = () => page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const { stage } = window.redline;
    const seen: Record<string, string> = {};
    for (const [id, { actor }] of stage.units) actor.root.traverseVisible(prop => {
      if (!prop.userData.presenting) return;
      const at = stage.project(prop.getWorldPosition(prop.position.clone()));
      seen[id] = document.elementFromPoint(at.x, at.y)?.tagName === 'CANVAS' ? prop.name : 'covered';
    });
    return seen;
  });
  await expect(talk).toContainText('Safety Vest');
  await expect(talk).not.toContainText(/Live Wire|Sharp Elbows|Lucky Token|Transfer Slip/);
  await expect.poll(showing).toEqual({ maren: 'dead-mans-handle', brannoch: 'safety-vest' });
  expect(await worn(page)).toEqual([]);
  await next.tap();
  await expect(talk).toContainText('Sharp Elbows');
  const second = { grukka: 'live-wire', pip: 'sharp-elbows' };
  await expect.poll(showing).toEqual(second);
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(showing).toEqual(second);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(talk).toContainText('Live Wire');
  await expect.poll(showing).toEqual(second);
  expect(await worn(page)).toEqual(['brannoch/vest/chest', 'maren/deadman/chest']);
  await next.tap();
  await expect(talk).toContainText('Transfer Slip');
  await expect.poll(showing).toEqual({ fizzwick: 'lucky-token', ilyrene: 'transfer-slip' });
  expect(await page.evaluate(() => window.redline.stage.units.get('fizzwick')!.actor.root.getObjectByName('lucky-token')!.position.y)).toBe(0.31);
  await next.tap();
  await expect(talk).toContainText('doors');
  expect(await showing()).toEqual({});
  expect(await worn(page)).toEqual(['brannoch/vest/chest', 'fizzwick/token/chest', 'grukka/spark/lowerarmr',
    'ilyrene/transfer/chest', 'maren/deadman/chest', 'pip/shoulder/chest']);
  expect(await page.evaluate(() => ['maren', 'brannoch', 'fizzwick', 'ilyrene'].map(id => {
    const { x, z } = window.redline.stage.units.get(id)!.actor.root.position;
    return [x, z];
  }))).toEqual([[7, 9], [19, 11], [25, 13], [33, 11]]);
  await next.tap();
  await expect(page.locator('.growth .primary')).toBeVisible();
});

test('Fizzwick catches the token as Ilyrene raises her transfer, then both leave the frame', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 635 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openStory(page, 'siding-3', tale(['fizzwick', 'ilyrene'], w => {
    w.regard('fizzwick', 4);
    w.regard('ilyrene', 4);
  }), 7, { reduceMotion: false });
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=sleep]');
  await reach(page, '[data-choice=no]');
  await expect(page.locator('.dialogue')).toContainText('We hope you do');
  const motion = page.evaluate(async () => {
    const { stage } = window.redline;
    let peak = 0, lowest = Infinity;
    for (;;) {
      await new Promise(requestAnimationFrame);
      const coin = stage.units.get('fizzwick')?.actor.root.getObjectByName('lucky-token');
      const card = stage.units.get('ilyrene')?.actor.root.getObjectByName('transfer-slip');
      if (!coin || !card) continue;
      const y = card.getWorldPosition(card.position.clone()).y;
      lowest = Math.min(lowest, y);
      peak = Math.max(peak, coin.position.y);
      if (peak > 0.8 && coin.position.y === 0.31) return y - lowest;
    }
  });
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Lucky Token');
  expect(await motion).toBeGreaterThan(0.24);
  await page.getByRole('button', { name: 'Leave story' }).tap();
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeVisible();
  expect(await page.evaluate(() => window.redline.stage.units.get('fizzwick')?.actor.root.getObjectByName('lucky-token'))).toBeUndefined();
});

test('on the last night you can ask who welcomes the announcer home', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding-3', tale(['maren'], w => w.flag('asked-voice')));
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=sleep]');
  await reach(page, '[data-choice=lie]:has-text("Who says")');
  await reach(page, '.dialogue:has-text("I beg your pardon") .next');
  await expect(page.locator('.dialogue')).toContainText('I’m going to need a minute');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.locator('.dialogue:has-text("I beg your pardon") .next').tap();
  await expect(page.locator('.dialogue')).toContainText('I’m going to need a minute');
  await page.locator('.dialogue .next').tap();
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('voice-home');
});

test('the final muster explains who can play the rest of the tune before you leave', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding-3', tale(['maren', 'brannoch', 'pip', 'fizzwick'], w => {
    w.tale.level = 3;
    w.flag('song');
  }));
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=sleep]');
  await reach(page, '[data-choice=no]');
  await reach(page, '.growth .primary');
  const ready = page.locator('.last-call'), bard = page.locator('.bench [data-mate=fizzwick]');
  await expect(ready).toContainText('Bring him along');
  await page.locator('.bench [data-mate=maren]').tap();
  await bard.tap();
  await expect(ready).toContainText('finish the tune');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(ready).toContainText('Bring him along');
  await page.locator('.bench [data-mate=maren]').tap();
  await bard.tap();
  await page.getByRole('button', { name: 'Go with 3' }).tap();
  await expect.poll(async () => (await saved(page)).trail.entries.findLast(e => e.k === 'muster')).toMatchObject({ who: ['brannoch', 'pip', 'fizzwick'] });
  await expect(page.locator('.dialogue')).toContainText('8:47. Last train.');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('8:47. Last train.');
  expect(await morningLight(page)).toEqual(daylight);
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const board = stage.world.getObjectByName('departures')!;
    const p = stage.project(board.getWorldPosition(board.position.clone()));
    return { lines: board.userData.lines, visible: document.elementFromPoint(p.x, p.y)?.tagName };
  })).toEqual({ lines: ['FARRAGUT NORTH', '8:47   LAST TRAIN'], visible: 'CANVAS' });
});

for (const singer of [true, false]) test(`the Kettle remembers the cost of the last seats ${singer ? 'with Fizzwick' : 'after Fizzwick leaves'}`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'doors', tale(['fizzwick'], w => {
    w.board(18);
    w.bury('denise');
    w.flag('platform-blood');
    w.flag('biscuit-picture');
    if (!singer) w.part('fizzwick', 'gone');
  }));
  await reach(page, '[data-choice=sit]');
  await reach(page, '.dialogue:has-text("an hour past closing") .next');
  await reach(page, '.dialogue:has-text("cord on Denise’s radio") .next');
  const line = page.locator('.dialogue');
  await expect(line).toContainText(singer ? 'It’s the same song' : 'a woman stands up and says one name');
  if (singer) await expect(page.locator('.speaker-name')).toContainText('Fizzwick');
  else await expect(page.locator('.speaker-name')).not.toBeVisible();
});

for (const standing of ['dead', 'gone', 'camp'] as const) test(`Pip’s toll-house remembers Fizzwick’s fate — ${standing}`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'doors', tale(['pip', 'fizzwick'], w => {
    w.flag('pip-and-fizz');
    if (standing === 'camp') w.muster(['pip']);
    else w.part('fizzwick', standing);
    if (standing === 'dead') w.bury('fizzwick');
  }));
  await reach(page, '[data-choice=sit]');
  await reach(page, '.dialogue:has-text("an hour past closing") .next');
  await page.locator('.dialogue .next').tap();
  const line = { dead: 'starts the applause', gone: 'arrives by post', camp: 'bard who plays there' };
  await expect(page.locator('.dialogue')).toContainText(line[standing]);
});

test('Fizzwick rewrites his song if he talks you out of filling the train', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'siding-2', tale(['fizzwick'], w => { w.flag('cause'); }));
  await reach(page, '.marker:has-text("Fizzwick")');
  await reach(page, '[data-choice=keep]');
  await reach(page, '[data-choice=quit]');
  await expect(page.locator('.dialogue')).toContainText('a whole verse to cross out');
  await page.locator('.dialogue .next').tap();
  await expect.poll(async () => (await saved(page)).tale.flags).not.toContain('cause');
});

test('Fizzwick only asks for the third ending if he told you about it at camp', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  const pair = tale(['fizzwick'], w => {
    w.flag('song');
    w.heart('fizzwick', 'together');
  });
  await openStory(page, 'doors', pair);
  await reach(page, '.dialogue:has-text("Doors closing.") .next');
  await expect(page.locator('.dialogue')).toContainText('old with you');
  await openStory(page, 'siding-3', pair);
  await reach(page, '.marker:has-text("Fizzwick")');
  await reach(page, '.dialogue:has-text("forty times") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('three-endings');
  await openStory(page, 'doors', (await saved(page)).tale);
  await reach(page, '.dialogue:has-text("Doors closing.") .next');
  await expect(page.locator('.dialogue')).toContainText('the boring one');
});

test('Sela teaches the Dean how to get her home before she calls the radio show', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'doors', tale([], w => { w.flag('vell-spared'); w.flag('vell-relief'); }));
  await reach(page, '[data-choice=vell]');
  await reach(page, '.dialogue:has-text("May I ask your name") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Sela');
  await expect(page.locator('.dialogue')).toContainText('Low Fell');
  expect(await page.evaluate(() => {
    const { units } = window.redline.stage;
    const dean = units.get('extra-dean')!.actor.root, sela = units.get('extra-sela')!.actor.root;
    return sela.visible && !!dean.getObjectByName('operator-cap') && dean.position.distanceTo(sela.position) < 3;
  })).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('gets the vowels right');
});

for (const answer of ['aloud', 'leave']) test(`Ilyrene brings her notebook to Vell on the second night · ${answer}`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'siding-2', tale(['maren', 'ilyrene', 'pip'], w => w.flag('vell-spared')), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Osric Vell")');
  const panel = page.locator('.dialogue');
  await reach(page, '.dialogue:has-text("You were already using it") .next');
  const inView = (signed: boolean, visitor = 'vell') => page.evaluate(({ signed, visitor }) => {
    const { stage } = window.redline;
    const book = stage.world.getObjectByName('ilyrene-notebook');
    if (!book || Boolean(book.getObjectByName('vell-signature')?.visible) !== signed) return false;
    const pen = stage.world.getObjectByName('vell-pen');
    if (Boolean(pen) !== (signed && visitor === 'vell')) return false;
    if (pen) {
      const hand = stage.units.get('vell')!.actor.root.getObjectByName('handr')!;
      const grip = pen.localToWorld(pen.position.clone().set(0, 0.3, 0));
      if (grip.distanceTo(hand.getWorldPosition(grip.clone())) > 0.045) return false;
    }
    const heads = ['ilyrene', visitor].map(id => stage.units.get(id)?.actor.root.getObjectByName('head'));
    const label = document.querySelector('.speaker-name')?.getBoundingClientRect();
    return [book, ...heads].every(item => {
      if (!item?.visible) return false;
      const p = stage.project(item.getWorldPosition(item.position.clone()));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS'
        && (!label || p.x < label.left || p.x > label.right || p.y < label.top || p.y > label.bottom);
    });
  }, { signed, visitor });
  await expect.poll(() => inView(false)).toBe(true);
  await expect.poll(() => panel.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await panel.locator('[data-choice=' + answer + ']').tap();
  if (answer === 'aloud') await reach(page, '.dialogue:has-text("Write that down") .next');
  const last = answer === 'aloud' ? 'He signs the page' : 'eleven years';
  await expect(panel).toContainText(last);
  await expect.poll(() => inView(answer === 'aloud')).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(panel).toContainText(last);
  await expect.poll(() => inView(answer === 'aloud')).toBe(true);
  await reach(page, '.marker:has-text("Ilyrene")');
  await expect(panel).toContainText(answer === 'aloud' ? 'signed an apology' : 'directions for opening');
  await expect.poll(() => inView(answer === 'aloud', 'you')).toBe(true);
  expect((await saved(page)).tale.flags.includes('vell-credit')).toBe(answer === 'aloud');
});

test('a short phone shows how many replies are available and jumps to them without choosing', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'siding-2', tale(['ilyrene'], w => {
    w.flag('cause'); w.regard('ilyrene', 4); w.heart('ilyrene', 'spark');
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Ilyrene")');
  await reach(page, '.dialogue:has-text("Shady Grove. Rockville. Twinbrook.") .next');
  const panel = page.locator('.dialogue'), last = panel.locator('[data-choice=near]');
  const jump = panel.getByRole('button', { name: 'Show 4 replies' });
  await expect(panel.locator('[data-choice]')).toHaveCount(4);
  await expect(last).not.toBeInViewport();
  await expect(jump).toBeVisible();
  await expect(panel.locator('h2')).toHaveText('Ilyrene Vash');
  await jump.tap();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(panel.locator('[data-choice=now]')).toBeFocused();
  await page.setViewportSize({ width: 751, height: 390 });
  await expect(jump).toBeHidden();
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 344, height: 570 });
  await expect(jump).toBeVisible();
  await jump.tap();
  await last.tap();
  await expect(panel).toContainText('She looks at your hand');
  await expect(jump).toHaveCount(0);
  const held = () => page.evaluate(() => {
    const { stage } = window.redline;
    const scholar = stage.units.get('ilyrene')!.actor.root, player = stage.units.get('you')!.actor.root;
    const a = scholar.getObjectByName('handl')!, b = player.getObjectByName('handr')!;
    const hat = stage.world.getObjectByName('scholar_Hat')!;
    const at = stage.project(hat.localToWorld(hat.position.clone().set(0, 1.1, 0)));
    return {
      close: a.getWorldPosition(a.position.clone()).distanceTo(b.getWorldPosition(b.position.clone())) < 0.18,
      worn: !!scholar.getObjectByName('scholar_Hat'),
      clear: document.elementFromPoint(at.x, at.y)?.tagName === 'CANVAS',
    };
  });
  await expect.poll(held).toEqual({ close: true, worn: true, clear: true });
  await panel.locator('.next').tap();
  await expect(panel).toContainText('she takes the hat off');
  await expect.poll(held).toEqual({ close: true, worn: false, clear: true });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(panel).toContainText('she takes the hat off');
  await expect.poll(held).toEqual({ close: true, worn: false, clear: true });
  await panel.locator('.next').tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  expect((await held()).worn).toBe(true);
});

test('Vell signs his apology before Ilyrene sends it to her student', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'siding-2', tale(['ilyrene'], w => w.flag('vell-spared')));
  await reach(page, '.marker:has-text("Osric Vell")');
  await reach(page, '[data-choice=aloud]');
  await reach(page, '.dialogue:has-text("He signs the page") .next');
  await reach(page, '.marker:has-text("Ilyrene")');
  await reach(page, '.dialogue:has-text("signed an apology") .next');
  await expect(page.locator('.dialogue')).toContainText('Shady Grove. Rockville. Twinbrook.');
  await reach(page, '[data-choice=now]');
  await reach(page, '.dialogue:has-text("still frightened") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('vell-credit');
  await openStory(page, 'doors', (await saved(page)).tale);
  await reach(page, '[data-choice=sit]');
  await reach(page, '.dialogue:has-text("She keeps the letter") .next');
});

for (const mate of ['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'] as const) {
  test(`the final night keeps both people in the frame through Continue · ${mate}`, async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 570 });
    const party = tale(['maren', 'ilyrene', 'pip', 'brannoch', 'grukka', 'fizzwick'], w => {
      w.heart(mate, 'spark');
      w.regard(mate, 4);
    });
    await openStory(page, 'siding-3', party, 7, { reduceMotion: true });
    const name = mate[0]!.toUpperCase() + mate.slice(1);
    await reach(page, '.marker:has-text("' + name + '")');
    const talk = page.locator('.dialogue');
    await expect(talk.locator('[data-choice=near]')).toBeVisible();
    const together = (stay: boolean) => page.evaluate(({ mate, stay }) => {
      const { stage } = window.redline;
      const view = (id: string) => stage.units.get(id)!.actor.root;
      const mine = view('you'), friend = view(mate);
      const joint = (actor: typeof mine, bone: string) => actor.getObjectByName(bone)!.getWorldPosition(actor.position.clone());
      const a = joint(mine, 'head'), b = joint(friend, 'head');
      if (!mine.visible || !friend.visible || a.distanceTo(b) > (stay ? 1.73 : 2.35)) return false;
      const label = document.querySelector('.speaker-name')?.getBoundingClientRect();
      for (const head of [a, b]) {
        const p = stage.project(head.clone());
        if (document.elementFromPoint(p.x, p.y)?.tagName !== 'CANVAS') return false;
        if (label && label.left <= p.x && p.x <= label.right && label.top <= p.y && p.y <= label.bottom) return false;
      }
      if (!stay) return !!label;
      switch (mate) {
        case 'ilyrene': return !friend.getObjectByName('scholar_Hat') && !!stage.world.getObjectByName('scholar_Hat')
          && ['handl', 'handr'].every(bone => joint(friend, bone).distanceTo(a) < 0.69);
        case 'maren': return !!stage.world.getObjectByName('log-by-the-fire') && a.distanceTo(b) < 1.21;
        case 'brannoch': return !!stage.world.getObjectByName('stone-for-two');
        case 'grukka': return joint(friend, 'handl').distanceTo(joint(mine, 'wristr')) < 0.24;
        case 'pip': return joint(mine, 'handr').distanceTo(joint(friend, 'chest')) < 0.45;
        case 'fizzwick': return !!stage.world.getObjectByName('log-by-the-fire');
      }
    }, { mate, stay });
    await expect.poll(() => together(false)).toBe(true);
    await talk.locator('[data-choice=near]').tap();
    await expect.poll(() => together(true)).toBe(true);
    await page.setViewportSize({ width: 751, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk.locator('.next')).toBeVisible();
    await expect.poll(() => together(true)).toBe(true);
    await talk.locator('.next').tap();
    await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
    expect((await saved(page)).tale.bonds[mate].heart).toBe('together');
    expect(await page.evaluate(() => {
      const { stage } = window.redline;
      return !!stage.units.get('ilyrene')!.actor.root.getObjectByName('scholar_Hat')
        && !stage.world.getObjectByName('log-by-the-fire') && !stage.world.getObjectByName('stone-for-two');
    })).toBe(true);
  });
}

for (const [mate, detail] of [
  ['grukka', 'fox-in-the-dark'], ['maren', 'captains-shield'], ['ilyrene', 'ilyrene-notebook'], ['brannoch', 'stone-for-two'],
] as const) test(`staying friends on the last night · ${mate}`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'siding-3', tale([mate], w => {
    w.heart(mate, 'spark');
    w.regard(mate, 4);
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("' + mate[0]!.toUpperCase() + mate.slice(1) + '")');
  await reach(page, '[data-choice=no]');
  for (const size of [{ width: 344, height: 570 }, { width: 751, height: 390 }]) {
    await page.setViewportSize(size);
    await expect.poll(() => page.evaluate(({ detail, mate }) => {
      const { stage } = window.redline;
      const item = stage.world.getObjectByName(detail);
      if (!item?.visible) return false;
      const actor = stage.units.get(mate)!.actor.root;
      if (!actor.visible || !stage.units.get('you')!.actor.root.visible) return false;
      const point = item.getWorldPosition(item.position.clone());
      const { x, y } = stage.project(point.clone());
      if (document.elementFromPoint(x, y)?.tagName !== 'CANVAS') return false;
      if (mate === 'ilyrene') return ['handl', 'handr'].every(bone =>
        actor.getObjectByName(bone)!.getWorldPosition(point.clone()).distanceTo(point) < 0.72);
      return true;
    }, { detail, mate })).toBe(true);
  }
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  expect((await saved(page)).tale.bonds[mate].heart).toBe('over');
  expect(await page.evaluate(id => !!window.redline.stage.world.getObjectByName(id), detail)).toBe(false);
});

for (const choice of ['tell', 'stop']) test(`Pip and Ilyrene hear the last night’s decision in person (${choice})`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'siding-3', tale(['ilyrene', 'pip'], w => {
    w.heart('ilyrene', 'together');
    w.heart('pip', 'spark');
    w.regard('pip', 4);
  }));
  await reach(page, '.marker:has-text("Pip")');
  await reach(page, '[data-choice=near]');
  await reach(page, '[data-choice=' + choice + ']');
  const tell = choice === 'tell';
  await expect(page.locator('.speaker-name')).toContainText(tell ? 'Ilyrene' : 'Pip');
  await expect(page.locator('.dialogue')).toContainText(tell ? 'Did you know yesterday?' : 'Two perfectly good hands');
  await expect.poll(() => page.evaluate(tell => {
    const { units } = window.redline.stage;
    const person = (id: string) => units.get(id)!.actor.root;
    const listener = person('you'), speaker = person(tell ? 'ilyrene' : 'pip');
    return listener.visible && speaker.visible && !person(tell ? 'pip' : 'ilyrene').visible
      && listener.position.distanceTo(speaker.position) < 2;
  }, tell)).toBe(true);
  await page.locator('.dialogue .next').tap();
  if (tell) await page.locator('.dialogue:has-text("His heart’s going so fast") .next').tap();
  await expect.poll(async () => (await saved(page)).tale.bonds.pip.heart).toBe(tell ? 'together' : 'over');
  expect((await saved(page)).tale.bonds.ilyrene.heart).toBe(tell ? 'over' : 'together');
});

test('Ilyrene gives different advice for the last seat and a door that can be held', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 635 });
  for (const full of [true, false]) {
    await openStory(page, 'siding-3', tale(['ilyrene'], w => {
      w.flag('seats');
      w.flag('linnet');
      if (full) w.board(18);
    }));
    await reach(page, '.marker:has-text("Ilyrene")');
    const talk = page.locator('.dialogue:visible');
    await expect(talk).toContainText(full ? 'run straight through' : 'Linnet handed me');
    await talk.locator('.next').tap();
    if (!full) {
      await expect(talk).toContainText('four others');
      await talk.locator('.next').tap();
    }
    await expect(talk.locator('[data-choice=yours]')).toContainText(full ? 'as far as the door' : 'one of them');
    await talk.locator('[data-choice=yours]').tap();
  }
});

test('Carol is beside Hob when the two streets hold the door together', async ({ page }) => {
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'doors', tale([], w => {
    for (const key of ['street-peace', 'radio-air', 'night-mail', 'riders-saved', 'denise-trusts']) w.flag(key);
  }));
  await reach(page, '[data-choice=hold]');
  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
    }
    await expect(page.locator('.dialogue:has-text("doors close on your wrist")')).toBeVisible();
    expect(await page.evaluate(() => {
      const { units } = window.redline.stage;
      const hob = units.get('extra-hob')?.actor.root, carol = units.get('extra-carol')?.actor.root;
      return hob?.visible && carol?.visible && hob.position.distanceTo(carol.position) < 2.1;
    })).toBe(true);
  }
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Carol Whitlock hanging on');
  await reach(page, '.dialogue:has-text("Doors opening") .next');
  await expect(page.locator('.dialogue')).toContainText('Your left glove is caught in the door');
});

// Sample the actual canvas above the dialogue. The ending is one journal
// entry even though it cuts between three locations and two times of day.
const stationFrame = (page: Page) => page.evaluate(async () => {
  const { renderer, world } = window.redline.stage;
  const frame = renderer.info.render.frame;
  while (renderer.info.render.frame < frame + 2) await new Promise(requestAnimationFrame);
  const gl = renderer.getContext(), width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
  const size = Math.floor(height * 0.6);
  const pixels = new Uint8Array(width * size * 4);
  gl.readPixels(0, height - size, width, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let warm = 0, yellow = 0, lamps = 0, light = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!;
    if (r > b + 30 && g > 110) warm++;
    if (r > 165 && g > 110 && b < 85) yellow++;
    if (r > 235 && g < 95 && b < 70) lamps++;
    light += r + g + b;
  }
  return { warm, yellow, lamps, light, pocket: !!world.getObjectByName('crayon-pocket'), textures: renderer.info.memory.textures };
});

test('the girl with the crayons gets out, the last car passes and the same steps dry at dawn', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'doors', tale([], w => {
    for (const key of ['street-peace', 'radio-air', 'night-mail', 'riders-saved', 'denise-trusts', 'voice-home']) w.flag(key);
  }), 7, { reduceMotion: true });
  await reach(page, '[data-choice=hold]');
  await reach(page, '.dialogue:has-text("Doors opening") .next');
  const line = page.locator('.dialogue'), next = line.locator('.next');
  await expect(line).toContainText('Your left glove');
  expect((await stationFrame(page)).pocket).toBe(true);
  const entries = (await saved(page)).trail.entries.length;
  await next.tap();
  await expect(line).toContainText('It’s raining');
  const rain = await stationFrame(page);
  expect(rain.pocket).toBe(false);
  expect(rain.yellow).toBeGreaterThan(100);
  expect((await stationFrame(page)).light).toEqual(rain.light);
  await next.tap();
  await expect(line).toContainText('flat against the glass');
  expect((await stationFrame(page)).lamps).toBeGreaterThan(140);
  await page.getByRole('button', { name: 'Leave story' }).tap();
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(line).toContainText('Your left glove');
  expect((await stationFrame(page)).pocket).toBe(true);
  await next.tap();
  await expect(line).toContainText('It’s raining');
  await next.tap();
  await next.tap();
  await expect(line).toContainText('before dawn');
  const dawn = await stationFrame(page);
  expect(dawn.warm).toBeGreaterThan(rain.warm * 2);
  expect((await saved(page)).trail.entries.length).toBe(entries);
  await page.setViewportSize({ width: 751, height: 390 });
  const wide = await stationFrame(page);
  await next.tap();
  await expect(line).toContainText('a pulse');
  expect((await stationFrame(page)).light).not.toEqual(wide.light);
  await next.tap();
  await expect(line).toContainText('lady who makes the announcements');
  expect((await stationFrame(page)).textures).toBeLessThan(dawn.textures);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(line).toContainText('lady who makes the announcements');
  expect((await stationFrame(page)).pocket).toBe(false);
});

test('the short-handed choice says who will drive before you commit', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 635 });
  await openStory(page, 'doors', tale([], w => w.flag('denise-trusts')));
  await reach(page, '.dialogue:has-text("Doors closing.") .next');
  const attempt = page.locator('[data-choice=try]');
  await expect(attempt).toContainText('take the Motorman’s cap');
  await expect(attempt).toContainText('1 of 4');
  await attempt.tap();
  await reach(page, '.dialogue:has-text("You got eleven off") .next');
  await expect(page.locator('.dialogue')).toContainText('The cap fits');
});

test('Fizzwick remembers being asked to forget and answers the door signal', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'doors', tale(['fizzwick'], w => { w.flag('song'); w.flag('song-forgotten'); }), 7, { music: 0.5, volume: 0.6 });
  await reach(page, '[data-choice=song]');
  await expect(page.locator('.dialogue')).toContainText('You asked me to forget it');
  await expect(page.locator('.speaker-name')).toHaveText('Fizzwick the Loud');
  const lute = () => page.evaluate(() => {
    const bard = window.redline.stage.units.get('fizzwick')!.actor.root;
    return { door: bard.position.x, z: bard.getObjectByName('travelling-lute')!.position.z };
  });
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('four more notes');
  expect((await lute()).z).toBeGreaterThan(0);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('four more notes');
  expect((await lute()).z).toBeGreaterThan(0);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('All passengers must leave');
  const stowed = await lute();
  expect(stowed.z).toBeLessThan(0);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('All passengers must leave');
  expect(await lute()).toEqual(stowed);
});

test('read back a line mid-speech without revealing the next line or the road not taken', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 580 });
  await open(page, 122, { largeText: true });
  await begin(page);
  const recap = page.locator('.story-so-far');
  const read = async () => {
    await page.getByRole('button', { name: 'The story so far' }).tap();
    await recap.locator('.chapter-log summary').tap();
    await expect(recap.locator('.chapter-log li').first()).toBeVisible();
    expect(await recap.evaluate(x => x.scrollWidth <= x.clientWidth + 1)).toBe(true);
  };
  const log = recap.getByRole('list', { name: 'Earlier dialogue' });
  await page.locator('.dialogue .next').tap();
  await read();
  await expect(log).toContainText('Copper Kettle');
  await expect(recap).not.toContainText('You wrote it.');
  await recap.getByRole('button', { name: 'Close' }).tap();
  await reach(page, '.marker:has-text("soldier drinking")');
  await reach(page, '[data-choice=drink]');
  await expect(page.locator('.dialogue')).toContainText('got a shield');
  await read();
  await expect(recap).not.toContainText('That was funny');
  await expect(log).not.toContainText('Then what was it?');
  await recap.getByRole('button', { name: 'Close' }).tap();
  await page.locator('.dialogue .next').tap();
  await read();
  await expect(log.locator('li').first()).toContainText('got a shield');
  await expect(log.locator('li').first()).toContainText('Maren Holt');
  await expect(log).not.toContainText('That was funny');
  await expect(recap).toContainText('That was funny');
  await recap.getByRole('searchbox').fill('its got a shield');
  await expect(log.locator('mark')).toHaveText('It’s got a shield');
  await expect(log.locator('.byline .face')).toBeInViewport();
  await expect(recap.getByRole('searchbox')).toBeInViewport({ ratio: 1 });
  await expect(log).not.toContainText('That was funny');
});

test('an investigation changes the journal prompt and records the result of the actual check', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'farragut', tale(['maren', 'pip']));
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=heal]');
  await expect(page.locator('.dialogue .roll')).toBeVisible();
  const success = (await page.locator('.dialogue .roll').innerText()).includes('Success');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.getByRole('button', { name: 'The story so far' }).tap();
  const recap = page.locator('.story-so-far');
  await expect(recap).toContainText('the only way upstairs');
  await recap.locator('.chapter-log summary').tap();
  await recap.getByLabel('Show dialogue').selectOption('choices');
  const log = recap.getByRole('list', { name: 'Earlier dialogue' });
  await expect(log).toContainText('You’re bleeding. Sit down.');
  await expect(log).toContainText(success ? 'succeeded.' : 'failed.');
  await expect(log).not.toContainText('Where are we?');
});

for (const [width, height] of [SCREENS['cover, large text'], SCREENS['unfolded upright']]) {
  test(`a two-feat kit supplies the missing sidearm without dropping the other feat at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await page.getByRole('button', { name: /^Party/ }).tap();
    await page.locator('[data-hero=maren]').getByRole('button', { name: 'Edit' }).tap();
    const stop = (name: string) => page.locator('.stations').getByRole('button', { name, exact: true }).tap();
    const option = (id: string) => page.locator(`[data-pick="${id}"]`);
    await stop('Ancestry');
    await option('natural-ambition').tap();
    for (const [cls, first, second, alt] of [
      ['fighter', 'double-slice', 'reactive-shield', 'alt-sword-buckler'],
      ['ranger', 'twin-takedown', 'hunted-shot', 'alt-shortbow'],
    ] as const) {
      await stop('Class');
      await option(cls).tap();
      await stop('Training');
      // Changing class fills both feat slots. Start with empty slots so the replacement order is known.
      const feats = page.locator('.group').filter({ has: option(first) });
      const picked = feats.locator('[aria-pressed=true]');
      const count = await picked.count();
      for (let i = 0; i < count; i++) await picked.first().tap();
      await option(first).tap();
      await option(second).tap();
      await expect(picked).toHaveCount(2);
      await expect(feats.locator('h3')).toContainText('replaces ' + (cls === 'fighter' ? 'Double Slice' : 'Twin Takedown'));
      await stop('Gear');
      await page.getByRole('button', { name: 'Suggest a kit' }).tap();
      await expect(option(alt)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.stop-body .note')).toHaveCount(0);
      await option('alt-null').tap();
      await expect(page.locator('.stop-body .note')).toContainText(/needs a (bow|shield)/);
      await option(alt).tap();
      await expect(page.locator('.stop-body .note')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Join the party' })).toBeEnabled();
    }
  });
}

const miloPaperVisible = (page: Page, sheet: string) => page.evaluate(name => {
  const { stage } = window.redline;
  const paper = stage.world.getObjectByName(name) as import('three').Mesh;
  if (!paper) return false;
  const points = paper.geometry.getAttribute('position');
  if (points.getX(2) < 1.7) return false;
  return [0, 2, 3, 5].every(i => {
    const at = paper.localToWorld(paper.position.clone().fromBufferAttribute(points, i));
    const { x, y } = stage.project(at);
    return document.elementFromPoint(x, y) === stage.renderer.domElement;
  });
}, sheet);

/** The correct side faces the camera and the entire clue clears the dialogue. */
const readableInsert = (page: Page, name: string) => page.evaluate(key => {
  const { stage } = window.redline;
  const side = stage.world.getObjectByName(key) as Mesh | undefined;
  if (!side?.visible) return false;
  const corners = side.geometry.getAttribute('position');
  const point = (x: number, y: number) => stage.project(side.localToWorld(side.position.clone().set(x, y, 0)));
  if (point(1, 0).x - point(-1, 0).x < 55) return false;
  for (let i = 0; i < corners.count; i++) {
    const p = point(corners.getX(i), corners.getY(i));
    if (document.elementFromPoint(p.x, p.y) !== stage.renderer.domElement) return false;
  }
  return true;
}, name);

for (const [width, height, reward] of [[412, 570, 'print'], [933, 610, 'picture']] as const) {
  test(`Biscuit's collar leaves the bench and comes back on the dog at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const party = tale(['maren', 'pip', 'grukka']);
    await openStory(page, 'farragut', party, 18, { pace: 5 });
    const bench = () => page.evaluate(() => window.redline.stage.world.getObjectByName('lost-collar')?.visible);
    const reload = async () => {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await page.locator('.dialogue .next').waitFor();
    };
    await page.locator('.dialogue .next').tap();
    await page.locator('.dialogue .next').tap();
    expect(await bench()).toBe(true);
    await page.locator('.marker:has-text("Red collar")').tap();
    await expect(page.locator('.dialogue')).toContainText('BISCUIT');
    await expect.poll(() => readableInsert(page, 'biscuit-tag')).toBe(true);
    await reload();
    expect(await bench()).toBe(false);
    await expect.poll(() => readableInsert(page, 'biscuit-tag')).toBe(true);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('find Milo');
    await expect.poll(() => readableInsert(page, 'milo-reward')).toBe(true);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.marker:has-text("Red collar")')).toHaveCount(0);
    expect(await readableInsert(page, 'milo-reward')).toBe(false);
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('Red collar');
    await page.locator('.pack [data-back]').tap();
    await page.locator('.marker:has-text("woman with a radio")').tap();
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
    const savedParty = (await saved(page)).tale!;
    await openStory(page, 'last-train', savedParty, 18, { pace: 5 });
    const dog = () => page.evaluate(() => {
      const stage = window.redline.stage;
      const boy = stage.units.get('extra-milo')!.actor.root, dog = stage.units.get('extra-biscuit')!.actor.root;
      const cord = dog.getObjectByName('biscuit-lead') as import('three').Mesh;
      const positions = cord.geometry.getAttribute('position'), hand = boy.getObjectByName('handslotr')!;
      const ends = [hand, dog.getObjectByName('lead-knot')!].map((end, i) => {
        const at = dog.localToWorld(dog.position.clone().fromBufferAttribute(positions, i ? positions.count - 1 : 0));
        return at.distanceTo(end.getWorldPosition(end.position.clone())) < 0.05;
      });
      return { boy: !!boy.getObjectByName('milo-coat') && boy.visible, dog: dog.visible,
        tied: ends.every(Boolean) && stage.world.getObjectsByProperty('name', 'biscuit-lead').length === 1,
        collar: !!dog.getObjectByName('biscuit-collar') };
    });
    await page.locator('.dialogue .next').waitFor();
    expect(await dog()).toEqual({ boy: true, dog: true, tied: true, collar: false });
    await reach(page, '[data-choice=' + reward + ']');
    const sheet = reward === 'print' ? 'milo-paw' : 'milo-portrait';
    await expect(page.locator('.dialogue')).toContainText('collar');
    await expect.poll(() => miloPaperVisible(page, sheet)).toBe(true);
    const journal = (await saved(page)).trail.entries;
    await reload();
    await expect.poll(() => miloPaperVisible(page, sheet)).toBe(true);
    expect((await saved(page)).trail.entries).toEqual(journal);
    expect(await dog()).toEqual({ boy: true, dog: true, tied: true, collar: true });
    await page.locator('.open-pack').tap();
    const items = page.locator('.story-items');
    await expect(items).not.toContainText('Red collar');
    await expect(items).toContainText(reward === 'print' ? 'Paw print' : 'Milo’s drawing');
    await expect(items.locator('svg.find-art')).toHaveCount(1);
    const paper = items.locator('.souvenir canvas');
    await paper.scrollIntoViewIfNeeded();
    await expect(paper).toBeInViewport();
    expect(await paper.evaluate((canvas, name) => {
      const held = window.redline.stage.world.getObjectByName(name) as import('three').Mesh<import('three').PlaneGeometry, import('three').MeshBasicMaterial>;
      const art = held.material.map!.image as HTMLCanvasElement;
      return art.toDataURL() === (canvas as HTMLCanvasElement).toDataURL() && canvas.clientWidth > 130;
    }, sheet)).toBe(true);
    await page.locator('.pack [data-back]').tap();
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toHaveText('Milo');
    const onBench = () => page.evaluate(() => {
      const { stage } = window.redline;
      const paw = stage.world.getObjectByName('bench-paw');
      const p = paw && stage.project(paw.getWorldPosition(paw.position.clone()));
      const leg = stage.units.get('extra-biscuit')!.actor.root.getObjectByName('animal-leg')!;
      return { kit: !!stage.world.getObjectByName('milo-kit')?.visible, paw: !!paw, shown: !!p && document.elementFromPoint(p.x, p.y) === stage.renderer.domElement,
        raised: leg.rotation.x < -1.4, holding: !!stage.world.getObjectByName('story-closeup') };
    });
    const inked = reward === 'print';
    await expect.poll(onBench).toEqual({ kit: true, paw: inked, shown: inked, raised: inked, holding: false });
    await reload();
    await expect(page.locator('.speaker-name')).toHaveText('Milo');
    await expect.poll(onBench).toEqual({ kit: true, paw: inked, shown: inked, raised: inked, holding: false });
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
    await expect.poll(onBench).toMatchObject({ kit: false, paw: inked, raised: false, holding: false });
  });
}

for (const [source, width, height] of [['whistle', 344, 545], ['receipt', 751, 390]] as const) {
  test(`Milo recognizes the ${source} and Biscuit signs the portrait at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'last-train', tale(['maren'], w => {
      w.flag('red-collar');
      if (source === 'receipt') w.flag('returned-whistle');
      else w.tale.pack = [{ id: 'whistle', source: 'Battle', stamp: 'hush' }];
    }), 7, { largeText: true, reduceMotion: true });
    for (let i = 0; i < 3; i++) await page.locator('.dialogue .next').tap();
    const special = page.locator('[data-choice=signed]');
    await expect(special).toContainText(source === 'receipt' ? 'receipt' : 'Whistle');
    await special.tap();
    await expect(page.locator('.dialogue')).toContainText('Granddad');
    await page.locator('.dialogue .next').tap();
    await expect.poll(() => miloPaperVisible(page, 'milo-signed')).toBe(true);
    const before = await saved(page);
    expect(before.trail.entries).toContainEqual({ k: 'choose', id: 'signed' });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect.poll(() => miloPaperVisible(page, 'milo-signed')).toBe(true);
    expect((await saved(page)).trail.entries).toEqual(before.trail.entries);
    await page.locator('.open-pack').tap();
    const gift = page.locator('.story-items [data-icon=portrait]');
    await expect(gift).toContainText('Milo and Biscuit’s drawing');
    await expect(page.locator('.story-items')).not.toContainText('Red collar');
    if (source === 'whistle') await expect(page.locator('[data-find=whistle] canvas[data-stamp=hush]')).toHaveCount(1);
    expect(await gift.locator('canvas').evaluate(canvas => {
      const held = window.redline.stage.world.getObjectByName('milo-signed') as import('three').Mesh<import('three').PlaneGeometry, import('three').MeshBasicMaterial>;
      const art = held.material.map!.image as HTMLCanvasElement;
      const pixels = art.getContext('2d')!.getImageData(590, 0, 130, 145).data;
      let purple = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 1]! < 65 && pixels[i + 2]! > 100) purple++;
      return canvas instanceof HTMLCanvasElement && purple > 1400 && art.toDataURL() === canvas.toDataURL();
    })).toBe(true);
    await page.locator('.pack [data-back]').tap();
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toHaveText('Milo');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      return stage.units.get('extra-biscuit')!.actor.root.getObjectByName('animal-leg')!.rotation.x < -1.4 &&
        !stage.world.getObjectByName('bench-paw') && !stage.world.getObjectByName('milo-signed');
    })).toBe(true);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  });
}

test('Biscuit answers the tag twice and holds the second tilt with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openStory(page, 'last-train', tale(['maren'], w => w.flag('red-collar')), 7, { largeText: true });
  const next = page.locator('.dialogue .next');
  await next.tap();
  const tilt = () => page.evaluate(() => window.redline.stage.units.get('extra-biscuit')!.actor.root.getObjectByName('animal-head')!.rotation.z);
  // Sample from before the tap so even a slow browser catches the first tilt.
  await Promise.all([next.tap(), expect.poll(tilt, { intervals: [30] }).toBeGreaterThan(0.42)]);
  await expect(page.locator('.dialogue')).toContainText('brass tag jingles');
  await expect.poll(tilt).toBeLessThan(-0.46);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('brass tag jingles');
  await expect.poll(tilt).toBeLessThan(-0.46);
  await next.tap();
  await expect.poll(tilt).toBeGreaterThanOrEqual(0);
  await expect(page.locator('[data-choice=picture]')).toBeVisible();
  expect(await lost(page, '.dialogue')).toEqual([]);
  expect(await page.locator('.dialogue').evaluate(panel => panel.scrollHeight <= panel.clientHeight)).toBe(true);
  await page.locator('[data-choice=print]').tap();
  await expect(page.locator('.dialogue')).toContainText('receipt');
  await page.setViewportSize({ width: 344, height: 882 });
  await expect.poll(() => miloPaperVisible(page, 'milo-paw')).toBe(true);
});

for (const [width, height] of [SCREENS['cover, large text'], SCREENS['unfolded on its side']]) {
  test(`two signatures open one crew locker, even after changing formation and reloading at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 17, { largeText: true });
    const run = board(PREMADES.slice(0, 4), 41, null, false, 'easy');
    run.signatures = [1, 3];
    run.cleared = 5;
    run.aboard = null;
    run.riders[0]!.boons = ['boots'];
    await page.evaluate(r => {
      const key = 'redline.save.v1';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), run: r }));
    }, run);
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /^Last Train/ }).tap();
    };
    await resume();
    const locker = page.locator('.crew-locker'), offers = locker.locator('button');
    await locker.locator('summary').tap();
    await expect(offers).toHaveCount(2);
    await expect(offers.first()).toContainText('Completes Express Service');
    const text = await offers.allTextContents();
    await resume();
    await locker.locator('summary').tap();
    await expect(offers).toHaveText(text);
    const item = await offers.first().locator('.find-preview b').innerText();
    expect(await locker.evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await offers.first().tap();
    await expect(locker).toHaveCount(0);
    await expect(page.locator('.crew-receipt')).toContainText(item);
    await page.locator('.plan-order').tap();
    await page.getByRole('button', { name: 'Set formation' }).tap();
    await resume();
    await expect(page.locator('.crew-receipt')).toContainText(item);
    await expect(locker).toHaveCount(0);
    await expect(page.locator('.seat').first()).toContainText('Express Service active');
    await expect(page.locator('.ticket')).toContainText('lit tracks');
    await expect(page.locator('.ticket .crowd')).toContainText(/Motorman.*Round 2/);
    await expect(page.locator('.retirement')).toContainText('2 of 3 signed');
  });
}

for (const [mate, line] of [
  ['grukka', 'wet footprints'], ['ilyrene', 'glass is misting'], ['pip', 'hand in your pocket'],
  ['brannoch', 'smell the coffee'], ['fizzwick', 'waiting for the rhyme'],
] as const) test(`the exchanged seat shows what remains of ${mate} before the train pulls away`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  const story = tale([mate, mate === 'pip' ? 'maren' : 'pip'], w => {
    w.flag('cause'); w.board(18); w.heart(mate, 'together');
  });
  if (mate === 'ilyrene' || mate === 'pip') {
    const rng = new SeededRng(5);
    story.you = randomBuild('you', () => rng.next(), { cls: 'wizard', ancestry: mate === 'pip' ? 'elf' : 'goblin' });
  }
  await openStory(page, 'doors', story, 7, { reduceMotion: true });
  await reach(page, '[data-choice=love]');
  const next = page.locator('.dialogue .next');
  await next.tap();
  await next.tap();
  const check = async () => {
    await expect(page.locator('.dialogue')).toContainText(line);
    await expect.poll(() => page.evaluate(async m => {
      const stage = window.redline.stage, { world, renderer, units } = stage;
      const frame = renderer.info.render.frame;
      while (renderer.info.render.frame < frame + 2) await new Promise(requestAnimationFrame);
      const hero = units.get('you')!.actor.root;
      const head = hero.getObjectByName('head')!;
      const hand = hero.getObjectByName('handslotr')!.getWorldPosition(hero.position.clone());
      const onScreen = (point: typeof hand) => {
        const p = stage.project(point.clone());
        return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
      };
      if (units.has(m) || !onScreen(head.getWorldPosition(hero.position.clone()))) return false;
      if (m === 'pip') return hand.y < 0.78 && hand.z > hero.position.z + 0.31 && onScreen(hand)
        && hero.getObjectByName('Mage_Hat')!.rotation.x < -0.75;
      if (m === 'brannoch') return head.rotation.x < -0.3;
      if (m === 'fizzwick') return head.rotation.z > 0.27;
      // Check the actual pixels. A transparent floor can paint over the
      // tracks, and a wide brim can hide the writing on the glass.
      const gl = renderer.getContext(), canvas = renderer.domElement;
      const sample = (x: number, y: number, z: number, wet: boolean) => {
        const point = hero.position.clone().set(x, y, z);
        if (!onScreen(point)) return false;
        const p = stage.project(point), pixels = new Uint8Array(8 * 8 * 4);
        gl.readPixels(p.x * canvas.width / canvas.clientWidth - 4, canvas.height - p.y * canvas.height / canvas.clientHeight - 4, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let hits = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!;
          if (wet ? b > r + 14 && g > r + 8 : r > 196 && g > 165 && r > b) hits++;
        }
        return hits > 4;
      };
      if (m === 'grukka') return sample(30.16, 0.022, 10.6, true) && sample(27.84, 0.022, 10.96, true);
      const glass = world.getObjectByName('window-one')!;
      const center = glass.getWorldPosition(hero.position.clone());
      return glass.visible && glass.parent?.name === 'train-right' && hero.getObjectByName('Mage_Hat')?.parent?.name === 'handslotl'
        && Math.abs(hand.x - center.x) < 0.08
        && Math.abs(hand.z - center.z) < 0.09 && sample(center.x, 1.1, center.z, false);
    }, mate)).toBe(true);
  };
  await check();
  if (mate === 'grukka' || mate === 'ilyrene') {
    const entries = (await saved(page)).trail.entries.length;
    await page.setViewportSize({ width: 751, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await check();
    expect((await saved(page)).trail.entries).toHaveLength(entries);
  }
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('heart is beating');
  expect(await page.evaluate(() => {
    const { world, units } = window.redline.stage;
    return [world.getObjectByName('train-cars')?.visible, !!world.getObjectByName('wet-trail'),
      Math.cos(units.get('you')!.actor.root.getObjectByName('actor-body')!.rotation.y) < -0.98];
  })).toEqual([false, mate === 'grukka', true]);
});

test('the numeral mists over as the hand falls, and Continue holds the legible moment', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openStory(page, 'doors', tale(['ilyrene', 'pip'], w => {
    w.flag('cause'); w.board(18); w.heart('ilyrene', 'together');
  }), 7, { reduceMotion: false });
  await reach(page, '[data-choice=love]');
  const next = page.locator('.dialogue .next');
  await next.tap(); await next.tap();
  await expect(page.locator('.dialogue')).toContainText('glass is misting');
  const mark = () => page.evaluate(() => {
    const { world, units } = window.redline.stage;
    const hero = units.get('you')!.actor.root;
    return [world.getObjectByName('window-one')?.visible, world.getObjectByName('condensation')?.visible,
      hero.getObjectByName('handslotr')!.getWorldPosition(hero.position.clone()).y > 0.9];
  });
  await expect.poll(mark).toEqual([true, false, true]);
  await expect.poll(mark, { timeout: 30_000 }).toEqual([false, true, false]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('glass is misting');
  await expect.poll(mark).toEqual([true, false, true]);
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('heart is beating');
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('The Copper Kettle');
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('window-one'))).toBe(false);
});

test('the exchanged seat leaves the hero on the platform after the train departs, even on reload', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'doors', tale(['maren', 'pip'], w => {
    w.flag('cause'); w.board(18); w.heart('maren', 'together');
  }), 7, { pace: 3 });
  await reach(page, '.dialogue:has-text("Doors closing.") .next');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('[data-choice=love]')).toContainText('They die in your place');
  await reach(page, '[data-choice=love]');
  const next = page.locator('.dialogue .next');
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('fourth buckle');
  await expect.poll(() => page.evaluate(() => {
    const hero = window.redline.stage.units.get('you')!.actor.root;
    const hand = (side: string) => hero.getObjectByName('handslot' + side)!.getWorldPosition(hero.position.clone());
    return hand('r').distanceTo(hand('l')) < 0.2 && hand('r').y < 1;
  })).toBe(true);
  const platform = () => page.evaluate(() => {
    const stage = window.redline.stage;
    return { train: stage.world.getObjectByName('train-cars')?.visible,
      hero: stage.units.get('you')?.actor.root.visible,
      pip: stage.units.get('pip')?.actor.root.visible, maren: stage.units.has('maren') };
  });
  expect(await platform()).toEqual({ train: true, hero: true, pip: true, maren: false });
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('heart is beating');
  expect(await platform()).toEqual({ train: false, hero: true, pip: true, maren: false });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('heart is beating');
  expect(await platform()).toEqual({ train: false, hero: true, pip: true, maren: false });
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('The Copper Kettle');
  expect((await saved(page)).tale.bonds.maren.standing).toBe('dead');
  expect(await page.evaluate(() => window.redline.stage.units.has('maren'))).toBe(false);
});

async function serving(page: Page, dish: string, on: string) {
  await expect.poll(() => page.evaluate(({ dish, on }) => {
    const stage = window.redline.stage, vessel = stage.world.getObjectByName(on);
    const food = vessel?.getObjectByName('portion-' + dish);
    if (!vessel?.visible || !food?.visible || !food.children.length) return false;
    const p = stage.project(food.getWorldPosition(food.position.clone()));
    return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
  }, { dish, on })).toBe(true);
}

test('Hob puts the two cooks’ dish on the counter at closing time and restores it on Continue', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'doors', tale(['maren', 'pip'], w => {
    w.flag('cooked-pies'); w.flag('supper-lesson'); w.flag('supper-shared');
  }), 7, { largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=sit]');
  await reach(page, '.dialogue:has-text("Copper Kettle") .next');
  const next = page.locator('.dialogue .next');
  for (let i = 0; i < 24; i++) {
    await next.waitFor();
    const line = await page.locator('.dialogue').textContent();
    if (line?.includes('for two')) break;
    await next.tap();
  }
  await expect(page.locator('.dialogue')).toContainText('Maren and Pip');
  await expect(page.locator('.dialogue')).toContainText('gate pies');
  await serving(page, 'pies', 'kettle-counter');
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('gate pies');
  await serving(page, 'pies', 'kettle-counter');
  await next.tap();
  await expect.poll(() => page.evaluate(() => !window.redline.stage.world.getObjectByName('portion-pies'))).toBe(true);
});

test('both cooks stay above the dialogue on a short screen as they take turns at the fire', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'grukka', 'pip']), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=why]');
  await reach(page, '.marker:has-text("Cook together")');
  await page.locator('[data-choice=pair]').tap();
  await page.locator('[data-choice=cook-grukka]').tap();
  await page.locator('[data-choice=trout]').tap();
  const cooks = ['grukka', 'maren'];
  for (const name of ['Grukka Two-Rivers', 'Maren Holt', 'Grukka Two-Rivers']) {
    await expect(page.locator('.speaker-name')).toHaveText(name);
    await expectCastInView(page, cooks);
    await serving(page, 'trout', 'bread-pan');
    await page.locator('.dialogue .next').tap();
  }
  await expect(page.locator('.dialogue')).toContainText('scrap of bark');
  await expectCastInView(page, ['you']);
});

test('the last two friends can cook straight from the fire without going through a second menu', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 584 });
  await openStory(page, 'siding', tale(['maren', 'pip'], w => {
    w.part('brannoch', 'gone'); w.part('grukka', 'gone');
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=why]');
  await reach(page, '.marker:has-text("Cook together")');
  await expect(page.locator('[data-choice=pies]')).toContainText('Maren and Pip');
  await expect(page.locator('[data-choice=pair]')).toHaveCount(0);
  await page.locator('[data-choice=pies]').tap();
  await expect(page.locator('.dialogue')).toContainText('seal');
  await serving(page, 'pies', 'bread-pan');
});

test('tonight’s dish follows the conversation and keeps its illustration from the fire to the pack', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'grukka', 'pip', 'ilyrene', 'fizzwick']), 7, { largeText: true });
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=why]');
  await reach(page, '.marker:has-text("Cook together")');
  const panel = page.locator('.dialogue');
  await expect(panel.locator('[data-choice]').first()).toContainText('Grukka and Maren suggest');
  const pick = (id: string) => panel.locator(`[data-choice="${id}"]`).tap();
  const print = (dish: string) => page.locator(`canvas[data-dish="${dish}"]`).evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const trout = await print('trout');
  await pick('pair');
  const seen = new Set<string>();
  for (const cook of ['pip', 'maren', 'grukka', 'brannoch', 'ilyrene', 'fizzwick']) {
    await pick('cook-' + cook);
    const dishes = panel.locator('canvas[data-dish]');
    await expect(dishes).toHaveCount(5);
    for (const picture of await dishes.evaluateAll((plates: HTMLCanvasElement[]) => plates.map(p => p.toDataURL()))) seen.add(picture);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await pick('back');
  }
  expect(seen.size).toBe(15);
  await pick('back');
  await page.setViewportSize({ width: 704, height: 850 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(panel.locator('[data-choice]').first()).toContainText('River trout');
  await pick('trout');
  await serving(page, 'trout', 'bread-pan');
  await reach(page, '.dialogue:has-text("scrap of bark") .next');
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items canvas[data-dish=trout]')).toBeVisible();
  expect(await print('trout')).toBe(trout);
  const bark = page.locator('.recipe-bark');
  await expect(bark).toContainText('Grukka and Maren');
  await expect(bark).toContainText('lemon');
  await expect(bark).not.toContainText('right angles');
  await expect(bark).toContainText('Improvements');
  await page.setViewportSize({ width: 320, height: 480 });
  await expect.poll(() => bark.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('a different pair can take the pan, back out, fold and resume at the second cook', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'grukka', 'pip', 'ilyrene', 'fizzwick']), 7, { largeText: true });
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=why]');
  await reach(page, '.marker:has-text("Cook together")');
  const option = (id: string) => page.locator(`[data-choice="${id}"]`);
  await expect(option('pair')).toBeVisible();
  await option('pair').tap();
  await option('back').tap();
  await expect(option('stew')).toBeVisible();
  await option('pair').tap();
  await option('cook-ilyrene').tap();
  await option('back').tap();
  await option('cook-pip').tap();
  await expect(option('pies')).toContainText('Maren');
  await page.setViewportSize({ width: 704, height: 850 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(option('pies')).toContainText('Gate pies');
  await option('pies').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await expect(page.locator('.dialogue')).toContainText('seal');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
  await reach(page, '.dialogue:has-text("scrap of bark") .next');
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  const first = (await saved(page)).tale;
  expect(first.flags).toContain('cooked-pies');
  await openStory(page, 'siding-2', first);
  await reach(page, '.dialogue:has-text("three logs") .next');
  await expect(page.locator('.marker:has-text("Tend the pan")')).toBeVisible();
  await page.getByRole('button', { name: 'The story so far' }).tap();
  await expect(page.locator('.story-so-far')).toContainText('Tend the pan');
  await page.locator('.story-so-far [data-back]').tap();
  await reach(page, '.marker:has-text("Tend the pan")');
  await expect(page.locator('.dialogue')).toContainText('pastry');
  await serving(page, 'pies', 'bread-pan');
});

test('two cooks remember the first supper, improve the recipe and share it after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'grukka', 'pip', 'ilyrene', 'fizzwick'], w => w.flag('phone')));
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=why]');
  await reach(page, '.marker[data-purpose=lead]:has-text("Cook together")');
  const pot = () => page.evaluate(() => window.redline.stage.world.getObjectByName('supper-pot')?.visible);
  expect(await pot()).toBe(true);
  await expect(page.locator('.dialogue')).toContainText('Save me a plate');
  await expect(page.locator('.dialogue')).toContainText('Make Room');
  await expect(page.locator('[data-choice=stew]')).toContainText('Grukka and Pip');
  await expect(page.locator('[data-choice=bread]')).toContainText('Ilyrene and Fizzwick');
  const cooks = () => page.evaluate(() => ['maren', 'brannoch'].map(id => {
    const p = window.redline.stage.units.get(id)!.actor.root.position;
    return [p.x, p.z];
  }));
  await page.locator('[data-choice=dumplings]').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  expect(await cooks()).toEqual([[17, 15], [21, 15]]);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Brannoch Emberhand');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.speaker-name')).toHaveText('Brannoch Emberhand');
  expect(await pot()).toBe(true);
  expect(await cooks()).toEqual([[17, 15], [21, 15]]);
  await reach(page, '.dialogue:has-text("uniform inspected") .next');
  await expect(page.locator('.dialogue')).toContainText('scrap of bark');
  expect(await cooks()).toEqual([[21, 15], [17, 15]]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('scrap of bark');
  expect(await cooks()).toEqual([[21, 15], [17, 15]]);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  await expect(page.locator('.marker:has-text("Cook together")')).toHaveCount(0);
  expect(await cooks()).toEqual([[7, 9], [19, 11]]);
  const first = (await saved(page)).tale;
  await openStory(page, 'siding-2', first);
  await reach(page, '.marker:has-text("Tend the pot")');
  await expect(page.locator('.dialogue')).toContainText('gravy in my pocket');
  await reach(page, '.dialogue:has-text("waxed cloth") .next');
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  const second = (await saved(page)).tale;
  expect(second.flags).toContain('supper-lesson');
  await openStory(page, 'siding-3', second);
  await reach(page, '.marker:has-text("The last helping")');
  await expect(page.locator('[data-choice=brother]')).toHaveCount(0);
  await page.locator('[data-choice=share]').tap();
  await expect(page.locator('.dialogue')).toContainText('thumb');
  await page.locator('.dialogue .next').tap();
  await expect.poll(pot).toBe(false);
  const last = (await saved(page)).tale;
  for (const m of ['maren', 'brannoch'] as const) expect(last.bonds[m].regard).toBe(second.bonds[m].regard + 1);
  await page.locator('.open-pack').tap();
  await page.locator('.pack').getByRole('button', { name: 'Story', exact: true }).tap();
  await expect(page.locator('.recipe-bark')).toContainText('Watch dumplings');
  await expect(page.locator('.recipe-bark')).toContainText('waxed cloth');
  await expect(page.locator('.story-items')).toContainText('Make Room');
  await expect(page.locator('.story-items')).toContainText('You shared the last helping');
});

for (const guest of ['platform', 'brother']) test('the saved plate reaches the intended guest on the ' + guest + ' route', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'siding-3', tale(['pip'], w => {
    w.flag('marcus'); w.flag('cooked-stew'); w.part('grukka', 'gone');
  }));
  await reach(page, '.marker:has-text("The last helping")');
  await expect(page.locator('.dialogue')).toContainText('Pip takes two spoons');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Grukka');
  await reach(page, '[data-choice=' + guest + ']');
  const name = guest === 'platform' ? 'DENISE' : 'MARCUS';
  await expect(page.locator('.dialogue')).toContainText(name);
  const label = () => page.evaluate(name => {
    const stage = window.redline.stage;
    const tag = stage.world.getObjectByName('supper-for-' + name)?.getObjectByName('supper-label');
    if (!tag) return false;
    return [-0.94, 0.94].every(x => [-0.5, 0.5].every(y => {
      const p = stage.project(tag.localToWorld(tag.position.clone().set(x, y, 0)));
      return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    }));
  }, name);
  await expect.poll(label).toBe(true);
  await page.setViewportSize({ width: 344, height: 570 });
  await expect.poll(label).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect.poll(label).toBe(false);
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  const packed = (await saved(page)).tale;
  expect(packed.flags).toContain('supper-packed');
  await openStory(page, guest === 'platform' ? 'last-train' : 'doors', packed);
  await reach(page, guest === 'platform' ? '.dialogue:has-text("name on the parcel") .next' : '.dialogue:has-text("Steam curls") .next');
  await expect(page.locator('.speaker-name')).toHaveText(guest === 'platform' ? 'Denise Okafor' : 'Marcus Okafor');
  await expect.poll(() => page.evaluate(guest => {
    const stage = window.redline.stage;
    const prop = stage.world.getObjectByName(guest === 'platform' ? 'supper-for-DENISE' : 'last-helping-stew');
    if (!prop?.visible) return false;
    const p = stage.project(prop.getWorldPosition(prop.position.clone()));
    return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
  }, guest)).toBe(true);
  const served = (await saved(page)).tale;
  expect(served.flags).toContain('supper-served');
  await page.locator('.open-pack').tap();
  await expect(page.locator('.recipe-bark')).toContainText(guest === 'platform' ? 'Denise at the gate' : 'Marcus on the 8:47');
  await expect(page.locator('.recipe-bark')).toContainText('Rabbit stew');
  await page.locator('.pack [data-back]').tap();
  if (guest === 'platform') {
    expect(served.flags).toContain('denise-trusts');
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('her place at the gate');
    await expectCastInView(page, ['you', 'extra-nurse', 'extra-denise']);
    await expect.poll(() => page.evaluate(() => {
      const stage = window.redline.stage;
      return !stage.world.getObjectByName('supper-for-DENISE')
        && !!stage.world.getObjectByName('last-helping-stew')
        && stage.units.get('extra-denise')!.actor.root.position.y > 0.4;
    })).toBe(true);
  }
});

for (const dish of ['bread', 'dumplings', 'apples', 'rice']) test('Marcus reaches into the steam after Continue · ' + dish, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openStory(page, 'doors', tale([], w => {
    for (const key of ['marcus', 'supper-packed', 'supper-marcus', 'cooked-' + dish]) w.flag(key);
  }), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("got your message") .next');
  await expect(page.locator('.dialogue')).toContainText('Steam curls');
  const check = async () => {
    await expectCastInView(page, ['you', 'extra-marcus']);
    await serving(page, dish, 'last-helping-' + dish);
    await expect.poll(() => page.evaluate(dish => {
      const stage = window.redline.stage, bowl = stage.world.getObjectByName('last-helping-' + dish);
      const root = stage.units.get('extra-marcus')!.actor.root;
      if (!bowl?.getObjectByName('last-helping-steam')) return false;
      const hand = root.getObjectByName('handl')!.getWorldPosition(root.position.clone());
      const p = stage.project(hand.clone());
      return hand.y > bowl.position.y + 0.5 && Math.hypot(hand.x - bowl.position.x, hand.z - bowl.position.z) < 0.21
        && document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
    }, dish)).toBe(true);
  };
  await check();
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await check();
  await reach(page, '.dialogue:has-text("Would you mind sitting") .next');
  await expect(page.locator('.dialogue')).toContainText('Doors closing');
  expect(await page.evaluate(() => !window.redline.stage.world.getObjectByName('last-helping-steam')
    && window.redline.stage.units.get('you')!.actor.root.position.y === 0)).toBe(true);
});

test('the story so far points to the camp fire and the pan bread comes back on the last night', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  const cookware = () => page.evaluate(() => ['supper-pot', 'bread-pan'].map(id => window.redline.stage.world.getObjectByName(id)?.visible));
  const lead = async (text: string) => {
    await page.getByRole('button', { name: 'The story so far' }).tap();
    await expect(page.locator('.story-so-far')).toContainText(text);
    await page.locator('.story-so-far [data-back]').tap();
  };
  await openStory(page, 'siding', tale(['maren', 'ilyrene', 'fizzwick']));
  await page.locator('.dialogue .next').first().waitFor();
  const marker = page.locator('.marker:has-text("Maren")');
  while (!await marker.isVisible()) {
    await page.locator('.dialogue .next').or(marker).first().waitFor();
    if (!await marker.isVisible()) await page.locator('.dialogue .next').tap();
  }
  await lead('check the fire');
  await marker.tap();
  await reach(page, '[data-choice=why]');
  await reach(page, '.marker:has-text("Cook together")');
  await page.locator('[data-choice=bread]').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Ilyrene Vash');
  expect(await cookware()).toEqual([false, true]);
  await reach(page, '.dialogue:has-text("scrap of bark") .next');
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  await openStory(page, 'siding-3', (await saved(page)).tale);
  await reach(page, '.marker:has-text("The last helping")');
  await expect(page.locator('.dialogue')).toContainText('colder fire');
  expect(await cookware()).toEqual([false, true]);
  await reach(page, '[data-choice=share]');
  await expect(page.locator('.dialogue')).toContainText('flour');
  await page.locator('.dialogue .next').tap();
  await expect.poll(cookware).toEqual([false, false]);
});

test('return a worn find, read its owner’s note and use the reward at the stamp press after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding', tale(['maren', 'pip'], w => {
    w.tale.pack = [{ id: 'token', source: 'Crypt chest', stamp: 'porter' }, { id: 'vest', source: 'Battle' }];
    w.tale.equipped = { token: 'maren', vest: 'you' };
    w.earn(1);
  }));
  await reach(page, '.marker:has-text("horseless")');
  await expect(page.locator('[data-choice=press]')).toHaveCount(0);
  await reach(page, '[data-choice=lost]');
  await expect(page.locator('[data-choice=token]')).toContainText('Worn by Maren');
  await expect(page.locator('[data-choice=token]')).toContainText('16 silver');
  await expect(page.locator('[data-choice=token] canvas[data-stamp=porter]')).toBeVisible();
  await reach(page, '[data-choice=token]');
  await expect(page.locator('.dialogue')).toContainText('leaves the party for good');
  await reach(page, '[data-choice=back]');
  expect((await saved(page)).tale.equipped?.token).toBe('maren');
  await reach(page, '[data-choice=lost]');
  await reach(page, '[data-choice=token]');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '[data-choice=return]');
  await expect(page.locator('.dialogue')).toContainText('very small tooth');
  await expect.poll(() => readableInsert(page, 'cab-receipt')).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('very small tooth');
  await expect.poll(() => readableInsert(page, 'cab-receipt')).toBe(true);
  await reach(page, '[data-choice=press]');
  expect(await readableInsert(page, 'cab-receipt')).toBe(false);
  await expect(page.locator('[data-choice=token]')).toHaveCount(0);
  await reach(page, '[data-choice=vest]');
  const press = () => page.evaluate(() => {
    const { stage } = window.redline;
    const item = stage.world.getObjectByName('in-press-vest');
    return {
      open: !!stage.world.getObjectByName('glove-box'),
      item: !!item,
      printed: !!item?.getObjectByName('ink-sprint')?.visible,
      wearing: !!stage.units.get('you')?.actor.root.getObjectByName('worn-vest')?.getObjectByName('ink-sprint'),
    };
  });
  await expect(page.locator('.dialogue')).toContainText('17 silver');
  await expect(page.locator('[data-choice=sprint] canvas[data-stamp=sprint]')).toBeVisible();
  await expect.poll(press).toEqual({ open: true, item: true, printed: false, wearing: false });
  await reach(page, '[data-choice=back]');
  await expect.poll(press).toMatchObject({ open: false, item: false });
  await reach(page, '[data-choice=press]');
  await reach(page, '[data-choice=vest]');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '[data-choice=sprint]');
  await expect(page.locator('.dialogue')).toContainText('Late transfer');
  await expect.poll(press).toEqual({ open: true, item: true, printed: true, wearing: true });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Late transfer');
  await expect.poll(press).toEqual({ open: true, item: true, printed: true, wearing: true });
  await page.locator('.dialogue .next').tap();
  await expect.poll(press).toMatchObject({ open: false, item: false, wearing: true });
  await expect(page.locator('[data-choice=meter]')).toBeVisible();
  await expect(page.locator('[data-choice=lost], [data-choice=press]')).toHaveCount(0);
  const t = (await saved(page)).tale;
  expect(t.silver).toBe(9);
  expect(t.pack).toEqual([{ id: 'vest', source: 'Battle', stamp: 'sprint' }]);
  expect(t.equipped?.token).toBeUndefined();
  expect(t.deeds.filter(line => line.includes('Lucky Token'))).toHaveLength(1);
  await page.locator('.open-pack').tap();
  await expect(page.locator('[data-find=vest] canvas[data-stamp=sprint]')).toBeVisible();
  await expect(page.locator('[data-find=vest] .pack-stamp')).toContainText('+5 feet of Speed');
  await page.locator('.pack').getByRole('button', { name: 'Story', exact: true }).tap();
  await expect(page.locator('.story-items')).toContainText('Receipt · Lucky Token');
  await expect(page.locator('.story-items')).toContainText('very small tooth');
});

test('the taxi brings change for a Lucky Token once, even if you put the game down opening the parcel', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding', tale(['pip'], w => {
    w.tale.pack = [{ id: 'token', source: 'Thornwood chest', stamp: 'dawn' }, { id: 'badge', source: 'Battle' }];
    w.flag('watch-relieved');
  }));
  await reach(page, '.marker:has-text("horseless")');
  await reach(page, '[data-choice=lost]');
  await reach(page, '[data-choice=token]');
  await reach(page, '[data-choice=return]');
  await reach(page, '[data-choice=no]');
  const first = (await saved(page)).tale;
  expect(first.flags).toContain('returned-token');
  expect(first.flags).not.toContain('chocolate-coin');
  await openStory(page, 'siding-2', first, 11, { largeText: true, reduceMotion: true });
  await reach(page, '.marker:has-text("parcel")');
  await expect(page.locator('.dialogue')).toContainText('I CHECKED');
  await expect.poll(() => readableInsert(page, 'coin-note')).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('I CHECKED');
  await expect.poll(() => readableInsert(page, 'coin-note')).toBe(true);
  await reach(page, '[data-choice=lost]');
  expect(await readableInsert(page, 'coin-note')).toBe(false);
  await expect(page.locator('[data-choice=badge]')).toBeVisible();
  await reach(page, '[data-choice=back]');
  await reach(page, '[data-choice=no]');
  await page.locator('.open-pack').tap();
  await page.locator('.pack').getByRole('button', { name: 'Story', exact: true }).tap();
  await expect(page.locator('.story-items')).toContainText('Chocolate coin');
  await expect(page.locator('.story-items')).toContainText('I CHECKED');
  const second = (await saved(page)).tale;
  expect(second.silver).toBe(first.silver);
  expect(second.pack).toEqual(first.pack);
  await openStory(page, 'siding-3', second);
  await reach(page, '.marker:has-text("horseless")');
  await expect(page.locator('[data-choice=meter]')).toBeVisible();
  expect(await readableInsert(page, 'coin-note')).toBe(false);
});

test('on the last night the change lands in the tray with the receipt', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'siding-3', tale(['fizzwick'], w => {
    w.regard('fizzwick', 4);
    w.tale.pack = [{ id: 'token', source: 'Battle' }];
  }), 11, { largeText: true });
  await reach(page, '.marker:has-text("horseless")');
  await reach(page, '[data-choice=lost]');
  await reach(page, '[data-choice=token]');
  await reach(page, '[data-choice=return]');
  await expect.poll(() => readableInsert(page, 'cab-receipt')).toBe(true);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('I CHECKED');
  await expect.poll(() => readableInsert(page, 'coin-note')).toBe(true);
  await reach(page, '[data-choice=no]');
  expect((await saved(page)).tale.flags).toContain('chocolate-coin');
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=sleep]');
  await reach(page, '[data-choice=no]');
  await reach(page, '.dialogue:has-text("We hope you do") .next');
  await expect(page.locator('.dialogue')).toContainText('Copper. I checked.');
});

test('every shared find can be picked up and read on both sides on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const ids = SHARED_FINDS;
  await openStory(page, 'siding', tale(['pip'], w => {
    w.tale.pack = ids.map(id => ({ id, source: 'Battle', stamp: 'sprint' }));
    w.flag('taxi');
  }), 7, { largeText: true });
  await page.locator('.open-pack').tap();
  const card = page.locator('.inspect-find');
  const image = card.locator('img');
  const snapshot = () => image.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 90; canvas.height = 60;
    const g = canvas.getContext('2d')!;
    g.drawImage(img, 0, 0, 90, 60);
    const pixels = g.getImageData(0, 0, 90, 60).data;
    let visible = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i]! > 120) visible++;
    return { visible, copy: canvas.toDataURL() };
  });
  const sides = new Set<string>();
  for (const id of ids) {
    await page.getByRole('button', { name: 'Inspect ' + BOONS[id]!.name, exact: true }).tap();
    await expect(card.locator('h2')).toHaveText(BOONS[id]!.name);
    for (const back of [false, true]) {
      if (back) {
        await card.getByRole('button', { name: 'Turn over' }).tap();
        await expect(card.locator('.find-trace')).toContainText(TRACES[id]!);
      }
      const { visible, copy } = await snapshot();
      expect(visible, id).toBeGreaterThan(100);
      expect(sides.has(copy), id).toBe(false);
      sides.add(copy);
      expect(await lost(page, '.inspect-find'), id).toEqual([]);
    }
    await card.getByRole('button', { name: 'Put back' }).tap();
  }
  expect((await saved(page)).tale.equipped ?? {}).toEqual({});
});

test('the first taxi shelf and gift tags fit the cover together with their exits', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'siding', tale(['maren', 'pip', 'brannoch', 'fizzwick', 'grukka', 'ilyrene'], w => w.earn(30)), 7, { largeText: true });
  await reach(page, '.marker:has-text("horseless")');
  await reach(page, '[data-choice=pay]');
  await reach(page, '.dialogue:has-text("back door") .next');
  const check = async (count: number) => {
    await expect(page.locator('.dialogue [data-choice]')).toHaveCount(count);
    await expect.poll(() => lost(page, '.dialogue')).toEqual([]);
    await expect(page.locator('.dialogue [data-choice=back]')).toBeInViewport({ ratio: .99 });
  };
  await check(5);
  await page.locator('[data-choice=gift]').tap();
  await check(7);
  await page.locator('[data-choice=back]').tap();
  await page.setViewportSize({ width: 751, height: 390 });
  await check(5);
  await page.locator('[data-choice=back]').tap();
  await expect(page.locator('[data-choice=pay]')).toContainText('30');
});

test('shop for a friend, leave the gift wrapped, then give it once across Continue', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding', tale(['maren', 'pip', 'brannoch', 'fizzwick', 'grukka', 'ilyrene'], w => {
    w.earn(30);
    w.tale.pack = [{ id: 'scratcher', source: 'Battle' }];
    w.tale.equipped = { scratcher: 'maren' };
  }), 7, { largeText: true });
  await reach(page, '.marker:has-text("horseless")');
  await reach(page, '[data-choice=pay]');
  await reach(page, '.dialogue:has-text("back door") .next');
  const shop = page.locator('[data-choice=gift]');
  await expect(shop).toContainText('friend');
  await shop.tap();
  await expect(page.locator('[data-choice=for-fizzwick]')).toContainText('In camp');
  await expect(page.locator('.dialogue .words > p').filter({ hasText: 'Who’s it for?' })).toBeInViewport({ ratio: 0.99 });
  await reach(page, '[data-choice=for-brannoch]');
  await expect(page.locator('[data-choice=vest]')).toHaveCount(0);
  await reach(page, '[data-choice=back]');
  await reach(page, '[data-choice=back]');
  await shop.tap();
  await reach(page, '[data-choice=for-maren]');
  const token = page.locator('[data-choice=token]');
  await expect(token).toContainText('Completes Last Chance');
  expect((await saved(page)).tale.silver).toBe(30);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await token.tap();
  const onCamera = () => page.evaluate(() => {
    const { stage } = window.redline;
    const object = stage.units.get('maren')?.actor.root.getObjectByName('worn-token');
    if (!object?.visible) return false;
    const { x, y } = stage.project(object.getWorldPosition(object.position.clone()));
    return document.elementFromPoint(x, y) === stage.renderer.domElement;
  });
  for (const width of [344, 704]) {
    await page.setViewportSize({ width, height: width === 344 ? 545 : 850 });
    if (width === 704) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
    }
    await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
    await expect(page.locator('.dialogue')).toContainText('heads');
    await expect.poll(onCamera).toBe(true);
    await expect(page.locator('.dialogue')).toContainText('You pay 25 silver');
  }
  await page.locator('.open-pack').tap();
  await page.getByRole('button', { name: 'Maren Holt', exact: true }).tap();
  await expect(page.locator('.pack-items')).toContainText('Lucky Token · Gift');
  await expect(page.locator('.pack-items')).toContainText('Last Chance active');
  await page.locator('.pack [data-back]').tap();
  await page.locator('.dialogue .next').tap();
  await page.locator('.marker:visible').first().waitFor();
  const { tale: current } = await saved(page);
  expect(current.silver).toBe(5);
  expect(current.finds.maren).toEqual(['token']);
  expect(current.equipped).toEqual({ scratcher: 'maren' });
  await expect(page.locator('.marker:has-text("horseless")')).toHaveCount(0);
});

test('a small screen shows who loses the set before a transfer', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding', tale(['maren', 'pip'], w => {
    w.tale.finds.maren = ['deadman'];
    w.tale.finds.pip = ['minute'];
    w.tale.pack = [{ id: 'token', source: 'Thornwood chest', stamp: 'dawn' }, { id: 'coat', source: 'Battle' }];
    w.tale.equipped = { token: 'pip' };
  }), 11, { largeText: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  await pack.getByRole('button', { name: 'Inspect Lucky Token' }).tap();
  await expect(pack.locator('.find-match .set-loss')).toHaveText('Pip Underlark loses Last Chance on transfer.');
  await pack.getByRole('button', { name: 'View gear for Maren Holt' }).tap();
  const item = pack.locator('[data-find=token]');
  for (const part of [item.locator('h3'), item.locator('.set-loss'), item.getByRole('button', { name: 'Transfer Lucky Token' })]) {
    await expect(part).toBeInViewport({ ratio: 0.99 });
    expect(await part.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + 2));
    })).toBe(true);
  }
  expect((await saved(page)).tale.equipped).toEqual({ token: 'pip' });
});

test('inspect a match for a keepsake and see who can complete a set', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding', tale(['maren', 'pip'], w => {
    w.tale.finds.maren = ['deadman'];
    w.tale.pack = [{ id: 'token', source: 'Thornwood chest' }];
  }), 11, { largeText: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  await pack.getByRole('button', { name: 'Inspect Lucky Token' }).tap();
  const match = pack.locator('.find-match');
  await expect(match).toContainText('Maren');
  await expect(match).toContainText('Dead Man’s Handle');
  await match.getByRole('button', { name: 'View gear for Maren Holt' }).tap();
  await expect(pack.getByRole('button', { name: 'Maren Holt', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect((await saved(page)).tale.equipped ?? {}).toEqual({});
  const equip = pack.getByRole('button', { name: 'Equip Lucky Token' });
  await expect(equip).toBeInViewport();
  await equip.tap();
  await pack.getByRole('button', { name: 'Inspect Lucky Token' }).tap();
  await expect(match).toContainText('Set active on Maren');
  expect((await saved(page)).tale.equipped).toEqual({ token: 'maren' });
});

test('inspect a stamped find, turn it over and put it back without moving anyone’s gear', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  const party = tale(['maren', 'pip'], w => {
    w.tale.pack = [{ id: 'token', source: 'Thornwood chest', stamp: 'dawn' }, { id: 'coat', source: 'Battle' }];
    w.tale.equipped = { token: 'pip' };
  });
  await openStory(page, 'siding', party, 11, { largeText: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  const inspect = pack.getByRole('button', { name: 'Inspect Lucky Token' });
  await inspect.tap();
  const detail = pack.locator('.inspect-find');
  await expect(detail).toContainText('Thornwood chest');
  await expect(detail).toContainText('First train');
  await expect(detail).toContainText('Pip');
  await expect(detail).toContainText('Last Chance');
  const photo = detail.locator('img');
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThanOrEqual(360);
  const front = await photo.getAttribute('src');
  await detail.getByRole('button', { name: 'Turn over' }).tap();
  await expect(detail).toContainText('tooth');
  await expect(photo).not.toHaveAttribute('src', front!);
  for (const [width, height] of [[568, 320], [704, 850], [344, 545]] as const) {
    await page.setViewportSize({ width, height });
    expect(await detail.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  }
  await detail.getByRole('button', { name: 'Put back' }).tap();
  await expect(inspect).toBeFocused();
  await pack.getByRole('button', { name: 'Inspect Turnstile Coat' }).tap();
  await detail.getByRole('button', { name: 'Turn over' }).tap();
  await expect(detail).toContainText('ticket');
  await detail.getByRole('button', { name: 'Turn back' }).tap();
  await expect(detail).toContainText('Nimble Dodge');
  await detail.getByRole('button', { name: 'Put back' }).tap();
  expect((await saved(page)).tale.equipped).toEqual(party.equipped);
});

test('taxi offers follow the pack while you consider selling a pair or buying its other half', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 360, height: 570 });
  await openStory(page, 'siding', tale(['maren'], w => {
    w.earn(32);
    w.tale.pack = [{ id: 'badge', source: 'Battle', stamp: 'dawn' }, { id: 'sneer', source: 'Battle' },
      { id: 'scratcher', source: 'Crypt chest' }];
    w.tale.equipped = { badge: 'maren', sneer: 'maren', scratcher: 'you' };
  }), 9, { largeText: true });
  await reach(page, '.marker:has-text("horseless")');
  await reach(page, '[data-choice=lost]');
  await expect(page.locator('[data-choice=badge]')).toContainText('Breaks Night Watch');
  await reach(page, '[data-choice=badge]');
  const offer = page.locator('[data-choice=return]');
  await expect(offer).toContainText('Maren loses Night Watch');
  await expect(offer).toContainText('+1 Armor Class');
  await page.locator('.open-pack').tap();
  await page.locator('.pack [data-find=badge] button:not([data-inspect])').tap();
  await page.locator('.pack [data-back]').tap();
  await expect(offer).toContainText('Worn by you');
  await expect(offer).not.toContainText('loses Night Watch');
  await expect(offer.locator('canvas[data-stamp=dawn]')).toBeVisible();
  await reach(page, '[data-choice=back]');
  await reach(page, '[data-choice=pay]');
  await reach(page, '.dialogue:has-text("back door") .next');
  const token = page.locator('[data-choice=token]');
  await expect(token).toContainText('Completes Last Chance');
  await expect(token).toContainText('critical failure');
  await page.setViewportSize({ width: 568, height: 320 });
  await page.getByRole('button', { name: 'Show 5 choices' }).tap();
  await expect(token).toBeFocused();
  await expect(token).toBeInViewport({ ratio: 0.75 });
  await page.setViewportSize({ width: 360, height: 570 });
  await page.locator('.open-pack').tap();
  await page.locator('.pack [data-find=scratcher] button:not([data-inspect])').tap();
  await page.locator('.pack [data-back]').tap();
  await expect(token).not.toContainText('Completes');
  await expect(token).toContainText('Last Chance');
  await reach(page, '[data-choice=back]');
  await reach(page, '[data-choice=no]');
  const t = (await saved(page)).tale;
  expect(errors).toEqual([]);
  expect(t.silver).toBe(32);
  expect(t.equipped).toEqual({ badge: 'you', sneer: 'maren' });
});

test('the cab quotes all the finds on a folded screen and keeps stamped items out of the press', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'siding-2', tale(['pip'], w => {
    w.tale.pack = ['spark', 'vest', 'badge', 'coat', 'whistle', 'kit', 'dash', 'sneer', 'maul', 'lantern'].map(id => ({ id, source: 'Battle' }));
    w.tale.pack[0]!.stamp = 'dawn';
    w.earn(22);
  }), 11, { largeText: true });
  await reach(page, '.marker:has-text("horseless")');
  await reach(page, '[data-choice=press]');
  await expect(page.locator('[data-choice=spark]')).toHaveCount(0);
  await reach(page, '[data-choice=lantern]');
  await reach(page, '[data-choice=cargo]');
  await reach(page, '[data-choice=lost]');
  await expect(page.locator('[data-choice=lantern]')).toContainText('12 silver');
  await reach(page, '[data-choice=lantern]');
  await reach(page, '[data-choice=return]');
  await expect(page.locator('.dialogue')).toContainText('Three short flashes');
  await expect.poll(() => readableInsert(page, 'cab-receipt')).toBe(true);
  await reach(page, '[data-choice=pay]');
  await reach(page, '[data-choice=scratcher]');
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.marker:has-text("Lie down")')).toBeVisible();
  await page.locator('.open-pack').tap();
  await expect(page.locator('.pack .head')).toContainText('1 silver');
  await expect(page.locator('.pack-items')).toContainText('Scratch-Off Ticket');
  await page.locator('.pack [data-back]').tap();
  await page.locator('.marker:has-text("Lie down")').tap();
  await expect(page.locator('[data-choice=stay]')).toBeVisible();
  const t = (await saved(page)).tale;
  expect(t.silver).toBe(1);
  expect(t.finds.you).toEqual(['scratcher']);
  expect(t.pack?.some(f => f.id === 'lantern')).toBe(false);
});

test('the Warden’s flasks count alongside a First aid stamp moved just before a fight', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'crypt', tale(['maren', 'brannoch'], w => {
    w.flag('flasks');
    w.you.items = { 'healing-potion': 1 };
    w.tale.pack = [{ id: 'vest', source: 'Battle', stamp: 'aid' }];
    w.tale.equipped = { vest: 'maren' };
  }), 7, { lessons: false });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  await pack.getByRole('button', { name: 'Transfer Safety Vest' }).tap();
  await expect(pack.locator('.pack-items')).toContainText('Minor Healing Potion ×3');
  await pack.locator('[data-back]').tap();
  await reach(page, '[data-choice=fight]');
  await reach(page, '.end:visible');
  const counts = () => page.evaluate(() => ['you', 'maren'].map(id => window.redline.battle!.e.get(id).items['healing-potion']));
  expect(await counts()).toEqual([3, 2]);
  expect(await worn(page)).toEqual(['you/vest/chest']);
  expect(await page.evaluate(() => window.redline.stage.units.get('you')!.actor.root
    .getObjectByName('worn-vest')?.getObjectByName('ink-aid')?.visible)).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '.end:visible');
  expect(await counts()).toEqual([3, 2]);
  expect(await worn(page)).toEqual(['you/vest/chest']);
  expect(await page.evaluate(() => window.redline.stage.units.get('you')!.actor.root
    .getObjectByName('worn-vest')?.getObjectByName('ink-aid')?.visible)).toBe(true);
});

test('trade two stamped finds to complete two sets together, cancel or resume on a fold', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'thornwood', tale(['maren'], w => {
    w.tale.pack = [{ id: 'token', source: 'Battle', stamp: 'porter' }, { id: 'badge', source: 'Battle' },
      { id: 'scratcher', source: 'Battle' }, { id: 'lantern', source: 'Crypt chest', stamp: 'dawn' }];
    w.tale.equipped = { token: 'you', badge: 'you', scratcher: 'maren', lantern: 'maren' };
  }), 7, { largeText: true });
  const pack = page.locator('.pack');
  const button = (name: string) => pack.getByRole('button', { name, exact: true });
  await page.locator('.open-pack').tap();
  await button('Inspect Track Lantern').tap();
  const hint = button('View gear for Tam Ashby');
  await expect(hint).toContainText('Lucky Token');
  await expect(hint).toContainText('Last Chance');
  await hint.tap();
  await button('Compare Track Lantern').tap();
  const plan = pack.locator('[data-stow=token]');
  await expect(button('Trade with Maren')).toHaveAttribute('aria-pressed', 'true');
  await expect(plan).toContainText('Gain Night Watch');
  await expect(plan).toContainText('Gain Last Chance');
  await expect(plan).toContainText('HP');
  await button('Return to pack').tap();
  await expect(plan).not.toContainText('Last Chance');
  await button('Trade with Maren').tap();
  await button('Keep current gear').tap();
  expect((await saved(page)).tale.equipped).toEqual({ token: 'you', badge: 'you', scratcher: 'maren', lantern: 'maren' });
  await page.setViewportSize({ width: 610, height: 344 });
  await button('Compare Track Lantern').tap();
  expect(await pack.locator('.compare').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await button('Trade Lucky Token for Track Lantern').tap();
  await expect(pack.locator('.pack-status')).toContainText('Maren equipped Lucky Token');
  await expect(pack.locator('.pack-items > .set-effect')).toContainText('Night Watch active');
  expect((await saved(page)).tale.equipped).toEqual({ token: 'maren', badge: 'you', scratcher: 'maren', lantern: 'you' });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.locator('.open-pack').tap();
  await button('Maren Holt').tap();
  await expect(pack.locator('.pack-items > .set-effect')).toContainText('Last Chance active');
  await expect(pack.locator('[data-find=token]')).toContainText('Equipped · Maren Holt');
  await expect(pack.locator('[data-find=lantern]')).toContainText('Equipped · Tam Ashby');
});

test('compare a transfer into full slots, keep both loadouts or swap once and remember the set', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 610 });
  await openStory(page, 'thornwood', tale(['maren'], w => {
    w.tale.pack = [{ id: 'vest', source: 'Battle', stamp: 'porter' }, { id: 'badge', source: 'Battle' },
      { id: 'sneer', source: 'Battle' }, { id: 'lantern', source: 'Crypt chest', stamp: 'dawn' }];
    w.tale.equipped = { vest: 'you', badge: 'you', sneer: 'maren', lantern: 'maren' };
  }), 7, { largeText: true });
  const pack = page.locator('.pack');
  const tap = async (name: string) => pack.getByRole('button', { name, exact: true }).tap();
  await page.locator('.open-pack').tap();
  await tap('Compare Track Lantern');
  await expect(pack.locator('.compare canvas[data-stamp=dawn]')).toBeVisible();
  await expect(pack.locator('[data-stow=vest] canvas[data-stamp=porter]')).toBeVisible();
  await expect(pack.locator('.from-holder')).toContainText('Maren Holt gives up Track Lantern');
  await expect(pack.locator('.from-holder')).toContainText('Lose Night Watch · +1 Armor Class.');
  await expect(pack.locator('[data-stow=vest]')).toContainText('Gain Night Watch');
  await expect(pack.locator('[data-stow=vest] .loss')).toContainText('HP');
  await expect(pack.locator('[data-stow=badge]')).not.toContainText('Gain Night Watch');
  await tap('Keep current gear');
  expect((await saved(page)).tale.equipped).toEqual({ vest: 'you', badge: 'you', sneer: 'maren', lantern: 'maren' });
  await tap('Compare Track Lantern');
  for (const [width, height] of [[320, 480], [612, 342], [1024, 720]] as const) {
    await page.setViewportSize({ width, height });
    expect(await pack.locator('.compare').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  }
  await tap('Replace Safety Vest');
  await expect(pack.locator('.pack-status')).toContainText('Safety Vest returned to the pack');
  await expect(pack.locator('.pack-items > .set-effect')).toContainText('Night Watch active');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.locator('.open-pack').tap();
  const lantern = pack.locator('[data-find=lantern]');
  await expect(lantern).toContainText('Equipped · Tam Ashby');
  await expect(lantern).toContainText('Tam Ashby loses Night Watch if stowed.');
  await expect(pack.locator('[data-find=vest]')).toContainText('In the pack');
  await tap('Maren Holt');
  await expect(pack.locator('.pack-items > .set-effect')).toHaveCount(0);
  await expect(lantern).toContainText('Tam Ashby loses Night Watch on transfer.');
  await tap('Transfer Track Lantern');
  await expect(pack.locator('.pack-items > .set-effect')).toContainText('Night Watch active');
  await expect(lantern).not.toContainText('Tam Ashby');
  await tap('Tam Ashby');
  await expect(pack.locator('.pack-items > .set-effect')).toHaveCount(0);
});

test('a sideways fold keeps all seven heroes, both pack tabs and the current item reachable', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'grukka', 'pip', 'ilyrene', 'fizzwick'], w => {
    w.tale.pack = [{ id: 'vest', source: 'Crypt chest', stamp: 'dawn' }];
    w.earn(102);
  }), 1, { largeText: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  for (const [width, height] of [[568, 320], [751, 390]] as const) {
    await page.setViewportSize({ width, height });
    expect(await pack.locator('.pack-body').evaluate(el => el.clientHeight)).toBeGreaterThan(height * 0.56);
    for (const part of ['.panel', '.pack-tabs', '.pack-body', '.pack-roster', '.head']) {
      expect(await pack.locator(part).first().evaluate(el => el.scrollWidth <= el.clientWidth + 1), part).toBe(true);
    }
    await pack.locator('.pack-roster button').last().tap();
    await pack.getByRole('button', { name: 'Character sheet', exact: true }).tap();
    await expect(pack.locator('.pack-profile')).toContainText('Ilyrene Vash');
    await pack.getByRole('button', { name: 'Inventory', exact: true }).tap();
    await pack.locator('[data-find=vest] button:not([data-inspect])').tap();
  }
  await expect(pack.locator('[data-find=vest]')).toContainText('In the pack');
  await pack.getByRole('button', { name: 'Close', exact: true }).tap();
  await expect(pack).toHaveCount(0);
});

for (const [width, height] of [[412, 570], [751, 390]] as const) {
  test(`the night ferry carries the whole party without a fight at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const settings = { pace: 5, reduceMotion: width === 412 };
    await openStory(page, 'farragut', tale(['maren', 'grukka', 'ilyrene']), 18, settings);
    const boat = () => page.evaluate(() => window.redline.stage.world.getObjectByName('paper-boat')?.visible);
    const woman = '.marker:has-text("woman with a radio")', collar = '.marker:has-text("Red collar")';
    const pickUpCollar = async () => {
      await reach(page, collar);
      await expect(page.locator('.dialogue')).toContainText('BISCUIT');
    };
    if (width === 751) await pickUpCollar();
    await reach(page, '.marker:has-text("Paper boat")');
    await expect(page.locator('.dialogue')).toContainText('ferry timetable');
    expect(await boat()).toBe(true);
    await expect.poll(() => readableInsert(page, 'ferry-sketch')).toBe(true);
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.dialogue')).toContainText('wake the gull');
    await expect.poll(() => readableInsert(page, 'ferry-rhyme')).toBe(true);
    if (width === 412) await pickUpCollar();
    await reach(page, woman);
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
    expect(await boat()).toBe(false);
    const party = (await saved(page)).tale;
    expect(party.flags).toEqual(expect.arrayContaining(['red-collar', 'paper-boat']));
    await openStory(page, 'mall', party, 18, settings);
    const lamps = () => page.evaluate(() => {
      const ferry = window.redline.stage.world.getObjectByName('night-ferry');
      return { visible: !!ferry?.visible, lights: ['bell', 'gull', 'star'].filter(id => ferry?.getObjectByName('lit-' + id)?.visible),
        x: ferry?.getObjectByName('pool-boat')?.position.x };
    });
    const marker = (name: string) => '.marker:has-text("' + name + ' lamp")';
    await reach(page, marker('Star'));
    await expect(page.locator('.dialogue')).toContainText('wick stays cold');
    expect((await lamps()).lights).toEqual([]);
    await reach(page, marker('Bell'));
    await reach(page, '.dialogue:has-text("clear note") .next');
    await page.locator(marker('Gull')).waitFor();
    const first = await lamps();
    expect(first.lights).toEqual(['bell']);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await page.locator(marker('Gull')).waitFor();
    expect(await lamps()).toEqual(first);
    await expect(page.locator(marker('Bell'))).toHaveCount(0);
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('wake the gull');
    await page.locator('.pack [data-back]').tap();
    await reach(page, marker('Gull'));
    await expect(page.locator('.dialogue')).toContainText('reflection keeps');
    expect((await lamps()).x).toBeLessThan(first.x!);
    await reach(page, marker('Star'));
    await expect(page.locator('.dialogue')).toContainText('NIGHT FERRY PASS');
    expect((await lamps()).lights).toEqual(['bell', 'gull', 'star']);
    await reach(page, '.dialogue:has-text("Under the fold") .next');
    await page.locator('.marker:has-text("Denise")').waitFor();
    expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('pool-boat')?.visible)).toBe(false);
    await reach(page, '.marker:has-text("Denise")');
    await reach(page, '[data-choice=so]');
    expect((await lamps()).visible).toBe(false);
    await reach(page, '[data-choice=ferry]');
    await reach(page, '.dialogue:has-text("EVERYONE") .next');
    await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
    expect(await page.evaluate(() => window.redline.stage.units.has('foe-0'))).toBe(false);
    const crossed = (await saved(page)).tale;
    expect(crossed.flags).toContain('ferry-crossed');
    expect(crossed.flags).not.toContain('keys');
    expect(crossed.silver).toBe(party.silver);
    expect(crossed.slain).toEqual(party.slain);
  });
}

test('walking straight to Denise lets the paper boat go and preserves Pip’s route', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'mall', tale(['pip'], w => { w.flag('paper-boat'); w.regard('pip', 2); }));
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await expect(page.locator('.dialogue')).toContainText('One passenger. Fifty silver.');
  await reach(page, '.dialogue:has-text("For you, nothing") .next');
  await expect(page.locator('[data-choice=badge]')).toBeVisible();
  await expect(page.locator('[data-choice=ferry]')).toHaveCount(0);
  expect((await saved(page)).tale.flags).not.toContain('paper-boat');
});

test('an offline scene change waits for the connection and resumes the same story once', async ({ context }) => {
  // Inspect the browser’s expected disconnections as well as any unexpected errors.
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text() + ' ' + m.location().url); });
  await page.setViewportSize({ width: 412, height: 570 });
  await prepareStory(page, 'crypt', tale(['grukka']));
  const resume = page.getByRole('button', { name: /^Continue/ });
  await expect(resume).toBeVisible();
  await page.waitForFunction(() => window.redline.stage.units.size >= 4);
  const before = await saved(page);
  await context.setOffline(true);
  try {
    await page.waitForFunction(() => !navigator.onLine, null, { timeout: 6000 });
    await resume.tap();
    const waiting = page.getByRole('dialog', { name: 'Scene paused' });
    await expect(waiting).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(waiting).toHaveCount(1);
    await expect(waiting).toBeVisible();
    await waiting.getByRole('button', { name: 'Try again' }).tap();
    await expect(waiting).toContainText('offline');
    expect((await saved(page)).trail).toEqual(before.trail);
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByRole('dialog', { name: 'Scene paused' })).toHaveCount(0);
  await expect(page.locator('.dialogue')).toContainText('Osric Vell', { timeout: 20000 });
  await reach(page, '[data-choice=ask]');
  await expect(page.locator('.speaker-name')).toHaveCount(1);
  expect((await saved(page)).chapter).toBe('crypt');
  expect(errors.length).toBeGreaterThan(0);
  for (const message of errors) expect(message).toMatch(/^Failed to load resource: net::ERR_INTERNET_DISCONNECTED .*\/models\/.*\.glb$/);
});

test('the Mall reveals the bell after Denise points it out, then opens the door onto the uniformed Keeper', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 344, height: 882 });
  await openStory(page, 'mall', tale(['maren']));
  const line = page.locator('.dialogue');
  const view = () => page.evaluate(() => {
    const { stage } = window.redline;
    const inView = (name: string) => {
      const o = stage.world.getObjectByName(name)!;
      const at = stage.project(o.getWorldPosition(o.position.clone()));
      return document.elementFromPoint(at.x, at.y)?.tagName === 'CANVAS';
    };
    return {
      tip: inView('monument-tip'), base: inView('mall-flags'),
      bell: stage.world.getObjectByName('ghost-tower')!.visible && inView('thornwood-bell'),
      door: stage.world.getObjectByName('toll-door')!.visible,
      open: stage.world.getObjectByName('toll-door-leaf')!.rotation.y < -2,
    };
  });
  await expect(line).toContainText('white needle');
  for (const [width, height] of [[344, 882], [751, 390], [412, 570]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(view).toMatchObject({ tip: true, base: true, bell: false, door: false });
  }
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '.dialogue:has-text("bell tower") .next');
  await expect(line).toContainText('one arch');
  await expect.poll(view).toMatchObject({ tip: true, bell: true, door: false });
  await reach(page, '.dialogue:has-text("doors open") .next');
  const threshold = async () => {
    await expect(line).toContainText('ring of keys', { timeout: 20_000 });
    await expect.poll(view).toMatchObject({ door: true, open: true });
    expect(await page.evaluate(() => {
      const { stage } = window.redline;
      const keeper = stage.units.get('foe-0')!.actor.root;
      const hat = keeper.getObjectByName('toll-cap')!;
      const at = stage.project(hat.getWorldPosition(hat.position.clone()));
      return { face: document.elementFromPoint(at.x, at.y)?.tagName, coat: !!keeper.getObjectByName('station-coat'),
        book: !!keeper.getObjectByName('toll-book'), keys: !!keeper.getObjectByName('toll-keys') };
    })).toEqual({ face: 'CANVAS', coat: true, keys: true, book: true });
  };
  await threshold();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await threshold();
});

const clasped = (page: Page) => page.evaluate(() => {
  const { stage } = window.redline;
  const wrist = (id: string) => {
    const root = stage.units.get(id)!.actor.root;
    return root.getObjectByName('handr')!.getWorldPosition(root.position.clone());
  };
  const left = wrist('maren'), right = wrist('pip');
  return left.distanceTo(right) < 0.24 && [left, right].every(at => {
    const p = stage.project(at);
    return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
  });
});

async function nameAtPool(page: Page, name: 'pip' | 'maren', settings: { left?: boolean; ferry?: boolean; silver?: number } = {}) {
  const t = tale(['maren', 'pip'], w => {
    w.tale.aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: false };
    w.flag('two-knots');
    if (settings.left) w.muster([name]);
    if (settings.silver) w.earn(settings.silver);
    if (settings.ferry) w.flag('ferry-pass');
  });
  await openStory(page, 'mall', t, 7, { reduceMotion: true, largeText: true, lessons: false });
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await reach(page, '[data-choice=one]');
  await expect(page.locator('[data-choice=none]')).toContainText('Fight');
  await expect(page.locator(`[data-choice=${name}]`)).toContainText(settings.left ? 'dies' : 'will object');
  await page.locator(`[data-choice=${name}]`).tap();
}

test('Maren stops you pointing at Pip and you can put down silver instead, even after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await nameAtPool(page, 'pip', { silver: 103 });
  const talk = page.locator('.dialogue:visible');
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await expect(talk).toContainText('Pip dies');
  await expect(page.locator('[data-choice=spend]')).toContainText('100 silver');
  expect((await saved(page)).tale.aboard).toBe(0);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await expect(page.locator('[data-choice=spend]')).toBeVisible();
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(() => clasped(page)).toBe(true);
  await page.locator('[data-choice=spend]').tap();
  await expect(talk).toContainText('Don’t let go');
  await expect.poll(() => clasped(page)).toBe(true);
  await reach(page, '.dialogue:has-text("receipt") .next');
  await expect(talk).toContainText('PAID IN FULL');
  const t = (await saved(page)).tale;
  expect(t.aboard).toBe(0);
  expect(t.silver).toBe(3);
  expect(t.bonds.pip.standing).toBe('along');
  expect(t.bonds.pip.regard).toBe(-2);
  expect(t.deeds).toContain('Maren stood up for Pip at the pool. You took back the order.');
  expect(t.flags).toContain('toll-paid');
  expect(t.flags).not.toContain('paid-pip');
});

test('Pip can save Maren with the night ferry pass', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await nameAtPool(page, 'maren', { ferry: true });
  await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
  await expect(page.locator('[data-choice=spend]')).toHaveCount(0);
  await expect.poll(() => clasped(page)).toBe(true);
  await page.locator('[data-choice=cross]').tap();
  await reach(page, '.dialogue:has-text("half the town") .next');
  await expect(page.locator('.dialogue')).toContainText('EVERYONE');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Georgetown');
  expect((await saved(page)).tale.flags).toContain('ferry-crossed');
  expect((await saved(page)).tale.bonds.maren.standing).toBe('along');
});

test('if there is no fare, standing with both friends means facing the Keeper together', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await nameAtPool(page, 'pip');
  await expect(page.locator('.dialogue [data-choice]')).toHaveCount(2);
  await page.locator('[data-choice=defend]').tap();
  await reach(page, '.dialogue:has-text("Stop the Tollkeeper") .next');
  await expect(page.locator('.goal')).toHaveText('Defeat the Tollkeeper');
  expect(await page.evaluate(() => window.redline.battle!.e.get('pip').guardedBy)).toBe('maren');
});

for (const left of [false, true]) test(`a named life at the pool with the partner ${left ? 'at camp' : 'present'}`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await nameAtPool(page, 'pip', { left });
  if (!left) await page.locator('[data-choice=give]').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
  await expect(page.locator('.dialogue')).toContainText('joke');
  await reach(page, '.dialogue:has-text("keys") .next');
  await expect(page.locator('.dialogue')).toContainText(left ? 'exact change' : 'wrist');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText(left ? 'exact change' : 'wrist');
  expect(await page.evaluate(() => window.redline.stage.units.has('pip'))).toBe(false);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText(left ? 'Georgetown' : 'exact change');
  const t = (await saved(page)).tale;
  expect(t.bonds.pip.standing).toBe('dead');
  expect(t.aboard).toBe(1);
  expect(t.bonds.maren.regard).toBe(left ? -3 : -4);
  await page.locator('.open-pack').tap();
  await expect(page.locator('[data-icon=knots]')).toContainText('Pip');
  await expect(page.locator('[data-icon=knots]')).not.toContainText('Once a fight');
});

test('two red knots get a rescue crew across the Mall even without Ray, and leave a signed receipt', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  const t = tale(['maren', 'pip', 'grukka'], w => {
    w.tale.aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: false };
    w.flag('two-knots');
    w.afterFight({ falls: 0, defeated: 0, fallen: [], living: 0, caught: true });
    w.earn(52);
  });
  await openStory(page, 'mall', t, 7, { reduceMotion: true, largeText: true });
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  const talk = page.locator('.dialogue:visible');
  await talk.locator('.next').tap();
  await expect(talk).toContainText('Maren');
  await expect(page.locator('.speaker-name')).toHaveText('Pip Underlark');
  await talk.locator('.next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await expect(talk).toContainText('Pip');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.speaker-name')).toHaveText('Maren Holt');
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    return ['pip', 'maren'].every(id => {
      const actor = stage.units.get(id)!.actor;
      const p = stage.project(actor.root.position.clone());
      return actor.root.visible && document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    });
  })).toBe(true);
  await reach(page, '.dialogue:has-text("Crew travel on one ticket") .next');
  await expect(talk).toContainText('down from 150 to 50 silver');
  await expect(page.locator('[data-choice=pay]')).toContainText('2 silver left');
  await page.locator('[data-choice=pay]').tap();
  await reach(page, '.dialogue:has-text("receipt") .next');
  await expect(talk).toContainText('Pip and Maren');
  await expect.poll(() => readableInsert(page, 'rescue-ticket')).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.setViewportSize({ width: 344, height: 545 });
  await expect.poll(() => readableInsert(page, 'rescue-ticket')).toBe(true);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items')).toContainText('RESCUE CREW');
  await expect(page.locator('.story-items')).toContainText('Pip and Maren');
  expect((await saved(page)).tale.silver).toBe(2);
  expect((await saved(page)).tale.flags).not.toContain('riders-saved');
  await page.locator('.pack [data-back]').tap();
  await talk.locator('.next').tap();
  await expect.poll(() => readableInsert(page, 'rescue-ticket')).toBe(false);
});

test('one crew fare buys a paper receipt, charges once on Continue and comes back to Ray', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  const t = tale(['maren', 'grukka', 'brannoch'], w => { w.flag('riders-saved'); w.earn(57); });
  await openStory(page, 'mall', t);
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await expect(page.locator('.dialogue')).toContainText('Three passengers at fifty each');
  await reach(page, '.dialogue:has-text("Crew travel on one ticket") .next');
  await expect(page.locator('.dialogue')).toContainText('down from 150 to 50 silver');
  const props = () => page.evaluate(() => {
    const actor = window.redline.stage.units.get('foe-0')?.actor;
    return ['toll-book', 'toll-keys'].filter(id => !!actor?.root.getObjectByName(id));
  });
  await expect(page.locator('[data-choice=pay]')).toContainText('7 silver left');
  expect(await props()).toEqual(['toll-book', 'toll-keys']);
  await page.locator('[data-choice=pay]').tap();
  await expect(page.locator('.dialogue')).toContainText('receipt');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('receipt', { timeout: 15000 });
  expect(await props()).toEqual(['toll-book', 'toll-keys']);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items')).toContainText('CREW · 50 silver');
  await page.locator('.pack [data-back]').tap();
  await reach(page, '.dialogue:has-text("adds all your names") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  expect(await props()).toEqual([]);
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('toll-door')!.visible)).toBe(false);
  const after = (await saved(page)).tale;
  expect(after.flags).toContain('crew-fare');
  expect(after.flags).not.toContain('keys');
  expect(after.silver).toBe(7);
  await openStory(page, 'last-train', after);
  await reach(page, '.dialogue:has-text("overtime") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Ray Castellano');
});

test('a party short of silver sees the price and the fight switches books for weapons', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'mall', tale(['maren', 'grukka'], w => w.earn(99)));
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await expect(page.locator('.dialogue')).toContainText('Two passengers at fifty each');
  await reach(page, '.dialogue:has-text("For you, nothing") .next');
  await expect(page.locator('[data-choice=half]')).toContainText('99 of 100');
  await expect(page.locator('[data-choice=pay]')).toHaveCount(0);
  await reach(page, '[data-choice=half]');
  await reach(page, '.dialogue:has-text("bell answers") .next');
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => {
    const root = window.redline.stage.units.get('foe-0')?.actor.root;
    return !!root?.getObjectByName('bone-blade') && !root.getObjectByName('toll-book') && !root.getObjectByName('toll-keys')
      && !!root.getObjectByName('toll-cap') && !window.redline.stage.world.getObjectByName('toll-door')?.visible;
  })).toBe(true);
  expect((await saved(page)).tale.silver).toBe(99);
});

for (const [mates, consequence, arriving] of [
  [[], 'Weaken the Tollkeeper', []],
  [['maren', 'grukka'], 'Block reinforcements in round 2', []],
  [['maren', 'grukka', 'ilyrene'], 'Block reinforcements in round 3', [2]],
] as const) test(`Ilyrene’s map shows what changes at the toll for a party of ${mates.length + 1}`, async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await openStory(page, 'mall', tale([...mates], w => w.flag('knows-map')), 7, { largeText: true });
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await reach(page, '.dialogue:has-text("For you, nothing") .next');
  await expect(page.locator('[data-choice=map]')).toContainText(consequence);
  await expect(page.locator('[data-choice=rite]')).toContainText(consequence + ' on success');
  await page.locator('[data-choice=map]').tap();
  await reach(page, '.dialogue:has-text("folded sheet") .next');
  await reach(page, '.dialogue:has-text("Stop the Tollkeeper") .next');
  await expect(page.locator('.goal')).toHaveText('Defeat the Tollkeeper');
  expect(await page.evaluate(() => window.redline.battle!.e.late.map(x => x.round))).toEqual(arriving);
  if (!mates.length) expect(await page.evaluate(() => window.redline.battle!.e.get('foe-0').maxHp)).toBe(10);
});

test('the route map leaves no imaginary reinforcements at a two-person toll', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'mall', tale(['maren'], w => w.flag('knows-map')));
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await reach(page, '.dialogue:has-text("For you, nothing") .next');
  const map = page.locator('[data-choice=map]');
  await expect(map).toContainText('Face the Tollkeeper alone');
  await map.tap();
  const held = () => page.evaluate(() => {
    const { stage } = window.redline;
    const root = stage.units.get('foe-0')!.actor.root, paper = root.getObjectByName('toll-map');
    if (!paper || !paper.visible || root.getObjectByName('toll-book')!.visible) return false;
    const center = stage.project(paper.getWorldPosition(paper.position.clone()));
    return center.x > 48 && center.x < innerWidth - 48 && center.y > 60 && center.y < document.querySelector('.dialogue')!.getBoundingClientRect().top - 25;
  });
  await expect.poll(held).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('folded sheet');
  await expect.poll(held).toBe(true);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items')).toContainText('The Tollkeeper carries a copy');
  await page.locator('.pack [data-back]').tap();
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Stop the Tollkeeper');
  expect(await page.evaluate(() => {
    const root = window.redline.stage.units.get('foe-0')!.actor.root;
    return !root.getObjectByName('toll-map') && !!root.getObjectByName('toll-book')?.visible;
  })).toBe(true);
  expect(await page.evaluate(() => window.redline.stage.units.has('foe-1'))).toBe(false);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.goal')).toHaveText('Defeat the Tollkeeper');
  await expect(page.locator('.lesson')).not.toContainText('other enemies');
  expect(await page.evaluate(() => window.redline.battle!.e.late)).toHaveLength(0);
});

test('a lone rider walks past the Tollkeeper on their original ticket', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'mall', tale([]));
  await reach(page, '.marker:has-text("Denise")');
  await reach(page, '[data-choice=so]');
  await reach(page, '[data-choice=pay]');
  await reach(page, '.dialogue:has-text("Mind the step") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Denise Okafor');
  const t = (await saved(page)).tale;
  expect(t.flags).toContain('toll-paid');
  expect(t.flags).not.toContain('toll-receipt');
  expect(t.silver).toBe(0);
});

for (const [width, height] of [[360, 640], [568, 320], [751, 390]] as const) {
  test(`preview reinforcements by round and keep the active portrait on screen at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 33, { lessons: false, reduceMotion: true });
    const drill = DRILLS.find(d => d.id === 'parcel')!;
    const plan = drillPlan(drill, PREMADES.slice(0, 4), 'easy');
    await page.evaluate(fight => {
      const key = 'redline.save.v1', s = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...s, fights: { sandbox: fight } }));
    }, new Timeline(plan).save());
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    const end = page.locator('.end:visible'), incoming = page.locator('.incoming'), panel = page.locator('.dossier');
    await end.waitFor();
    await expect.poll(() => visibleTurns(page)).toBeGreaterThanOrEqual(2);
    await page.locator('.line').evaluate(rail => { rail.scrollLeft = rail.scrollWidth; });
    await expect.poll(() => visibleTurns(page)).toBeGreaterThanOrEqual(2);
    await page.locator('.line .here').scrollIntoViewIfNeeded();
    await expect(page.locator('.find-leader')).toContainText('Protect the courier');
    if (width > height) {
      const reaction = (await page.locator('.react').boundingBox())!;
      expect(reaction.x + reaction.width).toBeLessThanOrEqual((await page.locator('.luck button').boundingBox())!.x);
    }
    await expect(incoming).toHaveAccessibleName('Reinforcements · 1 arriving in round 2');
    const actions = () => page.evaluate(() => window.redline.battle!.line.answers.length);
    const before = await actions();
    await incoming.tap();
    await expect(panel.locator('.wave')).toHaveCount(2);
    await expect(panel.locator('.wave').first()).toContainText(/Round 2.*Skeleton Guard/);
    await expect(panel.locator('.wave').last()).toContainText(/Round 3.*Ghoul/);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await panel.getByRole('button', { name: 'Back to the fight' }).tap();
    await expect(panel).toBeHidden();
    expect(await actions()).toBe(before);
    const round = () => page.evaluate(() => window.redline.battle!.e.round);
    for (let n = 0; n < 8 && await round() === 1; n++) {
      await expect.poll(() => page.locator('.line .here').evaluate(el => {
        const box = el.getBoundingClientRect(), rail = el.parentElement!.getBoundingClientRect();
        return box.left >= rail.left - 1 && box.right <= rail.right + 1;
      })).toBe(true);
      const mark = await actions();
      await end.tap();
      await expect.poll(actions).toBeGreaterThan(mark);
      await end.waitFor();
    }
    await expect(incoming).toHaveAccessibleName('Reinforcements · 1 arriving in round 3');
    await incoming.tap();
    await expect(panel.locator('.wave')).toHaveCount(1);
    await expect(panel).not.toContainText('Skeleton Guard');
    await incoming.tap();
    await expect(panel).toBeHidden();
  });
}

for (const [width, height] of [[360, 640], [568, 320], [751, 390]] as const) {
  for (const inLane of [true, false]) {
    test(`Train due previews a ${inLane ? 'way off the tracks' : 'rescue'} before spending an action at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, 9, { lessons: false, reduceMotion: true });
      await page.evaluate(fight => {
        const key = 'redline.save.v1';
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: fight } }));
      }, trainDue(inLane));
      const resume = async () => {
        await page.reload();
        await page.getByRole('button', { name: /Back to the fight/ }).tap();
        await expect(page.locator('.whose')).toContainText('Brannoch');
      };
      await resume();
      const name = inLane ? 'Brannoch' : 'Pip';
      const warning = page.locator('.train-due'), panel = page.locator('.dossier');
      const show = panel.locator('.track-plan', { hasText: name });
      const target = page.locator('.party-rail .hero', { hasText: name });
      const state = () => page.evaluate(() => {
        const { e, line } = window.redline.battle!;
        return { answers: line.answers.length, actions: e.get('brannoch').turn.actions };
      });
      const before = await state();
      await expect(target).toHaveClass(/in-lane/);
      await warning.tap();
      await expect(panel).toContainText('On the tracks');
      await expect(panel.locator('.wave')).toContainText(name);
      await panel.getByRole('button', { name: 'Back to the fight' }).tap();
      await expect(panel).toBeHidden();
      await warning.tap();
      await show.tap();
      const confirm = page.locator('.bar .confirm');
      await expect(confirm).toContainText(inLane ? /Step|Stride/ : 'Pull Clear');
      await expect(page.locator('.bar .hint')).toContainText('marked square');
      const marked = () => page.evaluate(() => window.redline.stage.world.getObjectByName('track-exit')?.visible);
      expect(await marked()).toBe(true);
      await expect(page.locator('.more-actions')).toBeHidden();
      expect(await page.locator('.party-rail .hp').evaluateAll(items =>
        items.every(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= el.closest('button')!.getBoundingClientRect().right),
      )).toBe(true);
      await page.locator('.bar .row [data-back]').tap();
      await expect(confirm).toHaveCount(0);
      expect(await marked()).toBe(false);
      expect(await state()).toEqual(before);
      await warning.tap();
      await show.tap();
      expect(await state()).toEqual(before);
      await confirm.tap();
      await expect(target).not.toHaveClass(/in-lane/);
      await expect.poll(state).toEqual({ answers: before.answers + 1, actions: before.actions - 1 });
      expect(await marked()).toBe(false);
      await resume();
      await expect(target).not.toHaveClass(/in-lane/);
      await warning.tap();
      await expect(panel).toBeVisible();
      await expect(panel.locator('.wave')).not.toContainText(name);
      await expect(show).toHaveCount(0);
    });
  }
}

for (const [width, height] of [[360, 640], [751, 390]] as const) {
  test(`take a night job, put it back, and keep the mail route after reloading at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 9, { largeText: true });
    const enterTrain = () => page.getByRole('button', { name: /^Last Train/ }).tap();
    await enterTrain();
    await page.getByRole('button', { name: /^Leave it/ }).tap();
    const board = page.locator('.work-board'), slip = page.locator('.job-slip');
    const tickets = page.locator('.tickets > button');
    await expect(tickets).toHaveCount(2);
    const original = await tickets.allTextContents();
    for (const id of ['care', 'clock', 'mail'] as const) {
      await board.locator('summary').tap();
      await expect(board.locator('.find-art')).toHaveCount(3);
      expect(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await board.locator('[data-job=' + id + ']').tap();
      await expect(slip).toContainText(JOBS[id].task);
      if (id !== 'mail') {
        await slip.getByRole('button', { name: 'Put back' }).tap();
        await expect(board).toBeVisible();
        expect(await tickets.allTextContents()).toEqual(original);
      }
    }
    const route = page.locator('.ticket:has(.mail-route)');
    const text = await route.innerText();
    await page.reload();
    await enterTrain();
    await expect(slip).toContainText('No such street');
    expect(await route.innerText()).toBe(text);
    await route.tap();
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 30000 });
    const run = await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run);
    expect(run.at).toEqual(mailTicket(run));
    const shift = page.locator('.log .shift');
    await expect(shift).toContainText('Mail 0/2 ✓');
    await expect(shift.locator('span')).toBeHidden();
    await page.locator('.log-toggle').tap();
    await expect(shift.locator('span')).toBeVisible();
    await expect(shift).toContainText('Win to deliver');
    await page.locator('.log-toggle').tap();
  });

  for (const id of ['mail', 'care', 'clock'] as const) {
    test(`issue the ${id} job reward to a chosen rider exactly once at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, 11, { largeText: true });
      const run = board(PREMADES.slice(0, 4), 114);
      run.aboard = null;
      acceptJob(run, id);
      run.riders[1]!.boons.push(id === 'clock' ? 'boots' : 'kit');
      for (let n = 0; n < 2; n++) {
        run.at = mailTicket(run);
        clear(run, run.riders.map(rider), undefined, { round: 2, healed: 3 });
        give(run, null);
        run.aboard = null;
      }
      await page.evaluate(r => {
        const key = 'redline.save.v1';
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), run: r }));
      }, run);
      const resume = async () => {
        await page.reload();
        await page.getByRole('button', { name: /^Last Train/ }).tap();
      };
      await resume();
      const slip = page.locator('.job-slip'), receipt = page.locator('.job-receipt');
      await expect(slip).toContainText(JOBS[id].paid);
      expect(await slip.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      const who = run.riders[1]!.build.name;
      const item = BOONS[JOBS[id].gift]!.name;
      const collect = slip.getByRole('button', { name: `Give ${item} to ${who}` });
      await expect(collect).toHaveAccessibleDescription(id === 'clock' ? /Completes Express Service/ : /Completes House Call/);
      await collect.tap();
      await expect(receipt).toContainText(who + ' carries');
      await resume();
      await expect(slip).toHaveCount(0);
      await receipt.locator('summary').tap();
      await expect(receipt).toContainText(JOBS[id].paid);
      await expect(page.locator('.seat').nth(1)).toContainText(item);
      await expect(page.locator('.mail-route')).toHaveCount(0);
    });
  }
}

test('use night job gear from the action bar, reload the healing bonus and keep the free Step spent', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 630 });
  await open(page, 27, { lessons: false, reduceMotion: true });
  const opening = trainDue(true);
  const owner = opening.plan.party.find(x => x.build.id === 'brannoch')!;
  owner.boons = ['mail-tube', 'quilt', 'green-laces'];
  const patient = opening.plan.party.find(x => x.build.id === 'pip')!;
  patient.state = { hp: 3 };
  const t = new Timeline(opening.plan, opening.answers);
  await page.evaluate(fight => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: fight } }));
  }, t.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Brannoch');
    expect(await worn(page)).toEqual([
      'brannoch/green-laces/footl', 'brannoch/green-laces/footr', 'brannoch/mail-tube/chest', 'brannoch/quilt/chest',
    ]);
  };
  await resume();
  await page.locator('.train-due').tap();
  await page.locator('.track-plan', { hasText: 'Preview Step' }).tap();
  const confirm = page.locator('.track-confirm');
  await expect(confirm).toHaveAccessibleDescription(/0 actions.*3 left/);
  await confirm.tap();
  await expect(page.locator('.party-rail .here')).not.toHaveClass(/in-lane/);
  const gear = page.getByRole('tab', { name: 'Gear' });
  await gear.tap();
  await page.locator('[data-action=send-medicine]').tap();
  const pip = page.locator('.party-rail .hero', { hasText: 'Pip' });
  await pip.tap();
  await expect(page.locator('.tip')).toContainText('Restore 6 HP');
  await page.locator('.tip .go').tap();
  await expect(pip).toContainText('9 /');
  await expect(pip).toContainText('Patchwork Quilt');
  await resume();
  await expect(pip).toContainText('Patchwork Quilt');
  const cost = () => page.evaluate(() => {
    const e = window.redline.battle!.e, hero = e.get('brannoch');
    return [hero.turn.actions, hero.turn.free.has('green-laces'), hero.used.has('send-medicine')];
  });
  expect(await cost()).toEqual([2, true, true]);
  await gear.tap();
  await expect(page.locator('[data-action=send-medicine]')).toHaveAttribute('aria-disabled', 'true');
});

test('the window shows the rider carrying the torn ticket and both halves still meet after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  const run = board(PREMADES.slice(0, 4), 1);
  run.cleared = 3;
  while (passageOf(run).id !== 'mirror') run.seed++;
  run.riders[1]!.boons = ['half-ticket'];
  await open(page);
  await page.evaluate(run => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, settings: { ...s.settings, largeText: true, reduceMotion: true }, run }));
  }, run);
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
  };
  await resume();
  const picture = page.locator('[data-passage=mirror] canvas');
  await expect(picture).toHaveAccessibleName(/Pip Underlark/);
  const pixels = () => picture.evaluate(c => {
    const g = (c as HTMLCanvasElement).getContext('2d')!;
    // Across the tear, inside the purple paper. The face outside it can vary with the GPU.
    return Array.from(g.getImageData(172, 257, 60, 1).data);
  });
  const before = await pixels();
  await page.locator('[data-choice=use-half-ticket]').tap();
  await expect(picture).toHaveAccessibleName(/torn edges/);
  const after = await pixels();
  expect(after).not.toEqual(before);
  await page.setViewportSize({ width: 751, height: 390 });
  await resume();
  await expect(picture).toHaveAccessibleName(/torn edges/);
  expect(await pixels()).toEqual(after);
  await page.getByRole('button', { name: 'Carry on' }).tap();
  await expect(picture).toHaveCount(0);
});

for (const [i, scene] of PASSAGES.entries()) {
  test('put job pay to work between stops · ' + scene.title, async ({ page }) => {
    await page.setViewportSize(i % 2 ? { width: 751, height: 390 } : { width: 360, height: 644 });
    const run = board(PREMADES.slice(0, 4), 1);
    run.cleared = 3;
    while (passageOf(run).id !== scene.id) run.seed++;
    const owner = run.riders[1]!;
    const id = jobIds.find(id => {
      owner.boons = [JOBS[id].gift];
      return passageOf(run).ways.some(w => w.tool);
    })!;
    run.job = { id, stops: [0, 1] };
    const way = passageOf(run).ways.find(w => w.tool)!;
    await open(page);
    await page.evaluate(run => {
      const key = 'redline.save.v1';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), run }));
    }, run);
    await page.reload();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
    const choice = page.locator('[data-choice=' + way.id + ']');
    await expect(choice).toContainText(owner.build.name);
    await expect(choice).toContainText('Keep the item');
    if (i % 2 === 0) {
      const reply = await choice.boundingBox();
      expect(reply!.width).toBeGreaterThanOrEqual(360 - 64);
    } else {
      const station = page.locator('.map [aria-current=step]');
      await expect(station).toBeInViewport({ ratio: 1 });
      expect((await choice.boundingBox())!.y).toBeLessThanOrEqual(390 - 44);
    }
    await expect(page.locator('.shape')).toHaveCount(0);
    await expect(page.locator('.seats .seat')).toHaveCount(run.riders.length);
    const picture = page.locator('.passage canvas');
    await expect(picture).toHaveAccessibleName(/.+/);
    const illustration = () => picture.evaluate(c => (c as HTMLCanvasElement).toDataURL());
    const before = await illustration();
    await choice.tap();
    await expect(page.locator('.told')).toContainText(way.won.text);
    await expect(picture).toHaveAccessibleName(/.+/);
    expect(await illustration() !== before).toBe(true);
    await expect(page.locator('.line-screen')).toBeVisible();
    expect(await page.locator('.line-screen').evaluate(x => x.scrollWidth <= x.clientWidth + 1)).toBe(true);
    await page.getByRole('button', { name: 'Carry on' }).tap();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run.riders[1].boons)).toEqual(owner.boons);
  });
}

test('search back through the Kettle after crossing into Thornwood and resuming', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 635 });
  await openStory(page, 'kettle', tale([]), 7, { largeText: true });
  await reach(page, '.marker:has-text("Warden Vane")');
  await reach(page, '[data-choice=yes]');
  await reach(page, '.marker:has-text("The tapping spoon")');
  await expect(page.getByRole('heading', { name: 'Warden Tern' })).toBeVisible();
  await expect(page.locator('.dialogue:visible')).toContainText('Doors closing');
  await reach(page, '.marker:has-text("north road")');
  await reach(page, '[data-choice=go]');
  await expect(page.locator('.dialogue')).toContainText('The watchpost');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('The watchpost');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Goblins, by the far wall');
  await page.getByRole('button', { name: 'The story so far' }).tap();
  const log = page.locator('.chapter-log');
  await log.locator('summary').tap();
  const input = log.getByRole('searchbox'), list = log.locator('ol');
  await expect(list).toContainText('The watchpost');
  await expect(list).toContainText('The Bell at Thornwood');
  await expect(list).not.toContainText('You already sent someone');
  await log.getByLabel('Choose chapter').selectOption('kettle');
  await expect(list).not.toContainText('The watchpost');
  await input.fill("WHISTLE'S");
  await expect(list).toContainText('Warden Tern');
  await expect(list.locator('.byline .face')).toHaveCount(1);
  await expect(list).not.toContainText('Half now');
  await log.getByLabel('Show dialogue').selectOption('choices');
  await expect(log.getByRole('status')).toContainText('No matches');
  await input.fill('');
  await expect(list).toContainText('Go alone');
  await expect(list).toContainText('We’ll go now');
  await page.setViewportSize({ width: 751, height: 390 });
  await log.getByLabel('Choose chapter').selectOption('all');
  await log.getByLabel('Show dialogue').selectOption('Warden Tern');
  await expect(list).toContainText('Six of us');
  expect(await log.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.locator('.story-so-far [data-back]').tap();
  await expect(page.locator('.dialogue')).toContainText('Goblins, by the far wall');
});

test('a long conversation reveals older exchanges a page at a time and can search beyond the first page', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await prepareStory(page, 'thornwood', tale(['maren']));
  await page.evaluate(() => {
    const key = 'redline.save.v1';
    const history = Array.from({ length: 66 }, (_, i) => ({ speaker: 'Warden Vane', lines: ['Entry ' + (i + 1)] }));
    const chapters = [{ id: 'kettle', history }];
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), chapters }));
  });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('The watchpost');
  await page.getByRole('button', { name: 'The story so far' }).tap();
  const log = page.locator('.chapter-log');
  await log.locator('summary').tap();
  const rows = log.locator('li'), more = log.getByRole('button', { name: 'Read older lines' });
  await expect(rows).toHaveCount(30);
  await expect(rows.first()).toContainText('The Bell at Thornwood');
  await expect(rows.first()).toContainText('Entry 66');
  await more.tap();
  await expect(rows).toHaveCount(60);
  await expect(rows.nth(30)).toBeFocused();
  await expect(page.locator('.story-so-far [data-back]')).toBeInViewport({ ratio: 1 });
  await more.tap();
  await expect(rows).toHaveCount(66);
  await expect(more).toBeHidden();
  await expect(rows.last()).toContainText('Entry 1');
  await log.getByLabel('Show dialogue').selectOption('Warden Vane');
  await expect(rows).toHaveCount(30);
  await log.getByRole('searchbox').fill('Entry 11');
  await expect(rows).toHaveCount(1);
  await expect(rows.first().locator('mark')).toHaveText('Entry 11');
  await log.getByRole('searchbox').press('Escape');
  await expect(log.getByRole('searchbox')).toHaveValue('');
  await expect(rows).toHaveCount(30);
  await log.getByRole('searchbox').press('Escape');
  await expect(page.locator('.story-so-far')).toHaveCount(0);
});

for (const [width, height] of [[344, 600], [751, 390], [933, 620]] as const) {
  test('jump between Last Train tickets, riders and the logbook without committing to a ride at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 11, { largeText: true });
    const run = board(PREMADES.slice(0, 4), 114);
    run.aboard = null;
    acceptJob(run, 'mail');
    for (let n = 0; n < 2; n++) {
      run.at = mailTicket(run);
      clear(run, run.riders.map(rider), undefined, { round: 2, healed: 3 });
      give(run, null);
      run.aboard = null;
    }
    const resume = async () => {
      await page.reload();
      await page.getByRole('button', { name: /^Last Train/ }).tap();
    };
    await page.evaluate(r => {
      const key = 'redline.save.v1';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), run: r }));
    }, run);
    await resume();
    const nav = page.getByRole('navigation', { name: 'On this platform' });
    const jump = async (name: RegExp, target: string) => {
      const button = nav.getByRole('button', { name });
      await button.tap();
      await expect(page.locator(target)).toBeFocused();
      await expect(page.locator(target)).toBeInViewport();
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(await nav.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      if (target !== '.line-screen h1') {
        const end = (await nav.boundingBox())!;
        expect((await page.locator(target).boundingBox())!.y).toBeGreaterThanOrEqual(end.y + end.height - 1);
      }
    };
    await expect(page.locator('.job-slip')).toContainText('Collect your pay');
    await expect(nav).toContainText('3');
    if (width === 344) {
      expect(await page.locator('.shape').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.locator('.line-screen .head').evaluate(el => el.clientHeight)).toBeLessThan(65);
    }
    await jump(/Tickets/, '.tickets');
    await expect(page.locator('.tickets > button')).toHaveCount(3);
    await jump(/Riders/, '.seats');
    await jump(/Platform/, '.line-screen h1');
    await expect(page.locator('.job-slip')).toContainText('Collect your pay');
    const rides = Array.from({ length: 8 }, (_, n) => entry(run, '2026-02-1' + n));
    await page.evaluate(rides => {
      const key = 'redline.save.v1';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), run: null, rides }));
    }, rides);
    await resume();
    await expect(nav.getByRole('button', { name: /Tickets/ })).toHaveCount(0);
    await jump(/Logbook/, '.logbook');
    await jump(/Riders/, '.seats');
    await jump(/Platform/, '.line-screen h1');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run)).toBeNull();
  });
}

test('share out finds spots a complete pair among three loose items', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'siding', tale([], w => {
    w.tale.pack = ['token', 'badge', 'lantern'].map(id => ({ id, source: 'Battle' }));
  }), 7, { largeText: true });
  await page.locator('.open-pack').tap();
  await page.locator('.share-finds').tap();
  const list = page.locator('.outfit');
  await expect(list).toContainText('Gain Night Watch');
  await expect(list.getByRole('checkbox', { name: /Track Lantern/ })).toBeChecked();
  await expect(list.getByRole('checkbox', { name: /Transit Authority Badge/ })).toBeChecked();
  expect((await saved(page)).tale.equipped ?? {}).toEqual({});
  await list.getByRole('button', { name: 'Equip 2 finds' }).tap();
  await expect(page.locator('.pack-items')).toContainText('Night Watch active');
  expect((await saved(page)).tale.equipped).toEqual({ badge: 'you', lantern: 'you' });
});

test('share spare finds by hero, leave one out, and see the set and stamp after Continue', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 600 });
  const initial = { sneer: 'you', vest: 'maren' };
  await openStory(page, 'crypt', tale(['brannoch', 'maren'], w => {
    w.flag('flasks');
    w.tale.equipped = initial;
    w.tale.pack = [{ id: 'sneer', source: 'Battle' }, { id: 'vest', source: 'Battle' },
      { id: 'gloves', source: 'Battle' }, { id: 'transfer', source: 'Battle', stamp: 'aid' },
      { id: 'badge', source: 'Thornwood chest', stamp: 'porter' }];
  }), 7, { lessons: false, largeText: true });
  const pack = page.locator('.pack'), list = pack.locator('.outfit'), share = pack.locator('.share-finds');
  await page.locator('.open-pack').tap();
  await share.tap();
  const badge = list.getByRole('checkbox', { name: /Badge for Tam Ashby/ });
  await expect(list).toContainText('Gain Night Watch · +1 Armor Class.');
  await expect(list).toContainText('Healing potions 2 → 3');
  await expect(list).toContainText('Heavy luggage');
  await expect(list.getByRole('checkbox')).toHaveCount(3);
  await badge.tap();
  await expect(list).not.toContainText('Gain Night Watch');
  await list.getByRole('button', { name: 'Cancel' }).tap();
  await expect(share).toBeFocused();
  expect((await saved(page)).tale.equipped).toEqual(initial);
  await share.tap();
  await expect(badge).toBeChecked();
  const spell = list.getByRole('checkbox', { name: /Transfer Slip for Brannoch/ });
  await spell.tap();
  await expect(list).not.toContainText('Spell DC');
  await expect(list).not.toContainText('Healing potions');
  const apply = list.getByRole('button', { name: 'Equip 2 finds' });
  for (const [width, height] of [[320, 480], [568, 320], [751, 390], [1024, 720]] as const) {
    await page.setViewportSize({ width, height });
    await expect(apply).toBeInViewport({ ratio: 1 });
    expect(await list.evaluate(panel => {
      const [header, choices, action] = Array.from(panel.children, el => el.getBoundingClientRect());
      return header!.bottom <= choices!.top && choices!.bottom <= action!.top;
    })).toBe(true);
    expect(await list.locator('.outfit-list').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  }
  await apply.tap();
  await expect(pack.locator('.pack-status')).toContainText('Equipped 2 finds');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.locator('.open-pack').tap();
  await expect(pack.locator('.pack-profile')).toContainText('Night Watch active');
  await expect(pack.locator('.pack-profile')).toContainText('Heavy luggage');
  await expect(pack.locator('[data-find=transfer]')).toContainText('In the pack');
  expect((await saved(page)).tale.equipped).toEqual({ ...initial, gloves: 'brannoch', badge: 'you' });
  await pack.locator('[data-back]').tap();
  await reach(page, '[data-choice=fight]');
  await reach(page, '.end:visible');
  expect(await page.evaluate(() => window.redline.battle!.e.get('brannoch').feats.has('healing-hands'))).toBe(true);
});

test('Hob and Aldis return to the curb after fighting Vane, even on Continue', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'street', tale(['maren', 'brannoch', 'pip'], w => {
    w.tale.level = 4;
    w.flag('aldis');
  }), 7, { lessons: false, challenge: 'easy' });
  await reach(page, '[data-choice=stop]');
  await reach(page, '.dialogue:has-text("parked car") .next');
  await page.locator('.end:visible').waitFor({ timeout: 30_000 });
  await playFight(page);
  await reach(page, '.dialogue:has-text("bottle of water") .next');
  const speaker = page.locator('.speaker-name');
  await expect(page.locator('.dialogue')).toContainText('three winters');
  await expect(speaker).toHaveText('Hob Arden');
  await reach(page, '.dialogue:has-text("forgotten it") .next');
  await expect(speaker).toHaveText('Aldis Marsh');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(speaker).toHaveText('Aldis Marsh', { timeout: 20_000 });
  await expect(page.locator('.dialogue')).toContainText('under the gate');
});

for (const [mask, width, height] of [[7, 344, 545], [5, 751, 390], [2, 320, 480], [0, 704, 850]] as const) {
  test(`only the passengers named on M Street write in the margins at ${width}`, async ({ page }) => {
    const actors = [
      ['aldis-dead', 'aldis', 'Aldis Marsh', mask === 7 ? 'uncle' : 'first arrow'],
      ['carol-read', 'carol', 'Carol Whitlock', mask === 2 ? 'Arthur' : 'yes'],
      ['miriam-read', 'miriam', 'Miriam', 'six'],
    ] as const;
    const aboard = actors.filter((_, i) => (mask & (1 << i)) !== 0);
    await page.setViewportSize({ width, height });
    await openStory(page, 'doors', tale([], w => {
      w.flag('street-blood'); w.flag('street-names');
      if (mask === 7) w.flag('aldis');
      if (mask === 2) w.flag('minute-returned');
      for (const [flag] of aboard) w.flag(flag);
    }), 7, { largeText: true, reduceMotion: mask !== 7 });
    const talk = page.locator('.dialogue:visible'), next = talk.locator('.next');
    await expect(talk).toContainText('rain on coats');
    const ids = aboard.map(([, id]) => 'extra-street-' + id);
    expect(await page.evaluate(() => [...window.redline.stage.units.keys()].filter(s => s.startsWith('extra-street-')))).toEqual(ids);
    for (let i = 0; i < 5; i++) await next.tap();
    if (!mask) {
      await expect(talk).toContainText('Doors closing');
      return;
    }
    const check = async (name: string, word: string) => {
      await expect(page.locator('.speaker-name')).toHaveText(name);
      await expect(talk).toContainText(word);
      await expect.poll(() => page.evaluate(ids => {
        const { stage } = window.redline;
        const heads = ids.map(id => {
          const a = stage.units.get(id)!.actor;
          if (!a.root.visible || !a.look.features.includes('glow')) return;
          const head = a.root.getObjectByName('head')!;
          const p = stage.project(head.getWorldPosition(head.position.clone()));
          if (document.elementFromPoint(p.x, p.y) === stage.renderer.domElement) return p.x;
        });
        return heads.every((x, i) => x !== undefined && (!i || x - heads[i - 1]! > 22));
      }, ids)).toBe(true);
    };
    for (const [, id, name, word] of aboard) {
      await check(name, word);
      if (id === 'carol') {
        await page.reload();
        await page.getByRole('button', { name: /^Continue/ }).tap();
        await check(name, word);
      }
      await next.tap();
    }
    await expect(talk).toContainText('leaves out the margins');
    await expect.poll(() => readableInsert(page, 'street-register')).toBe(true);
    await page.setViewportSize({ width: 704, height: 830 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(talk).toContainText('leaves out the margins');
    await expect.poll(() => readableInsert(page, 'street-register')).toBe(true);
    await page.locator('.open-pack').tap();
    const slip = page.locator('.souvenir').filter({ hasText: 'M Street register' });
    await expect(slip.locator('canvas')).toBeVisible();
    for (const [, id, name] of actors) expect((await slip.innerText()).includes(name)).toBe(ids.includes('extra-street-' + id));
  });
}

for (const answer of ['yes', 'no'] as const) test(`the three people on the curb can answer the party face to face — ${answer}`, async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'street', tale(['maren', 'brannoch', 'pip'], w => {
    w.tale.level = 4;
    w.flag('cause');
    w.flag('own-seat');
    if (answer === 'yes') w.board(4);
  }), 7, { lessons: false, challenge: 'easy' });
  await reach(page, answer === 'yes' ? '.dialogue:has-text("Fifteen seats are empty now") .next' : '.dialogue:has-text("One of those seats is yours") .next');
  await reach(page, '[data-choice=help]');
  await reach(page, '.dialogue:has-text("worse if they talk") .next');
  await page.locator('.end:visible').waitFor({ timeout: 30_000 });
  await playFight(page);
  await reach(page, '[data-choice=all]');
  const permit = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    return { dropped: world.getObjectByName('dropped-permit')?.visible, lap: !!world.getObjectByName('curb-seat')?.getObjectByName('permit-sign') };
  });
  expect(await permit()).toEqual({ dropped: true, lap: false });
  for (const name of ['Aldis Marsh', 'Carol Whitlock', 'The woman with the girl']) {
    await page.locator('.dialogue .next').tap();
    await expect(page.locator('.speaker-name')).toHaveText(name);
    if (name === 'Carol Whitlock') expect(await permit()).toEqual({ dropped: false, lap: true });
    if (name === 'The woman with the girl') {
      await expect(page.locator('.dialogue')).toContainText('Miriam');
      expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('garden-rake'))).toBe(true);
    }
    await page.locator(`[data-choice=${answer}]`).tap();
    if (answer === 'yes') await page.locator('.dialogue .next').tap();
  }
  const read = answer === 'yes';
  const flags = read ? ['carol-read', 'miriam-read'] : ['carol-spared', 'miriam-spared'];
  await expect(page.locator('.dialogue:visible')).toContainText(/maiden name|streetlights have gone out/);
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.dialogue:visible')).toContainText('last syllable');
  await expect.poll(() => readableInsert(page, 'street-register')).toBe(read);
  if (read) {
    for (const [width, height] of [[344, 545], [751, 390], [1024, 768], [933, 610]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => readableInsert(page, 'street-register'), { message: String(width) }).toBe(true);
    }
  }
  await page.locator('.dialogue:visible .next').tap();
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(flags));
  await openStory(page, 'doors', tale([], w => {
    w.flag('street-blood');
    w.flag('street-names');
    for (const flag of flags) w.flag(flag);
  }));
  await reach(page, '[data-choice=sit]');
  await reach(page, read ? '.dialogue:has-text("Carol’s phone tree") .next' : '.dialogue:has-text("TWO BEDS AVAILABLE") .next');
  await expect(page.locator('.dialogue')).toContainText(read ? 'rakes the leaves' : 'Miriam and her daughter');
});

test('under the gate Aldis gets through, Wren holds on and Hessa says goodbye in person', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'local', tale(['maren', 'brannoch', 'pip'], w => {
    w.tale.level = 3;
    w.flag('seats');
    w.regard('maren', 4);
    w.regard('brannoch', 1);
    w.hear();
  }), 7, { challenge: 'easy', reduceMotion: true });
  await reach(page, '[data-choice=bridge]');
  await reach(page, '[data-choice=out]');
  await reach(page, '.dialogue:has-text("it’s torches") .next');
  const talk = page.locator('.dialogue:visible'), next = talk.locator('.next'), end = page.locator('.end:visible');
  const answers = () => page.evaluate(() => window.redline.battle?.line.answers.length);
  for (let i = 0; i < 16; i++) {
    await end.or(talk).first().waitFor({ timeout: 30_000 });
    if (await talk.count()) break;
    const before = await answers();
    await end.tap();
    // Consecutive heroes can swap turns between two browser frames.
    await expect.poll(answers).not.toBe(before);
  }
  await expect(talk).toContainText('wedding shirt', { timeout: 30_000 });
  const boy = () => page.evaluate(() => {
    const { stage } = window.redline, child = stage.units.get('extra-1')!.actor.root;
    const hand = stage.units.get('you')!.actor.root.getObjectByName('handr')!;
    const back = child.getObjectByName('spine')!;
    return hand.getWorldPosition(hand.position.clone()).distanceTo(back.getWorldPosition(back.position.clone()));
  });
  await expect.poll(boy).toBeLessThan(0.52);
  await next.tap();
  await expect(talk).toContainText('My brother');
  await next.tap();
  await expect(talk).toContainText('You push.');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const gate = stage.world.getObjectByName('portcullis')!;
    const child = stage.units.get('extra-1')!.actor.root;
    return child.position.x - gate.getWorldPosition(gate.position.clone()).x;
  })).toBeLessThan(0.5);
  await page.setViewportSize({ width: 320, height: 480 });
  await reach(page, '.dialogue:has-text("always the quick one") .next');
  await expect(talk).toContainText('Is he eating?');
  await expect.poll(() => talk.evaluate(panel => panel.scrollHeight - panel.clientHeight)).toBeLessThanOrEqual(1);
  await talk.locator('[data-choice=cups]').tap();
  await page.setViewportSize({ width: 344, height: 570 });
  await expect(talk).toContainText('stone cold');
  await next.tap();
  const goodbye = async () => {
    await expect(talk).toContainText('hand flat against');
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const root = (id: string) => stage.units.get(id)!.actor.root;
      const joint = (id: string, part: string) => root(id).getObjectByName(part)!;
      const place = (id: string, part: string) => joint(id, part).getWorldPosition(root(id).position.clone());
      const hand = place('hessa', 'handr'), child = place('wren', 'handr');
      const scarf = stage.world.getObjectByName('scarf-end');
      if (!scarf) return false;
      return hand.distanceTo(place('brannoch', 'head')) < 0.49
        && child.distanceTo(scarf.getWorldPosition(child.clone())) < 0.14
        && [hand, child, ...['hessa', 'brannoch', 'wren'].map(id => place(id, 'head'))].every(p => {
          const screen = stage.project(p);
          return document.elementFromPoint(screen.x, screen.y)?.tagName === 'CANVAS';
        });
    })).toBe(true);
  };
  await goodbye();
  await page.setViewportSize({ width: 751, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await goodbye();
  await next.tap();
  await expect(talk).toContainText('Her hand is still up');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline, captain = stage.units.get('extra-0')!.actor;
    const hand = captain.root.getObjectByName('handslotr')!;
    const p = stage.project(hand.getWorldPosition(hand.position.clone()));
    return document.elementFromPoint(p.x, p.y)?.tagName;
  })).toBe('CANVAS');
  await reach(page, '.dialogue:has-text("DROP IT!") .next');
  await expect(talk).toContainText('her hand comes down');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('scarf-end') === undefined)).toBe(true);
});

for (const route of ['watch', 'stand'] as const) test(`the captain lowers the gate at the bridge — ${route}`, async ({ page }) => {
  await page.setViewportSize(route === 'watch' ? { width: 344, height: 610 } : { width: 751, height: 390 });
  await page.emulateMedia({ reducedMotion: route === 'watch' ? 'reduce' : 'no-preference' });
  await openStory(page, 'local', tale(['maren', 'brannoch', 'pip']));
  await reach(page, '[data-choice=bridge]');
  await expect(page.locator('.dialogue')).toContainText('Cold air');
  const gate = () => page.evaluate(() => {
    const { world, units } = window.redline.stage, grille = world.getObjectByName('portcullis')!;
    const hand = units.get('extra-0')!.actor.root.getObjectByName('handslotr')!;
    const at = window.redline.stage.project(grille.getWorldPosition(grille.position.clone()));
    return {
      up: grille.position.y > 2.5, down: grille.position.y === 0,
      raised: hand.getWorldPosition(hand.position.clone()).y > 1.16,
      inView: document.elementFromPoint(at.x, at.y)?.tagName === 'CANVAS',
      scarf: world.getObjectByName('caught-scarf')?.visible,
    };
  });
  await expect.poll(gate).toMatchObject({ up: true, raised: true, scarf: false, inView: true });
  await reach(page, '[data-choice=' + route + ']');
  if (route === 'stand') {
    await expect(page.locator('.dialogue')).toContainText('stands next to her');
    expect(await page.evaluate(() => {
      const { units } = window.redline.stage;
      return units.get('maren')!.actor.root.position.distanceTo(units.get('extra-0')!.actor.root.position);
    })).toBeLessThan(2.1);
    await reach(page, '.dialogue:has-text("Was there?") .next');
    await page.locator('.dialogue .next').tap();
  }
  const closed = async () => {
    await expect(page.locator('.dialogue')).toContainText('hand comes down', { timeout: 20_000 });
    await expect.poll(gate).toMatchObject({ down: true, raised: false, scarf: route === 'watch', inView: true });
  };
  await closed();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await closed();
});

for (const way of ['park', 'home'] as const) test(`read the drag marks and get both sisters across without fighting the pack · ${way}`, async ({ page }) => {
  const park = way === 'park';
  await page.setViewportSize(park ? { width: 412, height: 570 } : { width: 704, height: 850 });
  await page.emulateMedia({ reducedMotion: park ? 'no-preference' : 'reduce' });
  await openStory(page, 'local', tale(park ? ['grukka', 'maren'] : ['grukka']), park ? 7 : 41, { largeText: true });
  await reach(page, '[data-choice=creek]');
  await reach(page, '.dialogue:has-text("There’s only the one") .next');
  const pack = () => page.evaluate(() => {
    const { stage } = window.redline;
    const sack = stage.world.getObjectByName('winter-sack');
    if (!sack?.visible) return;
    const p = stage.project(sack.getWorldPosition(sack.position.clone()));
    const wolves = ['foe-1', 'foe-2'].map(id => stage.units.get(id)!.actor.root);
    return {
      seen: document.elementFromPoint(p.x, p.y) === stage.renderer.domElement && wolves.every(wolf => {
        const nose = stage.project(wolf.position.clone().setY(0.75));
        return document.elementFromPoint(nose.x, nose.y) === stage.renderer.domElement;
      }),
      together: wolves.every(wolf => wolf.position.distanceTo(sack.position) < 1.9),
    };
  });
  await expect.poll(pack).toEqual({ seen: true, together: false });
  await reach(page, '[data-choice=tracks]');
  await reach(page, '[data-choice=share-food]');
  await reach(page, '.dialogue:has-text("point of one knife") .next');
  await expect(page.locator('.dialogue')).toContainText('a mouthful of red wool');
  await expect.poll(pack).toEqual({ seen: true, together: true });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect.poll(pack).toEqual({ seen: true, together: true });
  await reach(page, '.dialogue:has-text("puts the knives away") .next');
  const dry = () => page.evaluate(() => {
    const { stage } = window.redline;
    return ['extra-vreka', 'grukka'].every(id => {
      const actor = stage.units.get(id)?.actor;
      if (!actor || !actor.root.visible || actor.root.position.z < 18) return false;
      const p = stage.project(actor.root.getObjectByName('head')!.getWorldPosition(actor.root.position.clone()));
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    });
  });
  await expect.poll(dry).toBe(true);
  await reach(page, '[data-choice=' + way + ']');
  await reach(page, '.dialogue:has-text("Never cared for them") .next');
  await expect(page.locator('.dialogue')).toContainText('half your rabbit');
  await expect.poll(dry).toBe(true);
  const onions = () => page.evaluate(() => {
    const { stage } = window.redline, dinner = stage.world.getObjectByName('halved-rabbit');
    if (!dinner || !stage.world.getObjectByName('grukkas-share')) return 0;
    return dinner.children.filter(o => {
      if (o.name !== 'little-onion' || !o.visible || Math.abs(o.position.x) > 0.35) return false;
      const p = stage.project(o.getWorldPosition(o.position.clone()));
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    }).length;
  });
  await expect.poll(onions).toBe(3);
  if (park) {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('half your rabbit');
    await expect.poll(dry).toBe(true);
    await expect.poll(onions).toBe(3);
  }
  await page.locator('.dialogue .next').tap();
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(['fed-pack', 'vreka-' + way]));
  expect((await saved(page)).trail.entries.some(e => e.k === 'fight')).toBe(false);
  if (park) {
    await openStory(page, 'siding-3', (await saved(page)).tale);
    await reach(page, '.marker:has-text("Grukka")');
    await expect(page.locator('.dialogue')).toContainText('those onions are my favourite');
    await expect(page.locator('.speaker-name')).toContainText('Grukka');
  }
});

test('guarding Vreka’s food still starts the four-round rescue', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'local', tale(['grukka']), 7, { largeText: true });
  await reach(page, '[data-choice=creek]');
  await reach(page, '[data-choice=tracks]');
  await reach(page, '[data-choice=protect-food]');
  await reach(page, '.dialogue:has-text("up to the knees") .next');
  await expect.poll(async () => (await saved(page)).trail.entries.some(e => e.k === 'choose' && e.id === 'protect-food')).toBe(true);
  await expect.poll(() => page.evaluate(() => window.redline.battle?.line.plan.goal)).toEqual({ kind: 'hold', rounds: 4, guard: 'foe-0' });
  expect((await saved(page)).tale.flags).not.toContain('fed-pack');
});

test('leaving the far bank to the wolves gives Grukka unfinished business', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStory(page, 'local', tale(['grukka']));
  await reach(page, '[data-choice=creek]');
  await expect(page.locator('.dialogue')).toContainText('sign about dogs');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline, sign = stage.world.getObjectByName('leash-sign')!;
    const p = stage.project(sign.getWorldPosition(sign.position.clone()));
    return document.elementFromPoint(p.x, p.y)?.tagName;
  })).toBe('CANVAS');
  await reach(page, '.dialogue:has-text("There’s only the one") .next');
  await expect(page.locator('.dialogue')).toContainText('On the far bank');
  expect(await page.evaluate(() => {
    const { units } = window.redline.stage, sister = units.get('foe-0')!.actor.root;
    let knives = 0;
    sister.traverse(o => { if (o.userData.gear) knives++; });
    return {
      opposite: units.get('grukka')!.actor.root.position.z > 18 && sister.position.z < 14,
      seated: !!sister.getObjectByName('river-stone'), splint: !!sister.getObjectByName('leg-splint'), knives,
    };
  })).toEqual({ opposite: true, seated: true, splint: true, knives: 2 });
  await reach(page, '[data-choice=leave]');
  await reach(page, '.dialogue:has-text("Move over") .next');
  await expect(page.locator('.dialogue')).toContainText('She sits down');
  expect(await page.evaluate(() => !!window.redline.stage.units.get('grukka')!.actor.root.getObjectByName('river-stone'))).toBe(true);
  await reach(page, '.dialogue:has-text("lips move") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('vreka-left');
  await openStory(page, 'doors', (await saved(page)).tale);
  await reach(page, '[data-choice=sit]');
  await reach(page, '.dialogue:has-text("pair of knife marks") .next');
});

test('Brannoch can tell a guess at the sign from a secret kept since camp', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 700 });
  await openStory(page, 'siding-2', tale(['maren', 'brannoch'], w => w.regard('maren', 4)));
  await reach(page, '.marker:has-text("Maren")');
  await reach(page, '[data-choice=keep]');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('bridge-confided');
  const camp = (await saved(page)).tale;
  await openStory(page, 'doors', camp);
  await reach(page, '.dialogue:has-text("You sang it wrong") .next');
  const answer = page.locator('[data-choice=sorry]');
  await reach(page, '.dialogue:has-text("looking at you") .next');
  await expect(answer).toContainText('She told me at camp');
  await answer.tap();
  await expect(page.locator('.dialogue')).toContainText('I’ll not put my hand');
  await openStory(page, 'doors', tale(['maren', 'brannoch'], w => {
    w.flag('bridge');
    w.regard('brannoch', 5);
  }));
  await reach(page, '.dialogue:has-text("looking at you") .next');
  await expect(answer).toContainText('I guessed when the sign lit up');
  await answer.tap();
  await expect(page.locator('.dialogue')).toContainText('Keep it free');
});

async function expectEmberhandsTogether(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const units = window.redline.stage.units, hessa = units.get('hessa')?.actor.root.position;
    return ['wren', 'brannoch'].every(id => {
      const actor = units.get(id)?.actor.root;
      return actor?.visible && hessa && actor.position.distanceTo(hessa) < 2.1;
    });
  })).toBe(true);
}

test('Hessa remembers the tea at the bridge and gives Maren the missing name', async ({ page }) => {
  await page.setViewportSize({ width: 933, height: 610 });
  await openStory(page, 'doors', tale(['maren', 'brannoch'], w => {
    for (const flag of ['bridge', 'bridge-told', 'bridge-forgiven', 'hessa-met', 'hessa-cups', 'hessa-forgave']) w.flag(flag);
  }));
  await reach(page, '.dialogue:has-text("I drank the other cup") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Hessa Emberhand');
  await expectEmberhandsTogether(page);
  await page.setViewportSize({ width: 344, height: 570 });
  await reach(page, '.dialogue:has-text("The little girl was Wren") .next');
  await expect(page.locator('.dialogue')).toContainText('how to spell Wren');
  await expectCastInView(page, ['maren', 'hessa', 'wren']);
  await expect.poll(() => page.evaluate(() => {
    const stage = window.redline.stage;
    const joint = (id: string, name: string) => {
      const actor = stage.units.get(id)!.actor.root;
      return actor.getObjectByName(name)!.getWorldPosition(actor.position.clone());
    };
    const palm = joint('maren', 'handl'), p = stage.project(palm.clone());
    return joint('maren', 'lowerlegr').y < 0.13 && joint('maren', 'lowerlegl').y > 0.2
      && palm.distanceTo(joint('hessa', 'handr')) < 0.2 && document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
  })).toBe(true);
  await page.locator('.dialogue .next').tap();
  await reach(page, '[data-choice=sit]');
  await reach(page, '.dialogue:has-text("Wren’s is low enough") .next');
  await expect(page.locator('.dialogue')).toContainText('Maren brings the bread');
});

for (const place of ['bridge', 'creek', 'crypt'] as const) {
  test(`a friend still stands where they speak after the ${place} fight and a reload`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 933, height: 610 });
    await openStory(page, place === 'crypt' ? 'crypt' : 'local', tale(['maren', 'brannoch', 'grukka'], w => {
      w.tale.level = 4;
    }), 7, { lessons: false, challenge: 'easy' });
    const route = {
      bridge: ['bridge', 'out'],
      creek: ['creek', 'go'],
      crypt: ['ask', 'help', 'not'],
    };
    for (const id of route[place]) await reach(page, `[data-choice=${id}]`);
    if (place === 'creek') {
      const crossing = async () => {
        await expect(page.locator('.dialogue')).toContainText('up to the knees', { timeout: 20_000 });
        expect(await page.evaluate(() => {
          const { units } = window.redline.stage, at = units.get('grukka')!.actor.root.position;
          return at.z > 14 && at.z < 18 && at.y < 0 && units.get('foe-0')!.actor.root.position.z < 14;
        })).toBe(true);
      };
      await crossing();
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await crossing();
    }
    if (place === 'bridge') {
      await expect(page.locator('.dialogue')).toContainText('from one parapet', { timeout: 20_000 });
      expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('bridge-torches')!.visible)).toBe(true);
    }
    if (place === 'crypt') {
      await reach(page, '.dialogue:has-text("That’s harder") .next');
      await expect(page.locator('.dialogue')).toContainText('sword scrapes');
      await page.locator('.dialogue .next').tap();
      await expect(page.locator('.dialogue')).toContainText('on your side');
      await expect(page.locator('.speaker-name')).toHaveText('The Conductor');
      await expect(page.locator('.speaker-name')).toBeInViewport();
      expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('crypt-gap')!.visible)).toBe(false);
    }
    const before = { bridge: 'from one parapet', creek: 'up to the knees', crypt: 'see your fare' };
    await reach(page, `.dialogue:has-text("${before[place]}") .next`);
    await page.locator('.end:visible').waitFor({ timeout: 30_000 });
    if (place === 'creek') expect(await page.evaluate(() => !!window.redline.stage.units.get('foe-0')!.actor.root.getObjectByName('river-stone'))).toBe(false);
    if (place === 'crypt') {
      await expect(page.locator('.goal')).toHaveText('Defeat enemies');
      const ally = page.locator('.line .ally button');
      await expect(ally).toHaveAccessibleName('The Conductor');
      await expect(ally).toHaveAccessibleDescription('Ally · Acts independently');
      const names = await page.evaluate(() => {
        const { stage, battle } = window.redline;
        return battle!.e.creatures.filter(c => c.side === 'foe').map(c => stage.units.get(c.id)!.pointer.querySelector('b')!.textContent);
      });
      expect(names).toContain('Champ');
      expect(names).toContain('Guard 1');
      for (const [width, height] of [[344, 610], [751, 390], [933, 610]] as const) {
        await page.setViewportSize({ width, height });
        await ally.tap();
        await expect(page.locator('.dossier')).toContainText('Fights on your side');
        await expect(page.locator('.dossier')).toContainText('Electric Arc');
        await expect(page.locator('.dossier')).not.toContainText('stat block');
        await expect(ally.locator('.ally-tag')).toBeInViewport();
        await page.locator('.dossier [data-back]').tap();
      }
    }
    await playFight(page);
    const speaker = page.locator('.speaker-name');
    if (place === 'bridge') {
      await reach(page, '.dialogue:has-text("wedding shirt") .next');
      await expect(speaker).toHaveText('Aldis Marsh');
      await reach(page, '.dialogue:has-text("Hess.") .next');
      await expect.poll(() => page.evaluate(() => !!window.redline.stage.units.get('hessa')?.actor.root.getObjectByName('red-scarf'))).toBe(true);
    }
    const who = { bridge: 'Hessa Emberhand', creek: 'Vreka', crypt: 'The Conductor' };
    await expect(speaker).toHaveText(who[place]);
    if (place === 'bridge') await expectEmberhandsTogether(page);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(speaker).toHaveText(who[place], { timeout: 20_000 });
    if (place === 'bridge') await expectEmberhandsTogether(page);
    await expect(speaker).toBeInViewport();
    if (place === 'crypt') {
      await reach(page, '.dialogue:has-text("The far wall opens") .next');
      expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('crypt-gap')!.visible)).toBe(true);
    }
  });
}

test('check the night ward on a phone, drink a potion and resume before winning', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, 17, { lessons: false, reduceMotion: true, largeText: true });
  const run = board(PREMADES.slice(0, 4), 114, null, false, 'easy');
  run.aboard = null;
  acceptJob(run, 'care');
  for (const rider of run.riders) rider.state = { hp: 9, items: { 'healing-potion': 1 } };
  await page.evaluate(r => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), run: r }));
  }, run);
  const enter = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Last Train/ }).tap();
  };
  await enter();
  await page.locator('.tickets > button').first().tap();
  const log = page.locator('.log'), shift = log.locator('.shift');
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 30_000 });
  await expect(shift.locator('b')).toHaveText('Ward 0/2');
  await page.setViewportSize({ width: 1280, height: 720 });
  await settled(page);
  const rat = page.locator('.pointer:visible', { hasText: 'Rat' });
  await expect(rat).toBeVisible();
  await expect.poll(() => rat.evaluate(el => {
    const r = el.getBoundingClientRect(), log = document.querySelector('.log')!.getBoundingClientRect();
    return (r.right <= log.left || r.top >= log.bottom || r.bottom <= log.top) &&
      el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }), { timeout: 2000 }).toBe(true);
  await rat.tap();
  await settled(page);
  await page.getByRole('button', { name: /^Return to Pip/ }).tap();
  await page.setViewportSize({ width: 360, height: 640 });
  await settled(page);
  const last = log.locator('[role=log] p').last();
  await expect.poll(() => last.evaluate(el => {
    const parent = el.parentElement!.getBoundingClientRect(), row = el.getBoundingClientRect();
    return row.top >= parent.top - 1 && row.bottom <= parent.bottom + 1;
  })).toBe(true);
  await log.locator('.log-toggle').tap();
  await expect(shift.locator('span')).toBeVisible();
  await expect(shift).toContainText('potion');
  await log.locator('.log-toggle').tap();
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action="item:healing-potion"]').tap();
  await page.locator('.party-rail .here').tap();
  await page.locator('.tip .go').tap();
  await expect(shift.locator('b')).toHaveText('Ward 0/2 ✓');
  await expect(page.locator('.end:visible')).toBeVisible();
  await enter();
  await expect(shift).toContainText('Ward 0/2 ✓', { timeout: 20_000 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(shift.locator('span')).toBeVisible();
  await expect(shift).toContainText('HP recovered. Win');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).run.job.stops)).toEqual([]);
  await playFight(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await expect(page.locator('.modal')).toContainText('The nurse slips a healing potion');
  const firstPatch = () => page.evaluate(() => {
    const run = JSON.parse(localStorage.getItem('redline.save.v1')!).run;
    return { stops: run.job.stops, recovery: run.last[1], potions: run.riders[1].state.items['healing-potion'] };
  });
  await expect.poll(firstPatch).toMatchObject({ stops: [0], recovery: { used: 1, found: 2 }, potions: 2 });
  await enter();
  expect(await firstPatch()).toMatchObject({ stops: [0], potions: 2 });
});

test('a failed holdout on the cover explains the survival goal', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await enter(page);
  await page.locator('[data-goal=hold]').tap();
  for (let i = 0; i < 6; i++) await page.locator('[data-foe=wight]').tap();
  await page.getByRole('button', { name: 'Fight', exact: true }).tap();
  const end = page.locator('.end:visible'), result = page.locator('.modal:visible');
  for (let i = 0; i < 20; i++) {
    await end.or(result).first().waitFor({ timeout: 30_000 });
    if (await result.count()) break;
    await end.tap();
  }
  await expect(result.locator('h2')).toHaveText('The party falls');
  await expect(result).toContainText('Keep at least one hero above 0 HP through round 5.');
});

test('a fired crossbow stays empty on Continue until Pip seats another bolt', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 3, { lessons: false, pace: 3 });
  const pip = PREMADES.find(b => b.id === 'pip')!;
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 3,
    party: [{ build: { ...pip, hands: { main: 'crossbow' } }, at: { x: 3, y: 7 } }],
    foes: [{ id: 'zombie-shambler', at: { x: 7, y: 7 }, hp: 80 }],
  });
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.fights = { sandbox: f };
    localStorage.setItem(k, JSON.stringify(s));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Pip');
  };
  const loaded = () => page.evaluate(() => !!window.redline.stage.units.get('pip')!.actor.root.getObjectByName('quarrel'));
  await resume();
  expect(await loaded()).toBe(true);
  await settled(page);
  const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 7, y: 7 }));
  await page.touchscreen.tap(at.x, at.y - 9);
  await page.locator('.tip .go').tap();
  const reload = page.locator('[data-action^="reload:"]');
  await expect(reload).toBeEnabled();
  expect(await loaded()).toBe(false);
  await resume();
  await expect(reload).toBeEnabled();
  expect(await loaded()).toBe(false);
  await reload.tap();
  await expect.poll(loaded).toBe(true);
  await expect(page.locator('[data-action="strike:main:crossbow"]')).toBeEnabled();
  await resume();
  expect(await loaded()).toBe(true);
});

for (const [item, type, width, height] of [['acid-flask', 'acid', 412, 570], ['alchemists-fire', 'fire', 751, 390]] as const) {
  test(`${item} warns of friendly splash before the throw and breaks at the target on a miss`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: width === 751 ? 'reduce' : 'no-preference' });
    await open(page, 3, { lessons: false, pace: 3 });
    const fight = new Timeline({
      scene: 'metro', time: 'night', seed: 3,
      party: [
        { build: { ...PREMADES.find(b => b.id === 'pip')!, items: { [item]: 2 } }, at: { x: 3, y: 7 } },
        { build: PREMADES.find(b => b.id === 'brannoch')!, at: { x: 7, y: 6 } },
      ],
      foes: [{ id: 'zombie-shambler', at: { x: 7, y: 7 }, hp: 80 }],
    });
    await page.evaluate(f => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, fight.save());
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Pip');
    const aim = async () => {
      await page.getByRole('tab', { name: 'Gear' }).tap();
      await expect(page.locator(`[data-action="item:${item}"] svg[data-gear="${item}"]`)).toBeVisible();
      await page.locator(`[data-action="item:${item}"]`).tap();
      await settled(page);
      const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 7, y: 7 }));
      await page.touchscreen.tap(at.x, at.y - 9);
      await expect(page.locator('.tip em')).toContainText('Brannoch Emberhand');
      await expect(page.getByRole('button', { name: /^Cancel/ })).toHaveCount(1);
      expect(await page.evaluate(at => document.elementFromPoint(at.x, at.y - 9)?.tagName, at)).toBe('CANVAS');
      expect(await lost(page, '.tip')).toEqual([]);
    };
    await aim();
    await page.getByRole('button', { name: 'Cancel preview' }).tap();
    expect(await page.evaluate(id => window.redline.battle!.e.get('pip').items[id], item)).toBe(2);
    await aim();
    const thrown = page.evaluate(() => new Promise<string[]>(resolve => {
      const fx = window.redline.stage.effects.root, names: string[] = [];
      const observe = () => {
        const name = fx.children.at(-1)!.name;
        names.push(name);
        if (!name.startsWith('spell-')) return;
        fx.removeEventListener('childadded', observe);
        resolve(names);
      };
      fx.addEventListener('childadded', observe);
    }));
    await page.locator('.tip .go').tap();
    await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('brannoch').hp)).toBe(19);
    const effects = await thrown;
    expect(effects).toContain('flying-' + type + '-flask');
    expect(effects).toContain('spell-' + type);
    expect(await page.evaluate(() => window.redline.battle!.e.get('foe-0').hp)).toBe(79);
    await expect.poll(() => page.evaluate(() => window.redline.stage.effects.root.children.length)).toBe(0);
  });
}

test('a tripped wolf stays low across Continue and gets to its feet on its turn', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 5, { pace: 3, lessons: false, reactions: 'always' });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 5,
    party: [{ build: { ...PREMADES.find(b => b.id === 'maren')!, hands: { main: 'longsword' } }, at: { x: 1, y: 8 } }],
    foes: [{ id: 'wolf', hp: 80, at: { x: 2, y: 8 } }],
  });
  await page.evaluate(f => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: f } }));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.end:visible')).toBeEnabled();
    await settled(page);
  };
  const head = () => page.evaluate(() => {
    const wolf = window.redline.stage.units.get('foe-0')!.actor.root;
    return wolf.getObjectByName('animal-head')!.getWorldPosition(wolf.position.clone()).y;
  });
  await resume();
  expect(await head()).toBeGreaterThan(1.1);
  await page.getByRole('tab', { name: 'Skills' }).tap();
  await page.locator('[data-action=trip]').tap();
  await settled(page);
  const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 2, y: 8 }));
  await page.touchscreen.tap(at.x, at.y - 8);
  await page.locator('.tip .go').tap();
  await expect.poll(head).toBeLessThan(0.9);
  await resume();
  expect(await head()).toBeLessThan(0.9);
  await page.locator('.end').tap();
  await expect.poll(head).toBeGreaterThan(1.1);
});

async function aimWizardSpell(page: Page, spell: string) {
  await page.setViewportSize({ width: 751, height: 390 });
  await open(page, 3, { pace: 2, lessons: false });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 3,
    party: [{ build: { ...PREMADES.find(b => b.id === 'ilyrene')!, subclass: 'unified', classFeats: ['widen-spell'] }, at: { x: 3, y: 7 } }],
    foes: [{ id: 'zombie-shambler', at: { x: 7, y: 7 }, hp: 80 }],
  });
  await page.evaluate(f => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: f } }));
  }, fight.save());
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await page.getByRole('tab', { name: 'Magic' }).tap();
  await page.locator(`[data-action^="cast:${spell}:"]`).first().tap();
  await settled(page, { x: 6, y: 7 });
  const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 7, y: 7 }));
  await page.touchscreen.tap(at.x, at.y - 8);
  await expect(page.locator('.tip .go')).toBeEnabled();
}

test('Ignition gathers and launches at the moving staff gem on the folded screen', async ({ page }) => {
  await aimWizardSpell(page, 'ignition');
  const release = page.evaluate(() => new Promise<{ gathered: boolean; distance: number }>(resolve => {
    const { stage } = window.redline, fx = stage.effects.root;
    const staff = stage.units.get('ilyrene')!.actor.grip('main')!.children.find(o => o.userData.gear)!;
    let gathered = false;
    const observe = () => {
      gathered ||= !!fx.getObjectByName('spell-focus');
      const trail = fx.getObjectByName('comet-tail') as import('three').Mesh | undefined;
      if (!trail) return;
      fx.removeEventListener('childadded', observe);
      const p = trail.geometry.getAttribute('position');
      const gem = staff.localToWorld(staff.position.clone().set(0, 1, 0));
      const start = gem.clone().fromBufferAttribute(p, 0).lerp(gem.clone().fromBufferAttribute(p, 5), 0.5);
      resolve({ gathered, distance: start.distanceTo(gem) });
    };
    fx.addEventListener('childadded', observe);
  }));
  await page.locator('.tip .go').tap();
  const result = await release;
  expect(result.distance).toBeLessThan(0.001);
  expect(result.gathered).toBe(true);
  await expect.poll(() => page.evaluate(() => window.redline.stage.effects.root.children.length)).toBe(0);
});

for (const spell of ['hand-of-the-apprentice', 'telekinetic-projectile']) {
  test(`${spell} throws the right object and leaves the correct weapon in hand`, async ({ page }) => {
    await aimWizardSpell(page, spell);
    const flight = page.evaluate(() => new Promise<{ object: string; held: boolean }>(resolve => {
      const { stage } = window.redline, fx = stage.effects.root;
      const grip = stage.units.get('ilyrene')!.actor.grip('main')!;
      const observe = () => {
        const item = fx.children.at(-1)!;
        if (!item.name.includes('missile') && item.name !== 'returning-weapon') return;
        fx.removeEventListener('childadded', observe);
        resolve({ object: item.name, held: grip.children.some(o => o.userData.gear && o.visible) });
      };
      fx.addEventListener('childadded', observe);
    }));
    await page.locator('.tip .go').tap();
    expect(await flight).toEqual(spell === 'hand-of-the-apprentice'
      ? { object: 'returning-weapon', held: false } : { object: 'debris-missile', held: true });
    await expect.poll(() => page.evaluate(() => {
      const { stage } = window.redline;
      const grip = stage.units.get('ilyrene')!.actor.grip('main')!;
      return !stage.effects.root.children.length && grip.children.filter(o => o.userData.gear && o.visible).length === 1;
    })).toBe(true);
  });
}

for (const [hero, cue, width, height] of [
  ['maren', 'gate', 751, 390], ['brannoch', 'cups', 412, 570], ['grukka', 'cornered', 704, 850],
  ['fizzwick', 'encore', 751, 390], ['ilyrene', 'foretold', 412, 570],
] as const) {
  test(`${hero}'s signature shows who it affects and puts the equipment back`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 1, { pace: 3, lessons: false });
    const ally = hero === 'maren' ? 'pip' : 'maren';
    const hostile = hero === 'grukka' || hero === 'ilyrene', target = hostile ? 'foe-0' : ally;
    const line = new Timeline({
      scene: 'metro', time: 'night', seed: 1,
      party: [
        { build: PREMADES.find(b => b.id === hero)!, at: { x: 3, y: 7 }, bond: 'trusting', state: { hp: 6 } },
        { build: PREMADES.find(b => b.id === ally)!, at: { x: hostile ? 1 : hero === 'maren' ? 5 : 7, y: 7 }, state: { hp: 4 } },
      ],
      foes: [{ id: 'zombie-shambler', at: { x: hostile ? 7 : 16, y: 7 }, hp: 80 }],
    });
    await page.evaluate(save => {
      const key = 'redline.save.v1';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: save } }));
    }, line.save());
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await page.getByRole('tab', { name: 'Attack' }).tap();
    const action = page.locator('[data-action=signature]');
    await expect(action.locator(`svg[data-move="${hero}"]`)).toBeVisible();
    await action.tap();
    if (hero !== 'maren') {
      const tint = await page.evaluate(() => {
        const cells = window.redline.stage['cells'];
        return [cells.get('aid')!.count, cells.get('reach')!.count];
      });
      expect(tint).toEqual(hostile ? [0, 1] : [1, 0]);
      const point = await page.evaluate(id => window.redline.battle!.e.get(id).pos, target);
      await settled(page, point);
      const at = await page.evaluate(p => window.redline.stage.screenOf(p), point);
      expect(await page.evaluate(p => document.elementFromPoint(p.x, p.y - 8)?.tagName, at),
        'The aiming note must leave the target tappable').toBe('CANVAS');
      await page.touchscreen.tap(at.x, at.y - 8);
    }
    const go = hero === 'maren' ? page.getByRole('button', { name: 'Use Hold the Gate' }) : page.locator('.tip .go');
    await expect(go).toBeEnabled();
    const performance = page.evaluate(({ hero, cue }) => new Promise<{ columns: number[]; played: boolean; heldCup: boolean }>(resolve => {
      const { stage, battle } = window.redline, actor = stage.units.get(hero)!.actor, fx = stage.effects.root;
      const columns: number[] = [];
      let played = false, heldCup = false;
      const watch = () => {
        const obj = fx.children.at(-1)!;
        if (obj.name !== 'signature-' + cue) return;
        columns.push(obj.position.x);
        played ||= (actor.root.getObjectByName('travelling-lute')?.position.z ?? 0) > 0;
        if (obj.getObjectByName('smiths-cup')) {
          const hand = actor.grip('main')!;
          heldCup = !hand.children.some(o => o.userData.gear && o.visible) && obj.position.distanceTo(hand.getWorldPosition(obj.position.clone())) < 0.01;
        }
      };
      const finish = () => {
        if (!battle!.e.get(hero).used.has('signature') || fx.children.length) return requestAnimationFrame(finish);
        fx.removeEventListener('childadded', watch);
        resolve({ columns, played, heldCup });
      };
      fx.addEventListener('childadded', watch);
      requestAnimationFrame(finish);
    }), { hero, cue });
    await go.tap();
    await expect(action).toHaveAttribute('aria-disabled', 'true');
    const result = await performance;
    const columns = hero === 'maren' ? [7, 11] : hero === 'brannoch' ? [7, 15] : [15];
    expect(result.columns).toHaveLength(columns.length);
    for (const x of columns) expect(result.columns.some(v => Math.abs(v - x) < 1.4)).toBe(true);
    if (hero === 'fizzwick') expect(result.played).toBe(true);
    if (hero === 'brannoch') expect(result.heldCup).toBe(true);
    expect(await page.evaluate(id => window.redline.stage.units.get(id)!.actor.grip('main')!.children.some(o => o.userData.gear && o.visible), hero)).toBe(true);
    const marked = () => page.evaluate(name => [...window.redline.stage.units].filter(([, u]) => u.actor.root.getObjectByName('mark-' + name)).map(([id]) => id).sort(), cue);
    const recipients = hero === 'brannoch' ? [] : hero === 'maren' ? [hero, ally] : [target];
    expect(await marked()).toEqual(recipients);
    if (hero === 'fizzwick') {
      await page.reload();
      await page.getByRole('button', { name: /Back to the fight/ }).tap();
      await expect(page.getByRole('button', { name: /Maren Holt, .*Encore/ })).toBeVisible();
      expect(await marked()).toEqual([ally]);
      await page.locator('.end').tap();
      await expect.poll(marked).toEqual([]);
      expect(await page.evaluate(id => window.redline.battle!.e.get(id).turn.actions, ally)).toBe(4);
    }
  });
}

test('the illustrated kit distinguishes a pair, a spare bow and a shield, with the actual bonuses from finds', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'crypt', tale(['grukka', 'brannoch', 'maren', 'ilyrene'], w => {
    w.flag('flasks');
    w.tale.pack = [{ id: 'spark', source: 'Battle' }, { id: 'token', source: 'Battle', stamp: 'aid' }];
    w.tale.equipped = { spark: 'grukka', token: 'grukka' };
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack'), kit = pack.locator('.field-kit');
  const pick = (name: string) => pack.getByRole('button', { name, exact: true }).tap();
  await pick('Gear');
  const art = () => kit.locator('svg[aria-hidden=true]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-gear')));
  expect(await art()).toEqual(['chain-shirt', 'rapier', 'dagger', 'shortsword', 'buckler', 'healing-potion']);
  await expect(kit).toContainText('+1 AC when raised');
  await pick('Grukka Two-Rivers');
  await expect(kit.getByText('Hatchet ×2', { exact: true })).toBeVisible();
  await expect(kit).toContainText(/Throw .+up to 20 ft/);
  await expect(kit).toContainText('up to 240 ft');
  await expect(kit).toContainText('none against your prey');
  await expect(kit).toContainText('120 ft against your prey');
  await expect(kit).toContainText('Minor Healing Potion ×2');
  await expect(kit).toContainText('Minor Elixir of Life ×2');
  const hero = PREMADES.find(b => b.id === 'grukka')!;
  const loadout = toCreature(hero);
  for (const attack of [loadout.attacks[0]!, loadout.altAttacks![0]!]) {
    const row = kit.locator('[data-piece="' + attack.id.split(':')[1] + '"]');
    await expect(row).toContainText('+' + (attack.bonus + 1) + ' to hit');
    await expect(row).toContainText(attack.dice);
    await expect(row).toContainText('1d4 electricity');
  }
  expect(await art()).toEqual(['hide', 'hatchet', 'shortbow', 'elixir-of-life', 'healing-potion']);
  for (const [width, height] of [[320, 480], [751, 390], [704, 850], [933, 610]] as const) {
    await page.setViewportSize({ width, height });
    expect(await kit.evaluate(k => [...k.querySelectorAll('div, p, b')].every(n => n.scrollWidth <= n.clientWidth + 1))).toBe(true);
  }
  await pick('Brannoch Emberhand');
  expect(await art()).toEqual(['scale', 'warhammer', 'steel-shield', 'fist', 'healing-potion']);
  await expect(kit).toContainText('+2 AC when raised');
  await pick('Ilyrene Vash');
  await expect(kit).toContainText('1d8');
  await expect(kit).not.toContainText('Swap Weapons');
});

test('the gear counter shows every illustration, complete bonuses and a reachable price while shopping', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).tap();
  await page.locator('[data-hero=maren]').getByRole('button', { name: 'Edit' }).tap();
  const stop = (name: string) => page.locator('.stations').getByRole('button', { name, exact: true }).tap();
  await stop('Ancestry');
  await page.locator('[data-pick=goblin]').tap();
  await stop('Gear');
  await page.getByRole('button', { name: 'Show everything' }).tap();
  const { ARMORS, WEAPONS, CONSUMABLES, SHIELDS } = await import('../../src/rules/data/gear');
  const art = page.locator('.stop-body svg[data-gear]');
  const expected = Object.keys({ ...ARMORS, ...WEAPONS, ...CONSUMABLES, ...SHIELDS }).sort();
  const names = await art.evaluateAll(icons => [...new Set(icons.map(icon => icon.getAttribute('data-gear')))].sort());
  expect(names).toEqual(expected);
  const details = page.getByRole('button', { name: 'Character sheet' });
  await details.tap();
  await expect(details).toHaveAttribute('aria-expanded', 'true');
  expect(await lost(page, '.creator .foot')).toEqual([]);
  await expect(page.locator('.side .sheet .abilities')).toBeInViewport();
  await page.locator('.side .rows').scrollIntoViewIfNeeded();
  await expect(details).toBeInViewport({ ratio: 1 });
  await details.tap();
  await expect(details).toHaveAttribute('aria-expanded', 'false');
  const price = page.locator('.purse b');
  const add = page.getByRole('button', { name: 'More Acid Flask' });
  const before = await price.innerText();
  await add.tap();
  await expect(price).not.toHaveText(before);
  await expect(price).toBeInViewport({ ratio: 1 });
  expect(await price.evaluate(el => el.getBoundingClientRect().top >= document.querySelector('.side')!.getBoundingClientRect().bottom)).toBe(true);
  expect(await lost(page, '.stations')).toEqual([]);
  await page.getByRole('button', { name: 'Fewer Acid Flask' }).tap();
  await expect(price).toHaveText(before);
  for (const [width, height] of [[320, 480], [344, 570], [568, 320], [751, 390], [704, 850], [780, 320], [800, 360], [844, 390], [915, 412], [933, 610], [1360, 820]] as const) {
    await page.setViewportSize({ width, height });
    await page.locator('[data-pick=main-rapier]').scrollIntoViewIfNeeded();
    await expect(price).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.side .sheet > .face')).toBeInViewport({ ratio: 0.99 });
    if (width >= 800) await expect(page.locator('.side .abilities'), `All abilities visible at ${width}px`).toBeInViewport({ ratio: 0.99 });
    expect(await page.locator('.creator').evaluate(root => {
      const side = root.querySelector('.side')!.getBoundingClientRect();
      return [...root.querySelectorAll('.vitals dt, .vitals dd, .card, .card b, .stop-body, .purse')].filter(el =>
        el.scrollWidth > el.clientWidth + 1 || (el.closest('.vitals') && el.getBoundingClientRect().bottom > side.bottom + 1)
      ).map(el => el.textContent?.slice(0, 30));
    })).toEqual([]);
  }
});

test('a character sheet distinguishes a companion’s own move from the lesson they left you', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'crypt', tale(['grukka', 'brannoch', 'maren', 'ilyrene', 'pip', 'fizzwick'], w => {
    w.tale.level = 3;
    w.regard('grukka', 6);
    w.regard('brannoch', 3);
    w.regard('pip', 6);
    w.regard('ilyrene', 3);
    w.muster(['grukka', 'brannoch', 'maren'], 'pip');
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack'), profile = pack.locator('.pack-profile');
  const pick = (name: string) => pack.locator('.pack-roster').getByRole('button', { name: new RegExp(name) }).tap();
  await pack.getByRole('button', { name: 'Character sheet' }).tap();
  const move = profile.locator('.signature-note');
  await expect(move).toContainText('Pip taught you');
  await expect(move).toContainText('Change Places');
  await expect(move).toContainText('1 action');
  await expect(move.locator('svg[data-move=pip]')).toBeVisible();
  await pick('Grukka');
  await expect(profile.locator('.rider-status')).toContainText('Traveling');
  await expect(profile.locator('.rider-bio')).toContainText('Tracks for a living');
  await expect(move).toContainText('Nobody Gets Away');
  await expect(move).toContainText('Free');
  await expect(profile.locator('.rows')).toContainText('Initiative');
  await expect(profile.locator('.trained')).toContainText('Athletics');
  await pick('Maren');
  await expect(move).toContainText('Once Maren trusts you');
  await expect(move).not.toContainText('Free');
  await pick('Brannoch');
  await expect(move).toContainText('1 action');
  await expect(profile.locator('.spell-list')).toContainText('Divine font');
  await expect(profile.locator('.spell-list')).toContainText('Heal ×4');
  await pick('Pip');
  await expect(profile.locator('.rider-status')).toContainText('At camp');
  await expect(move).toContainText('You can use it');
  await expect(move).not.toContainText('Free');
  await pick('Fizzwick');
  await expect(profile.locator('.spell-list')).toContainText('4 shared slots');
  await expect(profile.locator('.spell-list')).not.toContainText('Prepared');
  await pick('Ilyrene');
  await expect(move).toContainText('can teach you');
  const book = profile.locator('.spell-list');
  for (const text of ['Prepared', 'Breathe Fire ×2', 'Fear ×2', 'Focus', 'Force Bolt', 'Cantrips', 'Telekinetic Projectile']) {
    await expect(book).toContainText(text);
  }
  for (const [width, height] of [[320, 480], [344, 570], [568, 320], [751, 390], [704, 850], [932, 620]] as const) {
    await page.setViewportSize({ width, height });
    expect(await profile.evaluate(root => [root, ...root.querySelectorAll('li, dd, dt, p, h2, div')].filter(el =>
      el.clientWidth && el.scrollWidth > el.clientWidth + 1).map(el => el.textContent?.slice(0, 40)))).toEqual([]);
    await book.locator('li').last().scrollIntoViewIfNeeded();
    await expect(book.locator('li').last()).toBeInViewport({ ratio: 1 });
  }
});

test('the spellbook shows castings and targeting before a fight and folds without hiding the open page', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'crypt', tale(['ilyrene', 'brannoch'], w => { w.tale.level = 3; }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack'), book = pack.locator('.spell-list');
  await pack.getByRole('button', { name: 'Character sheet' }).tap();
  await pack.getByRole('button', { name: 'Ilyrene Vash' }).tap();
  const spell = (id: string) => book.locator('details').filter({ has: page.locator('svg[data-spell="' + id + '"]') });
  const fire = spell('breathe-fire');
  await expect(fire.locator('summary')).toBeVisible();
  await fire.locator('summary').tap();
  await expect(fire).toHaveAttribute('open', '');
  await expect(fire).toContainText('Breathe Fire ×2');
  await expect(fire).toContainText('2 actions');
  await expect(fire).toContainText('15-foot cone');
  await fire.locator('summary').tap();
  await expect(fire).not.toHaveAttribute('open', '');
  const barrage = spell('force-barrage');
  await barrage.locator('summary').tap();
  await expect(barrage).toContainText('120 ft');
  await expect(barrage).toContainText('Never misses');
  await pack.getByRole('button', { name: 'Brannoch Emberhand' }).tap();
  const heal = spell('heal');
  await heal.locator('summary').tap();
  await expect(heal).toContainText('Heal ×4');
  await expect(heal).toContainText('+8 HP');
  for (const [width, height] of [[320, 480], [568, 320], [751, 390], [704, 850], [980, 610]] as const) {
    await page.setViewportSize({ width, height });
    await heal.locator('summary').scrollIntoViewIfNeeded();
    await expect(heal.locator('summary')).toBeInViewport({ ratio: 1 });
    expect(await book.evaluate(root => [...root.querySelectorAll('summary')].every(el =>
      el.clientHeight >= 44 && el.scrollWidth <= el.clientWidth + 1))).toBe(true);
    await expect(heal).toHaveAttribute('open', '');
  }
});

test('spell variants stay inside their row above the next action on a folded screen', async ({ page }) => {
  await page.setViewportSize({ width: 751, height: 390 });
  await startFight(page, { lessons: false });
  await page.getByRole('tab', { name: 'Magic' }).tap();
  const heal = page.locator('.forms:has([data-action^="cast:heal:"])');
  for (const [width, height] of [[751, 390], [568, 320], [344, 570], [704, 850], [1280, 750]] as const) {
    await page.setViewportSize({ width, height });
    await heal.scrollIntoViewIfNeeded();
    expect(await heal.evaluate(root => root.scrollHeight <= root.clientHeight + 1 && root.scrollWidth <= root.clientWidth + 1)).toBe(true);
    expect(await heal.evaluate(root => {
      const bounds = root.getBoundingClientRect(), next = root.nextElementSibling!.getBoundingClientRect();
      return next.left >= bounds.right || next.top >= bounds.bottom;
    })).toBe(true);
    await expect(heal.locator('svg[data-spell=heal]')).toBeVisible();
  }
  await expect(page.locator('[data-action="cast:divine-lance:0"] svg[data-spell=divine-lance]')).toBeVisible();
});

test('the creator and the expanded sheet use the same spell drawings and leave room for long names', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).tap();
  await page.locator('[data-hero=ilyrene]').getByRole('button', { name: 'Edit' }).tap();
  await page.locator('.stations').getByRole('button', { name: 'Magic', exact: true }).tap();
  const choices = page.locator('.stop-body .card');
  expect(await choices.count()).toBeGreaterThan(10);
  expect(await choices.evaluateAll(cards => cards.every(c => c.getAttribute('data-pick') ===
    c.querySelector('svg')?.getAttribute('data-spell')))).toBe(true);
  const card = page.locator('[data-pick=telekinetic-projectile]');
  await card.tap();
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await card.tap();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Character sheet' }).tap();
  const entry = page.locator('.side details:has(svg[data-spell=telekinetic-projectile])');
  await expect(entry.locator('summary')).toBeVisible();
  await entry.locator('summary').tap();
  await expect(entry.locator('p').last()).toBeInViewport({ ratio: 1 });
  await expect(entry).toContainText('Hurl loose debris');
  for (const [width, height] of [[320, 480], [344, 570], [751, 390], [704, 850], [1220, 740]] as const) {
    await page.setViewportSize({ width, height });
    expect(await choices.evaluateAll(cards => cards.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.getAttribute('data-pick')))).toEqual([]);
    await entry.locator('summary').evaluate(el => el.scrollIntoView({ block: 'center' }));
    await expect(entry.locator('summary')).toBeInViewport({ ratio: 1 });
  }
});

for (const [width, height, party] of [[344, 545, ['maren', 'pip', 'ilyrene']], [751, 390, []], [320, 480, ['grukka']], [704, 850, ['brannoch', 'fizzwick']]] as const) {
  test(`June takes one photograph by the pool at ${width}`, async ({ page }) => {
    const boat = width === 344 || width === 704;
    await page.setViewportSize({ width, height });
    await openStory(page, 'mall', tale([...party], w => { if (boat) w.flag('paper-boat'); }), 7, { largeText: true, reduceMotion: width !== 344 });
    const camera = '.marker:has-text("photograph")';
    await reach(page, camera);
    const line = page.locator('.dialogue:visible');
    await expect(page.locator('.speaker-name')).toHaveText('June');
    await expect.poll(() => page.evaluate(() => {
      const stage = window.redline.stage, prop = stage.units.get('june')?.actor.root.getObjectByName('instant-camera');
      if (!prop) return false;
      const p = stage.project(prop.getWorldPosition(prop.position.clone()));
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    })).toBe(true);
    await line.locator('.next').tap();
    await expect(line).toContainText('two prints');
    await expect.poll(() => readableInsert(page, 'mall-photograph')).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(line).toContainText('two prints');
    await expect.poll(() => readableInsert(page, 'mall-photograph')).toBe(true);
    await line.locator('.next').tap();
    await expect(page.locator('.marker:has-text("Denise")')).toBeVisible();
    await expect(page.locator(camera)).toHaveCount(0);
    await page.locator('.open-pack').tap();
    const card = page.locator('.souvenir[data-icon=photo]');
    await expect(card.locator('canvas')).toBeVisible();
    for (const name of party) await expect(card).toContainText(name[0]!.toUpperCase() + name.slice(1));
    await expect.poll(() => card.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL().length)).toBeGreaterThan(50000);
  });
}

for (const [mate, response, width, height] of [
  ['pip', 'truth', 344, 545], ['brannoch', 'ahead', 751, 390], ['maren', 'quiet', 320, 480],
  ['ilyrene', 'truth', 704, 850], ['grukka', 'ahead', 412, 570], ['fizzwick', 'truth', 320, 480],
] as const) {
  test(`June asks about ${mate} at the platform and remembers the answer`, async ({ page }) => {
    const name = PREMADES.find(b => b.id === mate)!.name;
    const settings = { largeText: true, reduceMotion: mate !== 'pip' };
    await page.setViewportSize({ width, height });
    await openStory(page, 'last-train', tale([mate], w => {
      w.flag('mall-photo'); w.flag('photo-' + mate);
      w.part(mate, 'dead'); w.bury(mate); w.board(1); w.flag('paid-' + mate);
    }), 7, settings);
    const line = page.locator('.dialogue:visible'), next = line.locator('.next');
    await reach(page, '.dialogue:has-text("what happened to your friend") .next');
    const speaker = page.locator('.speaker-name');
    await expect(speaker).toHaveText('June');
    await expect(line).toContainText(name.split(' ')[0]!);
    await expect.poll(() => page.evaluate(() => {
      const stage = window.redline.stage, actor = stage.units.get('extra-june')!.actor;
      const head = actor.root.getObjectByName('head')!;
      const p = stage.project(head.getWorldPosition(head.position.clone()));
      return actor.root.visible && document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    })).toBe(true);
    await line.locator('[data-choice=june-' + response + ']').tap();
    await expect(line).toContainText(response === 'quiet' ? 'keep mine' : 'give');
    await next.tap();
    await expect(line).toContainText('hold the doors');
    const after = (await saved(page)).tale;
    expect(after.flags).toContain('june-' + response);
    await openStory(page, 'doors', after, 9, settings);
    await expect(line).toContainText('rain on coats');
    for (let i = 0; i < 5; i++) await next.tap();
    if (response === 'quiet') {
      await expect(speaker).toHaveText(name);
      await expect(line).toContainText('stand by the door');
      return;
    }
    if (mate === 'brannoch') {
      await expect(line).toContainText('apologizing');
      await next.tap();
    }
    await expect(line).toContainText('other print');
    await expect.poll(() => readableInsert(page, 'mall-photograph')).toBe(true);
    await next.tap();
    await expect(speaker).toHaveText(name);
    await expect.poll(() => page.evaluate(m => {
      const stage = window.redline.stage, a = stage.units.get('extra-late-' + m)!.actor;
      const head = a.root.getObjectByName('head')!, print = a.root.getObjectByName('second-print');
      return a.root.visible && a.look.features.includes('glow') && !!print && [head, print].every(o => {
        const p = stage.project(o.getWorldPosition(o.position.clone()));
        return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
      });
    }, mate)).toBe(true);
    await next.tap();
    if (mate === 'brannoch') {
      await expect(speaker).toHaveText('Hessa Emberhand');
      await expect(line).toContainText('didn’t ask for this');
      await next.tap();
    }
    await expect.poll(() => readableInsert(page, 'photo-message')).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect.poll(() => readableInsert(page, 'photo-message')).toBe(true);
    await page.locator('.open-pack').tap();
    const card = page.locator('.souvenir[data-icon=photo]');
    await expect(card).toContainText(name);
    await expect(card).toContainText('wrote');
    await card.getByRole('button', { name: 'Read the back' }).tap();
    await expect(card.locator('canvas[data-side=back]')).toBeVisible();
    await card.getByRole('button', { name: 'See the photograph' }).tap();
    await expect(card.locator('canvas[data-side=front]')).toBeVisible();
  });
}

for (const [where, width, height] of [['along', 344, 545], ['camp', 751, 390]] as const) {
  test(`the friend spared at the pool signs June’s picture only when present • ${where}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'last-train', tale(['maren', 'pip'], w => {
      for (const id of ['mall-photo', 'photo-maren', 'photo-pip', 'withdrew-pip', 'two-knots']) w.flag(id);
      w.tale.aid = { patient: 'pip', healer: 'maren', method: 'quilt', raised: true };
      w.bond('pip').standing = where;
    }), 11, { largeText: true, reduceMotion: true });
    await reach(page, '.dialogue:has-text("drawer full") .next');
    const line = page.locator('.dialogue:visible');
    await expect(line).toContainText(where === 'along' ? 'Still here' : 'June checks');
    await expect.poll(() => readableInsert(page, 'photo-message')).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(line).toContainText(where === 'along' ? 'Still here' : 'June checks');
    await page.locator('.open-pack').tap();
    const card = page.locator('.souvenir[data-icon=photo]');
    await expect(card).toContainText('Pip Underlark');
    expect((await card.innerText()).includes('Still here')).toBe(where === 'along');
    await card.getByRole('button', { name: 'Read the back' }).tap();
    await expect(card.locator('[data-side=back]')).toBeVisible();
  });
}

for (const legacy of [false, true]) test(`a life paid without a photograph • ${legacy ? 'older save' : 'new witness'}`, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'last-train', tale(['brannoch'], w => {
    w.part('brannoch', 'dead'); w.bury('brannoch'); w.board(1); w.flag('paid-brannoch');
    if (!legacy) w.flag('june-witness');
  }), 21, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("what happened to your friend") .next');
  await expect(page.locator('.speaker-name')).toHaveText('June');
  if (legacy) await expect(page.locator('[data-choice]')).toHaveCount(0);
  else await page.locator('[data-choice=june-truth]').tap();
  await expect(page.locator('.dialogue:visible')).toContainText(legacy ? 'saw the door close' : 'put my camera down');
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.dialogue')).toContainText('hold the doors');
  await openStory(page, 'doors', (await saved(page)).tale, 9, { reduceMotion: true });
  await reach(page, '.dialogue:has-text("apologizing") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Brannoch Emberhand');
  await expect(page.locator('.dialogue')).toContainText('that’s my wife');
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Hessa Emberhand');
  await expect(page.locator('.dialogue')).toContainText('getting out of everybody’s way');
  await page.locator('.open-pack').tap();
  await expect(page.locator('.souvenir[data-icon=photo]')).toHaveCount(0);
});

for (const [width, height, reply] of [[344, 545, 'red-wave'], [751, 390, 'say-it']] as const) {
  test(`dial zero from Lost Property and reach the 8:47 at ${width}`, async ({ page }) => {
    const settings = { largeText: true, reduceMotion: true };
    await page.setViewportSize({ width, height });
    await openStory(page, 'window', tale([], w => {
      w.flag('phone');
      if (reply === 'say-it') { w.flag('marcus'); w.flag('denise-trusts'); }
    }), 1, settings);
    await reach(page, '[data-choice=investigate]');
    await reach(page, '.marker:has-text("Blue telephone")');
    await reach(page, '.marker:has-text("Dial zero")');
    const line = page.locator('.dialogue:visible');
    await expect(line).toContainText('whoever called it last');
    await line.locator('.next').tap();
    await expect.poll(() => readableInsert(page, 'marcus-calling')).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect.poll(() => readableInsert(page, 'marcus-calling')).toBe(true);
    await reach(page, '[data-choice=' + reply + ']');
    await expect(line).toContainText(reply === 'red-wave' ? 'Jo' : 'Neecy');
    await reach(page, '.marker:has-text("Ring for service")');
    const after = (await saved(page)).tale;
    expect(after.flags).toEqual(expect.arrayContaining(['called-marcus', 'marcus', reply]));
    await openStory(page, 'last-train', after, 1, settings);
    await reach(page, '.dialogue:has-text("I heard about M Street") .next');
    await expect(line).toContainText('phone back');
    await expect.poll(() => readableInsert(page, 'marcus-recording')).toBe(true);
    await line.locator('.next').tap();
    await expect(line).toContainText(reply === 'red-wave' ? 'headphones' : 'Play it again');
    const together = () => page.evaluate(() => {
      const { stage } = window.redline;
      const denise = stage.units.get('extra-denise')!.actor;
      const phone = denise.grip('main')!.getObjectByName('denise-listening');
      const inView = (o: ReturnType<typeof denise.root.getObjectByName>) => {
        if (!o) return false;
        const p = stage.project(o.getWorldPosition(o.position.clone()));
        return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
      };
      return {
        faces: ['extra-denise', 'you'].every(id => {
          const root = stage.units.get(id)!.actor.root;
          return root.visible && inView(root.getObjectByName('head'));
        }),
        phone: inView(phone), lowered: denise.root.getObjectByName('head')!.rotation.x > 0.3,
      };
    });
    await expect.poll(together).toEqual({ faces: true, phone: true, lowered: false });
    await line.locator('.next').tap();
    await expect(line).toContainText('gray coat');
    await expect.poll(together).toEqual({ faces: true, phone: false, lowered: false });
    await line.locator('.next').tap();
    await expect(line).toContainText('coffee by your foot');
    await expect.poll(together).toEqual({ faces: true, phone: false, lowered: true });
    await page.locator('.open-pack').tap();
    await expect(page.locator('.souvenir[data-icon=phone]')).toHaveCount(0);
  });
}

for (const [width, height, still] of [[344, 545, true], [751, 390, false]] as const) {
  test(`Jo finally gets an answer to the broken wave at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'doors', tale([], w => {
      for (const flag of ['phone', 'phone-returned', 'marcus', 'called-marcus', 'denise-trusts', 'red-wave']) w.flag(flag);
    }), 7, { largeText: true, reduceMotion: still });
    const line = page.locator('.dialogue:visible');
    const gestures = () => page.evaluate(() => {
      const { stage } = window.redline;
      const raised = (id: string, hand: string) => {
        const root = stage.units.get(id)!.actor.root;
        const at = (bone: string) => root.getObjectByName(bone)!.getWorldPosition(root.position.clone());
        const visible = [at(id === 'you' ? 'head' : 'rush-hour-headphones'), at(hand)].every(point => {
          const p = stage.project(point);
          return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
        });
        return root.visible && visible ? at(hand).y > at('head').y : null;
      };
      return { jo: raised('extra-jo', 'handr'), hero: raised('you', 'handl'), crowd: stage.units.get('extra-denise')!.actor.root.visible };
    });
    await reach(page, '.dialogue:has-text("I got your message") .next');
    await expect(line).toContainText('seat by the window');
    await expect.poll(gestures).toEqual({ jo: true, hero: false, crowd: false });
    await line.locator('.next').tap();
    await expect(line).toContainText('You wave back');
    await expect.poll(gestures, { intervals: [50, 100] }).toEqual({ jo: true, hero: true, crowd: false });
    if (!still) await expect.poll(gestures).toEqual({ jo: false, hero: false, crowd: false });
    else {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(line).toContainText('You wave back');
      await expect.poll(gestures).toEqual({ jo: true, hero: true, crowd: false });
    }
    await line.locator('.next').tap();
    await expect.poll(() => page.evaluate(() => window.redline.stage.units.get('extra-denise')!.actor.root.visible)).toBe(true);
  });
}

test('Fizzwick keeps his promise to Nettle even if you passed Lost Property', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  const party = tale(['fizzwick'], w => {
    w.bury('nettle');
    w.flag('phone'); w.flag('marcus'); w.flag('denise-trusts');
  });
  await openStory(page, 'last-train', party, 1, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("I heard about M Street") .next');
  await expect(page.locator('.dialogue:visible')).toContainText('Nettle');
  await expect(page.locator('.speaker-name')).toContainText('Fizzwick');
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.dialogue:visible')).toContainText('phone back');
  await expect.poll(() => readableInsert(page, 'save-me-a-plate')).toBe(true);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.souvenir[data-icon=phone]')).toHaveCount(0);
  await openStory(page, 'doors', tale([], w => {
    w.bury('nettle'); w.flag('phone-returned'); w.flag('marcus');
  }), 1, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("I got your message") .next');
  await expect(page.locator('.dialogue:visible')).toContainText('the glass');
  expect(await page.evaluate(() => window.redline.stage.units.has('extra-jo'))).toBe(false);
});

for (const [width, height, extra] of [[344, 545, false], [751, 390, true]] as const) {
  test(`the eleventh passenger squeezes between the actual helpers at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, 'doors', tale([], w => {
      w.flag('denise-trusts');
      if (extra) { w.flag('riders-saved'); w.flag('jules-door'); }
    }), 7, { largeText: true, reduceMotion: !extra });
    await reach(page, '[data-choice=try]');
    const line = page.locator('.dialogue:visible');
    await expect(line).toContainText('Denise');
    const gap = () => page.evaluate(() => {
      const { stage } = window.redline;
      const right = stage.world.getObjectByName('doors-right')!.position.x;
      const people = [...stage.units].filter(([, u]) => u.actor.root.visible).map(([id, u]) => {
        const root = u.actor.root;
        const p = stage.project(root.getObjectByName('head')!.getWorldPosition(root.position.clone()));
        return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement ? id : 'obstructed';
      });
      return { right, people: people.sort() };
    });
    const helpers = ['you', 'extra-denise', ...(extra ? ['extra-jules', 'extra-ray'] : [])];
    await expect.poll(async () => (await gap()).right).toBeGreaterThan(0.4);
    await expect.poll(async () => (await gap()).people).toEqual([...helpers, 'extra-sister-ten', 'extra-sister-eleven'].sort());
    await line.locator('.next').tap();
    await expect(line).toContainText('eleventh');
    const linked = () => page.evaluate(() => {
      const units = window.redline.stage.units;
      const mitten = (id: string, hand: 'main' | 'off') => {
        const o = units.get(id)!.actor.grip(hand)!.getObjectByName('yellow-mitten')!;
        return o.getWorldPosition(o.position.clone());
      };
      return mitten('extra-sister-ten', 'main').distanceTo(mitten('extra-sister-eleven', 'off'));
    });
    await expect.poll(linked).toBeLessThan(0.23);
    await line.locator('.next').tap();
    await expect(line).toContainText('fingers');
    await expect.poll(async () => (await gap()).right).toBe(0);
    await expect.poll(async () => (await gap()).people).toEqual(helpers.sort());
    await line.locator('.next').tap();
    await expect(line).toContainText('You got eleven off');
    await line.locator('.next').tap();
    await expect(line).toContainText('The cap fits');
    expect((await saved(page)).tale.flags).toContain('eleven-off');
    const gone = () => page.evaluate(() => ['extra-sister-ten', 'extra-sister-eleven'].every(id => window.redline.stage.units.get(id)!.actor.root.visible === false));
    expect(await gone()).toBe(true);
    if (!extra) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(line).toContainText('The cap fits');
      expect(await gone()).toBe(true);
    }
    await reach(page, '.dialogue:has-text("Eleven the first night") .next');
    await expect(line).toContainText('yellow mitten taps');
    await expect.poll(() => readableInsert(page, 'first-snow')).toBe(true);
    const taps = () => page.evaluate(() => {
      const world = window.redline.stage.world;
      const older = world.getObjectByName('mitten-high')!, younger = world.getObjectByName('mitten-low')!;
      return older.position.y > younger.position.y && older.position.z > 0 && younger.position.z > 0;
    });
    await expect.poll(taps).toBe(true);
    await line.locator('.next').tap();
    await expect.poll(() => page.evaluate(() => !!window.redline.stage.world.getObjectByName('first-snow'))).toBe(false);
  });
}

for (const use of [true, false]) test(`Mouse’s two minutes at Farragut · ${use ? 'call the previous driver' : 'guard the gate'}`, async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize(use ? { width: 344, height: 545 } : { width: 751, height: 390 });
  await openStory(page, 'farragut', tale(['maren', 'brannoch', 'pip'], w => {
    w.grow({});
    w.tale.letter = { id: 'relieved', to: 'Molly', enclosure: 'Robin' };
  }), 7, { challenge: 'easy', lessons: false, largeText: use, reduceMotion: !use });
  await reach(page, '.marker:has-text("woman with a radio")');
  await reach(page, '[data-choice=yes]');
  const talk = page.locator('.dialogue'), next = talk.locator('.next');
  await reach(page, '.dialogue:has-text("A shoe scrapes") .next');
  await expect(page.locator('[data-choice=show-slip]')).toContainText('Robin');
  await expect(page.locator('[data-choice=defend]')).toContainText('six rounds');
  if (!use) {
    await page.locator('[data-choice=defend]').tap();
    await reach(page, '.dialogue:has-text("six rounds") .next');
    await expect(page.locator('.goal button')).toContainText('Denise');
    await playFight(page);
    await expect(talk).toContainText('Gate’s up');
    expect((await saved(page)).tale.flags).not.toContain('delay-used');
    await page.locator('.open-pack').tap();
    await expect(page.locator('.story-items')).toContainText('kept the slip');
    return;
  }
  await page.locator('[data-choice=show-slip]').tap();
  await expect(talk).toContainText('Robin');
  await expect.poll(() => readableInsert(page, 'delay-slip')).toBe(true);
  await expect(page.locator('.speaker-name')).toHaveCount(0);
  await page.reload();
  await page.setViewportSize({ width: 751, height: 390 });
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect.poll(() => readableInsert(page, 'delay-slip')).toBe(true);
  await expect(page.locator('.speaker-name')).toHaveCount(0);
  await next.tap();
  await expect(talk.locator('h2')).toContainText('Robin · on the radio');
  expect(await readableInsert(page, 'delay-slip')).toBe(false);
  await next.tap();
  await expect(talk).toContainText('You haven’t missed me');
  await next.tap();
  await expect(talk).toContainText('click of the crank');
  const operating = () => page.evaluate(() => {
    const stage = window.redline.stage, crank = stage.world.getObjectByName('fare-crank'), pin = crank?.getObjectByName('crank-pin');
    const actor = stage.units.get('foe-1')?.actor;
    if (!actor || !pin || !crank) return false;
    const grip = actor.root.getObjectByName('handr')!, point = pin.getWorldPosition(pin.position.clone());
    const { x, y } = stage.project(point.clone());
    return actor.root.visible && grip.getWorldPosition(point.clone()).distanceTo(point) < 0.21 &&
      document.elementFromPoint(x, y) === stage.renderer.domElement && crank.rotation.z > 0.7;
  });
  await expect.poll(operating).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect.poll(operating).toBe(true);
  await next.tap();
  await expect(talk).toContainText('Gate’s up');
  await expect.poll(() => page.evaluate(() => {
    const { world, units } = window.redline.stage;
    return world.getObjectByName('fare-crank')?.rotation.z === 0 &&
      Math.abs(world.getObjectByName('gate-arm')!.rotation.z - Math.PI / 2) < 0.01 &&
      [...units.values()].filter(u => u.actor.root.visible).length === 1;
  })).toBe(true);
  await reach(page, '.dialogue:has-text("Gate’s up") .next');
  await expect(talk).toContainText('runs down the platform');
  expect(await page.evaluate(() => {
    const { world, units } = window.redline.stage;
    return { foes: [...units.keys()].filter(id => id.startsWith('foe-')), denise: world.getObjectsByProperty('name', 'station-radio').length };
  })).toEqual({ foes: [], denise: 1 });
  await reach(page, '[data-choice=announce]');
  await reach(page, '.dialogue:has-text("airport") .next');
  await expect(talk).toContainText('Escalator');
  const s = await saved(page);
  expect(s.tale.flags).toEqual(expect.arrayContaining(['delay-used', 'denise-trusts', 'boarding-call', 'riders-saved']));
  expect(s.tale.deeds.filter(d => d.includes('Robin'))).toHaveLength(1);
  expect(s.trail.entries.filter(e => e.k === 'fight')).toHaveLength(0);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.story-items')).toContainText('Robin held');
});

for (const light of [true, false]) test(`Vic’s crossword at Lost Property · ${light ? 'light the watch' : 'return the lamp'}`, async ({ page }) => {
  await page.setViewportSize(light ? { width: 344, height: 545 } : { width: 751, height: 390 });
  const settings = { largeText: true, reduceMotion: light };
  await openStory(page, 'window', tale(['maren', 'pip', 'brannoch'], w => {
    w.tale.letter = { id: 'dark', to: 'Robin' };
    w.flag(light ? 'radio-line' : 'radio-air');
    if (light) w.find(w.you.id, 'earpiece', 'Lou’s Earpiece');
  }), 7, settings);
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('[data-choice=investigate]')).toContainText('Vic left you a crossword');
  await page.locator('[data-choice=investigate]').tap();
  const pane = page.locator('.marker:has-text("Fogged glass")'), talk = page.locator('.dialogue:visible');
  const next = talk.locator('.next');
  await expect(pane).toBeVisible();
  await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.redline.stage.world.getObjectByName('watch-pane')?.visible)).toBe(true);
  await pane.tap();
  await expect(talk).toContainText('NIGHTLIGHT');
  await expect.poll(() => readableInsert(page, 'one-down')).toBe(true);
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Oona Pike');
  await expect.poll(() => page.evaluate(() => {
    const stage = window.redline.stage, root = stage.units.get('extra-pike')?.actor.root;
    if (!root?.visible) return false;
    return ['head', 'pike-lamp'].every(key => {
      const part = root.getObjectByName(key);
      if (!part) return false;
      const p = stage.project(part.getWorldPosition(root.position.clone()));
      return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
    });
  })).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.speaker-name')).toHaveText('Oona Pike');
  await reach(page, light ? '[data-choice=write-light]' : '[data-choice=write-steps]');
  await expect.poll(() => readableInsert(page, light ? 'one-light' : 'one-steps')).toBe(true);
  await expect.poll(() => page.evaluate(() => window.redline.stage.world.getObjectsByProperty('visible', true)
    .filter(part => part.name.startsWith('watch-signal-')).length)).toBe(light ? 4 : 3);
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Oona Pike');
  await next.tap();
  await expect(page.locator('.marker:has-text("Ring for service")')).toBeVisible();
  await expect(pane).toHaveCount(0);
  const after = (await saved(page)).tale;
  expect(after.flags).toContain(light ? 'pike-light' : 'pike-steps');
  expect(await page.evaluate(() => window.redline.stage.units.has('extra-pike'))).toBe(false);
  await page.locator('.open-pack').tap();
  if (light) {
    expect(await worn(page)).toContain('you/last-match/chest');
    await expect(page.locator('.pack')).toContainText('Pike’s Last Match');
    await expect(page.locator('.pack')).toContainText('Night Watch');
    return;
  }
  await expect(page.locator('.story-items')).toContainText('Show it to Vane');
  await openStory(page, 'street', after, 7, settings);
  await reach(page, '[data-choice=lamp-oil]');
  await expect(talk).toContainText('oil');
  await expect.poll(() => page.evaluate(() => !!window.redline.stage.world.getObjectByName('pike-lamp'))).toBe(true);
  await reach(page, '.dialogue:has-text("the arrow off") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(['street-peace', 'oil-returned']));
});

test('Thursday’s paper lets Violet speak to Len and lend a fourth hand without boarding', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'last-train', tale([], w => {
    w.tale.letter = { id: 'seated', to: 'Robin' };
    for (const flag of ['radio-line', 'badge', 'street-peace', 'denise-trusts', 'riders-saved']) w.flag(flag);
  }), 7, { largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=nice]');
  await reach(page, '[data-choice=badge]');
  const paper = page.locator('.marker:has-text("Thursday")'), board = page.locator('.marker:has-text("Step aboard")');
  await reach(page, '.marker:has-text("Thursday")');
  await expect(page.locator('.dialogue:visible')).toContainText('first edition');
  await expect.poll(() => readableInsert(page, 'thursday-paper')).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect.poll(() => readableInsert(page, 'thursday-paper')).toBe(true);
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Violet Reed');
  await expect.poll(() => page.evaluate(() => !!window.redline.stage.units.get('extra-violet')?.actor.root.getObjectByName('folded-passenger'))).toBe(true);
  await page.locator('.dialogue:visible .next').tap();
  await page.locator('.dialogue:visible .next').tap();
  await expect.poll(() => readableInsert(page, 'violet-note')).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await expect.poll(() => readableInsert(page, 'violet-note')).toBe(true);
  await reach(page, '.marker:has-text("Step aboard")');
  await expect(paper).toHaveCount(0);
  await expect(board).toHaveCount(0);
  await reach(page, '.dialogue:has-text("Len Reed") .next');
  const after = (await saved(page)).tale;
  expect(after.flags).toContain('violet-door');
  expect(after.flags).not.toContain('volunteers');
  await expect.poll(() => page.evaluate(() => ['extra-len', 'extra-violet'].every(id => window.redline.stage.units.has(id)))).toBe(true);
  await expect.poll(() => page.evaluate(() => !!window.redline.stage.units.get('extra-len')?.actor.root.getObjectByName('folded-passenger'))).toBe(true);
  await reach(page, '.dialogue:has-text("Len whistles") .next');
  await reach(page, '.dialogue:has-text("Doors closing.") .next');
  const hold = page.locator('[data-choice=hold]');
  await expect(hold).toContainText('4 people will help');
  await hold.tap();
  await expect.poll(() => page.evaluate(() => !window.redline.stage.world.getObjectByName('folded-passenger'))).toBe(true);
  await reach(page, '.dialogue:has-text("Violet Reed") .next');
  await expect.poll(() => page.evaluate(() => {
    const vi = window.redline.stage.units.get('extra-violet')?.actor.root;
    return !!vi?.visible && Math.abs(vi.position.x - 8) < 3 && Math.abs(vi.position.z - 7) < 4;
  })).toBe(true);
  await reach(page, '.dialogue:has-text("The Copper Kettle, an hour past closing") .next');
  await page.setViewportSize({ width: 344, height: 545 });
  await reach(page, '.dialogue:has-text("in the reply") .next');
  await expect(page.locator('.dialogue:visible')).toContainText('900 STILL ABOARD');
  await expect.poll(() => readableInsert(page, 'late-paper')).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect.poll(() => readableInsert(page, 'late-paper')).toBe(true);
  await page.locator('.dialogue:visible .next').tap();
  await expect.poll(() => page.evaluate(() => !!window.redline.stage.world.getObjectByName('late-paper'))).toBe(false);
});

for (const star of [false, true]) test(`Dot’s Fox drawer gives the other passenger a hand and leaves the Whitlock claim alone · ${star ? 'star' : 'taps'}`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'window', tale(['maren', 'brannoch'], w => {
    w.tale.letter = { id: 'open', to: 'Robin' };
    w.flag(star ? 'radio-air' : 'radio-line'); w.flag('claim-slip');
  }), 7, { largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=investigate]');
  await reach(page, '.marker:has-text("Fox drawer")');
  await expect.poll(() => readableInsert(page, 'fox-palm')).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect.poll(() => readableInsert(page, 'fox-palm')).toBe(true);
  await page.setViewportSize({ width: 751, height: 390 });
  await page.locator('.dialogue:visible .next').tap();
  await expect(page.locator('.speaker-name')).toHaveText('Dot');
  await expect.poll(() => page.evaluate(() => window.redline.stage.units.get('extra-dot')?.actor.root.visible)).toBe(true);
  const showingStar = () => page.evaluate(() => !!window.redline.stage.world.getObjectByName('dot-star')?.visible);
  await reach(page, star ? '[data-choice=fox-star]' : '[data-choice=fox-knock]');
  await expect(page.locator('.dialogue:visible')).toContainText(star ? 'yellow star' : 'taps her back');
  await expect.poll(showingStar).toBe(star);
  await reach(page, '.marker:has-text("Drawer W")');
  await expect(page.locator('.dialogue:visible')).toContainText('Carol');
  const after = (await saved(page)).tale;
  expect(after.flags).toContain('fox-drawer');
  expect(await worn(page)).toContain('you/fox-stitch/handl');
  after.flags.push('denise-trusts', 'riders-saved', 'street-peace', 'alighted');
  await page.setViewportSize({ width: 412, height: 680 });
  await openStory(page, 'doors', after, 7, { reduceMotion: true });
  await reach(page, '[data-choice=hold]');
  await reach(page, '.dialogue:has-text("Doors opening. On the left") .next');
  await expect(page.locator('.dialogue:visible')).toContainText(star ? 'yellow star goes up' : 'Two taps on your palm');
  await expect.poll(showingStar).toBe(star);
  await page.locator('.dialogue:visible .next').tap();
  await expect.poll(showingStar).toBe(false);
  await reach(page, '.dialogue:has-text("in the reply") .next');
  await expect(page.locator('.dialogue:visible')).toContainText(star ? 'another one on your thumb' : 'envelope taps twice');
});

test('Fox Stitch brings Maren back to her feet when Ilyrene feeds her a potion', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 12);
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 12,
    party: [
      { build: PREMADES.find(b => b.id === 'ilyrene')!, at: { x: 4, y: 6 }, state: { items: { 'healing-potion': 1 } }, boons: ['fox-stitch'] },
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
  const status = () => page.evaluate(() => {
    const e = window.redline.battle!.e, m = e.get('maren');
    return { up: m.hp > 0, prone: m.effects.some(f => f.condition?.id === 'prone'), wounded: m.wounded, used: e.get('ilyrene').used.has('fox-stitch') };
  });
  await resume();
  expect(await status()).toMatchObject({ up: false, prone: true, used: false });
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action="item:healing-potion"]').tap();
  await page.locator('.party-rail .hero', { hasText: 'Maren' }).tap();
  await page.locator('.tip .go').tap();
  const rescued = { up: true, prone: false, wounded: 1, used: true };
  await expect.poll(status).toEqual(rescued);
  await resume();
  expect(await status()).toEqual(rescued);
});

for (const signed of [true, false]) test(`Sixpence carries the all-clear and a ${signed ? 'signed line' : 'blank page'} for the old passenger`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'local', tale(['ilyrene', 'maren', 'pip'], w => {
    w.tale.letter = signed
      ? { id: 'exchange', to: 'Molly', farewell: { from: 'ilyrene', to: 'Alexandria Northwind' } }
      : { id: 'exchange', to: 'Robin' };
    w.flag(signed ? 'radio-air' : 'radio-line');
  }), 7, { largeText: true, reduceMotion: signed });
  const next = page.locator('.dialogue:visible .next');
  await reach(page, '.dialogue:has-text("doors will open") .next');
  await expect(page.locator('[data-choice=yard]')).toContainText('Sixpence');
  await page.locator('[data-choice=yard]').tap();
  await reach(page, '[data-choice=bird-post]');
  await expect(page.locator('.dialogue')).toContainText('silver band');
  const perched = (lamp: number) => page.evaluate(index => {
    const stage = window.redline.stage, hen = stage.world.getObjectByName('sixpence-hen');
    if (!hen?.visible) return false;
    const head = hen.getObjectByName('sixpence-head')!;
    const p = stage.project(head.getWorldPosition(head.position.clone()));
    if (document.elementFromPoint(p.x, p.y) !== stage.renderer.domElement) return false;
    if (!index) return hen.position.z < 8;
    const lamps = stage.world.getObjectsByProperty('name', 'signal-green');
    const post = lamps[index - 1];
    return lamps.length === index && !!post &&
      hen.position.distanceTo(post.position.clone().add(hen.position.clone().set(-0.6, 1.8, -0.6))) < 0.02;
  }, lamp);
  await expect.poll(() => perched(0)).toBe(true);
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText(signed ? 'Alexandria Northwind' : 'No signature');
  await expect.poll(() => readableInsert(page, 'pigeon-post')).toBe(true);
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
  };
  if (signed) {
    await resume();
    await expect.poll(() => readableInsert(page, 'pigeon-post')).toBe(true);
    await next.tap();
    await expect(page.locator('.speaker-name')).toHaveText('Ilyrene Vash');
    await expect(page.locator('.dialogue')).toContainText('little foot');
  }
  await page.setViewportSize({ width: 751, height: 390 });
  await next.tap();
  await page.locator(signed ? '[data-choice=next-line]' : '[data-choice=blank-page]').tap();
  await expect(page.locator('.dialogue')).toContainText(signed ? 'butter' : 'pea');
  await next.tap();
  await expect.poll(() => perched(1)).toBe(true);
  await page.setViewportSize({ width: 412, height: 684 });
  await next.tap();
  await expect.poll(() => perched(2)).toBe(true);
  const caps = () => page.evaluate(() => window.redline.stage.world.getObjectsByProperty('name', 'mail-cap').filter(c => c.parent?.name === 'handr').length);
  expect(await caps()).toBe(4);
  if (!signed) {
    await resume();
    await expect.poll(() => perched(2)).toBe(true);
    expect(await caps()).toBe(4);
  }
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('pianos');
  expect(await perched(2)).toBe(false);
  await reach(page, '[data-choice=send-button]');
  await reach(page, '.dialogue:has-text("when I was seven") .next');
  await expect(page.locator('.dialogue')).toContainText('Rita puts it in the slot');
  const after = (await saved(page)).tale;
  expect(after.flags).toEqual(expect.arrayContaining(['night-mail', signed ? 'next-line' : 'blank-page', 'sent-button']));
  await page.locator('.open-pack').tap();
  const items = page.locator('.story-items');
  await expect(items).toContainText('Sixpence’s receipt');
  await expect(items).not.toContainText('Kit’s racing card');
  await openStory(page, 'doors', after, 7, { reduceMotion: true });
  await reach(page, '[data-choice=drive]');
  await reach(page, '.dialogue:has-text("in the reply") .next');
  await expect(page.locator('.dialogue:visible')).toContainText(signed ? 'another one beside mine' : 'both sides now');
});

for (const boat of [true, false]) test(`Mr Tuesday gets his name back ${boat ? 'between ferry lamps' : 'without a paper boat'}`, async ({ page }) => {
  test.setTimeout(85_000);
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'mall', tale(boat ? ['maren', 'pip', 'ilyrene'] : [], w => {
    w.tale.letter = { id: 'nonstop', to: 'Alexandria Northwind' };
    w.tale.level = 2;
    w.flag('radio-invited');
    if (boat) w.flag('paper-boat');
  }), 7, { largeText: true, reduceMotion: !boat, pace: 3 });
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
  };
  const next = page.locator('.dialogue:visible .next');
  const line = page.locator('.dialogue:visible');
  const laundry = () => page.evaluate(() => {
    const stage = window.redline.stage;
    return [stage.world.getObjectByName('wash-line')?.visible, stage.units.get('tuesday')?.actor.root.visible];
  });
  if (boat) {
    await reach(page, '.marker:has-text("Bell lamp")');
    await expect(line).toContainText('One clear note');
  }
  await reach(page, '.marker:has-text("Mr Tuesday")');
  await expect(page.locator('.speaker-name')).toHaveText('Mr Tuesday');
  expect(await laundry()).toEqual([true, true]);
  await next.tap();
  await expect(line).toContainText('stone rolls out');
  await expect.poll(() => page.evaluate(() => {
    const stage = window.redline.stage, small = stage.world.getObjectByName('striped-pebble');
    if (!small?.parent?.visible || small.position.z < 18) return false;
    const p = stage.project(small.position.clone());
    return document.elementFromPoint(p.x, p.y) === stage.renderer.domElement;
  })).toBe(true);
  await reach(page, '.dialogue:has-text("last person to call") .next');
  await expect(page.locator('.speaker-name')).toHaveText('Silas');
  await page.setViewportSize({ width: 751, height: 390 });
  await page.locator(boat ? '[data-choice=outside-collar]' : '[data-choice=inside-collar]').tap();
  await expect(line).toContainText(boat ? 'five minutes' : 'in the dark');
  await reach(page, '.marker:has-text("Skip the stone")');
  const wakes = () => page.evaluate(() => {
    const stage = window.redline.stage;
    const print = stage.world.getObjectByName('wet-hand');
    if (!print?.visible) return 0;
    const p = stage.project(print.getWorldPosition(print.position.clone()));
    if (document.elementFromPoint(p.x, p.y) !== stage.renderer.domElement) return 0;
    return stage.world.getObjectsByProperty('name', 'stone-skip').filter(o => o.visible).length;
  });
  await expect(line).toContainText('Three skips');
  await expect.poll(wakes).toBe(3);
  if (boat) {
    await resume();
    await expect(line).toContainText('Three skips');
    await expect.poll(wakes).toBe(3);
  }
  await next.tap();
  await expect(line).toContainText('Four skips');
  await expect.poll(wakes).toBe(4);
  await page.setViewportSize({ width: 320, height: 480 });
  await next.tap();
  await expect(line).toContainText('Still here. Alexandria Northwind.');
  await expect.poll(() => readableInsert(page, 'stone-message')).toBe(true);
  if (!boat) {
    await resume();
    await expect.poll(() => readableInsert(page, 'stone-message')).toBe(true);
  }
  await next.tap();
  await expect(page.locator('.speaker-name')).toHaveText('Silas');
  await reach(page, '.dialogue:has-text("Tell everybody") .next');
  await page.locator('.marker:has-text("Denise")').waitFor();
  await expect(page.locator('.marker:has-text("Skip the stone")')).toHaveCount(0);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.souvenir[data-icon=blue-stone]')).toContainText('Alexandria Northwind');
  await page.locator('.pack [data-back]').tap();
  if (boat) {
    await reach(page, '.marker:has-text("Gull lamp")');
    await expect(line).toContainText('reflection keeps');
    await reach(page, '.marker:has-text("Star lamp")');
    await expect(line).toContainText('NIGHT FERRY PASS');
  }
  await reach(page, '.marker:has-text("Denise")');
  await expect(line).toBeVisible();
  expect(await laundry()).toEqual([false, false]);
  await reach(page, '[data-choice=so]');
  const { tale: after } = await saved(page);
  expect(after.flags).toContain('stone-back');
  if (boat) {
    expect(after.flags).toContain('ferry-pass');
    return;
  }
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'siding-2', after, 32, { reduceMotion: true, largeText: true });
  await reach(page, '.marker:has-text("Lie down")');
  await reach(page, '[data-choice=no]');
  await reach(page, '.bench .primary');
  await reach(page, '.marker:has-text("Open microphone")');
  await expect(page.locator('[data-choice=match]')).toHaveCount(0);
  await page.locator('[data-choice=read-stone]').tap();
  await expect.poll(() => readableInsert(page, 'stone-message')).toBe(true);
  await reach(page, '.dialogue:has-text("inside of the collar") .next');
  await expect(line).toContainText('silk over the knots');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('on-air')?.visible)).toBe(false);
  const aired = (await saved(page)).tale;
  expect(aired.flags).toEqual(expect.arrayContaining(['stone-air', 'radio-air']));
  await openStory(page, 'doors', aired, 7, { reduceMotion: true });
  await reach(page, '[data-choice=drive]');
  await reach(page, '.dialogue:has-text("in the reply") .next');
  await expect(line).toContainText('thumb over his name');
  await expect.poll(() => readableInsert(page, 'tailor-sample')).toBe(true);
});

for (const maps of [true, false]) test(`Ellis goes to night school for ${maps ? 'maps' : 'sums'} and signs the register`, async ({ page }) => {
  test.setTimeout(95_000);
  const phone = { width: 344, height: 545 }, open = { width: 751, height: 390 };
  const settings = { reduceMotion: !maps, largeText: true, pace: 4 };
  await page.setViewportSize(phone);
  await openStory(page, 'crypt', tale(['maren'], w => {
    w.tale.letter = { id: 'dean', to: 'Rowan' };
  }), 7, settings);
  const next = page.locator('.dialogue:visible .next'), line = page.locator('.dialogue:visible');
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
  };
  const atDesk = () => page.evaluate(() => {
    const stage = window.redline.stage;
    if (!stage.world.getObjectByName('night-desk')?.visible) return false;
    const positions: number[] = [];
    for (const id of ['ilyrene', 'extra-collector']) {
      const actor = stage.units.get(id)?.actor;
      if (!actor?.root.visible) return false;
      const p = stage.project(actor.root.position.clone().setY(1.3));
      if (document.elementFromPoint(p.x, p.y) !== stage.renderer.domElement) return false;
      positions.push(p.x);
    }
    return positions[1]! - positions[0]! > 40;
  });
  const register = () => expect.poll(() => readableInsert(page, 'night-register')).toBe(true);
  await reach(page, '.dialogue:has-text("every empty seat") .next');
  await expect(page.locator('[data-choice=ask]')).toContainText('show him your letter');
  await reach(page, '[data-choice=ask]');
  await reach(page, '[data-choice=night-class]');
  await reach(page, '.dialogue:has-text("I can’t.") .next');
  await expect(line).toContainText('drawing of each face');
  await register();
  await reach(page, '.dialogue:has-text("School visits go free") .next');
  await expect.poll(atDesk).toBe(true);
  if (maps) {
    await resume();
    await expect.poll(atDesk).toBe(true);
  }
  await page.setViewportSize(open);
  await expect.poll(atDesk).toBe(true);
  await page.locator(maps ? '[data-choice=teach-maps]' : '[data-choice=teach-sums]').tap();
  if (!maps) await next.tap();
  await expect(line).toContainText(maps ? 'red seam' : 'fresh sheet');
  await expect.poll(atDesk).toBe(true);
  await reach(page, '.dialogue:has-text("Will there be another class") .next');
  await expect(line).toContainText('ELLIS');
  await register();
  if (!maps) {
    await resume();
    await register();
  }
  await page.setViewportSize(phone);
  await reach(page, '.marker:has-text("Open fare chest")');
  await expect(line).toContainText('LOST PROPERTY');
  await expect(line).toContainText('parcel marked');
  await next.tap();
  await page.locator('.marker:has-text("Through the doors")').waitFor();
  const { tale: after } = await saved(page);
  expect(after.silver).toBe(maps ? 0 : 50);
  expect(after.pack?.find(f => f.source === 'Crypt chest')?.stamp).toBe(maps ? 'sprint' : 'porter');
  await page.locator('.open-pack').tap();
  await expect(page.locator('.souvenir:has-text("Night school register")')).toContainText('second night');
  await page.locator('.pack [data-back]').tap();
  after.level = 2;
  await openStory(page, 'siding-2', after, 7, settings);
  await reach(page, '.marker:has-text("Ellis")');
  await expect(line).toContainText('pencils');
  await reach(page, maps ? '[data-choice=sketch-pupil]' : '[data-choice=sketch-tutor]');
  await register();
  await page.setViewportSize({ width: 320, height: 480 });
  await register();
  await resume();
  await register();
  await next.tap();
  await expect(line).toContainText(maps ? 'smiling' : 'Professor Vash');
  await reach(page, '.dialogue:has-text("' + (maps ? 'I am.' : 'bigger book') + '") .next');
  await page.locator('.marker:has-text("Lie down")').waitFor();
  const { tale: signed } = await saved(page);
  expect(signed.flags).toContain(maps ? 'sketch-pupil' : 'sketch-tutor');
  await page.setViewportSize({ width: 704, height: 850 });
  signed.flags.push('radio-line', 'vell-relief');
  await openStory(page, 'doors', signed, 7, settings);
  await reach(page, '[data-choice=vell]');
  await reach(page, '.dialogue:has-text("I’ve got your walking guide") .next');
  await expect(line).toContainText('vowels');
  await reach(page, '.dialogue:has-text("in the reply") .next');
  await expect(line).toContainText(maps ? 'no lips' : 'pointed hat');
  await register();
});

for (const take of [false, true]) test(`An’s barley grows ${take ? 'on the last train' : 'at the Siding'} after a folded-screen save`, async ({ page }) => {
  test.setTimeout(100_000);
  const folded = { width: 344, height: 545 }, landscape = { width: 751, height: 390 };
  const settings = { largeText: true, pace: 4, reduceMotion: take };
  await page.setViewportSize(folded);
  await openStory(page, 'siding-3', tale(take ? ['fizzwick', 'maren', 'brannoch', 'ilyrene'] : [], w => {
    w.tale.letter = { id: 'terminus', to: 'Rowan' };
    w.tale.level = 3;
    w.flag(take ? 'radio-line' : 'radio-air');
    if (!take) { w.bury('fizzwick'); w.part('fizzwick', 'dead'); }
  }), 7, settings);
  const next = page.locator('.dialogue:visible .next'), line = page.locator('.dialogue:visible');
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
  };
  const picture = (kind: string) => expect.poll(() => readableInsert(page, 'barley-' + kind + '-print')).toBe(true);
  const visible = (name: string) => page.evaluate(key => {
    const stage = window.redline.stage, item = stage.world.getObjectByName(key);
    if (!item?.visible) return false;
    const point = stage.project(item.getWorldPosition(item.position.clone()));
    return document.elementFromPoint(point.x, point.y) === stage.renderer.domElement;
  }, name);
  const ripe = () => page.evaluate(() => {
    const field = window.redline.stage.world.getObjectByName('barley-field');
    return field?.children.filter(c => c.name === 'barley-tuft' && c.scale.y === 1).length;
  });
  await reach(page, '.marker:has-text("Paper bag")');
  await expect(line).toContainText('lunch bag');
  await expect.poll(() => visible('barley-bag')).toBe(true);
  await next.tap();
  await expect(line).toContainText('chair goes back');
  await picture('bag');
  await page.setViewportSize(landscape);
  await picture('bag');
  await next.tap();
  await expect(line).toContainText(take ? 'Was it the tune?' : 'out loud for Fizzwick');
  await reach(page, take ? '[data-choice=sow-train]' : '[data-choice=sow-siding]');
  await page.setViewportSize(folded);
  if (take) await picture('seed');
  else {
    await expect.poll(() => visible('barley-field')).toBe(true);
    await expect.poll(ripe).toBe(5);
  }
  await resume();
  if (take) {
    await picture('seed');
    await next.tap();
    await expect(line).toContainText('Covers everybody');
  } else {
    await expect.poll(ripe).toBe(5);
    await expect.poll(() => visible('barley-field')).toBe(true);
  }
  await next.tap();
  await page.locator('.marker:has-text("Lie down")').waitFor();
  await expect(page.locator('.marker:has-text("Paper bag")')).toHaveCount(0);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.souvenir:has-text("An’s seed packet")')).toContainText(take ? 'Envelopes' : 'green shoots');
  await page.locator('.pack [data-back]').tap();
  const { tale: after } = await saved(page);
  expect(after.flags.includes('song')).toBe(take);
  await openStory(page, 'doors', after, 7, settings);
  if (take) {
    await reach(page, '.dialogue:has-text("Two little grease spots") .next');
    await expect(line).toContainText('That’s my lunch');
    await expect.poll(() => visible('barley-bag')).toBe(true);
    await expect.poll(() => visible('an-envelope')).toBe(true);
    await next.tap();
    await expect(line).toContainText('coffee ring');
    await picture('coffee');
    await picture('lunch');
    await resume();
    await picture('coffee');
    await picture('lunch');
    await next.tap();
    await expect(line).toContainText('I’m An.');
    await page.setViewportSize(landscape);
    await next.tap();
    await expect(line).toContainText('Do you like barley?');
    await expect.poll(() => visible('barley-bag')).toBe(true);
    await reach(page, '[data-choice=song]');
  } else await reach(page, '[data-choice=drive]');
  await page.setViewportSize({ width: 704, height: 850 });
  await reach(page, '.dialogue:has-text("in the reply") .next');
  await expect(line).toContainText(take ? 'dental floss' : 'first harvest');
  await picture(take ? 'flower' : 'bread');
  await page.setViewportSize({ width: 320, height: 480 });
  await picture(take ? 'flower' : 'bread');
});

for (const book of [false, true]) test(`Room 7 saves two names in the ${book ? 'register' : 'coach door'} and gets Isaac a second day`, async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 545 });
  await openStory(page, 'local', tale(['ilyrene', 'maren', 'pip'], w => {
    w.tale.letter = { id: 'forward', to: 'Alexandria Northwind' };
    w.flag(book ? 'radio-air' : 'radio-line');
  }), 7, { largeText: true, reduceMotion: book });
  const next = page.locator('.dialogue:visible .next');
  const picture = (face: string) => expect.poll(() => readableInsert(page, 'pay-' + face)).toBe(true);
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
  };
  await reach(page, '.dialogue:has-text("doors will open") .next');
  await expect(page.locator('[data-choice=yard]')).toContainText('Room 7');
  await page.locator('[data-choice=yard]').tap();
  await reach(page, '[data-choice=rub-list]');
  await reach(page, '.dialogue:has-text("stand a pin") .next');
  await expect(page.locator('.dialogue')).toContainText('Alexandria Northwind');
  await picture('pencil');
  if (book) {
    await resume();
    await picture('pencil');
  }
  await page.setViewportSize({ width: 751, height: 390 });
  await next.tap();
  await page.locator(book ? '[data-choice=name-book]' : '[data-choice=name-door]').tap();
  await expect(page.locator('.dialogue')).toContainText('Isaac Green!');
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('tomorrow');
  await page.setViewportSize({ width: 412, height: 735 });
  await next.tap();
  await expect(page.locator('.dialogue')).toContainText('Second day');
  await reach(page, '[data-choice=pencil-rubbing]');
  await reach(page, '[data-choice=send-button]');
  await reach(page, '.dialogue:has-text("when I was seven") .next');
  await expect(page.locator('.dialogue')).toContainText('Rita puts it in the slot');
  const after = (await saved(page)).tale;
  expect(after.flags).toEqual(expect.arrayContaining(['night-mail', book ? 'name-book' : 'name-door', 'sent-button', 'brass-catch']));
  await page.locator('.open-pack').tap();
  await expect(page.locator('.souvenir:has-text("First pay slip")')).toContainText(book ? 'register' : 'brass plate');
  await page.locator('.pack [data-back]').tap();
  await openStory(page, 'doors', after, 7, { largeText: true, reduceMotion: book });
  await reach(page, '[data-choice=drive]');
  await reach(page, '.dialogue:has-text("in the reply") .next');
  await expect(page.locator('.dialogue')).toContainText(book ? 'corridor' : 'two hands');
  await picture(book ? 'book' : 'door');
  await page.setViewportSize({ width: 320, height: 480 });
  if (!book) await resume();
  await picture(book ? 'book' : 'door');
});

for (const lit of [false, true]) test('the last car makes room for each farewell and all four of Vane’s watch · lamp ' + lit, async ({ page }) => {
  const mates = ['maren', 'grukka', 'pip', 'fizzwick', 'ilyrene'] as const;
  await page.setViewportSize(lit ? { width: 344, height: 545 } : { width: 751, height: 390 });
  await openStory(page, 'doors', tale([...mates], w => {
    w.flag('riders-lost'); w.bury('vell'); w.bury('vane');
    if (lit) w.flag('pike-light');
    for (const m of mates) { w.part(m, 'dead'); w.bury(m); }
  }), 7, { largeText: true, reduceMotion: lit });
  await reach(page, '.dialogue:has-text("empty seat") .next');
  const next = page.locator('.dialogue .next'), name = page.locator('.speaker-name');
  const visible = () => page.evaluate(() => [...window.redline.stage.units].filter(([, u]) => u.actor.root.visible).map(([id]) => id).sort());
  const single = async (id: string, who: string) => {
    await expect(name).toHaveText(who);
    await expect.poll(visible).toEqual([id]);
    await expectCastInView(page, [id]);
    await next.tap();
  };
  await single('extra-late-ray', 'Ray Castellano');
  await single('extra-late-vell', 'The Conductor');
  await expect(page.locator('.dialogue')).toContainText('four I left under Thornwood');
  const watch = ['extra-vane', 'extra-pike', 'extra-watch-1', 'extra-watch-2', 'extra-watch-3'];
  for (const size of [{ width: 568, height: 320 }, { width: 344, height: 545 }, { width: 704, height: 850 }]) {
    await page.setViewportSize(size);
    await expect(name).toHaveText('Warden Vane');
    await expect.poll(visible).toEqual([...watch].sort());
    await expectCastInView(page, watch);
    expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('pike-lamp'))).toBe(lit);
  }
  await next.tap();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await page.setViewportSize({ width: 320, height: 480 });
  for (const m of mates) await single('extra-late-' + m, PREMADES.find(b => b.id === m)!.name);
  await expect(page.locator('.dialogue')).toContainText('Doors closing');
  await expect.poll(async () => (await visible()).length).toBeGreaterThan(20);
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('pike-lamp'))).toBe(false);
});

test('Fizzwick steps clear of the cousins to introduce himself after the watch is relieved', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'thornwood', tale(['maren'], w => w.flag('tern-knock')), 7, { largeText: true });
  await reach(page, '[data-choice=knock]');
  await reach(page, '[data-choice=relieve]');
  await reach(page, '.dialogue:has-text("one copper for the whole night") .next');
  const greeting = async () => {
    await expect(page.locator('.dialogue')).toContainText('it has verses');
    await expect(page.locator('.speaker-name')).toHaveText('Fizzwick the Loud');
    await expectCastInView(page, ['fizzwick']);
    await expect.poll(() => page.evaluate(() => {
      const stage = window.redline.stage, actor = stage.units.get('fizzwick')!.actor;
      const face = stage.project(actor.root.position.clone().setY(actor.height * 0.74));
      const palm = actor.root.getObjectByName('handr')!;
      const hand = stage.project(palm.getWorldPosition(palm.position.clone()));
      return Math.abs(hand.x - face.x) > 15 && document.elementFromPoint(hand.x, hand.y) === stage.renderer.domElement &&
        [...stage.units.values()].every(u => u.actor === actor || !u.actor.root.visible);
    })).toBe(true);
  };
  await greeting();
  await page.setViewportSize({ width: 344, height: 545 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await greeting();
  await reach(page, '.marker:has-text("Open chest")');
  await expect(page.locator('.dialogue')).toContainText('Lucky Token');
  expect(await page.evaluate(() => ['foe-0', 'foe-1'].every(id => window.redline.stage.units.get(id)?.actor.root.visible))).toBe(true);
});

test('a short phone points to the loot below the chest story until the last tap', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'thornwood', tale(['maren'], w => w.flag('tern-knock')), 7, { largeText: true, reduceMotion: true });
  await reach(page, '[data-choice=knock]');
  await reach(page, '[data-choice=relieve]');
  await reach(page, '.marker:has-text("Open chest")');
  const panel = page.locator('.dialogue'), choices = panel.locator('.choices');
  const cue = () => choices.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return style.opacity === '1' && style.content.includes('Loot');
  });
  await expect(panel).toContainText('Lucky Token');
  await expect.poll(cue).toBe(true);
  const box = (await choices.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, (await panel.boundingBox())!.y + 32);
  await expect(panel.locator('.drop')).toBeInViewport({ ratio: 1 });
  await expect.poll(cue).toBe(false);
  await expect(panel.locator('.next')).toBeInViewport({ ratio: 1 });
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight - el.scrollTop - el.clientHeight <= 1)).toBe(true);
  await panel.locator('.next').tap();
  await expect(page.locator('.marker:has-text("Go down")')).toBeVisible();
});

test('Vane comes into focus for her account of the six Wardens on M Street', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openStory(page, 'street', tale(['grukka', 'maren', 'brannoch'], w => w.flag('vane-truth')), 7, { largeText: true, reduceMotion: true });
  await reach(page, '.dialogue:has-text("bows strung") .next');
  await expect(page.locator('.dialogue')).toContainText('six I told');
  const close = async () => {
    await expect(page.locator('.speaker-name')).toHaveText('Warden Vane');
    await expect.poll(() => page.evaluate(() => {
      const stage = window.redline.stage, vane = stage.units.get('foe-0')!.actor;
      const face = stage.project(vane.root.position.clone().setY(vane.height * 0.74));
      const feet = stage.project(vane.root.position);
      const label = document.querySelector('.speaker-name')!.getBoundingClientRect();
      return feet.y - face.y > 30 && document.elementFromPoint(face.x, face.y) === stage.renderer.domElement &&
        (face.x < label.left || face.x > label.right || face.y > label.bottom);
    })).toBe(true);
  };
  await close();
  await page.setViewportSize({ width: 344, height: 545 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('six I told');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Coyle asked');
  await close();
});

test('a completed old save can follow the call with a replacement for Denise', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 660 });
  const original = tale(['grukka'], w => {
    w.bury('denise');
    w.tale.level = 4;
    w.end('forward');
    w.tale.silver = 57;
  });
  await open(page);
  await page.evaluate(t => {
    const k = 'redline.save.v1';
    localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), chapter: null, tale: t, endings: ['forward'], post: { forward: t.you.name }, trail: { tale: t, entries: [], luck: [] } }));
  }, original);
  await page.reload();
  await page.getByRole('button', { name: /Continue.*Act II/ }).tap();
  const talk = page.locator('.dialogue');
  await expect(talk).toContainText('introducing yourself');
  await talk.locator('.next').tap();
  await expect(talk).toContainText('Joan Bird');
  await reach(page, '[data-choice=cross]');
  await reach(page, '[data-choice=rent]');
  await expect(talk).toContainText('smell of toast');
  const after = await saved(page);
  expect(after.tale.silver).toBe(57);
  expect(after.tale.slain).toContain('denise');
  expect(after.tale.bonds.grukka.standing).toBe('along');
  expect(after.tale.ending).toBe('forward');
});

test('four tickets can be punched peacefully and both new talents chosen on a folded phone', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, 'line-1', tale(['maren', 'pip'], w => {
    w.tale.level = 4;
    w.end('forward');
    w.flag('ada-ticket');
    w.flag('ada-mother');
  }), 7, { reduceMotion: true });
  const pick = (id: string) => reach(page, '[data-choice=' + id + ']');
  const learn = async (id: string) => {
    await reach(page, '[data-grow=you] [data-talent=' + id + ']');
    if (id === 'signal-runner') {
      await expect(page.locator('[data-grow=you] .class-training')).toContainText('Drive Back');
    }
    await page.locator('.growth .primary').tap();
  };
  await pick('blue');
  await reach(page, '.marker:has-text("Listen at the window")');
  await pick('flap');
  await pick('green');
  await reach(page, '.marker:has-text("Read the bench")');
  await pick('water');
  await pick('write');
  await learn('signal-runner');
  await page.locator('.muster .primary').tap();
  await pick('orange');
  await reach(page, '.marker:has-text("Read the time cards")');
  await pick('strike');
  await pick('silver');
  await pick('menu');
  await pick('walk');
  await pick('low');
  await learn('side-by-side');
  await expect.poll(async () => (await saved(page)).tale.level).toBe(6);
  const { tale: t } = await saved(page);
  expect(t.learned.you?.slice(-2)).toEqual(['signal-runner', 'side-by-side']);
  expect(t.flags).toEqual(expect.arrayContaining(['blue-air', 'green-library', 'orange-union', 'silver-left', 'plover-knock']));
  expect(t.silver).toBe(24);
  expect(t.ending).toBe('forward');
});

test('bring Ada home, open the trunk and give a companion the doorstop on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 585 });
  await openStory(page, 'plover-street', tale(['brannoch', 'pip'], w => {
    w.end('open');
    w.tale.level = 6;
    for (const id of ['ada-ticket', 'punch-blue', 'punch-green', 'punch-orange', 'punch-silver', 'half-note', 'plover-knock']) w.flag(id);
  }), 7, { reduceMotion: true, largeText: true });
  const pick = (id: string) => reach(page, '[data-choice=' + id + ']');
  await expect(page.locator('.dialogue')).toContainText('Six houses');
  await expect.poll(() => page.evaluate(() => !!window.redline.stage.world.getObjectByName('anchovy'))).toBe(true);
  await pick('tenants');
  await pick('line');
  await reach(page, '.dialogue:has-text("just got that floor back") .next');
  await expect(page.locator('.dialogue')).toContainText('Ada gets one shoe off');
  expect(await page.evaluate(() => ['extra-sylvie', 'extra-ada'].every(id => window.redline.stage.units.has(id)))).toBe(true);
  await pick('explain');
  await reach(page, '.marker:has-text("Open the green trunk")');
  await pick('pip');
  await reach(page, '.marker:has-text("Read the height marks")');
  await expect(page.locator('.dialogue')).toContainText('rubbing');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('rubbing');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('chest_lid')?.rotation.x)).toBeLessThan(-1);
  await reach(page, '.marker:has-text("Check the clock")');
  await expect(page.locator('.dialogue')).toContainText('ten past ten');
  await reach(page, '.marker:has-text("Sit with Sylvie")');
  await pick('count');
  await expect(page.locator('.dialogue')).toContainText('Unclaimed');
  await reach(page, '.dialogue:has-text("potatoes") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('market-hearing');
  const t = (await saved(page)).tale;
  expect(t.finds.pip).toEqual(['doorstop']);
  expect(t.flags).toEqual(expect.arrayContaining(['neighbors-called', 'crew-help', 'ada-home', 'plover-trunk', 'measured', 'clock-read', 'pledge-count']));
});

test('settle the club bill, help the clinic and hear all three sides of the hearing at Union Market', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openStory(page, 'union-market', tale(['brannoch', 'pip', 'ilyrene'], w => {
    w.end('dark');
    w.tale.level = 6;
    w.earn(24);
    for (const id of ['lost-truck', 'silver-tab', 'clock-read', 'pledge-count', 'market-hearing']) w.flag(id);
  }), 7, { reduceMotion: true });
  await reach(page, '[data-choice=settle]');
  await reach(page, '.marker:has-text("Joe needs a hand")');
  await reach(page, '[data-choice=triage]');
  await reach(page, '.marker:has-text("Alba")');
  await expect(page.locator('.speaker-name')).toHaveText('Alba Vidal');
  await reach(page, '.marker:has-text("Kavi")');
  await expect(page.locator('.speaker-name')).toHaveText('Kavi Dayal');
  await reach(page, '.marker:has-text("Luz")');
  await expect(page.locator('.speaker-name')).toHaveText('Luz');
  await reach(page, '.marker:has-text("Read the jobs board")');
  await expect(page.locator('.dialogue')).toContainText('three jobs');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('two jobs');
  await page.locator('.dialogue .next').tap();
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('heard-luz');
  const t = (await saved(page)).tale;
  expect(t.silver).toBe(14);
  expect(t.flags).toEqual(expect.arrayContaining(['clinic-load', 'club-paid', 'heard-alba', 'heard-kavi']));
});

test('take two city shifts, trace a phone number and settle a washer without combat', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, 'shift-1', tale(['grukka', 'maren', 'pip'], w => {
    w.end('forward');
    w.tale.level = 6;
    w.flag('market-hearing');
  }), 7, { reduceMotion: true });
  await reach(page, '[data-choice=exchange]');
  await reach(page, '.marker:has-text("Trace the patch cord")');
  await reach(page, '[data-choice="314"]');
  await reach(page, '[data-choice=live]');
  await reach(page, '[data-choice=laundry]');
  await reach(page, '.marker:has-text("Check the coin return")');
  await reach(page, '[data-choice=refund]');
  await reach(page, '[data-grow=you] [data-talent=pile-driver]');
  for (const [hero, skill] of [['grukka', 'trip-line'], ['maren', 'pile-driver'], ['pip', 'stolen-second']]) {
    await page.locator(`[data-grow=${hero}] [data-talent=${skill}]`).tap();
  }
  await page.getByRole('button', { name: 'Review all 4' }).tap();
  await expect(page.locator('[data-review=pip]')).toContainText('Stolen Second');
  await page.locator('[data-review=you]').tap();
  await page.locator('[data-grow=you] [data-talent=opening-gambit]').tap();
  await page.locator('.growth .primary').tap();
  await expect.poll(async () => (await saved(page)).tale.level).toBe(7);
  const t = (await saved(page)).tale;
  expect(t.learned.you?.at(-1)).toBe('opening-gambit');
  expect(t.learned.grukka?.at(-1)).toBe('trip-line');
  expect(t.learned.pip?.at(-1)).toBe('stolen-second');
  expect(t.learned.maren?.at(-1)).toBe('pile-driver');
  expect(t.flags).toEqual(expect.arrayContaining(['shift-laundry', 'shift-exchange', 'suds-open', 'live-witness']));
  expect(t.flags).not.toContain('shift-roofs');
  expect(t.silver).toBe(20);
});

test('the far receiver points to a safe rooftop test on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await openStory(page, 'shift-1', tale(['brannoch'], w => {
    w.end('open');
    w.tale.level = 6;
  }), 7, { reduceMotion: true });
  await reach(page, '[data-choice=roofs]');
  await reach(page, '.marker:has-text("Try the far phone")');
  await reach(page, '[data-choice=call]');
  await reach(page, '.dialogue:has-text("One more shift") .next');
  await expect.poll(async () => (await saved(page)).chapter).toBe('shift-2');
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['far-phone', 'high-rail']));
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('[data-choice=exchange]')).toBeVisible();
  await expect(page.locator('[data-choice=roofs]')).toHaveCount(0);
});

test('question the witnesses and vote on the plans the party actually made possible', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 585 });
  await openStory(page, 'hearing', tale(['maren', 'pip', 'grukka'], w => {
    w.end('forward');
    w.tale.level = 7;
    for (const id of ['pledge-count', 'shift-exchange', 'live-witness', 'shift-roofs', 'light-rail']) w.flag(id);
  }), 7, { reduceMotion: true, largeText: true });
  const ask = (id: string) => reach(page, '[data-choice=' + id + ']');
  await ask('crew');
  await ask('loss');
  await ask('hitch');
  await ask('voice');
  await expect(page.getByRole('heading', { name: 'May Flowers · on the phone' })).toBeVisible();
  await ask('vote');
  await expect(page.locator('[data-choice=flats]')).toHaveCount(0);
  await expect(page.locator('[data-choice=roof]')).toContainText('Half the passengers');
  await expect(page.locator('[data-choice=divide]')).toContainText('Four luggage cars');
  await ask('divide');
  await reach(page, '.dialogue:has-text("Get me to the door") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('city-divide');
  expect((await saved(page)).tale.flags).toContain('pledge-kept');
});

test('find Kavi on the roof from the goal after a solo save and reload', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, 'rescue', tale([], w => {
    w.end('forward');
    w.tale.level = 7;
    w.flag('city-roof');
    w.flag('high-rail');
  }), 32, { reduceMotion: true, challenge: 'easy' });
  await reach(page, '[data-choice=shield]');
  await reach(page, '.dialogue:has-text("One turn of the crank for each") .next');
  const goal = page.locator('.goal button');
  for (let i = 0; i < 2; i++) {
    if (i) {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
    }
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
    await expect(goal).toContainText('Protect Kavi');
    await goal.tap();
    await settled(page);
    await expect(page.locator('.target-name')).toHaveText('Kavi Dayal');
    await expect(page.locator('.target-name')).toBeInViewport();
    expect(await page.evaluate(() => {
      const { stage, battle } = window.redline;
      const guest = battle!.e.get('foe-0');
      return !!guest.guest && !!guest.duty && stage.units.get('foe-0')?.actor.root.visible &&
        battle!.e.creatures.every(c => c === guest || c.pos.x !== guest.pos.x || c.pos.y !== guest.pos.y);
    })).toBe(true);
  }
});

for (const [motion, action, deed] of [
  ['flats', 'strip', 'salvage-strip'], ['divide', 'roll', 'bag-home'], ['brake', 'answer', 'tapping-back'],
] as const) {
  test(`the rescue follows the ${motion} vote`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openStory(page, 'rescue', tale(['pip'], w => {
      w.end('forward');
      w.tale.level = 7;
      for (const id of ['city-' + motion, 'measured', 'live-witness']) w.flag(id);
    }), 7, { reduceMotion: true });
    await reach(page, '[data-choice=' + action + ']');
    await reach(page, '.dialogue:has-text("thirty of us") .next');
    await expect.poll(async () => (await saved(page)).tale.flags).toContain('drivers-class');
    expect((await saved(page)).tale.flags).toContain(deed);
  });
}

test('the Siding between floors remembers every errand, including friends who stay behind', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const friends = ['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'] as const;
  await openStory(page, 'layover', tale([...friends], w => {
    w.end('forward');
    w.tale.level = 7;
    w.flag('city-brake');
    w.heart('pip', 'together');
  }), 6, { reduceMotion: true });
  await reach(page, '.marker:has-text("Tend the fire")');
  await reach(page, '[data-choice=boats]');
  for (const id of friends) {
    await reach(page, '.marker:has-text("' + id + '")');
    await reach(page, '[data-choice=carry-' + id + ']');
    expect(await page.evaluate(mates => mates.filter(m => !window.redline.stage.units.get(m)?.actor.root.visible), friends)).toEqual([]);
    if (id === 'pip') {
      await expect(page.locator('.dialogue')).toContainText('locksmith');
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(page.locator('.dialogue')).toContainText('locksmith');
    }
  }
  await reach(page, '.marker:has-text("Back to the lift")');
  await page.locator('.muster .primary').tap();
  await reach(page, '.dialogue:has-text("ninth birthday") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('ada-enrolled');
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['margin-boats', ...friends.map(m => 'carry-' + m)]));
});

test('the emergency brake leads to a passenger rescue, two visible Bells and level eight', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, 'depot', tale(['brannoch'], w => {
    w.end('dark');
    w.tale.level = 7;
    for (const f of ['carry-brannoch', 'city-brake', 'tapping-back']) w.flag(f);
  }), 33, { reduceMotion: true });
  await reach(page, '[data-choice=dog-test]');
  await reach(page, '[data-choice=blank]');
  await reach(page, '[data-choice=pass-taps]');
  await reach(page, '.dialogue:has-text("very fast, like a dancer") .next');
  expect(await page.evaluate(() => ['extra-driver', 'extra-sylvie'].every(id =>
    window.redline.stage.units.get(id)?.actor.root.visible))).toBe(true);
  await reach(page, '[data-grow=you] [data-talent=early-service]');
  await page.locator('.growth .primary').tap();
  await expect.poll(async () => (await saved(page)).tale.level).toBe(8);
  const t = (await saved(page)).tale;
  expect(t.ending).toBe('dark');
  expect(t.flags).toEqual(expect.arrayContaining(['met-driver', 'riders-walked', 'lift-jammed', 'delivered-brannoch', 'hound-friend']));
  expect(t.learned.you?.at(-1)).toBe('early-service');
});

test('Room Nine keeps the handle, low bell rope and mirror in place after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 667 });
  await openStory(page, 'school', tale(['pip', 'maren', 'ilyrene'], w => {
    w.tale.level = 8;
    w.end('seated');
    for (const f of ['carry-pip', 'carry-maren', 'carry-ilyrene', 'margin-boats']) w.flag(f);
  }), 52, { reduceMotion: true });
  const items = () => page.evaluate(() => ['inside-handle', 'bell-extension', 'fast-mirror'].map(n => window.redline.stage.world.getObjectByName(n)?.visible));
  await reach(page, '[data-choice=truth]');
  await reach(page, '.marker:has-text("Fit Pip")');
  await expect(page.locator('.dialogue')).toContainText('brass knob');
  expect(await items()).toEqual([true, false, false]);
  await reach(page, '.marker:has-text("Tie Maren")');
  await expect(page.locator('.dialogue')).toContainText('extra rope');
  expect(await items()).toEqual([true, true, false]);
  await reach(page, '.marker:has-text("Test the mirror")');
  await reach(page, '.dialogue:has-text("brass key") .next');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('not to tell me');
  expect(await items()).toEqual([true, true, true]);
  await reach(page, '.marker:has-text("exercise book")');
  await expect(page.locator('.dialogue')).toContainText('a quay');
  await reach(page, '.marker:has-text("Ask about Ada")');
  await reach(page, '[data-choice=younger]');
  await reach(page, '.dialogue:has-text("over the fence") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('find-nico');
  const t = (await saved(page)).tale;
  expect(t.flags).toEqual(expect.arrayContaining(['carbon-class', 'delivered-maren', 'delivered-ilyrene', 'delivered-pip', 'bell-cards']));
});

test('the journal tracks favors while the pack keeps the story after you move on', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 344 });
  await openStory(page, 'school', tale(['pip', 'grukka', 'maren'], w => {
    w.tale.level = 8;
    w.end('open');
    for (const f of ['carry-pip', 'carry-maren', 'carry-grukka', 'ada-enrolled', 'met-driver', 'market-hearing', 'pledge-houses', 'city-roof']) w.flag(f);
  }), 7, { reduceMotion: true, largeText: true });
  await reach(page, '[data-choice=private]');
  await reach(page, '.marker:has-text("Ask about Ada")');
  await reach(page, '[data-choice=wait-here]');
  await reach(page, '.marker:has-text("Fit Pip")');
  await reach(page, '.dialogue:has-text("put it back") .next');
  await expect(page.locator('.marker:has-text("Ask about Ada")')).toBeVisible();
  await page.getByRole('button', { name: 'The story so far' }).tap();
  const promises = page.locator('.journal-group:has-text("Promises to keep")');
  await expect(promises).toContainText('Maren');
  await expect(promises).toContainText('Grukka');
  await expect(promises).not.toContainText('Pip');
  await page.locator('.story-so-far [data-back]').tap();
  await page.locator('.open-pack').tap();
  await page.locator('.pack').getByRole('button', { name: 'Story', exact: true }).tap();
  await expect(page.locator('.souvenir:has-text("Brass doorknob")')).toContainText('either side');
  await expect(page.locator('.souvenir:has-text("The night hearing")')).toContainText('high road');
  await expect(page.locator('.souvenir:has-text("Roll of Room Nine")')).toContainText('Ada’s mother');
  await page.locator('.pack [data-back]').tap();
  await reach(page, '.marker:has-text("Ask about Ada")');
  await reach(page, '[data-choice=ask-now]');
  await reach(page, '[data-choice=paper]');
  await reach(page, '.dialogue:has-text("over the fence") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('find-nico');
  expect((await saved(page)).tale.flags).not.toContain('delivered-maren');
});

test('play the chalk railway, miss, recover and finish both schoolyard favors on a foldable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 662 });
  await openStory(page, 'recess', tale(['fizzwick', 'grukka'], w => {
    w.end('forward');
    w.tale.level = 8;
    w.flag('carry-fizzwick');
    w.flag('carry-grukka');
  }), 39, { reduceMotion: true });
  await reach(page, '.marker:has-text("Follow the white prints")');
  await expect(page.locator('.dialogue')).toContainText('Bare footprints');
  await reach(page, '.marker:has-text("Learn the rhyme")');
  await expect(page.locator('.dialogue')).toContainText('bread and butter');
  await reach(page, '.marker:has-text("Play for a pin")');
  await reach(page, '.marker:has-text("Star")');
  await expect(page.locator('.dialogue')).toContainText('sock');
  await reach(page, '.marker:has-text("Boot")');
  await expect(page.locator('.dialogue')).toContainText('scales');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('scales');
  const lit = (id: string) => page.evaluate(s => window.redline.stage.world.getObjectByName('hop-' + s)?.visible, id);
  expect(await lit('boot')).toBe(true);
  expect(await lit('star')).toBe(false);
  await reach(page, '.marker:has-text("Fish")');
  await expect(page.locator('.dialogue')).toContainText('Teeth');
  await page.setViewportSize({ width: 704, height: 850 });
  await reach(page, '.marker:has-text("Key")');
  await reach(page, '[data-choice=grukka]');
  expect(await lit('key')).toBe(true);
  await reach(page, '.marker:has-text("Look over the fence")');
  await reach(page, '[data-choice=heel]');
  await reach(page, '.dialogue:has-text("in a sack") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('beyond-fence');
  const t = (await saved(page)).tale;
  expect(t.finds.grukka).toEqual(['skipper']);
  expect(t.flags).toEqual(expect.arrayContaining(['delivered-grukka', 'delivered-fizzwick', 'nico-heel', 'second-go']));
});

test('sneak past the ink, stop the wheel and resume beside Sutter on a folding phone', async ({ page }) => {
  test.setTimeout(130_000);
  await page.setViewportSize({ width: 344, height: 695 });
  await openStory(page, 'composing', tale(['ilyrene', 'maren'], w => {
    w.end('dark');
    w.tale.level = 8;
    for (const id of ['nico-star', 'won-recess', 'window-key', 'delivered-ilyrene', 'delivered-maren', 'beyond-fence', 'ada-enrolled']) w.flag(id);
  }), 47, { reduceMotion: false });
  await expect(page.locator('.dialogue')).toContainText('loading bay');
  const shown = (name: string) => page.evaluate(id => window.redline.stage.world.getObjectByName(id)?.visible, name);
  const wheel = () => page.evaluate(() => window.redline.stage.world.getObjectByName('press-wheel')!.rotation.x);
  expect(await shown('ink-gate')).toBe(true);
  const first = await wheel();
  await expect.poll(wheel).toBeGreaterThan(first);
  await reach(page, '[data-choice=pass]');
  await expect(page.locator('.dialogue')).toContainText('little tram');
  expect(await shown('ink-gate')).toBe(false);
  await reach(page, '.marker:has-text("Read the type")');
  await expect(page.locator('.dialogue')).toContainText('brass strips');
  await reach(page, '.marker:has-text("Lift the blue")');
  await expect(page.locator('.dialogue')).toContainText('allergies');
  await page.setViewportSize({ width: 734, height: 631 });
  await reach(page, '.marker:has-text("Inspect the press")');
  await expect(page.locator('.dialogue')).toContainText('keyholes');
  await reach(page, '.marker:has-text("Confront Sutter")');
  await expect(page.locator('.speaker-name')).toHaveText('Amos Sutter');
  expect(await page.evaluate(() => ['sutter', 'sylvie', 'nico', 'driver'].every(who => window.redline.stage.units.has('extra-' + who)))).toBe(true);
  await reach(page, '[data-choice=proof]');
  await reach(page, '[data-choice=brake-press]');
  await reach(page, '.dialogue:has-text("loose tooth") .next');
  await expect(page.locator('.dialogue')).toContainText('Keep the key');
  expect(await shown('press-stopped')).toBe(true);
  const stopped = await wheel();
  await page.waitForTimeout(220);
  expect(await wheel()).toBe(stopped);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Keep the key');
  expect(await shown('press-stopped')).toBe(true);
  expect(await shown('ink-gate')).toBe(false);
  await reach(page, '.dialogue:has-text("key between your teeth") .next');
  await expect(page.locator('.dialogue')).toContainText('reflection');
});

test('Mila can reach the alarm and bring the press crew outside', async ({ page }) => {
  await page.setViewportSize({ width: 731, height: 392 });
  await openStory(page, 'composing', tale(['maren'], w => {
    w.end('forward');
    w.tale.level = 8;
    w.flag('delivered-maren');
  }), 125, { reduceMotion: true });
  await reach(page, '[data-choice=fire]');
  await reach(page, '.dialogue:has-text("smell toast") .next');
  await expect(page.locator('.dialogue')).toContainText('Maren’s loop');
  const present = () => page.evaluate(() => {
    const s = window.redline.stage;
    return s.units.get('extra-mila')?.actor.root.visible && s.world.getObjectByName('bell-extension')?.visible;
  });
  expect(await present()).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Maren’s loop');
  expect(await present()).toBe(true);
  await reach(page, '.dialogue:has-text("counting heads") .next');
  await expect(page.locator('.dialogue')).toContainText('scorch marks');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('ink-gate')?.visible)).toBe(false);
});

test('open a case from the first ending, compare real parcels, resume on the torn rule and reach level nine', async ({ page }) => {
  test.setTimeout(140_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, 'file-room', tale(['maren'], w => {
    w.end('seated');
    w.tale.level = 8;
    w.flag('press-stopped');
    w.flag('ada-enrolled');
    w.flag('minute-returned');
  }), 13, { reduceMotion: true });
  await reach(page, '.marker:has-text("your initials")');
  await reach(page, '[data-choice=claim]');
  await reach(page, '.marker:has-text("Drivers’ relief fund")');
  await reach(page, '.dialogue:has-text("bring and buy") .next');
  const stock = page.locator('[data-choice^=parcel-]');
  await expect(stock).toHaveCount(3);
  const offers = await stock.allTextContents();
  await stock.first().tap();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await reach(page, '[data-choice=compare]');
  await expect.poll(() => stock.allTextContents()).toEqual(offers);
  const id = (await stock.last().getAttribute('data-choice'))!.slice(7);
  await stock.last().tap();
  await reach(page, '[data-choice=take-parcel]');
  await expect(page.locator('.dialogue')).toContainText('sincerely');
  await page.setViewportSize({ width: 738, height: 382 });
  await reach(page, '.marker:has-text("W index")');
  await expect(page.locator('.dialogue')).toContainText('Watches');
  await reach(page, '.marker:has-text("Find the missing words")');
  await reach(page, '.dialogue:has-text("straight to 147") .next');
  await expect(page.locator('.dialogue')).toContainText('plum jam');
  const drawer = () => page.evaluate(() => window.redline.stage.world.getObjectByName('drawer-147')?.visible);
  expect(await drawer()).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('plum jam');
  expect(await drawer()).toBe(true);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.pack')).toContainText('The Night Window');
  await page.locator('.pack-views').getByText('Story').tap();
  await expect(page.locator('.souvenir:has-text("A flask lid")')).toContainText('ten minutes');
  await page.locator('.pack [data-back]').tap();
  await reach(page, '[data-choice=student]');
  await reach(page, '.dialogue:has-text("inside of the bend") .next');
  await expect(page.locator('.dialogue')).toContainText('Nico Park');
  await expect(page.locator('.dialogue')).toContainText('You caught it!');
  await page.setViewportSize({ width: 344, height: 570 });
  await reach(page, '[data-grow=you] [data-talent=close-ranks]');
  await expect(page.locator('[data-grow=you] [data-talent=close-ranks] small')).toHaveText('Reaction · When a blow lands');
  await page.getByRole('button', { name: 'Review all 2' }).tap();
  await expect(page.locator('[data-review=you]')).toContainText('Reaction · When a blow lands');
  expect(await lost(page, '.growth [data-review]')).toEqual([]);
  await page.locator('[data-review=you]').tap();
  await page.locator('[data-grow=you] [data-talent=night-school]').tap();
  await page.locator('.growth .primary').tap();
  await expect.poll(async () => (await saved(page)).tale.level).toBe(9);
  const t = (await saved(page)).tale;
  expect(t.ending).toBe('seated');
  expect(t.pack).toEqual([expect.objectContaining({ source: 'Lost Property', id, stamp: expect.any(String) })]);
  expect(t.flags).toEqual(expect.arrayContaining(['kept-trace', 'claimed-parcel', 'driver-lesson', 'pupil-student']));
});

test('find the blue winch, hold it and reload between pulls', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 850 });
  await enter(page);
  await page.locator('[data-goal=winch]').tap();
  await page.getByRole('button', { name: 'Fight', exact: true }).tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.lesson')).toContainText('Two pulls raise the gate');
  await page.getByRole('button', { name: 'Got it' }).tap();
  const find = page.locator('.find-winch');
  await expect(find).toHaveText('Winch 0/2 · Find');
  await find.tap();
  await settled(page);
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('gate-drum'))).toBe(true);
  const point = await page.evaluate(() => {
    const { stage, battle } = window.redline, e = battle!.e, c = e.active!;
    const at = e.winch.find(p => e.journey(c, p, c.turn.actions));
    return at && stage.screenOf(at);
  });
  expect(point).toBeTruthy();
  await page.touchscreen.tap(point!.x, point!.y);
  await page.locator('.tip .go').tap({ timeout: 4000 });
  await expect(find).toContainText('Ready');
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('.end:visible')).toBeVisible();
    if (await page.evaluate(() => window.redline.battle!.e.pulls === 1)) break;
    const n = await page.evaluate(() => window.redline.battle!.line.answers.length);
    await page.locator('.end:visible').tap();
    await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(n);
  }
  await expect(find).toContainText('1/2');
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).tap();
  await expect(find).toContainText('1/2');
  expect(await page.evaluate(() => !!window.redline.stage.world.getObjectByName('winch-1'))).toBe(true);
  await page.setViewportSize({ width: 390, height: 660 });
  await find.tap();
  await settled(page);
  expect(await lost(page, '.find-winch')).toEqual([]);
});

test('at Union Market the volunteers bring pears, a coil of rope and a crew from the Nine Locks', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 395, height: 656 });
  await openStory(page, 'volunteers', tale(['grukka'], w => {
    w.end('open');
    w.tale.level = 9;
    for (const id of ['blue-ration', 'suds-pipe', 'green-library', 'city-roof', 'light-rail', 'pledge-kept', 'driver-lesson', 'pupil-student']) w.flag(id);
  }), 22, { reduceMotion: true });
  await reach(page, '[data-choice=public-roll]');
  await reach(page, '.marker:has-text("Fresh pears")');
  await reach(page, '[data-choice=grow-pear]');
  await reach(page, '.marker:has-text("Rescue gear")');
  await reach(page, '.marker:has-text("Call the Nine Locks")');
  await reach(page, '.dialogue:has-text("borrow the air") .next');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('team of nine');
  await page.setViewportSize({ width: 736, height: 390 });
  await reach(page, '.marker:has-text("Choose a crew")');
  await reach(page, '[data-choice=divers]');
  await expect(page.locator('.dialogue')).toContainText('storm drain');
  await reach(page, '.dialogue:has-text("sticky hands") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(['terms-public-roll', 'crew-divers', 'thirty-pears', 'kavi-rope', 'borrowed-air', 'thirty-names']));
});

test('Mila stops the school train until the last brake lights up, even across reloads', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 704, height: 850 });
  await openStory(page, 'driving', tale(['pip'], w => {
    w.end('open'); w.tale.level = 9;
    for (const id of ['crew-operators', 'pupil-print', 'sutter-with', 'thirty-pears', 'delivered-brannoch']) w.flag(id);
  }), 31);
  const board = () => page.evaluate(() => {
    const set = window.redline.stage.world;
    const x = (n: number) => {
      const car = set.getObjectByName('motor-' + n)!;
      return car.getWorldPosition(car.position.clone()).x;
    };
    return { lit: set.getObjectByName('last-brake')?.visible, red: x(1), green: x(2) };
  });
  await reach(page, '.dialogue:has-text("Yes, Amos") .next');
  await reach(page, '[data-choice=check-light]');
  await expect.poll(board).toEqual({ lit: false, red: 30, green: 18 });
  await reach(page, '[data-choice=wire]');
  await reach(page, '.dialogue:has-text("paper cup") .next');
  await expect(page.locator('.dialogue')).toContainText('thirty lights');
  expect((await board()).lit).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('thirty lights');
  await expect.poll(board).toEqual({ lit: true, red: 30, green: 18 });
  await reach(page, '.dialogue:has-text("Let it up easy") .next');
  await expect(page.locator('.dialogue')).toContainText('springs sing');
  await expect.poll(board).toEqual({ lit: true, red: 42, green: 30 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('springs sing');
  await expect.poll(board).toEqual({ lit: true, red: 42, green: 30 });
});

test('Low Fell on foot · recover a stamped find and lead the little chimneys home', async ({ page }) => {
  test.setTimeout(130_000);
  await page.setViewportSize({ width: 389, height: 646 });
  await openStory(page, 'low-fell', tale(['grukka'], w => {
    w.end('dean'); w.tale.level = 9; w.flag('kavi-rope');
  }), 45, { reduceMotion: true });
  await reach(page, '.dialogue:has-text("the vowels") .next');
  await reach(page, '.marker:has-text("Open mill chest")');
  await expect(page.locator('.dialogue')).toContainText('oiled silk');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('oiled silk');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('Nine silver');
  const first = await page.locator('.dialogue').textContent();
  expect(first).toContain('Stamp');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Nine silver');
  expect(await page.locator('.dialogue').textContent()).toBe(first);
  await reach(page, '.marker:has-text("Broken chimney pots")');
  await expect(page.locator('.dialogue')).toContainText('knitting needles', { timeout: 15_000 });
  await reach(page, '.marker:has-text("Check the wheel")');
  await expect(page.locator('.dialogue')).toContainText('a paddle', { timeout: 15_000 });
  await reach(page, '.marker:has-text("Reach the floodgate")');
  await reach(page, '.dialogue:has-text("Blue ironwork") .next');
  await expect(page.locator('[data-choice=sling]')).toBeVisible();
  await page.locator('[data-choice=nest]').tap();
  await reach(page, '.dialogue:has-text("gate rattles up") .next');
  await expect(page.locator('.dialogue')).toContainText('houses');
  await reach(page, '.dialogue:has-text("like a king") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('thimble');
  const t = (await saved(page)).tale;
  expect(t.pack?.filter(f => f.source === 'Mill chest')).toHaveLength(1);
  expect(t.flags).toEqual(expect.arrayContaining(['crabs-spared', 'mill-chest', 'mill-open', 'sela-home']));
});

test('the village common · the coat, crew, cart and last load stay where you put them', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 674 });
  await openStory(page, 'common', tale(['grukka'], w => {
    w.end('dark'); w.tale.level = 9;
    for (const id of ['crew-operators', 'thimble', 'selas-coat', 'last-driver', 'kavi-rope']) w.flag(id);
  }), 53, { reduceMotion: true });
  const green = () => page.evaluate(() => {
    const scene = window.redline.stage.world;
    return ['coat', 'cart', 'plates', 'seed', 'flock'].map(k => scene.getObjectByName('fell-' + k)?.visible);
  });
  await reach(page, '[data-choice=birth-ask]');
  await reach(page, '[data-choice=coat-mark]');
  await reach(page, '.marker:has-text("Three ewes")');
  await expect(page.locator('.dialogue')).toContainText('brass in their ears', { timeout: 15_000 });
  expect(await green()).toEqual([true, true, true, true, true]);
  await reach(page, '.marker:has-text("Glass negatives")');
  await expect(page.locator('.dialogue')).toContainText('weddings', { timeout: 15_000 });
  await page.setViewportSize({ width: 719, height: 390 });
  await reach(page, '.marker:has-text("Seed potatoes")');
  await expect(page.locator('.dialogue')).toContainText('Six kinds', { timeout: 15_000 });
  await reach(page, '.marker:has-text("Choose one load")');
  await reach(page, '[data-choice=cart-seed]');
  await expect(page.locator('[data-choice=try-flock]')).toBeVisible();
  expect(await green()).toEqual([true, false, false, false, true]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('[data-choice=sledge]')).toBeVisible();
  expect(await green()).toEqual([true, false, false, false, true]);
  await page.locator('[data-choice=chimney]').tap();
  await expect(page.locator('.dialogue')).toContainText('silver thimble');
  await reach(page, '.dialogue:has-text("a trot") .next');
  await expect(page.locator('.dialogue')).toContainText('clean plate');
  expect(await green()).toEqual([true, false, false, false, false]);
  await reach(page, '.dialogue:has-text("black sleeve") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining([
    'birth-ask', 'coat-mark', 'saw-flagman', 'hill-photo', 'rescued-seed', 'rescued-flock', 'rescued-plates',
  ]));
});

test('one bell at Mile Zero · a missed signal, the photograph and the all clear', async ({ page }) => {
  test.setTimeout(140_000);
  await page.setViewportSize({ width: 374, height: 638 });
  await openStory(page, 'mile-zero', tale(['maren'], w => {
    w.end('dean'); w.tale.level = 9;
    for (const id of ['pupil-student', 'tail-wire', 'saw-flagman', 'rescued-plates', 'hound-friend', 'delivered-maren']) w.flag(id);
  }), 57);
  const lights = () => page.evaluate(() => {
    const s = window.redline.stage.world;
    return ['zero-red', 'zero-green'].map(k => s.getObjectByName(k)?.visible);
  });
  await expect(page.locator('.dialogue')).toContainText('last car', { timeout: 20_000 });
  expect(await lights()).toEqual([false, true]);
  await reach(page, '[data-choice=reset]');
  expect(await lights()).toEqual([true, false]);
  await expect(page.locator('.dialogue')).toContainText('Only Mila');
  await reach(page, '[data-choice=acknowledge]:has-text("earpiece")');
  await reach(page, '.dialogue:has-text("Show me your feet") .next');
  await reach(page, '[data-choice=why-track]');
  await reach(page, '.dialogue:has-text("towards him") [data-choice=decoy-plate]');
  await expect(page.locator('.dialogue')).toContainText('out of the picture');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('out of the picture');
  expect(await lights()).toEqual([true, false]);
  await page.setViewportSize({ width: 740, height: 395 });
  await reach(page, '[data-choice=salt-cabin]');
  await reach(page, '.dialogue:has-text("little salute") .next');
  await expect(page.locator('.dialogue')).toContainText('red arm lifts', { timeout: 12_000 });
  expect(await lights()).toEqual([false, true]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('red arm lifts');
  expect(await lights()).toEqual([false, true]);
  await page.locator('.dialogue .next').tap();
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining(['heard-mila', 'clear-glass', 'salt-cabin', 'mile-clear']));
  expect((await saved(page)).tale.flags).not.toContain('answered-first');
});

test('at eleven past ten the classroom clock finally moves and the party reaches level ten', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 390, height: 670 });
  await openStory(page, 'eleven-past', tale([], w => {
    w.end('relieved'); w.tale.level = 9;
    for (const id of ['pupil-print', 'sutter-with', 'sutter-invited', 'parks-dog', 'salt-class', 'birth-ask', 'delivered-brannoch', 'terms-open-book']) w.flag(id);
  }), 45);
  await reach(page, '.dialogue:has-text("Give us the hat") .next');
  const boards = await page.evaluate(() => {
    const signs: boolean[] = [];
    window.redline.stage.world.traverse(o => { if (o.name === 'home-board') signs.push(o.visible); });
    return signs;
  });
  expect(boards).toEqual([true, true, true, true]);
  await reach(page, '[data-choice=out-blocks]');
  await reach(page, '.dialogue:has-text("You can speak now") .next');
  await reach(page, '.dialogue:has-text("got a name") .next');
  const clock = () => page.evaluate(() => {
    const stage = window.redline.stage;
    return { dog: stage.units.has('extra-shoe'), minute: stage.world.getObjectByName('school-minute')?.rotation.z };
  });
  expect(await clock()).toEqual({ dog: true, minute: -Math.PI / 3 });
  await page.setViewportSize({ width: 715, height: 390 });
  await reach(page, '.dialogue:has-text("expensive sound") .next');
  await expect(page.locator('.dialogue')).toContainText('Eleven minutes', { timeout: 12_000 });
  expect((await clock()).minute).toBeCloseTo(-11 * Math.PI / 30);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Eleven minutes');
  expect((await clock()).minute).toBeCloseTo(-11 * Math.PI / 30);
  expect((await clock()).dog).toBe(true);
  await reach(page, '[data-grow=you] [data-talent=through-service]');
  await page.locator('.growth .primary').tap();
  await expect.poll(async () => (await saved(page)).tale.level).toBe(10);
  const t = (await saved(page)).tale;
  expect(t.learned.you!.at(-1)).toBe('through-service');
  expect(t.flags).toEqual(expect.arrayContaining(['class-off', 'out-blocks', 'salt-witness', 'shoe-home', 'sutter-heard', 'eleven-past']));
  expect(t.ending).toBe('relieved');
});

test('Birdie can walk up to her dad and go through Number Six before the call for help', async ({ page }) => {
  test.setTimeout(170_000);
  await page.setViewportSize({ width: 390, height: 664 });
  await openStory(page, 'first-station', tale(['pip', 'maren', 'brannoch'], w => {
    w.end('forward'); w.tale.level = 10;
    for (const id of ['shoe-home', 'two-sylvies', 'city-flats', 'voice-home', 'post-here', 'salt-witness']) w.flag(id);
  }), 327);
  const cast = () => page.evaluate(() => {
    const s = window.redline.stage;
    const child = s.units.get('extra-driver')?.actor.root.position;
    return {
      family: ['driver', 'niles', 'sylvie', 'ada'].filter(who => s.units.has('extra-' + who)),
      child: child && [Math.round(child.x), Math.round(child.z)], open: s.world.getObjectByName('first-hinge')?.rotation.y,
      light: s.world.getObjectByName('first-alarm')?.visible,
    };
  });
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
  };
  await reach(page, '[data-choice=two-notes]');
  await expect(page.locator('.dialogue')).toContainText('two fingers', { timeout: 15_000 });
  const intro = await cast();
  expect(intro.family).toHaveLength(4);
  expect(intro.child).toEqual([13, 5]);
  await resume();
  await expect(page.locator('.dialogue')).toContainText('two fingers');
  expect(await cast()).toEqual(intro);
  await reach(page, '.dialogue:has-text("counts them") .next');
  await reach(page, '.dialogue:has-text("Of course.") .next');
  await reach(page, '.marker:has-text("Mila and her mum")');
  await expect(page.locator('.dialogue')).toContainText('bell disconnected', { timeout: 13_000 });
  await reach(page, '.marker:has-text("Nico and Shoe")');
  await expect(page.locator('.dialogue')).toContainText('dog when I was thirty', { timeout: 13_000 });
  await page.setViewportSize({ width: 740, height: 390 });
  await reach(page, '.marker:has-text("Miss Keene")');
  await expect(page.locator('.dialogue')).toContainText('library', { timeout: 13_000 });
  await reach(page, '.marker:has-text("Open Number Six")');
  await reach(page, '.dialogue:has-text("cat flap") .next');
  await expect(page.locator('.dialogue')).toContainText('our bus', { timeout: 12_000 });
  expect((await cast()).open).toBeCloseTo(-1.32);
  await resume();
  await expect(page.locator('.dialogue')).toContainText('our bus');
  expect((await cast()).open).toBeCloseTo(-1.32);
  await reach(page, '.marker:has-text("Answer the call")');
  await expect(page.locator('.dialogue')).toContainText('nine hundred people sign', { timeout: 15_000 });
  expect(await cast()).toMatchObject({ family: [], open: 0, light: true });
  await reach(page, '[data-choice=call-home]');
  await resume();
  await expect(page.locator('.dialogue')).toContainText('wish I was');
  expect(await cast()).toMatchObject({ family: [], open: 0, light: true });
  await reach(page, '.dialogue:has-text("on the wet side") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining([
    'told-mum', 'staying-late', 'spare-room', 'bells-home', 'esther-called', 'call-home',
  ]));
});

test('two of four lines take the river, including a detour to compare and a reload between handles', async ({ page }) => {
  test.setTimeout(160_000);
  await page.setViewportSize({ width: 390, height: 670 });
  await openStory(page, 'spillway-1', tale(['grukka'], w => {
    w.end('seated'); w.tale.level = 10;
    for (const id of ['esther-called', 'green-bench-gone', 'silver-tab', 'soup-witness', 'club-paid']) w.flag(id);
  }), 283);
  const opened = () => page.evaluate(() => {
    const s = window.redline.stage.world;
    return ['blue', 'green', 'orange', 'silver'].filter(k => s.getObjectByName('spillway-' + k)?.visible);
  });
  await reach(page, '.dialogue:has-text("connection") .next');
  await expect(page.locator('.marker:visible')).toHaveCount(4);
  await reach(page, '.marker:has-text("Blue ·")');
  await expect(page.locator('[data-choice=pipe-blue]')).toBeVisible({ timeout: 12_000 });
  await page.locator('[data-choice=compare]').tap();
  await reach(page, '.marker:has-text("Orange ·")');
  await expect(page.locator('[data-choice=pipe-orange]')).toBeVisible({ timeout: 12_000 });
  await page.locator('[data-choice=compare]').tap();
  await reach(page, '.marker:has-text("Green ·")');
  await reach(page, '[data-choice=pipe-green]');
  await reach(page, '.marker:has-text("Bench · Timetable")');
  await expect(page.locator('.dialogue')).toContainText('ball field', { timeout: 12_000 });
  await reach(page, '.marker:has-text("Car radio")');
  await expect(page.locator('.dialogue')).toContainText('traffic report', { timeout: 12_000 });
  await reach(page, '.marker:has-text("Water the pear")');
  await expect(page.locator('.dialogue')).toContainText('hydrant', { timeout: 12_000 });
  await reach(page, '.marker:has-text("Set the lights")');
  await reach(page, '[data-choice=ball-field]');
  await reach(page, '.dialogue:has-text("running under") .next');
  await expect(page.locator('.dialogue')).toContainText('marked it with a pencil', { timeout: 15_000 });
  expect(await opened()).toEqual(['green']);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('seat of my chair');
  expect(await opened()).toEqual(['green']);
  await page.setViewportSize({ width: 718, height: 392 });
  await reach(page, '.dialogue:has-text("different line") .next');
  await expect(page.locator('.marker:visible')).toHaveCount(3);
  await expect(page.locator('.marker:has-text("Green ·")')).toHaveCount(0);
  await reach(page, '.marker:has-text("Silver ·")');
  await reach(page, '[data-choice=pipe-silver]');
  await reach(page, '[data-choice=deed-hour]');
  await reach(page, '.dialogue:has-text("Both handles") .next');
  expect(await opened()).toEqual(['green', 'silver']);
  await reach(page, '.dialogue:has-text("Take this headset") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toEqual(expect.arrayContaining([
    'drained', 'tree-ball', 'root-bridge', 'joe-home', 'glass-key', 'spillway-green', 'spillway-silver',
  ]));
});

for (const [line, method, kept] of [
  ['blue', 'chain-mid', true], ['green', 'through-wheel', false],
  ['orange', 'bleed', true], ['silver', 'both', false],
] as const) {
  test('The Other Cup · ' + line + ' leaves a crossing and a caller after a reload', async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 390, height: 688 });
    await openStory(page, 'signal-box', tale(['grukka', 'pip', 'brannoch'], w => {
      w.end(line === 'silver' ? 'relieved' : 'forward'); w.tale.level = 10;
      for (const f of ['esther-called', 'drained', 'voice-home', 'spillway-' + line, line === 'green' ? 'spillway-silver' : 'spillway-green']) w.flag(f);
    }), 187);
    const view = () => page.evaluate(line => {
      const { world, units } = window.redline.stage;
      return { hatch: world.getObjectByName('lock-gate')!.position.y, path: world.getObjectByName('lock-' + line)?.visible,
        esther: units.has('extra-esther'), width: (world.getObjectByName('water') as Mesh<PlaneGeometry>).geometry.parameters.width };
    }, line);
    await expect(page.locator('.dialogue')).toContainText('footway', { timeout: 15_000 });
    expect(await view()).toEqual({ hatch: 0, esther: true, width: 44, path: undefined });
    await reach(page, '[data-choice=cross-' + line + ']');
    await reach(page, '[data-choice=' + method + ']');
    await reach(page, '.dialogue:has-text("gate settles") .next');
    await expect(page.locator('.marker:visible')).toHaveCount(3);
    expect(await view()).toMatchObject({ hatch: -4.5, path: true, esther: true });
    if (line === 'blue') {
      await reach(page, '.marker:has-text("Open signal chest")');
      await reach(page, '.dialogue:has-text("peppermint") .next');
      await expect(page.locator('.dialogue')).toContainText('NIGHT CREW');
      await reach(page, '.marker:has-text("Trace the wire")');
      await expect(page.locator('.dialogue')).toContainText('little bulbs', { timeout: 12_000 });
    }
    await page.setViewportSize({ width: 741, height: 390 });
    await reach(page, '.marker:has-text("Esther Lane")');
    await expect(page.locator('.dialogue')).toContainText('Tea?', { timeout: 15_000 });
    await reach(page, '[data-choice=' + (kept ? 'seats' : 'practice') + ']');
    await reach(page, '[data-choice=listen]');
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('hum runs', { timeout: 12_000 });
    expect(await view()).toMatchObject({ hatch: -4.5, path: true, esther: true });
    await reach(page, '[data-choice=' + (kept ? 'ada-name' : 'thanks-hand') + ']');
    await reach(page, '.dialogue:has-text("EMERGENCY TELEPHONE") .next');
    const snapshot = (await saved(page)).tale;
    expect(snapshot.flags).toEqual(expect.arrayContaining(['answer-listen', kept ? 'free-hand' : 'hand-help', 'cross-' + line]));
    if (line === 'blue') {
      expect(snapshot.flags).toContain('wet-wire');
      expect(snapshot.pack?.filter(f => f.source === 'Signal chest')).toHaveLength(1);
    }
  });
}

test('carry a cable across the board, resume on a narrow screen and plug in by touch', async ({ page }) => {
  test.setTimeout(160_000);
  await page.setViewportSize({ width: 704, height: 850 });
  await enter(page);
  await page.locator('[data-goal=relay]').tap();
  await page.getByRole('button', { name: 'Fight', exact: true }).tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.lesson')).toContainText('Run the cable');
  await page.getByRole('button', { name: 'Got it' }).tap();
  const find = page.locator('.find-cable');
  await expect(find).toHaveText('Find cable');
  await find.tap();
  await settled(page);
  const gear = page.getByRole('tab', { name: 'Gear' });
  let resumed = false;
  for (let n = 0; n < 38; n++) {
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 20_000 });
    const turn = await page.evaluate(() => {
      const b = window.redline.battle!, e = b.e, c = e.active!, relay = e.relay!;
      const site = relay.holder ? relay.socket : relay.plug;
      const gap = (p: { x: number; y: number }) => Math.hypot(site.x - p.x, site.y - p.y);
      const handle = relay.action(e, c);
      const can = c.turn.actions && !handle.blocked && (!relay.holder || c === relay.holder || gap(c.pos) < gap(relay.holder.pos));
      const run = !relay.holder || relay.holder === c;
      const feet = run && c.turn.actions > 0 && !can ? [...e.walks(c, e.speed(c)).values()].filter(w => w.cost > 0).map(w => w.path.at(-1)!).sort((a, b) => gap(a) - gap(b))[0] : undefined;
      return { id: can ? handle.id : undefined, step: feet && gap(feet) < gap(c.pos) ? feet : undefined, moves: b.line.answers.length };
    });
    if (turn.id) {
      await gear.tap();
      await page.locator('[data-action=' + turn.id + ']').tap();
      if (turn.id === 'plug-in') break;
    } else if (turn.step) {
      await page.getByRole('tab', { name: 'Move' }).tap();
      await page.locator('[data-action=stride]').tap();
      await settled(page, turn.step);
      const at = await page.evaluate(p => window.redline.stage.screenOf(p), turn.step);
      await page.touchscreen.tap(at.x, at.y);
      await page.locator('.tip .go').tap({ timeout: 5000 });
    } else await page.locator('.end:visible').tap();
    await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length ?? 0)).toBeGreaterThan(turn.moves);
    if (!resumed && turn.id === 'take-cable') {
      await expect(find).toHaveText('Find socket');
      const holder = () => page.evaluate(() => window.redline.battle!.e.relay!.holder?.id);
      const before = await holder();
      expect(before).toBeTruthy();
      await page.reload();
      await page.getByRole('button', { name: /^Back to the fight/ }).tap();
      await expect(find).toHaveText('Find socket', { timeout: 15_000 });
      expect(await holder()).toBe(before);
      await page.setViewportSize({ width: 390, height: 660 });
      await find.tap();
      await settled(page);
      expect(await lost(page, '.goal')).toEqual([]);
      resumed = true;
    }
  }
  expect(resumed).toBe(true);
  await expect(page.locator('.modal')).toContainText('line is live', { timeout: 15_000 });
});

test('Keep Talking · use the crank on a phone, resume and see Esther walk out', async ({ page }) => {
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 390, height: 688 });
  await openStory(page, 'keep-talking', tale([], w => {
    w.end('open'); w.tale.level = 10;
    for (const f of ['cross-green', 'free-hand', 'lock-open', 'em-called', 'signal-chest', 'answer-listen']) w.flag(f);
  }), 191);
  await reach(page, '[data-choice=em-ask]');
  await reach(page, '[data-choice=listen-eels]');
  await reach(page, '[data-choice=ring-crank]');
  await expect(page.locator('.dialogue')).toContainText('crank fits');
  await page.setViewportSize({ width: 750, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('crank fits', { timeout: 15_000 });
  const stage = () => page.evaluate(() => {
    const { world, units } = window.redline.stage;
    return { wire: world.getObjectByName('lock-wire')?.visible, live: !!world.getObjectByName('lock-live')?.visible,
        path: world.getObjectByName('lock-green')?.visible, at: units.get('extra-esther')?.actor.root.position.x, eel: units.has('foe-0') };
  });
  expect(await stage()).toEqual({ wire: true, live: false, path: true, at: 33, eel: true });
  await reach(page, '.dialogue:has-text("front row") .next');
  expect(await stage()).toEqual({ wire: false, live: true, path: true, at: 15, eel: false });
  await reach(page, '.dialogue:has-text("scrape of a chair") .next');
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['em-ask', 'ring-crank', 'led-eels', 'connected-em']));
});

test('Long Distance · Em and both calls stay visible across a fold and a reload', async ({ page }) => {
  test.setTimeout(140_000);
  await page.setViewportSize({ width: 390, height: 688 });
  await openStory(page, 'long-distance', tale(['grukka', 'maren', 'pip'], w => {
    w.end('dark'); w.tale.level = 10; w.bury('denise');
    for (const f of ['em-called', 'esther-out', 'lock-open', 'spillway-blue', 'spillway-orange', 'cross-blue', 'bag-waiting', 'kept-trace', 'em-ask']) w.flag(f);
  }), 193);
  await reach(page, '.dialogue:has-text("I got the whistle") .next');
  const view = () => page.evaluate(() => {
    const { world, units } = window.redline.stage;
    const em = units.get('extra-em')?.actor.root;
    return { scarf: !!em?.getObjectByName('red-scarf'), dial: !!world.getObjectByName('number-wheel'),
      home: world.getObjectByName('distance-home')?.visible, platform: world.getObjectByName('distance-platform')?.visible };
  });
  expect(await view()).toEqual({ scarf: true, dial: true, home: false, platform: false });
  await reach(page, '[data-choice=em-glass]');
  await reach(page, '.dialogue:has-text("Look at the wire going") .next');
  await expect(page.locator('.marker:visible')).toHaveCount(3);
  await reach(page, '.marker:has-text("A child’s voice")');
  await reach(page, '[data-choice=call-luz]');
  await reach(page, '.marker:has-text("Platform on hold")');
  await expect(page.locator('.dialogue')).toContainText('on hold', { timeout: 15_000 });
  await reach(page, '.dialogue:has-text("Joan Bird") .next');
  await reach(page, '[data-choice=line-proof]');
  await page.setViewportSize({ width: 760, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('pockets', { timeout: 15_000 });
  expect(await view()).toEqual({ scarf: true, dial: true, home: true, platform: false });
  await reach(page, '.marker:has-text("Em")');
  await expect(page.locator('.dialogue')).toContainText('Twins', { timeout: 15_000 });
  expect(await view()).toEqual({ scarf: true, dial: true, home: true, platform: true });
  await reach(page, '[data-choice=twin-line]');
  await reach(page, '.dialogue:has-text("Extension zero") .next');
  await expect(page.locator('.dialogue')).toContainText('dial comes free');
  const t = (await saved(page)).tale;
  expect(t.flags).toEqual(expect.arrayContaining(['ride-orange', 'saw-em', 'heard-red', 'heard-blue', 'bag-returned', 'bag-home', 'twin-line']));
  expect(t.flags).not.toContain('bag-waiting');
});

test('Please Hold · return a shock, reload, then move out of the next recording', async ({ page }) => {
  test.setTimeout(110_000);
  await page.setViewportSize({ width: 404, height: 730 });
  await openStory(page, 'receiver', tale(['grukka', 'maren', 'pip'], w => {
    w.end('open'); w.tale.level = 10;
    for (const f of ['saw-em', 'heard-red', 'em-cut', 'called-zero']) w.flag(f);
  }), 84, { reduceMotion: true, challenge: 'easy' });
  await reach(page, '.dialogue:has-text("Your call is important") .next');
  await expect(page.locator('.dialogue')).toContainText('each word');
  await reach(page, '[data-choice=cut-first]');
  await reach(page, '.dialogue:has-text("first Return call") .next');
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.lesson')).toContainText('Return call');
  const record = () => page.evaluate(() => {
    const { stage, battle } = window.redline, e = battle!.e;
    return { round: e.round, hp: e.get('foe-0').hp, visible: stage.recorded.root.visible,
      cells: e.playback.marks.length, danger: e.playback.danger(e.active!), blind: stage.world.getObjectByName('telephone-blind')?.visible,
      model: !!stage.units.get('foe-0')?.actor.root.getObjectByName('take-up-1'), actions: e.active!.turn.actions };
  });
  const first = await record();
  expect(first).toMatchObject({ round: 1, danger: true, actions: 3, cells: 4, visible: true, blind: true, model: true });
  await page.getByRole('button', { name: 'Got it' }).tap();
  await page.locator('.line .foe button', { hasText: 'Receiver' }).tap();
  await expect(page.locator('.dossier')).toContainText('marks spread into crosses');
  await expect(page.locator('.dossier')).toContainText('free in round one');
  await page.locator('.dossier [data-back]').tap();
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action=return-call]').tap();
  await expect.poll(record).toMatchObject({ cells: 3, actions: 3, danger: false });
  await expect.poll(async () => (await record()).hp).toBeLessThan(first.hp);
  await expect(page.locator('.end:visible')).toBeVisible();
  const savedTurn = await record();
  await page.setViewportSize({ width: 750, height: 390 });
  await page.reload();
  await page.getByRole('button', { name: /^(Continue|Back to the fight)/ }).first().tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 30_000 });
  expect(await record()).toEqual(savedTurn);
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await expect(page.locator('[data-action=return-call]')).toHaveAttribute('aria-disabled', 'true');
  await page.locator('.end:visible').tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 20_000 });
  await expect.poll(record).toMatchObject({ danger: true });
  const step = await page.evaluate(() => {
    const e = window.redline.battle!.e, c = e.active!;
    return [...e.walks(c, e.speed(c)).values()].find(w => !e.playback.danger(c, w.path.at(-1)))!.path.at(-1)!;
  });
  await page.getByRole('tab', { name: 'Move' }).tap();
  await page.locator('[data-action=stride]').tap();
  await settled(page, step);
  const spot = await page.evaluate(p => window.redline.stage.screenOf(p), step);
  await page.touchscreen.tap(spot.x, spot.y);
  await page.locator('.tip .go').tap({ timeout: 5000 });
  await expect.poll(record).toMatchObject({ danger: false });
});

for (const twins of [true, false]) test('Please Hold · ' + (twins ? 'two voices on the line' : 'answer Em in person'), async ({ page }) => {
  await page.setViewportSize(twins ? { width: 390, height: 748 } : { width: 748, height: 390 });
  await openStory(page, 'receiver', tale([], w => {
    w.end('open'); w.tale.level = 10;
    w.flag('saw-em'); w.flag('called-zero');
    if (twins) w.flag('heard-blue');
  }), 84, { reduceMotion: true });
  await reach(page, '[data-choice=ask-message]');
  await reach(page, '[data-choice=say-sorry]');
  await reach(page, twins ? '[data-choice=twin-rule]' : '[data-choice=call-back]');
  await reach(page, twins ? '[data-choice=lost-wood]' : '[data-choice=answer-own]');
  await reach(page, '.dialogue:has-text("It ends in three") .next');
  await expect(page.locator('.dialogue')).toContainText('little door');
  expect(await page.evaluate(() => {
    const { stage, battle } = window.redline;
    return [!!battle, stage.units.has('foe-0'), stage.units.has('extra-em')];
  })).toEqual([false, false, true]);
  const flags = (await saved(page)).tale.flags;
  expect(flags).toEqual(expect.arrayContaining(['quiet-line', 'say-sorry', twins ? 'proved-two' : 'em-dialled']));
  expect(flags).not.toContain('cut-tape');
});

for (const link of ['calls', 'post', 'radio'] as const) test('The Evening Hour · ' + link + ' across the glass', async ({ page }) => {
  test.setTimeout(95_000);
  await page.setViewportSize(link === 'calls' ? { width: 748, height: 390 } : { width: 400, height: 734 });
  await openStory(page, 'evening-hour', tale(['pip', 'ilyrene', 'maren'], w => {
    w.end('seated'); w.tale.level = 10; w.earn(10);
    for (const f of ['em-out', 'saw-em', 'bag-waiting', 'city-divide', 'sack-letters', link === 'calls' ? 'answer-later' : 'answer-listen']) w.flag(f);
    if (link === 'radio') w.bury('denise');
  }), 75, { reduceMotion: true });
  const shoes = link === 'calls' ? 'find-boot' : link === 'post' ? 'swap-boot' : 'new-boots';
  await reach(page, '[data-choice=' + shoes + ']');
  if (link === 'post') {
    await reach(page, '.marker:has-text("Alba and Kavi")');
    await expect(page.locator('.dialogue')).toContainText('Bees');
    await reach(page, '.marker:has-text("Joe’s offer")');
    await reach(page, '[data-choice=joe-wages]');
    await reach(page, '.marker:has-text("Lost Property")');
    await reach(page, '[data-choice=deliver-bag]');
  }
  await reach(page, '.marker:has-text("blue phone")');
  if (link === 'calls') await reach(page, '[data-choice=esther-pass]');
  await reach(page, '.dialogue:has-text("sound of somebody") .next');
  await expect(page.locator('.dialogue')).toContainText(link === 'radio' ? 'Joan Bird' : 'Denise Okafor');
  await reach(page, '[data-choice=' + link + ']');
  const view = () => page.evaluate(() => {
    const { stage } = window.redline;
    return ['calls', 'post', 'radio'].filter(l => stage.world.getObjectByName('service-' + l)?.visible);
  });
  if (link === 'calls') await reach(page, '.dialogue:has-text("hang up round") .next');
  expect(await page.evaluate(() => !!window.redline.stage.units.get('extra-em')?.actor.root.getObjectByName('green-boot'))).toBe(link === 'radio');
  const hint = link === 'radio' ? 'Radio Plover' : link === 'calls' ? 'white apron' : 'draws a fish';
  await expect(page.locator('.dialogue')).toContainText(hint);
  await expect.poll(view).toEqual([link]);
  if (link === 'calls') {
    const caller = await page.evaluate(() => {
      const p = window.redline.stage.units.get('extra-apples')!.actor.root.position;
      return [p.x, p.z];
    });
    expect(caller).toEqual([5, 13]);
  }
  if (link === 'post') {
    await page.setViewportSize({ width: 772, height: 390 });
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText(hint, { timeout: 15_000 });
    expect(await view()).toEqual([link]);
  }
  await reach(page, '.dialogue:has-text("tomorrow evening") .next');
  await expect(page.locator('.dialogue')).toContainText('BRING EM');
  const flags = (await saved(page)).tale.flags;
  expect(flags).toEqual(expect.arrayContaining([shoes, 'wire-' + link, 'esther-answered']));
  if (link === 'post') expect(flags).toEqual(expect.arrayContaining(['street-news', 'joe-offer', 'deliver-bag', 'luz-news']));
});

test('Nine Today · ring toss, a family photograph, then two birthdays with nine candles', async ({ page }) => {
  test.setTimeout(135_000);
  await page.setViewportSize({ width: 404, height: 740 });
  await openStory(page, 'birthday', tale(['maren', 'brannoch', 'grukka'], w => {
    w.end('nonstop'); w.tale.level = 10;
    for (const f of ['hill-loaded', 'rescued-plates', 'city-divide', 'em-out', 'new-boots', 'deliver-bag', 'tree-ball', 'day-off', 'mall-photo', 'photo-maren', 'photo-names', 'ada-pear', 'shoe-home']) w.flag(f);
  }), 301, { reduceMotion: true });
  const line = page.locator('.dialogue:visible');
  const field = () => page.evaluate(() => {
    const { stage } = window.redline;
    const shown = (name: string) => !!stage.world.getObjectByName(name)?.visible;
    const ring = (name: string) => {
      const item = stage.world.getObjectByName('quoit-' + name);
      return item?.visible ? item.position.x : null;
    };
    return { lights: (shown('birthday-eight') ? 8 : 0) + (shown('birthday-one') ? 1 : 0),
      rings: ['ada', 'first', 'last'].map(ring), pear: shown('birthday-pear'), boots: shown('green-boot') };
  });
  const reload = async (words: string) => {
    const before = await field();
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(line).toContainText(words, { timeout: 15_000 });
    expect(await field()).toEqual(before);
  };
  await expect(line).toContainText('ball field', { timeout: 15_000 });
  expect(await field()).toEqual({ lights: 9, rings: [null, null, null], pear: true, boots: true });
  await reach(page, '[data-choice=sit-ten]');
  await reach(page, '.marker:has-text("ring toss")');
  await reach(page, '[data-choice=peg-2]');
  await expect(line).toContainText('flags');
  await line.locator('.next').tap();
  await expect(line).toContainText('Last throw');
  expect((await field()).rings).toEqual([2, 0, null]);
  await reload('Last throw');
  await expect(page.locator('[data-choice=peg-2]')).toHaveCount(0);
  await page.locator('[data-choice=peg-3]').tap();
  await expect(line).toContainText('clean three');
  expect((await field()).rings).toEqual([2, 0, 2]);
  await reach(page, '.marker:has-text("Nico and Shoe")');
  await expect(line).toContainText('won’t fetch');
  await reach(page, '.marker:has-text("Give Sylvie")');
  await expect(line).toContainText('luggage');
  await reach(page, '.marker:has-text("Photograph")');
  await reach(page, '[data-choice=em-left]');
  await reach(page, '.dialogue:has-text("Look at my nose") .next');
  await expect(line).toContainText('pairs of eyes');
  await expect.poll(() => readableInsert(page, 'ball-photograph')).toBe(true);
  await reload('pairs of eyes');
  await expect.poll(() => readableInsert(page, 'ball-photograph')).toBe(true);
  await reach(page, '.marker:has-text("candles")');
  await expect(line).toContainText('Nine candles');
  expect(await page.evaluate(() => window.redline.heroes.some(c => {
    const actor = window.redline.stage.units.get(c.id)!.actor;
    return [actor.grip('main'), actor.grip('off')].some(grip => grip?.children.some(p => p.userData.gear && p.visible));
  }))).toBe(false);
  await page.locator('.open-pack').tap();
  await expect(page.locator('.souvenir').filter({ hasText: 'Orange ribbon' })).toHaveCount(1);
  const photos = page.locator('.souvenir[data-icon=photo]');
  await expect(photos).toHaveCount(2);
  for (const [title, where] of [['Ada’s birthday', 'birthday'], ['June’s photograph', 'pool']] as const) {
    const card = photos.filter({ hasText: title });
    await expect(card.locator('canvas')).toHaveAttribute('data-location', where);
    await card.locator('.turn-photo').tap();
    await expect(card.locator('canvas')).toHaveAttribute('data-side', 'back');
    await card.locator('.turn-photo').tap();
    await expect(card.locator('canvas')).toHaveAttribute('data-location', where);
  }
  await expect(page.locator('.souvenir').filter({ hasText: 'list from Low Fell' }).locator('canvas')).toHaveCount(0);
  await page.locator('.pack [data-back]').tap();
  await reach(page, '[data-choice=cake-stem]');
  await reach(page, '.dialogue:has-text("last car goes by") .next');
  await expect(line).toContainText('One flame');
  expect((await field()).lights).toBe(1);
  await page.setViewportSize({ width: 748, height: 390 });
  await reload('One flame');
  await reach(page, '.dialogue:has-text("You missed yours") .next');
  await expect(line).toContainText('So is her aunt');
  expect((await field()).lights).toBe(0);
  await reload('So is her aunt');
  await line.locator('.next').tap();
  await expect(line).toContainText('my birthday');
  const t = (await saved(page)).tale;
  expect(['em-left', 'ball-photo', 'played-rings', 'won-ribbon', 'rings-5', 'bag-home', 'cake-stem', 'party-nico', 'hour-paid'].filter(f => !t.flags.includes(f))).toEqual([]);
});

test('Nine Today · read the flags with Grukka and share the prize in a tie', async ({ page }) => {
  test.setTimeout(85_000);
  await page.setViewportSize({ width: 744, height: 384 });
  await openStory(page, 'birthday', tale(['grukka'], w => {
    w.end('open'); w.tale.level = 10;
    for (const f of ['city-flats', 'water-shift', 'stop-lift-type', 'dry-park', 'deliver-bag']) w.flag(f);
  }), 476, { reduceMotion: false, pace: 4 });
  const line = page.locator('.dialogue:visible');
  await reach(page, '[data-choice=birthday-type]');
  await reach(page, '.marker:has-text("ring toss")');
  await reach(page, '[data-choice=peg-wind]');
  await expect(line).toContainText('Watch the flags');
  await line.locator('.next').tap();
  await expect(page.locator('[data-choice=peg-3]')).toContainText('know the wind');
  await page.locator('[data-choice=peg-1]').tap();
  await reach(page, '[data-choice=peg-2]');
  await reach(page, '.dialogue:has-text("Dead heat") .next');
  await expect(line).toContainText('lap of the diamond');
  await reach(page, '.marker:has-text("candles")');
  await expect(line).toContainText('hand Sylvie the bag');
  await reach(page, '[data-choice=cake-stay]');
  await reach(page, '.dialogue:has-text("One flame") .next');
  const t = (await saved(page)).tale;
  expect(t.flags).toEqual(expect.arrayContaining(['party-sylvie', 'bag-home', 'pump-done', 'shared-ribbon', 'rings-3', 'read-wind']));
  expect(await page.evaluate(() => {
    const g = window.redline.stage.world;
    return ['quoit-first', 'quoit-last', 'birthday-pear'].map(id => g.getObjectByName(id)?.position.x ?? null);
  })).toEqual([-2, 0, null]);
});

test('A Year from Yesterday · all six friends sign, a lost love starts again and Em keeps the list', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const friends = ['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'] as const;
  await openStory(page, 'saturday', tale([...friends], w => {
    w.end('forward');
    w.tale.level = 10;
    w.heart('pip', 'together');
    for (const f of ['nine-today', 'carry-maren', 'delivered-maren', 'carry-ilyrene', 'margin-boats']) w.flag(f);
  }), 5, { reduceMotion: true });
  const line = page.locator('.dialogue');
  await reach(page, '.marker:has-text("Sit with Em")');
  await expect(line).toContainText('drawing on the hearth');
  await reach(page, '.dialogue:has-text("little boat") .next');
  for (const [m, text] of [
    ['Maren', 'both feet'], ['Brannoch', 'fine price'], ['Grukka', 'tracks'], ['Pip', 'strongbox'], ['Fizzwick', 'audience'], ['Ilyrene', 'round to at school'],
  ]) {
    await reach(page, '.marker:has-text("' + m + '")');
    await expect(line).toContainText(text!);
    expect(await page.evaluate(ids => ids.filter(id => !window.redline.stage.units.get(id)?.actor.root.visible), [...friends, 'extra-em'])).toEqual([]);
    if (m === 'Pip') {
      await reach(page, '[data-choice=early-pip]');
      await expect(line).toContainText('receipt');
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(line).toContainText('receipt');
    }
  }
  await reach(page, '.marker:has-text("Sign and leave")');
  await reach(page, '[data-choice=bring-flame]');
  await expect(line).toContainText('wanted to be one');
  await reach(page, '.dialogue:has-text("ANYBODY WHO CAN GET HERE") .next');
  await expect(line).toContainText('round window');
  const flags = (await saved(page)).tale.flags;
  expect(flags).toEqual(expect.arrayContaining(['early-pip', 'settled-ilyrene', 'em-signed', 'bring-flame', ...friends.map(m => 'supper-' + m)]));
  expect(flags).not.toContain('settled-maren');
});

test('the Siding leaves an empty place for the person who took your seat', async ({ page }) => {
  await page.setViewportSize({ width: 690, height: 580 });
  await openStory(page, 'saturday', tale([], w => {
    w.end('exchange');
    w.tale.level = 10;
    w.flag('exchanged-grukka');
    w.bond('grukka').standing = 'dead';
    w.bond('maren').standing = 'gone';
  }), 6, { reduceMotion: true });
  await reach(page, '.marker:has-text("Sit with Em")');
  await expect(page.locator('.dialogue')).toContainText('Grukka took your seat');
  expect(await page.evaluate(() => [...window.redline.stage.units.keys()])).toEqual(['you', 'extra-em']);
  await reach(page, '[data-choice=supper-toast]');
  await expect(page.locator('.dialogue')).toContainText('bit that made you laugh');
  await reach(page, '.marker:has-text("Sign and leave")');
  await reach(page, '[data-choice=send-word]');
  await reach(page, '.dialogue:has-text("ANYBODY WHO CAN GET HERE") .next');
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['supper-toast', 'send-word']));
});

for (const [present, contact, link] of [
  ['lantern', 'em-family', 'calls'], ['directory', 'em-local', 'radio'], ['quilt', 'em-friends', 'post'],
] as const) test('The Night Porter · ' + present + ' in Em’s room and ' + link + ' at the market', async ({ page }) => {
  await page.setViewportSize(link === 'radio' ? { width: 750, height: 396 } : { width: 390, height: 675 });
  await openStory(page, 'clock-room', tale(['brannoch', 'grukka'], w => {
    w.end('open'); w.tale.level = 10;
    for (const f of ['wire-' + link, 'em-out', 'lock-open', 'joe-offer', 'birthday-list', 'new-boots']) w.flag(f);
    if (link === 'radio') w.bury('denise');
  }), 13, { reduceMotion: true });
  const line = page.locator('.dialogue'), shown = () => page.evaluate(() => {
    const { stage } = window.redline;
    return ['loft-lantern', 'loft-directory', 'loft-quilt', 'service-calls', 'service-radio', 'service-post'].filter(id => stage.world.getObjectByName(id)?.visible);
  });
  await expect(line).toContainText('NIGHT PORTER');
  await expect.poll(shown).toEqual([]);
  await reach(page, '[data-choice=' + present + ']');
  await expect.poll(shown).toEqual(['loft-' + present]);
  expect(await page.evaluate(() => ['you', 'extra-em'].map(id => {
    const v = window.redline.stage.units.get(id)!.actor.root.position;
    return [v.x, v.z];
  }))).toEqual([[11, 7], [13, 5]]);
  if (link === 'post') {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(line).toContainText('bakery');
    await expect.poll(shown).toEqual(['loft-quilt']);
  }
  await reach(page, '[data-choice=' + contact + ']');
  await reach(page, '.dialogue:has-text("doing the insides") .next');
  await expect.poll(shown).toEqual(['service-' + link]);
  await expect.poll(() => page.evaluate(() => ['extra-em', 'extra-luz'].every(id => window.redline.stage.units.get(id)?.actor.root.visible))).toBe(true);
  if (link !== 'post') {
    await reach(page, '.dialogue:has-text("' + (link === 'radio' ? 'Joan Bird' : 'Denise Okafor') + '") .next');
  }
  await reach(page, '.dialogue:has-text("last digit") .next');
  await expect(line).toContainText('go up and get it');
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['em-home', 'loft-' + present, contact]));
});

for (const ending of ['dark', 'terminus', 'relieved'] as const) test('crossing the glass after ' + ending + ' leaves a reflection by the phone', async ({ page }) => {
  await page.setViewportSize(ending === 'dark' ? { width: 405, height: 705 } : { width: 890, height: 610 });
  await openStory(page, 'other-side', tale(['fizzwick'], w => {
    w.end(ending); w.tale.level = 4;
    if (ending === 'dark') w.bury('denise');
  }), 6, { reduceMotion: true });
  const crossing = () => page.evaluate(() => {
    const { world, units } = window.redline.stage;
    return [world.getObjectByName('train-cars')?.visible, world.getObjectByName('other-platform')?.visible,
      units.get('extra-reflection')?.actor.root.visible ?? false];
  });
  await expect(page.locator('.dialogue')).toContainText('Three weeks later');
  expect(await crossing()).toEqual([ending === 'relieved', true, false]);
  await reach(page, '[data-choice=platform]');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText(ending === 'relieved' ? 'in front of the train' : 'tracks are empty');
  expect(await crossing()).toEqual([ending === 'relieved', true, true]);
  if (ending === 'terminus') {
    await page.reload();
    await page.getByRole('button', { name: /^Continue/ }).tap();
    await expect(page.locator('.dialogue')).toContainText('tracks are empty');
    expect(await crossing()).toEqual([false, true, true]);
  }
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('reflection stays');
  await expect.poll(() => page.evaluate(() => {
    const { stage } = window.redline;
    const echo = stage.units.get('extra-reflection')!.actor;
    const receiver = stage.world.getObjectByName('blue-receiver')!, hand = echo.grip('main')!;
    const held = receiver.getWorldPosition(receiver.position.clone());
    const point = stage.project(held.clone());
    return held.distanceTo(hand.getWorldPosition(hand.position.clone())) < 0.23 &&
      document.elementFromPoint(point.x, point.y)?.tagName === 'CANVAS';
  })).toBe(true);
  await reach(page, '[data-choice=pear]');
  await expect(page.locator('.dialogue')).toContainText('she offers you the stem');
  expect(await crossing()).toEqual([ending === 'relieved', true, true]);
  if (ending === 'terminus') expect((await saved(page)).tale.flags).toContain('last-note-alone');
});

for (const end of Object.keys(LAST_STOPS) as End[]) for (const [i, way] of LAST_STOPS[end].ways.entries()) {
  test('The Way Back · ' + end + ' · ' + way.title, async ({ page }) => {
    test.setTimeout(80_000);
    const note = i === 1;
    const signed = end === 'seated' || end === 'open' || end === 'dark';
    await page.setViewportSize(note ? { width: 750, height: 390 } : { width: 370, height: 643 });
    await openStory(page, 'home-service', tale(['pip', 'brannoch'], w => {
      w.tale.level = 10;
      w.end(end);
      if (end === 'nonstop' || end === 'exchange' || (end === 'relieved' && note)) w.board(18);
      if (end === 'exchange') { w.flag('exchanged-grukka'); w.bury('grukka'); w.bond('grukka').standing = 'dead'; }
      if (end === 'terminus') w.flag(note ? 'last-note-pip' : 'last-note-alone');
      if (end === 'dark') w.bury('denise');
      if (end === 'nonstop' || end === 'dean') w.flag('sela-home');
      else { w.flag('selas-coat'); w.flag(note ? 'coat-mark' : 'coat-aboard'); }
      if (signed) w.flag('em-signed');
      if (note && end === 'open') w.flag('early-pip');
      for (const f of ['city-roof', 'em-home', 'wire-radio', 'loft-quilt', 'em-family', 'birthday-list', 'bring-recipe', 'cooked-pies',
        'yellow-gloves', 'kept-trace', note ? 'pupil-mother' : 'pupil-student']) w.flag(f);
    }), 75, { reduceMotion: end !== 'seated' || note });
    const line = page.locator('.dialogue');
    const part = (id: string) => page.evaluate(id => window.redline.stage.world.getObjectByName(id)?.visible, id);
    await reach(page, note ? '[data-choice=stay-minute]' : '[data-choice=send-sign]');
    await reach(page, '.dialogue:has-text("ADULTS ONLY") .next');
    await reach(page, '.dialogue:has-text("same pane of glass") .next');
    const choice = page.locator('[data-choice=' + way.id + ']');
    for (let n = 0; n < 6 && !await choice.isVisible(); n++) {
      const next = line.locator('.next');
      await next.or(choice).first().waitFor();
      if (await choice.isVisible()) break;
      await next.tap();
    }
    await expect(choice).toBeVisible();
    if (end === 'seated') await expect.poll(() => part('ten-minutes')).toBe(true);
    if (end === 'exchange' || end === 'dark' || end === 'terminus') await expect.poll(() => part('train-cars')).toBe(false);
    if (end === 'forward' || end === 'seated') {
      await page.reload();
      await page.getByRole('button', { name: /^Continue/ }).tap();
      await expect(choice).toBeVisible();
    }
    await choice.tap();
    await expect(line).toContainText(way.answer.slice(0, 26));
    await line.locator('.next').tap();
    if (note) {
      await expect(line).toContainText('sticky along one edge');
      await line.locator('.next').tap();
      await expect.poll(() => part('birthday-post')).toBe(true);
    } else {
      await expect.poll(() => part('home-window')).toBe(true);
      await line.locator('.next').tap();
      await expect.poll(() => part(signed ? 'home-ink' : 'home-clock')).toBe(true);
      expect(await part('em-signature')).toBe(signed);
    }
    const result = (await saved(page)).tale;
    expect(result.ending).toBe(end);
    expect(result.flags).toEqual(expect.arrayContaining(['relief-shift', 'first-arrival', 'last-word-' + way.id]));
    await line.locator('.next').tap();
    const modal = page.getByRole('dialog', { name: 'Journey complete' });
    await expect(modal).toContainText('Level 10');
    await expect(modal).toContainText(way.title);
    await expect(modal).toContainText('Radio Plover');
    expect(await lost(page, '.modal .panel')).toEqual([]);
    await modal.locator(note ? '[data-answer=post]' : '[data-answer=home]').tap();
    if (note) {
      await expect(page.locator('.night-mail[open]')).toContainText(way.answer);
      if (end === 'open') await expect(page.locator('.post-back')).toContainText('Pip came early');
      await page.locator('.post-office [data-back]').tap();
    }
    await expect(page.locator('.title')).toBeVisible();
    expect((await saved(page)).tale.flags).toContain('network-complete');
    await expect(page.getByRole('button', { name: /^Continue/ })).toHaveCount(0);
  });
}

test('postcards from Em stay in Dead Letters across a new story on the small cover and its side', async ({ page }) => {
  const book = fresh();
  book.returns = [
    { end: 'seated', word: 'births', to: 'Cassandra Longfellow', desk: 'post', room: 'lantern', city: 'divide', sign: 'friends', drove: true },
    { end: 'dean', word: 'vowels', to: 'Robin', desk: 'calls', room: 'directory', city: 'flats', sign: 'local', drove: false },
  ];
  book.endings = ['dean'];
  book.post.dean = 'Robin';
  book.settings.largeText = true;
  await page.setViewportSize({ width: 344, height: 545 });
  await open(page);
  await page.evaluate(s => localStorage.setItem('redline.save.v1', JSON.stringify(s)), book);
  await page.reload();
  const mail = page.getByRole('button', { name: 'Dead Letters' });
  await mail.tap();
  const summary = page.locator('.night-mail summary');
  await summary.tap();
  for (const [width, height] of [[344, 545], [751, 390], [704, 850]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.post-stack')).toContainText('Cassandra Longfellow');
    await page.locator('.post-nav button').last().tap();
    await expect(page.locator('.post-stack')).toContainText('Dear Robin');
    await expect(page.locator('.post-stack')).toContainText('Luz and me');
    expect(await page.locator('.depot').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.locator('.post-nav button').first().tap();
    await expect(page.locator('.post-stack')).toContainText('Your pupil');
    await summary.scrollIntoViewIfNeeded();
  }
  await summary.tap();
  await page.locator('.depot [data-back]').tap();
  await page.getByRole('button', { name: /Begin the story/ }).tap();
  await page.locator('.member[data-hero] button').first().tap();
  await expect(page.locator('.dialogue')).toBeVisible();
  await page.reload();
  await mail.tap();
  await summary.tap();
  await expect(page.locator('.post-stack')).toContainText('Cassandra Longfellow');
  await expect(page.locator('.post-nav')).toContainText('1 of 2');
});

test('a lamp preview costs nothing until confirmed, then walks and lights exactly once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 660 });
  await enter(page);
  await page.locator('[data-goal=signal]').tap();
  await page.getByRole('button', { name: 'Fight', exact: true }).tap();
  await page.getByRole('button', { name: 'Got it' }).tap();
  const find = page.locator('.find-signal');
  const record = () => page.evaluate(() => window.redline.battle!.line.answers);
  const before = await record();
  await find.tap();
  const tip = page.locator('.tip');
  await expect(tip.locator('.go')).toHaveText('Move and light');
  await expect(tip).toContainText('2 actions');
  await expect(tip).toContainText('First signal');
  expect(await lost(page, '.tip')).toEqual([]);
  await settled(page);
  await tip.locator('.cancel-preview').tap();
  expect(await record()).toEqual(before);
  await page.setViewportSize({ width: 751, height: 390 });
  await find.tap();
  await expect(tip.locator('.go')).toBeVisible();
  await settled(page);
  await find.tap();
  await expect(tip.locator('.go')).toHaveText('Move and light');
  expect(await lost(page, '.tip')).toEqual([]);
  await tip.locator('.go').tap();
  await expect(find).toContainText('1/2 lit');
  const after = await record();
  expect(after.slice(before.length)).toMatchObject([{ action: 'stride' }, { action: 'light-signal' }]);
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).tap();
  await expect(find).toContainText('1/2 lit');
  expect(await record()).toEqual(after);
});

for (const [width, height] of [[344, 545], [751, 390]] as const) {
  test(`tap a square to Step clear of Denise before casting · ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 1, { lessons: false, reduceMotion: true });
    const fight = new Timeline({
      scene: 'metro', time: 'night', seed: 3,
      party: [{ build: PREMADES.find(b => b.id === 'ilyrene')!, at: { x: 4, y: 7 } }],
      foes: [{ id: 'ruffian-foe', name: 'Denise', at: { x: 5, y: 7 } }],
    });
    await page.evaluate(f => {
      const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
      localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
    }, fight.save());
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Ilyrene');
    const tip = page.locator('.tip'), destination = { x: 3, y: 8 };
    const tap = async (at: { x: number; y: number }) => {
      await settled(page, at);
      const p = await page.evaluate(cell => window.redline.stage.screenOf(cell), at);
      expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, p)).toBe('CANVAS');
      await page.touchscreen.tap(p.x, p.y);
    };
    await tap(destination);
    await expect(tip.locator('.go')).toHaveText('Step', { timeout: 3000 });
    await expect(tip).toContainText('Clear of Reactive Strike');
    expect(await lost(page, '.tip')).toEqual([]);
    await tip.locator('.cancel-preview').tap();
    await page.getByRole('tab', { name: 'Move' }).tap();
    await page.locator('[data-action=stride]').tap();
    await tap(destination);
    await expect(tip).toContainText('Denise gets a Reactive Strike');
    await page.locator('[data-action=step]').tap();
    await tap({ x: 4, y: 8 });
    await expect(tip).toContainText('Still in reach of Denise');
    await tap(destination);
    await expect(tip).toContainText('Clear of Reactive Strike');
    if (width === 344) {
      // A direct tap chooses the same Step as the Move tab.
      await page.locator('.bar [data-back]').tap();
      await tap(destination);
      await expect(tip.locator('.go')).toHaveText('Step');
    }
    await tip.locator('.go').tap();
    const state = () => page.evaluate(() => {
      const { e, line } = window.redline.battle!, hero = e.get('ilyrene');
      return [hero.pos, hero.turn.actions, e.get('foe-0').reaction, e.threats(hero).length, line.answers];
    });
    await expect.poll(state).toEqual([destination, 2, true, 0, [{ action: 'step', target: { point: destination } }]]);
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.whose')).toContainText('Ilyrene');
    await expect.poll(state).toEqual([destination, 2, true, 0, [{ action: 'step', target: { point: destination } }]]);
  });
}

const channelFight = (seed: number): FightPlan => ({
  scene: 'tidecourt', time: 'night', seed,
  party: ['maren', 'grukka', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 7 + i, y: 7 } })),
  foes: [7, 8, 13].map(x => ({ id: 'bell-ray', at: { x, y: 6 } })),
  goal: { kind: 'signal', shoal: true, sites: [{ x: 7, y: 8 }, { x: 8, y: 8 }] },
});

test('open the channel, free two Bell Rays by hand and keep them off the board on reload', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 104, { reduceMotion: true });
  const fight = new Timeline(channelFight(104));
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.end:visible')).toBeVisible();
  };
  await resume();
  await expect(page.locator('.lesson')).toContainText('Guide the rays home');
  await page.getByRole('button', { name: 'Got it' }).tap();
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action=light-signal]').tap();
  await expect(page.locator('.find-signal')).toContainText('1/2');
  await page.locator('[data-action=light-signal]').tap();
  await expect(page.locator('.goal')).toHaveText('3 rays left');
  await page.getByRole('tab', { name: 'Skills' }).tap();
  const rescue = page.locator('[data-action=free-ray]');
  await expect(rescue).toHaveClass(/suggested/);
  await rescue.tap();
  await page.locator('.line button', { hasText: 'Bell Ray 1' }).tap();
  const tip = page.locator('.tip');
  await expect(tip).toContainText('No roll or damage');
  await tip.locator('.go').tap();
  await expect(page.locator('.whose')).toContainText('Grukka');
  await expect(page.locator('.goal')).toHaveText('2 rays left');
  await page.setViewportSize({ width: 751, height: 390 });
  await resume();
  await expect(page.locator('.goal')).toHaveText('2 rays left');
  await expect(page.locator('.line .foe')).toHaveCount(2);
  const left = () => page.evaluate(() => {
    const { stage, battle } = window.redline;
    return battle!.e.creatures.filter(c => c.side === 'foe' && !stage.units.has(c.id)).map(c => [c.id, c.hp > 0]);
  });
  expect(await left()).toEqual([['foe-0', true]]);
  const at = { x: 8, y: 6 };
  await settled(page, at);
  const cell = await page.evaluate(p => window.redline.stage.screenOf(p), at);
  await page.touchscreen.tap(cell.x, cell.y);
  await expect(tip.locator('.go')).toHaveText('Free ray');
  expect(await lost(page, '.tip')).toEqual([]);
  await tip.locator('.go').tap();
  await expect.poll(left).toEqual([['foe-0', true], ['foe-1', true]]);
  await expect(page.locator('.goal')).toHaveText('1 ray left');
});

test('a ray that shocked a hero before swimming away stays in the log after reloading', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 1, { lessons: false, reduceMotion: true });
  const fight = new Timeline(channelFight(1), [
    { action: 'light-signal', target: {} }, { action: 'light-signal', target: {} },
    { action: 'end' }, { action: 'end' }, { action: 'end' },
  ]);
  expect(fight.e.round).toBe(2);
  expect(fight.e.get('foe-0').dead).toBe(true);
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
  }, fight.save());
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).tap();
  await expect(page.locator('.whose')).toContainText('Maren');
  await expect(page.locator('#combat-log')).toContainText('Fin rings the channel bell');
  expect(await page.evaluate(() => window.redline.stage.units.has('foe-0'))).toBe(false);
  await expect(page.locator('.goal')).toHaveText('2 rays left');
});

for (const borrow of [true, false]) test('the night shift · ' + (borrow ? 'borrow one last action before auto-end' : 'clock Rosa out and slow the stove'), async ({ page }) => {
  await page.setViewportSize(borrow ? { width: 344, height: 545 } : { width: 751, height: 390 });
  await open(page, 9, { reduceMotion: true, autoEnd: true });
  const plan: FightPlan = {
    scene: 'kiln', time: 'night', seed: 9,
    party: [{ build: { ...PREMADES.find(b => b.id === 'maren')!, level: 10 }, at: { x: 10, y: 6 } }],
    foes: [{ id: 'night-shift', against: 10, hp: 21, feats: ['time-cards'], at: { x: 12, y: 6 } }],
  };
  const fight = new Timeline(plan, borrow ? [
    { action: 'step', target: { point: { x: 11, y: 6 } } },
    { action: 'strike:main:longsword', target: { creatures: ['foe-0'] } },
    { action: 'raise-shield' },
  ] : []);
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.end:visible')).toBeVisible();
  };
  await resume();
  await expect(page.locator('.lesson')).toContainText('Clock Rosa out');
  await page.getByRole('button', { name: 'Got it' }).tap();
  const gear = page.getByRole('tab', { name: 'Gear' });
  await expect(gear.locator('.cue')).toHaveText('!');
  await gear.tap();
  const action = page.locator(borrow ? '[data-action=borrow-hour]' : '[data-action=clock-out]');
  const tip = page.locator('.tip');
  await expect(action).toBeInViewport({ ratio: 0.96 });
  await action.tap();
  await expect(tip).toContainText(borrow ? 'Rosa has to work an extra hour' : 'Send Rosa home');
  await expect(tip.locator('.budget')).toHaveText(borrow ? '+1 action · 1 left' : '1 action · 2 left');
  expect(await lost(page, '.tip')).toEqual([]);
  await tip.locator('.cancel-preview').tap();
  expect(await page.evaluate(() => window.redline.battle!.e.timeCards.waiting)).toBe('Rosa');
  await action.tap();
  await tip.locator('.go').tap();
  const state = () => page.evaluate(() => {
    const e = window.redline.battle!.e;
    return [e.get('maren').turn.actions, e.timeCards.report(), e.get('foe-0').effects.some(f => f.condition?.id === 'slowed')];
  });
  const expected = borrow ? [1, { borrowed: ['Rosa'], clocked: [] }, false] : [2, { borrowed: [], clocked: ['Rosa'] }, true];
  await expect.poll(state).toEqual(expected);
  await expect(action).toHaveCount(0);
  await resume();
  expect(await state()).toEqual(expected);
  await gear.tap();
  await expect(page.locator('[data-action=clock-out], [data-action=borrow-hour]')).toHaveCount(0);
});

test('two turns of the belt · find a record, save one, reload, save the other', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await open(page, 2, { reduceMotion: true });
  const sites = [{ x: 4, y: 3 }, { x: 17, y: 9 }] as const;
  const fight = new Timeline({
    scene: 'kiln', seed: 2, time: 'night',
    party: ['maren', 'pip', 'grukka'].map((id, i) => ({
      build: { ...PREMADES.find(b => b.id === id)!, level: 5 }, at: sites[i] ?? { x: 8, y: 8 },
    })),
    foes: [{ id: 'zombie-brute', at: { x: 16, y: 5 } }],
    goal: { kind: 'signal', sites, belt: {
      whistle: [{ x: 11, y: 3 }, { x: 8, y: 3 }], waltz: [{ x: 9, y: 9 }, { x: 12, y: 9 }],
    } },
  }, [{ action: 'light-signal' }, { action: 'end' }, { action: 'light-signal' }]);
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.end:visible')).toBeVisible();
  };
  await resume();
  await expect(page.locator('.lesson')).toContainText('Turn the belt around');
  await page.getByRole('button', { name: 'Got it' }).tap();
  const find = page.getByRole('button', { name: /Find a blue record/ });
  const markers = () => page.evaluate(() => {
    const { stage, battle } = window.redline;
    return ['whistle', 'waltz'].map(k => stage.world.getObjectByName('record-' + k)?.position.x ?? null)
      .concat(battle!.e.belt!.rescued.length);
  });
  await expect(find).toContainText('Hold 2 rounds');
  await find.tap();
  expect(await lost(page, '.goal')).toEqual([]);
  expect(await markers()).toEqual([23, 19, 0]);
  expect(await find.evaluate(b => b.getBoundingClientRect().right <= document.querySelector('.line')!.getBoundingClientRect().left)).toBe(true);
  await page.locator('.end:visible').tap();
  await expect(page.locator('.whose')).toContainText('Grukka');
  await page.locator('.end:visible').tap();
  await expect(page.locator('.whose')).toContainText('Maren');
  expect(await markers()).toEqual([17, null, 1]);
  await page.setViewportSize({ width: 751, height: 390 });
  await resume();
  await expect(find).toContainText('Hold 1 round');
  expect(await markers()).toEqual([17, null, 1]);
  await find.tap();
  const dest = { x: 8, y: 3 };
  await settled(page, dest);
  const point = await page.evaluate(p => window.redline.stage.screenOf(p), dest);
  await page.touchscreen.tap(point.x, point.y);
  await expect(page.locator('.tip')).toContainText('Catch a record');
  await page.locator('.tip .go').tap();
  for (const who of ['Maren', 'Pip', 'Grukka']) {
    await expect(page.locator('.whose')).toContainText(who);
    await page.locator('.end:visible').tap();
  }
  await expect(page.locator('.modal')).toContainText('Extra records saved · 2');
});

test('the blue records bring Clancy home and give Vera back her first dance', async ({ page }) => {
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'depot', tale(['pip'], w => {
    w.end('open'); w.tale.level = 7; w.flag('blue-whistle');
  }), 7, { reduceMotion: true });
  await reach(page, '[data-choice=call-clancy]');
  await expect(page.locator('.dialogue')).toContainText('square dents');
  await reach(page, '.dialogue:has-text("down the stairs") .next');
  await expect(page.locator('.dialogue')).toContainText('lead in his mouth');
  await page.locator('.open-pack').tap();
  await page.locator('.pack-views').getByText('Story').tap();
  await expect(page.locator('[data-icon=blue-record]')).toContainText('Clancy knew the call');
  await openStory(page, 'spillway-1', tale(['pip'], w => {
    w.end('open'); w.tale.level = 10; w.flag('blue-waltz'); w.flag('esther-called');
  }), 7, { reduceMotion: true });
  await reach(page, '.marker:has-text("Orange ·")');
  await reach(page, '[data-choice=pipe-orange]');
  await reach(page, '[data-choice=dance-out]');
  await expect(page.locator('.dialogue')).toContainText('missing bit');
  await reach(page, '.dialogue:has-text("Forty-six hands") .next');
  await expect(page.locator('.dialogue')).toContainText('inside her jacket');
});

test('Vera brings the overtime sheet back after the fight, including on reload', async ({ page }) => {
  test.setTimeout(210_000);
  await page.setViewportSize({ width: 751, height: 470 });
  await openStory(page, 'spillway-1', tale(['maren', 'grukka', 'pip'], w => {
    w.end('open'); w.tale.level = 10; w.flag('esther-called');
  }), 124, { reduceMotion: true, challenge: 'easy', lessons: false });
  await reach(page, '.marker:has-text("Orange ·")');
  await reach(page, '[data-choice=pipe-orange]');
  await reach(page, '[data-choice=firebox]');
  await reach(page, '.dialogue:has-text("loose card") .next');
  const end = page.locator('.end:visible');
  await expect(end).toBeVisible();
  for (let i = 0; i < 10; i++) {
    const state = await page.evaluate(() => {
      const b = window.redline.battle!;
      return { card: b.e.timeCards.waiting, n: b.line.answers.length };
    });
    if (state.card) break;
    await end.tap();
    await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(state.n);
    await expect(end).toBeVisible();
  }
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action=borrow-hour]').tap();
  await page.locator('.tip .go').tap();
  await expect(page.locator('[data-action=borrow-hour]')).toHaveCount(0);
  await page.setViewportSize({ width: 933, height: 710 });
  await playFight(page);
  await reach(page, '.dialogue:has-text("soot on your thumb") .next');
  await expect(page.locator('.dialogue')).toContainText('Rosa. Red ink.');
  const save = await page.evaluate(() => localStorage.getItem('redline.save.v1')!);
  const sheet = (await saved(page)).trail.entries.find(e => e.k === 'fight');
  expect(sheet).toMatchObject({ hours: { borrowed: ['Rosa'] } });
  await page.locator('[data-choice=leave-shift]').tap();
  await expect(page.locator('.dialogue')).toContainText('make the calls');
  await page.evaluate(data => localStorage.setItem('redline.save.v1', data), save);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('Rosa. Red ink.');
  await page.locator('[data-choice=cover-shift]').tap();
  await expect(page.locator('.dialogue')).toContainText('Lunch pail');
  expect((await saved(page)).trail.entries.filter(e => e.k === 'fight')).toHaveLength(1);
});

async function rooftopFight(page: Page, start: number) {
  const fight = new Timeline({
    scene: 'roofs', time: 'dusk', seed: 2, goal: { kind: 'trolley', start: { x: 10, y: 8 } },
    party: ['maren', 'pip', 'grukka'].map((id, i) => ({
      build: { ...PREMADES.find(x => x.id === id)!, level: 6 }, at: { x: i === 0 ? start : 10 + 2 * i, y: 7 },
    })),
    foes: [{ id: 'zombie-brute', at: { x: 20, y: 4 } }],
  });
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
  }, fight.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.end:visible')).toBeVisible();
  };
  await resume();
  return resume;
}

test('a tap on Kavi can walk to the wagon and spend the last two actions pushing', async ({ page }) => {
  await page.setViewportSize({ width: 704, height: 820 });
  await open(page, 2, { reduceMotion: true });
  const resume = await rooftopFight(page, 6);
  await page.getByRole('button', { name: 'Got it' }).tap();
  await settled(page, { x: 10.5, y: 8 });
  const face = await page.evaluate(() => {
    const { stage } = window.redline, kavi = stage.units.get('extra-brakeman')!.actor;
    const at = kavi.root.position.clone();
    at.y += kavi.height * 0.74;
    return stage.project(at);
  });
  await page.touchscreen.tap(face.x, face.y);
  const go = page.locator('.tip .go');
  await expect(go).toHaveText('Move and push');
  await expect(page.locator('.tip .budget')).toContainText('3 actions');
  await go.tap();
  await expect(page.locator('.find-trolley')).toContainText('1/3');
  await resume();
  await expect(page.locator('.find-trolley')).toContainText('1/3');
  expect(await page.evaluate(() => window.redline.battle!.line.save().answers
    .flatMap(a => !a || typeof a === 'boolean' ? [] : a.action).slice(0, 2))).toEqual(['stride', 'push-trolley']);
});

test('Kavi rides all three catches, the trolley gives cover and the brake survives a reload', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 630 });
  await open(page, 2, { reduceMotion: true });
  const resume = await rooftopFight(page, 10);
  const state = () => page.evaluate(() => {
    const { stage, battle } = window.redline, cart = battle!.e.trolley!;
    const k = stage.units.get('extra-brakeman')!.actor.root;
    const wagon = stage.world.getObjectByName('ballast-wagon')!;
    return [cart.pushes, cart.at.x, wagon.position.x, Math.round(k.position.x - wagon.position.x), k.position.y > 0.8,
      !!stage.world.getObjectByName('running-rail'), battle!.e.grid.at(cart.at)!.cover];
  });
  const pass = async (name: string) => {
    await expect(page.locator('.whose')).toContainText(name);
    await page.locator('.end:visible').tap();
  };
  const find = page.locator('.find-trolley'), tip = page.locator('.tip');
  await expect(page.locator('.lesson')).toContainText('Get Kavi across');
  await page.getByRole('button', { name: 'Got it' }).tap();
  await find.tap();
  await expect(tip.locator('.go')).toHaveText('Push trolley');
  await expect(tip).toContainText('Crew 0/3 · New hand');
  await expect(tip.locator('.budget')).toHaveText('2 actions · 1 left');
  expect(await lost(page, '.tip')).toEqual([]);
  await settled(page);
  expect(await page.evaluate(() => {
    const { stage } = window.redline, kavi = stage.units.get('extra-brakeman')!.actor;
    const face = kavi.root.position.clone();
    face.y += kavi.height * 0.78;
    const wagon = stage.world.getObjectByName('ballast-wagon')!.position.clone();
    wagon.y += 0.6;
    return [face, wagon].map(p => {
      const { x, y } = stage.project(p);
      return document.elementFromPoint(x, y)?.tagName;
    });
  })).toEqual(['CANVAS', 'CANVAS']);
  await tip.locator('.cancel-preview').tap();
  expect(await state()).toEqual([0, 10, 22, 1, true, true, true]);
  await find.tap();
  await tip.locator('.go').tap();
  await expect(find).toContainText('Next round');
  expect(await state()).toEqual([1, 12, 26, 1, true, true, true]);
  await page.setViewportSize({ width: 751, height: 390 });
  await resume();
  await expect(find).toContainText('Next round');
  expect(await state()).toEqual([1, 12, 26, 1, true, true, true]);
  await pass('Maren'); await pass('Pip'); await pass('Grukka'); await pass('Maren');
  await expect(page.locator('.whose')).toContainText('Pip');
  await page.getByRole('tab', { name: 'Gear' }).tap();
  await page.locator('[data-action=push-trolley]').tap();
  await expect(find).toContainText('2/3');
  expect(await state()).toEqual([2, 14, 30, 1, true, true, true]);
  await pass('Pip'); await pass('Grukka'); await pass('Maren'); await pass('Pip');
  await expect(page.locator('.whose')).toContainText('Grukka');
  await page.setViewportSize({ width: 704, height: 850 });
  const at = { x: 15, y: 8 };
  await settled(page, at);
  const point = await page.evaluate(p => window.redline.stage.screenOf(p), at);
  await page.touchscreen.tap(point.x, point.y);
  await expect(tip).toContainText('Get Kavi across to win');
  await tip.locator('.go').tap();
  await expect(page.locator('.modal')).toContainText('Kavi throws the brake');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('ballast-wagon')!.position.x)).toBe(34);
});

test('the qualified brake crew takes the fourth handle above Plover Street', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'rescue', tale(['pip'], w => {
    w.end('open'); w.tale.level = 7;
    for (const flag of ['city-roof', 'brake-crew', 'high-rail', 'shift-roofs']) w.flag(flag);
  }), 23);
  await reach(page, '[data-choice=paint]');
  await expect(page.locator('.dialogue')).toContainText('weight through the handle');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('second green stripe');
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('first car');
  const passengersVisible = () => page.evaluate(() => {
    const stage = window.redline.stage;
    const train = stage.world.getObjectByName('roof-train');
    if (!train || stage.world.getObjectsByProperty('name', 'brake-set').filter(o => o.visible).length !== 4) return false;
    const { x, y } = stage.project(train.position.clone().setY(3.5).setZ(9.9));
    return x > 0 && x < innerWidth && y > 0 && y < document.querySelector('.dialogue')!.getBoundingClientRect().top;
  });
  await expect.poll(passengersVisible).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('first car');
  await expect.poll(passengersVisible).toBe(true);
});

test('throw a ticket on a folded phone and resume with the same lamp and the dog off duty', async ({ page }) => {
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await open(page, 2, { reduceMotion: true });
  const t = new Timeline({
    scene: 'depot', time: 'night', seed: 2,
    goal: { kind: 'signal', sites: [{ x: 7, y: 3 }, { x: 15, y: 10 }], fetch: true },
    party: [{ build: { ...PREMADES.find(x => x.id === 'maren')!, level: 7 }, at: { x: 7, y: 5 } }],
    foes: [
      { id: 'ticket-hound', name: 'Clancy', at: { x: 10, y: 5 } },
      { id: 'ticket-hound', name: 'Chad', at: { x: 14, y: 8 } },
      { id: 'ticket-hound', name: 'Seventeen', at: { x: 16, y: 8 } },
    ],
  });
  await page.evaluate(f => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: f } }));
  }, t.save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.end:visible')).toBeVisible();
  };
  await resume();
  await expect(page.locator('.lesson')).toContainText('Play fetch');
  await page.getByRole('button', { name: 'Got it' }).tap();
  await page.getByRole('tab', { name: 'Skills' }).tap();
  const toss = page.locator('[data-action=throw-ticket]');
  await expect(toss).toHaveClass(/suggested/);
  await toss.tap();
  await page.locator('.line button', { hasText: 'Clancy' }).tap();
  const tip = page.locator('.tip');
  await expect(tip).toContainText('lamp by the tram');
  expect(await lost(page, '.tip')).toEqual([]);
  await settled(page);
  expect(await page.evaluate(() => {
    const { stage } = window.redline;
    const { x, y } = stage.project(stage.middle('foe-0'));
    return document.elementFromPoint(x, y)?.tagName;
  })).toBe('CANVAS');
  await tip.locator('.go').tap();
  const status = () => page.evaluate(() => {
    const { battle, stage } = window.redline, e = battle!.e;
    return [e.signals[0]?.lit, e.tickets!.punches, e.tickets!.ready(e), stage.units.has('foe-0')];
  });
  await expect.poll(status).toEqual([true, 1, false, false]);
  await expect(page.locator('.find-signal')).toContainText('Next round');
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.setViewportSize({ width: 751, height: 390 });
  await resume();
  await expect(page.locator('.find-signal')).toContainText('Next round');
  expect(await status()).toEqual([true, 1, false, false]);
  await page.getByRole('tab', { name: 'Skills' }).tap();
  await expect(toss).toHaveAttribute('aria-disabled', 'true');
  await page.locator('.end:visible').tap();
  await expect(page.locator('.find-signal')).not.toContainText('Next round', { timeout: 25_000 });
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 25_000 });
  await page.getByRole('tab', { name: 'Skills' }).tap();
  await expect(toss).not.toHaveAttribute('aria-disabled', 'true');
});

test('the depot dog reaches Salt even when the solo patrol has no hound of its own', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 412, height: 570 });
  await openStory(page, 'mile-zero', tale([], w => {
    w.end('open'); w.tale.level = 9;
    for (const flag of ['hound-friend', 'yellow-dot', 'pupil-student']) w.flag(flag);
  }), 57, { reduceMotion: true });
  await reach(page, '[data-choice=acknowledge]');
  await reach(page, '.dialogue:has-text("Show me your feet") .next');
  await reach(page, '[data-choice=why-track]');
  await reach(page, '[data-choice=punch-order]:has-text("yellow dot")');
  await expect(page.locator('.dialogue')).toContainText('sneezes');
  const pair = () => page.evaluate(() => {
    const { stage } = window.redline;
    return ['foe-0', 'extra-messenger'].map(id => {
      const actor = stage.units.get(id)!.actor;
      return [actor.root.position.x, actor.root.position.z, !!actor.root.getObjectByName('ticket-hound')];
    });
  });
  expect(await pair()).toEqual([[13, 15, false], [15, 15, true]]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('sneezes');
  expect(await pair()).toEqual([[13, 15, false], [15, 15, true]]);
  await page.locator('.dialogue .next').tap();
  await expect(page.locator('.dialogue')).toContainText('separate pockets');
  await reach(page, '.dialogue:has-text("two girls") .next');
  await page.locator('.open-pack').tap();
  await page.locator('.pack-views').getByText('Story').tap();
  await expect(page.locator('[data-icon=paper-dot]')).toContainText('Two paper dots');
});

async function trainingFight(page: Page, plan: FightPlan, reduceMotion = true, reactions: 'ask' | 'always' = 'always') {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, plan.seed, { lessons: false, reduceMotion, largeText: true, pace: 1, reactions });
  await page.evaluate(f => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: f } }));
  }, new Timeline(plan).save());
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: /Back to the fight/ }).tap();
    await expect(page.locator('.end:visible')).toBeVisible();
  };
  await resume();
  return resume;
}

test('Maren can see the collision before using Drive Back and cannot repeat it after Continue', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: { ...PREMADES[0]!, level: 5 }, at: { x: 9, y: 6 } }],
    foes: [{ id: 'orc-veteran', name: 'Gus', hp: 120, at: { x: 10, y: 6 } }],
  });
  const drive = page.locator('[data-action=drive-back]');
  await drive.tap();
  await page.locator('.line button', { hasText: 'Gus' }).tap();
  await settled(page);
  expect(await page.evaluate(() => {
    const { stage } = window.redline;
    const landing = stage.screenOf({ x: 11, y: 6 });
    return [stage.project(stage.middle('foe-0')), landing].map(p => document.elementFromPoint(p.x, p.y)?.tagName);
  })).toEqual(['CANVAS', 'CANVAS']);
  await expect(page.locator('.tip')).toContainText('falls prone');
  expect(await lost(page, '.tip')).toEqual([]);
  await page.locator('.tip .go').tap();
  const hit = () => page.evaluate(() => {
    const guard = window.redline.battle!.e.get('foe-0');
    return [guard.pos.x, guard.effects.some(x => x.id === 'prone')];
  });
  await expect.poll(hit).toEqual([11, true]);
  await resume();
  expect(await hit()).toEqual([11, true]);
  await expect(drive).toHaveAttribute('aria-disabled', 'true');
});

test('a fifth-level class move lives on the character sheet even after the level-up screen closes', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'shift-1', tale(['maren', 'pip', 'grukka'], w => {
    w.tale.level = 6;
    w.end('open');
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack'), card = pack.locator('.pack-profile .class-training');
  await pack.getByRole('button', { name: 'Character sheet' }).tap();
  await expect(card).toContainText('Drive Back');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport({ ratio: 0.99 });
  expect(await lost(page, '.class-training')).toEqual([]);
  await pack.locator('.pack-roster').getByRole('button', { name: /Pip/ }).tap();
  await expect(card).toContainText('Light Fingers');
  await expect(card).toContainText('1–4 silver');
  await card.scrollIntoViewIfNeeded();
  expect(await lost(page, '.class-training')).toEqual([]);
});

test('Pip lifts a fare, leaves the target off-guard and keeps the same roll on Continue', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: { ...PREMADES.find(b => b.id === 'pip')!, level: 5 }, at: { x: 9, y: 6 } }],
    foes: [{ id: 'orc-veteran', name: 'Gus', hp: 120, at: { x: 10, y: 6 } }],
  }, false);
  const lift = page.locator('[data-action=light-fingers]');
  await lift.tap();
  await page.locator('.line button', { hasText: 'Gus' }).tap();
  await expect(page.locator('.tip')).toContainText('Off-guard');
  expect(await lost(page, '.tip')).toEqual([]);
  await page.locator('.tip .go').tap();
  const coins = await page.waitForFunction(() => window.redline.stage.world.getObjectByName('loose-fare')?.children.length);
  const amount = await coins.jsonValue();
  expect(amount).toBeGreaterThan(0);
  const effect = () => page.evaluate(() => {
    const { line, e } = window.redline.battle!, guard = e.get('foe-0');
    return [guard.reaction, guard.effects.some(x => x.id === 'off-guard'), line.report.lifted, !!window.redline.stage.world.getObjectByName('loose-fare')];
  });
  await expect.poll(effect).toEqual([false, true, amount, false]);
  await resume();
  expect(await effect()).toEqual([false, true, amount, false]);
  await expect(lift).toHaveAttribute('aria-disabled', 'true');
});

test('Grukka can rope marked prey, Continue with a taut line and let go by stepping away', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: { ...PREMADES.find(b => b.id === 'grukka')!, level: 5 }, at: { x: 7, y: 6 } }],
    foes: [{ id: 'orc-veteran', name: 'Gus', hp: 120, at: { x: 11, y: 6 } }],
  }, false);
  const rope = page.locator('[data-action=reel-in]'), gus = page.locator('.line button', { hasText: 'Gus' });
  await expect(rope).toHaveAttribute('aria-disabled', 'true');
  await page.locator('[data-action=hunt-prey]').tap();
  await gus.tap();
  await page.locator('.tip .go').tap();
  await expect(rope).not.toHaveAttribute('aria-disabled', 'true');
  await rope.tap();
  await gus.tap();
  await expect(page.locator('.tip')).toContainText('Pull 15 feet');
  expect(await lost(page, '.tip')).toEqual([]);
  await page.locator('.tip .go').tap();
  const pulled = () => page.evaluate(() => {
    const { battle, stage } = window.redline, guard = battle!.e.get('foe-0');
    return [guard.pos.x, guard.effects.some(f => f.rope), !!stage.world.getObjectByName('ranger-line')];
  });
  await expect.poll(pulled).toEqual([8, true, true]);
  await expect(rope).toHaveAttribute('aria-disabled', 'true');
  await settled(page);
  await resume();
  await expect.poll(pulled).toEqual([8, true, true]);
  await page.getByRole('tab', { name: 'Move' }).tap();
  await page.locator('[data-action=step]').tap();
  await settled(page);
  const to = await page.evaluate(() => window.redline.stage.screenOf({ x: 6, y: 6 }));
  await page.touchscreen.tap(to.x, to.y);
  await page.locator('.tip .go').tap();
  await expect.poll(pulled).toEqual([8, false, false]);
});

test('Chain Letter shows the two bonuses before a courier launches the planes', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 3,
    party: [
      { build: { ...deliveryHero(), level: 5 }, at: { x: 2, y: 8 } },
      { build: PREMADES[0]!, at: { x: 6, y: 8 } },
    ],
    foes: [{ id: 'wolf', at: { x: 14, y: 8 } }],
  }, false);
  const send = page.locator('[data-action=chain-letter]');
  await expect(send).toHaveAttribute('aria-disabled', 'true');
  await settled(page, { x: 5, y: 8 });
  const to = await page.evaluate(() => window.redline.stage.screenOf({ x: 5, y: 8 }));
  await page.touchscreen.tap(to.x, to.y);
  await page.locator('.tip .go').tap();
  await expect(page.locator('.whose .running')).toHaveText('+1d8');
  await page.getByRole('tab', { name: 'Attack' }).tap();
  await send.tap();
  await expect(page.locator('.tip')).toContainText('You · +2d8');
  await expect(page.locator('.tip')).toContainText('Maren Holt · +1d8');
  expect(await lost(page, '.tip, .bar .confirm')).toEqual([]);
  await page.getByRole('button', { name: 'Use Chain Letter' }).tap();
  await page.waitForFunction(() => window.redline.stage.world.getObjectsByProperty('name', 'chain-letter').length === 2);
  await expect(page.locator('.whose .running')).toHaveText('+2d8');
  const check = () => page.evaluate(() => {
    const { stage, battle } = window.redline, e = battle!.e;
    return [e.active!.turn.actions, e.get('maren').effects.find(x => x.id === 'momentum')?.momentum, !!stage.world.getObjectByName('chain-letter')];
  });
  expect(await check()).toEqual([2, '1d8', false]);
  await resume();
  expect(await check()).toEqual([2, '1d8', false]);
  await expect(send).toHaveAttribute('aria-disabled', 'true');
});

for (const [id, spell, dice] of [
  ['ilyrene', 'gravity-well', '6d6'], ['brannoch', 'dawn-bell', '5d8'], ['fizzwick', 'miss-a-beat', '5d6'],
] as const) {
  test('class spell on a cover screen · ' + spell, async ({ page }) => {
    const mage = id === 'ilyrene', bell = id === 'brannoch';
    const resume = await trainingFight(page, {
      scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
      party: [
        { build: { ...PREMADES.find(b => b.id === id)!, level: 5 }, at: { x: 6, y: 6 } },
        ...(bell ? [{ build: PREMADES[0]!, at: { x: 7, y: 7 }, state: { hp: 3 } }] : []),
      ],
      foes: [
        { id: bell ? 'zombie-shambler' : 'orc-veteran', name: 'Gus', hp: 120, at: { x: bell ? 8 : 10, y: 6 } },
        ...(!mage ? [{ id: 'orc-veteran', name: 'Tess', hp: 120, at: { x: 8, y: 5 } }] : []),
      ],
    }, false);
    const magic = page.getByRole('tab', { name: 'Magic' }), card = page.locator('[data-action="cast:' + spell + ':0"]');
    await magic.tap();
    await expect(card.locator('svg[data-spell="' + spell + '"]')).toBeVisible();
    await card.tap();
    const tip = page.locator('.tip');
    if (mage) {
      await settled(page, { x: 8, y: 6 });
      const point = await page.evaluate(() => window.redline.stage.screenOf({ x: 8, y: 6 }));
      await page.touchscreen.tap(point.x, point.y);
      await expect(tip).toContainText('Gus');
      await expect(tip).toContainText('Pull');
      expect(await lost(page, '.tip')).toEqual([]);
      await tip.locator('.go').tap();
    } else if (bell) {
      await expect(tip).toContainText('Maren');
      await expect(tip).toContainText('Gus');
      await expect(tip).toContainText('Burns Gus');
      await expect(tip).toContainText('Tess gets a Reactive Strike');
      expect(await lost(page, '.tip, .bar .confirm')).toEqual([]);
      await page.getByRole('button', { name: 'Use Dawn Bell' }).tap();
    } else {
      await page.locator('.line button', { hasText: 'Gus' }).tap();
      await expect(page.getByRole('button', { name: 'Cast at 1 target' })).toBeVisible();
      await page.locator('.line button', { hasText: 'Tess' }).tap();
    }
    await page.waitForFunction(id => window.redline.stage.effects.root.getObjectByName(id)?.visible, spell);
    const margins = await page.evaluate(async id => {
      // Let the combat text settle into the frame containing the sign.
      const info = window.redline.stage.renderer.info;
      const next = info.render.frame + 2;
      while (info.render.frame < next) await new Promise(requestAnimationFrame);
      const stage = window.redline.stage, sign = stage.effects.root.getObjectByName(id);
      if (!sign?.visible) return [];
      const bottom = document.querySelector('.hud .log')!.getBoundingClientRect().bottom;
      const signs = stage.effects.root.getObjectsByProperty('name', id);
      return signs.map(s => {
        const center = (id === 'dawn-bell' ? s.children[0]! : s).getWorldPosition(stage.world.position.clone());
        const p = stage.project(center);
        const labels = [...document.querySelectorAll('.combat-text')].map(el => el.getBoundingClientRect());
        const clear = labels.map(r => Math.max(r.left - p.x, p.x - r.right, r.top - p.y, p.y - r.bottom));
        return Math.min(p.y - bottom, p.x, innerWidth - p.x, ...clear);
      });
    }, spell);
    expect(margins).toHaveLength(mage || bell ? 1 : 2);
    expect(Math.min(...margins)).toBeGreaterThan(12);
    const result = () => page.evaluate(() => {
      const { e } = window.redline.battle!, first = e.get('foe-0'), second = e.creatures.find(c => c.id === 'foe-1');
      return [e.active!.turn.actions, first.pos.x, first.hp < first.maxHp, first.effects.some(f => f.id === 'slowed'),
        !!second && second.hp < second.maxHp, e.creatures.some(x => x.id === 'maren' && x.hp > 3)];
    });
    const expected = [1, mage || bell ? 8 : 10, true, !mage && !bell, !mage && !bell, bell];
    await expect.poll(result).toEqual(expected);
    await expect(card).toHaveAttribute('aria-disabled', 'true');
    await resume();
    await magic.tap();
    expect(await result()).toEqual(expected);
    await expect(card).toHaveAttribute('aria-disabled', 'true');
  });

  test('level ten spellbook shows the actual dice for ' + spell, async ({ page }) => {
    await page.setViewportSize({ width: 344, height: 570 });
    await openStory(page, 'shift-1', tale([id], w => { w.tale.level = 10; w.end('open'); }), 7, { largeText: true, reduceMotion: true });
    await page.locator('.open-pack').tap();
    const pack = page.locator('.pack');
    await pack.getByRole('button', { name: 'Character sheet' }).tap();
    await pack.getByRole('button', { name: PREMADES.find(b => b.id === id)!.name }).tap();
    const entry = pack.locator('.spell-list details:has(svg[data-spell="' + spell + '"])');
    await entry.locator('summary').tap();
    await expect(entry).toContainText(dice);
    const upgrade = id === 'ilyrene' ? 'foes only' : id === 'brannoch' ? 'persistent damage' : 'Courageous Anthem';
    await expect(entry).toContainText(upgrade);
    await expect(entry).toBeInViewport({ ratio: 0.98 });
    const training = pack.locator('.class-training');
    await expect(training).toContainText(dice);
    await expect(training).toContainText(upgrade);
    await training.scrollIntoViewIfNeeded();
    await expect(training).toBeInViewport({ ratio: 0.98 });
    expect(await training.evaluate(t => t.scrollWidth <= t.clientWidth)).toBe(true);
  });
}

for (const [who, skill, move, result, condition] of [
  ['maren', 'pile-driver', 'drive-back', '12 bludgeoning', 'prone'],
  ['pip', 'stolen-second', 'light-fingers', 'Slowed 1', 'slowed'],
  ['grukka', 'trip-line', 'reel-in', 'prone', 'prone'],
] as const) test('a seventh-level rider previews and keeps ' + skill, async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: { ...PREMADES.find(b => b.id === who)!, level: 7, learned: [skill] }, at: { x: 9, y: 6 } }],
    foes: [{ id: 'orc-veteran', name: 'Gus', hp: 120, at: { x: 10, y: 6 } }],
  });
  const mark = page.locator('.line button', { hasText: 'Gus' });
  if (who === 'grukka') {
    await page.locator('[data-action=hunt-prey]').tap();
    await mark.tap();
    await page.locator('.tip .go').tap();
  }
  const action = page.locator('[data-action=' + move + ']');
  await expect(action).not.toHaveAttribute('aria-disabled', 'true');
  await action.tap();
  await mark.tap();
  await expect(page.locator('.tip')).toContainText(result);
  expect(await lost(page, '.tip')).toEqual([]);
  await page.locator('.tip .go').tap();
  const applied = () => page.evaluate(id => window.redline.battle!.e.get('foe-0').effects.some(x => x.id === id), condition);
  await expect.poll(applied).toBe(true);
  await resume();
  expect(await applied()).toBe(true);
  await expect(action).toHaveAttribute('aria-disabled', 'true');
  if (who === 'pip') expect(await page.evaluate(() => window.redline.battle!.e.get('pip').turn.actions)).toBe(3);
});

test('the courier can read the Priority Mail bonus before sending it', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 3,
    party: [
      { build: { ...deliveryHero(), level: 7, learned: ['priority-mail'] }, at: { x: 2, y: 8 } },
      { build: PREMADES[0]!, at: { x: 6, y: 8 } },
    ],
    foes: [{ id: 'wolf', at: { x: 14, y: 8 } }],
  });
  await settled(page, { x: 5, y: 8 });
  const to = await page.evaluate(() => window.redline.stage.screenOf({ x: 5, y: 8 }));
  await page.touchscreen.tap(to.x, to.y);
  await page.locator('.tip .go').tap();
  await expect(page.locator('.whose .running')).toHaveText('+1d8');
  await page.getByRole('tab', { name: 'Attack' }).tap();
  await page.locator('[data-action=chain-letter]').tap();
  await expect(page.locator('.tip')).toContainText('Maren Holt · +2 to hit · +1d8');
  expect(await lost(page, '.tip, .bar .confirm')).toEqual([]);
  await page.getByRole('button', { name: 'Use Chain Letter' }).tap();
  await expect(page.locator('.whose .running')).toHaveText('+2d8');
  await resume();
  expect(await page.evaluate(() => {
    const { e } = window.redline.battle!;
    return e.mods(e.get('maren'), 'attack').total;
  })).toBe(2);
});

for (const [who, skill, spell] of [
  ['ilyrene', 'still-point', 'gravity-well'],
  ['brannoch', 'morning-call', 'dawn-bell'],
  ['fizzwick', 'counterpoint', 'miss-a-beat'],
] as const) test('the caster previews and keeps ' + skill, async ({ page }) => {
  const well = who === 'ilyrene', bell = who === 'brannoch';
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [
      { build: { ...PREMADES.find(b => b.id === who)!, level: 7, learned: [skill] }, at: { x: 6, y: 6 } },
      { build: PREMADES[0]!, at: { x: 7, y: 7 }, state: { hp: 16 } },
    ],
    foes: [
      { id: bell ? 'zombie-shambler' : 'orc-veteran', name: 'Gus', hp: 120, at: { x: bell ? 8 : 10, y: 6 } },
      ...(!well ? [{ id: 'orc-veteran', name: 'Tess', hp: 120, at: { x: 8, y: 5 } }] : []),
    ],
  });
  await page.getByRole('tab', { name: 'Magic' }).tap();
  await page.locator('[data-action="cast:' + spell + ':0"]').tap();
  const tip = page.locator('.tip');
  if (well) {
    await settled(page, { x: 8, y: 6 });
    const point = await page.evaluate(() => window.redline.stage.screenOf({ x: 8, y: 6 }));
    await page.touchscreen.tap(point.x, point.y);
    await expect(tip).toContainText('Foes only');
    await expect(tip).not.toContainText('Hits Maren');
    expect(await lost(page, '.tip')).toEqual([]);
    await tip.locator('.go').tap();
  } else if (bell) {
    await expect(tip).toContainText('end persistent damage');
    expect(await lost(page, '.tip, .bar .confirm')).toEqual([]);
    await page.getByRole('button', { name: 'Use Dawn Bell' }).tap();
  } else {
    await page.locator('.line button', { hasText: 'Gus' }).tap();
    await page.locator('.line button', { hasText: 'Tess' }).tap();
    await expect(page.locator('#combat-log')).toContainText('Counterpoint');
  }
  const check = () => page.evaluate(() => {
    const { e } = window.redline.battle!, m = e.get('maren'), x = e.get('foe-0');
    return [e.active!.turn.actions, m.hp >= 16, m.hp > 16, m.effects.some(f => f.id === 'anthem'),
      x.effects.some(f => f.id === 'prone'), x.effects.some(f => f.id === 'slowed')];
  });
  const result = [1, true, bell, !well && !bell, well, !well && !bell];
  await expect.poll(check).toEqual(result);
  await resume();
  expect(await check()).toEqual(result);
});

test('a damaged early lesson still leaves the later character sheet readable', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'shift-1', tale(['maren'], w => {
    w.end('open');
    w.tale.level = 6;
    w.tale.learned.you = ['retired-talent', '', '', 'night-porter', 'cut-the-line'];
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  await pack.getByRole('button', { name: 'Character sheet' }).tap();
  await expect(pack.locator('.pack-profile')).toContainText('Cut the Line');
  await expect(pack.locator('.pack-profile')).toContainText('Night Porter');
  await expect(pack.locator('.pack-profile')).not.toContainText('undefined');
});

test('Close Ranks shows the outcome before Maren spends her reaction and saves Pip', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 69,
    party: [
      { build: { ...PREMADES[0]!, level: 9, learned: ['close-ranks'] }, at: { x: 4, y: 7 } },
      { build: { ...PREMADES[1]!, level: 9 }, at: { x: 5, y: 7 }, state: { hp: 6 } },
    ],
    foes: [{ id: 'orc-scrapper', against: 6, at: { x: 6, y: 7 } }],
  }, false, 'ask');
  await page.locator('.end').tap();
  const cover = page.getByRole('button', { name: /Use Close Ranks/ });
  await expect(cover).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(/Stop 16 of 16 damage to Pip Underlark.*6 HP left/)).toBeInViewport({ ratio: 1 });
  await cover.tap();
  await expect(page.locator('.whose')).toContainText('Pip');
  const safe = () => page.evaluate(() => {
    const { e } = window.redline.battle!, m = e.get('maren');
    return [e.get('pip').hp, m.reaction, m.used.has('close-ranks'), m.shield?.hp === m.shield?.maxHp];
  });
  expect(await safe()).toEqual([6, false, true, true]);
  await resume();
  expect(await safe()).toEqual([6, false, true, true]);
});

for (const reduceMotion of [false, true]) test('Pip clears a guard and previews the opening' + (reduceMotion ? ' with reduced motion' : ''), async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: { ...PREMADES[1]!, level: 9, learned: ['cut-through'] }, at: { x: 8, y: 6 } }],
    foes: [{ id: 'orc-veteran', name: 'Gus', hp: 120, at: { x: 9, y: 6 } }],
  }, reduceMotion);
  await page.getByRole('tab', { name: 'Move' }).tap();
  const move = page.locator('[data-action=cut-through]');
  await move.tap();
  await settled(page, { x: 10, y: 6 });
  const to = await page.evaluate(() => window.redline.stage.screenOf({ x: 10, y: 6 }));
  await page.touchscreen.tap(to.x, to.y);
  await expect(page.locator('.tip')).toContainText('Off-guard · Gus');
  await expect(page.locator('.tip')).not.toContainText('Reactive Strike');
  expect(await lost(page, '.tip')).toEqual([]);
  await page.locator('.tip .go').tap();
  if (!reduceMotion) {
    await page.waitForFunction(() => {
      const { stage } = window.redline;
      const pip = stage.units.get('pip')!.actor, gus = stage.units.get('foe-0')!.actor;
      return pip.root.position.y > gus.height && !stage.units.get('pip')!.ring.visible
        && stage.units.get('pip')!.plate.hidden && stage.units.get('foe-0')!.plate.hidden;
    }, undefined, { timeout: 4500 });
  }
  const check = () => page.evaluate(() => {
    const { stage, battle } = window.redline;
    const { e } = battle!;
    const pip = stage.units.get('pip')!, gus = stage.units.get('foe-0')!;
    return [e.get('pip').pos.x, e.get('foe-0').effects.some(f => f.id === 'off-guard'), pip.actor.root.position.y,
      pip.ring.visible && !pip.plate.hidden && !gus.plate.hidden];
  });
  await expect.poll(check).toEqual([10, true, 0, true]);
  await resume();
  expect(await check()).toEqual([10, true, 0, true]);
  await page.getByRole('tab', { name: 'Move' }).tap();
  await expect(move).toHaveAttribute('aria-disabled', 'true');
});

test('Bellwire shows its cost to the prey, persists through reload and rings on a miss', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 1,
    party: [{ build: { ...PREMADES[4]!, level: 9, learned: ['bellwire'] }, at: { x: 8, y: 6 } }],
    foes: [{ id: 'orc-scrapper', against: 8, name: 'Gus', at: { x: 9, y: 6 } }],
  }, false);
  await page.locator('[data-action=hunt-prey]').tap();
  await page.locator('.line button', { hasText: 'Gus' }).tap();
  await expect(page.locator('.tip')).toContainText('Bellwire · −4 to next Strike');
  expect(await lost(page, '.tip')).toEqual([]);
  await page.locator('.tip .go').tap();
  const bell = () => page.evaluate(() => {
    const { stage, battle } = window.redline;
    const gus = battle!.e.get('foe-0');
    return [battle!.e.get('grukka').used.has('bellwire'), gus.maxHp - gus.hp,
      !!stage.units.get(gus.id)!.actor.root.getObjectByName('mark-bellwire')];
  });
  await expect.poll(bell).toEqual([true, 0, true]);
  await resume();
  expect(await bell()).toEqual([true, 0, true]);
  await page.locator('.end').tap();
  await expect.poll(bell).toEqual([true, 14, false]);
  await expect(page.locator('.end:visible')).toBeVisible();
  await resume();
  expect(await bell()).toEqual([true, 14, false]);
});

test('a courier can hand off a parcel, reload and follow the free Round Trip home', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 3,
    party: [
      { build: { ...deliveryHero(), level: 9, learned: ['round-trip'] }, at: { x: 2, y: 8 } },
      { build: PREMADES[0]!, at: { x: 6, y: 8 } },
    ],
    foes: [{ id: 'wolf', at: { x: 14, y: 8 } }],
  }, false);
  const square = async (x: number) => {
    await settled(page, { x, y: 8 });
    const p = await page.evaluate(x => window.redline.stage.screenOf({ x, y: 8 }), x);
    await page.touchscreen.tap(p.x, p.y);
  };
  await square(5);
  await page.locator('.tip .go').tap();
  await expect(page.locator('.whose .running')).toHaveText('+1d8');
  await page.getByRole('tab', { name: 'Attack' }).tap();
  await page.locator('[data-action=relay]').tap();
  await page.locator('.party-rail .hero', { hasText: 'Maren' }).tap();
  await page.locator('.tip .go').tap();
  await expect(page.locator('.whose .running')).toHaveText('Return');
  await resume();
  const move = page.getByRole('tab', { name: 'Move' });
  await expect(move).toHaveAttribute('title', 'Round Trip');
  await move.tap();
  const ticket = page.locator('[data-action=round-trip]');
  await ticket.tap();
  await square(2);
  await expect(page.locator('.tip')).toContainText('Free return · +1d8 Momentum');
  expect(await lost(page, '.tip')).toEqual([]);
  await page.locator('.tip .go').tap();
  await expect(page.locator('.whose .running')).toHaveText('+1d8');
  const check = () => page.evaluate(() => {
    const e = window.redline.battle!.e, c = e.get('you');
    return [c.pos.x, c.turn.actions, c.used.has('round-trip'), e.get('maren').effects.some(f => f.id === 'momentum')];
  });
  expect(await check()).toEqual([2, 2, true, true]);
  await resume();
  expect(await check()).toEqual([2, 2, true, true]);
  await move.tap();
  await expect(ticket).toHaveAttribute('aria-disabled', 'true');
});

test('Whistle Stop clears two foes past a friend and previews the safe cone', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 2, challenge: 'easy',
    party: [
      { build: { ...PREMADES[5]!, level: 9, learned: ['whistle-stop'] }, at: { x: 6, y: 6 } },
      { build: PREMADES[0]!, at: { x: 8, y: 7 } },
    ],
    foes: [
      { id: 'orc-veteran', name: 'Gus', hp: 120, at: { x: 7, y: 6 } },
      { id: 'orc-veteran', name: 'Tess', hp: 120, at: { x: 8, y: 6 } },
    ],
  }, false);
  const magic = page.getByRole('tab', { name: 'Magic' }), card = page.locator('[data-action="cast:whistle-stop:0"]');
  await magic.tap();
  await expect(card.locator('svg[data-spell="whistle-stop"]')).toBeVisible();
  await card.tap();
  await settled(page, { x: 10, y: 6 });
  const to = await page.evaluate(() => window.redline.stage.screenOf({ x: 10, y: 6 }));
  await page.touchscreen.tap(to.x, to.y);
  const tip = page.locator('.tip');
  await expect(tip).toContainText('2 foes caught');
  await expect(tip).toContainText('Foes only');
  await expect(tip).not.toContainText(/Maren|Reactive Strike/);
  expect(await lost(page, '.tip')).toEqual([]);
  await tip.locator('.go').tap();
  await page.waitForFunction(() => window.redline.stage.effects.root.getObjectByName('whistle-stop')?.visible);
  const outcome = () => page.evaluate(() => {
    const { e } = window.redline.battle!, m = e.get('maren');
    return [e.active!.turn.actions, e.get('foe-0').pos.x, e.get('foe-1').pos.x, m.hp === m.maxHp,
      !window.redline.stage.effects.root.getObjectByName('whistle-stop')];
  });
  await expect.poll(outcome, { timeout: 8500 }).toEqual([1, 9, 10, true, true]);
  await expect(card).toHaveAttribute('aria-disabled', 'true');
  await resume();
  expect(await outcome()).toEqual([1, 9, 10, true, true]);
});

test('Brannoch can ward Pip, see the ticket after a reload and save him on a critical hit', async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 107,
    party: [
      { build: { ...PREMADES[2]!, level: 9, learned: ['promised-return'] }, at: { x: 4, y: 7 } },
      { build: { ...PREMADES[1]!, level: 9 }, at: { x: 5, y: 7 }, state: { hp: 3 } },
    ],
    foes: [{ id: 'orc-scrapper', name: 'Gus', against: 6, at: { x: 6, y: 7 } }],
  }, false);
  await page.getByRole('tab', { name: 'Magic' }).tap();
  const card = page.locator('[data-action="cast:promised-return:0"]');
  await expect(card.locator('svg[data-spell="promised-return"]')).toBeVisible();
  await card.tap();
  await page.locator('.party-rail .hero', { hasText: 'Pip' }).tap();
  const tip = page.locator('.tip');
  await expect(tip).toContainText('Stay at 1 HP');
  expect(await lost(page, '.tip')).toEqual([]);
  await tip.locator('.go').tap();
  await page.waitForFunction(() => window.redline.stage.effects.root.getObjectByName('promised-return')?.visible);
  const check = () => page.evaluate(() => {
    const { stage, battle } = window.redline;
    const pip = battle!.e.get('pip');
    return [pip.hp, pip.wounded, !!stage.units.get('pip')!.actor.root.getObjectByName('mark-promised-return')];
  });
  await expect.poll(check).toEqual([3, 0, true]);
  await expect(card).toHaveAttribute('aria-disabled', 'true');
  await resume();
  expect(await check()).toEqual([3, 0, true]);
  await page.locator('.end').tap();
  await expect(page.locator('.whose')).toContainText('Pip', { timeout: 14000 });
  expect(await check()).toEqual([25, 0, false]);
  await resume();
  expect(await check()).toEqual([25, 0, false]);
});

for (const reduceMotion of [false, true]) test('Fold the Map shows the shock at departure' + (reduceMotion ? ' with reduced motion' : ''), async ({ page }) => {
  const resume = await trainingFight(page, {
    scene: 'metro', time: 'night', seed: 2, challenge: 'easy',
    party: [
      { build: { ...PREMADES[3]!, level: 9, learned: ['fold-the-map'] }, at: { x: 6, y: 6 } },
      { build: PREMADES[0]!, at: { x: 6, y: 7 } },
    ],
    foes: [
      { id: 'orc-veteran', name: 'Gus', hp: 120, at: { x: 7, y: 6 } },
      { id: 'orc-veteran', name: 'Tess', hp: 120, at: { x: 11, y: 7 } },
    ],
  }, reduceMotion);
  await page.getByRole('tab', { name: 'Magic' }).tap();
  const card = page.locator('[data-action="cast:fold-the-map:0"]');
  await expect(card.locator('svg[data-spell="fold-the-map"]')).toBeVisible();
  await card.tap();
  await settled(page, { x: 11, y: 6 });
  const to = await page.evaluate(() => window.redline.stage.screenOf({ x: 11, y: 6 }));
  await page.touchscreen.tap(to.x, to.y);
  const tip = page.locator('.tip');
  await expect(tip).toContainText('4d6 force where you leave · Gus');
  await expect(tip).not.toContainText(/Tess|Maren|Reactive Strike/);
  expect(await lost(page, '.tip')).toEqual([]);
  await tip.locator('.go').tap();
  if (!reduceMotion) await page.waitForFunction(() => window.redline.stage.effects.root.getObjectsByProperty('name', 'fold-the-map').filter(g => g.visible).length === 2);
  if (!reduceMotion) {
    await page.waitForFunction(() => window.redline.stage.units.get('foe-0')!.plate.style.visibility === 'hidden',
      undefined, { timeout: 1400 });
  }
  const result = () => page.evaluate(() => {
    const { stage, battle } = window.redline;
    const { e } = battle!, w = e.get('ilyrene'), m = e.get('maren'), gus = e.get('foe-0'), tess = e.get('foe-1');
    return [w.pos.x, w.turn.actions, stage.units.get(w.id)!.actor.root.position.x === stage.units.get(tess.id)!.actor.root.position.x,
      gus.hp < gus.maxHp, tess.hp === tess.maxHp, m.hp === m.maxHp, !stage.effects.root.getObjectByName('fold-the-map')];
  });
  const expected = [11, 2, true, true, true, true, true];
  await expect.poll(result).toEqual(expected);
  await expect(card).toHaveAttribute('aria-disabled', 'true');
  expect(await page.evaluate(() => [...window.redline.stage.units.values()].some(u => u.plate.style.visibility === 'hidden'))).toBe(false);
  await resume();
  expect(await result()).toEqual(expected);
});

test('the character sheet explains where to find a field lesson and the spellbook has both ranks', async ({ page }) => {
  await page.setViewportSize({ width: 344, height: 570 });
  await openStory(page, 'driving', tale(['ilyrene'], w => {
    w.end('open');
    w.tale.level = 9;
    w.flag('driver-lesson');
    w.flag('pupil-student');
  }), 7, { largeText: true, reduceMotion: true });
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  await pack.getByRole('button', { name: 'Character sheet' }).tap();
  await expect(pack.locator('.pack-info', { hasText: 'Close Ranks' })).toContainText('Reaction · When a blow lands');
  await pack.getByRole('button', { name: 'Ilyrene Vash' }).tap();
  await expect(pack.locator('.pack-info', { hasText: 'Fold the Map' })).toContainText('Magic · 1 action');
  await expect(pack.locator('.spell-list details:has(svg[data-spell="gravity-well"])')).toHaveCount(1);
  const trip = pack.locator('.spell-list details:has(svg[data-spell="fold-the-map"])');
  await trip.locator('summary').tap();
  await expect(trip).toContainText('Teleport 30 ft');
  await expect(trip).toContainText('4d6 force');
  for (const entry of [trip, pack.locator('.pack-info', { hasText: 'Fold the Map' })]) {
    await entry.scrollIntoViewIfNeeded();
    await expect(entry).toBeInViewport({ ratio: 0.98 });
    expect(await entry.evaluate(t => t.scrollWidth <= t.clientWidth)).toBe(true);
  }
});

test('the night ferry · open the chest, correct a missed light, fold and finish the return trip', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 344, height: 605 });
  await openStory(page, 'night-ferry', tale(['pip', 'grukka', 'brannoch'], w => {
    w.end('relieved'); w.tale.level = 9; w.flag('ferry-crossed'); w.flag('ferry-pass');
  }), 37, { largeText: true, reduceMotion: true });
  const lit = () => page.evaluate(() => ['star', 'gull', 'bell'].map(id => window.redline.stage.world.getObjectByName('lit-' + id)?.visible));
  await reach(page, '.dialogue:has-text("platform blinks") .next');
  await expect(page.locator('.dialogue')).toContainText('Saucer!');
  await reach(page, '[data-choice=step-aboard]');
  await reach(page, '.dialogue:has-text("read backwards") .next');
  await expect(page.locator('.marker:visible')).toHaveCount(5);
  await reach(page, '.marker:has-text("Open ferry chest")');
  await expect(page.locator('.dialogue')).toContainText('eight silver', { timeout: 15_000 });
  await reach(page, '.dialogue:has-text("Stamp") .next');
  await reach(page, '.dialogue:has-text("blow bubbles") .next');
  await expect(page.locator('.marker:has-text("Fight the Mudhook")')).toBeVisible();
  // A tap passing through the gap under a large creature still hits its far foot.
  await page.evaluate(() => window.redline.stage.onClick({ cell: { x: 13, y: 5 }, unit: null, x: 0, y: 0, touch: true }, 0));
  await expect(page.locator('[data-choice=use-lamps]')).toBeVisible({ timeout: 15_000 });
  expect(await page.evaluate(() => window.redline.heroes.filter(({ pos: p }) =>
    (p.x === 12 || p.x === 13) && (p.y === 4 || p.y === 5)).map(c => c.name))).toEqual([]);
  await reach(page, '[data-choice=use-lamps]');
  await reach(page, '.marker:has-text("Star lamp")');
  await expect(page.locator('.dialogue')).toContainText('point of light', { timeout: 15_000 });
  expect(await lit()).toEqual([true, false, false]);
  await reach(page, '.marker:has-text("Bell lamp")');
  await expect(page.locator('.dialogue')).toContainText('bird before the bell', { timeout: 15_000 });
  await page.setViewportSize({ width: 720, height: 382 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('bird before the bell');
  expect(await lit()).toEqual([true, false, false]);
  await reach(page, '.dialogue:has-text("bird before the bell") .next');
  await expect(page.locator('.marker:has-text("Open ferry chest")')).toHaveCount(0);
  await reach(page, '.marker:has-text("Gull lamp")');
  await expect(page.locator('.dialogue')).toContainText('brass gull', { timeout: 15_000 });
  expect(await lit()).toEqual([true, true, false]);
  await reach(page, '.marker:has-text("Bell lamp")');
  await expect(page.locator('.dialogue')).toContainText('tremendous clang', { timeout: 15_000 });
  expect(await lit()).toEqual([true, true, true]);
  await reach(page, '[data-choice=ferry-hill]');
  await reach(page, '.dialogue:has-text("complain about the wait") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('ferry-hill');
  const t = (await saved(page)).tale;
  expect(t.pack?.filter(item => item.source === 'Ferry chest')).toHaveLength(1);
  expect(t.flags).toEqual(expect.arrayContaining(['ferry-box', 'cast-off']));
});

test('Saucer can take the last load up on the common', async ({ page }) => {
  await page.setViewportSize({ width: 368, height: 626 });
  await openStory(page, 'common', tale(['grukka'], w => {
    w.end('dark'); w.tale.level = 9;
    for (const f of ['crew-operators', 'selas-coat', 'last-driver', 'ferry-hill', 'cast-off']) w.flag(f);
  }), 53, { reduceMotion: true });
  await reach(page, '[data-choice=birth-ask]');
  await reach(page, '[data-choice=coat-mark]');
  await reach(page, '.marker:has-text("Choose one load")');
  await reach(page, '[data-choice=cart-seed]');
  await reach(page, '[data-choice=deck-load]');
  await expect(page.locator('.dialogue')).toContainText('top of the hill');
  const landing = () => page.evaluate(() => {
    const ferry = window.redline.stage.world.getObjectByName('fell-landing');
    return [ferry?.visible, !!ferry?.getObjectByName('saucer-head'), !!ferry?.getObjectByName('beacon-gull'), ferry?.getObjectByName('fell-aboard-flock')?.visible ?? false];
  });
  expect(await landing()).toEqual([true, true, true, false]);
  await reach(page, '.dialogue:has-text("top of the hill") .next');
  await expect(page.locator('.dialogue')).toContainText('all twelve feet');
  expect(await landing()).toEqual([true, true, true, true]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.dialogue')).toContainText('a trot');
  expect(await landing()).toEqual([true, true, true, true]);
  await reach(page, '.dialogue:has-text("a trot") .next');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('fell-flock')?.visible)).toBe(false);
});

test('the bell sent downriver calls off the eels without a fight', async ({ page }) => {
  await page.setViewportSize({ width: 716, height: 360 });
  await openStory(page, 'keep-talking', tale([], w => {
    w.end('open'); w.tale.level = 10;
    for (const f of ['ferry-river', 'broke-iron', 'free-hand', 'wet-wire', 'lock-open', 'em-called']) w.flag(f);
  }), 191, { reduceMotion: true });
  await reach(page, '[data-choice=em-ask]');
  await reach(page, '[data-choice=listen-eels]');
  await reach(page, '.dialogue:has-text("life ring under the phone") .next');
  const buoy = () => page.evaluate(() => {
    const world = window.redline.stage.world;
    return ['lock-buoy', 'lock-floating'].map(n => !!world.getObjectByName(n)?.visible);
  });
  expect(await buoy()).toEqual([true, false]);
  await reach(page, '[data-choice=ring-buoy]');
  await expect(page.locator('.dialogue')).toContainText('bright tails');
  expect(await buoy()).toEqual([false, true]);
  const shoal = () => page.evaluate(() => {
    const { world, units } = window.redline.stage;
    const fish = world.getObjectByName('lock-floating')?.getObjectByName('bright-tails');
    return !!fish && !units.has('foe-0');
  });
  expect(await shoal()).toBe(true);
  await reach(page, '.dialogue:has-text("through the stars") .next');
  await expect(page.locator('.dialogue')).toContainText('last tail');
  expect(await buoy()).toEqual([false, false]);
  expect(await page.evaluate(() => window.redline.stage.units.has('foe-0'))).toBe(false);
});

test('leave the night ferry to the boatmen and stay on the school train', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 355 });
  await openStory(page, 'night-ferry', tale([], w => { w.end('open'); w.tale.level = 9; }), 17);
  await reach(page, '[data-choice=next-boat]');
  await reach(page, '.dialogue:has-text("bolt cutter") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('sent-launch');
});

test('a solo passenger can light the return lamps and send Saucer downriver', async ({ page }) => {
  await page.setViewportSize({ width: 347, height: 573 });
  await openStory(page, 'night-ferry', tale([], w => { w.end('open'); w.tale.level = 9; }), 77);
  await reach(page, '[data-choice=step-aboard]');
  for (const [name, clue] of [['Star', 'point of light'], ['Gull', 'brass gull'], ['Bell', 'tremendous clang']] as const) {
    await reach(page, '.marker:has-text("' + name + ' lamp")');
    await expect(page.locator('.dialogue')).toContainText(clue, { timeout: 15_000 });
  }
  await reach(page, '[data-choice=last-pay]');
  await expect(page.locator('.dialogue')).toContainText('eight silver');
  await reach(page, '.dialogue:has-text("blow bubbles") .next');
  await expect(page.locator('[data-choice=last-pay]')).toHaveCount(0);
  await reach(page, '[data-choice=ferry-river]');
  await reach(page, '.dialogue:has-text("six little boats") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('ferry-river');
});

test('fight the Mudhook on a foldable, resume the battle and give the ferry a destination', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 752, height: 810 });
  await openStory(page, 'night-ferry', tale(['pip', 'ilyrene', 'grukka'], w => {
    w.end('open'); w.tale.level = 9;
  }), 31, { reduceMotion: true, challenge: 'easy' });
  await reach(page, '[data-choice=step-aboard]');
  await reach(page, '.marker:has-text("Fight the Mudhook")');
  await reach(page, '[data-choice=fight-iron]');
  const endTurn = page.locator('.end:visible');
  await expect(endTurn).toBeVisible({ timeout: 20_000 });
  const anchor = () => page.evaluate(() => {
    const { battle, stage } = window.redline;
    return { goal: battle?.e.goal, winch: !!stage.units.get('foe-0')?.actor.root.getObjectByName('winding-drum'),
      passengers: stage.units.has('extra-nico') || stage.units.has('extra-flowers') };
  });
  expect(await anchor()).toEqual({ goal: { kind: 'leader', id: 'foe-0' }, winch: true, passengers: false });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(endTurn).toBeVisible({ timeout: 20_000 });
  expect((await anchor()).winch).toBe(true);
  await playFight(page);
  await expect(page.locator('.dialogue')).toContainText('drum splits');
  await reach(page, '[data-choice=ferry-river]');
  await reach(page, '.dialogue:has-text("complain about the wait") .next');
  await expect.poll(async () => (await saved(page)).tale.flags).toContain('broke-iron');
});

test('a pair of Masterworks can be inspected, worn, and carried into a fight on a folding phone', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 610 });
  await openStory(page, 'night-ferry', tale([], w => {
    w.end('open'); w.tale.level = 9;
    w.you.items = { 'healing-potion': 1 };
    w.tale.pack = [{ id: 'glasshouse', source: 'Battle', stamp: 'aid' }, { id: 'mitt', source: 'Battle', stamp: 'porter' }];
  }), 53, { reduceMotion: true, lessons: false });
  await reach(page, '[data-choice=step-aboard]');
  await reach(page, '.dialogue:has-text("End with a sound") .next');
  await page.locator('.open-pack').tap();
  const pack = page.locator('.pack');
  await expect(pack.locator('.pack-item[data-tier=Masterwork]')).toHaveCount(2);
  for (const id of ['mitt', 'glasshouse']) {
    const name = BOONS[id]!.name;
    await pack.getByRole('button', { name: 'Inspect ' + name, exact: true }).tap();
    await expect(page.locator('.inspect-find')).toHaveAttribute('data-tier', 'Masterwork');
    await page.getByRole('button', { name: 'Put back' }).tap();
    await pack.getByRole('button', { name: 'Equip ' + name, exact: true }).tap();
  }
  await expect(pack.locator('.pack-items')).toContainText('Minor Healing Potion ×3');
  await pack.locator('[data-back]').tap();
  await reach(page, '.marker:has-text("Fight the Mudhook")');
  await reach(page, '[data-choice=fight-iron]');
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 15000 });
  await page.setViewportSize({ width: 747, height: 361 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).tap();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 15000 });
  const gear = await page.evaluate(() => {
    const { stage, battle } = window.redline;
    const actor = stage.units.get('you')!.actor.root;
    const hero = battle!.e.get('you');
    return [hero.items['healing-potion'], ...['glasshouse', 'mitt'].map(id => hero.feats.has(id)),
      !!actor.getObjectByName('worn-glasshouse')?.getObjectByName('ink-aid'),
      !!actor.getObjectByName('worn-mitt')?.getObjectByName('ink-porter')];
  });
  expect(gear).toEqual([3, true, true, true, true]);
});
