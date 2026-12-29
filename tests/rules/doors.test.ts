import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { World, newTale } from '../../src/story/world';
import { doorNotes, doorShots, willing } from '../../src/story/doors';
import { hands } from '../../src/story/finale';

function train() {
  const w = new World(newTale(PREMADES[0]!));
  for (const m of ['grukka', 'brannoch', 'ilyrene'] as const) { w.join(m); w.regard(m, 3); }
  w.flag('night-mail');
  return w;
}

test('what you know about the doors appears only after you hear it', () => {
  const w = train();
  expect(doorNotes(w)).toEqual([]);
  w.flag('hands');
  expect(doorNotes(w).join(' ')).toMatch(/4.*Rita/);
  expect(hands(w)).toBe(4);
  w.flag('grukka-waits'); w.flag('bridge-lied'); w.part('ilyrene', 'gone');
  expect(hands(w)).toBe(1);
  expect(willing(w).map(m => m.name)).toEqual(['Rita Bell']);
  expect(doorNotes(w).join(' ')).not.toMatch(/Grukka|Brannoch|Ilyrene/);
});

test('the door notes distinguish a friend waiting in camp, a lost offer and a full car', () => {
  const w = train();
  w.join('fizzwick'); w.flag('song'); w.flag('vell-relief');
  expect(doorNotes(w).join(' ')).toMatch(/Bring Fizzwick/);
  expect(doorNotes(w).join(' ')).toContain('Vell');
  w.muster(['fizzwick']);
  expect(doorNotes(w).join(' ')).toMatch(/Fizzwick is here/);
  w.bury('vell'); w.part('fizzwick', 'gone');
  expect(doorNotes(w)).toEqual([]);
  w.flag('hands'); w.flag('seats'); w.board(30);
  expect(doorNotes(w).join(' ')).toContain('only your seat');
  expect(doorNotes(w).join(' ')).not.toMatch(/Rita|Fizzwick|Vell/);
});

test('Rita can forward a hand only with a live line, enough help and an empty seat', () => {
  const w = train();
  w.flag('hands');
  const know = () => doorNotes(w).join(' ').includes('last car');
  expect(know()).toBe(false);
  w.flag('minute-returned');
  expect(know()).toBe(true);
  w.unflag('night-mail');
  w.flag('street-peace');
  expect(know()).toBe(false);
  w.flag('night-mail');
  w.unflag('street-peace');
  w.part('grukka', 'gone');
  expect(know()).toBe(false);
  w.flag('street-peace');
  w.board(18);
  expect(know()).toBe(false);
});

test('Jules is the fourth person on the door only if she offered and the platform stayed safe', () => {
  const w = new World(newTale(PREMADES[0]!));
  for (const flag of ['riders-saved', 'denise-trusts', 'night-mail', 'hands', 'red-sneaker']) w.flag(flag);
  expect(hands(w)).toBe(3);
  w.flag('jules-door');
  expect(hands(w)).toBe(4);
  expect(doorNotes(w).join(' ')).toContain('Jules');
  w.flag('platform-blood');
  expect(hands(w)).toBe(3);
});

test('the camera follows every helping hand, including Carol, without a wall of names', () => {
  const w = train();
  for (const m of ['maren', 'pip', 'fizzwick'] as const) { w.join(m); w.regard(m, 3); }
  const flags = ['denise-trusts', 'riders-saved', 'jules-door', 'violet-door', 'street-peace', 'alighted', 'radio-air'];
  for (let mask = 0; mask < 128; mask++) {
    flags.forEach((f, i) => mask & (1 << i) ? w.flag(f) : w.unflag(f));
    const pages = doorShots(w);
    const ids = pages.flatMap(p => p.ids);
    expect(ids.filter(id => id !== 'extra-carol')).toEqual([w.you.id, ...willing(w).map(p => p.id)]);
    expect(pages.some(p => p.ids.includes('extra-carol') && p.line.includes('Hob Arden'))).toBe(w.has('street-peace'));
    for (const page of pages) {
      expect(page.line.length).toBeLessThanOrEqual(128);
      expect(page.line).not.toMatch(/Then (An|The) /);
    }
  }
});
