import { enter, expect, test } from './play';

test('two heroes who wait for each other must then take their turns', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  const actor = page.locator('.whose');
  const delay = page.getByRole('button', { name: 'Delay', exact: true, disabled: false });
  await expect(actor).toContainText('Brannoch', { timeout: 60_000 });
  await delay.click();
  await expect(actor).toContainText('Pip');
  await delay.click();
  await expect(actor).toContainText('Brannoch');
  await expect(delay).toHaveCount(0);
  await page.locator('.end').click();
  await expect(actor).toContainText('Pip');
  await expect(delay).toHaveCount(0);
  expect(await page.evaluate(() => window.redline.battle!.line.answers)).toEqual([
    { action: 'delay' }, { action: 'delay' }, { action: 'end' },
  ]);
});
