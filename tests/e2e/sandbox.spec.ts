import { enter, clickSquare, reveal, lightSignals, expect, open, playFight, test } from './play';


for (const scene of ['tavern', 'ruin', 'crypt', 'metro', 'mall', 'georgetown', 'rift']) {
  test(`a fight starts in ${scene}`, async ({ page }) => {
    await enter(page);
    await page.locator(`[data-scene=${scene}]`).click();
    await page.locator('[data-roll=moderate]').click();
    await expect(page.locator('.threat b')).toHaveText(/Low|Moderate/);
    await page.getByRole('button', { name: 'Fight', exact: true }).click();
    await expect(page.locator('.end:visible, .modal:visible').first()).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.line li').first()).toBeVisible();
  });
}

test('a whole fight plays out with the mouse and keyboard', async ({ page }) => {
  test.setTimeout(300_000);
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await playFight(page);
  await expect(page.locator('.modal h2')).toHaveText(/The party (stands|falls)/);
  await expect(page.locator('.scorecard tbody tr')).toHaveCount(4);
  const damage = await page.locator('.scorecard tbody tr td:nth-of-type(1)').allInnerTexts();
  expect(damage.reduce((t, x) => t + Number(x), 0)).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.redline.stage.effects.root.children.length), { message: 'every effect cleans up after itself' }).toBe(0);
  await page.getByRole('button', { name: 'Fight it again' }).click();
  await expect(page.locator('.end')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.round')).toHaveText('Round 1');
});

test('reactions ask first when the player wants them to', async ({ page }) => {
  await open(page, 3, { reactions: 'ask' });
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => { for (const c of window.redline.battle!.e.creatures) if (c.side === 'party') c.feats.add('nimble-dodge'); });
  const prompt = page.locator('.prompt'), end = page.locator('.end:visible, .modal:visible').first();
  for (let i = 0; i < 40; i++) {
    await prompt.or(end).first().waitFor({ timeout: 60_000 }).catch(() => {});
    if (await prompt.isVisible()) break;
    if (await page.locator('.modal').count()) throw new Error('The fight ended without one reaction');
    if (await page.locator('.end').count()) await page.keyboard.press('e');
    await page.waitForTimeout(50);
  }
  await expect(prompt).toContainText('Use');
  // A second attack can immediately reuse the prompt for another reaction.
  const offer = await prompt.locator('button.primary').elementHandle();
  const index = await page.evaluate(() => window.redline.battle!.line.answers.length);
  await page.keyboard.press('n');
  await expect.poll(() => page.evaluate(i => window.redline.battle!.line.answers[i], index)).toBe(false);
  await offer.waitForElementState('hidden', { timeout: 20_000 });
});

test('leaving a fight goes back to the setup', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Save and leave' }).click();
  await expect(page.getByRole('heading', { name: 'Sandbox' })).toBeVisible();
  await expect(page.locator('.hud')).toBeHidden();
  await page.getByRole('button', { name: 'Main menu' }).click();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
});

test('starting a fight over puts everyone back where they began, unhurt', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  const starts = await page.evaluate(() => window.redline.battle!.line.plan.party.map((p) => p.at));
  await page.evaluate(() => window.redline.stage.hideRing('foe-0'));
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Start the fight over' }).click();
  await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length)).toBe(0);
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate(() => window.redline.heroes.length)).toBe(4);
  expect(await page.evaluate(() => window.redline.battle!.line.plan.party.map((p) => p.at))).toEqual(starts);
  expect(await page.evaluate(() => window.redline.stage.units.get('foe-0')!.ring.visible)).toBe(true);
});

test('the party walks where you click, then fights from there', async ({ page }) => {
  await enter(page);
  await page.locator('[data-scene=mall]').click();
  await page.getByRole('button', { name: 'Walk around' }).click();
  await expect(page.getByRole('button', { name: 'Start the fight' })).toBeVisible({ timeout: 30_000 });
  const from = await page.evaluate(() => ({ ...window.redline.heroes[0]!.pos }));
  await clickSquare(page, { x: from.x - 3, y: from.y });
  await expect.poll(() => page.evaluate(() => window.redline.heroes[0]!.pos)).toEqual({ x: from.x - 3, y: from.y });
  await page.getByRole('button', { name: 'Start the fight' }).click();
  await expect(page.locator('.end:visible').first()).toBeVisible({ timeout: 60_000 });
});

test('the foe list stops at ten and empties again', async ({ page }) => {
  await enter(page);
  for (let i = 0; i < 6; i++) await page.locator('[data-foe=giant-rat]').click();
  await expect(page.locator('[data-foe=giant-rat]')).toBeDisabled();
  while (await page.locator('.foes button').count()) await page.locator('.foes button').first().click();
  await expect(page.getByRole('button', { name: 'Fight', exact: true })).toBeDisabled();
});

test('one click walks two actions, and says so first', async ({ page }) => {
  await enter(page);
  await page.locator('[data-scene=mall]').click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible').first()).toBeVisible({ timeout: 60_000 });
  const goal = await page.evaluate(() => {
    const e = window.redline.battle!.e, me = e.active!;
    for (const w of [...e.walks(me, e.speed(me) * 2).values()].reverse()) { const to = w.path.at(-1)!; if (e.journey(me, to, 3)?.length === 2) return { to, id: me.id }; }
    throw new Error('Nowhere two actions away');
  });
  const at = await reveal(page, goal.to);
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('2 actions');
  await page.mouse.click(at.x, at.y);
  await expect.poll(() => page.evaluate((id) => { const c = window.redline.battle!.e.get(id); return { pos: c.pos, actions: c.turn.actions }; }, goal.id)).toEqual({ pos: goal.to, actions: 1 });
});

test('the game makes noise, and Off means off', async ({ page }) => {
  await open(page, 7, { volume: 1 });
  /** Loudest sample the player would hear over half a second of clicking. */
  const loudest = () => page.evaluate(async () => {
    const { context, master } = window.redline.sound, meter = context!.createAnalyser(), data = new Float32Array(meter.fftSize);
    master!.connect(meter);
    let peak = 0;
    for (let i = 0; i < 25; i++) { if (i % 8 === 0) window.redline.sound.play('thud'); await new Promise((r) => setTimeout(r, 20)); meter.getFloatTimeDomainData(data); for (const x of data) peak = Math.max(peak, Math.abs(x)); }
    return peak;
  });
  await page.getByRole('button', { name: /^Settings/ }).click();
  expect(await loudest()).toBeGreaterThan(0.05);
  await page.locator('.boost', { hasText: 'Footsteps' }).getByRole('button', { name: 'Off' }).click();
  await page.waitForTimeout(200);
  expect(await loudest()).toBe(0);
});

test('changing places doesn’t pile up graphics memory, and thinking doesn’t cost full speed', async ({ page }) => {
  await open(page);
  /** The graphics card only holds what the camera has seen, so the honest limit is what the place contains. */
  const held = async () => { await page.waitForTimeout(600); return page.evaluate(() => { const { stage } = window.redline, there = new Set<string>(); stage.world.traverse((o) => { if ('geometry' in o) there.add((o.geometry as { uuid: string }).uuid); }); return { ...stage.renderer.info.memory, there: there.size }; }); };
  const go = async (id: string) => { await page.evaluate(() => window.redline.sandbox()); await page.locator(`[data-scene=${id}]`).click(); await page.getByRole('button', { name: 'Walk around' }).click(); await expect(page.getByRole('button', { name: 'Back to setup' })).toBeVisible({ timeout: 30_000 }); };
  const textures: number[] = [];
  for (const id of ['ruin', 'metro', 'mall', 'crypt', 'ruin', 'metro', 'mall', 'crypt', 'ruin']) {
    await go(id);
    const now = await held();
    expect(now.geometries, id).toBeLessThanOrEqual(now.there);
    if (id === 'ruin') textures.push(now.textures);
  }
  expect(textures.at(-1)).toBeLessThan(textures[0]! * 1.1);
  const fps = await page.evaluate(async () => { const { render } = window.redline.stage.renderer.info; await new Promise((r) => setTimeout(r, 1000)); const from = render.frame; await new Promise((r) => setTimeout(r, 2000)); return (render.frame - from) / 2; });
  expect(fps).toBeLessThan(36);
});

test('stopping the leader ends the fight and sends the rest running', async ({ page }) => {
  await enter(page);
  await page.locator('[data-scene=mall]').click();
  await page.locator('[data-goal=leader]').click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.goal')).toHaveText(/^Defeat /);
  await expect(page.locator('.line .leader')).toHaveCount(1);
  await page.evaluate(() => { window.redline.battle!.e.get('foe-0').hp = 1; window.redline.battle!.e.get('foe-0').ac = 1; });
  await playFight(page);
  await expect(page.locator('.modal h2')).toHaveText('The party stands');
});

test('holding out brings in latecomers', async ({ page }) => {
  await enter(page);
  await page.locator('[data-scene=mall]').click();
  await page.locator('[data-goal=hold]').click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  const end = page.locator('.end:visible'), foes = () => page.evaluate(() => { const { battle, stage } = window.redline; return [battle!.e.creatures, [...stage.units.keys()]].map((l) => l.filter((x) => (typeof x === 'string' ? x : x.id).startsWith('foe-')).length); });
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.goal')).toHaveText('Hold out 5 rounds');
  expect(await foes()).toEqual([2, 2]);
  for (let i = 0; i < 12 && (await page.evaluate(() => window.redline.battle!.e.round)) < 3; i++) { await end.waitFor({ timeout: 60_000 }); await page.keyboard.press('e'); await page.waitForTimeout(100); }
  await end.waitFor({ timeout: 60_000 });
  expect(await foes()).toEqual([4, 4]);
  await expect(page.locator('.goal')).toHaveText('Hold out 3 rounds');
  for (let i = 0; i < 12 && (await page.evaluate(() => window.redline.battle!.e.round)) < 5; i++) { await page.evaluate(() => { for (const c of window.redline.battle!.e.creatures) if (c.side === 'party') c.hp = c.maxHp = 500; }); await end.waitFor({ timeout: 60_000 }); await page.keyboard.press('e'); await page.waitForTimeout(100); }
  await expect(page.locator('.goal')).toHaveText('Hold out one more round');
  await expect(page.locator('.log')).toContainText('Last round. Stay up and it’s over');
});

test('music plays under a fight, and has its own off switch', async ({ page }) => {
  await open(page, 7, { volume: 1, music: 1 });
  const loudest = () => page.evaluate(async () => {
    const { context, score } = window.redline.sound, meter = context!.createAnalyser(), data = new Float32Array(meter.fftSize);
    score!.gain.connect(meter);
    let peak = 0;
    for (let i = 0; i < 100; i++) { await new Promise((r) => setTimeout(r, 20)); meter.getFloatTimeDomainData(data); for (const x of data) peak = Math.max(peak, Math.abs(x)); }
    return peak;
  });
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  const peak = await loudest();
  expect(peak).toBeGreaterThan(0.05);
  expect(peak).toBeLessThan(1);
  await page.evaluate(() => window.redline.sound.setMusic(0));
  await page.waitForTimeout(200);
  expect(await loudest()).toBe(0);
});

test('a tap hurries the foes, and the player’s own turn goes back to normal speed', async ({ page }) => {
  await open(page, 7, { pace: 0.75 });
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  const end = page.locator('.end:visible'), waiting = page.locator('button.waiting'), haste = () => page.evaluate(() => window.redline.stage.haste);
  for (let i = 0; i < 6 && !(await waiting.count()); i++) { await end.or(waiting).first().waitFor({ timeout: 60_000 }); if (await end.count()) await page.keyboard.press('e'); await page.waitForTimeout(150); }
  expect(await haste()).toBe(1);
  await waiting.click();
  expect(await haste()).toBe(3);
  await expect(waiting).toHaveCount(0);
  await expect(end).toBeVisible({ timeout: 60_000 });
  expect(await haste()).toBe(1);
});

test('the defeat screen explains what to do with potions left in the pack', async ({ page }) => {
  await enter(page);
  for (let i = 0; i < 3; i++) await page.locator('[data-foe=wight]').click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  const turn = page.locator('.end:visible, .modal:visible').first();
  for (let i = 0; i < 100; i++) {
    await turn.waitFor({ timeout: 30_000 });
    if (await page.locator('.modal:visible').count()) break;
    await page.locator('.end:visible').click();
  }
  await expect(page.locator('.modal h2')).toHaveText('The party falls');
  await expect(page.locator('.modal')).toContainText('Under Gear, spend one action');
  await expect(page.locator('.modal')).toContainText(/Round \d+\. .+ dropped .+ for \d+ damage/);
});

test('Night School keeps the opening through a reload and a rematch', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Practice' }).click();
  await page.locator('[data-drill=cellar]').click();
  const opening = async () => {
    await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
    return page.evaluate(() => {
      const b = window.redline.battle!;
      return { plan: b.line.plan, mark: b.line.mark, who: b.e.active!.id, positions: b.e.creatures.map(c => [c.id, c.pos, c.hp]) };
    });
  };
  const initial = await opening();
  expect(initial.plan.drill).toBe('cellar');
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  expect(await opening()).toEqual(initial);
  await playFight(page);
  await expect(page.locator('.modal')).toContainText(/Extra credit|For a star/);
  await page.getByRole('button', { name: 'Retry same opening' }).click();
  expect(await opening()).toEqual(initial);
  await playFight(page);
  await page.getByRole('button', { name: 'Choose another drill' }).click();
  await expect(page.locator('[data-drill=cellar]')).toContainText('Cleared · By the book');
  await page.reload();
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect(page.locator('.syllabus')).toContainText('1 of 7 cleared');
});

test('two green lamps win a Sandbox fight even with the whole opposition alive', async ({ page }) => {
  await enter(page);
  await page.locator('[data-scene=metro]').click();
  await page.locator('[data-goal=signal]').click();
  await expect(page.locator('.builder')).toContainText('both gold signals');
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await lightSignals(page);
  await expect(page.locator('.modal')).toContainText('Two green signals');
  expect(await page.locator('.scorecard tbody tr td:nth-of-type(1)').allInnerTexts()).toEqual(['0', '0', '0', '0']);
});

test('a bloodless mail run earns a permanent star and offers the challenge again', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Practice' }).click();
  const card = page.locator('[data-drill=lamps]');
  await card.click();
  await lightSignals(page);
  await expect(page.locator('.modal')).toContainText('Extra credit! The night shift waves you through.');
  await page.getByRole('button', { name: 'Choose another drill' }).click();
  await expect(page.locator('.report')).toContainText('★ 1 of 7');
  await page.reload();
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect(card.locator('.star')).toHaveText('★ By the book');
  await expect(card).toContainText('Light both lamps without dropping an enemy.');
  await expect(page.locator('.marks .star')).toHaveCount(1);
});

test('clicking the gold lamp itself spends the quoted Stride and interaction', async ({ page }) => {
  await enter(page);
  await page.locator('[data-goal=signal]').click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await page.getByRole('button', { name: 'Got it' }).click();
  const first = await page.evaluate(() => window.redline.battle!.e.signals[0]!.at);
  const at = await reveal(page, first);
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('Move and light · 2 actions');
  await expect(page.locator('.find-signal')).toContainText('0/2 lit');
  await page.mouse.click(at.x, at.y);
  await expect(page.locator('.find-signal')).toContainText('1/2 lit');
  expect(await page.evaluate(() => window.redline.battle!.line.answers.slice(-2))).toMatchObject([{ action: 'stride' }, { action: 'light-signal' }]);
});
