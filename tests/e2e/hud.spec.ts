import { Timeline } from '../../src/game/timeline';
import { PREMADES } from '../../src/rules/premades';
import type { Page } from '@playwright/test';
import { enter, expect, open, tale, test } from './play';

async function fight(page: Page) {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
}

test('the leave question owns keyboard input until dismissed', async ({ page }) => {
  await fight(page);
  const state = () => page.evaluate(() => {
    const { line, e } = window.redline.battle!;
    return { actor: e.active!.id, answers: line.answers, position: e.active!.pos };
  });
  const before = await state(), leave = page.getByRole('button', { name: 'Leave fight' });
  await leave.click();
  for (const key of ['e', 'u', '2', 'y', 'n', 'g', 'ArrowRight']) await page.keyboard.press(key);
  expect(await state()).toEqual(before);
  const question = page.getByRole('dialog', { name: 'Leave the fight?' });
  await expect(question).toBeVisible();
  await page.locator('.end').evaluate(button => button.focus());
  await expect(question.getByRole('button', { name: 'Keep fighting' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(leave).toBeFocused();
  await leave.click();
  await page.keyboard.press('Escape');
  await expect(leave).toBeFocused();
  await leave.click();
  await page.goBack();
  await expect(question).toHaveCount(0);
  expect(await state()).toEqual(before);
});

test('all laptop menu destinations fit with and without resume rows', async ({ page }) => {
  await open(page);
  const menu = page.locator('.route button');
  for (const count of [7, 9]) {
    if (count === 9) {
      await fight(page);
      await page.evaluate(t => {
        const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
        localStorage.setItem(k, JSON.stringify({ ...s, chapter: 'crypt', tale: t, trail: { tale: t, luck: [], entries: [] } }));
      }, tale(['maren']));
      await page.reload();
    }
    await expect(menu).toHaveCount(count);
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of [[1280, 720], [1366, 768], [1280, 800], [1440, 900]] as const) {
      await page.setViewportSize({ width, height });
      expect(await menu.evaluateAll(buttons => buttons.filter(b => {
        const r = b.getBoundingClientRect();
        return r.top < 0 || r.bottom > innerHeight || !b.contains(document.elementFromPoint(r.x + 50, r.y + r.height / 2));
      }).map(b => b.textContent)), width + '×' + height).toEqual([]);
    }
  }
  await page.addStyleTag({ content: '.route b, .route span { font-size: 28px }' });
  await menu.first().focus();
  for (let n = 1; n < 9; n++) await page.keyboard.press('Tab');
  await expect(menu.last()).toBeFocused();
  await expect(menu.last()).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible();
});

test('a keyboard player can inspect initiative, choose a square and finish a turn', async ({ page }) => {
  await fight(page);
  const first = page.getByRole('list', { name: 'Initiative order' }).getByRole('button').first();
  await expect(first).toHaveAccessibleName('Brannoch Emberhand');
  await first.press('Enter');
  await expect(page.locator('.dossier h2')).toHaveText('Brannoch Emberhand');
  await first.press('Enter');
  await page.locator('[data-action^="cast:guidance:"]').press('Enter');
  await page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Maren Holt' }).press('Enter');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('maren').effects.some(effect => effect.id === 'guidance'))).toBe(true);
  await expect(page.getByRole('tab', { name: 'Move' })).toHaveAttribute('aria-selected', 'false');
  await page.getByRole('tab', { name: 'Move' }).press('Enter');
  await page.locator('[data-action=stride]').press('Enter');
  const step = await page.evaluate(() => {
    const e = window.redline.battle!.e, c = e.active!;
    const p = [...e.walks(c, 5).values()].map(w => w.path.at(-1)!).find(p => Math.abs(p.x - c.pos.x) + Math.abs(p.y - c.pos.y) === 1)!;
    return { p, key: p.x > c.pos.x ? 'ArrowRight' : p.x < c.pos.x ? 'ArrowLeft' : p.y > c.pos.y ? 'ArrowDown' : 'ArrowUp', id: c.id };
  });
  await page.keyboard.press('g');
  await page.keyboard.press(step.key);
  await expect(page.getByRole('application', { name: /Battle map/ })).toBeFocused();
  await expect(page.locator('.tip')).toContainText('5 feet');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(id => window.redline.battle!.e.get(id).pos, step.id)).toEqual(step.p);
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.e.active!.id)).not.toBe(step.id);
});

test('opening spell forms fit on a laptop and overflow is signposted on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fight(page);
  const acts = page.locator('.acts');
  expect(await acts.evaluate(box => box.clientHeight >= box.scrollHeight)).toBe(true);
  await page.setViewportSize({ width: 344, height: 882 });
  await expect(page.locator('.more-actions')).toBeVisible();
  await acts.evaluate(box => { box.scrollTop = box.scrollHeight; });
  await expect(page.locator('.more-actions')).toBeHidden();
});

test('the train warning keeps the objective visible and identifies exposed riders', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await page.getByRole('button', { name: 'Leave it' }).click();
  await expect(page.locator('.ticket')).toHaveCount(2);
  await page.evaluate(() => {
    const key = 'redline.save.v1', s = JSON.parse(localStorage.getItem(key)!);
    Object.assign(s.run, { seed: 33, cleared: 5, at: null, aboard: null });
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await page.locator('.ticket').click();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continue' }).click();
  const ending = page.locator('.end:visible');
  for (let i = 0; i < 5; i++) {
    await expect(ending).toBeEnabled({ timeout: 30000 });
    if (await page.evaluate(() => window.redline.battle!.e.express !== null)) break;
    await ending.click();
  }
  await expect(page.locator('.goal')).toHaveText('Defeat the Motorman');
  await expect(page.locator('.train-due .wide')).toBeVisible();
  await expect(page.locator('.train-due')).toContainText('on the Motorman’s turn');
  await page.locator('.train-due').click();
  await expect(page.locator('.dossier .wave div')).toHaveCount(await page.locator('.party-rail .in-lane').count());
  await page.getByRole('button', { name: 'Back to the fight' }).click();
  await expect(page.locator('.party-rail .in-lane').first()).toBeVisible();
  for (const [width, height] of [[344, 882], [751, 390]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.train-due')).toBeInViewport();
    expect(await page.evaluate(() => document.querySelector('.state')!.getBoundingClientRect().bottom <= document.querySelector('.party-rail')!.getBoundingClientRect().top)).toBe(true);
  }
});

test('closing a note returns to the leave question without dismissing it', async ({ page }) => {
  await open(page, 7, { notes: true });
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  const leave = page.getByRole('button', { name: 'Leave fight' });
  await leave.click();
  const question = page.locator('.modal:not(.pad)'), note = question.getByRole('button', { name: 'Write a note' });
  await note.click();
  const writing = page.getByRole('textbox', { name: 'Your note' });
  await writing.fill('e u y');
  await question.locator('[data-answer=stay]').evaluate(b => b.focus());
  await expect(writing).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(note).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(writing).toHaveValue('e u y');
  await page.goBack();
  await expect(note).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(leave).toBeFocused();
  expect(await page.evaluate(() => window.redline.battle!.line.answers)).toEqual([]);
});

test('a keyboard runner can collect the plug and connect from beside the socket', async ({ page }) => {
  await open(page, 1, { lessons: false, reduceMotion: true });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: { ...PREMADES[4]!, level: 10 }, at: { x: 4, y: 5 } }],
    foes: [{ id: 'giant-rat', at: { x: 19, y: 5 } }],
    goal: { kind: 'relay', sites: [{ x: 5, y: 5 }, { x: 8, y: 5 }] },
  });
  await page.evaluate(f => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: f } }));
  }, fight.save());
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  const find = page.locator('.find-cable');
  await expect(find).toHaveText('Find cable');
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.keyboard.press('g');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('application')).toContainText('Take cable · 1 action');
  await page.keyboard.press('Enter');
  await expect(find).toHaveText('Find socket');
  // The objective updates during pickup, before the next action bar accepts input.
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await page.keyboard.press('g');
  await expect(page.getByRole('application')).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('application')).toContainText('Move and plug in · 2 actions');
  await page.keyboard.press('Enter');
  await expect(page.locator('.modal')).toContainText('line is live');
});
