import type { Timeline } from '../game/timeline';
import type { Tally } from '../game/tally';
import type { Look } from '../rules/look';
import { face, h } from './dom';

export interface Row { look: Look; name: string; tally: Tally; note?: string }

/** Who did what, one hero to a line. */
export function ledger(over: string, rows: Row[], fight: Timeline) {
  const table = h('table', { 'aria-label': 'Party totals · ' + over },
    h('thead', {}, h('tr', {},
      h('th', { scope: 'col', 'aria-label': 'Hero' }, over),
      ['Damage', 'Foes dropped', 'Healed'].map(x => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, rows.map(({ look, name, tally, note }) => h('tr', {},
      h('th', { scope: 'row' }, h('div', {}, face(look), h('span', {}, name, note && h('small', {}, note)))),
      h('td', {}, tally.damage), h('td', {}, tally.downs), h('td', {}, tally.healing)))));
  return h('div', { class: 'scorecard' }, table, breakdown(fight));
}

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
  const details = h('details', { class: 'fight-report' },
    h('summary', {}, 'Last fight · ', lost ? `${lost} HP lost` : 'No HP lost'),
    h('div', {},
      [...losses].sort((a, b) => b[1] - a[1]).map(([source, n]) => {
        const look = report.attackers.get(source);
        return h('div', { class: 'loss', style: `--share:${100 * n / lost}%` }, look && face(look), h('span', {}, source), h('b', {}, n + ' HP'));
      }),
      healed > 0 && h('p', {}, `Your side recovered ${healed} HP during the fight.`),
      strikes > 0 && h('p', {}, `Strikes landed · ${hits} of ${strikes}`),
      name && dealt > 0 && h('p', {}, leader === dealt ? `All ${dealt} damage went to ${name}.`
        : `Your side dealt ${dealt} damage, including ${leader} to ${name}.`),
      tip && h('p', { class: 'try' }, tip)));
  details.addEventListener('toggle', () => {
    if (details.open) details.scrollIntoView({ block: 'nearest' });
  });
  return details;
}
