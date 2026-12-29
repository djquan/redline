import { type Page, expect, test as base } from '@playwright/test';
import type { App } from '../../src/game/app';
import { SeededRng } from '../../src/rules/core';
import { randomBuild } from '../../src/rules/premades';
import type { ChapterLog } from '../../src/story/history';
import type { Entry } from '../../src/story/journal';
import { type Mate, type Tale, World, newTale } from '../../src/story/world';

declare global { interface Window { redline: App } }

/** Every test fails if the page logs an error or throws. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await use(page);
    expect(errors).toEqual([]);
  },
});
export { expect };

export async function open(page: Page, seed = 7, settings: Record<string, unknown> = {}) {
  await page.goto(`/?seed=${seed}`);
  await page.evaluate((s) => localStorage.setItem('redline.save.v1', JSON.stringify({ settings: { pace: 12, quality: 'low', reactions: 'always', autoEnd: true, ...s } })), settings);
  await page.reload();
  await expect(page.getByRole('button', { name: /Begin the story/ })).toBeVisible();
  await page.waitForFunction(() => window.redline.heroes.length > 0);
}
export const enter = async (page: Page) => { await open(page); await page.getByRole('button', { name: /^Sandbox/ }).click(); };

/** Starts a new story as the first stranger on offer. */
export async function begin(page: Page) {
  await page.getByRole('button', { name: /Begin the story/ }).click();
  await page.locator('.member[data-hero] button').first().click();
}
/** A story with these companions, told by somebody the test always knows. */
export function tale(mates: Mate[], shape: (w: World) => void = () => {}): Tale {
  const rng = new SeededRng(5), w = new World(newTale({ ...randomBuild('you', () => rng.next(), { cls: 'fighter', ancestry: 'human' }), name: 'Tam Ashby' }));
  for (const m of mates) w.join(m);
  shape(w);
  return w.tale;
}
/** Leave Continue on the title screen without preloading the chapter’s models. */
export async function prepareStory(page: Page, chapter: string, told: Tale, seed = 7, settings: Record<string, unknown> = {}) {
  await open(page, seed, settings);
  await page.evaluate(([c, t]) => { const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!); localStorage.setItem(k, JSON.stringify({ ...s, chapter: c, tale: t, trail: { tale: t, luck: [], entries: [] } })); }, [chapter, told] as const);
  await page.reload();
}

/** Opens the story at the start of a chapter. */
export async function openStory(page: Page, chapter: string, told = tale(['maren', 'brannoch', 'pip']), seed = 7, settings: Record<string, unknown> = {}) {
  await prepareStory(page, chapter, told, seed, settings);
  await page.getByRole('button', { name: /^Continue/ }).click();
}
export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!) as { chapter: string | null; chapters: ChapterLog[]; tale: Tale; trail: { entries: Entry[] }; endings: string[] });

/** Read actual visible attachments, including their wearer and the moving bone. */
export const worn = (page: Page) => page.evaluate(() => {
  const items: string[] = [];
  for (const [id, { actor }] of window.redline.stage.units) actor.root.traverseVisible(part => {
    if (part.name.startsWith('worn-')) items.push([id, part.name.slice(5), part.parent?.name].join('/'));
  });
  return items.sort();
});

interface Spot { x: number; y: number }

/** Scrolls a square to the middle of the screen, the way a player would drag the map, and returns where it is. */
export async function reveal(page: Page, cell: Spot): Promise<Spot> {
  await page.evaluate((p) => { window.redline.stage.look(p, true); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, cell);
  return page.evaluate((p) => window.redline.stage.screenOf(p), cell);
}
export async function clickSquare(page: Page, cell: Spot) { const at = await reveal(page, cell); await page.mouse.move(at.x, at.y); await page.mouse.click(at.x, at.y); }

const ATTACK_SPELLS = ['electric-arc', 'divine-lance', 'telekinetic-projectile', 'ignition', 'void-warp', 'needle-darts'];

/** Takes one decision with the mouse and keyboard, like a player who mostly walks up to things and hits them. */
export async function playAction(page: Page) {
  const board = await page.evaluate(() => {
    const e = window.redline.battle!.e, me = e.active!, near = e.enemies(me).map((c) => ({ ...c.pos, gap: e.gap(me, c) })).sort((a, b) => a.gap - b.gap);
    return { me: me.pos, acts: me.turn.actions, foe: near[0] };
  });
  if (!board.foe || !board.acts) { await page.keyboard.press('e'); return; }
  const magic = page.getByRole('tab', { name: 'Magic' });
  if (board.acts >= 2 && (await magic.count())) {
    await magic.click();
    for (const id of ATTACK_SPELLS) {
      const spell = page.locator(`.act[data-action^="cast:${id}:"]:not([aria-disabled])`).first();
      if (!(await spell.count())) continue;
      await spell.click();
      const at = await reveal(page, board.foe);
      await page.mouse.move(at.x, at.y);
      if (await page.locator('.tip:visible .odds').count()) { await page.mouse.click(at.x, at.y); const confirm = page.getByRole('button', { name: /^Cast at/ }); if (await confirm.count()) await page.keyboard.press('Enter'); return; }
      await page.keyboard.press('Escape');
    }
  }
  const at = await reveal(page, board.foe);
  await page.mouse.move(at.x, at.y);
  if (await page.locator('.tip:visible .odds').count()) { await page.mouse.click(at.x, at.y); return; }
  const steps = [];
  for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) { const p = { x: board.me.x + dx, y: board.me.y + dy }; if (dx || dy) steps.push({ p, d: Math.max(Math.abs(p.x - board.foe.x), Math.abs(p.y - board.foe.y)) + Math.min(Math.abs(p.x - board.foe.x), Math.abs(p.y - board.foe.y)) / 2 }); }
  const here = Math.max(Math.abs(board.me.x - board.foe.x), Math.abs(board.me.y - board.foe.y));
  for (const { p, d } of steps.sort((a, b) => a.d - b.d).slice(0, 40)) {
    if (d > here + 2) break;
    const s = await reveal(page, p);
    await page.mouse.move(s.x, s.y);
    if (await page.locator('.tip:visible b', { hasText: /^\d+ feet$/ }).count()) { await page.mouse.click(s.x, s.y); return; }
  }
  await page.keyboard.press('e');
}

const turnReady = (page: Page) => page.locator('.end:visible, .modal:visible, .dialogue:visible').first();

/** Plays until the fight is over. Resolves once something other than the action bar is waiting for an answer. */
export async function playFight(page: Page, most = 400, turnTimeout = 60_000) {
  for (let i = 0; i < most; i++) {
    await turnReady(page).waitFor({ timeout: turnTimeout });
    if (!(await page.locator('.end:visible').count())) return;
    await playAction(page);
  }
  throw new Error('The fight never ended');
}

/** Use only Stride and Light signal until the fight gives way to the next screen. */
export async function lightSignals(page: Page) {
  const ready = page.locator('.end:visible, .modal:visible, .dialogue:visible').first();
  for (let i = 0; i < 30; i++) {
    await ready.waitFor({ timeout: 30_000 });
    if (await page.locator('.modal:visible, .dialogue:visible').count()) return;
    const turn = await page.evaluate(() => {
      const b = window.redline.battle!, e = b.e, c = e.active!;
      const ready = !e.tickets || e.tickets.ready(e);
      const unlit = e.signals.filter(s => !s.lit && ready);
      const gap = (p: {x:number; y:number}) => Math.min(...unlit.map(s => Math.hypot(p.x - s.at.x, p.y - s.at.y)));
      const steps = [...e.walks(c, e.speed(c)).values()].map(w => w.path.at(-1)!).sort((a,b) => gap(a) - gap(b));
      return { can: ready && !!e.nearbySignal(c.pos), step: unlit.length ? steps[0] : null, moves: b.line.answers.length, left: c.turn.actions };
    });
    if (turn.can && turn.left) {
      await page.getByRole('tab', { name: 'Gear' }).click();
      await page.locator('[data-action=light-signal]').click();
    } else if (turn.left && turn.step) {
      await page.getByRole('tab', { name: 'Move' }).click();
      await page.locator('[data-action=stride]').click();
      await clickSquare(page, turn.step);
    } else await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length ?? 500)).toBeGreaterThan(turn.moves);
  }
  throw new Error('The crew never saw the green lights');
}
