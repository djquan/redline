import { type Page, expect } from '@playwright/test';
import { ACT_ONE, STORY } from '../../src/story/story';
import type { Mate } from '../../src/story/world';
import { begin, clickSquare, lightSignals, open, openStory, playFight, saved, tale, test } from './play';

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
  // This journey plays every chapter and fight in one browser session.
  test.setTimeout((process.env.GITHUB_ACTIONS ? 35 : 20) * 60_000);
  await open(page, 11, { challenge: 'easy' });
  await begin(page);
  await tell(page, [/Take the north road/, /soldier drinking|dwarf by the fire|orc watching/, /taken\./, /Think about it on the way|Come with us|walk with us/, /^Warden Vane/, /Go back for them/, /Lie down/], over(page));
  const { tale: told, chapter, endings, chapters } = await saved(page);
  expect(chapters.map(c => c.id)).toEqual(ACT_ONE.map(c => c.id));
  // Even a player who never asks Hob or Pip gets both halves of the mystery.
  const lines = (id: string) => chapters.find(c => c.id === id)!.history.flatMap(turn => turn.lines).join(' ');
  expect(lines('kettle')).toMatch(/Warden Vane’s notice on the door says WORK.*PLEASE.*You wrote it/);
  expect(lines('doors')).toMatch(/held the doors apart.*get help.*Please.*pencil.*notice/);
  expect(chapter).toBeNull();
  expect(endings).toEqual([told.ending]);
  expect(told.deeds.length).toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.getByRole('button', { name: /Begin the story.*Endings seen: 1/s })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Dead Letters' }).click();
  await page.locator('.chapter-log summary').click();
  await page.getByRole('searchbox').fill('Copper Kettle');
  await page.getByLabel('Choose chapter').selectOption('kettle');
  await expect(page.locator('.chapter-log ol')).toContainText('an hour past closing');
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

test('the night shift comes out of the drawers and the call survives a reload', async ({ page }) => {
  test.setTimeout(240_000);
  await openStory(page, 'window', tale(['maren', 'brannoch', 'pip'], w => { w.grow({}); w.grow({}); }), 19, { challenge: 'easy' });
  await tell(page, [/Look around/, /Ring for service/, /Break the lock/], async () => await page.locator('.end:visible').count() > 0);
  expect(await page.evaluate(() => window.redline.battle!.e.goal)).toMatchObject({ kind: 'hold', rounds: 3 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await tell(page, [], async () => (await saved(page)).chapter === 'local');
  const { tale: t } = await saved(page);
  expect(t.flags).toContain('minute-returned');
  expect(t.deeds.filter(d => d.includes('Arthur'))).toHaveLength(1);
  expect(t.aboard).toBe(0);
});

test('a watch claimed at the Night Window is kept by the protagonist alone', async ({ page }) => {
  await openStory(page, 'window');
  await tell(page, [/Look around/, /Ring for service/, /Claim the watch/], async () => (await saved(page)).chapter === 'local');
  const { tale: t } = await saved(page);
  expect(t.flags).toContain('minute-kept');
  expect(t.flags).not.toContain('minute-returned');
  expect(t.finds).toEqual({ you: ['minute'] });
});

test('the whole shift gets home and Rita remembers after reloading at the letter', async ({ page }) => {
  test.setTimeout(180_000);
  await openStory(page, 'local', tale(['maren', 'pip', 'grukka'], w => { w.flag('riders-saved'); w.tale.level = 3; }), 7, { challenge: 'easy' });
  await tell(page, [/Eckington Yard/, /Cross the tracks/], async () => !!(await page.locator('.end:visible').count()));
  await lightSignals(page);
  await expect(page.locator('.dialogue')).toContainText('used to do pianos');
  const green = () => page.evaluate(() => window.redline.stage.world.getObjectsByProperty('name', 'signal-green').length);
  expect(await green()).toBe(2);
  const fight = (await saved(page)).trail.entries.find(e => e.k === 'fight');
  expect(fight).toMatchObject({ fallen: [], living: 0, falls: 0 });
  await tell(page, [], async () => !!(await page.locator('[data-choice=send-on]').count()));
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await page.locator('[data-choice=send-on]').click();
  await expect(page.locator('.dialogue')).toContainText('five legs');
  expect(await green()).toBe(2);
  await tell(page, [/None of them/], async () => (await saved(page)).chapter !== 'local');
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['sent-on', 'night-mail']));
});

test('finish another adventure with the same ending and return to the signed reply after a reload', async ({ page }) => {
  const start = tale([], w => {
    w.tale.letter = { id: 'dark', to: 'Fran' };
    w.flag('radio-line');
  });
  await openStory(page, 'doors', start);
  await page.getByRole('button', { name: 'Leave story' }).click();
  await page.evaluate(() => {
    const k = 'redline.save.v1', s = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(k, JSON.stringify({ ...s, endings: ['dark'], post: { dark: 'Fran' } }));
  });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await tell(page, [/Tear out the lever/], async () => (await page.locator('.dialogue').textContent())?.includes('care of Tam Ashby') ?? false);
  await expect(page.locator('.dialogue')).toContainText('Fran');
  await tell(page, [], over(page));
  await expect(page.locator('.journey-ticket')).toContainText('Original letter addressed to Fran');
  await expect(page.locator('[data-answer=reply]')).toBeVisible();
  await page.getByRole('button', { name: 'Read original letter' }).click();
  await expect(page.locator('.reply-slip')).toContainText('Private call · Tam Ashby');
  await page.reload();
  await page.getByRole('button', { name: 'Dead Letters' }).click();
  await expect(page.locator('.depot .address')).toContainText('Fran');
  await expect(page.locator('.reply-slip')).toContainText('kitchen at the top of the steps');
  await expect(page.locator('.reply-slip')).not.toContainText('On air');
  expect((await saved(page)).endings).toEqual(['dark']);
});

for (const [line, plan, after] of [
  ['Blue', [/Blue Line/, /Help the Queen/, /Send divers for a new pipe/], 'divers break'],
  ['Orange', [/Orange Line/, /Play a sleeve/, /Turn the belt/], 'A whole shift'],
  ['Green', [/Green Line/, /Follow Leon/, /Face the pack/], 'handful of pips'],
  ['Silver', [/Silver Line/, /I know a girl/, /Break the clock/], 'The minute hand'],
] as const) {
  test(`the ${line} Line battle returns to the person whose ticket we need`, async ({ page }) => {
    test.setTimeout(360_000);
    await openStory(page, 'line-1', tale(['maren', 'grukka', 'pip'], w => {
      w.end('open');
      w.flag('ada-ticket');
      w.tale.level = 4;
    }), 7, { reduceMotion: true, challenge: 'easy' });
    await tell(page, [...plan], async () => !!(await page.locator('.end:visible').count()));
    expect(await page.evaluate(() => window.redline.stage.units.get('maren')!.actor.grip('main')!.children
      .some(item => item.userData.gear && item.visible))).toBe(true);
    if (line === 'Orange') {
      expect(await page.evaluate(() => [...window.redline.stage.units.keys()].some(id => id.startsWith('extra-shift-')))).toBe(false);
      await lightSignals(page);
    } else await playFight(page);
    await expect(page.locator('.dialogue')).toBeVisible();
    await expect(page.locator('.dialogue')).toContainText(after);
    if (line === 'Orange') {
      expect(await page.evaluate(() => [...window.redline.stage.units.keys()].filter(id => id.startsWith('extra-shift-')))).toHaveLength(5);
    }
    expect((await saved(page)).trail.entries.some(e => e.k === 'fight')).toBe(true);
    await tell(page, [], async () => (await saved(page)).chapter === 'line-2');
    const t = (await saved(page)).tale;
    expect(t.flags).toContain('punch-' + line.toLowerCase());
    expect(t.aboard).toBe(0);
  });
}

test('breaking the Iron Jaw brings Ada and the forewoman back to the same street', async ({ page }) => {
  test.setTimeout(240_000);
  await openStory(page, 'plover-street', tale(['maren', 'grukka', 'brannoch'], w => {
    w.end('seated');
    w.tale.level = 6;
    w.flag('ada-ticket');
  }), 9, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/Through the street/, /Take out the iron jaw/], async () => !!(await page.locator('.end:visible').count()));
  await expect.poll(() => page.evaluate(() => {
    const machine = window.redline.stage.units.get('foe-0')?.actor.root.getObjectByName('iron-jaw');
    return machine?.getObjectByName('jaw-hinge')?.visible;
  })).toBe(true);
  await playFight(page);
  await expect(page.locator('.dialogue')).toContainText('insurance man');
  expect(await page.evaluate(() => ['extra-ada', 'extra-alba'].every(id => window.redline.stage.units.has(id)))).toBe(true);
  await tell(page, [], async () => (await saved(page)).chapter === 'heavy-cup');
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['jaw-broken', 'ada-home']));
});

for (const [job, plan, result] of [
  ['Suds on Eighth', [/Clear the laundry/, /Help Alba/, /Break up the machines/], 'suds-scrapped'],
  ['The High Road', [/Test the high road/, /Test the trolley/, /You take the brake/], 'high-rail'],
] as const) {
  test(`${job} has a combat route through the shift`, async ({ page }) => {
    test.setTimeout(260_000);
    await openStory(page, 'shift-1', tale(['maren', 'grukka', 'pip'], w => {
      w.end('open');
      w.tale.level = 6;
    }), 7, { challenge: 'easy', reduceMotion: true });
    await tell(page, [...plan], async () => !!(await page.locator('.end:visible').count()));
    if (result === 'high-rail') {
      for (let i = 0; i < 36; i++) {
        await page.locator('.end:visible, .dialogue:visible, .modal:visible').first().waitFor(slow);
        if (await page.locator('.dialogue:visible, .modal:visible').count()) break;
        const turn = await page.evaluate(() => {
          const { e, line } = window.redline.battle!, c = e.active!, cart = e.trolley!;
          const route = cart.route(e, c);
          return { leg: route?.legs[0]?.path.at(-1), push: route?.push, moves: line.answers.length };
        });
        if (turn.leg) {
          await page.getByRole('tab', { name: 'Move' }).click();
          await page.locator('[data-action=stride]').click();
          await clickSquare(page, turn.leg);
        } else if (turn.push) {
          await page.getByRole('tab', { name: 'Gear' }).click();
          await page.locator('[data-action=push-trolley]').click();
        } else await page.keyboard.press('e');
        await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length ?? 500)).toBeGreaterThan(turn.moves);
      }
      await expect.poll(() => page.evaluate(() => window.redline.stage.world.getObjectByName('ballast-wagon')!.position.x)).toBe(34);
    }
    else {
      expect(await page.evaluate(() => window.redline.stage.world.getObjectsByProperty('name', 'runaway').length)).toBeGreaterThanOrEqual(2);
      await playFight(page);
    }
    await expect(page.locator('.dialogue')).toBeVisible();
    await tell(page, [], async () => (await saved(page)).chapter === 'shift-2');
    const t = (await saved(page)).tale;
    expect(t.flags).toContain(result);
    expect(t.silver).toBeGreaterThanOrEqual(10);
  });
}

test('Kavi survives the crossing and can speak once the passenger train has gone by', async ({ page }) => {
  test.setTimeout(270_000);
  await openStory(page, 'rescue', tale(['pip', 'maren', 'grukka'], w => {
    w.end('open');
    w.flag('city-roof');
    w.flag('light-rail');
    w.tale.level = 7;
  }), 33, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/Guard Kavi for 4 rounds/], async () => !!(await page.locator('.end:visible').count()));
  const crossing = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    const levers = world.getObjectsByProperty('name', 'brake-arm');
    return [levers.length, levers.filter(arm => arm.rotation.z > 0).length, !!world.getObjectByName('hands-at-glass')];
  });
  expect(await crossing()).toEqual([4, 0, false]);
  await playFight(page);
  await expect(page.locator('.dialogue')).toContainText('first car');
  expect(await crossing()).toEqual([4, 4, true]);
  expect(await page.locator('.bubble:not(.speaker-name)').count()).toBe(0);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.locator('.dialogue')).toContainText('first car');
  expect(await crossing()).toEqual([4, 4, true]);
  await tell(page, [], async () => !!(await page.locator('.dialogue:has-text("going to look down")').count()));
  await expect(page.locator('.dialogue h2')).toHaveText('Kavi Dayal');
  expect(await crossing()).toEqual([4, 4, false]);
  expect(await page.evaluate(() => window.redline.stage.units.get('extra-kavi')?.actor.root.visible)).toBe(true);
});

test('race the ticket hounds past the service pits to stop the school tram', async ({ page }) => {
  test.setTimeout(240_000);
  await openStory(page, 'depot', tale(['maren', 'pip', 'grukka'], w => {
    w.end('open');
    w.tale.level = 7;
    w.flag('city-roof');
  }), 17, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/Race them to the lamps/], async () => !!(await page.locator('.end:visible').count()));
  expect(await page.evaluate(() => window.redline.stage.world.getObjectsByProperty('name', 'ticket-hound').length)).toBeGreaterThanOrEqual(3);
  await lightSignals(page);
  await expect(page.locator('.dialogue')).toContainText('brake up on the roof');
  expect(await page.evaluate(() => {
    const { world } = window.redline.stage;
    return ['tram-left', 'tram-right'].map(id => world.getObjectByName(id)?.position.x);
  })).toEqual([-1.94, 1.94]);
  await tell(page, [], async () => !!(await page.locator('.dialogue:has-text("You made me miss my stop")').count()));
  await expect(page.locator('.dialogue h2')).toHaveText('Driver Bell');
});

test('spill the ink and get the nameplates out of the press', async ({ page }) => {
  test.setTimeout(240_000);
  await openStory(page, 'composing', tale(['pip', 'maren', 'grukka'], w => {
    w.end('open');
    w.tale.level = 8;
    w.flag('beyond-fence');
  }), 77, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/Step over the chain/], async () => !!(await page.locator('.end:visible').count()));
  expect(await page.evaluate(() => !!window.redline.stage.units.get('foe-0')?.actor.root.getObjectByName('ooze-body'))).toBe(true);
  await playFight(page);
  await expect(page.locator('.dialogue')).toContainText('Wednesday');
  await tell(page, [/Confront Sutter/, /Let Birdie tell/, /Take all thirty/], async () => !!(await page.locator('.dialogue:visible:has-text("Keep the key")').count()));
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('press-stopped')?.visible)).toBe(true);
});

test('lift the Low Fell gate with the winch, then open the mill chest', async ({ page }) => {
  test.setTimeout(200_000);
  await openStory(page, 'low-fell', tale(['pip', 'grukka', 'maren'], w => {
    w.end('dark');
    w.tale.level = 9;
    w.flag('crew-divers');
  }), 31, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/Reach the floodgate/, /Take the winch/], async () => !!(await page.locator('.end:visible').count()));
  expect(await page.evaluate(() => !!window.redline.stage.units.get('foe-0')?.actor.root.getObjectByName('hearth-crab'))).toBe(true);
  const ready = page.locator('.end:visible, .modal:visible, .dialogue:visible').first();
  for (let i = 0; i < 42; i++) {
    await ready.waitFor(slow);
    if (await page.locator('.dialogue:visible, .modal:visible').count()) break;
    const turn = await page.evaluate(() => {
      const b = window.redline.battle!, e = b.e, c = e.active!;
      const spot = e.operator !== c && !c.effects.some(f => f.condition?.id === 'grabbed') &&
        e.winch.find(p => e.journey(c, p, c.turn.actions));
      return { spot, moves: b.line.answers.length };
    });
    if (turn.spot) await clickSquare(page, turn.spot);
    else await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length ?? 500)).toBeGreaterThan(turn.moves);
  }
  await expect(page.locator('.dialogue')).toContainText('gate rattles up');
  expect((await saved(page)).trail.entries.find(row => row.k === 'fight')).toMatchObject({ defeated: 0 });
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('mill-gate')!.position.y)).toBeCloseTo(2.96);
  await tell(page, [], async () => !!await page.locator('.marker:visible').count());
  await page.locator('.marker:has-text("Open mill chest")').click({ timeout: 10_000 });
  await expect(page.locator('.dialogue')).toContainText('oiled silk', { timeout: 15_000 });
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.locator('.dialogue')).toContainText('oiled silk');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('mill-gate')!.position.y)).toBeCloseTo(2.96);
});

test('Mile Zero · defend Salt from the kites, then wait for Mila to lift the signal', async ({ page }) => {
  test.setTimeout(240_000);
  await openStory(page, 'mile-zero', tale(['grukka', 'pip', 'maren'], w => {
    w.end('open'); w.tale.level = 9;
    for (const id of ['pupil-mother', 'tail-hand', 'right-of-stop', 'saw-flagman', 'rescued-plates', 'paid-omission']) w.flag(id);
  }), 62, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/Put your palm/, /receipt/, /Get between Salt/], async () => !!await page.locator('.end:visible').count());
  const battlefield = await page.evaluate(() => {
    const s = window.redline.stage, b = window.redline.battle!;
    return { bird: !!s.units.get('foe-1')?.actor.root.getObjectByName('red-kite'), guest: b.e.get('foe-0').name, goal: b.e.goal };
  });
  expect(battlefield).toEqual({ bird: true, guest: 'Enoch Salt', goal: { kind: 'hold', rounds: 4, guard: 'foe-0', stopBell: 3 } });
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.getByRole('tab', { name: 'Gear' }).click();
  await page.locator('[data-action=signal-mila]').click();
  await expect.poll(() => page.evaluate(() => window.redline.battle?.e.signaledMila)).toBe(true);
  await tell(page, [], async () => !!await page.locator('.dialogue:visible:has-text("felt it in the pen")').count());
  expect((await saved(page)).trail.entries.some(entry => entry.k === 'fight' && entry.signaledMila)).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.locator('.dialogue')).toContainText('felt it in the pen');
  await page.locator('.dialogue .next').click();
  await expect(page.locator('.dialogue')).toContainText('forty years');
  await tell(page, [/Only if you want/], async () => !!await page.locator('.dialogue:visible:has-text("little salute")').count());
  expect(await page.evaluate(() => window.redline.stage.units.get('extra-mila')?.actor.root.position.y)).toBeCloseTo(1.49);
  await page.locator('.dialogue .next').click();
  await expect(page.locator('.dialogue')).toContainText('red arm lifts');
  expect(await page.evaluate(() => window.redline.stage.world.getObjectByName('zero-arm')!.rotation.z)).toBeCloseTo(-1.02);
});

for (const [line, route, model, goal] of [
  ['Blue', /Light the two channel signals/, 'bell-ray', 'signal'],
  ['Orange', /Break the grate/, 'night-shift', 'leader'],
] as const) {
  test('First Station · ' + line + ' can take half the flood after a level ten fight', async ({ page }) => {
    test.setTimeout(260_000);
    await openStory(page, 'spillway-1', tale(['maren', 'grukka', 'pip'], w => {
      w.end('open'); w.tale.level = 10; w.flag('esther-called');
    }), 124, { reduceMotion: true, challenge: 'easy' });
    await tell(page, [new RegExp(line + ' · '), route], async () => !!await page.locator('.end:visible').count());
    const battle = await page.evaluate(id => {
      const { stage, battle } = window.redline;
      return { model: !!stage.units.get('foe-0')?.actor.root.getObjectByName(id), goal: battle!.e.goal.kind, level: battle!.e.creatures.find(c => c.side === 'party')!.level };
    }, model);
    expect(battle).toEqual({ model: true, goal, level: 10 });
    if (line === 'Blue') await lightSignals(page);
    else await playFight(page);
    await expect(page.locator('.dialogue')).toBeVisible();
    await tell(page, [], async () => (await saved(page)).chapter === 'spillway-2');
    expect((await saved(page)).tale.flags).toContain('spillway-' + line.toLowerCase());
    if (line === 'Blue') expect((await saved(page)).tale.flags).toContain('all-rays');
  });
}

test('Keep Talking · meet the wire eels, finish the relay and walk Esther out', async ({ page }) => {
  test.setTimeout(240_000);
  await openStory(page, 'keep-talking', tale(['maren', 'grukka', 'pip'], w => {
    w.end('relieved'); w.tale.level = 10;
    for (const flag of ['cross-blue', 'signal-chest', 'em-called', 'free-hand', 'lock-open']) w.flag(flag);
  }), 131, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/What if I look/], async () => !!await page.locator('.dialogue:visible:has-text("Wire eels!")').count());
  expect(await page.evaluate(() => {
    const stage = window.redline.stage;
    return [!!stage.units.get('foe-0')?.actor.root.getObjectByName('hook-teeth'), stage.units.has('extra-esther'), stage.world.getObjectByName('lock-blue')?.visible];
  })).toEqual([true, true, true]);
  await tell(page, [/Grab the spare cable/], async () => !!await page.locator('.end:visible').count());
  expect(await page.evaluate(() => {
    const { battle, stage } = window.redline;
    return [battle!.e.relay?.source, battle!.e.relay?.socket, stage.units.has('extra-esther')];
  })).toEqual([{ x: 5, y: 4 }, { x: 16, y: 3 }, false]);
  await playFight(page);
  await tell(page, [], async () => !!await page.locator('.dialogue:visible:has-text("The door opened")').count());
  const save = await saved(page);
  expect(save.tale.flags).toEqual(expect.arrayContaining(['em-afraid', 'ran-cable', 'connected-em']));
  expect(await page.evaluate(() => window.redline.stage.units.get('extra-esther')?.actor.root.position.x)).toBeCloseTo(15);
});

test('Please Hold · defeat the Receiver, lift the blind and see Em walk out', async ({ page }) => {
  test.setTimeout(235_000);
  await openStory(page, 'receiver', tale(['maren', 'grukka', 'pip'], w => {
    w.end('forward'); w.tale.level = 10;
    for (const flag of ['saw-em', 'heard-red', 'em-ring', 'called-zero']) w.flag(flag);
  }), 127, { reduceMotion: true, challenge: 'easy' });
  await tell(page, [/Press one/, /didn’t think/, /Keep the white wire clear/], async () => !!await page.locator('.end:visible').count());
  const battle = () => page.evaluate(() => {
    const { stage, battle } = window.redline;
    return { em: stage.units.has('extra-em'), role: battle?.e.goal, shutter: stage.world.getObjectByName('telephone-blind')?.visible };
  });
  expect(await battle()).toMatchObject({ em: false, role: { kind: 'leader', id: 'foe-0' }, shutter: true });
  await page.getByRole('button', { name: 'Got it' }).click();
  await playFight(page);
  await tell(page, [], async () => !!await page.locator('.dialogue:visible:has-text("show me how to get home")').count());
  expect(await battle()).toMatchObject({ em: true, shutter: false });
  expect(await page.evaluate(() => window.redline.stage.units.get('extra-em')?.actor.root.position.z)).toBeCloseTo(13);
  expect((await saved(page)).tale.flags).toEqual(expect.arrayContaining(['say-truth', 'cut-tape']));
});

test('two ticket deliveries open the cab, leave a keepsake and bring a real hound back to the steps', async ({ page }) => {
  test.setTimeout(120_000);
  await openStory(page, 'depot', tale(['maren', 'pip', 'grukka'], w => {
    w.end('open'); w.tale.level = 7; w.flag('city-roof');
  }), 17, { reduceMotion: false, challenge: 'easy', pace: 4 });
  await page.locator('.dialogue').first().waitFor();
  const rollers = () => page.evaluate(() => {
    const { world } = window.redline.stage;
    return ['tram-roller', 'tram-wheel'].map(name => {
      const row = world.getObjectByName(name) as import('three').InstancedMesh;
      const m = row.instanceMatrix.array;
      return { x: Array.from({ length: row.count }, (_, i) => m[16 * i + 12]), angle: Math.atan2(m[1]!, m[0]!) };
    });
  });
  let before = await rollers();
  expect(before.map(r => new Set(r.x).size)).toEqual([4, 4]);
  await expect.poll(async () => {
    const after = await rollers();
    const delta = (i: number) => {
      const angle = after[i]!.angle - before[i]!.angle;
      return Math.atan2(Math.sin(angle), Math.cos(angle));
    };
    const turning = delta(0) > 0 && delta(1) < 0 && Math.abs(delta(0) * 0.48 + delta(1) * 0.73) < 0.00001;
    before = after;
    return turning;
  }, { intervals: [16, 32, 50] }).toBe(true);
  await tell(page, [/Race them to the lamps/], async () => !!(await page.locator('.end:visible').count()));
  const lesson = page.getByRole('button', { name: 'Got it' });
  if (await lesson.isVisible()) await lesson.click();
  const shown = page.locator('.end:visible, .dialogue:visible, .modal:visible').first();
  for (let i = 0; i < 18; i++) {
    await shown.waitFor({ timeout: 30_000 });
    if (await page.locator('.dialogue:visible, .modal:visible').count()) break;
    const turn = await page.evaluate(() => {
      const battle = window.redline.battle!, e = battle.e, hero = e.active!;
      const ticket = e.tickets!.action(e, hero).aim;
      const hounds = e.enemies(hero);
      const courier = ticket.kind === 'creature' && hounds.find(dog => !ticket.why(dog));
      const step = [...e.walks(hero, e.speed(hero)).values()].filter(w => w.cost)
        .sort((a, b) => Math.min(...hounds.map(x => e.gap(hero, x, a.path.at(-1)))) - Math.min(...hounds.map(x => e.gap(hero, x, b.path.at(-1)))))[0];
      return { move: hero.turn.actions > 1 && step?.path.at(-1), target: courier && courier.name,
        ready: e.tickets!.ready(e) && hero.turn.actions > 0, n: battle.line.answers.length };
    });
    if (turn.ready && turn.target) {
      await page.getByRole('tab', { name: 'Skills' }).click();
      await page.locator('[data-action=throw-ticket]').click();
      await page.locator('.line button', { hasText: turn.target }).click();
    } else if (turn.ready && turn.move) {
      await page.getByRole('tab', { name: 'Move' }).click();
      await page.locator('[data-action=stride]').click();
      await clickSquare(page, turn.move);
    } else await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => window.redline.battle?.line.answers.length ?? 500)).toBeGreaterThan(turn.n);
  }
  await expect(page.locator('.dialogue')).toContainText('cold metal nose');
  const checkPlatform = () => page.evaluate(() => {
    const { stage } = window.redline;
    return [stage.world.getObjectByName('tram-right')!.position.x,
      !!stage.units.get('extra-messenger')?.actor.root.getObjectByName('ticket-hound')];
  });
  expect(await checkPlatform()).toEqual([1.94, true]);
  const stopped = await rollers();
  await page.locator('.dialogue .next').click();
  await expect(page.locator('.dialogue')).toContainText('need a hole');
  expect(await rollers()).toEqual(stopped);
  await page.locator('.open-pack').click();
  await page.locator('.pack-views').getByText('Story').click();
  await expect(page.locator('[data-icon=paper-dot]')).toContainText('machine oil');
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.locator('.dialogue')).toContainText('need a hole');
  expect(await checkPlatform()).toEqual([1.94, true]);
});

test('the last passengers board under force but Milo and Biscuit stay behind', async ({ page }) => {
  await openStory(page, 'last-train', tale([], w => { w.tale.level = 4; w.flag('cause'); }), 11, { challenge: 'easy' });
  await tell(page, [/I’m taking them with me/], async () => !!await page.locator('.dialogue:has-text("She goes down")').count());
  const line = page.locator('.dialogue');
  await line.locator('.next').click();
  await expect(line).toContainText('You leave the boy');
  const witnesses = () => page.evaluate(() => ['extra-milo', 'extra-biscuit', 'extra-denise'].map(id =>
    window.redline.stage.units.get(id)?.actor.root.visible ?? false));
  expect(await witnesses()).toEqual([true, true, false]);
  await page.reload();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(line).toContainText('You leave the boy');
  expect(await witnesses()).toEqual([true, true, false]);
  const { tale: after } = await saved(page);
  expect(after.slain).toContain('denise');
  expect(after.flags).toContain('platform-blood');
  expect(after.flags).not.toContain('denise-held');
});
