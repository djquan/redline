import { Timeline } from '../../src/game/timeline';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { PREMADES } from '../../src/rules/premades';
import type { Page } from '@playwright/test';
import { clickSquare, dimCleric, enter, expect, fireCleric, open, openAim, openAura, openBarrage, openBenchFight, openBurning, openChannelFight, openDuel, openFlasks, openGuidance, openHiddenArcher, openHunt, openMedicine, openRange, openRunes, openShields, openSpellshape, openStance, openSureStrike, openSurge, openSwipe, playFight, resumeFight, reveal, tale, test } from './play';

test('a ground light exposes the cultist alone and previews moving the orb to a friend', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await resumeFight(page, dimCleric(10), { motion: true });
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:light:0"]').click();
  const tip = page.locator('.tip');
  const at = await reveal(page, { x: 9, y: 11 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Light · 20-foot radius');
  await expect(tip).toContainText('Lights Riftbound Cultist');
  await expect(tip).toContainText('Stays here');
  await expect(tip).not.toContainText('for enemies too');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('casts Light');
  const move = page.locator('[data-action="move-light:1"]');
  await expect(move).toBeVisible();
  expect(await page.evaluate(() => {
    const { stage, battle } = window.redline, e = battle!.e;
    return [!!stage.world.getObjectByName('light-orb'), e.flatDc(e.get('test'), e.get('foe-0')), e.isLit(e.get('maren').pos)];
  })).toEqual([true, 0, false]);
  const nearby = await reveal(page, { x: 9, y: 7 });
  await page.mouse.move(nearby.x, nearby.y);
  await expect(tip).toContainText('Lights you for enemies too');
  await move.click();
  const orb = await page.evaluate(() => {
    const { stage } = window.redline, core = stage.world.getObjectByName('light-core')!;
    return stage.project(core.getWorldPosition(core.position.clone()));
  });
  await page.mouse.move(orb.x, orb.y);
  await expect(tip).toContainText('Dismiss Light');
  await expect(tip).toContainText('Back in dim light · Riftbound Cultist');
  const friend = await reveal(page, { x: 8, y: 6 });
  await page.mouse.move(friend.x, friend.y);
  await expect(tip).toContainText('Follows Maren Holt');
  await expect(tip).toContainText('Lights you, Maren Holt for enemies too');
  await Promise.all([
    page.waitForFunction(() => {
      const { stage } = window.redline, orb = stage.world.getObjectByName('light-orb');
      return orb && orb.parent === stage.world && orb.position.z < stage.middle('foe-0').z && orb.position.z > stage.middle('maren').z + 1;
    }, undefined, { timeout: 4000 }),
    page.mouse.click(friend.x, friend.y),
  ]);
  await expect(page.getByRole('log')).toContainText('moves Light');
  await expect.poll(() => page.evaluate(() => !!window.redline.stage.units.get('maren')!.actor.root.getObjectByName('light-orb'))).toBe(true);
});

async function fight(page: Page) {
  await enter(page);
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
}

test('the leave question owns keyboard input until dismissed', async ({ page }) => {
  await fight(page);
  const state = () => page.evaluate(() => {
    const { line, e } = window.redline.battle!;
    return { actor: e.active!.id, answers: line.answers, position: e.active!.pos };
  });
  const before = await state(), leave = page.getByRole('button', { name: 'Leave fight' });
  await leave.click();
  for (const key of ['e', 'u', '2', 'y', 'n', 'g', 'ArrowRight']) await page.keyboard.press(key);
  expect(await state()).toEqual(before);
  const question = page.getByRole('dialog', { name: 'Leave the fight?' });
  await expect(question).toBeVisible();
  await page.locator('.end').evaluate(button => button.focus());
  await expect(question.getByRole('button', { name: 'Keep fighting' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(leave).toBeFocused();
  await leave.click();
  await page.keyboard.press('Escape');
  await expect(leave).toBeFocused();
  await leave.click();
  await page.goBack();
  await expect(question).toHaveCount(0);
  expect(await state()).toEqual(before);
});

test('all laptop menu destinations fit with and without resume rows', async ({ page }) => {
  await open(page);
  const menu = page.locator('.route button');
  for (const count of [7, 9]) {
    if (count === 9) {
      await fight(page);
      await page.evaluate(t => {
        const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
        localStorage.setItem(k, JSON.stringify({ ...s, chapter: 'crypt', tale: t, trail: { tale: t, luck: [], entries: [] } }));
      }, tale(['maren']));
      await page.reload();
    }
    await expect(menu).toHaveCount(count);
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of [[1280, 720], [1366, 768], [1280, 800], [1440, 900]] as const) {
      await page.setViewportSize({ width, height });
      expect(await menu.evaluateAll(buttons => buttons.filter(b => {
        const r = b.getBoundingClientRect();
        return r.top < 0 || r.bottom > innerHeight || !b.contains(document.elementFromPoint(r.x + 50, r.y + r.height / 2));
      }).map(b => b.textContent)), width + '×' + height).toEqual([]);
    }
  }
  await page.addStyleTag({ content: '.route b, .route span { font-size: 28px }' });
  await menu.first().focus();
  for (let n = 1; n < 9; n++) await page.keyboard.press('Tab');
  await expect(menu.last()).toBeFocused();
  await expect(menu.last()).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible();
});

test('a keyboard player can inspect initiative, choose a square and finish a turn', async ({ page }) => {
  await fight(page);
  const first = page.getByRole('list', { name: 'Initiative order' }).getByRole('button').first();
  await expect(first).toHaveAccessibleName('Brannoch Emberhand');
  await first.press('Enter');
  await expect(page.locator('.dossier h2')).toHaveText('Brannoch Emberhand');
  await first.press('Enter');
  await page.locator('[data-action^="cast:guidance:"]').press('Enter');
  await page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Maren Holt' }).press('Enter');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('maren').effects.some(effect => effect.id === 'guidance'))).toBe(true);
  await expect(page.getByRole('tab', { name: 'Move' })).toHaveAttribute('aria-selected', 'false');
  await page.getByRole('tab', { name: 'Move' }).press('Enter');
  await page.locator('[data-action=stride]').press('Enter');
  const step = await page.evaluate(() => {
    const e = window.redline.battle!.e, c = e.active!;
    const p = [...e.walks(c, 5).values()].map(w => w.path.at(-1)!).find(p => Math.abs(p.x - c.pos.x) + Math.abs(p.y - c.pos.y) === 1)!;
    return { p, key: p.x > c.pos.x ? 'ArrowRight' : p.x < c.pos.x ? 'ArrowLeft' : p.y > c.pos.y ? 'ArrowDown' : 'ArrowUp', id: c.id };
  });
  await page.keyboard.press('g');
  await page.keyboard.press(step.key);
  await expect(page.getByRole('application', { name: /Battle map/ })).toBeFocused();
  await expect(page.locator('.tip')).toContainText('5 feet');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(id => window.redline.battle!.e.get(id).pos, step.id)).toEqual(step.p);
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.redline.battle!.e.active!.id)).not.toBe(step.id);
});

test('opening spell forms fit on a laptop and overflow is signposted on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fight(page);
  const acts = page.locator('.acts');
  expect(await acts.evaluate(box => box.clientHeight >= box.scrollHeight)).toBe(true);
  await page.setViewportSize({ width: 344, height: 882 });
  await expect(page.locator('.more-actions')).toBeVisible();
  await acts.evaluate(box => { box.scrollTop = box.scrollHeight; });
  await expect(page.locator('.more-actions')).toBeHidden();
});

test('the train warning keeps the objective visible and identifies exposed riders', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await page.getByRole('button', { name: 'Leave it' }).click();
  await expect(page.locator('.ticket')).toHaveCount(2);
  await page.evaluate(() => {
    const key = 'redline.save.v1', s = JSON.parse(localStorage.getItem(key)!);
    Object.assign(s.run, { seed: 33, cleared: 5, at: null, aboard: null });
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: /^Last Train/ }).click();
  await page.locator('.ticket').click();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continue' }).click();
  const ending = page.locator('.end:visible');
  for (let i = 0; i < 5; i++) {
    await expect(ending).toBeEnabled({ timeout: 30000 });
    if (await page.evaluate(() => window.redline.battle!.e.express !== null)) break;
    await ending.click();
  }
  await expect(page.locator('.goal')).toHaveText('Defeat the Motorman');
  await expect(page.locator('.train-due .wide')).toBeVisible();
  await expect(page.locator('.train-due')).toContainText('on the Motorman’s turn');
  await page.locator('.train-due').click();
  await expect(page.locator('.dossier .wave div')).toHaveCount(await page.locator('.party-rail .in-lane').count());
  await page.getByRole('button', { name: 'Back to the fight' }).click();
  await expect(page.locator('.party-rail .in-lane').first()).toBeVisible();
  for (const [width, height] of [[344, 882], [751, 390]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.train-due')).toBeInViewport();
    expect(await page.evaluate(() => document.querySelector('.state')!.getBoundingClientRect().bottom <= document.querySelector('.party-rail')!.getBoundingClientRect().top)).toBe(true);
  }
});

test('closing a note returns to the leave question without dismissing it', async ({ page }) => {
  await open(page, 7, { notes: true });
  await page.getByRole('button', { name: /^Sandbox/ }).click();
  await page.getByRole('button', { name: 'Fight', exact: true }).click();
  await expect(page.locator('.end:visible')).toBeVisible({ timeout: 60_000 });
  const leave = page.getByRole('button', { name: 'Leave fight' });
  await leave.click();
  const question = page.locator('.modal:not(.pad)'), note = question.getByRole('button', { name: 'Write a note' });
  await note.click();
  const writing = page.getByRole('textbox', { name: 'Your note' });
  await writing.fill('e u y');
  await question.locator('[data-answer=stay]').evaluate(b => b.focus());
  await expect(writing).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(note).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(writing).toHaveValue('e u y');
  await page.goBack();
  await expect(note).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(leave).toBeFocused();
  expect(await page.evaluate(() => window.redline.battle!.line.answers)).toEqual([]);
});

test('a rogue can preview a skill check, Feint and finish the encounter with the mouse', async ({ page }) => {
  await openDuel(page, 1, PREMADES.find(b => b.id === 'pip')!, 'giant-rat');
  await page.getByRole('tab', { name: 'Skills' }).click();
  await page.locator('[data-action=feint]').click();
  const at = await reveal(page, { x: 9, y: 5 });
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip .odds')).toContainText('to succeed');
  await expect(page.locator('.tip')).toContainText('next melee attack this turn');
  await page.mouse.click(at.x, at.y);
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await playFight(page, 24);
  await expect(page.locator('.modal h2')).toHaveText('The party stands');
});

test('after a wolf knocks Maren down she can Crawl, undo and Stand', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openDuel(page, 7, PREMADES.find(b => b.id === 'maren')!, 'wolf', { motion: true });
  const move = page.getByRole('tab', { name: 'Move' });
  await expect(move).toHaveAttribute('title', 'Stand');
  await move.click();
  const crawl = page.locator('[data-action=crawl]');
  await crawl.click();
  const at = await reveal(page, { x: 8, y: 6 });
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('Stay prone and off-guard');
  const start = await page.evaluate(() => window.redline.stage.units.get('maren')!.actor.root.position.x);
  await Promise.all([
    page.waitForFunction(from => {
      const body = window.redline.stage.units.get('maren')!.actor.root;
      return body.position.x < from && body.getObjectByName('lowerarml')!.rotation.z < -1.35;
    }, start, { timeout: 4000 }),
    page.mouse.click(at.x, at.y),
  ]);
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await expect(page.locator('[data-action=stride]')).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: /^Undo/ }).click();
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  expect(await page.evaluate(() => window.redline.battle!.e.get('maren').pos)).toEqual({ x: 9, y: 6 });
  await move.click();
  await page.locator('[data-action=stand]').click();
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await expect(crawl).toHaveCount(0);
  await expect(page.locator('[data-action=drop-prone]')).toBeVisible();
  expect(await page.evaluate(() => window.redline.sound.context)).toBeNull();
});

test('the last-action lesson quotes the equipped buckler and explains cover', async ({ page }) => {
  const maren = PREMADES.find(b => b.id === 'maren')!;
  await openDuel(page, 1, { ...maren, hands: { ...maren.hands, off: 'buckler' } }, 'giant-rat', { lessons: true });
  for (const x of [8, 9]) {
    await page.getByRole('tab', { name: 'Move' }).click();
    await page.locator('[data-action=step]').click();
    await clickSquare(page, { x, y: 6 });
    await expect.poll(() => page.evaluate(() => window.redline.battle!.e.get('maren').pos.x)).toBe(x);
  }
  await expect(page.locator('.lesson')).toContainText('Raise Shield gives +1 AC');
  await expect(page.locator('.lesson')).toContainText('only the higher bonus counts');
  await page.getByRole('tab', { name: 'Gear' }).click();
  await page.locator('[data-action=raise-shield]').hover();
  await expect(page.locator('.tip')).toContainText('+1 AC until your next turn');
});

test('Nimble Dodge shows the AC change before rolling and logs the defended result', async ({ page }) => {
  const pip = { ...PREMADES.find(b => b.id === 'pip')!, classFeats: ['nimble-dodge'] };
  await openDuel(page, 25, pip, 'giant-rat', { ask: true });
  const prompt = page.locator('.prompt');
  await expect(prompt).toContainText('Giant Rat uses Jaws. Raise AC from 18 to 20 for this attack?');
  await expect(prompt).not.toContainText('rolled');
  await page.keyboard.press('y');
  await expect(prompt).toBeHidden();
  await expect(page.locator('.end:visible')).toBeVisible();
  const detail = page.getByRole('log').locator('small').filter({ hasText: 'Nimble Dodge' });
  await expect(detail).toBeVisible();
  await expect(detail).toHaveText('d20 12 +6 = 18 vs 20 [AC +2 Nimble Dodge]');
});

test('the dossier shows only the stronger of two Phantom Pains and its actual defense penalties', async ({ page }) => {
  const bard = { ...PREMADES.find(b => b.id === 'fizzwick')!, spells: ['phantom-pain'] };
  const cast = { action: 'cast:phantom-pain:0', target: { creatures: ['foe-0'] } };
  const line = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 23, challenge: 'easy',
    party: [{ build: bard, at: { x: 9, y: 6 } }, { build: { ...bard, id: 'second', name: 'Echo' }, at: { x: 10, y: 6 } }],
    foes: [{ id: 'orc-veteran', at: { x: 9, y: 3 } }],
  }, [cast, { action: 'end' }, cast]);
  await resumeFight(page, line);
  await page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Orc Veteran' }).press('Enter');
  const card = page.locator('.dossier');
  await expect(card.locator('p.bad b')).toHaveText(['sickened 2', '1d4 mental']);
  await expect(card.locator('.vitals dd b')).toHaveText(['15', '+5', '+4', '+1']);
  await expect(card.locator('.vitals small')).toHaveText(['base 17', 'base +7', 'base +6', 'base +3']);
  await expect(card.locator('.vitals .bad')).toHaveCount(4);
  await expect(card.locator('.vitals div').first()).toHaveAttribute('title', '−2 sickened');
});

test('Fear accounts for targeting a hidden archer before rolling Will', async ({ page }) => {
  await openHiddenArcher(page, 8, false);
  await page.getByRole('tab', { name: 'Magic' }).click();
  const tip = page.locator('.tip'), log = page.getByRole('log');
  await page.locator('[data-action="cast:force-barrage:0"]').hover();
  await expect(tip).toContainText('Force Barrage needs a visible target');
  await page.locator('[data-action="cast:fear:0"]').click();
  const at = await reveal(page, { x: 7, y: 9 });
  await page.mouse.move(at.x, at.y);
  await expect(tip.locator('.odds strong')).toHaveText('30%');
  await expect(tip).toContainText('Hidden · DC 9 flat check · 40% go wide');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('Fear reaches Rooftop Archer');
  await expect(log).toContainText('Hidden · flat check 17 vs 9');
  await expect(log).toContainText('Rooftop Archer: Will save, failure');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await page.locator('[data-action="cast:force-bolt:0"]').click();
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('No attack roll');
  await expect(tip).not.toContainText('Never misses');
  await expect(tip).toContainText('Hidden · DC 9 flat check · 40% go wide');
});

test('the keyboard can decline Guidance before a Feint and use it on the attack', async ({ page }) => {
  await openGuidance(page);
  const prompt = page.locator('.prompt'), log = page.getByRole('log');
  const order = page.getByRole('list', { name: 'Initiative order' });
  const pyro = order.getByRole('button', { name: 'Goblin Pyro' });
  await page.getByRole('tab', { name: 'Magic' }).press('Enter');
  const spell = page.locator('[data-action="cast:guidance:0"]');
  await spell.press('Enter');
  await order.getByRole('button', { name: 'Fizzwick the Loud' }).press('Enter');
  await expect(log).toContainText('casts Guidance');
  await expect(spell).toHaveAttribute('aria-disabled', 'true');
  await expect(spell).toContainText('Spent');
  await page.getByRole('tab', { name: 'Skills' }).press('Enter');
  await page.locator('[data-action=feint]').press('Enter');
  await pyro.press('Enter');
  await expect(prompt).toContainText('Deception · +7 → +8 vs DC 14');
  await expect(log).not.toContainText('feints at');
  await page.keyboard.press('n');
  await expect(log).toContainText('d20 10 +7 = 17 vs 14');
  await page.getByRole('tab', { name: 'Attack' }).press('Enter');
  await page.locator('[data-action="strike:main:rapier"]').press('Enter');
  await pyro.press('Enter');
  await expect(prompt).toContainText('Rapier against Goblin Pyro · +6 → +7 vs DC 15');
  await expect(prompt).toContainText('No reaction needed');
  await page.keyboard.press('y');
  await expect(log).toContainText('d20 2 +6 (+1 guidance) = 9 vs 15');
  await expect(log).toContainText('d20 10 +6 = 16 vs 17');
  await expect(prompt).toBeHidden();
});

test('automatic Guidance skips a redundant attack bonus and protects the following save', async ({ page }) => {
  await openGuidance(page, { anthem: true, ask: false });
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:guidance:0"]').click();
  const order = page.getByRole('list', { name: 'Initiative order' });
  await order.getByRole('button', { name: 'Fizzwick the Loud' }).click();
  await page.getByRole('tab', { name: 'Attack' }).click();
  await page.locator('[data-action="strike:main:rapier"]').click();
  await order.getByRole('button', { name: 'Goblin Pyro' }).click();
  const log = page.getByRole('log');
  await expect(log).toContainText('d20 10 +6 (+1 anthem) = 17 vs 17');
  await expect(log).toContainText('d20 10 +6 (+1 guidance) = 17 vs 17');
  await expect(log).toContainText('Fizzwick the Loud takes 3 damage');
  await expect(page.locator('.prompt')).toBeHidden();
});

test('Runic Weapon previews the main weapon and leaves the second attack alone', async ({ page }) => {
  await openRunes(page);
  const tip = page.locator('.tip'), log = page.getByRole('log');
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.getByRole('button', { name: 'Runic Weapon, Main hand, 2 actions' }).click();
  const at = await reveal(page, { x: 8, y: 6 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Shortsword · +7 → +8 to hit. 1d6+4 → 2d6+4 piercing. Lasts 10 rounds.');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('Pip Underlark gains a +1 rune on Shortsword');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await page.locator('.bar .end').click();
  await expect(page.locator('.whose')).toContainText('Pip');
  const sword = page.locator('[data-action="strike:main:shortsword"]');
  await expect(sword).toContainText('Shortsword +1');
  await sword.hover();
  await expect(tip).toContainText('+8 to hit, 2d6+4 piercing');
  const wolf = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Wolf' });
  await sword.press('Enter');
  await wolf.press('Enter');
  await expect(log).toContainText('d20 5 +7 (+1 runic weapon) = 13 vs 13');
  await expect(log).toContainText('9 piercing + 6 sneak attack');
  await page.locator('[data-action="strike:off:dagger"]').press('Enter');
  await wolf.press('Enter');
  await expect(log).toContainText('d20 13 +7 (−4 multiple attacks) = 16 vs 13');
  await expect(log).toContainText('7 piercing + 5 sneak attack');
});

test('Runic Weapon favors the enchanted dagger on a map click after resuming', async ({ page }) => {
  await openRunes(page, { level: 9 });
  const order = page.getByRole('list', { name: 'Initiative order' }), log = page.getByRole('log');
  await page.getByRole('tab', { name: 'Magic' }).press('Enter');
  await page.getByRole('button', { name: 'Runic Weapon, Off hand, 2 actions' }).press('Enter');
  await order.getByRole('button', { name: 'Pip Underlark' }).press('Enter');
  await expect(log).toContainText('Pip Underlark gains a +1 rune on Dagger');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await page.locator('.bar .end:enabled').press('Enter');
  await expect(page.locator('.whose')).toContainText('Pip');
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  await expect(page.locator('[data-action="strike:off:dagger"]')).toContainText('Dagger +1');
  await expect(page.locator('[data-action="strike:off:dagger:thrown"]')).toContainText('Throw dagger +1');
  const at = await reveal(page, { x: 8, y: 5 });
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('Dagger +16 vs 21, +1 runic weapon');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('Pip Underlark hits Wolf with Dagger');
  await expect(log).toContainText('12 piercing + 4 sneak attack');
});

test('Weapon Surge keeps a mace charged through a punch and turns a miss into a hit', async ({ page }) => {
  await openSurge(page);
  const order = page.getByRole('list', { name: 'Initiative order' }), log = page.getByRole('log');
  const wolf = order.getByRole('button', { name: 'Wolf' });
  await page.getByRole('tab', { name: 'Magic' }).press('Enter');
  const cast = page.getByRole('button', { name: 'Weapon Surge, Mace, 1 action' });
  await cast.hover();
  await expect(page.locator('.tip')).toContainText('Strike with Mace before your next turn gains +1 status to hit and +2d6 spirit');
  await cast.press('Enter');
  await expect(log).toContainText('casts Weapon Surge on Mace');
  const attacks = page.getByRole('tab', { name: 'Attack' });
  await expect(attacks).toHaveAttribute('title', 'Mace');
  await expect(attacks).toHaveAttribute('aria-selected', 'true');
  const mace = page.locator('[data-action="strike:main:mace"]');
  await expect(mace).toContainText('+2d6');
  await expect(page.locator('[data-action="strike:off:dagger"]')).not.toContainText('+2d6');
  await page.locator('[data-action="strike:body:fist"]').press('Enter');
  await wolf.press('Enter');
  await expect(log).toContainText('13 bludgeoning');
  await expect(mace).toContainText('−5 · +2d6');
  await mace.press('Enter');
  await wolf.press('Enter');
  await expect(log).toContainText('−5 multiple attacks, +1 weapon surge) = 23 vs 23');
  await expect(log).toContainText('17 bludgeoning + 6 spirit');
});

test('a charged off-hand dagger becomes the default map Strike after a reload', async ({ page }) => {
  await openSurge(page);
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.getByRole('button', { name: 'Weapon Surge, Dagger, 1 action' }).click();
  await expect(page.getByRole('log')).toContainText('casts Weapon Surge on Dagger');
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  const attacks = page.getByRole('tab', { name: 'Attack' });
  await expect(attacks).toHaveAttribute('title', 'Dagger');
  await expect(attacks).toHaveAttribute('aria-selected', 'true');
  const at = await reveal(page, { x: 9, y: 5 });
  await page.mouse.move(at.x, at.y);
  const tip = page.locator('.tip');
  await expect(tip).toContainText('Weapon Surge · +2d6 spirit');
  await expect(tip).toContainText('Dagger +15 vs 23');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('hits Wolf with Dagger');
  await expect(page.getByRole('log')).toContainText('13 piercing + 9 spirit');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await expect(page.locator('[data-action="strike:off:dagger"]')).not.toContainText('+2d6');
});

test('a burning bard can use the keyboard to put out the fire before taking damage', async ({ page }) => {
  await openBurning(page, 4);
  const fizz = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Fizzwick the Loud' });
  const gear = page.getByRole('tab', { name: 'Gear' }), log = page.getByRole('log');
  await expect(gear).toHaveAttribute('title', 'Smother Flames');
  await expect(page.locator('.end small')).toHaveText('0–3 damage');
  await fizz.press('Enter');
  const card = page.locator('.dossier');
  await expect(card).toContainText('Resists fire 2');
  await expect(card).toContainText('A DC 10 flat check ends it. Gear → Smother Flames');
  await card.getByRole('button', { name: 'Close' }).click();
  await gear.press('Enter');
  const action = page.locator('[data-action="assist:fire"]');
  await expect(action).toContainText('55%');
  await action.press('Enter');
  await fizz.press('Enter');
  await expect(log).toContainText('Fizzwick the Loud shakes off the fire');
  await expect(log).toContainText('flat check 10 vs 10');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await expect(page.locator('.end small')).toHaveCount(0);
  expect(await page.evaluate(() => window.redline.battle!.e.get('fizzwick').hp)).toBe(15);
  await expect(page.getByRole('button', { name: /^Undo/ })).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await fizz.press('Enter');
  await expect(card).toContainText('Resists fire 2');
  await expect(card).not.toContainText('persistent fire');
  await expect(card).not.toContainText('1d4+1 fire');
});

test('a friend using water can save a Charhide goblin on a five without putting out the oil', async ({ page }) => {
  const priest = PREMADES.find(b => b.id === 'brannoch')!, fizz = PREMADES.find(b => b.id === 'fizzwick')!;
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'laundry', time: 'night', seed: 54, challenge: 'normal',
    party: [
      { build: { ...priest, level: 10, heritage: 'strong-blooded-dwarf' }, at: { x: 9, y: 6 } },
      { build: fizz, at: { x: 10, y: 6 } },
    ],
    foes: [{ id: 'goblin-pyro', at: { x: 11, y: 6 }, against: 1 }],
  }, Array.from({ length: 6 }, () => ({ action: 'end' }))));
  const order = page.getByRole('list', { name: 'Initiative order' }), card = page.locator('.dossier');
  await order.getByRole('button', { name: priest.name }).click();
  await expect(card).toContainText('Resists poison 5');
  await card.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('tab', { name: 'Gear' }).click();
  const help = page.locator('[data-action="assist:fire"]');
  await expect(help).toContainText('80%');
  await help.click();
  const at = await reveal(page, { x: 10, y: 6 });
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('80% to end fire now · DC 5 flat check. Water helps.');
  await page.mouse.click(at.x, at.y);
  const log = page.getByRole('log');
  await expect(log).toContainText('flat check 5 vs 5');
  await expect(page.locator('.end small')).toHaveText('1–6 damage');
  await order.getByRole('button', { name: fizz.name }).click();
  await expect(card).toContainText('Burning oil');
  await expect(card).not.toContainText('1d4+1 fire');
  await card.getByRole('button', { name: 'Close' }).click();
  await page.locator('.bar .end').click();
  await expect(log).toContainText('6 burning oil');
});

test('a critical flask doubles persistent acid and Sneak Attack while splash stays at one', async ({ page }) => {
  await openFlasks(page, 1, 'acid-flask');
  const log = page.getByRole('log'), tip = page.locator('.tip');
  await page.getByRole('tab', { name: 'Gear' }).click();
  await page.locator('[data-action="item:acid-flask"]').press('Enter');
  const where = await reveal(page, { x: 7, y: 7 });
  await page.mouse.move(where.x, where.y);
  await expect(tip).toContainText('About 6 damage, 10 on a critical');
  await expect(tip).toContainText('Persistent acid · 1d6 or 2d6 on a crit');
  await expect(tip).toContainText('A hit splashes Brannoch Emberhand for 1');
  const target = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Zombie Shambler' });
  await target.press('Enter');
  await expect(log).toContainText('2 acid + 1 splash + 12 sneak attack');
  await expect(log).toContainText('Zombie Shambler takes 2d6 persistent acid at turn end');
  await expect(log).toContainText('Brannoch Emberhand takes 1 damage');
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await target.press('Enter');
  await expect(page.locator('.dossier')).toContainText('2d6 acid');
  await page.locator('.dossier').getByRole('button', { name: 'Close' }).click();
  await page.getByRole('tab', { name: 'Gear' }).click();
  await page.locator('[data-action="item:acid-flask"]').click();
  const again = await reveal(page, { x: 7, y: 7 });
  await page.mouse.move(again.x, again.y);
  await expect(tip).toContainText('Persistent acid · 2d6');
  await expect(tip).not.toContainText('Persistent acid · 1d6');
});

test('a Step brings a long throw into the range protected by Hunt Prey', async ({ page }) => {
  await openRange(page, false);
  const tip = page.locator('.tip'), log = page.getByRole('log');
  const hatchet = page.locator('[data-action="strike:main:hatchet:thrown"]');
  const aim = async () => {
    await hatchet.click();
    const wolf = await reveal(page, { x: 9, y: 10 });
    await page.mouse.move(wolf.x, wolf.y);
    return wolf;
  };
  await page.locator('[data-action="strike:main:hatchet"]').hover();
  await expect(tip).toContainText('Thrown · 10 ft increments');
  await hatchet.hover();
  await expect(tip).toContainText('10 ft increments up to 60 ft');
  await page.locator('[data-action=hunt-prey]').click();
  await clickSquare(page, { x: 9, y: 10 });
  await expect(log).toContainText('marks Wolf as prey');
  await aim();
  await expect(tip).toContainText('−4 range, 25 ft · no range penalty within 20 ft');
  await expect(tip.locator('.odds strong')).toHaveText('40%');
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Move' }).click();
  await page.locator('[data-action=step]').click();
  await clickSquare(page, { x: 9, y: 6 });
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await page.getByRole('tab', { name: 'Attack' }).click();
  const wolf = await aim();
  await expect(tip).toContainText('20 ft · Hunt Prey ignores −2');
  await expect(tip.locator('.odds strong')).toHaveText('60%');
  await page.mouse.click(wolf.x, wolf.y);
  await expect(log).toContainText('d20 11 +6 = 17 vs 15');
  await expect(log).toContainText('Wolf takes 10 damage');
});

test('Battle Medicine previews both checks and applies the expert bonus once', async ({ page }) => {
  await openMedicine(page, 2);
  await page.getByRole('tab', { name: 'Skills' }).click();
  const tip = page.locator('.tip'), trained = page.locator('[data-action="battle-medicine"]'), expert = page.locator('[data-action="battle-medicine:expert"]');
  const at = await reveal(page, { x: 4, y: 7 });
  await trained.click();
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('80%');
  await expect(tip).toContainText('30% critical');
  await expect(tip).toContainText('Restores 2–16 HP');
  await expect(tip).toContainText('Medicine +10 vs 15');
  await page.keyboard.press('Escape');
  await expert.hover();
  await expect(tip).toContainText('2d8+10 HP, 4d8+10 on a critical');
  await expert.click();
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('55%');
  await expect(tip).toContainText('Restores 12–26 HP');
  await expect(tip).toContainText('5% critical failure · 1d8 damage');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('d20 11 +10 = 21 vs 20');
  await expect(page.getByRole('log')).toContainText('Brannoch Emberhand regains 24 HP');
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
});

test('First Aid treats a dying friend at their recovery DC plus five and risks making things worse', async ({ page }) => {
  await openMedicine(page, 172, false, true);
  const tab = page.getByRole('tab', { name: 'Skills' });
  await expect(tab).toHaveAttribute('title', 'Battle Medicine');
  await tab.click();
  await page.locator('[data-action="first-aid"]').click();
  const at = await reveal(page, { x: 4, y: 7 });
  await page.mouse.move(at.x, at.y);
  const tip = page.locator('.tip');
  await expect(tip).toContainText('75%');
  await expect(tip).toContainText('Medicine +10 vs 16');
  await expect(tip).toContainText('5% critical failure · Dying +1');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('Brannoch Emberhand is dying 2');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
});

test('Swipe shows both defenses before one swing through the middle of the pair', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openSwipe(page);
  const swipe = page.locator('[data-action="swipe"]'), tip = page.locator('.tip');
  await expect(swipe).toHaveClass(/suggested/);
  await expect(swipe).toContainText('2 foes');
  await swipe.hover();
  await expect(tip).toContainText('Sweep gives +1 to hit');
  await swipe.click();
  const pick = (name: string) => page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name }).press('Enter');
  await pick('Wolf');
  await expect(tip).toContainText('Battle Axe +13 vs 18, +1 sweep');
  await pick('Goblin Pyro');
  await expect(tip).toContainText('Pick a foe beside Wolf');
  await expect(page.locator('.confirm')).toContainText('Swipe one');
  await pick('Goblin Warrior');
  await expect(page.locator('.swipe > div')).toContainText(['80% Wolf AC 18 · 30% crit', '75% Goblin Warrior AC 19 · 25% crit']);
  const log = page.getByRole('log');
  await expect(log).not.toContainText('with Swipe');
  await page.locator('.confirm').press('Enter');
  await expect(log).toContainText('d20 18 +12 (+1 sweep) = 31 vs 18');
  await expect(log).toContainText('d20 18 +12 (+1 sweep) = 31 vs 19');
  await expect(log).toContainText('Wolf takes 20 damage');
  await expect(log).toContainText('Goblin Warrior takes 20 damage');
  await expect.poll(() => page.evaluate(() => {
    const actor = window.redline.stage.units.get('maren')!.actor;
    return actor.root.getObjectByName('actor-body')!.rotation.y;
  })).toBeCloseTo(Math.atan2(1, 0.5), 1);
  await expect(page.locator('[data-action="strike:main:battle-axe"]')).toContainText('−10');
});

test('Swipe can target one foe when nobody stands beside them and still counts twice', async ({ page }) => {
  await openSwipe(page);
  await page.locator('[data-action="swipe"]').click();
  await page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Goblin Pyro' }).click();
  await expect(page.locator('.swipe')).toContainText('No foe beside Goblin Pyro');
  await page.locator('.confirm').click();
  await expect(page.getByRole('log')).toContainText('critically hits Goblin Pyro with Swipe');
  await expect(page.locator('[data-action="strike:main:battle-axe"]')).toContainText('−10');
  await expect(page.getByRole('log')).not.toContainText('Wolf takes');
});

test('Sure Strike previews both odds, leaves cover intact and shows the two dice on a spell attack', async ({ page }) => {
  await openSureStrike(page, false);
  await page.getByRole('tab', { name: 'Magic' }).click();
  const sure = page.locator('[data-action="cast:sure-strike:0"]'), tip = page.locator('.tip');
  await sure.hover();
  await expect(tip).toContainText('Hand of the Apprentice vs Rooftop Archer');
  await expect(tip).toContainText('30% → 75% to hit');
  await sure.click();
  await expect(page.locator('.hint')).toContainText('Sure Strike · Attack this turn');
  await expect(sure).toContainText('Spent');
  await page.locator('[data-action="cast:telekinetic-projectile:0"]').click();
  const at = await reveal(page, { x: 7, y: 9 });
  await page.mouse.move(at.x, at.y);
  await expect(tip.locator('.odds strong')).toHaveText('75%');
  await expect(tip).toContainText('AC +2 cover');
  await expect(tip).toContainText('Ignores hidden');
  await expect(tip).not.toContainText('flat check');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('d20 19 +7 = 26 vs 18 [AC +2 cover] · Sure Strike rolled 19 and 18');
});

test('Sure Strike removes the prone penalty from a crossbow shot and leaves the shooter down', async ({ page }) => {
  await openSureStrike(page, true);
  await page.getByRole('tab', { name: 'Magic' }).click();
  const sure = page.locator('[data-action="cast:sure-strike:0"]'), tip = page.locator('.tip');
  await sure.hover();
  await expect(tip).toContainText('Crossbow vs Rooftop Archer');
  await expect(tip).toContainText('21% → 70% to hit');
  await sure.click();
  const shot = page.locator('[data-action="strike:main:crossbow"]');
  await expect(shot).toHaveClass(/suggested/);
  await shot.click();
  const at = await reveal(page, { x: 7, y: 9 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Ignores prone and hidden');
  await expect(tip.locator('.odds strong')).toHaveText('70%');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('d20 14 +6 = 20 vs 18 [AC +2 cover] · Sure Strike rolled 14 and 1');
  await expect(page.locator('.party-rail .hero').first()).toHaveAccessibleName(/prone/i);
});

test('Sustain Bless reaches a distant archer and improves her shot', async ({ page }) => {
  await openAura(page, 'bless');
  const closer = await reveal(page, { x: 4, y: 7 });
  await page.mouse.move(closer.x, closer.y);
  await expect(page.locator('.tip')).toContainText('Inside Bless · Maren Holt');
  await page.getByRole('tab', { name: 'Magic' }).click();
  const expand = page.locator('[data-action="sustain:bless"]'), tip = page.locator('.tip');
  await expand.click();
  await expect(tip).toContainText('Sustain Bless · 15 → 25 ft');
  await expect(tip).toContainText('Maren Holt · New');
  await expect(tip).toContainText('9 rounds left · No slot');
  await page.locator('.bar .confirm').click();
  await expect(page.getByRole('log')).toContainText('Brannoch Emberhand sustains Bless');
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await page.locator('.end').click();
  await expect(page.locator('.whose')).toContainText('Maren Holt');
  const farther = await reveal(page, { x: 9, y: 8 });
  await page.mouse.move(farther.x, farther.y);
  await expect(tip).toContainText('Leaving Bless · you');
  await page.locator('[data-action="strike:main:shortbow"]').click();
  const at = await reveal(page, { x: 8, y: 7 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('+1 bless');
});

test('Sustain Bane shows the returning save and the archer entering its radius', async ({ page }) => {
  await openAura(page, 'bane', { seed: 10 });
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="sustain:bane"]').click();
  const tip = page.locator('.tip');
  await expect(tip).toContainText('Sustain Bane · 10 → 20 ft');
  await expect(tip).toContainText('Goblin Warrior, 65% to fail');
  await expect(tip).toContainText('Rooftop Archer, 45% to fail');
  await page.locator('.bar .confirm').click();
  const log = page.getByRole('log');
  await expect(log).toContainText('Goblin Warrior: Will save, success');
  await expect(log).toContainText('Rooftop Archer: Will save, failure');
});

test('Reach Spell lets a wizard arc past the usual thirty feet and marks the next cast', async ({ page }) => {
  await openSpellshape(page, 'reach');
  await page.getByRole('tab', { name: 'Magic' }).click();
  const tip = page.locator('.tip'), arc = page.locator('[data-action="cast:electric-arc:0"]');
  await expect(arc).toHaveClass(/idle/);
  const reach = page.locator('[data-action="shape:reach"]');
  await reach.hover();
  await expect(tip).toContainText('Electric Arc 60 ft');
  await reach.click();
  await expect(arc).toHaveClass(/suggested/);
  await expect(arc).toContainText('60 ft');
  await expect(page.locator('.hint')).toContainText('Reach Spell · Cast next');
  await page.locator('[data-action="cast:shield:0"]').hover();
  await expect(tip).toContainText('Loses Reach Spell');
  await arc.hover();
  await expect(tip).toContainText('Range 60 feet');
  await expect(tip).not.toContainText('Loses Reach Spell');
  await arc.click();
  const order = page.getByRole('list', { name: 'Initiative order' });
  await order.getByRole('button', { name: 'Wolf' }).click();
  await order.getByRole('button', { name: 'Goblin Warrior' }).click();
  const log = page.getByRole('log');
  await expect(log).toContainText('Wolf takes 8 damage');
  await expect(log).toContainText('Goblin Warrior takes 4 damage');
});

test('Widen Spell shows both targets in a twenty foot cone and the shape expires on another action', async ({ page }) => {
  await openSpellshape(page, 'widen');
  await page.getByRole('tab', { name: 'Magic' }).click();
  const tip = page.locator('.tip'), fire = page.locator('[data-action="cast:breathe-fire:0"]');
  const aim = async () => {
    await fire.click();
    const at = await reveal(page, { x: 7, y: 7 });
    await page.mouse.move(at.x, at.y);
  };
  await aim();
  await expect(tip).toContainText('1 foe caught');
  await expect(tip).toContainText('Goblin Warrior');
  await page.keyboard.press('Escape');
  const widen = page.locator('[data-action="shape:widen"]');
  await widen.hover();
  await expect(tip).toContainText('Breathe Fire 20 ft cone');
  await widen.click();
  await expect(fire).toHaveClass(/suggested/);
  await aim();
  await expect(tip).toContainText('2 foes caught · 20 ft cone');
  await expect(tip).toContainText('Wolf');
  await page.keyboard.press('Escape');
  await page.locator('[data-action="cast:shield:0"]').click();
  await expect(page.getByRole('log')).toContainText('Ilyrene Vash loses Widen Spell');
  await expect(fire).not.toContainText('20 ft cone');
});

test('an empty crossbow previews a reload and a second shot without a walk or a free attack', async ({ page }) => {
  await openStance(page, 'crossbow');
  const tip = page.locator('.tip'), log = page.getByRole('log');
  const crossbow = page.locator('[data-action="strike:main:crossbow"]');
  const load = page.locator('[data-action="reload:main:crossbow"]');
  await expect(crossbow).toContainText('Loaded');
  await crossbow.hover();
  await expect(tip).toContainText('Spend 1 action to reload after firing');
  await crossbow.press('Enter');
  await page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Wolf' }).press('Enter');
  await expect(log).toContainText('Wolf takes 12 damage');
  await expect(crossbow).toContainText('Empty');
  await expect(crossbow).toBeDisabled();
  await expect(page.getByRole('tab', { name: 'Attack' })).toHaveAttribute('title', 'Reload Crossbow');
  await load.hover();
  await expect(tip).toContainText('still takes −5 for multiple attacks');
  const at = await reveal(page, { x: 9, y: 4 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Reload then shoot · 2 actions');
  await expect(tip).toContainText('Crossbow +4 vs 15, −5 multiple attacks');
  await expect(tip.locator('.odds strong')).toHaveText('50%');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('Maren Holt reloads Crossbow');
  await expect(log).toContainText('d20 10 +9 (−5 multiple attacks) = 14 vs 15');
  await expect(page.locator('.whose')).toContainText('Pip');
  expect(await page.evaluate(() => window.redline.battle!.e.get('maren').pos)).toEqual({ x: 9, y: 6 });
});

test('Point Blank Stance shows when the longbow loses volley and keeps its damage dice', async ({ page }) => {
  await openStance(page, 'longbow');
  const tip = page.locator('.tip'), log = page.getByRole('log');
  const bow = page.locator('[data-action="strike:main:longbow"]');
  const stance = page.locator('[data-action=point-blank-stance]');
  await bow.hover();
  await expect(tip).toContainText('Volley · −2 to hit within 30 ft');
  await bow.click();
  const at = await reveal(page, { x: 9, y: 4 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Longbow +7 vs 15, −2 volley');
  await expect(tip.locator('.odds strong')).toHaveText('65%');
  await page.keyboard.press('Escape');
  await stance.hover();
  await expect(tip).toContainText('Longbow ignores −2 volley within 30 ft');
  await expect(tip).not.toContainText('damage');
  await stance.press('Enter');
  await expect(log).toContainText('Maren Holt enters Point Blank Stance');
  await bow.hover();
  await expect(tip).toContainText('Point Blank ignores volley');
  await bow.click();
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Longbow +9 vs 15');
  await expect(tip.locator('.odds strong')).toHaveText('75%');
  await expect(tip).toContainText('Point Blank ignores volley');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('d20 18 +9 = 27 vs 15 · Point Blank ignores volley');
  await expect(log).toContainText('12 piercing + 5 deadly');
});

test('Hunter’s Aim shows how much aiming past a friend improves a shot in the dark', async ({ page }) => {
  await openAim(page);
  const tip = page.locator('.tip'), log = page.getByRole('log');
  const aim = page.locator('[data-action="hunters-aim"]');
  const wolf = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Wolf' });
  await aim.hover();
  await expect(tip).toContainText('Ignore concealment and lesser cover');
  await expect(tip).toContainText('Hunt it first');
  await page.locator('[data-action=hunt-prey]').press('Enter');
  await wolf.press('Enter');
  await expect(aim).toContainText('48% → 75%');
  await expect(page.getByRole('tab', { name: 'Attack' })).toHaveAttribute('title', 'Hunter’s Aim');
  await page.locator('[data-action="strike:main:shortbow"]').click();
  const at = await reveal(page, { x: 9, y: 4 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('AC +1 lesser cover');
  await expect(tip).toContainText('dim light · DC 5 flat check');
  await expect(tip.locator('.odds strong')).toHaveText('48%');
  await page.keyboard.press('Escape');
  await aim.click();
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Shortbow +10 vs 16, +2 hunter’s aim');
  await expect(tip).toContainText('Ignores concealment and lesser cover');
  await expect(tip.locator('.odds strong')).toHaveText('75%');
  await expect(tip).not.toContainText('flat check');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('d20 15 +8 (+2 hunter’s aim) = 25 vs 16 · Ignores concealment and lesser cover');
  await expect(log).toContainText('Wolf takes 3 damage');
});

test('Hunter’s Aim keeps the two different throws separate for keyboard users', async ({ page }) => {
  await openAim(page, { hands: { main: 'dagger', off: 'hatchet' } });
  const wolf = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Wolf' });
  await page.locator('[data-action=hunt-prey]').press('Enter');
  await wolf.press('Enter');
  await expect(page.locator('[data-action="hunters-aim"]')).toContainText('Aim · Dagger');
  const off = page.locator('[data-action="hunters-aim:off"]');
  await expect(off).toContainText('Aim · Hatchet');
  await off.press('Enter');
  await wolf.press('Enter');
  await expect(page.getByRole('log')).toContainText('Grukka Two-Rivers hits Wolf with Hatchet (thrown)');
  await expect(page.getByRole('log')).toContainText('Wolf takes 6 damage');
});

test('Outwit improves Monster Hunter odds and returning to a studied foe skips the roll', async ({ page }) => {
  await openHunt(page, false, 'outwit');
  const tip = page.locator('.tip'), log = page.getByRole('log');
  const hunt = page.locator('[data-action=hunt-prey]');
  await hunt.click();
  const wolf = await reveal(page, { x: 7, y: 6 });
  await page.mouse.move(wolf.x, wolf.y);
  await expect(tip).toContainText('Nature +6 (+2 outwit) vs DC 15 · 60% to learn weakest save · 10%');
  await page.mouse.click(wolf.x, wolf.y);
  await expect(log).toContainText('Nature · d20 20 +4 (+2 outwit) = 26 vs 15');
  await hunt.click();
  const other = await reveal(page, { x: 6, y: 5 });
  await page.mouse.move(other.x, other.y);
  await expect(tip).toContainText('Society +2 (+2 outwit)');
  await page.mouse.click(other.x, other.y);
  await expect(log).toContainText('Society · d20 18 +0 (+2 outwit)');
  await hunt.click();
  const again = await reveal(page, { x: 7, y: 6 });
  await page.mouse.move(again.x, again.y);
  await expect(tip).toContainText('Already studied this foe');
  await expect(tip).not.toContainText('to learn weakest save');
  await expect(tip).toContainText('Weak Will');
});

test('Monster Hunter reveals the weak save and keeps the bonus through a swing at a different foe', async ({ page }) => {
  await openHunt(page);
  const tip = page.locator('.tip'), log = page.getByRole('log');
  const strike = page.locator('[data-action="strike:main:shortsword"]');
  await page.locator('[data-action=hunt-prey]').click();
  const wolf = await reveal(page, { x: 7, y: 6 });
  await page.mouse.move(wolf.x, wolf.y);
  await expect(tip).toContainText('Always marks. Nature +4 vs DC 15');
  await expect(tip).toContainText('50% to learn weakest save · 5%');
  await page.mouse.click(wolf.x, wolf.y);
  await expect(log).toContainText('Wolf · Weak Will · +1 each');
  await expect(log).toContainText('Nature · d20 20 +4 = 24 vs 15');
  await expect(page.locator('.party-rail .hero[aria-label*="Monster Hunter · Wolf"]')).toHaveCount(2);
  await strike.click();
  const other = await reveal(page, { x: 6, y: 5 });
  await page.mouse.move(other.x, other.y);
  await expect(tip).toContainText('Rooftop Archer');
  await expect(tip).not.toContainText('monster hunter');
  await page.mouse.click(other.x, other.y);
  await expect(log).toContainText('d20 18 +7 = 25 vs 17');
  await expect(strike).toContainText('−2 prey · −4');
  await strike.click();
  const prey = await reveal(page, { x: 7, y: 6 });
  await page.mouse.move(prey.x, prey.y);
  await expect(tip).toContainText('Weak Will');
  await expect(tip).toContainText('−2 multiple attacks, +1 monster hunter');
  await page.mouse.click(prey.x, prey.y);
  await expect(log).toContainText('d20 15 +7 (−2 multiple attacks, +1 monster hunter) = 21 vs 15');
  await expect(page.locator('.party-rail .hero').first()).not.toHaveAccessibleName(/Monster Hunter/);
  await expect(page.locator('.party-rail .hero').last()).toHaveAccessibleName(/Monster Hunter · Wolf/);
});

test('Ancient Blood shows the exact save before the roll and Y tips the outcome', async ({ page }) => {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 66, challenge: 'normal',
    party: [{ build: PREMADES[2]!, at: { x: 6, y: 6 } }],
    foes: [{ id: 'goblin-pyro', at: { x: 9, y: 6 } }],
  }, [{ action: 'end' }]), { ask: true });
  const prompt = page.locator('.prompt');
  await expect(prompt).toContainText('Reflex +4 → +5 vs DC 17');
  await expect(prompt).toContainText('Also helps other saves against magic this turn');
  await page.keyboard.press('y');
  await expect(page.getByRole('log')).toContainText('d20 12 +4 (+1 ancient blood) = 17 vs 17');
  await expect(page.getByRole('log')).toContainText('Brannoch Emberhand takes 4 damage');
});

test('Gravity Well forecasts cover from the burst center as the cursor moves across a bench', async ({ page }) => {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build: { ...PREMADES.find(b => b.id === 'ilyrene')!, level: 5 }, at: { x: 6, y: 8 } }],
    foes: [{ id: 'archer-sentry', at: { x: 9, y: 8 } }],
  }));
  const tip = page.locator('.tip'), log = page.getByRole('log');
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:gravity-well:0"]').click();
  const pillar = await reveal(page, { x: 5, y: 6 });
  await page.mouse.move(pillar.x, pillar.y);
  await expect(tip).toContainText('Can’t center a burst inside solid terrain');
  const near = await reveal(page, { x: 7, y: 8 });
  await page.mouse.move(near.x, near.y);
  await expect(tip).toContainText('Rooftop Archer, 40% to fail, ~14 damage · +2 cover');
  const far = await page.evaluate(() => window.redline.stage.screenOf({ x: 9, y: 8 }));
  await page.mouse.move(far.x, far.y);
  await expect(tip).toContainText('Rooftop Archer, 50% to fail, ~14 damage');
  await expect(tip).not.toContainText('cover');
  await page.mouse.click(far.x, far.y);
  await expect(log).toContainText('d20 10 +10 = 20 vs 21');
  await expect(log).toContainText('Rooftop Archer takes 16 damage');
});

test('a wizard keeps Take Cover through Frostbite and can freely leave it and undo next turn', async ({ page }) => {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 1, challenge: 'normal',
    party: [{ build: { ...PREMADES.find(b => b.id === 'ilyrene')!, level: 5 }, at: { x: 6, y: 8 } }],
    foes: [{ id: 'archer-sentry', at: { x: 11, y: 8 } }],
  }));
  const gear = page.getByRole('tab', { name: 'Gear' }), log = page.getByRole('log'), tip = page.locator('.tip');
  const ac = () => page.evaluate(() => {
    const e = window.redline.battle!.e;
    return e.ac(e.get('ilyrene'), e.get('foe-0')).total;
  });
  await gear.click();
  const take = page.locator('[data-action=take-cover]');
  await take.hover();
  await expect(tip).toContainText('Reflex against areas');
  await expect(tip).toContainText('Ends when you attack, leave your square or fall unconscious');
  await expect(tip).toContainText('+4 now against Rooftop Archer');
  await take.click();
  await expect.poll(ac).toBe(24);
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:frostbite:0"]').click();
  const at = await reveal(page, { x: 11, y: 8 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Their Fortitude +7 vs DC 21');
  await expect(tip).not.toContainText('Ends Take Cover');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('Rooftop Archer misses Ilyrene Vash');
  await expect(log).toContainText('23 vs 24 [AC +4 greater cover]');
  await expect(log).toContainText('Rooftop Archer hides from Ilyrene Vash');
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  await expect.poll(ac).toBe(22);
  await gear.click();
  await page.locator('[data-action=leave-cover]').click();
  await expect.poll(ac).toBe(20);
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  await page.keyboard.press('u');
  await expect.poll(ac).toBe(22);
  await expect(log).not.toContainText('leaves cover');
});

test('Fire Ray lights every square under a large foe on an ordinary miss', async ({ page }) => {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 3, challenge: 'normal',
    party: [{ build: fireCleric(), at: { x: 9, y: 6 } }], foes: [{ id: 'zombie-brute', at: { x: 9, y: 3 }, against: 5 }],
  }));
  await page.getByRole('tab', { name: 'Magic' }).click();
  const ray = page.locator('[data-action="cast:fire-ray:0"]'), tip = page.locator('.tip');
  await ray.hover();
  await expect(tip).toContainText('Spell attack for 6d6 fire');
  await ray.click();
  const at = await reveal(page, { x: 9, y: 4 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Even an ordinary miss lights the ground · 3d6 fire at turn end');
  await page.mouse.click(at.x, at.y);
  const log = page.getByRole('log');
  await expect(log).toContainText('Fire Ray: failure against Zombie Brute');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  const flames = () => page.evaluate(() => window.redline.stage.world.getObjectByName('oil-flames')?.visible ?? false);
  await expect.poll(flames).toBe(true);
  expect(await page.evaluate(() => {
    const e = window.redline.battle!.e;
    return [e.rayFires[0]!.cells, e.get('foe-0').hp, e.get('brannoch').caster!.focus];
  })).toEqual([['9,3', '10,3', '9,4', '10,4'], 140, 0]);
  await page.keyboard.press('e');
  await expect(log).toContainText('Zombie Brute takes 13 damage');
  await expect(log).toContainText('13 burning ground');
  await expect.poll(flames).toBe(false);
  expect(await page.evaluate(() => window.redline.battle!.e.get('foe-0').hp)).toBe(127);
});

test('Shield compares both blocks and takes the numbered keyboard choice', async ({ page }) => {
  await openShields(page);
  const shield = page.locator('[data-action="cast:shield:0"]'), tip = page.locator('.tip');
  await page.getByRole('tab', { name: 'Gear' }).click();
  await page.locator('[data-action=raise-shield]').click();
  await page.getByRole('tab', { name: 'Magic' }).click();
  await expect(shield).toContainText('Block 10');
  await shield.hover();
  await expect(tip).toContainText('Hardness 10');
  await expect(tip).toContainText('Only your highest circumstance bonus counts');
  await shield.click();
  await expect(shield).toContainText('Active');
  await expect(shield).toHaveAttribute('aria-disabled', 'true');
  await page.locator('.end').click();
  const prompt = page.locator('.prompt');
  await expect(prompt).toContainText('18 damage incoming. Choose one shield.');
  await expect(prompt.locator('kbd')).toHaveText(['1', '2', 'N']);
  await page.keyboard.press('2');
  await expect(page.getByRole('log')).toContainText('Brannoch Emberhand blocks 5 with the steel shield, which breaks');
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  await expect(shield).toContainText('Block 10');
  expect(await page.evaluate(() => {
    const hero = window.redline.battle!.e.get('brannoch');
    return [hero.hp, hero.shield!.hp, hero.used.has('shield-spell')];
  })).toEqual([47, 7, false]);
});

for (const [choice, hp, answer] of [['1', 52, { action: 'block-spell' }], ['n', 42, false], ['auto', 52, true]] as const) {
  test(`a resumed Shield Block respects the reaction setting and shortcut · ${choice}`, async ({ page }) => {
    await openShields(page, { ready: true, ask: choice !== 'auto' });
    if (choice !== 'auto') {
      await expect(page.locator('.prompt .block-options')).toBeVisible();
      await page.keyboard.press(choice);
    }
    await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
    await expect(page.locator('.prompt')).toBeHidden();
    expect(await page.evaluate(() => {
      const b = window.redline.battle!, c = b.e.get('brannoch');
      return [b.line.answers.at(-1), c.hp, c.shield!.hp, c.used.has('shield-spell')];
    })).toEqual([answer, hp, 20, choice !== 'n']);
  });
}

test('a rank 4 barrage can split across three squares and cast with Enter', async ({ page }) => {
  await openBarrage(page, 8, false);
  await page.getByRole('tab', { name: 'Magic' }).click();
  const spell = page.getByRole('button', { name: 'Force Barrage, 4 shards, 2 actions' });
  await spell.hover();
  await expect(page.locator('.tip')).toContainText('2 shards per action, each 1d4+1 force');
  await spell.click();
  const rows = page.locator('.barrage > div');
  await clickSquare(page, { x: 9, y: 4 });
  await expect(rows).toContainText(['4 shards Riftbound Cultist 8–20 damage']);
  await clickSquare(page, { x: 7, y: 6 });
  await clickSquare(page, { x: 11, y: 6 });
  await expect(rows).toContainText(['2 shards Riftbound Cultist 4–10 damage', '1 shard Goblin Warrior 2–5 damage', '1 shard Barrow Wight 2–5 damage']);
  await expect(rows.last()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  const log = page.getByRole('log');
  await expect(log).toContainText('Riftbound Cultist takes 8 damage');
  await expect(log).toContainText('Goblin Warrior takes 3 damage');
  await expect(log).toContainText('Barrow Wight takes 2 damage');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  const bolt = page.locator('[data-action="cast:force-bolt:0"]');
  await bolt.hover();
  await expect(page.locator('.tip')).toContainText('2d4+2 force');
  await bolt.click();
  await clickSquare(page, { x: 11, y: 6 });
  await expect(log).toContainText('Barrow Wight takes 7 damage');
});

test('Seek checks the cone before spending an action and only reveals the archer to Ilyrene', async ({ page }) => {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 12, challenge: 'easy',
    party: [{ build: PREMADES.find(x => x.id === 'ilyrene')!, at: { x: 7, y: 5 } }, { build: PREMADES[0]!, at: { x: 7, y: 4 } }],
    foes: [{ id: 'archer-sentry', at: { x: 7, y: 9 } }],
  }));
  const tip = page.locator('.tip'), log = page.getByRole('log');
  const pin = () => page.evaluate(() => !!window.redline.stage.units.get('foe-0')!.actor.root.getObjectByName('mark-hidden'));
  expect(await pin()).toBe(true);
  const skills = page.getByRole('tab', { name: 'Skills' });
  await expect(skills).toHaveAttribute('title', 'Seek');
  await skills.click();
  await page.locator('[data-action=seek]').click();
  await clickSquare(page, { x: 10, y: 5 });
  await expect(tip).toContainText('No hidden foes here');
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  const at = await reveal(page, { x: 7, y: 9 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Seek · 30-foot cone');
  await expect(tip).toContainText('Rooftop Archer · 45% to spot · +4 vs DC 16 (+2 cover)');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('Ilyrene Vash spots Rooftop Archer');
  await expect(log).toContainText('Seek · Perception d20 12 +4');
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await expect(page.locator('[data-action=seek]')).toHaveCount(0);
  expect(await pin()).toBe(false);
  expect(await page.evaluate(() => window.redline.battle!.e.get('foe-0').effects.find(f => f.id === 'hidden')?.observers)).toEqual(['maren']);
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:force-barrage:1"]').click();
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('Never misses');
  await expect(tip).not.toContainText('flat check');
});

test('Charming Push explains how the wight turns a failed save into a success', async ({ page }) => {
  const wizard = { ...PREMADES.find(b => b.id === 'ilyrene')!, subclass: 'mentalism' };
  await openDuel(page, 2, wizard, 'wight');
  await page.getByRole('tab', { name: 'Magic' }).click();
  const spell = page.locator('[data-action="cast:charming-push:0"]');
  await spell.hover();
  await expect(page.locator('.tip')).toContainText('Rank 1. Level 3 and up improve their save by one degree.');
  await spell.click();
  const at = await reveal(page, { x: 9, y: 5 });
  await page.mouse.move(at.x, at.y);
  const tip = page.locator('.tip');
  await expect(tip.locator('.odds strong')).toHaveText('5%');
  await expect(tip).toContainText('rank 1 vs level 3 · save improves one degree');
  await expect(tip).toContainText('Success gives −1 to attacks and damage against you.');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('d20 6 +9 = 15 vs 17 · Rank 1 vs level 3 · failure → success');
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  expect(await page.evaluate(() => window.redline.battle!.e.get('foe-0').effects.map(x => x.id))).toEqual(['charmed']);
});

test('a critical Dizzying Colors failure shows a full round of stun and costs the wight its turn', async ({ page }) => {
  const wizard = { ...PREMADES.find(b => b.id === 'ilyrene')!, subclass: 'mentalism', level: 3 };
  await openDuel(page, 27, wizard, 'wight');
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:dizzying-colors:0"]').click();
  await clickSquare(page, { x: 9, y: 5 });
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  const wight = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Barrow Wight' });
  await wight.press('Enter');
  const conditions = page.locator('.dossier p.bad b');
  await expect(conditions).toHaveText(['stunned for one round', 'blinded']);
  await wight.press('Enter');
  await page.keyboard.press('e');
  await expect(page.getByRole('log')).toContainText('Barrow Wight is stunned and loses the whole turn');
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  await wight.press('Enter');
  await expect(conditions).toHaveText(['blinded']);
});

test('Hide at a bench only fools the observer across it, even on a natural 20', async ({ page }) => {
  await openBenchFight(page, 1, false);
  await page.getByRole('tab', { name: 'Skills' }).click();
  const hide = page.locator('[data-action=hide]'), tip = page.locator('.tip');
  await hide.hover();
  await expect(tip).toContainText('Riftbound Cultist · 80% · +8 vs DC 13 · +2 cover');
  await expect(tip).toContainText('Still visible to Turnstile Bruiser');
  await hide.click();
  const log = page.getByRole('log');
  await expect(log).toContainText('Pip Underlark hides from Riftbound Cultist');
  await expect(log).toContainText('Stealth · d20 20 +6 · Riftbound Cultist · 28 (+2 cover) vs 13');
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await expect(hide).toHaveAttribute('aria-disabled', 'true');
  await page.locator('.party-rail .hero').first().click();
  await expect(page.locator('.dossier p.good')).toContainText('Hidden from Riftbound Cultist.');
  await page.locator('.dossier').getByRole('button', { name: 'Close' }).click();
  await page.getByRole('tab', { name: 'Attack' }).click();
  await page.locator('[data-action="strike:main:shortbow"]').click();
  const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 7, y: 6 }));
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('AC −2 attacker hidden');
  await page.mouse.click(at.x, at.y);
  await expect(log).toContainText('vs 14 [AC −2 attacker hidden]');
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await expect(page.locator('.party-rail .hero .tags')).not.toContainText('hidden');
});

test('rank one Sleep leaves a foe standing and a drowsy ally wakes them after a failed noise check', async ({ page }) => {
  const wizard = { ...PREMADES.find(b => b.id === 'ilyrene')!, subclass: 'mentalism', spells: ['sleep', 'fear'] };
  const fight = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 137, challenge: 'easy',
    party: [{ build: wizard, at: { x: 9, y: 6 } }],
    foes: [{ id: 'cultist', at: { x: 9, y: 4 } }, { id: 'ruffian-foe', at: { x: 10, y: 4 } }],
  });
  await resumeFight(page, fight);
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:sleep:0"]').click();
  const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 9, y: 4 }));
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('Failure · asleep until noise, damage, healing or Wake Up');
  await expect(page.locator('.tip')).not.toContainText('Hits you');
  await page.mouse.click(at.x, at.y);
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  const order = page.getByRole('list', { name: 'Initiative order' });
  const cultist = order.getByRole('button', { name: 'Riftbound Cultist' });
  const bruiser = order.getByRole('button', { name: 'Turnstile Bruiser' });
  await cultist.press('Enter');
  await expect(page.locator('.dossier p.bad b')).toHaveText(['Asleep']);
  await bruiser.press('Enter');
  await expect(page.locator('.dossier p.bad')).toContainText('Drowsy −1 perception');
  await bruiser.press('Enter');
  await page.keyboard.press('e');
  const log = page.getByRole('log');
  await expect(log).toContainText('Perception · d20 5 +3 (−4 unconscious) = 4 vs 15');
  await expect(log).toContainText('Turnstile Bruiser wakes Riftbound Cultist');
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  await expect(cultist).not.toHaveAccessibleDescription('Asleep');
  expect(await page.evaluate(() => window.redline.battle!.e.enemies(window.redline.battle!.e.active!).map(x => x.effects))).toEqual([[], []]);
});

test('heightened Sleep changes from deep sleep to ordinary sleep in the dossier', async ({ page }) => {
  const wizard = { ...PREMADES.find(b => b.id === 'ilyrene')!, subclass: 'mentalism', spells: ['sleep', 'fear'], level: 7 };
  await openDuel(page, 1, wizard, 'cultist', { foeAt: { x: 9, y: 4 } });
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:sleep:0"]').click();
  await clickSquare(page, { x: 9, y: 4 });
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  const cultist = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Riftbound Cultist' });
  await expect(cultist).toHaveAccessibleDescription('Deep sleep');
  await cultist.press('Enter');
  const conditions = page.locator('.dossier p.bad b');
  await expect(conditions).toHaveText(['Deep sleep', 'prone']);
  await expect(page.locator('.dossier')).toContainText('Noise can’t wake them for 1 turn.');
  await cultist.press('Enter');
  await page.keyboard.press('e');
  await expect(page.getByRole('log')).toContainText('Riftbound Cultist sleeps through the noise');
  await expect(page.locator('.whose [aria-label="3 actions"]')).toBeVisible();
  await cultist.press('Enter');
  await expect(conditions).toHaveText(['Asleep', 'prone']);
  await expect(page.locator('.dossier')).toContainText('Perception against DC 15 at turn start to wake.');
  await expect(cultist).toHaveAccessibleDescription('Asleep');
  await cultist.press('Enter');
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:frostbite:0"]').click();
  const at = await page.evaluate(() => window.redline.stage.screenOf({ x: 9, y: 4 }));
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('Damage wakes them up.');
});

test('area Heal warns about an injured rival, restores both sides and burns the undead', async ({ page }) => {
  await openChannelFight(page, 'heal', false);
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:heal:2"]').click();
  const tip = page.locator('.tip');
  await page.locator('[data-action="cast:heal:1"]').hover();
  await expect(tip).toContainText('Restore 1d8 HP to the living');
  await page.locator('button.confirm').hover();
  await expect(tip.locator('.area-note')).toHaveText('Heal · 30 feet');
  await page.locator('[data-action="cast:heal:2"]').hover();
  await expect(tip).toContainText('Restores 1d8 HP · Maren Holt (14 of 21)');
  await expect(tip).toContainText('Fortitude · DC 17');
  await expect(tip).toContainText('Zombie Shambler, 55% to fail');
  await expect(tip.locator('em')).toContainText('Also heals Riftbound Cultist for 1d8 HP');
  await page.keyboard.press('Enter');
  const log = page.getByRole('log');
  await expect(log).toContainText('Maren Holt regains 3 HP');
  await expect(log).toContainText('Riftbound Cultist regains 3 HP');
  await expect(log).toContainText('Zombie Shambler takes 8 damage');
});

test('a sickened wizard sees the reduced spell DC and a borderline save resolves at that DC', async ({ page }) => {
  await openDuel(page, 2, PREMADES.find(b => b.id === 'ilyrene')!, 'ghoul-stalker');
  const ghoul = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Ghoul Stalker' });
  await ghoul.press('Enter');
  await expect(page.locator('.dossier')).toContainText('Fortitude DC 13');
  await ghoul.press('Enter');
  await page.getByRole('tab', { name: 'Magic' }).click();
  await page.locator('[data-action="cast:frostbite:0"]').click();
  const at = await reveal(page, { x: 9, y: 5 });
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip .odds strong')).toHaveText('60%');
  await expect(page.locator('.tip')).toContainText('Their Fortitude +3 vs DC 16 (−1 sickened)');
  await page.mouse.click(at.x, at.y);
  const log = page.getByRole('log');
  await expect(log).toContainText('Spell DC 16 (−1 sickened)');
  await expect(log).toContainText('d20 13 +3 = 16 vs 16');
  await expect(log).toContainText('Ghoul Stalker takes 3 damage');
});

test('a critical Demoralize cuts an enemy caster’s spell DC and saves together', async ({ page }) => {
  await openDuel(page, 91, PREMADES.find(b => b.id === 'fizzwick')!, 'rift-adept');
  const mage = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Rift Adept' });
  const spells = page.locator('.dossier p').filter({ hasText: 'Spells' });
  await mage.press('Enter');
  await expect(spells).toContainText('DC 17');
  await mage.press('Enter');
  await page.getByRole('tab', { name: 'Skills' }).click();
  await page.locator('[data-action=demoralize]').click();
  await clickSquare(page, { x: 9, y: 5 });
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await mage.press('Enter');
  await expect(spells).toContainText('DC 15 (−2 frightened)');
  await expect(page.locator('.dossier .vitals dd b')).toHaveText(['13', '+2', '+4', '+7']);
});

for (const [foe, name, ability, dc] of [
  ['imp', 'Imp', 'Stinger', 'Fortitude DC 15'],
  ['sewer-ooze', 'Sewer Ooze', 'Filth Wave', 'Reflex DC 16'],
] as const) test(`the ${ability} dossier shows the adjusted save DC on Gentle`, async ({ page }) => {
  await openDuel(page, 2, PREMADES[0]!, foe, { foeAt: { x: 6, y: 6 } });
  await page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name }).press('Enter');
  await expect(page.locator('.dossier p').filter({ hasText: ability })).toContainText(dc);
});

test('a Step into Stench warns before rolling and offers Retch after a failed save', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openDuel(page, 4, PREMADES[0]!, 'ghoul-stalker', { foeAt: { x: 6, y: 6 }, motion: true });
  await page.getByRole('tab', { name: 'Move' }).click();
  await page.locator('[data-action=step]').click();
  const safe = await reveal(page, { x: 10, y: 6 });
  await page.mouse.move(safe.x, safe.y);
  await expect(page.locator('.tip')).toContainText('5 feet');
  await expect(page.locator('.tip')).not.toContainText('Stench');
  const at = await reveal(page, { x: 8, y: 6 });
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.tip')).toContainText('Stench · DC 13 Fortitude or sickened');
  await page.mouse.click(at.x, at.y);
  const gear = page.getByRole('tab', { name: 'Gear' });
  await expect(gear).toHaveAttribute('title', 'Retch');
  await expect(page.locator('.hint:visible')).toContainText('Retch before drinking');
  await expect(page.getByRole('button', { name: /^Undo/ })).toHaveCount(0);
  await gear.click();
  const retch = page.locator('[data-action=retch]');
  await retch.hover();
  await expect(page.locator('.tip')).toContainText('Fortitude +6 vs DC 13');
  await Promise.all([
    page.waitForFunction(() => window.redline.stage.units.get('maren')!.actor.root.getObjectByName('spine')!.rotation.x > 0.45, null, { timeout: 4000 }),
    retch.click(),
  ]);
  await expect(page.locator('.whose [aria-label="1 action"]')).toBeVisible();
  await expect(retch).toBeEnabled();
});

test('a grabbed wizard previews the flat check and can cast Shield after losing Fear', async ({ page }) => {
  await openDuel(page, 86, PREMADES.find(b => b.id === 'ilyrene')!, 'zombie-shambler');
  await page.getByRole('tab', { name: 'Magic' }).click();
  const fear = page.locator('[data-action="cast:fear:0"]'), tip = page.locator('.tip');
  await fear.hover();
  await expect(tip).toContainText('DC 5 flat check · 20% to lose the spell');
  await fear.click();
  const at = await reveal(page, { x: 9, y: 5 });
  await page.mouse.move(at.x, at.y);
  await expect(tip).toContainText('DC 5 flat check · 20% to lose the spell');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('log')).toContainText('flat check 1 vs 5');
  await expect(fear).toHaveAttribute('aria-disabled', 'true');
  const shield = page.locator('[data-action="cast:shield:0"]');
  await shield.hover();
  await expect(tip).toContainText('Shield');
  await expect(tip).not.toContainText('flat check');
  await shield.click();
  await expect(page.getByRole('log')).toContainText('casts Shield');
});

test('the shambler dossier and Escape preview explain what opens a bite', async ({ page }) => {
  await openDuel(page, 10, PREMADES.find(b => b.id === 'maren')!, 'zombie-shambler');
  const zombie = page.getByRole('list', { name: 'Initiative order' }).getByRole('button', { name: 'Zombie Shambler' });
  await zombie.press('Enter');
  await expect(page.locator('.dossier p').filter({ hasText: 'Jaws' })).toContainText('only against someone it holds');
  await zombie.press('Enter');
  await page.getByRole('tab', { name: 'Move' }).click();
  const escape = page.locator('[data-action=escape]');
  await escape.hover();
  await expect(page.locator('.tip')).toContainText('Break free to prevent its bite');
  await escape.click();
  await expect(escape).toHaveCount(0);
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
});

test('a critical Escape failure explains why the rider cannot try again', async ({ page }) => {
  await openDuel(page, 79, PREMADES.find(b => b.id === 'maren')!, 'ticket-hound');
  await page.getByRole('tab', { name: 'Move' }).click();
  const escape = page.locator('[data-action=escape]');
  await escape.hover();
  await expect(page.locator('.tip')).toContainText('60% to escape Ticket Hound');
  await escape.click();
  await expect(escape).toHaveAttribute('aria-disabled', 'true');
  await page.mouse.move(0, 0);
  await escape.hover();
  await expect(page.locator('.tip')).toContainText('Try again next turn');
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
});

test('a keyboard runner can collect the plug and connect from beside the socket', async ({ page }) => {
  await open(page, 1, { lessons: false, reduceMotion: true });
  const fight = new Timeline({
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: { ...PREMADES[4]!, level: 10 }, at: { x: 4, y: 5 } }],
    foes: [{ id: 'giant-rat', at: { x: 19, y: 5 } }],
    goal: { kind: 'relay', sites: [{ x: 5, y: 5 }, { x: 8, y: 5 }] },
  });
  await page.evaluate(f => {
    const key = 'redline.save.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), fights: { sandbox: f } }));
  }, fight.save());
  await page.reload();
  await page.getByRole('button', { name: /^Back to the fight/ }).click();
  const find = page.locator('.find-cable');
  await expect(find).toHaveText('Find cable');
  await expect(page.locator('.end:visible')).toBeVisible();
  await page.keyboard.press('g');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('application')).toContainText('Take cable · 1 action');
  await page.keyboard.press('Enter');
  await expect(find).toHaveText('Find socket');
  // The objective updates during pickup, before the next action bar accepts input.
  await expect(page.locator('.whose [aria-label="2 actions"]')).toBeVisible();
  await page.keyboard.press('g');
  await expect(page.getByRole('application')).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('application')).toContainText('Move and plug in · 2 actions');
  await page.keyboard.press('Enter');
  await expect(page.locator('.modal')).toContainText('line is live');
});
