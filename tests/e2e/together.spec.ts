import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Browser, Page } from '@playwright/test';
import { relay } from '../../server/relay';
import { expect, open, openStory, playFight, prepareStory, saved, tale, test, worn } from './play';

// On hosted runners up to three WebGL scenes share a software renderer.
const tableTimeout = process.env.GITHUB_ACTIONS ? 600_000 : 300_000;
const viewport = { width: 1080, height: 720 };
test.use({ viewport });
// Manually opened guest windows otherwise keep drawing and polling during later tests.
test.afterEach(async ({ browser, context }) => {
  await Promise.all(browser.contexts().filter(c => c !== context).map(c => c.close()));
});
const slow = { timeout: 120_000 };
/** The host has a story going and a table open, and a friend has sat down at it. */
async function sitDown(host: Page, browser: Browser, chapter: string, mates: Parameters<typeof tale>[0] = ['maren', 'brannoch', 'pip'], shape?: Parameters<typeof tale>[1], guestChapter?: string) {
  await prepareStory(host, chapter, tale(mates, shape));
  await host.getByRole('button', { name: /^Play together/ }).click();
  await host.getByLabel('Your name').fill('Ann');
  await host.getByRole('button', { name: 'Open a table' }).click();
  const code = await host.locator('.code').innerText(), errors: string[] = [];
  const friend = await (await browser.newContext({ viewport })).newPage();
  friend.on('pageerror', (e) => errors.push(e.message));
  if (guestChapter) await prepareStory(friend, guestChapter, tale(['grukka']), 12);
  else await open(friend, 9);
  await friend.goto(guestChapter ? `/?seed=9#join=${code}` : `/?join=${code}`);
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

test('one host trade updates both sets on a friend’s open inspection card and after rejoining', async ({ page: host, browser }) => {
  const { friend, errors } = await sitDown(host, browser, 'crypt', ['maren', 'pip'], w => {
    w.tale.pack = [{ id: 'token', source: 'Battle', stamp: 'porter' }, { id: 'badge', source: 'Battle' },
      { id: 'scratcher', source: 'Battle' }, { id: 'lantern', source: 'Crypt chest', stamp: 'dawn' }];
    w.tale.equipped = { token: 'you', badge: 'you', scratcher: 'maren', lantern: 'maren' };
  });
  try {
    await Promise.all([host, friend].map(async page => {
      await pages(page, asked(page));
      await page.locator('.open-pack').click();
    }));
    const pack = friend.locator('.pack');
    const matches = pack.locator('.match-filter');
    await matches.click();
    await expect(pack.locator('[data-find=lantern]')).toContainText('Trade Lucky Token with Maren Holt to complete two sets.');
    await expect(pack.getByRole('button', { name: /^Compare / })).toHaveCount(0);
    await pack.getByRole('button', { name: 'Inspect Track Lantern' }).click();
    await expect(pack.locator('.find-match')).toContainText('Complete two sets');
    await host.getByRole('button', { name: 'Compare Track Lantern' }).click();
    await host.getByRole('button', { name: 'Trade Lucky Token for Track Lantern' }).click();
    await expect(pack.locator('.find-match')).toContainText('Set active on Tam Ashby', slow);
    await expect(pack.locator('.find-match')).not.toContainText('Complete two sets');
    await pack.getByRole('button', { name: 'Put back', exact: true }).click();
    await expect(pack.locator('.pack-items > .set-effect')).toContainText('Night Watch active');
    await expect(pack.locator('.pack-items')).toContainText('No set matches');
    await matches.click();
    await expect(pack.locator('[data-find=token]')).toContainText('Equipped · Maren Holt');
    await expect(pack.getByRole('button', { name: /^Compare / })).toHaveCount(0);
    await friend.reload();
    await pages(friend, asked(friend));
    await friend.locator('.open-pack').click();
    await pack.getByRole('button', { name: 'Maren Holt' }).click();
    await expect(pack.locator('.pack-items > .set-effect')).toContainText('Last Chance active');
    await expect(pack.locator('.pack-profile canvas[data-stamp=porter]')).toBeVisible();
    await expect(pack.locator('[data-find=lantern]')).toContainText('Equipped · Tam Ashby');
    expect(errors).toEqual([]);
  } finally {
    await friend.context().close();
  }
});

test('a friend sees the host move stamped gear while their pack is open and after rejoining', async ({ page: host, browser }) => {
  const { friend, errors } = await sitDown(host, browser, 'crypt', ['maren', 'pip'], w => {
    w.tale.pack = [{ id: 'badge', source: 'Battle' }, { id: 'lantern', source: 'Thornwood chest', stamp: 'dawn' }];
    w.tale.equipped = { badge: 'maren', lantern: 'you' };
  });
  try {
    await Promise.all([pages(host, asked(host)), pages(friend, asked(friend))]);
    await friend.locator('[data-choice=fight]').click();
    const vote = host.locator('[data-choice=fight]');
    await expect(vote).toContainText('Bob would do this');
    await friend.locator('.open-pack').click();
    const pack = friend.locator('.pack'), item = pack.locator('[data-find=lantern]');
    await expect(item).toContainText('Equipped · Tam Ashby');
    await expect(item.locator('button:not([data-inspect])')).toHaveCount(0);
    await pack.getByRole('button', { name: 'Maren Holt' }).click();
    await item.getByRole('button', { name: 'Inspect Track Lantern' }).click();
    const detail = pack.locator('.inspect-find');
    await expect(detail).toContainText('Tam Ashby');
    const match = detail.getByRole('button', { name: 'View gear for Maren Holt' });
    await expect(match).toBeVisible();
    await detail.getByRole('button', { name: 'Turn over' }).click();
    await expect(detail).toContainText('charcoal');
    await host.locator('.open-pack').click();
    await host.locator('.pack').getByRole('button', { name: 'Maren Holt' }).click();
    const ink = () => friend.evaluate(() => [...window.redline.stage.units].filter(([, unit]) =>
      unit.actor.root.getObjectByName('worn-lantern')?.getObjectByName('ink-dawn')?.visible).map(([id]) => id));
    expect(await ink()).toEqual(['you']);
    expect(await worn(friend)).toEqual(['maren/badge/chest', 'you/lantern/chest']);
    await host.getByRole('button', { name: 'Transfer Track Lantern' }).click();
    const moved = ['maren/badge/chest', 'maren/lantern/chest'];
    expect(await worn(host)).toEqual(moved);
    await expect.poll(() => worn(friend)).toEqual(moved);
    await expect.poll(ink).toEqual(['maren']);
    await expect(detail).toContainText('Maren Holt', { timeout: 12_000 });
    await expect(detail).toContainText('charcoal');
    await detail.getByRole('button', { name: 'Turn back' }).click();
    await expect(match).toHaveCount(0);
    await expect(detail).toContainText('Set active on Maren Holt');
    await detail.getByRole('button', { name: 'Put back' }).click();
    await expect(item.getByRole('button', { name: 'Inspect Track Lantern' })).toBeFocused();
    await expect(item).toContainText('Equipped · Maren Holt', { timeout: 12_000 });
    await expect(pack.locator('.pack-items > .set-effect')).toContainText('Night Watch active');
    await expect(pack.locator('.pack-profile')).toContainText('First train');
    await expect(pack.locator('.pack-profile canvas[data-stamp=dawn]')).toBeVisible();
    await host.locator('.pack [data-back]').click();
    await expect(vote).toContainText('Bob would do this');
    await friend.reload();
    await pages(friend, asked(friend));
    await friend.locator('.open-pack').click();
    await expect.poll(ink).toEqual(['maren']);
    await expect(item).toContainText('Equipped · Maren Holt');
    expect(await worn(friend)).toEqual(moved);
    expect(await friend.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).tale)).toBeNull();
    expect(errors).toEqual([]);
  } finally {
    await friend.context().close();
  }
});

test('a friend follows the story, says what they’d do, and plays half the fight', async ({ page: host, browser }) => {
  test.setTimeout(Math.max(tableTimeout, 400_000));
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
  await Promise.all([host, friend].map(page => playFight(page, 400, slow.timeout)));
  const [a, b] = [await ended(host), await ended(friend)];
  expect(a.answers.length).toBeGreaterThan(4);
  expect(b).toEqual(a);
  expect(errors).toEqual([]);
});

test('if a friend leaves mid-turn the host takes over, and they can come straight back', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, code } = await sitDown(host, browser, 'crypt');
  await pages(host, asked(host));
  await host.locator('[data-choice=fight]').click();
  await Promise.all([pages(host, fighting(host)), pages(friend, fighting(friend))]);
  const holder = () => host.locator('.bar .waiting', { hasText: 'Bob is deciding' });
  for (let i = 0; i < 40 && !(await holder().count()); i++) { if (await host.locator('.end:visible').count()) await host.keyboard.press('e'); await host.waitForTimeout(250); }
  await expect(holder()).toBeVisible(slow);
  const owned = (page: Page) => page.locator('.party-rail .controller');
  await expect(owned(host)).toHaveText(['You', 'Bob', 'You', 'Bob']);
  await expect(owned(friend)).toHaveText(['Ann', 'You', 'Ann', 'You']);
  await friend.close();
  await expect(host.locator('.end:visible')).toBeVisible(slow);
  await expect(owned(host)).toHaveText(['You', 'You · Bob away', 'You', 'You · Bob away']);
  await expect(host.locator('.whose')).toContainText('Covering for Bob');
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
  await expect(owned(host)).toHaveText(['You', 'Bob', 'You', 'Bob']);
  await expect(owned(back)).toHaveText(['Ann', 'You', 'Ann', 'You']);
  await back.keyboard.press('e');
  await expect.poll(async () => (await at(host)) > 0 && (await at(back)) - (await at(host)), slow).toBe(0);
});

test('the third player keeps their heroes while a friend is away, and a missing host pauses all decisions', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, code, errors } = await sitDown(host, browser, 'crypt');
  const third = await browser.newPage({ viewport });
  try {
    await open(third);
    await third.goto('/?join=' + code);
    await third.getByLabel('Your name').fill('Cat');
    await third.getByRole('button', { name: 'Sit down' }).click();
    await expect(host.locator('.company')).toContainText('Cat');
    await pages(host, asked(host));
    await host.locator('[data-choice=fight]').click();
    await Promise.all([host, friend, third].map(p => pages(p, fighting(p))));
    const roles = third.locator('.party-rail .controller');
    await expect(roles).toHaveText(['Ann', 'Bob', 'You', 'Ann'], slow);
    await friend.close();
    await expect(roles).toHaveText(['Ann', 'Ann · Bob away', 'You', 'Ann'], slow);
    await host.goto('about:blank');
    await expect(third.locator('.bar .waiting')).toContainText('host is away', slow);
    await expect(third.locator('.end:visible')).toHaveCount(0);
    await host.goto('/?seed=7');
    await host.getByRole('button', { name: /^Continue/ }).click();
    await expect.poll(fighting(host), slow).toBe(true);
    await expect(roles).toHaveText(['Ann', 'You', 'Ann', 'You'], slow);
    await expect(third.locator('.bar')).not.toContainText('host is away');
    expect(errors).toEqual([]);
  } finally { await third.close(); }
});

test('when the host walks out and starts over, a friend in the middle of a fight comes along', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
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
  test.setTimeout(tableTimeout);
  const { friend } = await sitDown(host, browser, 'siding', ['maren', 'pip']);
  await pages(friend, async () => (await friend.locator('.dialogue:visible .next').count()) > 0);
  await friend.getByRole('button', { name: 'Leave story' }).click();
  await expect(friend.getByRole('button', { name: /^Begin the story/ })).toBeVisible();
  expect(await friend.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).chapter)).toBeNull();
  await expect(host.locator('.company')).toContainText('stepped away', slow);
  expect(new URL(friend.url()).searchParams.has('join')).toBe(false);
  await friend.reload();
  await expect(friend.getByRole('button', { name: /^Begin the story/ })).toBeVisible();
});

test('a guest sees both red knots after rejoining at the fire', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding-2', ['brannoch', 'grukka'], w => {
    w.afterFight({ falls: 0, fallen: [], living: 0, defeated: 0, aid: { healer: 'grukka', patient: 'brannoch', method: 'tiffin', raised: true } });
  });
  const pair = async (p: Page) => {
    await pages(p, () => p.locator('.dialogue:has-text("my teeth")').isVisible());
    expect((await worn(p)).filter(id => id.includes('/knots/')).sort()).toEqual(['brannoch/knots/lowerarmr', 'grukka/knots/lowerarmr']);
    await p.locator('.open-pack').click();
    await expect(p.locator('[data-icon=knots]')).toContainText('Brannoch prevents');
  };
  await Promise.all([host, friend].map(pair));
  await friend.reload();
  await pair(friend);
  expect(errors).toEqual([]);
});

test('the host and guest see both cooks give each other room at the fire', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding', ['maren', 'pip', 'grukka']);
  const party = [host, friend];
  const arrive = (selector: string) => Promise.all(party.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of [
    '.marker:has-text("Maren")', '[data-choice=why]', '.marker:has-text("Cook together")',
    '[data-choice=pair]', '[data-choice=cook-maren]', '[data-choice=back]', '[data-choice=cook-pip]', '[data-choice=stew]',
  ]) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  const positions = (p: Page) => p.evaluate(() => ['grukka', 'pip'].map(id => {
    const pos = window.redline.stage.units.get(id)!.actor.root.position;
    return [pos.x, pos.z];
  }));
  // Wait for both tables before turning each page. Polling for the next button
  // separately could skip the line that arrived between the two checks.
  for (const line of ['Three carrots', 'onions', 'a fourth', 'scrap of bark']) {
    const pages = party.map(p => p.locator('.dialogue').filter({ hasText: line }));
    for (const page of pages) await expect(page).toBeVisible(slow);
    const after = line === 'scrap of bark';
    for (const p of party) expect(await positions(p)).toEqual(after ? [[21, 15], [17, 15]] : [[17, 15], [21, 15]]);
    await Promise.all(pages.map(page => page.locator('.next').click()));
  }
  await arrive('.marker:has-text("Lie down")');
  for (const p of party) {
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('Grukka and Pip can use Make Room');
  }
  expect(errors).toEqual([]);
});

test('both players open the lost door and see the same choice of keepsake', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'window', ['grukka', 'pip'], w => {
    w.flag('returned-exits');
    w.tale.finds.you = ['vest'];
  });
  const party = [host, friend];
  const arrive = (selector: string) => Promise.all(party.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['[data-choice=investigate]', '.marker:has-text("Red seam")', '[data-choice=read-tag]', '[data-choice=turn-plate]']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  const line = '[data-choice=tie-line]';
  await arrive(line);
  for (const p of party) {
    await expect(p.locator(line)).toContainText('Completes House Call');
    await expect.poll(() => p.evaluate(() => window.redline.stage.world.getObjectByName('orchard-tube')?.visible)).toBe(true);
  }
  await friend.locator(line).click();
  await expect(host.locator(line)).toContainText('Bob would do this', slow);
  await host.locator(line).click();
  for (const p of party) {
    await expect(p.locator('.dialogue')).toContainText('sticking plaster', slow);
    await expect.poll(() => worn(p)).toContain('you/mail-tube/chest');
    expect(await p.evaluate(() => window.redline.stage.world.getObjectByName('orchard-tube')?.visible)).toBe(false);
  }
  expect(errors).toEqual([]);
});

test('both players see a companion unwrap the keepsake they chose at the taxi', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding', ['maren', 'pip'], w => w.earn(25));
  const party = [host, friend];
  const cab = '.marker:has-text("horseless")';
  await Promise.all(party.map(p => pages(p, () => p.locator(cab).isVisible())));
  await host.locator(cab).click();
  for (const id of ['pay', 'gift', 'for-pip', 'boots']) {
    const selector = '[data-choice=' + id + ']';
    await Promise.all(party.map(p => pages(p, () => p.locator(selector).isVisible())));
    if (id === 'boots') {
      await friend.locator(selector).click();
      await expect(host.locator(selector)).toContainText('Bob would do this', slow);
    }
    await host.locator(selector).click();
  }
  for (const p of party) {
    await expect(p.locator('.dialogue')).toContainText('my size', slow);
    await expect(p.locator('.speaker-name')).toHaveText('Pip Underlark');
    await expect.poll(async () => (await worn(p)).filter(x => x.startsWith('pip/boots/')).length).toBe(2);
  }
  expect(errors).toEqual([]);
});

test('a guest can suggest the request stop, then read the same ticket after reconnecting', async ({ page: host, browser }) => {
  const { friend, errors } = await sitDown(host, browser, 'local', ['maren', 'grukka', 'ilyrene'], w => {
    w.tale.pack = [{ id: 'punch', source: 'Battle' }];
  });
  const party = [host, friend];
  await Promise.all(party.map(p => pages(p, asked(p))));
  await host.locator('[data-choice=request]').click();
  for (const p of party) await expect(p.locator('[data-choice=back]')).toBeVisible(slow);
  await friend.locator('[data-choice=creek]').click();
  const choice = host.locator('[data-choice=creek]');
  await expect(choice).toContainText('Bob would do this');
  await choice.click();
  for (const p of party) {
    await expect(p.locator('.dialogue')).toContainText('ticket for Two Rivers', slow);
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('moon-ticket'))).toBe(true);
  }
  await friend.reload();
  await expect(friend.locator('.dialogue')).toContainText('ticket for Two Rivers', slow);
  await friend.locator('.open-pack').click();
  await expect(friend.locator('.story-items [data-icon=moon]')).toContainText('Two Rivers');
  await expect(friend.locator('.story-items [data-icon=moon] canvas')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('both players see the set at stake when the host changes outfits at the cab', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding', ['maren', 'pip'], w => {
    w.tale.pack = [{ id: 'badge', source: 'Battle' }, { id: 'lantern', source: 'Thornwood chest', stamp: 'dawn' }];
    w.tale.equipped = { badge: 'maren', lantern: 'you' };
  });
  const party = [host, friend];
  const cab = '.marker:has-text("horseless")';
  await Promise.all(party.map(p => pages(p, () => p.locator(cab).isVisible())));
  await host.locator(cab).click();
  await Promise.all(party.map(p => pages(p, asked(p))));
  await host.locator('[data-choice=lost]').click();
  for (const p of party) await expect(p.locator('[data-choice=lantern]')).toContainText('Worn by you', slow);
  await friend.locator('[data-choice=lantern]').click();
  const offer = host.locator('[data-choice=lantern]');
  await expect(offer).toContainText('Bob would do this');
  await host.locator('.open-pack').click();
  await host.locator('.pack').getByRole('button', { name: 'Maren Holt' }).click();
  await host.getByRole('button', { name: 'Transfer Track Lantern' }).click();
  await host.locator('.pack [data-back]').click();
  await expect(offer).toContainText('Bob would do this');
  for (const p of party) await expect(p.locator('[data-choice=lantern]')).toContainText('Breaks Night Watch', slow);
  await offer.click();
  for (const p of party) await expect(p.locator('[data-choice=return]')).toContainText('Maren loses Night Watch', slow);
  expect(errors).toEqual([]);
});

test('a guest sees Maren working on her shield while the host chooses what to ask', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding', ['maren', 'pip']);
  const party = [host, friend];
  await Promise.all(party.map(p => pages(p, () => p.locator('.marker:has-text("Maren")').isVisible())));
  await host.locator('.marker:has-text("Maren")').click();
  await Promise.all(party.map(p => pages(p, asked(p))));
  for (const p of party) {
    await expect(p.locator('.speaker-name')).toHaveText('Maren Holt');
    expect(await p.evaluate(() => {
      const { world, units } = window.redline.stage;
      return !!world.getObjectByName('maren-shield') && !!units.get('maren')?.actor.root.getObjectByName('repair-hammer');
    })).toBe(true);
  }
  await friend.locator('[data-choice=why]').click();
  await expect(host.locator('[data-choice=why]')).toContainText('Bob would do this');
  await host.locator('[data-choice=why]').click();
  for (const p of party) await expect(p.locator('.dialogue')).toContainText('The hammer stops', slow);
  expect(errors).toEqual([]);
});

test('camp, levels and the next chapter come along too', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding', ['maren', 'pip', 'grukka', 'brannoch'], w => w.regard('maren', 4));
  const marked = (page: Page) => async () => (await page.locator('.marker').count()) > 0;
  const tap = (page: Page, who: string) => page.evaluate((w) => [...document.querySelectorAll<HTMLElement>('.marker')].find((m) => m.textContent!.includes(w))!.click(), who);
  await Promise.all([pages(host, marked(host)), pages(friend, marked(friend))]);
  await tap(friend, 'Pip');
  await expect(host.locator('.company')).toContainText('Bob wants to go to Pip', slow);
  await tap(host, 'Lie down');
  await host.locator('.dialogue [data-choice=sleep]').click(slow);
  const question = 'Nineteen seats are still empty. Will you help us fill them?';
  await Promise.all([pages(host, asked(host)), pages(friend, async () => (await friend.locator('.dialogue:visible').innerText()).includes(question))]);
  await host.locator('[data-choice=no]').click();
  await pages(host, async () => (await host.locator('.growth').count()) > 0);
  await pages(friend, async () => (await friend.locator('.dialogue:visible').innerText()).includes('choosing what everybody learned'));
  const learned = await host.locator('[data-grow=maren] [role=radio] b').nth(1).innerText();
  await host.locator('[data-grow=maren] [role=radio]').nth(1).click();
  await host.getByRole('button', { name: 'Review all 5' }).click();
  await expect(host.locator('[data-review=maren]')).toContainText(learned);
  await host.getByRole('button', { name: 'That’s everyone' }).click();
  await host.locator('[data-mate=maren]').click();
  if (await host.locator('[data-mate=grukka][aria-pressed=false]').count()) await host.locator('[data-mate=grukka]').click();
  await host.locator('[data-slot=lesson-maren]').click();
  await host.locator('.bench .primary').click();
  const farragut = (page: Page) => async () => page.evaluate(() => window.redline.stage.units.size > 0 && (window.redline as unknown as { scene: { id: string } }).scene.id === 'metro');
  await Promise.all([pages(host, farragut(host)), pages(friend, farragut(friend))]);
  const party = (page: Page) => page.evaluate(() => window.redline.heroes.map((c) => c.id));
  await expect.poll(() => party(friend), slow).toEqual(await party(host));
  expect(await party(host)).not.toContain('maren');
  await friend.getByRole('button', { name: 'The story so far' }).click();
  await expect(friend.locator('.story-so-far')).toContainText(`${learned}, Maren Holt.`);
  await expect(friend.locator('.story-so-far .learned')).toContainText('Maren taught you Hold the Gate');
  await friend.locator('.chapter-log summary').click();
  await expect(friend.locator('.chapter-log ol')).toContainText('The Siding');
  await expect(friend.locator('.chapter-log ol')).toContainText(question);
  expect(await friend.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).chapters)).toEqual([]);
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
  test.setTimeout(tableTimeout);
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
  test.setTimeout(Math.max(tableTimeout, 400_000));
  const { friend, errors } = await sitDown(host, browser, 'crypt', [], w => {
    w.tale.pack = [{ id: 'vest', source: 'Thornwood chest' }];
  });
  await pages(host, asked(host));
  await host.locator('[data-choice=fight]').click();
  await Promise.all([pages(host, fighting(host)), pages(friend, fighting(friend))]);
  const giveUp = async (page: Page, until: () => Promise<boolean>) => { for (let i = 0; i < 1500 && !(await until()); i++) { if (await page.locator('.end:visible').count()) await page.keyboard.press('e'); await page.waitForTimeout(80); } expect(await until()).toBe(true); };
  const fallen = host.locator('.modal', { hasText: 'The party falls' });
  await giveUp(host, async () => (await fallen.count()) > 0);
  await expect(friend.locator('.dialogue')).toContainText('Ann is getting ready.', slow);
  await fallen.getByRole('button', { name: 'Change gear' }).click();
  await host.getByRole('button', { name: 'Equip Safety Vest' }).click();
  await expect(friend.getByRole('button', { name: 'Leave the table' })).toBeVisible();
  await host.locator('.pack [data-back]').click();
  await fallen.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect.poll(fighting(host), slow).toBe(true);
  await expect.poll(fighting(friend), slow).toBe(true);
  const plan = (page: Page) => page.evaluate(() => window.redline.battle!.line.plan);
  expect(await plan(friend)).toEqual(await plan(host));
  expect((await plan(friend)).party[0]!.boons).toContain('vest');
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

test('a damaged table bookmark does not strand the player on reload', async ({ page }) => {
  await open(page);
  await page.evaluate(() => sessionStorage.setItem('redline.table', '{'));
  await page.reload();
  await expect(page.getByRole('button', { name: /^Play together/ })).toBeVisible();
});

test('a full table gives a capacity message when joining', async ({ browser, request }) => {
  const page = await browser.newPage();
  const { code } = await (await request.post('/table')).json();
  try {
    const path = '/table/' + code;
    const body = JSON.stringify({ t: 'hello', who: 'reader', name: 'Bob', build: 'old' });
    for (let i = 0; i < 8; i++) {
      const response = await request.post(path, { data: JSON.stringify({ t: 'hello', who: 'reader', name: 'Bob', build: 'old' + 'x'.repeat(524288 - body.length) }) });
      expect(response.status()).toBe(204);
    }
    await open(page);
    await page.getByRole('button', { name: /^Play together/ }).click();
    await page.getByPlaceholder('Code').fill(code);
    await page.getByRole('button', { name: 'Sit down' }).click();
    await expect(page.getByRole('status')).toContainText('table is full');
  } finally { await page.close(); await request.delete('/table/' + code); }
});

test('after a closed table, a returning host gets the chapter and keeps their last move', async ({ context, request }) => {
  test.setTimeout(tableTimeout);
  const page = await context.newPage();
  await prepareStory(page, 'crypt', tale(['maren', 'brannoch', 'pip']));
  await page.getByRole('button', { name: /^Play together/ }).click();
  await page.getByRole('button', { name: 'Open a table' }).click();
  const code = await page.locator('.code').innerText();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await pages(page, asked(page));
  await page.locator('[data-choice=fight]').click();
  await pages(page, fighting(page));
  await expect(page.locator('.end:visible')).toBeEnabled(slow);
  await page.keyboard.press('e');
  const answers = () => page.evaluate(() => JSON.parse(localStorage.getItem('redline.save.v1')!).fights.story.answers.length);
  await expect.poll(answers).toBeGreaterThan(0);
  const count = await answers();
  await page.goto('about:blank');
  await request.delete('/table/' + code);
  const closed = page.waitForResponse('/table/' + code);
  await page.goto('/?seed=7');
  expect((await closed).status()).toBe(404);
  const notice = page.getByRole('status');
  await expect(notice).toContainText('closed', slow);
  await expect(notice).toContainText('last saved move');
  await expect(notice).toContainText('Doors Opening');
  expect(await page.evaluate(() => sessionStorage.getItem('redline.table'))).toBeNull();
  await page.getByRole('button', { name: 'Main menu' }).click();
  expect(await answers()).toBe(count);
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect.poll(fighting(page), slow).toBe(true);
  await expect.poll(() => page.evaluate(() => window.redline.battle!.line.answers.length)).toBeGreaterThanOrEqual(count);
  expect(await page.pageErrors()).toEqual([]);
});

test('both players see a companion intervene and can agree to withdraw the order after reconnecting', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'mall', ['brannoch', 'ilyrene'], w => {
    w.tale.aid = { healer: 'ilyrene', patient: 'brannoch', method: 'quilt', raised: true };
    w.flag('two-knots');
    w.earn(107);
  });
  const party = [host, friend];
  const arrive = (selector: string) => Promise.all(party.map(p => pages(p, () => p.locator(selector).isVisible())));
  const camera = '.marker:has-text("photograph")';
  await arrive(camera);
  await host.locator(camera).click();
  await arrive('.dialogue:has-text("two prints")');
  for (const p of party) await expect.poll(() => p.evaluate(() =>
    !!window.redline.stage.world.getObjectByName('mall-photograph')), slow).toBe(true);
  for (const selector of ['.marker:has-text("Denise")', '[data-choice=so]', '[data-choice=one]', '[data-choice=ilyrene]']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  const pay = '[data-choice=spend]';
  await arrive(pay);
  await friend.reload();
  await arrive(pay);
  for (const p of party) {
    await expect(p.locator('.speaker-name')).toHaveText('Brannoch Emberhand');
    await expect(p.locator('[data-choice=give]')).toContainText('Ilyrene dies');
  }
  await friend.locator(pay).click();
  await expect(host.locator(pay)).toContainText('Bob would do this', slow);
  await host.locator(pay).click();
  await arrive('.dialogue:has-text("PAID IN FULL")');
  for (const p of party) {
    expect((await worn(p)).filter(id => id.includes('/knots/'))).toHaveLength(2);
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('Toll receipt');
    await expect(p.locator('.souvenir[data-icon=photo]')).toContainText('Brannoch Emberhand, and Ilyrene Vash');
  }
  expect(errors).toEqual([]);
});

test('a guest rejoins at the blue house and helps draw the path to M Street', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding-2', ['grukka', 'maren', 'brannoch', 'pip', 'ilyrene']);
  const party = [host, friend];
  const arrive = (selector: string) => Promise.all(party.map(p => pages(p, () => p.locator(selector).isVisible())));
  const mark = '.marker:has-text("Blue house")', path = '[data-choice=house-path]';
  await arrive(mark);
  await host.locator(mark).click();
  await arrive(path);
  await friend.reload();
  await arrive(path);
  await friend.locator(path).click();
  await expect(host.locator(path)).toContainText('Bob would do this', slow);
  await host.locator(path).click();
  // The vote goes straight to the result. Advancing pages while waiting
  // can dismiss that result just as it arrives on the guest's screen.
  for (const p of party) {
    await expect(p.locator('.dialogue:visible')).toContainText('pocket the blue chalk', slow);
    expect(await p.evaluate(() => ['house-request', 'house-path', 'house-light'].map(id =>
      window.redline.stage.world.getObjectByName(id)?.visible))).toEqual([true, true, false]);
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('Pip and Ilyrene');
  }
  expect(errors).toEqual([]);
});

test('both players can read the address they chose after the guest rejoins the last camp', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding-3', ['maren', 'pip', 'ilyrene'], w => {
    w.flag('house-pip-ilyrene'); w.flag('house-light');
  });
  const party = [host, friend];
  const arrive = (selector: string) => Promise.all(party.map(p => pages(p, () => p.locator(selector).isVisible())));
  const mark = '.marker:has-text("Name the house")', choose = '[data-choice=house-right]';
  await arrive(mark);
  await host.locator(mark).click();
  await arrive(choose);
  await friend.locator(choose).click();
  await expect(host.locator(choose)).toContainText('Bob would do this', slow);
  await host.locator(choose).click();
  for (const p of party) await expect(p.locator('.dialogue:visible')).toContainText('Ten Steps, the Siding', slow);
  const rest = '.marker:has-text("Lie down")';
  await arrive(rest);
  await friend.reload();
  await arrive(rest);
  for (const p of party) {
    expect(await p.evaluate(() => {
      const { stage } = window.redline;
      return [stage.world.getObjectByName('house-address')?.userData.address, stage.world.getObjectByName('house-note')?.visible];
    })).toEqual(['Ten Steps', false]);
    await expect(p.locator(mark)).toHaveCount(0);
    await p.locator('.open-pack').click();
    await expect(p.locator('[data-icon=chalk]')).toContainText('Ten Steps');
  }
  expect(errors).toEqual([]);
});

test('the guest can finish the bedtime story with Aldis and find him still asleep on rejoining', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding-3', ['maren', 'pip', 'ilyrene'], w => {
    for (const flag of ['house-pip-ilyrene', 'house-path', 'house-open', 'street-peace']) w.flag(flag);
  });
  const party = [host, friend];
  const arrive = (selector: string) => Promise.all(party.map(p => pages(p, () => p.locator(selector).isVisible())));
  const mark = '.marker:has-text("First bed")', choose = '[data-choice=bed-wolf]';
  await arrive(mark);
  await host.locator(mark).click();
  await arrive(choose);
  await friend.locator(choose).click();
  await expect(host.locator(choose)).toContainText('Bob would do this', slow);
  await host.locator(choose).click();
  await arrive('.marker:has-text("Lie down")');
  await friend.reload();
  await arrive('.marker:has-text("Lie down")');
  for (const p of party) {
    await expect(p.locator(mark)).toHaveCount(0);
    await expect.poll(() => p.evaluate(() => {
      const a = window.redline.stage.units.get('extra-aldis')?.actor.root;
      return a?.visible && a.getObjectByName('red-line-timetable')?.visible && a.getObjectByName('head')!.rotation.x > 0.8;
    })).toBe(true);
    await p.locator('.open-pack').click();
    await expect(p.locator('[data-icon=chalk]')).toContainText('Forest Glen');
  }
  expect(errors).toEqual([]);
});

test('a guest can ask Marcus about the passenger and carry the same recording', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'window', ['grukka', 'pip'], w => w.flag('phone'));
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['[data-choice=investigate]', '.marker:has-text("Blue telephone")', '.marker:has-text("Dial zero")']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  await arrive('.dialogue:has-text("It rings anyway")');
  for (const p of both) await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('marcus-calling'))).toBe(true);
  const jo = '[data-choice=red-wave]';
  await arrive(jo);
  await friend.locator(jo).click();
  await expect(host.locator(jo)).toContainText('Bob would do this', slow);
  await host.locator(jo).click();
  await arrive('.dialogue:has-text("She says it was you")');
  await arrive('.marker:has-text("Ring for service")');
  for (const p of both) {
    await expect(p.locator('.marker:has-text("Dial zero")')).toHaveCount(0);
    await p.locator('.open-pack').click();
    await expect(p.locator('.souvenir[data-icon=phone]')).toContainText('Bring the recording to Denise');
  }
  expect(errors).toEqual([]);
});

test('both players see the same sisters leave with two helpers and wave at the cab', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'doors', [], w => {
    w.flag('denise-trusts'); w.flag('riders-saved');
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  const choice = '[data-choice=try]';
  await arrive(choice);
  await expect(friend.locator(choice)).toContainText('2 of 4');
  await host.locator(choice).click();
  for (const p of both) {
    await expect(p.locator('.dialogue:visible')).toContainText('Ray pulls from behind', slow);
    const people = await p.evaluate(() => [...window.redline.stage.units].filter(([, unit]) => unit.actor.root.visible).map(([id]) => id).sort());
    expect(people).toEqual(['extra-denise', 'extra-ray', 'extra-sister-eleven', 'extra-sister-ten', 'you']);
  }
  await Promise.all(both.map(async p => {
    const line = p.locator('.dialogue:visible');
    for (const phrase of ['Where’s my sister?', 'Don’t let go again', 'You got eleven off', 'The cap fits', 'Good evening, operator', 'Eleven the first night', 'Evening, Mouse']) {
      await line.locator('.next').click();
      await expect(line).toContainText(phrase, slow);
    }
  }));
  for (const p of both) {
    await expect.poll(() => p.evaluate(() => {
      const { stage } = window.redline;
      return !!stage.world.getObjectByName('first-snow') && !stage.units.get('extra-sister-eleven')!.actor.root.visible;
    })).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('a guest can suggest Mouse’s slip and hear the previous driver at the same gate', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'farragut', ['brannoch', 'grukka'], w => {
    w.tale.letter = { id: 'relieved', to: 'Molly', enclosure: 'Robin' };
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['.marker:has-text("woman with a radio")', '[data-choice=yes]']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  const slip = '[data-choice=show-slip]';
  await arrive(slip);
  await friend.locator(slip).click();
  await expect(host.locator(slip)).toContainText('Bob would do this', slow);
  await host.locator(slip).click();
  for (const p of both) {
    await expect(p.locator('.dialogue:visible')).toContainText('Please excuse the driver', slow);
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('delay-slip'))).toBe(true);
  }
  await arrive('.dialogue:has-text("You haven’t missed me")');
  for (const p of both) await expect(p.locator('.dialogue h2')).toContainText('Robin');
  await arrive('[data-choice=announce]');
  for (const p of both) {
    await expect.poll(() => p.evaluate(() => window.redline.stage.world.getObjectByName('gate-arm')!.rotation.z)).toBeCloseTo(Math.PI / 2);
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('Robin held');
  }
  expect(errors).toEqual([]);
});

test('a guest can send the watch up Vic’s steps and see the same word and lamp as the host', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'window', ['maren', 'brannoch'], w => {
    w.tale.letter = { id: 'dark', to: 'Robin' };
    w.flag('radio-air');
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['[data-choice=investigate]', '.marker:has-text("Fogged glass")']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  const steps = '[data-choice=write-steps]';
  await arrive(steps);
  for (const p of both) {
    await expect(p.locator('.dialogue h2')).toHaveText('Oona Pike');
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.units.get('extra-pike')?.actor.root.getObjectByName('pike-lamp'))).toBe(true);
  }
  await friend.locator(steps).click();
  await expect(host.locator(steps)).toContainText('Bob would do this', slow);
  await host.locator(steps).click();
  for (const p of both) {
    await expect(p.locator('.dialogue:visible')).toContainText('You write STEPS', slow);
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('one-steps'))).toBe(true);
  }
  await arrive('.marker:has-text("Ring for service")');
  for (const p of both) {
    await expect(p.locator('.marker:has-text("Fogged glass")')).toHaveCount(0);
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('Show it to Vane');
  }
  expect(errors).toEqual([]);
});

test('both players can read Thursday’s second edition and the late news when their passenger stays aboard', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'last-train', ['maren', 'pip'], w => {
    w.tale.letter = { id: 'seated', to: 'Robin' };
    w.flag('radio-air');
    w.flag('badge');
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  const pick = async (selector: string) => {
    await arrive(selector);
    await host.locator(selector).click();
  };
  await pick('[data-choice=badge]');
  await pick('.marker:has-text("Thursday")');
  for (const p of both) {
    await expect(p.locator('.dialogue:visible')).toContainText('second edition', slow);
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('thursday-paper'))).toBe(true);
  }
  await pick('.marker:has-text("Step aboard")');
  await arrive('.dialogue:has-text("I did shut it")');
  for (const p of both) {
    await expect(p.locator('.dialogue h2')).toHaveText('Len Reed');
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.units.get('extra-len')?.actor.root.getObjectByName('folded-passenger'))).toBe(true);
  }
  await pick('[data-choice=sit]');
  await arrive('.dialogue:has-text("Late edition")');
  for (const p of both) {
    await expect(p.locator('.dialogue:visible')).toContainText('TEN MINUTES EACH');
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('late-paper'))).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('a guest can choose Dot’s star and both riders see the answer in the wool', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'window', ['maren', 'brannoch'], w => {
    w.tale.letter = { id: 'open', to: 'Robin' };
    w.flag('radio-air');
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['[data-choice=investigate]', '.marker:has-text("Fox drawer")']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  const choice = '[data-choice=fox-star]';
  await arrive(choice);
  await friend.locator(choice).click();
  await expect(host.locator(choice)).toContainText('Bob would do this', slow);
  await host.locator(choice).click();
  for (const p of both) {
    await expect(p.locator('.dialogue:visible')).toContainText('yellow star', slow);
    await expect.poll(() => p.evaluate(() => window.redline.stage.world.getObjectByName('dot-star')?.visible)).toBe(true);
  }
  await arrive('.marker:has-text("Ring for service")');
  for (const p of both) {
    await expect(p.locator('.marker:has-text("Fox drawer")')).toHaveCount(0);
    await expect.poll(() => worn(p)).toContain('you/fox-stitch/handl');
  }
  expect(errors).toEqual([]);
});

test('both riders can read the return address and watch Sixpence carry a guest’s blank page', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'local', ['brannoch', 'pip'], w => {
    w.tale.letter = { id: 'exchange', to: 'Fran', farewell: { from: 'brannoch', to: 'Tern' } };
    w.flag('radio-line');
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['[data-choice=yard]', '[data-choice=bird-post]']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  await arrive('.dialogue:has-text("envelope for Tern")');
  for (const p of both) {
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('pigeon-post'))).toBe(true);
  }
  const send = '[data-choice=blank-page]';
  await arrive(send);
  await friend.locator(send).click();
  await expect(host.locator(send)).toContainText('Bob would do this', slow);
  await host.locator(send).click();
  await arrive('.dialogue:has-text("second lamp goes green")');
  for (const p of both) {
    await expect.poll(() => p.evaluate(() => {
      const world = window.redline.stage.world;
      return [world.getObjectsByProperty('name', 'signal-green').length, world.getObjectByName('sixpence-hen')?.position.z];
    })).toEqual([2, 18.4]);
  }
  await arrive('[data-choice=send-on]');
  for (const p of both) {
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('One blank sheet');
  }
  expect(errors).toEqual([]);
});

test('both sides of the table see the far bank answer after agreeing on Silas’s collar', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'mall', ['grukka', 'pip'], w => {
    w.tale.letter = { id: 'nonstop', to: 'Rowan' };
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  const meet = '.marker:has-text("Mr Tuesday")', collar = '[data-choice=outside-collar]', skip = '.marker:has-text("Skip the stone")';
  await arrive(meet);
  await host.locator(meet).click();
  await arrive(collar);
  await friend.locator(collar).click();
  await expect(host.locator(collar)).toContainText('Bob would do this', slow);
  await host.locator(collar).click();
  await arrive(skip);
  await host.locator(skip).click();
  await arrive('.dialogue:has-text("Still here. Rowan.")');
  for (const p of both) {
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('stone-message'))).toBe(true);
  }
  await arrive('.marker:has-text("Denise")');
  for (const p of both) {
    await expect(p.locator(skip)).toHaveCount(0);
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('Still here. Rowan.');
    await expect(p.locator('.story-items')).toContainText('outside of the collar');
  }
  expect(errors).toEqual([]);
});

test('both riders see Ellis come up from the pit and agree on his first lesson', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'crypt', ['maren'], w => {
    w.tale.letter = { id: 'dean', to: 'Rowan' };
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['[data-choice=ask]', '[data-choice=night-class]']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  const lesson = '[data-choice=teach-sums]';
  await arrive(lesson);
  for (const p of both) {
    expect(await p.evaluate(() => {
      const stage = window.redline.stage;
      return [stage.units.get('extra-collector')?.actor.root.visible, stage.units.get('ilyrene')?.actor.root.visible,
        stage.world.getObjectByName('night-desk')?.visible];
    })).toEqual([true, true, true]);
  }
  await friend.locator(lesson).click();
  await expect(host.locator(lesson)).toContainText('Bob would do this', slow);
  await host.locator(lesson).click();
  await arrive('.dialogue:has-text("Vell writes ELLIS")');
  for (const p of both) {
    await expect.poll(() => p.evaluate(() => window.redline.stage.world.getObjectByName('night-register')?.visible)).toBe(true);
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('Fee paid · 50 silver');
  }
  expect(errors).toEqual([]);
});

test('both riders see the same harvest after a guest asks for the Siding', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'siding-3', ['fizzwick'], w => {
    w.tale.letter = { id: 'terminus', to: 'Rowan' };
    w.tale.level = 3;
    w.flag('radio-line');
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  const marker = '.marker:has-text("Paper bag")', choice = '[data-choice=sow-siding]';
  await arrive(marker);
  await host.locator(marker).click();
  await arrive(choice);
  await friend.locator(choice).click();
  await expect(host.locator(choice)).toContainText('Bob would do this', slow);
  await host.locator(choice).click();
  for (const p of both) {
    await expect(p.locator('.dialogue:visible')).toContainText('grain is bending', slow);
    await expect.poll(() => p.evaluate(() => {
      const world = window.redline.stage.world;
      return [world.getObjectByName('barley-bag')?.visible, world.getObjectByName('barley-field')?.visible];
    })).toEqual([false, true]);
  }
  await arrive('.marker:has-text("Lie down")');
  for (const p of both) {
    await expect(p.locator(marker)).toHaveCount(0);
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('first green shoots');
  }
  expect(errors).toEqual([]);
});

test('the guest can read the pay slip, vote for Room 7 and see Isaac take off his cap', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'local', ['maren', 'pip'], w => {
    w.tale.letter = { id: 'forward', to: 'Rowan' };
    w.flag('radio-line');
  });
  const both = [host, friend];
  const arrive = (selector: string) => Promise.all(both.map(p => pages(p, () => p.locator(selector).isVisible())));
  for (const selector of ['[data-choice=yard]', '[data-choice=rub-list]']) {
    await arrive(selector);
    await host.locator(selector).click();
  }
  await arrive('.dialogue:has-text("Signed out by Rowan")');
  for (const p of both) {
    await expect.poll(() => p.evaluate(() => !!window.redline.stage.world.getObjectByName('pay-pencil'))).toBe(true);
  }
  const vote = '[data-choice=name-book]';
  await arrive(vote);
  await friend.locator(vote).click();
  await expect(host.locator(vote)).toContainText('Bob would do this', slow);
  await host.locator(vote).click();
  await arrive('.dialogue:has-text("Am I coming back tomorrow")');
  for (const p of both) {
    await expect(p.locator('.speaker-name')).toHaveText('Isaac Green');
    await expect.poll(() => p.evaluate(() => window.redline.stage.world.getObjectsByProperty('name', 'mail-cap')
      .filter(c => c.parent?.name === 'handr').length)).toBe(1);
  }
  await arrive('[data-choice=send-on]');
  for (const p of both) {
    await p.locator('.open-pack').click();
    await expect(p.locator('.story-items')).toContainText('the register in Room 7');
  }
  expect(errors).toEqual([]);
});


test('a shared table keeps its seats into Act II and posts both letters at intermission', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'doors', ['pip'], w => {
    w.tale.level = 4;
    for (const key of ['sent-knight', 'biscuit-print', 'jules-stairs', 'may-free']) w.flag(key);
  });
  await Promise.all([pages(host, asked(host)), pages(friend, asked(friend))]);
  await host.locator('[data-choice=break]').click();
  const defer = '[data-choice=ledger-later]';
  await Promise.all([host, friend].map(p => pages(p, () => p.locator(defer).isVisible())));
  await friend.locator(defer).click();
  await expect(host.locator(defer)).toContainText('Bob would do this', slow);
  await host.locator(defer).click();
  await Promise.all([
    pages(host, () => host.locator('[data-answer=continue]').isVisible()),
    pages(friend, async () => (await saved(friend)).endings.includes('dark')),
  ]);
  expect((await saved(friend)).chapter).toBeNull();
  expect((await saved(host)).endings).toEqual(['dark']);
  await host.locator('[data-answer=continue]').click();
  await Promise.all([host, friend].map(async page => {
    await expect(page.locator('.dialogue')).toContainText('floorboards', slow);
    await pages(page, asked(page));
    await expect(page.locator('.dialogue')).toContainText('Tuesday');
    await page.locator('.open-pack').click();
    await page.locator('.kettle-ledger [data-section=post] summary').click();
    await expect(page.locator('.kettle-ledger p:visible').last()).toContainText('a brass horse stands on a folded board');
    await page.locator('.pack').getByRole('button', { name: 'Close', exact: true }).click();
  }));
  await host.locator('[data-choice=platform]').click();
  await expect(friend.locator('.dialogue')).toContainText('supervisor', slow);
  expect(errors).toEqual([]);
});

test('a guest at the last stop gets Em’s postcard while keeping their own story', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'home-service', ['pip'], w => {
    w.tale.level = 10;
    w.end('dark');
    for (const flag of ['wire-post', 'em-friends', 'loft-directory', 'city-divide', 'em-home', 'pupil-student']) w.flag(flag);
  }, 'crypt');
  const both = [host, friend];
  for (const choice of ['send-sign', 'car-dance', 'company']) {
    await Promise.all(both.map(page => pages(page, () => page.locator('[data-choice=' + choice + ']').isVisible())));
    await host.locator('[data-choice=' + choice + ']').click();
  }
  await Promise.all(both.map(async page => {
    await pages(page, () => page.locator('.modal .return-post').isVisible());
    await expect(page.locator('.return-post')).toContainText('Seven down');
    await expect(page.locator('.return-post')).toContainText('The Letter Train');
  }));
  await friend.locator('[data-answer=post]').click();
  await expect(friend.locator('.night-mail[open]')).toContainText('Your pupil');
  await expect(friend.locator('.night-mail[open]')).toContainText('waltz');
  expect((await saved(friend)).chapter).toBe('crypt');
  expect(new URL(friend.url()).hash).toBe('');
  expect(new URL(friend.url()).search).toBe('?seed=9');
  expect((await saved(friend)).endings).toEqual([]);
  expect((await saved(host)).tale.flags).toContain('network-complete');
  await host.locator('[data-answer=home]').click();
  await friend.reload();
  await expect(friend.getByRole('button', { name: /^Continue/ })).toContainText('Doors Opening');
  await friend.getByRole('button', { name: 'Dead Letters' }).click();
  await friend.locator('.night-mail summary').click();
  await expect(friend.locator('.post-back')).toContainText('first trunk');
  expect(errors).toEqual([]);
});

test('a guest who rejoins for the last hour sees Pip’s train and takes the same note home', async ({ page: host, browser }) => {
  test.setTimeout(tableTimeout);
  const { friend, errors } = await sitDown(host, browser, 'home-service', ['pip'], w => {
    w.tale.level = 10;
    w.end('dark');
    w.bond('pip').heart = 'together';
    for (const f of ['wire-post', 'em-friends', 'loft-directory', 'city-divide', 'em-home', 'pupil-student',
      'early-pip', 'birthday-list']) w.flag(f);
  }, 'crypt');
  const both = [host, friend];
  for (const id of ['send-sign', 'car-dance', 'company', 'hour-wind']) {
    const selector = '[data-choice=' + id + ']';
    await Promise.all(both.map(page => pages(page, () => page.locator(selector).isVisible())));
    if (id === 'hour-wind') {
      await friend.reload();
      await pages(friend, () => friend.locator(selector).isVisible());
      await expect.poll(() => friend.evaluate(() => !!window.redline.stage.world.getObjectByName('clockwork-train')?.visible)).toBe(true);
    }
    await host.locator(selector).click();
  }
  await Promise.all(both.map(async page => {
    await pages(page, () => page.locator('.modal .return-post').isVisible());
    await page.locator('[data-answer=post]').click();
    const slip = page.locator('.night-mail[open] .hour-note');
    await expect(slip).toHaveAttribute('data-from', 'pip');
    await expect(slip).toContainText('three inches a day');
    await expect(page.locator('.night-mail[open] .post-back')).toContainText('Your pupil');
  }));
  expect((await saved(friend)).chapter).toBe('crypt');
  expect((await saved(friend)).tale.flags).not.toContain('early-pip');
  expect((await saved(host)).tale.flags).toContain('hour-wind');
  expect(errors).toEqual([]);
});
