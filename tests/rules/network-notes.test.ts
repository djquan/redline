import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { companionFavors, unfinishedFavors } from '../../src/story/network-notes';
import { storyItems } from '../../src/story/pack';
import { MATES, newTale, World } from '../../src/story/world';

test('only accepted favors are listed and completed favors never become missed ones', () => {
  const w = new World(newTale(PREMADES[0]!));
  expect(companionFavors(w.tale)).toEqual([]);
  for (const m of MATES) w.flag('carry-' + m);
  expect(companionFavors(w.tale).filter(f => f.open)).toHaveLength(6);
  w.flag('met-driver');
  w.flag('delivered-pip');
  expect(unfinishedFavors(w.tale, 'find-nico')).toEqual(['maren', 'ilyrene']);
  w.flag('find-nico');
  expect(companionFavors(w.tale).filter(f => f.open).map(f => f.who)).toEqual(['Grukka', 'Fizzwick']);
  expect(storyItems(w.tale).find(x => x.name.endsWith('· Pip'))?.text).toContain('either side');
  expect(storyItems(w.tale).find(x => x.name.endsWith('· Maren'))?.text).toContain('left before');
  w.flag('settled-maren');
  expect(storyItems(w.tale).find(x => x.name.endsWith('· Maren'))?.text).toContain('told Maren');
  expect(w.has('delivered-maren')).toBe(false);
});

test('a rescued passenger is no longer on the list of things to do', () => {
  const w = new World(newTale(PREMADES[0]!));
  w.flag('market-hearing');
  w.flag('city-brake');
  const hearing = () => storyItems(w.tale).find(x => x.name === 'The night hearing')!.text;
  expect(hearing()).toContain('Get the passengers out');
  w.flag('riders-walked');
  expect(hearing()).toContain('passengers walked out');
  expect(hearing()).not.toContain('Get the passengers out');
});
