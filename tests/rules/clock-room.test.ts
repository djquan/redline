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
    expect(entry.picture).toBe('numbers');
    expect(entry.text).toContain('6 · 0 · 3');
    expect(entry.text).not.toContain('looking for somewhere');
  });
}

test('the return letter reaches the Pack only on the Letter Train, with both sides of the exchange', async () => {
  for (const link of ['post', 'calls', 'radio'] as const) {
    const trip = await porter(link, 'quilt', 'em-family', 0.12);
    const letter = cityPapers(trip.tale).find(p => p.name === 'Six Fingers');
    if (link === 'post') {
      expect(letter?.text).toContain('Missed you');
      expect(letter?.picture).toBe('six-fingers');
      expect(trip.lines.some(line => line.includes('Missed you'))).toBe(true);
    } else expect(letter).toBeUndefined();
  }
});
