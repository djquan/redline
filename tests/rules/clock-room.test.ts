import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { GIFTS, gift, service, type Gift, type Service } from '../../src/story/services';
import { read } from './reader';

function porter(link: Service, present: Gift, emergency: string, quit = 0) {
  return read(52, { fullCampaign: true, through: 'clock-room', quit,
    visit: ids => ['soup-news', 'blue-wire'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('em-out') ? [link, present, emergency].find(id => cs.some(c => c.id === id)) : undefined });
}

for (const [link, word, contact] of [['calls', 'Six Fingers', 'em-friends'], ['post', 'backwards writing', 'em-family'], ['radio', 'squeak', 'em-local']] as const) {
  test.each(Object.keys(GIFTS) as Gift[])(link + ' · the night porter moves in · %s', async present => {
    const a = await porter(link, present, contact), b = await porter(link, present, contact, 0.16);
    expect(a.problems).toEqual([]);
    expect(b.problems).toEqual([]);
    expect(a.tale).toEqual(b.tale);
    expect(service(a.tale.flags)).toBe(link);
    expect(gift(a.tale.flags)).toBe(present);
    expect(a.tale.flags).toEqual(expect.arrayContaining(['em-home', contact, 'yellow-gloves', 'joe-offer']));
    expect(a.lines.some(s => s.includes('lunch rush'))).toBe(true);
    expect(a.lines.some(s => s.includes(word))).toBe(true);
    const entry = cityPapers(a.tale).find(p => p.name === 'Em · The Clock Room')!;
    expect(entry.text).toContain(GIFTS[present].home);
    expect(entry.text).not.toContain('looking for somewhere');
  });
}
