import { type Page, expect, test as base } from '@playwright/test';
import type { App } from '../../src/game/app';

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

interface Spot { x: number; y: number }

/** Scrolls a square to the middle of the screen, the way a player would drag the map, and returns where it is. */
async function reveal(page: Page, cell: Spot): Promise<Spot> {
  await page.evaluate((p) => { window.redline.stage.look(p, true); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, cell);
  return page.evaluate((p) => window.redline.stage.screenOf(p), cell);
}
export async function clickSquare(page: Page, cell: Spot) { const at = await reveal(page, cell); await page.mouse.move(at.x, at.y); await page.mouse.click(at.x, at.y); }

const ATTACK_SPELLS = ['electric-arc', 'divine-lance', 'telekinetic-projectile', 'ignition', 'void-warp', 'needle-darts'];

/** Takes one decision with the mouse and keyboard, like a player who mostly walks up to things and hits them. */
async function act(page: Page) {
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
      if (await page.locator('.tip .odds').count()) { await page.mouse.click(at.x, at.y); const confirm = page.getByRole('button', { name: /^Cast at/ }); if (await confirm.count()) await page.keyboard.press('Enter'); return; }
      await page.keyboard.press('Escape');
    }
  }
  const at = await reveal(page, board.foe);
  await page.mouse.move(at.x, at.y);
  if (await page.locator('.tip .odds').count()) { await page.mouse.click(at.x, at.y); return; }
  const steps = [];
  for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) { const p = { x: board.me.x + dx, y: board.me.y + dy }; if (dx || dy) steps.push({ p, d: Math.max(Math.abs(p.x - board.foe.x), Math.abs(p.y - board.foe.y)) + Math.min(Math.abs(p.x - board.foe.x), Math.abs(p.y - board.foe.y)) / 2 }); }
  const here = Math.max(Math.abs(board.me.x - board.foe.x), Math.abs(board.me.y - board.foe.y));
  for (const { p, d } of steps.sort((a, b) => a.d - b.d).slice(0, 40)) {
    if (d > here + 2) break;
    const s = await reveal(page, p);
    await page.mouse.move(s.x, s.y);
    if (await page.locator('.tip b', { hasText: /^\d+ feet$/ }).count()) { await page.mouse.click(s.x, s.y); return; }
  }
  await page.keyboard.press('e');
}

const turnReady = (page: Page) => page.locator('.end:visible, .modal:visible, .dialogue:visible').first();

/** Plays until the fight is over. Resolves once something other than the action bar is waiting for an answer. */
export async function playFight(page: Page, most = 400) {
  for (let i = 0; i < most; i++) {
    await turnReady(page).waitFor({ timeout: 60_000 });
    if (!(await page.locator('.end:visible').count())) return;
    await act(page);
  }
  throw new Error('The fight never ended');
}
