import type { Timeline } from '../game/timeline';
import type { Tally } from '../game/tally';
import type { Look } from '../rules/look';
import { face, h } from './dom';

export interface Row { look: Look; name: string; tally: Tally; note?: string }

/** Who did what, one hero to a line. */
export const ledger = (over: string, rows: Row[], fight: Timeline) => h('div', { class: 'scorecard' }, h('p', { class: 'sub' }, over), h('table', {}, h('thead', {}, h('tr', {}, ['', 'Damage', 'Foes dropped', 'Healed'].map((x) => h('th', {}, x)))),
  h('tbody', {}, rows.map(({ look, name, tally, note }) => h('tr', {}, h('th', {}, face(look), h('span', {}, name, note && h('small', {}, note))), h('td', {}, tally.damage), h('td', {}, tally.downs), h('td', {}, tally.healing))))), breakdown(fight));

function breakdown({ e, report }: Timeline) {
  const { lost, healed, strikes, hits, dealt, leader, losses } = report;
  if (!lost && !healed && !dealt && !strikes) return null;
  const name = e.goal.kind === 'leader' && e.get(e.goal.id).name.replace(/^The /, 'the ');
  const tip = e.winner !== 'foe' ? null
    : e.retiringDriver ? 'A way out together. Stand beside the driver when the train is due. Give the card under Gear for two actions.'
    : losses.has('The express') ? 'Select Train due for a way off the tracks. Once clear, check again for a friend you can pull out.'
    : name && dealt > leader ? `Next time, try going straight for ${name}. The fight ends when the leader falls.`
    : losses.has('Burning oil') ? 'Move off the flames. Use Pull Clear under Move to get a nearby friend out.'
    : null;
  return h('details', { class: 'fight-report' },
    h('summary', {}, 'Last fight · ', lost ? `${lost} HP lost` : 'No HP lost'),
    h('div', {},
      [...losses].sort((a, b) => b[1] - a[1]).map(([source, n]) =>
        h('div', { class: 'loss', style: `--share:${100 * n / lost}%` }, h('span', {}, source), h('b', {}, n + ' HP'))),
      healed > 0 && h('p', {}, `Your side recovered ${healed} HP during the fight.`),
      strikes > 0 && h('p', {}, `Strikes landed · ${hits} of ${strikes}`),
      name && dealt > 0 && h('p', {}, leader === dealt ? `All ${dealt} damage went to ${name}.`
        : `Your side dealt ${dealt} damage, including ${leader} to ${name}.`),
      tip && h('p', { class: 'try' }, tip)));
}
