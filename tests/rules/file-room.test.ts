import { expect, test } from 'vitest';
import { fresh, importSave } from '../../src/game/saved';
import { BOONS, FINDS } from '../../src/rules/boons';
import { PREMADES } from '../../src/rules/premades';
import { CLAIMS, trace } from '../../src/story/network-notes';
import { unclaimed } from '../../src/story/relief-fund';
import { ENDINGS } from '../../src/story/finale';
import { equip, gear, storyItems, validPack } from '../../src/story/pack';
import { newTale, World } from '../../src/story/world';
import { read } from './reader';

const start = () => new World(newTale({ ...PREMADES[0]!, id: 'you' }));

test('each original ending has a different object and leaves its own outcome intact', () => {
  const traces = new Set<string>();
  for (const [key, item] of Object.entries(CLAIMS)) {
    const w = start();
    w.end(key);
    w.flag('kept-trace');
    expect(storyItems(w.tale)).toContainEqual({ icon: 'note', name: item.name, text: item.note });
    expect(trace(key)).toEqual({ ...item, trainKeepsake: key });
    traces.add(item.name);
    expect(w.tale.ending).toBe(key);
  }
  for (const missing of [null, 'earlier-save', 'constructor']) expect(trace(missing)).toEqual({ ...CLAIMS.open, trainKeepsake: 'open' });
  expect(traces.size).toBe(Object.keys(ENDINGS).length);
});

test('three different stamped offers survive reloading, exclude returns, and vary with the journey', () => {
  const choices = new Set<string>();
  for (const ending of Object.keys(ENDINGS)) {
    const w = start();
    w.end(ending);
    w.flag('punch-green');
    const [first, second] = unclaimed(w);
    w.flag('returned-' + first!.id);
    w.openChest(second);
    const stock = unclaimed(w);
    expect(new Set(stock.map(f => f.id)).size).toBe(3);
    expect(new Set(stock.map(f => f.stamp)).size).toBe(3);
    expect(stock.every(f => f.stamp && f.id !== first!.id && f.id !== second!.id && BOONS[f.id]!.fits(gear(w.tale, w.you).c))).toBe(true);
    const save = fresh();
    save.tale = w.tale;
    save.trail.tale = structuredClone(w.tale);
    const copy = importSave(JSON.stringify(save));
    expect(unclaimed(new World(copy.tale!))).toEqual(stock);
    choices.add(stock.map(f => f.id).join(' '));
    w.openChest(stock[0]);
    equip(w.tale, w.you, stock[0]!.id);
    expect(gear(w.tale, w.you).stamps[stock[0]!.id]).toBe(stock[0]!.stamp);
    expect(validPack(w.tale)).toBe(true);
  }
  expect(choices.size).toBeGreaterThan(4);
  const w = start();
  for (const id of FINDS) w.flag('returned-' + id);
  expect(unclaimed(w)).toEqual([]);
});

test('the file room gives a single parcel even if interrupted, and teaches a new pupil', async () => {
  const trip = await read(427, { fullCampaign: true, through: 'file-room', quit: 0.19,
    visit: ids => ['past', 'fund', 'index'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('press-stopped') ? (cs.find(c => c.id.startsWith('parcel-'))?.id ??
      ['take-parcel', 'return-claim', 'help', 'her-choice'].find(id => cs.some(c => c.id === id))) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.level).toBe(9);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['post-help', 'claimed-parcel', 'driver-lesson', 'pupil-her-choice']));
  expect(trip.tale.pack?.filter(f => f.source === 'Lost Property')).toHaveLength(1);
  expect(storyItems(trip.tale).find(x => x.name === 'Roll of Room Nine')?.text).toContain('teach an adult');
  expect(storyItems(trip.tale).some(x => x.name === 'Sutter’s key')).toBe(false);
});

test.each([
  ['fighter', 'inside of the bend'], ['rogue', 'both feet off the floor'], ['ranger', 'little brass bell'],
  ['courier', 'already going the other way'], ['wizard', 'crease through the river'],
  ['bard', 'whistle still ringing in the glass'], ['cleric', 'return half'],
])('a %s gets a lesson from one of the children while the crew gathers', async (cls, clue) => {
  const trip = await read(137, { cls, fullCampaign: true, through: 'file-room', quit: 0.12 });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.level).toBe(9);
  expect(trip.lines.some(line => line.includes(clue)), clue).toBe(true);
});

test('following the W index still lets you find the printer’s fee and question Salt on replay', async () => {
  const trip = await read(427, { fullCampaign: true, through: 'mile-zero', quit: 0.16,
    visit: ids => ['index', 'printer-fee'].find(id => ids.includes(id)),
    lean: (choices, w) => w.has('paid-omission') ? choices.find(c => c.id === 'receipt')?.id : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['index-read', 'found-clause', 'paid-omission', 'salt-debt']));
  expect(storyItems(trip.tale).find(i => i.name === 'Drawer 148')?.text).toContain('borrowed');
});

test.each([
  ['print-bell', 'disconnected', 'test the bell'],
  ['print-bike', 'bicycle', 'run backwards'],
])('the sixth silver can buy %s after Salt faces Mila’s mother', async (notice, proof, answer) => {
  const trip = await read(427, { fullCampaign: true, through: 'home-service', quit: 0.14,
    visit: ids => ['index', 'printer-fee', 'tell-mum', 'sixth-silver'].find(id => ids.includes(id)),
    lean: (choices, w) => w.has('paid-omission') ? ['receipt', 'salt-class', notice].find(id => choices.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['salt-debt', 'salt-witness', 'told-mum', notice]));
  const receipt = storyItems(trip.tale).find(i => i.name === 'Drawer 148')!;
  expect(receipt.text).toContain(proof);
  expect(receipt.text).not.toContain('still owes');
  expect(trip.lines.filter(line => line.includes(answer))).toHaveLength(1);
});

test.each([
  ['receipt', 'salt-cabin', 'salt-debt'],
  ['who-signed', 'salt-class', 'salt-witness'],
])('the printer cannot approach the party with only %s and %s', async (question, verdict, flag) => {
  const offered = new Set<string>();
  const trip = await read(427, { fullCampaign: true, through: 'first-station',
    visit: ids => {
      for (const id of ids) offered.add(id);
      return ['index', 'printer-fee', 'tell-mum', 'six'].find(id => ids.includes(id));
    },
    lean: (choices, w) => w.has('paid-omission') ? [question, verdict].find(id => choices.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['paid-omission', 'told-mum', 'bells-home', verdict, flag]));
  expect(offered.has('sixth-silver')).toBe(false);
});
