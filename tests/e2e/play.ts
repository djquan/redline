import { type Page, expect, test as base } from '@playwright/test';
import type { App } from '../../src/game/app';
import { SeededRng } from '../../src/rules/core';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import type { Build } from '../../src/rules/character';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import type { ChapterLog } from '../../src/story/history';
import type { Entry } from '../../src/story/journal';
import { type Mate, type Tale, World, newTale } from '../../src/story/world';

declare global { interface Window { redline: App } }

/** Every test fails if the page logs an error or throws. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await use(page);
    expect(errors).toEqual([]);
  },
});
export { expect };

export async function open(page: Page, seed = 7, settings: Record<string, unknown> = {}) {
  await page.goto(`/?seed=${seed}`);
  await page.evaluate((s) => localStorage.setItem('redline.save.v1', JSON.stringify({ settings: { pace: 12, quality: 'low', reactions: 'always', autoEnd: true, ...s } })), settings);
  await page.reload();
  await expect(page.getByRole('button', { name: /Begin the story/ })).toBeVisible();
  await page.waitForFunction(() => window.redline.heroes.length > 0);
}
export const enter = async (page: Page) => { await open(page); await page.getByRole('button', { name: /^Sandbox/ }).click(); };

export async function openDuel(page: Page, seed: number, build: Build, foe: string,
  { touch = false, ask = false, lessons = false, motion = false, foeAt = { x: 9, y: 5 } } = {}) {
  const fight = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'easy',
    party: [{ build, at: { x: 9, y: 6 } }],
    foes: [{ id: foe, at: foeAt }],
  });
  await resumeFight(page, fight, { touch, ask, lessons, motion });
}

export function fireCleric(level = 5): Build {
  return { ...PREMADES.find(b => b.id === 'brannoch')!, subclass: 'cloistered', domain: 'fire', armor: 'clothing',
    hands: { main: 'mace', off: 'steel-shield' }, level };
}

export async function openMedicine(page: Page, seed: number, touch = false, down = false) {
  const build: Build = { ...PREMADES[0]!, level: 3, learned: ['lunge', 'fleet'], subclass: 'fighter-acrobatics', background: 'field-medic',
    ancestryBoosts: ['str', 'wis'], backgroundBoosts: ['wis', 'str'], skills: ['stealth', 'survival', 'society'],
    classFeats: ['sudden-charge', 'vicious-swing'], hands: { main: 'longsword' } };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'normal',
    party: [{ build, at: { x: 3, y: 7 }, state: { hp: 37, items: {} } },
      { build: { ...PREMADES.find(b => b.id === 'brannoch')!, level: 3 }, at: { x: 4, y: 7 }, state: { hp: down ? 1 : 6, items: {} } }],
    foes: [{ id: down ? 'orc-scrapper' : 'wolf', at: { x: down ? 5 : 10, y: 7 }, against: 3 }],
  }), { touch });
  await expect(page.locator('.whose')).toContainText('Maren');
}

export async function openSwipe(page: Page, touch = false, followUp = false) {
  const build = { ...PREMADES[0]!, level: 4, learned: ['lunge', 'fleet', 'swipe'], hands: { main: followUp ? 'scimitar' : 'battle-axe', off: 'steel-shield' } };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build, at: { x: 3, y: 7 } }],
    foes: [{ id: 'wolf', at: { x: 4, y: 7 }, against: 4 }, { id: 'goblin-warrior', at: { x: 4, y: 8 }, against: 4 },
      { id: 'goblin-pyro', at: { x: 2, y: 7 }, against: 4 }],
  }, followUp ? [{ action: 'strike:main:scimitar', target: { creatures: ['foe-0'] } }] : []), { touch, motion: !touch });
}

export async function openSureStrike(page: Page, crossbow: boolean, touch = false) {
  const build = {
    ...PREMADES.find(b => b.id === 'ilyrene')!, subclass: 'unified', classFeats: ['widen-spell'], spells: ['sure-strike', 'fear'],
    ...(crossbow && { hands: { main: 'crossbow' }, cantrips: ['daze', 'light', 'frostbite', 'shield', 'ignition'] }),
  };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 14, challenge: 'easy',
    party: [{ build, at: { x: 7, y: 5 } }],
    foes: [{ id: 'archer-sentry', at: { x: 7, y: 9 }, against: 1 }],
  }, crossbow ? [{ action: 'drop-prone' }] : []), { touch });
  await expect(page.getByRole('log')).toContainText('Rooftop Archer hides from Ilyrene Vash');
}

export async function openAura(page: Page, id: 'bless' | 'bane', { touch = false, casting = false, seed = 3 } = {}) {
  const bless = id === 'bless';
  const party = [{ build: { ...PREMADES[2]!, spells: ['bless', 'bane'] }, at: { x: 3, y: 7 } },
    ...(bless ? [{ build: { ...PREMADES[0]!, hands: { main: 'shortbow' } }, at: { x: 7, y: 7 } }] : [])];
  const foes = bless ? [{ id: 'wolf', at: { x: 11, y: 8 } }]
    : [{ id: 'goblin-warrior', at: { x: 5, y: 7 } }, { id: 'archer-sentry', at: { x: 7, y: 7 } }];
  const next = [{ action: 'cast:' + id + ':0' }, { action: 'end' }, ...(bless ? [{ action: 'end' }] : [])];
  await resumeFight(page, new Timeline({ ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'normal',
    party, foes }, casting ? [] : next), { touch });
}

export async function openSpellshape(page: Page, style: 'reach' | 'widen' | 'heal', touch = false) {
  const cleric = style === 'heal', cone = style === 'widen';
  const wizard = PREMADES.find(b => b.id === 'ilyrene')!;
  const build = cleric ? PREMADES[2]! : cone ? { ...wizard, subclass: 'unified', classFeats: ['widen-spell'] } : wizard;
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: cleric ? 2 : 1, challenge: 'normal',
    party: cleric ? [
      { build, at: { x: 3, y: 7 }, boons: ['overhead'] },
      { build: PREMADES[0]!, at: { x: 9, y: 7 }, state: { hp: 5 } },
      { build: PREMADES[1]!, at: { x: 10, y: 6 }, state: { hp: 5 } },
    ] : [{ build, at: { x: 3, y: 7 } }],
    foes: cleric ? [{ id: 'wolf', at: { x: 11, y: 8 } }] : [
      { id: 'wolf', at: { x: cone ? 7 : 11, y: 7 } }, { id: 'goblin-warrior', at: { x: cone ? 6 : 13, y: 8 } },
    ],
  }), { touch });
}

export async function openStance(page: Page, main: string, touch = false, spare = 'longsword') {
  const build: Build = {
    ...PREMADES[0]!, ancestryBoosts: ['str', 'dex'], backgroundBoosts: ['str', 'dex'], keyAbility: 'dex',
    classFeats: ['point-blank-stance', 'sudden-charge'], hands: { main }, altHands: { main: spare }, armor: 'leather', items: {},
  };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build, at: { x: 9, y: 6 } }, { build: PREMADES[1]!, at: { x: 8, y: 6 } }],
    foes: [{ id: 'wolf', at: { x: 9, y: 4 } }, { id: 'goblin-warrior', at: { x: 11, y: 6 } }],
  }), { touch });
}

export async function openAim(page: Page, { touch = false, hands = { main: 'shortbow' } as Build['hands'], flask = false } = {}) {
  const ranger = PREMADES.find(b => b.id === 'grukka')!;
  const build: Build = {
    ...ranger, ancestry: 'human', heritage: 'versatile-human', ancestryFeat: 'natural-ambition', generalFeats: ['toughness'],
    classFeats: ['twin-takedown', 'hunted-shot'], keyAbility: 'dex', level: 2, learned: ['hunters-aim'], hands,
    altHands: hands.main === 'shortbow' ? ranger.hands : ranger.altHands, items: flask ? { 'acid-flask': 1 } : {},
  };
  const guard = { ...PREMADES.find(b => b.id === 'maren')!, level: 2 };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', twist: 'dark', seed: 1, challenge: 'normal',
    party: [{ build, at: { x: 9, y: 6 } }, { build: guard, at: { x: 9, y: 5 } }],
    foes: [{ id: 'wolf', against: 2, at: { x: 9, y: 4 } }, { id: 'goblin-warrior', against: 2, at: { x: 11, y: 6 } }],
  }), { touch });
}

export async function openRunes(page: Page, { touch = false, level = 1, twin = false } = {}) {
  const priest = { ...PREMADES.find(b => b.id === 'brannoch')!, level };
  const rogue = { ...PREMADES.find(b => b.id === 'pip')!, level };
  if (twin) rogue.hands = { main: 'dagger', off: 'dagger' };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', challenge: 'normal', seed: 4,
    party: [{ build: priest, at: { x: 9, y: 6 } }, { build: rogue, at: { x: 8, y: 6 } }],
    foes: [{ id: 'wolf', against: level, at: { x: 8, y: 5 } }, { id: 'goblin-warrior', against: level, at: { x: 11, y: 6 } }],
  }), { touch });
}

export async function openSurge(page: Page, touch = false, hands: Build['hands'] = { main: 'mace', off: 'dagger' }) {
  const build = { ...fireCleric(9), domain: 'zeal', hands, altHands: { main: 'spear' } };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', challenge: 'normal', seed: 1,
    party: [{ build, at: { x: 9, y: 6 } }], foes: [{ id: 'wolf', against: 9, at: { x: 9, y: 5 } }],
  }), { touch });
}

export async function openShields(page: Page, { touch = false, ready = false, seed = 5, ask = true } = {}) {
  const build = { ...PREMADES.find(b => b.id === 'brannoch')!, level: 5 };
  const fight = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'normal',
    party: [{ build, at: { x: 9, y: 6 } }],
    foes: [{ id: 'orc-veteran', at: { x: 9, y: 5 }, against: 5 }],
  }, ready ? [{ action: 'cast:shield:0' }, { action: 'raise-shield' }, { action: 'end' }] : []);
  await resumeFight(page, fight, { touch, ask });
}

export async function openBarrage(page: Page, level: number, touch: boolean) {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', challenge: 'normal', seed: 3,
    party: [{ build: { ...PREMADES.find(b => b.id === 'ilyrene')!, level }, at: { x: 9, y: 6 } }],
    foes: [
      { id: 'cultist', at: { x: 9, y: 4 }, against: level },
      { id: 'goblin-warrior', at: { x: 7, y: 6 }, against: level },
      { id: 'wight', at: { x: 11, y: 6 }, against: level },
    ],
  }), { touch });
}

export function dimCleric(y = 4) {
  const rng = new SeededRng(1);
  const build = randomBuild('test', () => rng.next(), { cls: 'cleric', ancestry: 'human' });
  return new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', twist: 'dark', challenge: 'easy', seed: 3,
    party: [{ build, at: { x: 9, y: 6 } }, { build: PREMADES[0]!, at: { x: 8, y: 6 }, state: { hp: 6 } }],
    foes: [{ id: 'cultist', at: { x: 9, y } }],
  });
}

export async function openHiddenArcher(page: Page, seed: number, touch: boolean) {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'easy',
    party: [{ build: PREMADES.find(b => b.id === 'ilyrene')!, at: { x: 7, y: 5 } }],
    foes: [{ id: 'archer-sentry', at: { x: 7, y: 9 } }],
  }), { touch });
  await expect(page.getByRole('log')).toContainText('Rooftop Archer hides from Ilyrene Vash');
}

export async function openGuidance(page: Page, { touch = false, anthem = false, ask = true } = {}) {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 3, challenge: 'normal',
    party: [{ build: PREMADES.find(b => b.id === 'fizzwick')!, at: { x: 9, y: 6 } }],
    foes: [{ id: 'goblin-pyro', at: { x: 9, y: 5 } }],
  }, anthem ? [{ action: 'cast:courageous-anthem:0' }] : []), { touch, ask });
}

export async function openBurning(page: Page, seed: number, touch = false) {
  const fizz = PREMADES.find(b => b.id === 'fizzwick')!;
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'normal',
    party: [{ build: { ...fizz, level: 5 }, at: { x: 9, y: 6 } }],
    foes: [{ id: 'goblin-pyro', at: { x: 9, y: 5 }, against: 5 }],
  }, Array.from({ length: 5 }, () => ({ action: 'end' }))), { touch });
}

export async function openFlasks(page: Page, seed: number, item: 'acid-flask' | 'alchemists-fire', touch = false) {
  const pip = PREMADES.find(b => b.id === 'pip')!;
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'normal',
    party: [
      { build: { ...pip, items: { [item]: 2 } }, at: { x: 3, y: 7 } },
      { build: PREMADES.find(b => b.id === 'brannoch')!, at: { x: 7, y: 6 } },
    ],
    foes: [{ id: 'zombie-shambler', at: { x: 7, y: 7 }, hp: 80 }],
  }), { touch });
}

export async function openRange(page: Page, touch: boolean) {
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 1, challenge: 'normal',
    party: [{ build: PREMADES.find(b => b.id === 'grukka')!, at: { x: 9, y: 5 } }],
    foes: [{ id: 'wolf', at: { x: 9, y: 10 } }],
  }), { touch });
}

export async function openHunt(page: Page, touch = false, subclass: 'flurry' | 'outwit' = 'flurry') {
  const hunter = { ...PREMADES.find(b => b.id === 'grukka')!, subclass, classFeats: ['monster-hunter'], hands: { main: 'shortsword' } };
  await resumeFight(page, new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 70, challenge: 'normal',
    party: [{ build: hunter, at: { x: 6, y: 6 } }, { build: PREMADES[2]!, at: { x: 6, y: 7 } }],
    foes: [{ id: 'wolf', at: { x: 7, y: 6 } }, { id: 'archer-sentry', at: { x: 6, y: 5 } }],
  }), { touch });
}

/** Only the cultist looks across the station bench. */
export async function openBenchFight(page: Page, seed: number, touch: boolean) {
  const pip = PREMADES.find(b => b.id === 'pip')!;
  const fight = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'easy',
    party: [{ build: { ...pip, hands: pip.altHands!, altHands: pip.hands }, at: { x: 7, y: 9 } }],
    foes: [{ id: 'cultist', at: { x: 7, y: 6 } }, { id: 'ruffian-foe', at: { x: 9, y: 9 } }],
  });
  await resumeFight(page, fight, { touch });
}

/** Maren has just wounded the foe that would benefit from Brannoch's emanation. */
export async function openChannelFight(page: Page, font: 'heal' | 'harm', touch: boolean) {
  const fight = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: font === 'heal' ? 24 : 10, challenge: 'easy',
    party: [
      { build: { ...PREMADES.find(b => b.id === 'brannoch')!, font }, at: { x: 9, y: 6 } },
      { build: PREMADES[0]!, at: { x: 8, y: 6 }, state: { hp: 14 } },
    ],
    foes: [{ id: 'cultist', at: { x: 8, y: 5 } }, { id: 'zombie-shambler', at: { x: 9, y: 5 } }],
  }, [{ action: 'strike:main:longsword', target: { creatures: [font === 'heal' ? 'foe-0' : 'foe-1'] } }, { action: 'end' }]);
  await resumeFight(page, fight, { touch });
}

export async function resumeFight(page: Page, fight: Timeline, { touch = false, ask = false, lessons = false, motion = false } = {}) {
  if (touch) await page.setViewportSize({ width: 344, height: 570 });
  const settings = { reactions: ask ? 'ask' : 'always', autoEnd: true, lessons, reduceMotion: !motion, quality: 'low', largeText: touch, pace: motion ? 1 : 3, volume: 0 };
  await page.addInitScript(save => {
    const key = 'redline.save.v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, save);
  }, JSON.stringify({ settings, fights: { sandbox: fight.save() } }));
  await page.goto(`/?seed=${fight.plan.seed}`);
  const back = page.getByRole('button', { name: /^Back to the fight/ });
  if (touch) await back.tap();
  else await back.click();
  await page.locator('.prompt:visible, .end:visible').first().waitFor();
}

/** Starts a new story as the first stranger on offer. */
export async function begin(page: Page) {
  await page.getByRole('button', { name: /Begin the story/ }).click();
  await page.locator('.member[data-hero] button').first().click();
}
/** A story with these companions, told by somebody the test always knows. */
export function tale(mates: Mate[], shape: (w: World) => void = () => {}): Tale {
  const rng = new SeededRng(5), w = new World(newTale({ ...randomBuild('you', () => rng.next(), { cls: 'fighter', ancestry: 'human' }), name: 'Tam Ashby' }));
  for (const m of mates) w.join(m);
  shape(w);
  return w.tale;
}
/** Leave Continue on the title screen without preloading the chapter’s models. */
export async function prepareStory(page: Page, chapter: string, told: Tale, seed = 7, settings: Record<string, unknown> = {}) {
  await open(page, seed, settings);
  await page.evaluate(([c, t]) => { const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!); localStorage.setItem(k, JSON.stringify({ ...s, chapter: c, tale: t, trail: { tale: t, luck: [], entries: [] } })); }, [chapter, told] as const);
  await page.reload();
}

/** Opens the story at the start of a chapter. */
export async function openStory(page: Page, chapter: string, told = tale(['maren', 'brannoch', 'pip']), seed = 7, settings: Record<string, unknown> = {}) {
  await prepareStory(page, chapter, told, seed, settings);
  await page.getByRole('button', { name: /^Continue/ }).click();
}
export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!) as { chapter: string | null; chapters: ChapterLog[]; tale: Tale; trail: { entries: Entry[] }; endings: string[] });

/** Read actual visible attachments, including their wearer and the moving bone. */
export const worn = (page: Page) => page.evaluate(() => {
  const items: string[] = [];
  for (const [id, { actor }] of window.redline.stage.units) actor.root.traverseVisible(part => {
    if (part.name.startsWith('worn-')) items.push([id, part.name.slice(5), part.parent?.name].join('/'));
  });
  return items.sort();
});

interface Spot { x: number; y: number }

/** Scrolls a square to the middle of the screen, the way a player would drag the map, and returns where it is. */
export async function reveal(page: Page, cell: Spot): Promise<Spot> {
  await page.evaluate((p) => { window.redline.stage.look(p, true); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, cell);
  return page.evaluate((p) => window.redline.stage.screenOf(p), cell);
}
export async function clickSquare(page: Page, cell: Spot) { const at = await reveal(page, cell); await page.mouse.move(at.x, at.y); await page.mouse.click(at.x, at.y); }

const ATTACK_SPELLS = ['electric-arc', 'divine-lance', 'telekinetic-projectile', 'ignition', 'void-warp', 'needle-darts'];

/** Takes one decision with the mouse and keyboard, like a player who mostly walks up to things and hits them. */
export async function playAction(page: Page) {
  const board = await page.evaluate(() => {
    const e = window.redline.battle!.e, me = e.active!, near = e.enemies(me).map((c) => ({ ...c.pos, gap: e.gap(me, c) })).sort((a, b) => a.gap - b.gap);
    return { me: me.pos, acts: me.turn.actions, foe: near[0] };
  });
  if (!board.foe || !board.acts) { await page.keyboard.press('e'); return; }
  const magic = page.getByRole('tab', { name: 'Magic' });
  if (board.acts >= 2 && (await magic.count())) {
    await magic.click();
    for (const id of ATTACK_SPELLS) {
      const spell = page.locator(`.act[data-action^="cast:${id}:"]:not([aria-disabled])`).first();
      if (!(await spell.count())) continue;
      await spell.click();
      const at = await reveal(page, board.foe);
      await page.mouse.move(at.x, at.y);
      if (await page.locator('.tip:visible .odds').count()) { await page.mouse.click(at.x, at.y); const confirm = page.getByRole('button', { name: /^Cast at/ }); if (await confirm.count()) await page.keyboard.press('Enter'); return; }
      await page.keyboard.press('Escape');
    }
  }
  const at = await reveal(page, board.foe);
  await page.mouse.move(at.x, at.y);
  if (await page.locator('.tip:visible .odds').count()) { await page.mouse.click(at.x, at.y); return; }
  const steps = [];
  for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) { const p = { x: board.me.x + dx, y: board.me.y + dy }; if (dx || dy) steps.push({ p, d: Math.max(Math.abs(p.x - board.foe.x), Math.abs(p.y - board.foe.y)) + Math.min(Math.abs(p.x - board.foe.x), Math.abs(p.y - board.foe.y)) / 2 }); }
  const here = Math.max(Math.abs(board.me.x - board.foe.x), Math.abs(board.me.y - board.foe.y));
  for (const { p, d } of steps.sort((a, b) => a.d - b.d).slice(0, 40)) {
    if (d > here + 2) break;
    const s = await reveal(page, p);
    await page.mouse.move(s.x, s.y);
    if (await page.locator('.tip:visible b', { hasText: /^\d+ feet$/ }).count()) { await page.mouse.click(s.x, s.y); return; }
  }
  await page.keyboard.press('e');
}

const turnReady = (page: Page) => page.locator('.end:visible, .modal:visible, .dialogue:visible').first();

/** Plays until the fight is over. Resolves once something other than the action bar is waiting for an answer. */
export async function playFight(page: Page, most = 400, turnTimeout = 60_000) {
  for (let i = 0; i < most; i++) {
    await turnReady(page).waitFor({ timeout: turnTimeout });
    if (!(await page.locator('.end:visible').count())) return;
    await playAction(page);
  }
  throw new Error('The fight never ended');
}

/** Use only Stride and Light signal until the fight gives way to the next screen. */
export async function lightSignals(page: Page) {
  const ready = page.locator('.end:visible, .modal:visible, .dialogue:visible').first();
  for (let i = 0; i < 30; i++) {
    await ready.waitFor({ timeout: 30_000 });
    if (await page.locator('.modal:visible, .dialogue:visible').count()) return;
    const turn = await page.evaluate(() => {
      const b = window.redline.battle!, e = b.e, c = e.active!;
      const ready = !e.tickets || e.tickets.ready(e);
      const unlit = e.signals.filter(s => !s.lit && ready);
      const gap = (p: {x:number; y:number}) => Math.min(...unlit.map(s => Math.hypot(p.x - s.at.x, p.y - s.at.y)));
      const steps = [...e.walks(c, e.speed(c)).values()].map(w => w.path.at(-1)!).sort((a,b) => gap(a) - gap(b));
      return { can: ready && !!e.nearbySignal(c.pos), step: unlit.length ? steps[0] : null, moves: b.line.answers.length, left: c.turn.actions };
    });
    if (turn.can && turn.left) {
      await page.getByRole('tab', { name: 'Gear' }).click();
      await page.locator('[data-action=light-signal]').click();
    } else if (turn.left && turn.step) {
      await page.getByRole('tab', { name: 'Move' }).click();
      await page.locator('[data-action=stride]').click();
      await clickSquare(page, turn.step);
    } else await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length ?? 500)).toBeGreaterThan(turn.moves);
  }
  throw new Error('The crew never saw the green lights');
}
