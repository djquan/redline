import { expect, open, playFight, test } from './play';

const riding = { timeout: 60_000 };
const board = async (page: import('@playwright/test').Page) => { await open(page); await page.getByRole('button', { name: /^Last Train/ }).click(); await expect(page.locator('.ticket')).toHaveCount(2); };
const softenFoes = (page: import('@playwright/test').Page) => page.evaluate(() => { const { e } = window.redline.battle!; for (const c of [...e.creatures, ...e.late.map((x) => x.c)]) if (c.side === 'foe') { c.hp = 1; c.ac = 1; } });

test('a stop is ridden, won, and leaves its mark on the next', async ({ page }) => {
  await board(page);
  await page.locator('.ticket').last().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await softenFoes(page);
  await playFight(page);
  await page.getByRole('button', { name: 'Back aboard' }).click();
  await expect(page.locator('.find')).toContainText('Who carries it?');
  await page.getByRole('button', { name: 'Take it' }).first().click();
  await expect(page.locator('.seat .found')).toHaveCount(1);
  await expect(page.locator('.map .past')).toHaveCount(1);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train.*stop 2 of 6/ }).click();
  await expect(page.locator('.seat .found')).toHaveCount(1);
});

test('closing the page in the middle of a stop goes back into the same fight', async ({ page }) => {
  await board(page);
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  const facts = () => page.evaluate(() => { const { e } = window.redline.battle!; return [e.round, e.active!.id, ...e.creatures.map((c) => [c.id, c.hp, c.pos.x, c.pos.y])]; });
  const before = await facts();
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  expect(await facts()).toEqual(before);
});

test('giving up asks first, then starts again from the first stop', async ({ page }) => {
  await board(page);
  await expect(page.getByRole('button', { name: 'Give up' })).toHaveCount(0);
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await page.getByRole('button', { name: 'Give up' }).click();
  await page.getByRole('button', { name: 'Keep going' }).click();
  await expect(page.locator('.ticket')).toHaveCount(2);
  await page.getByRole('button', { name: 'Give up' }).first().click();
  await page.locator('.modal').getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('button', { name: /^Last Train.*Six stops/ })).toBeVisible();
});
