import { begin, enter, expect, open, openStory, playFight, saved, test } from './play';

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

test('a saved fight that no longer adds up says so, and starts over', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  // The next turn can appear before the previous turn's Web Lock has committed.
  await page.evaluate(k => navigator.locks.request(k, () => {
    const s = JSON.parse(localStorage.getItem(k)!);
    const fight = s.fights.sandbox;
    if (!fight.answers.length) throw new Error('Expected a completed decision before damaging its replay');
    fight.mark = fight.mark === 1 ? 2 : 1;
    localStorage.setItem(k, JSON.stringify(s));
  }), KEY);
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).click();
  await expect(page.getByText('This fight starts over')).toBeVisible(fighting);
  await page.locator('.modal').getByRole('button', { name: 'Fight' }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  expect(await page.evaluate(() => window.redline.battle!.line.answers.length)).toBe(0);
});

test('a move can be taken back, and an attack can’t', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  const me = () => page.evaluate(() => { const c = window.redline.battle!.e.active!; return { id: c.id, pos: { ...c.pos }, actions: c.turn.actions }; });
  const before = await me(), undo = page.getByRole('button', { name: /^Undo/ });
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
  'half a file': '{"party":[{"id"', 'the wrong kind of file': '[1,2,3]', 'nonsense inside': JSON.stringify({ party: 'four', roster: 7, settings: null, chapter: 'atlantis', flags: {}, trail: 3, fights: { story: { plan: { scene: 'atlantis' }, answers: [] }, run: 9 }, run: { seed: 1 } }),
})) {
  test(`a save with ${name} still opens, and the story still runs`, async ({ page }) => {
    await open(page);
    await page.evaluate(([k, t]) => localStorage.setItem(k!, t!), [KEY, text]);
    await page.reload();
    await begin(page);
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 20_000 });
    expect(await page.evaluate(() => window.redline.heroes.length)).toBe(1);
  });
}

test('starting over asks first, and nothing is lost until somebody new sets out', async ({ page }) => {
  await openStory(page, 'crypt');
  await page.getByRole('button', { name: 'Leave story' }).click();
  const chapter = async () => (await saved(page)).chapter;
  await page.getByRole('button', { name: /^Start over/ }).click();
  await page.getByRole('button', { name: 'Never mind' }).click();
  expect(await chapter()).toBe('crypt');
  await page.getByRole('button', { name: /^Start over/ }).click();
  await page.locator('.modal').getByRole('button', { name: 'Start over' }).click();
  expect(await chapter()).toBe('crypt');
  await page.locator('.member[data-hero] button').first().click();
  await expect.poll(chapter).toBe('kettle');
});

test('a story saved before it had a world of its own starts again from the beginning', async ({ page }) => {
  await open(page);
  await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)!); s.chapter = 'mall'; s.flags = ['phone']; s.trail = { flags: ['phone'], luck: [], entries: [{ k: 'say' }] }; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await page.reload();
  await expect(page.getByRole('button', { name: /Begin the story/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Continue/ })).toHaveCount(0);
});

test('a new sandbox fight says when it would replace a saved one', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Save and leave' }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.modal')).toContainText('unfinished');
  await page.getByRole('button', { name: 'Never mind' }).click();
  expect(await page.evaluate((k) => !!JSON.parse(localStorage.getItem(k)!).fights.sandbox, KEY)).toBe(true);
});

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
  await other.getByRole('button', { name: 'Replace save' }).click();
  await expect(other.getByRole('button', { name: /Begin the story/ })).toBeVisible();
  await other.getByRole('button', { name: /^Settings/ }).click();
  await expect(other.getByRole('button', { name: 'Quick' })).toHaveAttribute('aria-pressed', 'true');
  await other.context().close();
});

test('closing the page in a story fight comes back to that fight, and winning it carries the story on', async ({ page }) => {
  await openStory(page, 'crypt');
  const end = page.locator('.end:visible'), talk = page.locator('.dialogue:visible');
  const toFight = async () => { for (let i = 0; i < 20; i++) { await end.or(talk).first().waitFor(fighting); if (await end.count()) return; await page.locator('.dialogue .choices button').last().click(); await page.waitForTimeout(60); } throw new Error('No fight'); };
  await toFight();
  await expect(page.locator('.goal')).toHaveText('Defeat the Conductor');
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
  await expect(end).toBeVisible(fighting);
  const facts = () => page.evaluate(() => { const { e } = window.redline.battle!; return [e.round, e.active!.id, ...e.creatures.map((c) => [c.name, c.hp, c.pos.x, c.pos.y])]; });
  const before = await facts();
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(end).toBeVisible(fighting);
  expect(await facts()).toEqual(before);
  await page.evaluate(() => { const c = window.redline.battle!.e.get('foe-0'); c.hp = 1; c.ac = 1; });
  await playFight(page);
  await expect(talk).toContainText('The Conductor falls', fighting);
});

test('a move that got somebody hit can’t be taken back', async ({ page }) => {
  await enter(page);
  await page.locator('[data-scene=mall]').click();
  while (await page.locator('.foes button').count()) await page.locator('.foes button').first().click();
  await page.locator('[data-foe=skeletal-champion]').click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  const goal = await page.evaluate(() => {
    const { battle, stage } = window.redline, e = battle!.e, me = e.active!, foe = e.get('foe-0');
    foe.pos = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: me.pos.x + x!, y: me.pos.y + y! })).find((p) => e.grid.open(p) && !e.occupant(p))!; foe.reaction = true; foe.acted = true;
    const w = [...e.walks(me, 15).values()].find((x) => e.threats(me, x.path).length && x.path.length > 2)!, to = w.path.at(-1)!;
    stage.look(to, true); return new Promise<{ x: number; y: number }>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(stage.screenOf(to)))));
  });
  await page.mouse.move(goal.x, goal.y);
  await expect(page.locator('.tip')).toContainText('Reactive Strike');
  await page.mouse.click(goal.x, goal.y);
  await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('foe-0').reaction)).toBe(false);
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  await expect(page.getByRole('button', { name: /^Undo/ })).toHaveCount(0);
});

test('a sandbox fight doesn’t cost you the one you left on the train', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await page.getByRole('button', { name: 'Leave it' }).click();
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  const plan = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).fights.run.plan.seed as number, KEY), before = await plan();
  await page.reload();
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  expect(await plan()).toBe(before);
});

test('difficulty changes the next fight and leaves one already going alone', async ({ page }) => {
  await open(page);
  const pick = async (name: string) => { await page.getByRole('button', { name: /^Settings/ }).click(); await page.getByRole('button', { name, exact: true }).click(); await page.getByRole('button', { name: 'Done' }).click(); };
  const fight = async () => { await page.getByRole('button', { name: /^Sandbox/ }).click(); await page.getByRole('button', { name: 'Fight', exact: true }).click(); await expect(page.locator('.end:visible')).toBeVisible(fighting); };
  const health = () => page.evaluate(() => window.redline.battle!.e.creatures.filter((c) => c.side === 'foe').map((c) => c.maxHp));
  await fight();
  const book = await health();
  await page.reload();
  await pick('Merciless');
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible(fighting);
  expect(await health()).toEqual(book);
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Start the fight over' }).click();
  await expect.poll(health, { timeout: 30_000 }).toEqual(book.map((hp) => Math.round(hp * 1.25)));
});

test('a stale tab cannot overwrite a story by changing speed', async ({ page }) => {
  await open(page);
  const stale = await page.context().newPage();
  await stale.goto('/');
  await stale.getByRole('button', { name: /^Settings/ }).click();
  await begin(page);
  await expect(page.locator('.dialogue')).toBeVisible(fighting);
  expect((await saved(page)).chapter).toBe('kettle');
  await stale.getByRole('button', { name: 'Quick', exact: true }).click();
  expect((await saved(page)).chapter).toBe('kettle');
  await expect(stale.getByRole('alert')).toContainText('another tab');
  await stale.getByRole('button', { name: 'Reload saved game' }).click();
  await expect(stale.getByRole('button', { name: /^Continue/ })).toBeVisible();
});

test('a preferences file cannot replace progress', async ({ page }) => {
  await open(page);
  await begin(page);
  await expect(page.locator('.dialogue')).toBeVisible(fighting);
  await page.getByRole('button', { name: 'Leave story' }).click();
  await page.getByRole('button', { name: /^Settings/ }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'settings.json', mimeType: 'application/json', buffer: Buffer.from('{"settings":{}}') });
  await expect(page.getByRole('status')).toContainText('Nothing was changed');
  expect((await saved(page)).chapter).toBe('kettle');
});

test('a choice between stops finishes saving before another ticket can be taken', async ({ page, context }) => {
  await open(page);
  await page.getByRole('button', { name: /^Last Train/ }).click();
  const earlier = await context.newPage();
  await earlier.goto('/');
  await earlier.evaluate(key => new Promise<void>(ready => {
    void navigator.locks.request(key, () => {
      ready();
      return new Promise<void>(resolve => addEventListener('pagehide', () => resolve(), { once: true }));
    });
  }), KEY);
  await page.getByRole('button', { name: 'Leave it' }).click();
  await expect(page.locator('.line-screen')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.ticket')).toHaveCount(0);
  await earlier.close();
  await expect(page.locator('.ticket')).toHaveCount(2);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.ticket')).toHaveCount(2);
});

for (const conflict of [false, true]) {
  test(conflict ? 'a queued turn cannot replace progress made in a second tab on reload' : 'reloading while the save lock is busy keeps the last tap', async ({ page, context }) => {
    await enter(page);
    await page.getByRole('button', { name: 'Fight', exact: true }).click();
    await expect(page.locator('.end:visible')).toBeVisible(fighting);
    const other = await context.newPage();
    await other.goto('/');
    await other.evaluate(key => new Promise<void>(ready => {
      void navigator.locks.request(key, () => {
        ready();
        return new Promise<void>(resolve => addEventListener('pagehide', () => resolve(), { once: true }));
      });
    }), KEY);
    await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length)).toBeGreaterThan(0);
    if (conflict) await other.evaluate(key => {
      const s = JSON.parse(localStorage.getItem(key)!);
      localStorage.setItem(key, JSON.stringify({ ...s, name: 'The other player' }));
    }, KEY);
    await page.reload();
    await other.close();
    await page.getByRole('button', { name: /Back to the fight/ }).click();
    await expect(page.locator('.end:visible')).toBeVisible(fighting);
    const count = await page.evaluate(() => window.redline.battle!.line.answers.length);
    if (conflict) {
      expect(count).toBe(0);
      expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).name, KEY)).toBe('The other player');
    } else expect(count).toBeGreaterThan(0);
  });
}
