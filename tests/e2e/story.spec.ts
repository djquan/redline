import { expect, open, playFight, test } from './play';

test('the opening plays from the tavern to the Mall', async ({ page }) => {
  test.setTimeout(900_000);
  await open(page, 11);
  await page.getByRole('button', { name: /Begin the story/ }).click();
  const seen = new Set<string>();
  for (let i = 0; i < 400; i++) {
    const waiting = page.locator('.dialogue:visible, .marker:visible, .end:visible, .modal:visible').first();
    await waiting.waitFor({ timeout: 60_000 });
    seen.add(await page.evaluate(() => (window.redline as unknown as { scene: { id: string } }).scene.id));
    if (await page.locator('.modal').count()) {
      if (await page.getByRole('heading', { name: 'End of the line, for now' }).count()) break;
      await page.getByRole('button', { name: 'Try again' }).click();
    } else if (await page.locator('.end:visible').count()) await playFight(page);
    else if (await page.locator('.dialogue:visible').count()) await page.evaluate(() => document.querySelector<HTMLElement>('.dialogue:not([hidden]) .choices button')?.click());
    else await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.marker')].at(-1)?.click());
    await page.waitForTimeout(30);
  }
  expect([...seen]).toEqual(['tavern', 'ruin', 'crypt', 'rift', 'metro', 'mall']);
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.getByRole('button', { name: /Begin the story/ })).toBeVisible();
});

test('the story picks up at the chapter where you left it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Begin the story/ }).click();
  await page.getByRole('button', { name: 'Continue' }).waitFor({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Leave story' }).click();
  await expect(page.getByRole('button', { name: /Continue.*The Bell at Thornwood/ })).toBeVisible();
  await page.getByRole('button', { name: /Continue/ }).click();
  await expect(page.locator('.dialogue')).toContainText('Copper Kettle', { timeout: 60_000 });
});
