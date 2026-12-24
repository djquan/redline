import { begin, enter, expect, open, test } from './play';

const fighting = { timeout: 60_000 };

test('going back walks out of the hero builder a step at a time, and asks before losing changes', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Party/ }).click();
  await page.locator('[data-hero=maren]').getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page.locator('.stations [aria-current]')).toHaveText('Ancestry');
  await page.goBack();
  await expect(page.locator('.stations [aria-current]')).toHaveText('Class');
  await page.locator('.creator .card:not(.on)').first().click();
  await page.goBack();
  await expect(page.getByText('Throw this hero’s changes away?')).toBeVisible();
  await page.getByRole('button', { name: 'Never mind' }).click();
  await expect(page.locator('.creator')).toBeVisible();
  await page.goBack();
  await page.locator('.modal').getByRole('button', { name: 'Discard' }).click();
  await expect(page.locator('[data-hero=maren]')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: /Begin the story/ })).toBeVisible();
});

test('going back in a fight puts the spell away first, then asks about leaving', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  await page.getByRole('tab', { name: 'Move' }).click();
  await page.locator('[data-action=stride]').click();
  await expect(page.getByRole('button', { name: /^Cancel/ })).toBeVisible();
  await expect(page.locator('.end')).toHaveCount(0);
  await page.goBack();
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.locator('.bar .hint').click();
  await page.goBack();
  await expect(page.getByText('Leave the fight?')).toBeVisible();
  await page.locator('.modal').click({ position: { x: 5, y: 5 } });
  await page.goBack();
  await expect(page.getByText('Leave the fight?')).toHaveCount(0);
  await expect(page.locator('.end:visible')).toBeVisible();
});

test('tapping the words moves a conversation on, one line at a time', async ({ page }) => {
  await open(page);
  await begin(page);
  const line = page.locator('.dialogue .words > p').last();
  await line.waitFor(fighting);
  const said = [await line.textContent()];
  await line.click(); await expect(line).not.toHaveText(said.at(-1)!); said.push(await line.textContent());
  await open(page);
  await begin(page);
  await line.waitFor(fighting);
  const again = [await line.textContent()];
  await page.getByRole('button', { name: 'Continue' }).click(); await expect(line).not.toHaveText(again.at(-1)!); again.push(await line.textContent());
  expect(said).toEqual(again);
});

test('going back again puts away the question the last one asked, and still works after a reload', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  await page.goBack();
  await expect(page.getByText('Leave the fight?')).toBeVisible();
  await page.goBack();
  await expect(page.getByText('Leave the fight?')).toHaveCount(0);
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  await page.goBack();
  await expect(page.getByText('Leave the fight?')).toBeVisible();
  await page.goForward();
  await expect(page.getByText('Leave the fight?')).toBeVisible();
});

test('going back from the title leaves, however much was tapped on the way', async ({ page }) => {
  await page.goto('about:blank');
  await enter(page);
  await page.goBack();
  await expect(page.getByRole('button', { name: /Begin the story/ })).toBeVisible();
  await page.evaluate(() => { setTimeout(() => history.back(), 50); });
  await expect.poll(() => page.url()).toBe('about:blank');
});

test('Escape backs out of practice without dismissing the Sandbox behind it', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Practice' }).click();
  await page.keyboard.down('Escape');
  await page.keyboard.down('Escape');
  await expect(page.getByRole('heading', { name: 'Sandbox' })).toBeVisible();
  await page.keyboard.up('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /Begin the story/ })).toBeVisible();
});
