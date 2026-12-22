import { clickSquare, expect, open, playFight, test } from './play';

const enter = async (page: import('@playwright/test').Page) => { await open(page); await page.getByRole('button', { name: /^Sandbox/ }).click(); };

for (const scene of ['tavern', 'ruin', 'crypt', 'metro', 'mall', 'georgetown', 'rift']) {
  test(`a fight starts in ${scene}`, async ({ page }) => {
    await enter(page);
    await page.locator(`[data-scene=${scene}]`).click();
    await page.locator('[data-roll=moderate]').click();
    await expect(page.locator('.threat b')).toHaveText(/Low|Moderate/);
    await page.getByRole('button', { name: 'Fight', exact: true }).click();
    await expect(page.locator('.end:visible, .modal:visible').first()).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.line li').first()).toBeVisible();
  });
}

test('a whole fight plays out with the mouse and keyboard', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await playFight(page);
  await expect(page.locator('.modal h2')).toHaveText(/The party (stands|falls)/);
  await expect.poll(() => page.evaluate(() => window.redline.stage.effects.root.children.length), { message: 'every effect cleans up after itself' }).toBe(0);
  await page.getByRole('button', { name: 'Fight it again' }).click();
  await expect(page.locator('.end')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.round')).toHaveText('Round 1');
});

test('reactions ask first when the player wants them to', async ({ page }) => {
  await open(page, 3, { reactions: 'ask' });
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  const prompt = page.locator('.prompt'), end = page.locator('.end:visible, .modal:visible').first();
  for (let i = 0; i < 40; i++) {
    await prompt.or(end).first().waitFor({ timeout: 60_000 }).catch(() => {});
    if (await prompt.isVisible()) break;
    if (await page.locator('.modal').count()) throw new Error('The fight ended without one reaction');
    if (await page.locator('.end').count()) await page.keyboard.press('e');
    await page.waitForTimeout(50);
  }
  await expect(prompt).toContainText('Use');
  await page.keyboard.press('n');
  await expect(prompt).toBeHidden();
});

test('leaving a fight goes back to the setup', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sandbox' })).toBeVisible();
  await expect(page.locator('.hud')).toBeHidden();
});

test('the party walks where you click, then fights from there', async ({ page }) => {
  await enter(page);
  await page.locator('[data-scene=mall]').click();
  await page.getByRole('button', { name: 'Walk around' }).click();
  await expect(page.getByRole('button', { name: 'Start the fight' })).toBeVisible({ timeout: 30_000 });
  const from = await page.evaluate(() => ({ ...window.redline.heroes[0]!.pos }));
  await clickSquare(page, { x: from.x + 3, y: from.y });
  await expect.poll(() => page.evaluate(() => window.redline.heroes[0]!.pos)).toEqual({ x: from.x + 3, y: from.y });
  await page.getByRole('button', { name: 'Start the fight' }).click();
  await expect(page.locator('.end:visible').first()).toBeVisible({ timeout: 60_000 });
});

test('the foe list stops at ten and empties again', async ({ page }) => {
  await enter(page);
  for (let i = 0; i < 6; i++) await page.locator('[data-foe=giant-rat]').click();
  await expect(page.locator('[data-foe=giant-rat]')).toBeDisabled();
  while (await page.locator('.foes button').count()) await page.locator('.foes button').first().click();
  await expect(page.getByRole('button', { name: 'Fight', exact: true })).toBeDisabled();
});
