import { expect, test } from 'vitest';
import { NICO, MILA } from '../../src/story/recess';
import { MISS_KEENE } from '../../src/story/school';
import { schoolBack } from '../../src/story/photograph';
import { ballPhotoBack, ballPlayers, BIRD, classPhoto } from '../../src/story/birthday-photo';
import { storyItems } from '../../src/story/pack';
import { World } from '../../src/story/world';
import { read } from './reader';

async function party(seed: number, order: string[], luck: number, quit = 0) {
  return read(seed, { fullCampaign: true, through: 'birthday', quit, luck,
    visit: ids => ['party-photo', 'party-field', 'party-bag', 'party-rings', 'party-cake'].find(id => ids.includes(id)),
    lean: (cs, w) => {
      if (!w.has('two-invites')) return;
      if (order.includes('retry-2') && w.has('wide-ring') && cs.some(c => c.id === 'peg-2')) return 'peg-2';
      return order.find(id => cs.some(c => c.id === id));
    } });
}

test.each([
  { picks: ['peg-1', 'peg-3'], luck: 0, score: 1, prize: 'ada' },
  { picks: ['peg-3', 'peg-2'], luck: 0, score: 0, prize: 'ada' },
  { picks: ['peg-3', 'retry-2'], luck: 0, score: 2, prize: 'ada' },
  { picks: ['peg-1', 'peg-2'], luck: 1, score: 3, prize: 'shared' },
  { picks: ['peg-3', 'peg-1'], luck: 1, score: 4, prize: 'won' },
  { picks: ['peg-2', 'peg-3'], luck: 0, score: 5, prize: 'won' },
])('two throws for $score points · $prize', async ({ picks, luck, score, prize }) => {
  const order = ['sit-ten', 'em-right', ...picks, 'cake-sound'];
  const a = await party(52, order, luck), b = await party(52, order, luck, 0.19);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(a.tale).toEqual(b.tale);
  expect(a.tale.flags).toEqual(expect.arrayContaining(['ball-photo', 'em-right', 'party-nico', 'party-sylvie', 'nine-today', 'sit-ten', 'cake-sound', 'rings-' + score, prize + '-ribbon']));
  expect(a.fights.some(f => f.chapter === 'birthday')).toBe(false);
});

test.each(['em-left', 'em-right'])('a birthday picture identifies both of you · %s', async side => {
  const { tale, problems } = await party(81, [side], 1, 0.12);
  expect(problems).toEqual([]);
  const w = new World(tale), back = ballPhotoBack(w);
  const names = [w.you.name, 'Ada Bell', 'Birdie Bell', 'Em'];
  expect(back.names).toEqual(side === 'em-left' ? names.reverse() : names);
  expect(back.ink?.message).toContain(side.slice(3));
  const people = ballPlayers(w);
  expect(people.find(c => c.name === 'Em')!.look.features).toContain('red-scarf');
  expect(people.find(c => c.name === 'Birdie Bell')!.look.features).not.toContain('driver-jacket');
  const pictures = storyItems(tale);
  expect(pictures.filter(p => p.picture === 'birthday')).toHaveLength(1);
  expect(pictures.filter(p => p.picture === 'street').every(p => p.name === 'M Street register')).toBe(true);
  expect(pictures.find(p => p.name === 'The list from Low Fell')?.picture).toBeUndefined();
});

test.each(['fetch-roll', 'fetch-bluff', 'fetch-pear'])('a second throw for Shoe · %s', async pick => {
  const visit = (quit: number) => read(281, { fullCampaign: true, through: 'birthday', quit,
    visit: ids => ['machine', 'tray', 'river-phone', 'stall', 'inspect-green', 'party-field', 'party-fetch', 'party-cake'].find(id => ids.includes(id)),
    lean: cs => ['pipe-green', 'ball-field', pick, 'print', 'salt-class', 'out-pear', 'pears', 'help-stop', 'spill']
      .find(id => cs.some(c => c.id === id)) });
  const a = await visit(0);
  expect(a.problems).toEqual([]);
  expect(a.tale.flags).toEqual(expect.arrayContaining(['shoe-home', 'tree-ball', 'party-nico', pick, 'nine-today']));
  expect(a.tale.flags.filter(id => id.startsWith('fetch-'))).toEqual([pick]);
  expect(a.tale.flags).not.toContain('class-photo');
  expect((await visit(0.13)).tale).toEqual(a.tale);
});

test('all thirty drivers fit in the print, even if nobody writes to the next pupil', async () => {
  const { tale } = await party(52, ['sit-ten', 'em-right', 'peg-1', 'peg-3', 'cake-sound'], 1);
  const roll = classPhoto();
  expect(roll).toHaveLength(31);
  expect(roll.filter(look => look.scale >= 1)).toEqual([MISS_KEENE.look]);
  expect(roll.slice(-10)).toEqual(expect.arrayContaining([MILA.look, BIRD.look, NICO.look]));
  expect(roll[25]).toEqual(NICO.look);
  expect(storyItems(tale).filter(item => item.picture === 'school')[0]?.text).toContain('stand next to me');
  expect(tale.flags).not.toContain('monday-note');
});

test.each(['lunch', 'game', 'sign'])('Room Nine leaves a place for Monday · %s', async tip => {
  const visit = (quit: number) => read(1, { fullCampaign: true, through: 'birthday', quit,
    visit: ids => ['party-field', 'party-monday', 'party-cake'].find(id => ids.includes(id)),
    lean: cs => ['sit-ten', 'monday-' + tip].find(id => cs.some(c => c.id === id)) });
  const a = await visit(0);
  expect(a.problems).toEqual([]);
  expect(a.tale.flags).toEqual(expect.arrayContaining(['party-nico', 'class-photo', 'monday-' + tip, 'nine-today']));
  expect(a.tale.flags).not.toContain('shoe-home');
  const note = schoolBack(a.tale);
  expect(note.symbol).toBe(tip === 'sign' ? 'nest' : undefined);
  expect(note.lines[0]).toContain(tip === 'lunch' ? 'fish tank' : tip === 'game' ? 'chalk squares' : 'door');
  const prints = storyItems(a.tale).filter(item => item.picture === 'school');
  expect(prints).toHaveLength(1);
  expect(prints[0]!.text).toContain(note.lines.join(' '));
  expect((await visit(0.18)).tale).toEqual(a.tale);
});
