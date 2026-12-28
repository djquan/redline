import { h } from './dom';
import { canFill, fill } from './phone';

interface TitleActions { intermission: boolean; fight: string | null; resume: () => void; chapter: string | null; endings: number; cards: number; letters: () => void; story: (fresh: boolean) => void; sandbox: () => void; line: string; ride: () => void; together: () => void; party: () => void; settings: () => void; credits: () => void; notes: () => void }

export function title(a: TitleActions): HTMLElement {
  const stop = (label: string, note: string, go: () => void) => h('li', {}, h('button', { onclick: go }, h('b', {}, label), h('span', {}, note)));
  return h('section', { class: 'screen title' },
    h('h1', {}, h('span', {}, 'Red'), h('span', {}, 'Line')), h('div', { class: 'row corner' }, (a.endings > 0 || a.cards > 0) && h('button', { class: 'mail', onclick: a.letters }, 'Dead Letters'), h('button', { class: 'jot', onclick: a.notes }, 'Notes'), canFill() && h('button', { onclick: () => void fill() }, 'Full screen')),
    h('ul', { class: 'route' },
      a.fight ? stop('Back to the fight', a.fight, a.resume) : null,
      a.chapter ? stop('Continue', a.intermission ? 'Act II · The Other Lines' : a.chapter, () => a.story(false)) : null,
      stop(a.chapter && !a.intermission ? 'Start over' : 'Begin the story', a.cards ? `Act I endings: ${a.endings} · Postcards: ${a.cards}` : a.endings ? `Endings seen: ${a.endings}` : 'A bell is ringing with no rope on it', () => a.story(true)),
      stop('Last Train', a.line, a.ride), stop('Play together', 'A friend plays half the party', a.together),
      stop('Sandbox', 'Pick a place, pick a fight', a.sandbox), stop('Party', 'Four heroes, yours to build', a.party), stop('Settings', 'Difficulty, speed, sound', a.settings), stop('Credits', 'Rules, models, licenses', a.credits)));
}
