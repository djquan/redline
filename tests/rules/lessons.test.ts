import { expect, test } from 'vitest';
import { Timeline } from '../../src/game/timeline';
import { fresh, importSave } from '../../src/game/saved';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { PREMADES } from '../../src/rules/premades';
import { SIGNATURES } from '../../src/rules/signatures';
import { MATES, World, newTale } from '../../src/story/world';
import { act, arena, foe, hero } from './harness';

const lead = { ...PREMADES[0]!, id: 'you' };
function camp() {
  const w = new World(newTale(lead));
  for (const m of MATES) w.join(m);
  return w;
}

test('only a trusted friend staying at camp can give a lesson, and only one at a time', () => {
  const w = camp();
  w.muster(['maren'], 'pip');
  expect(w.teacher).toBeUndefined();
  w.regard('pip', 3);
  w.regard('maren', 3);
  w.muster(['maren'], 'maren');
  expect(w.teacher).toBeUndefined();
  w.muster(['maren'], 'pip');
  expect(w.teacher).toBe('pip');
  w.muster(['pip'], 'maren');
  expect(w.teacher).toBe('maren');
  w.muster(['maren']);
  expect(w.teacher).toBeUndefined();
  w.muster([]);
  expect(w.teacher).toBeUndefined();
});

test.each(['dead', 'gone', 'doubts'] as const)('a lesson ends when the teacher is %s', reason => {
  const w = camp();
  w.regard('pip', 3);
  w.muster(['brannoch'], 'pip');
  expect(w.teacher).toBe('pip');
  if (reason === 'doubts') w.regard('pip', -1);
  else w.part('pip', reason);
  expect(w.teacher).toBeUndefined();
  w.regard('pip', 1);
  expect(w.teacher).toBeUndefined();
});

test.each(MATES)('the hero can use the lesson from %s once for one action, including on a replay', m => {
  const t = new Timeline({
    scene: 'mall', time: 'day', seed: 57,
    party: [{ build: lead, at: { x: 4, y: 5 }, teacher: m }, { build: PREMADES[1]!, at: { x: 3, y: 5 } }],
    foes: [{ id: 'giant-rat', at: { x: 6, y: 5 } }],
  });
  const restored = Timeline.resume(t.save());
  const you = restored.heroes[0]!;
  const a = actionsFor(restored.e, you).find(x => x.id === 'signature');
  expect(a?.name).toBe(SIGNATURES[m]!.name);
  expect(a?.cost).toBe(1);
  const student = Object.assign(hero('maren'), { id: 'you', teacher: m });
  const friend = hero('pip'), wolf = foe('wolf');
  const e = arena([[student, 5, 5], [friend, 6, 5], [wolf, 7, 5]]);
  expect(() => decide(e, student)).not.toThrow();
  const hostile = m === 'ilyrene' || m === 'grukka';
  const { events } = act(e, student, 'signature', m === 'maren' ? {} : { creatures: [hostile ? wolf.id : friend.id] });
  if (m !== 'pip') {
    const move = { maren: 'gate', grukka: 'cornered', brannoch: 'cups', fizzwick: 'encore', ilyrene: 'foretold' }[m];
    const targets = hostile ? [wolf.id] : m === 'maren' || m === 'brannoch' ? [student.id, friend.id] : [friend.id];
    expect(events).toContainEqual({ t: 'signature', id: student.id, move, targets });
  }
  expect(actionsFor(e, student).find(x => x.id === 'signature')?.blocked).toBe('Used this fight');
});

test('the journal keeps the lesson across an import and rejects a teacher who is also travelling', () => {
  const w = camp();
  w.regard('pip', 4);
  w.muster(['brannoch'], 'pip');
  const save = { ...fresh(), tale: w.tale, chapter: 'siding', trail: { tale: w.tale, entries: [{ k: 'muster', who: ['brannoch'], teacher: 'pip' }], luck: [] } };
  const read = () => importSave(JSON.stringify(save));
  expect(new World(read().tale!).teacher).toBe('pip');
  expect(read().trail.entries[0]).toEqual(save.trail.entries[0]);
  save.trail.entries[0]!.teacher = 'brannoch';
  expect(read).toThrow();
  save.trail.entries[0]!.teacher = 'nobody';
  expect(read).toThrow();
});
