import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { type Note, readNotes } from '../../src/game/notes';
import { expect, open, openStory, tale, test } from './play';

const stored = (page: Page) => page.evaluate(() => localStorage.getItem('redline.notes.v1')).then(readNotes);
const pad = (page: Page) => page.getByRole('dialog', { name: 'Write a note' });
const keep = async (page: Page, words: string) => { await page.locator('.jot:visible').click(); await pad(page).getByLabel('Your note').fill(words); await pad(page).getByRole('button', { name: 'Keep it' }).click(); await expect(pad(page)).toHaveCount(0); };
const turnTo = async (page: Page, sel: string) => { for (let i = 0; i < 200 && !(await page.locator(sel).count()); i++) { const next = page.locator('.dialogue:visible .next'); if (await next.count()) await next.click().catch(() => {}); await page.waitForTimeout(60); } };

test('notes are off until you ask for them, and turning them off keeps what you wrote', async ({ page }) => {
  await open(page);
  await expect(page.locator('.jot:visible')).toHaveCount(0);
  const flip = async (to: string) => { await page.getByRole('button', { name: /^Settings/ }).click(); await page.locator('.boost', { hasText: 'A button for writing something down' }).getByRole('button', { name: to }).click(); await page.getByRole('button', { name: 'Done' }).click(); };
  await flip('On');
  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await page.getByRole('button', { name: 'Write a note' }).click();
  await pad(page).getByLabel('Your note').fill('Milk, eggs');
  await pad(page).getByRole('button', { name: 'Keep it' }).click();
  await expect(page.locator('.notes li')).toContainText('Milk, eggs');
  await page.getByRole('button', { name: 'Main menu' }).click();
  await flip('Off');
  await expect(page.locator('.jot:visible')).toHaveCount(0);
  await page.reload();
  await flip('On');
  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await expect(page.locator('.notes li')).toHaveCount(1);
});

test('a note remembers the line, the choices, and the fight, and typing one never plays the fight', async ({ page }) => {
  await openStory(page, 'crypt', tale(['maren', 'brannoch', 'pip']), 7, { notes: true });
  await turnTo(page, '[data-choice]:visible');
  await keep(page, 'Creepy, good');
  const fight = page.locator('[data-choice=fight]'), picked = await fight.locator('span').innerText();
  await fight.click();
  await turnTo(page, '.end:visible');
  const at = () => page.evaluate(() => window.redline.battle!.line.answers.length), before = await at();
  await page.locator('.jot:visible').click();
  await page.keyboard.type('eeee 1234 undo');
  await pad(page).locator('h2').click();
  await page.keyboard.type('eee');
  expect(await at()).toBe(before);
  await pad(page).getByRole('button', { name: 'Keep it' }).click();
  await page.keyboard.press('e');
  await expect.poll(at).toBeGreaterThan(before);
  const [first, second] = await stored(page) as [Note, Note];
  expect(first).toMatchObject({ text: 'Creepy, good', picks: [], moment: { chapter: 'crypt', fight: null } });
  expect(first.where).toContain('Doors Opening');
  expect(first.doing).toContain('The Conductor: Ah. Passengers.');
  expect(first.party).toHaveLength(4);
  expect(second).toMatchObject({ text: 'eeee 1234 undo', picks: [picked] });
  expect(second.doing).toMatch(/^Round 1, .*’s turn\. Still up: /);
  expect(second.moment!.fight!.answers).toHaveLength(before);
  expect(second.moment!.trail!.entries.length).toBeGreaterThan(first.moment!.trail!.entries.length);
  expect(JSON.stringify(second).length).toBeLessThan(40_000);
});

test('backing out keeps the draft, and notes can be changed, deleted and downloaded', async ({ page }) => {
  await open(page, 7, { notes: true });
  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await page.getByRole('button', { name: 'Write a note' }).click();
  await expect(pad(page).getByRole('button', { name: 'Keep it' })).toBeDisabled();
  await page.keyboard.type('Half a thought');
  await page.keyboard.press('Escape');
  await expect(pad(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Write a note' }).click();
  await expect(pad(page).getByLabel('Your note')).toHaveValue('Half a thought');
  await page.keyboard.press('Control+Enter');
  await page.getByRole('button', { name: 'Write a note' }).click();
  await expect(pad(page).getByLabel('Your note')).toHaveValue('');
  await page.keyboard.type('<b>Second</b>');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.notes .words')).toHaveText(['<b>Second</b>', 'Half a thought']);
  await page.locator('.notes li').last().getByRole('button', { name: 'Change' }).click();
  await page.getByRole('dialog', { name: 'Change this note' }).getByLabel('Your note').fill('A whole thought');
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.locator('.notes .words').last()).toHaveText('A whole thought');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).click()]);
  expect(file.suggestedFilename()).toBe('red-line-notes.txt');
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('A whole thought');
  expect(readNotes(text.trimEnd().split('\n').at(-1)!)).toEqual(await stored(page));
  await page.locator('.notes li').first().getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Never mind' }).click();
  await expect(page.locator('.notes li')).toHaveCount(2);
  await page.locator('.notes li').first().getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete it' }).click();
  await expect(page.locator('.notes .words')).toHaveText(['A whole thought']);
});

test('when the browser is full, a note says so and keeps your words', async ({ page }) => {
  await open(page, 7, { notes: true });
  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await page.evaluate(() => { for (let size = 4_000_000; size >= 1; size = Math.floor(size / 2)) try { for (let i = 0; ; i++) localStorage.setItem(`filler-${size}-${i}`, 'x'.repeat(size)); } catch { /* Full at this size. */ } });
  await page.getByRole('button', { name: 'Write a note' }).click();
  await page.keyboard.type('No room for this');
  await page.keyboard.press('Control+Enter');
  await expect(pad(page).getByRole('status')).toContainText('no room left');
  await expect(pad(page).getByLabel('Your note')).toHaveValue('No room for this');
});

test('storage pressure cannot silently remove earlier note snapshots', async ({ page }) => {
  await open(page, 7, { notes: true });
  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await page.getByRole('button', { name: 'Write a note' }).click(); await page.keyboard.type('First'); await page.keyboard.press('Control+Enter');
  await page.evaluate(() => {
    const key = 'redline.notes.v1', notes = JSON.parse(localStorage.getItem(key)!);
    notes[0].moment.extra = 'm'.repeat(8192);
    localStorage.setItem(key, JSON.stringify(notes));
    for (let size = 4_000_000; size; size = Math.floor(size / 2)) {
      try { for (let i = 0; ; i++) localStorage.setItem('fill-' + size + '-' + i, 'x'.repeat(size)); } catch { /* Full */ }
    }
  });
  await page.getByRole('button', { name: 'Write a note' }).click();
  await page.keyboard.type('Second');
  await page.keyboard.press('Control+Enter');
  await expect(pad(page).getByRole('status')).toContainText('no room left');
  expect((await stored(page))[0]?.moment).toBeTruthy();
});
