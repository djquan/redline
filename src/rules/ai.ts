import { averageOf as average, parseDice } from './core';
import { type Action, type ActionTarget, type Command, actionsFor, aimed, approach } from './actions';
import { type Creature, alive, condition, has, isHero, isUndead } from './creature';
import { RETURN_HP, SPELLS } from './data/spells';
import type { Encounter } from './encounter';
import { type Pt, burst, distance, key } from './grid';
import { signalRoute } from './signals';
import { runCable } from './relay';
import { lampRescues } from './rescue';
import { vaultRoute } from './field-lessons';
import { stargazers, gustForecast, marchers, stormPath } from './masterworks';
import { impact } from './training';
import { areaCells, caughtIn, morningCall, shardDie } from './spellcasting';
import { SIGNATURES } from './signatures';

interface Option { command: Command; score: number }

const MERCY = 0.3, WORTHWHILE = 0.8;
/** Foes would rather hit someone else than a hero who is already hurt and hasn't had a turn, so nobody drops before they get to play. */
const spared = (e: Encounter, c: Creature, target: Creature) => c.side === 'foe' && e.round === 1 && !target.acted && target.hp < target.maxHp;

/** Damage against a target, counting overkill as waste and a kill as worth a lot. */
function value(e: Encounter, c: Creature, target: Creature, expected: number): number {
  const share = Math.min(1, expected / target.hp);
  const head = e.goal.kind === 'leader' && e.goal.id === target.id ? 4 : 0;
  const focus = e.creatures.some((x) => x.side === c.side && x !== c && e.inReach(x, target, 5)) ? 1 : 0;
  // A flat bonus per attack made the party swing a staff at the leader
  // three times rather than spend two actions on a much stronger spell.
  if (isHero(c)) return (Math.min(expected, target.hp) + share * 5) * (1 + (focus + head) / 8);
  // The collector opens on the brake operator while the party gets into position.
  if (e.round === 1 && has(c, 'brake-shot') && e.goal.kind === 'hold' && e.goal.guard === target.id) return 3 * expected;
  return (Math.min(expected, target.hp) + share * 5 + focus + head) * (spared(e, c, target) ? MERCY : 1);
}

/** The best next action for either side, unless it would leave them standing in front of a train or in a fire. */
export function decide(e: Encounter, c: Creature): Command {
  if (c.duty) return { action: 'end' };
  const command = choose(e, c), actions = actionsFor(e, c), stride = actions.find((a) => a.id === 'stride' && !a.blocked);
  if (c.traits.includes('mindless')) return command;
  const unsafe = (at?: Pt) => e.inLane(c, at) || e.burning(c, at) || e.playback.danger(c, at);
  const chosen = actions.find(a => a.id === command.action);
  const left = command.action === 'end' ? 0 : c.turn.actions - (chosen?.cost ?? 0), moves = chosen?.aim.kind === 'move';
  if (isHero(c) && chosen?.provokes && c !== e.operator && e.threats(c).length) {
    const step = actions.find(a => a.id === 'step' && !a.blocked && a.cost <= left);
    if (step?.aim.kind === 'move') {
      const targets = (command.target?.creatures ?? []).filter(id => id !== c.id).map(id => e.get(id));
      const clear = [...step.aim.walks().values()].map(w => w.path.at(-1)!).find(p =>
        !unsafe(p) && !e.threatsAt(c, p).length && targets.every(x =>
          e.sees(c, x, p) && (x.side !== c.side || e.gap(c, x, p) <= e.gap(c, x))));
      if (clear) return { action: 'step', target: { point: clear } };
    }
  }
  if (command.action === 'return-call' || left > 0 || !unsafe((moves && command.target?.point) || c.pos)) return command;
  const out = stride && [...e.walks(c, e.speed(c)).values()].filter((w) => w.cost > 0 && !unsafe(w.path.at(-1)!)).sort((p, q) => p.cost - q.cost)[0];
  return unsafe() ? (out ? { action: 'stride', target: { point: out.path.at(-1)! } } : command) : { action: 'end' };
}

/** Picks by expected value per action. */
function choose(e: Encounter, c: Creature): Command {
  const actions = actionsFor(e, c).filter((a) => !a.blocked);
  const foes = e.enemies(c);
  const options: Option[] = [];
  const consider = (a: Action, score: number, target?: ActionTarget) => {
    if (score > 0 && (!target || aimed(e, c, a, target))) options.push({ command: { action: a.id, ...(target ? { target } : {}) }, score: score / Math.max(1, a.cost) });
  };
  if (e.relay) {
    const command = runCable(e, c, actions);
    if (command) return command;
  }
  if (!foes.length) return { action: 'end' };
  const find = (id: string) => actions.find((a) => a.id === id);
  if (e.trolley && isHero(c) && !e.trolley.canHandOff(e, c)) {
    if (find('push-trolley')) return { action: 'push-trolley' };
    const leg = find('stride') && e.trolley.route(e, c)?.legs[0];
    if (leg) return { action: 'stride', target: { point: leg.path.at(-1)! } };
  }
  const rescue = lampRescues(e, c, actions)[0];
  if (rescue) return { action: 'stride', target: { point: rescue.to } };
  const shadow = find('cast-shadow')?.aim;
  if (shadow?.kind === 'creature') {
    const atRisk = [c, ...e.allies(c)].filter(x => !shadow.why(x) && foes.some(f => e.gap(f, x) <= 10));
    const low = atRisk.sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    if (low && (low.hp * 2 <= low.maxHp || c.turn.actions === 1)) return { action: 'cast-shadow', target: { creatures: [low.id] } };
  }
  if (find('start-parade')) {
    const nearby = marchers(e, c);
    const scared = nearby.some(x => condition(x, 'frightened') || condition(x, 'fleeing'));
    const outOfReach = foes.every(x => e.gap(c, x) > e.speed(c));
    if (scared || (nearby.length > 1 && outOfReach && c.turn.actions >= 2)) return { action: 'start-parade' };
  }
  if (find('chain-letter')) return { action: 'chain-letter' };
  if (find('short-hinge')) return { action: 'short-hinge' };
  if (find('jam-clock') && e.winding.worthJamming(e, c)) return { action: 'jam-clock' };
  if (find('signal-mila')) return { action: 'signal-mila' };
  if (find('return-call')) return { action: 'return-call' };
  if (find('clock-out')) return { action: 'clock-out' };
  if (e.sockQuarter) {
    const slot = find('return-quarter')?.aim;
    if (slot?.kind === 'creature') {
      const washer = foes.filter(x => !slot.why(x)).sort((a, b) => b.hp - a.hp)[0];
      if (washer) return { action: 'return-quarter', target: { creatures: [washer.id] } };
    }
  }
  const ticket = find('throw-ticket')?.aim;
  if (ticket?.kind === 'creature') {
    const dog = foes.find(x => !ticket.why(x));
    if (dog) return { action: 'throw-ticket', target: { creatures: [dog.id] } };
  }
  if (find('light-signal')) return { action: 'light-signal' };
  if (e.belt && e.signaled && isHero(c) && find('stride')) {
    const collect = e.belt.collect(e, c);
    if (collect) return collect;
  }
  if (e.shoal && e.signaled && isHero(c)) {
    const guide = find('free-ray')?.aim;
    const ray = guide?.kind === 'creature' && foes.find(x => !guide.why(x));
    if (ray) return { action: 'free-ray', target: { creatures: [ray.id] } };
    const point = find('stride') && advance(e, c, foes, true);
    return point ? { action: 'stride', target: { point } } : { action: 'end' };
  }
  if (e.signals.length && find('stride')) {
    const step = signalRoute(e, c)?.legs[0];
    if (step) return { action: 'stride', target: { point: step.path.at(-1)! } };
  }
  const anchor = e.operator;
  if (!anchor && e.winch.length && c.side === 'party' && !c.guest && find('stride')) {
    const walks = e.walks(c, e.speed(c));
    const route = (paths: typeof walks) => [...paths.values()].filter(w => e.winch.some(p => key(p) === key(w.path.at(-1)!))).sort((a, b) => a.cost - b.cost)[0];
    const path = route(walks) ?? route(e.walks(c, 600));
    const point = path?.path.slice(1).reverse().find(p => walks.has(key(p)));
    if (point) return { action: 'stride', target: { point } };
  }
  const parcel = find('emergency-parcel')?.aim;
  if (parcel?.kind === 'creature') {
    const patient = e.creatures.filter(x => x.hp < x.maxHp * 0.4 && !parcel.why(x)).sort((a, b) => a.hp - b.hp)[0];
    if (patient) return { action: 'emergency-parcel', target: { creatures: [patient.id] } };
  }
  const match = find('match')?.aim;
  if (match?.kind === 'oil' && !e.threats(c).length) {
    const checked = new Set<string>();
    for (const point of match.targets) {
      if (checked.has(key(point))) continue;
      const { cells, caught } = e.flash([point]);
      if (caught.every(x => x.side !== c.side) && caught.some(x => e.burnRange(x)[0] > 0)) {
        return { action: 'match', target: { point } };
      }
      for (const p of cells) checked.add(key(p));
    }
  }
  if (find('star-show') && stargazers(e, c).filter(x => !e.immuneTo(x, 'dazzled') && !condition(x, 'dazzled')).length >= 2) {
    return { action: 'star-show' };
  }
  if (find('north-wind')) {
    const nearby = gustForecast(e, c).filter(x => x.hazard || x.path.length > 1);
    if (nearby.some(x => x.hazard) ||
      (nearby.length >= 2 && (c.role === 'caster' || c.hp * 2 <= c.maxHp))) return { action: 'north-wind' };
  }
  const camera = find('take-picture')?.aim;
  if (camera?.kind === 'creature' && c.turn.actions === 1 && !e.threats(c).length) {
    const party = [c, ...e.allies(c)];
    const runner = foes.find(f => !camera.why(f) && f.attacks.every(a => a.melee) &&
      f.role !== 'caster' && e.speed(f) > 10 && party.every(x => e.gap(f, x) >= 20));
    if (runner) return { action: 'take-picture', target: { creatures: [runner.id] } };
  }
  const plan = anchor !== c && maneuver(e, c, foes, find);
  if (plan) return plan;

  for (const a of actions) {
    if (a.id === 'uncork-storm' && a.aim.kind === 'creature') {
      for (const f of foes) {
        if (a.aim.why(f)) continue;
        const { targets, wet } = stormPath(e, c, f);
        if (wet.some(x => x.side === c.side)) continue;
        let score = 0;
        for (const x of targets) {
          const amount = (10.5 + c.level) / (x === f ? 1 : 2);
          score += value(e, c, x, e.soak(x, [{ type: 'electricity', amount }]).total);
        }
        consider(a, score, { creatures: [f.id] });
      }
      continue;
    }
    if (a.id === 'follow-up') { consider(a, 9); continue; }
    if (a.id === 'stand') { consider(a, 7); continue; }
    if (a.id === 'escape') { consider(a, c.attacks.some((x) => x.melee && foes.some((f) => e.inReach(c, f, x.reach))) ? 2 : 6); continue; }
    if (a.id === 'frenzy') { consider(a, 8); continue; }
    if (a.id === 'filth-wave') { consider(a, foes.filter((f) => e.gap(c, f) <= 20).length * 3); continue; }
    if (a.id === 'fiendish-healing') { consider(a, c.hp < c.maxHp * 0.6 ? 4 : 0); continue; }
    if (a.id === 'hunt-prey') { const f = nearest(e, c, foes.filter((x) => e.sees(c, x))); if (f && !foes.some((x) => x.effects.some((q) => q.id === 'prey' && q.source === c.id))) consider(a, 6.5, { creatures: [f.id] }); continue; }
    if (a.id === 'signature') { const { aim } = a, { worth } = SIGNATURES[c.teacher ?? c.id]!; if (aim.kind === 'creature') { for (const x of e.creatures) if (!aim.why(x)) consider(a, worth(e, c, x), { creatures: [x.id] }); } else consider(a, worth(e, c, c)); continue; }
    if (a.id === 'raise-shield') { consider(a, foes.some((f) => e.gap(c, f) <= 30) ? 2.4 : 0); continue; }
    if (a.id === 'battle-medicine' || a.id === 'item:healing-potion' || a.id === 'item:elixir-of-life') { for (const x of [c, ...e.allies(c)]) if (x.hp < x.maxHp * 0.45) consider(a, x.hp === 0 ? 14 : 6, { creatures: [x.id] }); continue; }
    if (a.id === 'demoralize') { for (const f of foes) if (!condition(f, 'frightened')) { const p = a.aim.kind === 'creature' && !a.aim.why(f) ? a.preview!(f) : null; if (p && c.skills.intimidation > 3) consider(a, (p.odds[0] * 2 + p.odds[1]) * 3.4, { creatures: [f.id] }); } continue; }
    if (a.attack && a.aim.kind === 'creature' && a.preview) {
      const dice = average(a.attack.dice) + (a.id === 'vicious-swing' ? (parseDice(a.attack.dice).faces + 1) / 2 : 0) + (a.attack.extra ?? []).reduce((s, x) => s + average(x.dice), 0);
      const pair = ['double-slice', 'twin-feint', 'twin-takedown', 'hunted-shot'].includes(a.id) ? 1.75 : 1;
      for (const f of foes) {
        if (a.aim.why(f)) continue;
        const [crit, hit] = a.preview(f).odds;
        const sneak = has(c, 'sneak-attack') && e.offGuardReason(f, c, a.attack) ? 3.5 : 0;
        const type = e.bestType(a.attack, f);
        const per = Math.max(0, dice + sneak + (f.weak[type] ?? 0) - (f.resist[type] ?? 0));
        const risky = a.attack.range && foes.some((x) => has(x, 'reactive-strike') && x.reaction && e.inReach(x, c, 5)) ? 0.6 : 1;
        consider(a, value(e, c, f, per * (hit + crit * 2) * pair) * risky, { creatures: [f.id] });
      }
      continue;
    }
    if (a.id.startsWith('item:') && a.preview) { for (const f of foes) if (!a.aim || (a.aim.kind === 'creature' && !a.aim.why(f))) { const [crit, hit] = a.preview(f).odds; consider(a, value(e, c, f, 5.5 * (hit + crit * 2) + 1), { creatures: [f.id] }); } continue; }
    if (a.spell) scoreSpell(e, c, a, foes, consider);
  }

  const best = options.sort((p, q) => q.score - p.score)[0];
  if (best?.command.action === 'uncork-storm' && best.score > WORTHWHILE) return best.command;
  const attackReady = options.some((o) => /^(strike|cast|double|twin|hunted|vicious)/.test(o.command.action));
  const vault = anchor !== c && find('cut-through');
  if (vault && c.turn.actions >= 2 && !c.turn.attacks) {
    const point = vaultRoute(e, c, vault);
    if (point) return { action: vault.id, target: { point } };
  }
  const charge = anchor !== c && find('sudden-charge');
  if (!attackReady && charge && charge.aim.kind === 'creature') {
    const f = foes.find((x) => charge.aim.kind === 'creature' && !charge.aim.why(x));
    if (f) return { action: charge.id, target: { creatures: [f.id] } };
  }
  const stride = find('stride');
  const wantsMelee = c.attacks.some((a) => a.melee && a.hand === 'main') && c.role !== 'archer' && c.role !== 'caster' && !(c.caster && c.side === 'party' && c.caster.cantrips.length > 2);
  const engaged = foes.some((f) => c.attacks.some((a) => a.melee && a.hand !== 'body' ? e.inReach(c, f, a.reach) : a.melee && c.side === 'foe' && e.inReach(c, f, a.reach)));
  if (anchor !== c && stride && (!attackReady || (wantsMelee && !engaged && c.turn.attacks === 0 && c.turn.actions >= 2))) {
    const to = advance(e, c, foes, wantsMelee);
    if (to) return { action: 'stride', target: { point: to } };
  }
  const relay = find('relay')?.aim;
  if (relay?.kind === 'creature' && (!attackReady || c.turn.attacks > 0)) {
    const friend = e.allies(c).filter(x => !relay.why(x)).sort((a, b) => (b.attacks[0]?.bonus ?? 0) - (a.attacks[0]?.bonus ?? 0))[0];
    if (friend) return { action: 'relay', target: { creatures: [friend.id] } };
  }
  const trip = anchor !== c && find('round-trip'), start = c.turn.returnTo;
  if (trip && trip.aim.kind === 'move' && start && !e.inLane(c, start) && !e.playback.danger(c, start)) {
    const route = trip.aim.walks().get(key(start));
    const safer = foes.every(x => !e.inReach(c, x, 5, start)) && foes.some(x => e.inReach(c, x, 5));
    const canHit = c.turn.actions > 0 && foes.some(x => e.inReach(c, x, 5, start));
    if (!attackReady && (safer || canHit) && route && !route.path.slice(1).some(at => e.burning(c, at))) {
      return { action: trip.id, target: { point: start } };
    }
  }
  const reluctant = best?.command.target?.creatures?.some((id) => spared(e, c, e.get(id)));
  if (best && best.score > WORTHWHILE * (reluctant ? MERCY : 1)) return best.command;
  // A low chance on the first swing can persist all fight, unlike a multiple attack penalty.
  if (!c.turn.attacks) {
    const chance = options.find(o => o.command.action.startsWith('strike:'));
    if (chance) return chance.command;
  }
  return { action: 'end' };
}

/** What someone with a brain does before swinging: use the ground, the numbers, and the reach. */
function maneuver(e: Encounter, c: Creature, foes: Creature[], find: (id: string) => Action | undefined): Command | null {
  if (c.traits.includes('mindless')) return null;
  const { actions, attacks } = c.turn;
  const likely = (a: Action | undefined, least: number, want: (f: Creature) => boolean) => {
    if (!a || a.aim.kind !== 'creature') return null;
    const { why } = a.aim;
    const [pick] = foes.filter((f) => !why(f) && want(f)).map((f) => ({ f, odds: a.preview!(f).odds })).filter((x) => x.odds[0] + x.odds[1] >= least).sort((p, q) => q.odds[0] + q.odds[1] - p.odds[0] - p.odds[1]);
    return pick ? { action: a.id, target: { creatures: [pick.f.id] } } : null;
  };
  const bird = find('fly-kingfisher')?.aim;
  if (bird?.kind === 'creature' && !attacks && actions >= 2) {
    const inSight = foes.filter(f => !bird.why(f));
    const guard = inSight.find(f => e.canReact(f) && has(f, 'reactive-strike'));
    const mark = guard ?? inSight.find(f => !e.immuneTo(f, 'off-guard') && !e.offGuardReason(f, c, c.attacks[0]) && e.gap(c, f) <= e.speed(c) + 5);
    if (mark) return { action: 'fly-kingfisher', target: { creatures: [mark.id] } };
  }
  const rope = find('reel-in')?.aim;
  if (rope?.kind === 'creature') {
    const hunted = foes.find(f => !rope.why(f));
    if (hunted && (e.gap(c, hunted) > 5 || !e.offGuardReason(hunted, c, c.attacks[0]))) {
      return { action: 'reel-in', target: { creatures: [hunted.id] } };
    }
  }
  const lift = find('light-fingers'), trick = lift?.aim;
  if (lift && trick?.kind === 'creature' && (!lift.cost || (actions >= 2 && attacks === 0))) {
    const mark = foes.find(f => !trick.why(f) && (!lift.cost || !e.offGuardReason(f, c, c.attacks[0]) || e.canReact(f)));
    if (mark) return { action: 'light-fingers', target: { creatures: [mark.id] } };
  }
  const drive = likely(find('drive-back'), 0.5, f => {
    const { collision, hazard } = impact(e, c, f);
    return !!hazard || (collision && !condition(f, 'prone'));
  });
  if (drive) return drive;
  const push = likely(find('shove'), 0.4, (f) => !!e.shoved(c, f, 5).hazard);
  if (push) return push;
  if (attacks === 0 && actions >= 2 && c.attacks.some((a) => a.traits.includes('trip'))) {
    const trip = likely(find('trip'), 0.4, (f) => !condition(f, 'prone'));
    if (trip) return trip;
  }

  // Don't step out of a clear shot through a crowd to flank with a backup weapon.
  const whistle = find('cast:whistle-stop:0');
  if (whistle && foes.some(f => caughtIn(e, c, SPELLS[whistle.spell!]!, whistle.aim,
    areaCells(e, c, whistle.aim, f.pos)).foes.length >= 2)) return null;
  const step = find('step');
  if (step?.aim.kind !== 'move') return null;
  const spots = [...step.aim.walks().values()].filter((w) => w.cost > 0).map((w) => w.path.at(-1)!);
  const crowding = foes.filter((f) => e.gap(c, f) <= 5);
  if (c.side === 'foe' && (c.role === 'archer' || c.role === 'caster') && actions === 3 && crowding.length) {
    const clear = spots.find((p) => foes.every((f) => e.gap(c, f, p) > 5) && foes.some((f) => e.sees(c, f, p)));
    if (clear) return { action: step.id, target: { point: clear } };
  }
  const blade = c.attacks.find((a) => a.melee && (a.hand === 'main' || c.side === 'foe'));
  if (blade && attacks === 0 && actions >= 2) for (const f of crowding) {
    if (e.offGuardReason(f, c, blade)) continue;
    const was = c.pos;
    const flanks = (p: Pt) => { c.pos = p; const yes = e.flanked(f, c, blade.reach); c.pos = was; return yes; };
    const near = spots.find(flanks);
    if (near) return { action: step.id, target: { point: near } };
    const around = [...e.walks(c, e.speed(c)).values()].filter((w) => w.cost > 0 && flanks(w.path.at(-1)!) && !e.threats(c, w.path).length).sort((p, q) => p.cost - q.cost)[0];
    if (around) return { action: 'stride', target: { point: around.path.at(-1)! } };
  }
  return null;
}

function nearest(e: Encounter, c: Creature, xs: Creature[]) { return xs.reduce<Creature | undefined>((a, b) => (!a || e.gap(c, b) < e.gap(c, a) ? b : a), undefined); }

function advance(e: Encounter, c: Creature, foes: Creature[], melee: boolean): Pt | null {
  const speed = e.speed(c);
  const reach = Math.max(5, ...c.attacks.filter((a) => a.melee).map((a) => a.reach));
  const near = foes.map((f) => ({ f, w: approach(e, c, f, reach, speed) })).filter((x) => x.w && x.w.cost > 0).sort((a, b) => a.w!.cost - b.w!.cost + (a.f.hp - b.f.hp) / 4)[0];
  if (melee && near?.w) return near.w.path.at(-1)!;
  const walks = e.walks(c, speed);
  if (!melee) {
    let best: Pt | null = null, score = -Infinity;
    for (const w of walks.values()) {
      const p = w.path.at(-1)!;
      const visible = foes.filter((f) => e.sees(c, f, p));
      const range = c.caster ? 30 : 60;
      const usable = visible.filter((f) => e.gap(c, f, p) <= range).length;
      const crowd = foes.filter((f) => e.gap(c, f, p) <= 10).length;
      const closest = Math.min(...foes.map((f) => e.gap(c, f, p)));
      const s = (usable ? 20 : -closest / 5) - crowd * 6 - w.cost / 20;
      if (s > score) { score = s; best = p; }
    }
    return best && key(best) !== key(c.pos) ? best : null;
  }
  let route: Pt[] | undefined, cost = Infinity;
  for (const f of foes) { const w = approach(e, c, f, reach, 600); if (w && w.cost > 0 && w.cost < cost) { cost = w.cost; route = w.path; } }
  if (route) for (let i = route.length - 1; i > 0; i--) if (walks.has(key(route[i]!))) return route[i]!;
  const goal = nearest(e, c, foes)!;
  let best: Pt | null = null, d = e.gap(c, goal);
  for (const w of walks.values()) { const p = w.path.at(-1)!; const g = e.gap(c, goal, p); if (g < d) { d = g; best = p; } }
  return best;
}

function scoreSpell(e: Encounter, c: Creature, a: Action, foes: Creature[], consider: (a: Action, score: number, t?: ActionTarget) => void) {
  const spell = SPELLS[a.spell!]!;
  const allies = e.allies(c);
  const scarce = spell.rank === 1 && c.side === 'party' ? 0.85 : 1;
  const damage = (f: Creature) => {
    if (!spell.damage) return 0;
    if ((spell.traits.includes('void') && isUndead(f)) || (spell.traits.includes('mental') && e.immuneTo(f, 'mental'))) return 0;
    if (isHero(c) && spell.id === 'force-barrage') return e.soak(f, [{ type: 'force', amount: average(shardDie(c)) }]).total;
    const preview = a.preview?.(f);
    if (isHero(c) && preview?.damage) {
      const [normal, critical] = preview.damage, [crit, hit, rest] = preview.odds;
      return crit * critical + normal * (hit + (spell.defense === 'ac' ? 0 : rest * 0.4));
    }
    const raw = spell.damage.reduce((s, d) => s + (f.immune.includes(d.type) ? 0 : Math.max(0, average(d.dice) + (f.weak[d.type] ?? 0) - (f.resist[d.type] ?? 0))), 0);
    if (!preview) return raw;
    const [crit, hit, rest] = preview.odds;
    return raw * (crit * 2 + hit + (spell.defense === 'ac' ? 0 : rest * 0.4));
  };
  /** What the floor does to everybody else, friends counting against it. */
  const spread = (f: Creature) => [...new Set(spell.damage?.map((d) => d.type))].flatMap((type) => e.stirs(f, type).caught).reduce((s, x) => s + (x.side === c.side ? -5 : 3), 0);
  const debuff: Record<string, number> = { fear: 7, enfeeble: 5, 'dizzying-colors': 7, sleep: 7, command: 5, bane: 3, 'charming-push': 3, 'phantom-pain': 3, grease: 5, daze: 0.5 };
  const worth = (f: Creature) => {
    const expected = damage(f);
    let v = expected > 0 ? value(e, c, f, expected) + spread(f) : 0;
    if (spell.id === 'whistle-stop' && e.canReact(f) && e.inReach(c, f, 5)) v += 6;
    const bonus = debuff[spell.id];
    if (bonus && a.preview && !e.immuneTo(f, 'mental') && !(spell.id === 'fear' && condition(f, 'frightened')) && !(spell.id === 'enfeeble' && condition(f, 'enfeebled')) && !(spell.id === 'grease' && condition(f, 'prone')) && !condition(f, 'unconscious')) { const [crit, hit, rest] = a.preview(f).odds; v += bonus * (crit * 1.5 + hit + rest * 0.25); }
    return v;
  };
  const area = (cells: Pt[]) => {
    const wave = caughtIn(e, c, spell, a.aim, cells);
    return wave.foes.reduce((sum, f) => sum + worth(f), 0)
      - wave.friends.reduce((sum, x) => sum + 2 * Math.max(2, damage(x)), 0);
  };

  if (spell.id === 'dawn-bell') {
    const wave = caughtIn(e, c, spell, a.aim, areaCells(e, c, a.aim, c.pos));
    const restored = wave.friends.reduce((sum, x) => {
      const extra = has(c, 'morning-call') && morningCall(x);
      return sum + (x.hp === 0 ? 34 : Math.min(14, x.maxHp - x.hp)) + condition(x, 'frightened') * 3
        + (extra && extra.clear ? 8 : 0) + (extra && extra.stand ? 4 : 0);
    }, 0);
    consider(a, restored + wave.foes.reduce((sum, x) => sum + worth(x), 0));
    return;
  }
  if (a.aim.kind === 'move' && a.aim.departureRadius) {
    if (e.operator === c || !foes.some(x => e.gap(c, x) <= 10)) return;
    const pulse = area(areaCells(e, c, a.aim, c.pos));
    let score = 0, point: Pt | undefined;
    for (const { path, cost } of a.aim.walks().values()) {
      const to = path.at(-1)!;
      if (e.burning(c, to) || e.inLane(c, to) || e.playback.danger(c, to)) continue;
      const closest = Math.min(...foes.map(x => e.gap(c, x, to)));
      if (closest <= 10) continue;
      const seen = foes.filter(x => e.gap(c, x, to) <= 30 && e.sees(c, x, to));
      const safety = seen.length * 6 + Math.min(25, closest) / 5 - cost / 30;
      if (seen.length && safety > score) { point = to; score = safety; }
    }
    if (point) consider(a, pulse + score, { point });
    return;
  }
  if (spell.id === 'promised-return') {
    for (const x of [c, ...allies]) {
      if (x.effects.some(f => f.id === spell.id)) continue;
      const risk = foes.some(f => e.inReach(f, x, 10));
      const urgency = !alive(x) ? 42 : x.guest && risk ? 21 : x.hp <= RETURN_HP && risk ? 17 : x.hp * 2 < x.maxHp ? 8 : 0;
      consider(a, urgency, { creatures: [x.id] });
    }
    return;
  }
  if (spell.id === 'heal') {
    const hurt = [c, ...allies].filter((x) => x.hp < x.maxHp * 0.5);
    if (a.cost === 3) { consider(a, hurt.length >= 3 ? hurt.length * 7 : 0); return; }
    for (const x of hurt) consider(a, (x.hp === 0 ? 17 : 9) * (a.cost === 2 ? 2 : 0.8), { creatures: [x.id] });
    for (const f of foes.filter(isUndead)) if (a.cost === 2) consider(a, worth(f) * 0.7, { creatures: [f.id] });
    return;
  }
  if (spell.id === 'soothe') { for (const x of [c, ...allies]) if (x.hp < x.maxHp * 0.45) consider(a, x.hp === 0 ? 30 : 16, { creatures: [x.id] }); return; }
  if (spell.id === 'courageous-anthem') { consider(a, c.effects.some((x) => x.id === 'anthem') ? 0 : 1.2 * allies.filter(alive).length + 2); return; }
  if (spell.id === 'shield') { consider(a, !c.shield?.raised && !c.effects.some((x) => x.id === 'shield-spell') && foes.some((f) => e.gap(c, f) <= 30) ? 1.8 : 0); return; }
  if (spell.id === 'bless') { consider(a, e.round <= 2 && !c.effects.some((x) => x.id === 'bless') ? 3 * allies.filter((x) => alive(x) && e.gap(c, x) <= 15).length : 0); return; }
  if (spell.id === 'mystic-armor') { consider(a, e.round === 1 && has(c, 'unarmored') ? 5 : 0); return; }
  if (spell.id === 'runic-weapon') { for (const x of allies) if (alive(x) && !x.caster && !x.effects.some((q) => q.id === 'runic-weapon')) consider(a, 16, { creatures: [x.id] }); return; }
  if (spell.beneficial) return;

  switch (a.aim.kind) {
    case 'creature': {
      const aim = a.aim;
      const ranked = foes.filter((f) => !aim.why(f)).map((f) => ({ f, v: worth(f) })).sort((p, q) => q.v - p.v);
      if (!ranked.length) return;
      const chosen = spell.id === 'force-barrage' ? ranked.slice(0, 1) : ranked.slice(0, aim.count);
      const shards = spell.id === 'force-barrage' ? a.cost : 1;
      // All three volleys spend a slot. Prefer more shards while they're useful.
      const saved = isHero(c) ? (shards - 1) * 0.08 : 0;
      consider(a, chosen.reduce((s, x) => s + (shards > 1 ? value(e, c, x.f, damage(x.f) * shards) : x.v), 0) * (scarce + saved), { creatures: chosen.map((x) => x.f.id) });
      return;
    }
    case 'burst': { const aim = a.aim; for (const f of foes) if (distance(c.pos, f.pos) <= aim.range) consider(a, area(burst(f.pos, aim.radius)) * scarce, { point: f.pos }); return; }
    case 'cone': { const aim = a.aim; for (const f of foes) if (e.gap(c, f) <= aim.length) consider(a, area(areaCells(e, c, aim, f.pos)) * scarce, { point: f.pos }); return; }
    case 'emanation': consider(a, area(burst(c.pos, a.aim.radius)) * scarce); return;
    default: return;
  }
}
