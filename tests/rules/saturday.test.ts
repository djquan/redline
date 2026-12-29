import { expect, test } from 'vitest';
import { MATES, firstName } from '../../src/story/companions';
import { storyItems } from '../../src/story/pack';
import { World } from '../../src/story/world';
import { read } from './reader';

function supper(seed: number, quit: number, keep: boolean) {
  return read(seed, {
    fullCampaign: true, through: 'saturday', quit,
    visit: ids => [
      ...MATES, 'coals', ...(keep ? ['knob', 'rope', 'mirror'] : ['lesson']), 'embers', 'guest-list',
    ].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('market-hearing')
      ? cs.find(c => c.id.startsWith('carry-') || c.id.startsWith('early-'))?.id ??
        ['supper-toast', 'bring-recipe', 'bring-flame'].find(id => cs.some(c => c.id === id))
      : undefined,
  });
}

test.each([1, 2, 3, 8, 21, 52, 66, 111, 212, 281])('the friends and their dishes survive reloads · %i', async seed => {
  const keep = seed % 2 === 1;
  const a = await supper(seed, 0, keep), b = await supper(seed, 0.18, keep);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(a.tale).toEqual(b.tale);
  const w = new World(a.tale);
  expect(w.has('birthday-list')).toBe(true);
  expect(w.has('bring-flame') || w.has('bring-recipe')).toBe(true);
  const note = storyItems(w.tale).find(x => x.name === 'Em’s guest list')!;
  expect(note.text).toContain('Em brings cake.');
  expect(note.picture).toBe(w.has('em-signed') ? 'charcoal' : undefined);
  expect(note.text.includes('backwards')).toBe(w.has('em-signed'));
  for (const m of MATES) {
    expect(w.has('supper-' + m)).toBe(w.ours(m));
    expect(note.text.includes(firstName(m) + ' brings')).toBe(w.ours(m));
    expect(w.has('early-' + m)).toBe(m === w.sweetheart);
    expect(w.has('settled-' + m)).toBe(w.ours(m) && w.has('carry-' + m) && !w.has('delivered-' + m));
  }
  expect(w.has('supper-toast')).toBe(MATES.some(m => w.bond(m).standing === 'dead'));
});
