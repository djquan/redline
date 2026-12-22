import { expect, open, test } from './play';

const stop = (page: import('@playwright/test').Page, name: string) => page.locator('.stations').getByRole('button', { name }).click();

test('builds a dwarf cleric by hand, and the hero survives a reload', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).click();
  await page.locator('.member').first().getByRole('button', { name: 'New' }).click();
  await stop(page, 'Ancestry'); await page.locator('[data-pick=dwarf]').click();
  await expect(page.locator('.sheet .sub')).toContainText('Dwarf');
  await page.locator('[data-pick=forge-dwarf], [data-pick=rock-dwarf]').first().click();
  await stop(page, 'Background'); await page.locator('[data-pick=field-medic]').click();
  await stop(page, 'Class'); await page.locator('[data-pick=cleric]').click(); await page.locator('[data-pick=warpriest]').click(); await page.locator('[data-pick=korrin]').click();
  await expect(page.locator('[data-pick=korrin]')).toHaveAttribute('aria-pressed', 'true');
  await stop(page, 'Abilities');
  await expect(page.locator('.big-abilities .key')).toContainText('Wisdom');
  await stop(page, 'Magic'); await page.locator('[data-pick=bless]').click();
  await expect(page.locator('.sheet')).toContainText('Bless');
  await stop(page, 'Appearance');
  await page.getByLabel('Name', { exact: true }).fill('Oda Coalwright');
  await expect(page.locator('.sheet h2')).toHaveText('Oda Coalwright');
  await page.getByRole('button', { name: 'Join the party' }).click();
  await expect(page.locator('.member').first()).toContainText('Oda Coalwright');
  await page.reload();
  await page.getByRole('button', { name: /^Party/ }).click();
  await expect(page.locator('.member').first()).toContainText('Dwarf cleric');
});

test('every class can be finished without touching a second choice', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).click();
  await page.locator('.member').first().getByRole('button', { name: 'New' }).click();
  await stop(page, 'Class');
  for (const cls of ['fighter', 'rogue', 'cleric', 'wizard', 'ranger', 'bard']) {
    await page.locator(`[data-pick=${cls}]`).click();
    await expect(page.getByRole('button', { name: 'Join the party' })).toBeEnabled();
  }
});

test('spending more gold than you have blocks the hero, and a suggested kit fixes it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).click();
  await page.locator('[data-hero=maren]').getByRole('button', { name: 'Edit' }).click();
  await stop(page, 'Gear');
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'More Minor Healing Potion' }).click();
  await expect(page.locator('.purse')).toHaveClass(/over/);
  await expect(page.getByRole('button', { name: 'Join the party' })).toBeDisabled();
  await page.getByRole('button', { name: 'Suggest a kit' }).click();
  await expect(page.getByRole('button', { name: 'Join the party' })).toBeEnabled();
});

test('the party swaps, dismisses, and refills', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).click();
  await expect(page.locator('.member')).toHaveCount(4);
  await page.locator('[data-hero=pip]').getByRole('button', { name: 'Swap' }).click();
  await page.locator('[data-pick=grukka]').click();
  await expect(page.locator('[data-hero=grukka]')).toBeVisible();
  await expect(page.locator('[data-hero=pip]')).toHaveCount(0);
  await page.locator('[data-hero=grukka]').getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.locator('.member.empty')).toHaveCount(1);
  await page.getByRole('button', { name: 'Choose a hero' }).click();
  await page.locator('[data-pick=fizzwick]').click();
  await expect(page.locator('.member.empty')).toHaveCount(0);
  await page.getByRole('button', { name: 'Four strangers' }).click();
  await expect(page.locator('.member:not(.empty)')).toHaveCount(4);
  expect(new Set(await page.locator('.member .sub').allTextContents()).size).toBe(4);
  await page.getByRole('button', { name: 'Put them back' }).click();
  await expect(page.locator('[data-hero=fizzwick]')).toBeVisible();
});

test('someone who can’t cast has no magic stop', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).click();
  await page.locator('[data-hero=maren]').getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('.stations button')).toHaveCount(7);
  await page.locator('[data-pick=wizard]').click();
  await expect(page.locator('.stations button')).toHaveCount(8);
});
