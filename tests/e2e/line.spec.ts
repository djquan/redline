import type { Rider } from '../../src/game/run';
import { expect, open, playFight, test, worn } from './play';

const riding = { timeout: 60_000 };
const board = async (page: import('@playwright/test').Page) => { await open(page); await page.getByRole('button', { name: /^Last Train/ }).click(); await page.getByRole('button', { name: 'Leave it' }).click(); await expect(page.locator('.ticket')).toHaveCount(2); };
const softenFoes = (page: import('@playwright/test').Page) => page.evaluate(() => { const { e } = window.redline.battle!; for (const c of [...e.creatures, ...e.late.map((x) => x.c)]) if (c.side === 'foe') { c.hp = 1; c.ac = 1; } });

test('a stop is ridden, won, and leaves its mark on the next', async ({ page }) => {
  await board(page);
  await page.locator('.ticket').last().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await softenFoes(page);
  await playFight(page);
  const recovered = page.locator('.scorecard tbody small');
  await expect(recovered).toHaveCount(4);
  const hp = (await recovered.allTextContents()).map(line => line.match(/(\d+ \/ \d+) HP/)?.[1]);
  await page.getByRole('button', { name: 'Back aboard' }).click();
  await expect(page.locator('.seat .hp')).toHaveText(hp.map(value => value ?? 'Missing HP'));
  const changes = page.locator('.seat .recovery');
  await expect(changes).toHaveCount(4);
  const before = await changes.allTextContents();
  expect(before.every(line => line.startsWith('Last stop'))).toBe(true);
  await expect(page.locator('.find')).toContainText('Who carries it?');
  await page.getByRole('button', { name: 'Take it' }).first().click();
  await expect(page.locator('.seat .found')).toHaveCount(1);
  await expect(page.locator('.map [aria-current]')).toHaveText('Gallery Place');
  await expect(page.locator('.map .past')).toHaveCount(0);
  await expect(page.locator('.ticket')).toHaveCount(0);
  await page.locator('.passage .choices button').last().click();
  const told = await page.locator('.passage .told').textContent();
  await page.reload();
  await page.getByRole('button', { name: /^Last Train.*stop 2 of 6/ }).click();
  await expect(page.locator('.passage .told')).toHaveText(told!);
  await expect(changes).toHaveText(before);
  await expect(page.locator('.map [aria-current]')).toHaveText('Gallery Place');
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.locator('.map .past')).toHaveText('Gallery Place');
  await expect(page.locator('.map [aria-current]')).toHaveText('Judiciary Square');
  await expect(page.locator('.ticket')).toHaveCount(2);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train.*stop 2 of 6/ }).click();
  await expect(page.locator('.seat .found')).toHaveCount(1);
});

test('closing the page in the middle of a stop goes back into the same fight', async ({ page }) => {
  await board(page);
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  const facts = () => page.evaluate(() => { const { e } = window.redline.battle!; return [e.round, e.active!.id, ...e.creatures.map((c) => [c.id, c.hp, c.pos.x, c.pos.y])]; });
  const before = await facts();
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  expect(await facts()).toEqual(before);
});

test('giving up asks first, then starts again from the first stop', async ({ page }) => {
  await board(page);
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await softenFoes(page);
  await playFight(page);
  await page.getByRole('button', { name: 'Back aboard' }).click();
  await page.getByRole('button', { name: 'Give up' }).click();
  await page.getByRole('button', { name: 'Never mind' }).click();
  await expect(page.locator('.map [aria-current]')).toHaveText('Gallery Place');
  await expect(page.locator('.passage')).toBeVisible();
  await page.getByRole('button', { name: 'Give up' }).first().click();
  await page.locator('.modal').getByRole('button', { name: 'Give up' }).click();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.map .past')).toHaveCount(0);
  await expect(page.locator('.logbook li')).toHaveCount(1);
});

test('leaving a fight on the line is no way out of it, except by giving up the run', async ({ page }) => {
  await board(page);
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThan(0);
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  const answers = () => page.evaluate(() => window.redline.battle!.line.answers.length), before = await answers();
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Save and leave' }).click();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  expect(await answers()).toBe(before);
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Give up the run' }).click();
  await page.getByRole('button', { name: 'Never mind' }).click();
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.getByRole('button', { name: 'Leave fight' }).click();
  await page.getByRole('button', { name: 'Give up the run' }).click();
  await page.locator('.modal').getByRole('button', { name: 'Give up', exact: true }).click();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.map .past')).toHaveCount(0);
  await expect(page.locator('.logbook li')).toHaveCount(1);
});

test('tonight’s train offers the same stops again, and a finished ride goes in the logbook', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.logbook')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Express', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Tonight’s train' }).click();
  const offered = await page.locator('.passage .choices').textContent();
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await page.getByRole('button', { name: 'Tonight’s train' }).click();
  expect(await page.locator('.passage .choices').textContent()).toBe(offered);
  await page.locator('.passage .choices button').first().click();
  await page.getByRole('button', { name: 'Take it' }).first().click();
  await expect(page.locator('.seat .found')).toHaveCount(1);

  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await page.evaluate(() => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    s.run.cleared = 5; s.run.aboard = null; s.run.at = null; delete s.run.claim;
    s.run.signatures = [2]; delete s.fights.run;
    s.run.scores = { maren: { damage: 40, downs: 3, healing: 0 } };
    // The daily find can go to any eligible rider. Set the entire final-stop loadout.
    for (const rider of s.run.riders as Rider[]) {
      rider.boons = rider.build.id === 'maren' ? ['boots'] : rider.build.id === 'ilyrene' ? ['exits'] : [];
      delete rider.stamps;
    }
    localStorage.setItem(k, JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: /^Last Train.*stop 6 of 6/ }).click();
  await page.locator('.ticket').click();
  await expect(page.locator('.dialogue')).toContainText('Tickets, please.', riding);
  const gear = ['ilyrene/exits/chest', 'maren/boots/footl', 'maren/boots/footr'];
  expect(await worn(page)).toEqual(gear);
  await expect(page.locator('.speaker-name')).toHaveText('The Motorman');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('train-cars')?.visible)).toBe(true);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.dialogue')).toContainText('Sol draws');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  expect(await worn(page)).toEqual(gear);
  await softenFoes(page);
  await playFight(page);
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.speaker-name')).toHaveText('Ray Castellano');
  expect(await page.evaluate(() => {
    const { stage } = window.redline;
    return [stage.units.has('relief-driver'), stage.world.getObjectByName('driver-cap')?.visible,
      stage.world.getObjectByName('train-cars')?.visible, stage.world.getObjectByName('express-warning')?.visible,
      stage.world.getObjectByName('gate-arm')?.rotation.z];
  })).toEqual([true, true, false, false, Math.PI / 2]);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.modal h2')).toHaveText('End of the line');
  await expect(page.locator('.album-new')).toContainText('Express Boots');
  await expect(page.locator('.scorecard tr', { hasText: 'Maren' })).toContainText('Express Boots');
  expect(Number(await page.locator('.scorecard tr', { hasText: 'Maren' }).locator('td').first().textContent())).toBeGreaterThanOrEqual(40);
  await page.getByRole('button', { name: 'Ride again' }).click();
  await expect(page.locator('.logbook li')).toHaveCount(1);
  await expect(page.locator('.logbook li')).toContainText('End of the line, tonight’s train');
  await expect(page.locator('.trains')).toContainText('Your best tonight, 6 of 6');
  await page.locator('.album summary').click();
  await expect(page.locator('.album [data-keepsake=boots] .find-preview')).toContainText('Express Boots');
  await expect(page.locator('.album [data-keepsake=exits] .find-preview')).toContainText('Emergency Exit Map');
  await page.getByRole('button', { name: 'Express', exact: true }).click();
  await expect(page.locator('.trains')).toContainText('every stop has a find');
  await page.getByRole('button', { name: 'Leave it' }).click();
  await expect(page.locator('.ticket')).toHaveCount(2);
  await expect(page.locator('.terms strong', { hasText: 'Low' })).toHaveCount(0);
});

test('a potion can be drunk between stops, and a find is on its owner’s card in the fight', async ({ page }) => {
  await board(page);
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await softenFoes(page);
  await playFight(page);
  await page.getByRole('button', { name: 'Back aboard' }).click();
  await page.evaluate(() => {
    const key = 'redline.save.v1', save = JSON.parse(localStorage.getItem(key)!);
    save.run.aboard = null; save.run.found = null;
    save.run.riders.forEach((r: { state: object; boons: string[] }, i: number) => { r.state = { ...r.state, hp: i ? 99 : 2, items: { 'healing-potion': i ? 0 : 1 } }; });
    save.run.riders[0].boons = ['vest'];
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  const hp = page.locator('.seat .hp').first(), before = parseInt((await hp.textContent())!);
  await page.setViewportSize({ width: 475, height: 660 });
  const potion = page.getByRole('button', { name: 'Drink a potion' }), scrolled = () => page.locator('.line-screen').evaluate((x) => x.scrollTop);
  await potion.scrollIntoViewIfNeeded();
  const was = await scrolled();
  expect(was).toBeGreaterThan(0);
  await potion.click();
  await expect(potion).toHaveCount(0);
  expect(Math.abs((await scrolled()) - was)).toBeLessThan(80);
  const after = parseInt((await hp.textContent())!);
  expect(after).toBeGreaterThan(before);
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  expect(parseInt((await hp.textContent())!)).toBe(after);
  await page.locator('.ticket').first().click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await page.locator('.party .hero, .hero').first().click();
  await expect(page.getByText('+6 Hit Points.')).toBeVisible();
});

test('the last hero falls with the Motorman and reaches the ledger once', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Settings/ }).click();
  await page.locator('input[type=file]').setInputFiles('docs/audit/motorman-before.json');
  await page.getByRole('button', { name: 'Replace save', exact: true }).click();
  await page.getByRole('button', { name: /^Last Train.*stop 6/ }).click();
  await expect(page.locator('.end:visible')).toBeVisible(riding);
  await page.getByRole('tab', { name: 'Attack' }).click();
  await page.locator('[data-action="strike:main:staff"]').click();
  await page.locator('.line .leader').click();
  await expect(page.locator('.dialogue')).toContainText('End of the line', riding);
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.modal h2')).toHaveText('End of the line');
  await page.getByRole('button', { name: 'Main menu' }).click();
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.logbook li')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Express', exact: true })).toBeEnabled();
});

test('a practice victory over the driver writes no ride and unlocks no express', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Settings/ }).click();
  await page.locator('input[type=file]').setInputFiles('docs/audit/motorman-before.json');
  await page.getByRole('button', { name: 'Replace save', exact: true }).click();
  await page.getByRole('button', { name: /^Last Train.*stop 6/ }).waitFor();
  await page.evaluate(() => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    const fight = s.fights.run;
    fight.plan.rehearsal = true;
    localStorage.setItem(k, JSON.stringify({ ...s, fights: { sandbox: fight }, run: null, rides: [], farthest: 5 }));
  });
  await page.reload();
  await page.getByRole('button', { name: /Back to the fight/ }).click();
  await page.getByRole('tab', { name: 'Attack' }).click();
  await page.locator('[data-action="strike:main:staff"]').click();
  await page.locator('.line .leader').click();
  await expect(page.locator('.modal h2')).toHaveText('Practice · The party stands');
  await page.locator('.modal [data-answer=home]').click();
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await expect(page.locator('.logbook li')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Express', exact: true })).toBeDisabled();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).farthest)).toBe(5);
});
