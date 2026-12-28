import type { Creature } from '../rules/creature';
import type { Encounter } from '../rules/encounter';
import { type Pt, type Walk, same } from '../rules/grid';
import { signalRoute, winchRoute } from '../rules/signals';

export type Arrival = { action: 'light-signal'; at: Pt } | { action: 'push-trolley' | 'take-cable' | 'plug-in' };

export interface ObjectiveRoute {
  legs: Walk[];
  to: Pt;
  cost: number;
  arrival?: Arrival;
  label: string;
  brief: string;
  detail?: string;
  keepDetailOnTouch?: boolean;
}

/** Only Find picks a winch square for you. A tap on the map always aims at that exact tile. */
export function findWinch(e: Encounter, c: Creature): ObjectiveRoute | undefined {
  const route = winchRoute(e, c);
  if (!route) return;
  return { ...route, label: route.ready ? 'Move to winch' : 'Move toward winch',
    brief: route.ready ? e.pulls ? 'Hold to win at round end' : 'Pull at round end' : 'Keep going next turn' };
}

/** The price and the button both describe only what will happen this turn. */
export function objectiveRoute(e: Encounter, c: Creature, at: Pt): ObjectiveRoute | undefined {
  if (e.relay) {
    if (!same(at, e.relay.holder ? e.relay.socket : e.relay.plug)) return;
    const r = e.relay.route(e, c);
    if (!r) return;
    if (!r.use) return { ...r, label: r.end === 'plug' ? 'Move toward cable' : 'Move toward socket', brief: 'Keep going next turn' };
    const arrival = { action: r.use };
    if (r.use === 'take-cable') return { ...r, arrival, label: r.legs.length ? 'Move and take' : 'Take cable', brief: 'Gold plug · −10 ft Speed' };
    return { ...r, arrival, label: r.legs.length ? 'Move and plug in' : 'Plug in', brief: 'Connect to win' };
  }
  const car = e.trolley;
  if (car) {
    if (!car.cells.some(p => same(p, at))) return;
    const r = car.route(e, c);
    if (!r) return;
    if (!r.push) return { ...r, label: 'Move to trolley', brief: 'Push next turn', detail: 'Get closer now. A push takes two actions.' };
    const detail = car.pushes === 2 ? 'Get Kavi across to win.' : 'Move the trolley 10 feet. One push per round.';
    return { ...r, arrival: { action: 'push-trolley' }, label: r.legs.length ? 'Move and push' : 'Push trolley',
      brief: car.pushes === 2 ? detail : car.crewNote(e, c), detail };
  }
  if (!e.signals.some(s => !s.lit && same(at, s.at))) return;
  const r = signalRoute(e, c, at);
  if (!r) return;
  const last = e.signals.some(s => s.lit), feet = r.legs.reduce((sum, leg) => sum + leg.cost, 0);
  const brief = (last ? 'Last signal' : 'First signal') + (feet ? ' · ' + feet + ' ft' : '');
  if (!r.light) return { ...r, label: 'Move toward signal', brief, keepDetailOnTouch: true,
    detail: e.nearbySignal(r.to) === r.signal ? 'Reach it now. Light it next turn.' : 'Keep going next turn.' };
  const detail = e.belt && !e.belt.ready ? last ? 'Hold out until the belt stops.' : 'Start the belt. Two turns to save the records.'
    : last ? e.shoal ? 'Open the channel for Fin.' : 'Light the last signal to win.'
    : e.tickets ? 'Fresh ticket next round.' : 'One more signal after this.';
  return { ...r, label: r.legs.length ? 'Move and light' : 'Light signal', arrival: { action: 'light-signal', at: r.signal.at },
    brief, detail, keepDetailOnTouch: !!e.belt };
}
