import { enter, expect, open, test } from './play';

const KEY = 'redline.save.v1';
const fighting = { timeout: 60_000 };

test('closing the page in the middle of a fight loses nothing', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  const facts = () => page.evaluate(() => { const e = window.redline.battle!.e; return { round: e.round, active: e.active!.id, who: e.creatures.map((c) => [c.id, c.hp, c.pos.x, c.pos.y]), log: document.querySelectorAll('.log p').length }; });
  const before = await facts();
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  expect(await facts()).toEqual(before);
  const drawn = await page.evaluate(() => { const { battle, stage } = window.redline; return battle!.e.creatures.filter((c) => c.size !== 'large' && Math.hypot(stage.units.get(c.id)!.actor.root.position.x - (c.pos.x * 2 + 1), stage.units.get(c.id)!.actor.root.position.z - (c.pos.y * 2 + 1)) > 0.1).map((c) => c.id); });
  expect(drawn).toEqual([]);
});

test('a move can be taken back, and an attack can’t', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  const me = () => page.evaluate(() => { const c = window.redline.battle!.e.active!; return { id: c.id, pos: { ...c.pos }, actions: c.turn.actions }; });
  const before = await me(), undo = page.getByRole('button', { name: /Undo move/ });
  await expect(undo).toHaveCount(0);
  const goal = await page.evaluate(() => { const { battle, stage } = window.redline, e = battle!.e, w = [...e.walks(e.active!, 10).values()].find((x) => x.path.length === 2)!; stage.look(w.path[1]!, true); return new Promise<{ x: number; y: number }>((r) => setTimeout(() => r(stage.screenOf(w.path[1]!)), 150)); });
  await page.mouse.click(goal.x, goal.y);
  await expect(undo).toBeVisible();
  expect((await me()).pos).not.toEqual(before.pos);
  await undo.click();
  await expect.poll(me).toEqual(before);
  await expect(undo).toHaveCount(0);
});

for (const [name, text] of Object.entries({
  'half a file': '{"party":[{"id"', 'the wrong kind of file': '[1,2,3]', 'nonsense inside': JSON.stringify({ party: 'four', roster: 7, settings: null, chapter: 'atlantis', flags: {}, trail: 3, fight: { plan: { scene: 'atlantis' }, answers: [] } }),
})) {
  test(`a save with ${name} still opens, and the story still runs`, async ({ page }) => {
    await open(page);
    await page.evaluate(([k, t]) => localStorage.setItem(k!, t!), [KEY, text]);
    await page.reload();
    await page.getByRole('button', { name: /Begin the story|Continue/ }).click();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 20_000 });
    expect(await page.evaluate(() => window.redline.heroes.length)).toBe(4);
  });
}

test('a save moves to another browser as a file, and a wrong file changes nothing', async ({ page, browser }) => {
  await open(page);
  await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)!); s.settings.pace = 1.6; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await page.reload();
  await page.getByRole('button', { name: /^Settings/ }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download a copy' }).click()]), path = await file.path();
  const other = await (await browser.newContext()).newPage();
  await other.goto('/');
  await other.getByRole('button', { name: /^Settings/ }).click();
  await other.locator('input[type=file]').setInputFiles({ name: 'cat.json', mimeType: 'application/json', buffer: Buffer.from('{"cat":true}') });
  await expect(other.getByRole('status')).toContainText('Nothing was changed');
  await other.locator('input[type=file]').setInputFiles(path);
  await expect(other.getByRole('button', { name: /Begin the story/ })).toBeVisible();
  await other.getByRole('button', { name: /^Settings/ }).click();
  await expect(other.getByRole('button', { name: 'Quick' })).toHaveAttribute('aria-pressed', 'true');
  await other.context().close();
});
