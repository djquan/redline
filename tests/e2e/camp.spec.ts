import { expect } from '@playwright/test';
import { openStory, tale, test } from './play';
test('picking a talent with the keyboard keeps your place', async ({ page }) => {
  await openStory(page, 'siding', tale(['maren', 'brannoch', 'pip', 'grukka'], (w) => w.flag('seats')));
  const talk = page.locator('.dialogue:visible'), through = async () => { while (await talk.count()) { await talk.locator('.choices button').first().click(); await page.waitForTimeout(80); } };
  await talk.waitFor({ timeout: 60_000 }); await through();
  await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.marker')].at(-1)!.click());
  await talk.locator('.choices button', { hasText: 'Lie down' }).click({ timeout: 60_000 }); await talk.waitFor({ timeout: 60_000 }); await through();
  const pick = page.locator('[data-grow=maren] [role=radio]').nth(1);
  await pick.focus(); await page.keyboard.press('Enter');
  await expect(pick).toHaveAttribute('aria-checked', 'true');
  await expect(pick).toBeFocused();
});
