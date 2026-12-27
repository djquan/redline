import { type Drill, DRILLS, type Marks } from '../game/drills';
import { MONSTERS, THREATS, budgetFor, encounterRoll, threatOf, xpValue } from '../rules/data/monsters';
import { GOALS, type GoalKind, arrange } from '../rules/goals';
import { CHALLENGES, spawnMonster } from '../rules/monster';
import { SCENES, type Scene, type TimeOfDay } from '../world/scenes';
import { face, h } from './dom';
import { titleCase } from './sheet';

export interface Setup { scene: string; time: TimeOfDay; foes: string[]; goal: GoalKind }
interface SandboxActions { practice: (draft: Setup, scroll: SandboxScroll) => void; back: () => void; party: (draft: Setup, scroll: SandboxScroll) => void; fight: (s: Setup) => void; wander: (s: Setup) => void }

const MOST_FOES = 10;

const positions = (root: HTMLElement) => [root, root.querySelector('.menagerie'), root.querySelector('.places')];
const remember = (root: HTMLElement) => positions(root).map((el) => ({ top: el?.scrollTop ?? 0, left: el?.scrollLeft ?? 0 }));
export type SandboxScroll = ReturnType<typeof remember>;

export function sandbox(start: Setup, size: number, a: SandboxActions, scroll?: SandboxScroll): HTMLElement {
  const s = structuredClone(start), root = h('section', { class: 'screen sandbox' });
  const restore = (saved: SandboxScroll) => positions(root).forEach((el, i) => el?.scrollTo(saved[i]));
  const change = (f: () => void) => {
    const saved = remember(root);
    const focused = root.querySelector<HTMLButtonElement>('button:focus-visible');
    f();
    draw();
    restore(saved);
    // A redraw replaces the focused button. Match by identity, since the
    // next button at the same index might remove a different enemy.
    if (!focused) return;
    for (const key of ['scene', 'time', 'remove', 'roll', 'goal']) {
      const value = focused.dataset[key];
      if (!value) continue;
      const next = root.querySelector<HTMLButtonElement>(`[data-${key}="${CSS.escape(value)}"]`);
      if (next) next.focus();
      else review();
      break;
    }
  };

  // New entries in the roster above the list can move a card by a whole
  // row on a phone. Keep both a second tap and keyboard focus on that foe.
  const addFoe = (id: string) => {
    const selector = '[data-foe="' + id + '"]';
    const card = root.querySelector<HTMLButtonElement>(selector)!;
    const top = card.getBoundingClientRect().top;
    const focused = card.matches(':focus-visible');
    change(() => { s.foes.push(id); });
    const next = root.querySelector<HTMLButtonElement>(selector)!;
    root.scrollTop += next.getBoundingClientRect().top - top;
    if (focused) {
      const reviewButton = root.querySelector<HTMLButtonElement>('.foe-heading button')!;
      if (!next.disabled) next.focus({ preventScroll: true });
      else if (reviewButton.offsetWidth) reviewButton.focus();
      else root.querySelector<HTMLButtonElement>('.foes button')?.focus();
    }
  };

  const review = () => {
    const heading = root.querySelector<HTMLElement>('.builder h3')!;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  };

  const browse = (direction: 1 | -1) => {
    const strip = root.querySelector('.places')!;
    const last = strip.scrollWidth - strip.clientWidth;
    const step = strip.clientWidth - strip.firstElementChild!.getBoundingClientRect().width;
    if (direction === 1 && strip.scrollLeft >= last - 1) strip.scrollLeft = 0;
    else if (direction === -1 && strip.scrollLeft < 1) strip.scrollLeft = last;
    else strip.scrollLeft += direction * step;
  };

  const select = (scene: Scene) => {
    change(() => {
      if (SCENES[s.scene]!.times.length === 1 || !scene.times.includes(s.time)) s.time = scene.times[0]!;
      s.scene = scene.id;
    });
    // Keep a tapped sliver of the next photo in view without moving the whole page.
    const strip = root.querySelector('.places')!, chosen = root.querySelector('.place.on')!;
    const bounds = strip.getBoundingClientRect(), card = chosen.getBoundingClientRect();
    if (card.left < bounds.left || card.right > bounds.right) {
      strip.scrollLeft += card.left - bounds.left + (card.width - bounds.width) / 2;
    }
  };

  const draw = () => {
    const xp = s.foes.reduce((t, id) => t + xpValue(MONSTERS[id]!.level, 1), 0), threat = threatOf(xp, size), most = budgetFor('extreme', size);
    const scene = SCENES[s.scene]!, { world } = scene;
    const pool = Object.values(MONSTERS).filter(m => world === 'rift' || m.world === 'both' || m.world === world);
    const tiers = THREATS.map(t => ({ t, roll: encounterRoll(pool, t, size, 1) }));
    const easiest = tiers.find(x => x.roll)?.t;
    const tally = new Map<string, number>();
    for (const id of s.foes) tally.set(id, (tally.get(id) ?? 0) + 1);
    root.replaceChildren(
      h('header', { class: 'head' }, h('div', { class: 'sandbox-title' }, h('h1', {}, 'Sandbox'), h('button', { disabled: !size, onclick: () => a.practice(s, remember(root)) }, 'Practice')), h('div', { class: 'row' }, h('button', { 'data-back': true, onclick: a.back }, 'Main menu'), h('button', { onclick: () => a.party(s, remember(root)) }, 'Party'), h('button', { disabled: !size, onclick: () => a.wander(s) }, 'Walk around'), h('button', { class: 'primary', disabled: !s.foes.length || !size, onclick: () => a.fight(s) }, 'Fight'))),
      h('div', { class: 'location-strip', role: 'group', 'aria-label': 'Locations' },
        h('button', { 'aria-label': 'Previous locations', onclick: () => browse(-1) }, '‹'),
        h('div', { class: 'places' }, Object.values(SCENES).map(x => h('button', {
          class: x.id === s.scene ? 'place on' : 'place', 'data-scene': x.id, 'aria-pressed': x.id === s.scene, onclick: () => select(x),
        }, h('img', { src: `scenes/${x.id}.webp`, alt: '' }), h('b', {}, x.name)))),
        h('button', { 'aria-label': 'More locations', onclick: () => browse(1) }, '›')),
      h('div', { class: 'about' },
        h('div', {}, h('span', { class: 'region' }, scene.place), h('p', {}, scene.blurb)),
        scene.times.length > 1 && h('div', { class: 'chips', role: 'group', 'aria-label': 'Time of day' },
          scene.times.map(t => h('button', { 'data-time': t, class: t === s.time ? 'on' : '', 'aria-pressed': t === s.time, onclick: () => change(() => { s.time = t; }) }, titleCase(t))))),
      h('div', { class: 'builder' },
        h('section', {}, h('h3', { tabIndex: -1 }, 'Who’s waiting'), h('div', { class: 'threat', 'data-threat': threat }, h('b', {}, s.foes.length ? titleCase(threat) : 'Nobody'), h('span', {}, `${xp} XP for a party of ${size}`), h('div', { class: 'meter' }, h('i', { style: `width:${Math.min(100, (xp / most) * 100)}%` }), THREATS.map((t) => h('u', { style: `left:${(budgetFor(t, size) / most) * 100}%`, title: titleCase(t) })))),
          h('ul', { class: 'foes' }, [...tally].map(([id, n]) => h('li', {}, face(spawnMonster(id, 0).look), h('span', {}, MONSTERS[id]!.name, n > 1 ? h('em', {}, ` ×${n}`) : null), h('button', { 'data-remove': id, 'aria-label': `Remove ${MONSTERS[id]!.name}`, onclick: () => change(() => { s.foes.splice(s.foes.indexOf(id), 1); }) }, '−')))),
          h('h3', {}, 'Roll a fight', easiest && tiers.some(x => !x.roll) && h('small', {}, `${titleCase(easiest)} is the easiest fight here. Dimmed tiers have no matching foes for this party.`)),
          h('div', { class: 'chips' }, tiers.map(({ t, roll }) => h('button', { 'data-roll': t, disabled: !roll, onclick: () => roll && change(() => { s.foes = roll(Math.random); }) }, titleCase(t)))),
          h('h3', {}, 'How it’s won', h('small', {}, s.goal === 'leader' && s.foes.length ? `The fight ends when the ${MONSTERS[arrange(s.foes, 'leader').foes[0]!.id]!.name} falls.` : GOALS[s.goal].about)), h('div', { class: 'chips' }, (Object.keys(GOALS) as GoalKind[]).map((g) => h('button', { 'data-goal': g, class: g === s.goal ? 'on' : '', 'aria-pressed': g === s.goal, onclick: () => change(() => { s.goal = g; }) }, GOALS[g].name)))),
        h('section', {},
          h('div', { class: 'foe-heading' },
            h('h3', {}, s.foes.length === MOST_FOES ? 'Roster full' : 'Add a foe',
              h('small', {}, `${s.foes.length} of ${MOST_FOES}`)),
            h('button', { 'aria-label': 'Review foes', 'aria-description': `${s.foes.length} of ${MOST_FOES}`, onclick: review }, `Review ${s.foes.length} of ${MOST_FOES} ↑`)),
          h('div', { class: 'menagerie' }, Object.values(MONSTERS).sort((x, y) => x.level - y.level).map(m =>
            h('button', { class: 'critter', 'data-foe': m.id, disabled: s.foes.length >= MOST_FOES, onclick: () => addFoe(m.id) },
              face(spawnMonster(m.id, 0).look),
              tally.has(m.id) && h('strong', { class: 'foe-count' }, '×' + tally.get(m.id)),
              h('b', {}, m.name, h('em', {}, `Level ${m.level < 0 ? '−' + -m.level : m.level}, ${m.role}`)),
              h('span', {}, m.desc)))))));
  };
  draw();
  requestAnimationFrame(() => scroll ? restore(scroll) : root.querySelector('.place.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
  return root;
}

export function school(marks: Marks, back: () => void, play: (d: Drill) => void): HTMLElement {
  const cleared = Object.values(marks), stars = cleared.filter(m => m.credit).length;
  const progress = (d: Drill) => {
    const mark = marks[d.id];
    return h('span', { class: 'marks' },
      mark && h('b', {}, 'Cleared · ' + CHALLENGES[mark.clear].name),
      mark?.credit && h('b', { class: 'star' }, '★ ' + CHALLENGES[mark.credit].name),
      h('span', {}, (mark?.credit ? '' : 'For a star · ') + d.extra));
  };
  return h('section', { class: 'screen school' },
    h('div', { class: 'syllabus' },
      h('header', { class: 'head' }, h('h1', {}, 'Night School'), h('button', { 'data-back': true, onclick: back }, 'Back to setup')),
      h('p', {}, 'Short fights with your party. Retry with the same positions and dice. Your story and Last Train ride stay safe.'),
      h('div', { class: 'report' }, `${cleared.length} of ${DRILLS.length} cleared`,
        h('span', {}, `★ ${stars} of ${DRILLS.length}`),
        stars === DRILLS.length && h('em', {}, '“Nothing left to teach you. Bring chalk next time. You’re taking the class.”')),
      h('ol', {}, DRILLS.map((d, i) => h('li', {},
        h('button', { 'data-drill': d.id, onclick: () => play(d) },
          h('span', { class: 'drill-art' }, h('img', { src: 'scenes/' + d.scene + '.webp', alt: '' }),
            h('b', {}, '0' + (i + 1), '   /   ', SCENES[d.scene]!.name)),
          h('strong', {}, d.name), h('span', {}, d.brief), h('small', {}, d.tip), progress(d)))))));
}
