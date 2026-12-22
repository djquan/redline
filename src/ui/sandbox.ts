import { MONSTERS, THREATS, type Threat, budgetFor, rollEncounter, threatOf, xpValue } from '../rules/data/monsters';
import { GOALS, type GoalKind, arrange } from '../rules/goals';
import { spawnMonster } from '../rules/monster';
import { SCENES, type TimeOfDay } from '../world/scenes';
import { face, h } from './dom';
import { titleCase } from './sheet';

export interface Setup { scene: string; time: TimeOfDay; foes: string[]; goal: GoalKind }
interface SandboxActions { back: () => void; party: () => void; fight: (s: Setup) => void; wander: (s: Setup) => void }

const MOST_FOES = 10;

export function sandbox(start: Setup, size: number, a: SandboxActions): HTMLElement {
  const s = structuredClone(start), root = h('section', { class: 'screen sandbox' });
  const worldOf = (id: string) => SCENES[id]!.world;
  const change = (f: () => void) => { const spots = ['.menagerie', '.places'].map((q) => [q, root.querySelector(q)] as const).map(([q, x]) => [q, x?.scrollTop ?? 0, x?.scrollLeft ?? 0] as const); f(); draw(); for (const [q, top, left] of spots) root.querySelector(q)?.scrollTo(left, top); };
  const roll = (threat: Threat) => { const world = worldOf(s.scene); s.foes = rollEncounter(Object.values(MONSTERS).filter((m) => world === 'rift' || m.world === 'both' || m.world === world), threat, size, 1, Math.random); };

  const draw = () => {
    const xp = s.foes.reduce((t, id) => t + xpValue(MONSTERS[id]!.level, 1), 0), threat = threatOf(xp, size), most = budgetFor('extreme', size);
    const tally = new Map<string, number>();
    for (const id of s.foes) tally.set(id, (tally.get(id) ?? 0) + 1);
    root.replaceChildren(
      h('header', { class: 'head' }, h('h1', {}, 'Sandbox'), h('div', { class: 'row' }, h('button', { 'data-back': true, onclick: a.back }, 'Main menu'), h('button', { onclick: a.party }, 'Party'), h('button', { disabled: !size, onclick: () => a.wander(s) }, 'Walk around'), h('button', { class: 'primary', disabled: !s.foes.length || !size, onclick: () => a.fight(s) }, 'Fight'))),
      h('div', { class: 'places' }, Object.values(SCENES).map((x) => h('button', { class: `place${x.id === s.scene ? ' on' : ''}`, 'data-scene': x.id, 'aria-pressed': x.id === s.scene, onclick: () => change(() => { if (SCENES[s.scene]!.times.length === 1 || !x.times.includes(s.time)) s.time = x.times[0]!; s.scene = x.id; }) }, h('img', { src: `scenes/${x.id}.webp`, alt: '' }), h('b', {}, x.name), h('span', {}, x.place)))),
      h('div', { class: 'about' }, h('p', {}, SCENES[s.scene]!.blurb), SCENES[s.scene]!.times.length > 1 && h('div', { class: 'chips' }, SCENES[s.scene]!.times.map((t) => h('button', { class: t === s.time ? 'on' : '', 'aria-pressed': t === s.time, onclick: () => change(() => { s.time = t; }) }, titleCase(t))))),
      h('div', { class: 'builder' },
        h('section', {}, h('h3', {}, 'Who’s waiting'), h('div', { class: 'threat', 'data-threat': threat }, h('b', {}, s.foes.length ? titleCase(threat) : 'Nobody'), h('span', {}, `${xp} XP for a party of ${size}`), h('div', { class: 'meter' }, h('i', { style: `width:${Math.min(100, (xp / most) * 100)}%` }), THREATS.map((t) => h('u', { style: `left:${(budgetFor(t, size) / most) * 100}%`, title: titleCase(t) })))),
          h('ul', { class: 'foes' }, [...tally].map(([id, n]) => h('li', {}, face(spawnMonster(id, 0).look), h('span', {}, MONSTERS[id]!.name, n > 1 ? h('em', {}, ` ×${n}`) : null), h('button', { 'aria-label': `Remove ${MONSTERS[id]!.name}`, onclick: () => change(() => { s.foes.splice(s.foes.indexOf(id), 1); }) }, '−')))),
          h('h3', {}, 'Roll a fight'), h('div', { class: 'chips' }, THREATS.map((t) => h('button', { 'data-roll': t, onclick: () => change(() => roll(t)) }, titleCase(t)))),
          h('h3', {}, 'How it’s won', h('small', {}, s.goal === 'leader' && s.foes.length ? `The fight ends when the ${MONSTERS[arrange(s.foes, 'leader').foes[0]!.id]!.name} falls.` : GOALS[s.goal].about)), h('div', { class: 'chips' }, (Object.keys(GOALS) as GoalKind[]).map((g) => h('button', { 'data-goal': g, class: g === s.goal ? 'on' : '', 'aria-pressed': g === s.goal, onclick: () => change(() => { s.goal = g; }) }, GOALS[g].name)))),
        h('section', {}, h('h3', {}, 'Add a foe', h('small', {}, `Up to ${MOST_FOES}`)), h('div', { class: 'menagerie' }, Object.values(MONSTERS).sort((x, y) => x.level - y.level).map((m) => h('button', { class: 'critter', 'data-foe': m.id, disabled: s.foes.length >= MOST_FOES, onclick: () => change(() => { s.foes.push(m.id); }) }, face(spawnMonster(m.id, 0).look), h('b', {}, m.name, h('em', {}, `Level ${m.level < 0 ? `−${-m.level}` : m.level}, ${m.role}`)), h('span', {}, m.desc)))))));
  };
  draw();
  requestAnimationFrame(() => root.querySelector('.place.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }));
  return root;
}
