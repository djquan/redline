import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Browser, Page } from '@playwright/test';
import { relay } from '../../server/relay';
import { expect, open, openStory, playFight, tale, test } from './play';

const slow = { timeout: 60_000 };
/** The host has a story going and a table open, and a friend has sat down at it. */
async function sitDown(host: Page, browser: Browser, chapter: string, mates: Parameters<typeof tale>[0] = ['maren', 'brannoch', 'pip']) {
  await openStory(host, chapter, tale(mates));
  await host.reload();
  await host.getByRole('button', { name: /^Play together/ }).click();
  await host.getByLabel('Your name').fill('Ann');
  await host.getByRole('button', { name: 'Open a table' }).click();
  const code = await host.locator('.code').innerText(), errors: string[] = [];
  const friend = await (await browser.newContext()).newPage();
  friend.on('pageerror', (e) => errors.push(e.message));
  await open(friend, 9);
  await friend.goto(`/?join=${code}`);
  await friend.getByLabel('Your name').fill('Bob');
  await friend.getByRole('button', { name: 'Sit down' }).click();
  await expect(friend.locator('.dialogue')).toContainText('You’ve got a chair.', slow);
  await expect(host.locator('.together')).toContainText('Here with you: Bob.');
  await host.getByRole('button', { name: /^Continue/ }).click();
  return { friend, code, errors };
}
/** Turns pages until something is asked that only one of them can answer. */
async function pages(page: Page, until: () => Promise<boolean>) {
  for (let i = 0; i < 200; i++) {
    if (await until()) return;
    const next = page.locator('.dialogue:visible .next');
    if (await next.count()) await next.click().catch(() => {});
    await page.waitForTimeout(60);
  }
  throw new Error('Nothing was ever asked');
}
const asked = (page: Page) => async () => (await page.locator('.dialogue:visible [data-choice]').count()) > 0;
const fighting = (page: Page) => async () => page.evaluate(() => !!window.redline.battle);
const ended = (page: Page) => page.evaluate(() => { const { line } = window as unknown as { line: { answers: unknown[]; e: { round: number; creatures: { id: string; hp: number; pos: unknown }[] } } }; return { answers: line.answers, round: line.e.round, all: line.e.creatures.map((c) => [c.id, c.hp, c.pos]) }; });
const watch = (page: Page) => page.evaluate(() => { Object.assign(window, { line: window.redline.battle!.line }); });

test('a friend follows the story, says what they’d do, and plays half the fight', async ({ page: host, browser }) => {
  test.setTimeout(400_000);
  const { friend, errors } = await sitDown(host, browser, 'crypt');
  await Promise.all([pages(host, asked(host)), pages(friend, asked(friend))]);
  await expect(friend.locator('.dialogue')).toContainText('Ann is choosing.');
  await friend.locator('[data-choice=fight]').click();
  await expect(host.locator('[data-choice=fight]')).toContainText('Bob would do this');
  await host.locator('[data-choice=ask]').click();
  await expect(friend.locator('.picked')).toHaveAttribute('data-choice', 'ask');
  await expect(friend.locator('.picked')).toHaveCount(0);
  await pages(friend, asked(friend));
  await friend.locator('[data-choice=fight]').click();
  await pages(host, asked(host));
  await expect(host.locator('[data-choice=fight]')).toContainText('Bob would do this');
  await host.locator('[data-choice=fight]').click();
  await Promise.all([pages(host, fighting(host)), pages(friend, fighting(friend))]);
  await Promise.all([watch(host), watch(friend)]);
  await expect(host.locator('.company')).toBeHidden();
  await Promise.all([playFight(host), playFight(friend)]);
  const [a, b] = [await ended(host), await ended(friend)];
  expect(a.answers.length).toBeGreaterThan(4);
  expect(b).toEqual(a);
  expect(errors).toEqual([]);
});

test('if a friend leaves mid-turn the host takes over, and they can come straight back', async ({ page: host, browser }) => {
  test.setTimeout(300_000);
  const { friend, code } = await sitDown(host, browser, 'crypt');
  await pages(host, asked(host));
  await host.locator('[data-choice=fight]').click();
  await Promise.all([pages(host, fighting(host)), pages(friend, async () => (await fighting(friend)()) || (await friend.locator('[data-choice]:visible').count()) > 0)]);
  const holder = () => host.locator('.bar .waiting', { hasText: 'Bob is deciding' });
  for (let i = 0; i < 40 && !(await holder().count()); i++) { if (await host.locator('.end:visible').count()) await host.keyboard.press('e'); await host.waitForTimeout(250); }
  await expect(holder()).toBeVisible(slow);
  await friend.close();
  await expect(host.locator('.end:visible')).toBeVisible(slow);
  const back = await (await browser.newContext()).newPage();
  await open(back, 9);
  await back.goto(`/?join=${code}`);
  await back.getByLabel('Your name').fill('Bob');
  await back.getByRole('button', { name: 'Sit down' }).click();
  await pages(back, fighting(back));
  const at = (p: Page) => p.evaluate(() => window.redline.battle!.line.answers.length);
  await expect.poll(async () => (await at(back)) - (await at(host)), slow).toBe(0);
  await expect(holder()).toBeVisible(slow);
  await expect(host.locator('.end:visible')).toHaveCount(0);
  await expect(back.locator('.end:visible')).toBeVisible(slow);
  await back.keyboard.press('e');
  await expect.poll(async () => (await at(host)) > 0 && (await at(back)) - (await at(host)), slow).toBe(0);
});

test('when the host walks out and starts over, a friend in the middle of a fight comes along', async ({ page: host, browser }) => {
  test.setTimeout(300_000);
  const { friend, errors } = await sitDown(host, browser, 'crypt');
  await pages(host, asked(host));
  await host.locator('[data-choice=fight]').click();
  await Promise.all([pages(host, fighting(host)), pages(friend, fighting(friend))]);
  await host.getByRole('button', { name: 'Leave fight' }).click();
  await host.getByRole('button', { name: 'Save and leave' }).click();
  await host.evaluate((t) => { const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!); localStorage.setItem(k, JSON.stringify({ ...s, chapter: 'siding', tale: t, trail: { tale: t, luck: [], entries: [] }, fights: {} })); }, tale(['maren', 'pip']));
  await host.reload();
  await host.getByRole('button', { name: /^Continue/ }).click();
  await expect.poll(fighting(friend), slow).toBe(false);
  await pages(friend, async () => (await friend.locator('.marker').count()) > 0);
  expect(errors).toEqual([]);
});

test('if the relay restarts, everybody at the table is told', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext()).newPage();
  let tables = relay();
  const server = createServer((req, res) => tables(req, res, () => void fetch(baseURL + req.url!).then(async (r) => { res.writeHead(r.status, { 'content-type': r.headers.get('content-type') ?? '' }); res.end(Buffer.from(await r.arrayBuffer())); })));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/?seed=7`);
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByRole('button', { name: 'Open a table' }).click();
  await expect(page.locator('.company')).toContainText('Table');
  tables = relay();
  server.closeAllConnections();
  await expect(page.locator('.modal')).toContainText('The table is gone', slow);
  await page.getByRole('button', { name: 'Main menu' }).last().click();
  await expect(page.getByRole('button', { name: /^Begin the story/ })).toBeVisible(slow);
  server.closeAllConnections(); server.close();
});

test('sitting at somebody’s table leaves your own story where it was', async ({ page: host, browser }) => {
  const { friend } = await sitDown(host, browser, 'siding', ['maren', 'pip']);
  await pages(friend, async () => (await friend.locator('.dialogue:visible .next').count()) > 0);
  await friend.getByRole('button', { name: 'Leave story' }).click();
  await expect(friend.getByRole('button', { name: /^Begin the story/ })).toBeVisible();
  expect(await friend.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).chapter)).toBeNull();
  await expect(host.locator('.company')).toContainText('stepped away', slow);
});

test('camp, levels and the next chapter come along too', async ({ page: host, browser }) => {
  test.setTimeout(300_000);
  const { friend, errors } = await sitDown(host, browser, 'siding', ['maren', 'pip', 'grukka', 'brannoch']);
  const marked = (page: Page) => async () => (await page.locator('.marker').count()) > 0;
  const tap = (page: Page, who: string) => page.evaluate((w) => [...document.querySelectorAll<HTMLElement>('.marker')].find((m) => m.textContent!.includes(w))!.click(), who);
  await Promise.all([pages(host, marked(host)), pages(friend, marked(friend))]);
  await tap(friend, 'Pip');
  await expect(host.locator('.company')).toContainText('Bob wants to go to Pip', slow);
  await tap(host, 'Lie down');
  await host.locator('.dialogue [data-choice=sleep]').click(slow);
  await Promise.all([pages(host, asked(host)), pages(friend, async () => (await friend.locator('.dialogue:visible').innerText()).includes('question about your trip'))]);
  await host.locator('[data-choice=no]').click();
  await pages(host, async () => (await host.locator('.growth').count()) > 0);
  await pages(friend, async () => (await friend.locator('.dialogue:visible').innerText()).includes('choosing what everybody learned'));
  const learned = await host.locator('[data-grow=maren] [role=radio] b').nth(1).innerText();
  await host.locator('[data-grow=maren] [role=radio]').nth(1).click();
  await host.getByRole('button', { name: 'That’s everyone' }).click();
  await host.locator('[data-mate=maren]').click();
  if (await host.locator('[data-mate=grukka][aria-pressed=false]').count()) await host.locator('[data-mate=grukka]').click();
  await host.locator('.bench .primary').click();
  const farragut = (page: Page) => async () => page.evaluate(() => window.redline.stage.units.size > 0 && (window.redline as unknown as { scene: { id: string } }).scene.id === 'metro');
  await Promise.all([pages(host, farragut(host)), pages(friend, farragut(friend))]);
  const party = (page: Page) => page.evaluate(() => window.redline.heroes.map((c) => c.id));
  await expect.poll(() => party(friend), slow).toEqual(await party(host));
  expect(await party(host)).not.toContain('maren');
  await friend.getByRole('button', { name: 'The story so far' }).click();
  await expect(friend.locator('.story-so-far')).toContainText(`${learned}, Maren Holt.`);
  expect(errors).toEqual([]);
});

test('tapping twice to sit down keeps your own story, and a closed table lets you go', async ({ page: host, browser }) => {
  await open(host);
  await host.getByRole('button', { name: /^Play together/ }).click();
  await host.getByRole('button', { name: 'Open a table' }).click();
  const code = await host.locator('.code').innerText(), friend = await (await browser.newContext()).newPage();
  await openStory(friend, 'siding', tale(['pip']));
  await friend.goto(`/?join=${code}`);
  await friend.getByLabel('Your name').fill('Bob');
  await friend.getByRole('button', { name: 'Sit down' }).dblclick();
  await expect(friend.locator('.dialogue')).toContainText('You’ve got a chair.', slow);
  await expect(host.locator('.together')).toContainText('Here with you: Bob.');
  await host.getByRole('button', { name: 'Close the table' }).click();
  await expect(friend.locator('.modal')).toContainText('The table is gone', slow);
  await friend.getByRole('button', { name: 'Main menu' }).last().click();
  await expect(friend.getByRole('button', { name: /^Continue/ })).toBeVisible(slow);
});

test('a friend who reloads in the middle of a fight is straight back in it, and can always get out', async ({ page: host, browser }) => {
  test.setTimeout(300_000);
  const { friend, errors } = await sitDown(host, browser, 'crypt');
  await pages(host, asked(host));
  await host.locator('[data-choice=fight]').click();
  await Promise.all([pages(host, fighting(host)), pages(friend, fighting(friend))]);
  await friend.reload();
  await expect.poll(() => friend.evaluate(() => !!window.redline?.battle), slow).toBe(true);
  await host.getByRole('button', { name: 'Leave fight' }).click();
  await host.getByRole('button', { name: 'Save and leave' }).click();
  await host.getByRole('button', { name: /^Continue/ }).click();
  await expect.poll(fighting(host), slow).toBe(true);
  await friend.getByRole('button', { name: 'Leave fight' }).click();
  await friend.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(friend.getByRole('button', { name: /^Begin the story/ })).toBeVisible(slow);
  expect(errors).toEqual([]);
});

test('after a lost fight a friend can leave while the host decides, and a second try has them both', async ({ page: host, browser }) => {
  test.setTimeout(400_000);
  const { friend, errors } = await sitDown(host, browser, 'crypt', []);
  await pages(host, asked(host));
  await host.locator('[data-choice=fight]').click();
  await Promise.all([pages(host, fighting(host)), pages(friend, fighting(friend))]);
  const giveUp = async (page: Page, until: () => Promise<boolean>) => { for (let i = 0; i < 1500 && !(await until()); i++) { if (await page.locator('.end:visible').count()) await page.keyboard.press('e'); await page.waitForTimeout(80); } expect(await until()).toBe(true); };
  const fallen = host.locator('.modal', { hasText: 'The party falls' });
  await giveUp(host, async () => (await fallen.count()) > 0);
  await expect(friend.locator('.dialogue')).toContainText('Ann is getting ready.', slow);
  await expect(friend.getByRole('button', { name: 'Leave the table' })).toBeVisible();
  await fallen.getByRole('button').first().click();
  await expect.poll(fighting(host), slow).toBe(true);
  await expect.poll(fighting(friend), slow).toBe(true);
  const plan = (page: Page) => page.evaluate(() => window.redline.battle!.line.plan);
  expect(await plan(friend)).toEqual(await plan(host));
  expect(errors).toEqual([]);
});

test('a code nobody is using says so', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await open(page);
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByLabel('Table code').fill('zzzzzz');
  await page.getByRole('button', { name: 'Sit down' }).click();
  await expect(page.getByRole('status')).toContainText('no table with that code');
});
