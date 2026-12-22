import type { Tally } from '../game/tally';
import type { Look } from '../rules/look';
import { face, h } from './dom';

export interface Row { look: Look; name: string; tally: Tally; note?: string }

/** Who did what, one hero to a line. */
export const ledger = (over: string, rows: Row[]) => h('div', { class: 'scorecard' }, h('p', { class: 'sub' }, over), h('table', {}, h('thead', {}, h('tr', {}, ['', 'Damage', 'Foes dropped', 'Healed'].map((x) => h('th', {}, x)))),
  h('tbody', {}, rows.map(({ look, name, tally, note }) => h('tr', {}, h('th', {}, face(look), h('span', {}, name, note && h('small', {}, note))), h('td', {}, tally.damage), h('td', {}, tally.downs), h('td', {}, tally.healing))))));
