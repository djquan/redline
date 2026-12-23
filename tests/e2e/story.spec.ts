import { type Page, expect } from '@playwright/test';
import { STORY } from '../../src/story/story';
import type { Mate } from '../../src/story/world';
import { begin, open, openStory, playFight, saved, tale, test } from './play';

const slow = { timeout: 60_000 };
/** Answers whatever the story asks, until `done`. Choices and places are picked by the text they carry, or else the last one on offer. */
async function tell(page: Page, wants: RegExp[], done: () => Promise<boolean>) {
  for (let i = 0; i < 900; i++) {
    await page.locator('.dialogue:visible, .marker:visible, .end:visible, .modal:visible').first().waitFor(slow);
    if (await done()) return;
    if (await page.locator('.bench').count()) await page.locator('.bench .primary').click();
    else if (await page.locator('.modal').count()) await page.locator('.modal [data-answer]').first().click();
    else if (await page.locator('.end:visible').count()) await playFight(page);
    else await page.evaluate((res) => {
      const talk = document.querySelector('.dialogue:not([hidden])'), all = [...(talk ?? document).querySelectorAll<HTMLElement>(talk ? '.choices button' : '.marker')];
      const want = res.map((r) => all.find((b) => new RegExp(r).test(b.textContent ?? ''))).find(Boolean);
      (want ?? all.at(-1))?.click();
    }, wants.map((r) => r.source));
    await page.waitForTimeout(30);
  }
  throw new Error('The story never got there');
}
const over = (page: Page) => async () => (await page.getByRole('heading', { name: 'End of the line' }).count()) > 0;

test('the whole story plays from the tavern to an ending', async ({ page }) => {
  test.setTimeout(1_200_000);
  await open(page, 11, { challenge: 'easy' });
  await begin(page);
  await tell(page, [/Take the north road/, /soldier drinking|dwarf by the fire|orc watching/, /taken\./, /Think about it on the way|Come with us|walk with us/, /^Warden Vane/, /Go back for them/, /Lie down/], over(page));
  const { tale: told, chapter, endings } = await saved(page);
  expect(chapter).toBeNull();
  expect(endings).toEqual([told.ending]);
  expect(told.deeds.length).toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.getByRole('button', { name: /Begin the story.*Endings seen: 1/s })).toBeVisible();
});

test('the story picks up where you left it, with the people you had', async ({ page }) => {
  await openStory(page, 'siding', tale(['maren', 'pip', 'grukka', 'fizzwick']));
  await expect(page.locator('.dialogue')).toContainText('forest floor', slow);
  await page.getByRole('button', { name: 'Leave story' }).click();
  await expect(page.getByRole('button', { name: /Continue.*The Siding/s })).toBeVisible();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.locator('.dialogue')).toContainText('forest floor', slow);
  await page.getByRole('button', { name: 'The story so far' }).click();
  await expect(page.locator('.story-so-far [data-mate]')).toHaveCount(5);
  await expect(page.locator('.story-so-far [data-mate=maren]')).toContainText('Making up their mind');
});

test('somebody who joins in the tavern walks out of it with you', async ({ page }) => {
  await open(page);
  await begin(page);
  await tell(page, [/soldier drinking/, /taken\./], async () => (await saved(page)).tale.bonds.maren.standing === 'along' && (await page.locator('.marker:visible').count()) > 0);
  expect(await page.evaluate(() => [window.redline.heroes.map((c) => c.id).at(-1), window.redline.heroes.length, window.redline.stage.units.has('maren')])).toEqual(['maren', 2, true]);
});

test('a fourth friend means choosing who waits at camp', async ({ page }) => {
  await openStory(page, STORY[0]!.id, tale(['maren', 'brannoch', 'grukka']));
  const bench = page.getByRole('dialog', { name: 'Who’s coming with you?' });
  await tell(page, [/under a table/, /Keep it\./, /You’re hired/], async () => (await bench.count()) > 0);
  await expect(bench.locator('[aria-pressed=true]')).toHaveCount(3);
  await bench.locator('[data-mate=grukka]').click();
  await bench.locator('[data-mate=pip]').click();
  await bench.getByRole('button', { name: 'Go with 3' }).click();
  await expect(page.locator('.dialogue')).toContainText('In front!', slow);
  await expect(page.locator('.dialogue')).toContainText('Grukka will wait for you at camp.');
  await tell(page, [], async () => (await page.locator('.marker:visible').count()) > 0);
  expect(await page.evaluate(() => window.redline.heroes.map((c) => c.id))).toEqual(['you', 'maren', 'brannoch', 'pip']);
});

test('friends can turn on you, and the fight is with them', async ({ page }) => {
  await openStory(page, 'street', tale(['maren', 'pip', 'fizzwick'], (w) => { w.flag('seats'); w.flag('cause'); }));
  await tell(page, [/Stand aside/, /still seats/], async () => (await page.locator('.end:visible').count()) > 0);
  const sides = await page.evaluate(() => Object.fromEntries(window.redline.battle!.e.creatures.map((c) => [c.name, c.side])));
  expect(sides).toMatchObject({ 'Tam Ashby': 'party', 'Maren Holt': 'foe' });
});

test('a fight won just as the tab dies stays won', async ({ page }) => {
  test.setTimeout(400_000);
  await openStory(page, 'thornwood', tale(['maren', 'brannoch', 'pip']), 7, { challenge: 'easy' });
  const fighting = async () => (await page.locator('.end:visible').count()) > 0;
  await tell(page, [/north road/], fighting);
  await page.evaluate(() => {
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (JSON.parse(v).fights?.story) sessionStorage.last = v; if (k !== 'last') put.call(this, k, v); };
  });
  await playFight(page);
  expect((await saved(page)).trail.entries.some((e) => e.k === 'fight')).toBe(true);
  await page.evaluate(() => localStorage.setItem('redline.save.v1', sessionStorage.last));
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await page.locator('.dialogue:visible, .marker:visible, .end:visible').first().waitFor(slow);
  expect(await fighting()).toBe(false);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).fights.story)).toBeUndefined();
});

test.describe('every local stop can be visited, and brings you back', () => {
  const STOPS: [string, Mate[], RegExp[]][] = [['Tollgate Bridge', ['maren', 'pip', 'grukka', 'brannoch'], [/Pip can wait/, /Buy them a minute/]], ['Coronation', ['pip', 'fizzwick'], [/Go down there, Pip/, /Get in their way/]], ['Two Rivers', ['grukka', 'maren'], [/Look, Grukka/]], ['Lecture Hall B', ['ilyrene', 'maren'], [/Hold it open/]]];
  for (const [name, mates, wants] of STOPS) test(name, async ({ page }) => {
    test.setTimeout(400_000);
    await openStory(page, 'local', tale(mates, (w) => { w.flag('seats'); w.tale.level = 3; }), 7, { challenge: 'easy' });
    await tell(page, [new RegExp(name), ...wants], async () => (await saved(page)).trail.entries.filter((e) => e.k === 'scene').length > 2);
    const { entries } = (await saved(page)).trail;
    expect(entries.filter((e) => e.k === 'fight')).toHaveLength(1);
  });
});

test.describe('every chapter opens', () => {
  for (const c of STORY) test(c.title, async ({ page }) => { await openStory(page, c.id); await expect(page.locator('.dialogue')).toBeVisible(slow); });
});

test('looking at the hero builder doesn’t lose the strangers on offer', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Begin the story/ }).click();
  const names = () => page.locator('.member[data-hero] h2').allInnerTexts();
  const offered = await names();
  expect(offered).toHaveLength(3);
  await page.getByRole('button', { name: 'Create a hero' }).click();
  await page.getByRole('button', { name: 'Discard' }).click();
  expect(await names()).toEqual(offered);
  await page.getByRole('button', { name: 'Other strangers' }).click();
  expect(await names()).not.toEqual(offered);
});
