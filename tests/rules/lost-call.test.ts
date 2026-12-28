import { expect, test } from 'vitest';
import { storyItems } from '../../src/story/pack';
import { read } from './reader';

for (const early of [false, true]) for (const reply of ['red-wave', 'say-it']) {
  test(`Lost Property reaches Marcus • ${early ? 'recognized' : 'unidentified'} phone • ${reply}`, async () => {
    const route = (quit: number) => read(1, {
      quit,
      visit: ids => ['phone', 'call-back', 'bell'].find(id => ids.includes(id)),
      lean: cs => {
        if (cs.some(c => c.id === 'investigate')) return 'investigate';
        if (cs.some(c => c.id === 'phone')) return early ? 'phone' : 'yes';
        if (cs.some(c => c.id === 'red-wave')) return reply;
      },
    });
    const run = await route(0.2);
    expect(run.problems).toEqual([]);
    expect(run.tale).toEqual((await route(0)).tale);
    expect(run.tale.flags).toEqual(expect.arrayContaining(['called-marcus', 'marcus', 'phone-returned', reply]));
    expect(run.lines.filter(l => l.includes('whoever called it last'))).toHaveLength(1);
    expect(run.lines.some(l => l.includes('you can put your hand down'))).toBe(reply === 'red-wave');
    expect(run.lines.some(l => l.includes('Play it again'))).toBe(reply === 'say-it');
    expect(storyItems(run.tale).some(x => x.icon === 'phone')).toBe(false);
  });
}

for (const recognized of [false, true]) {
  test(`skip Lost Property • give back only an identified phone • ${recognized}`, async () => {
    const route = (quit: number) => read(1, {
      quit,
      lean: cs => {
        if (cs.some(c => c.id === 'phone')) return recognized ? 'phone' : 'yes';
        if (cs.some(c => c.id === 'pass-window')) return 'pass-window';
      },
    });
    const run = await route(0.2);
    expect(run.problems).toEqual([]);
    expect(run.tale).toEqual((await route(0)).tale);
    expect(run.tale.flags).toContain('phone');
    expect(run.tale.flags).not.toContain('called-marcus');
    expect(run.tale.flags.includes('phone-returned')).toBe(recognized);
    expect(run.lines.filter(line => line.includes('Her thumb goes straight to the chip'))).toHaveLength(recognized ? 1 : 0);
    expect(run.lines.some(line => line.includes('you can put your hand down'))).toBe(false);
    expect(storyItems(run.tale).some(x => x.icon === 'phone')).toBe(!recognized);
  });
}
