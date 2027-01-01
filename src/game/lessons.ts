import { type Action, actionsFor } from '../rules/actions';
import { type Creature, alive, shieldBroken } from '../rules/creature';
import type { Encounter } from '../rules/encounter';

export const guardName = (name: string) => name.startsWith('The ') ? 'the ' + name.slice(4) : name.split(' ')[0]!;

/** One thing worth knowing, shown the first time it matters and never again. */
interface Lesson { title: string; text: (touch: boolean, actions: readonly Action[], e: Encounter, taught: readonly string[]) => string; when: (e: Encounter, c: Creature) => boolean }

const moveHint = (touch: boolean) => touch ? 'Tap a square to preview, then tap again to move.' : 'Click a square to move.';

const armed = (e: Encounter, c: Creature) => actionsFor(e, c).filter((a) => a.id.startsWith('strike:') && !a.blocked && a.attack?.melee);
const inReach = (e: Encounter, c: Creature) => { const strikes = armed(e, c); return e.enemies(c).filter((x) => strikes.some((a) => a.aim.kind === 'creature' && a.aim.why(x) === null)); };

/** Most urgent first. Only one is shown at a time. */
export const LESSONS: Record<string, Lesson> = {
  stairs: {
    title: 'Get Ray to the stairs',
    text: () => 'Protect Ray for four rounds or defeat every wave. If the platform clears between waves, use All clear under Gear to get everyone out for two actions.',
    when: e => e.goal.kind === 'hold' && !!e.goal.stairs && e.late.length > 0,
  },
  'stop-bell': {
    title: 'One bell means stop',
    text: (_, __, e) => e.goal.kind === 'hold' ? `Protect Salt for four rounds or defeat every wave. Use Signal Mila under Gear once. Each enemy already here loses ${e.goal.stopBell} actions next turn.` : '',
    when: e => e.goal.kind === 'hold' && !!e.goal.stopBell && !e.signaledMila,
  },
  quarter: {
    title: 'One sock quarter',
    text: () => 'Damage a washer or trip it to open its coin slot. Stand beside it and use Return quarter under Skills to stop it intact. The party has one quarter.',
    when: e => e.sockQuarter,
  },
  cables: {
    title: 'Stop the Iron Jaw',
    text: () => 'Destroy the jaw to win. Use Gear → Short the hinge once within 15 feet. It takes 10 damage and loses two actions next turn.',
    when: e => !!e.ironJaw && !e.ironJaw.used.has('short-hinge'),
  },
  winding: {
    title: 'Stop the clock',
    text: () => 'Grandfather gets the striped part of his health back at round end. Use Gear → Jam clock within 30 feet to stop him for one round.',
    when: e => e.creatures.some(c => c.look.body === 'grandfather' && alive(c)),
  },
  'time-cards': {
    title: 'A time card came loose',
    text: (_, __, e) => `Open Gear. Clock ${e.timeCards.waiting} out to hurt the stove and slow it down. Or borrow an hour for one extra action. The party shares this card.`,
    when: e => !!e.timeCards.waiting,
  },
  playback: {
    title: 'Turn the shock against it',
    text: () => 'Open Shock under the round number. One hero can use Return call to clear their square and hurt the Receiver. Move everyone else off red before the round ends.',
    when: e => !!e.playback.marks.length,
  },
  relay: {
    title: 'Run the cable',
    text: touch => touch
      ? 'Tap Find cable to plan the pickup. Have the carrier use Find socket to run the plug across. Confirm each move. A hero beside you can take over under Gear.'
      : 'Use Find to locate the gold plug. Click it to pick it up, then click the blue socket to connect. Carrying it slows you by 10 feet. A friend beside you can take over under Gear.',
    when: e => !!e.relay,
  },
  winch: {
    title: 'Two pulls raise the gate',
    text: touch => (touch ? 'Tap Winch to plan a move onto a blue square.' : 'Select Winch to see the blue squares.') +
      ' A conscious hero there at round end pulls the winch. Get two pulls or defeat every foe.',
    when: e => e.winch.length > 0,
  },
  trolley: {
    title: 'Get Kavi across',
    text: (_, __, e) => 'Use Find to locate the trolley. Push from beside it for two actions, once a round. Three pushes win.' +
      (e.trolley!.crewSize(e) > 1 ? ' Use ' + (e.trolley!.crewSize(e) === 3 ? 'three' : 'two') + ' different heroes to learn the brakes.' : ''),
    when: e => !!e.trolley,
  },
  belt: {
    title: 'Turn the belt around',
    text: (_, __, e) => {
      const goal = e.signaled ? 'Both signals are lit. Hold out until the belt stops.'
        : e.signals.some(s => s.lit) ? 'The belt is moving. Light the last signal and hold out until it stops.'
          : 'Light both signals. The first starts the belt. Survive two moves of the belt, one at the end of each round.';
      return goal + ' To save an extra record, stand beside a blue disc at round end.';
    },
    when: e => !!e.belt && !e.belt.ready,
  },
  tickets: {
    title: 'Play fetch',
    text: () => 'One ticket per round. Use Throw ticket under Skills on a hound within 25 feet. It lights a lamp for you. Or use Gear beside a lamp. Two green lights stop the tram.',
    when: e => !!e.tickets && !e.signaled,
  },
  shoal: {
    title: 'Guide the rays home',
    text: () => 'Use Find to reach both lamps. Turn both green and Fin leads one ray out at the end of each round. Use Free ray under Skills beside another to help it out sooner.',
    when: e => e.shoal && !e.signaled,
  },
  signals: {
    title: 'Two green lights',
    text: touch => touch
      ? 'Tap Find to preview a route to each gold lamp. Confirm the move or use Gear beside a lamp. Turn both green or defeat every foe.'
      : 'Use Find to locate each gold lamp. Point at a lamp to check the cost, then click to move and light it. Turn both green or defeat every foe.',
    when: e => !e.tickets && !e.shoal && !e.belt && e.signals.length > 0,
  },
  leader: {
    title: 'Defeat the leader to win',
    text: (touch, _, e, taught) => {
      if (e.goal.kind !== 'leader') return '';
      const leader = e.get(e.goal.id), name = leader.name.replace(/^The /, 'the ');
      const others = e.creatures.some(c => c !== leader && c.side === 'foe' && alive(c)) || e.late.some(({ c }) => c.side === 'foe');
      const first = taught.includes('move') ? '' : ' ' + moveHint(touch);
      return `Bring ${name} to 0 HP.${others ? ' You can ignore the other enemies.' : ''} ${touch ? 'Tap' : 'Click'} “Defeat ${name}” to find the leader.${first}`;
    },
    when: e => e.goal.kind === 'leader' && !e.retiringDriver && !e.ironJaw,
  },
  move: {
    title: 'Three actions a turn',
    text: (touch, actions, _, taught) => {
      const how = taught.includes('leader') ? '' : moveHint(touch) + ' ';
      const spell = actions.find(a => a.group === 'cantrip' && a.cost === 2 && !a.blocked);
      const example = spell ? `${spell.name} costs two. A short move costs one.` : 'One stride costs one. Longer moves can cost two or three.';
      return `${how}Each diamond is one action. ${example} Your reaction is separate.`;
    },
    when: () => true,
  },
  hold: {
    title: 'Hold your ground',
    text: (touch, _, e) => {
      const goal = e.goal;
      if (goal.kind !== 'hold') return '';
      if (goal.guard) {
        const guard = e.get(goal.guard);
        return `Keep ${guard.name.replace(/^The /, 'the ')} alive through round ${goal.rounds} or defeat every wave first. ${touch ? 'Tap' : 'Click'} “Protect ${guardName(guard.name)}” to find them.`;
      }
      return `Survive through round ${goal.rounds} to win, even if enemies remain.`;
    },
    when: e => e.goal.kind === 'hold',
  },
  oil: { title: 'That’s oil on the floor', text: () => 'It’s slippery, and any fire sets it alight, from a spell, bomb or a match under Gear. It burns for two rounds. Lure them onto it.', when: (e) => e.spills.some((s) => s.kind === 'oil' && !s.until) },
  water: { title: 'The floor is wet', text: () => 'Puddles are slippery, and lightning jumps through them to anyone else standing in water nearby, friend or foe.', when: (e) => e.spills.some((s) => s.kind === 'water') },
  dying: { title: 'Somebody is down', text: () => 'A fallen hero has a few turns before they die. Any healing gets them back up, even one point of it.', when: (e, c) => e.allies(c).some((x) => x.dying > 0) },
  strike: { title: 'A foe in reach', text: (touch) => `${touch ? 'Tap' : 'Point at'} a foe to see your odds. Beating their Armor Class by 10 is a critical hit, for double damage.`, when: (e, c) => c.turn.attacks === 0 && inReach(e, c).length > 0 },
  flank: { title: 'Get on both sides', text: () => 'Stand directly across a foe from a friend and it’s flanked: 2 off its Armor Class for both of you.', when: (e, c) => c.turn.actions > 1 && c.attacks.some((a) => a.melee && a.hand === 'main') && e.enemies(c).some((x) => e.allies(c).some((y) => y !== c && alive(y) && e.gap(x, y) <= 5)) && !inReach(e, c).some((x) => e.offGuardReason(x, c, { melee: true, reach: 5 }) === 'flanked') },
  again: { title: 'The second swing is worse', text: () => 'Each extra attack in a turn is 5 harder to land, or 4 with an agile weapon. Often it’s better to move, raise a shield, or scare someone.', when: (_, c) => c.turn.attacks === 1 && c.turn.actions > 0 },
  shield: {
    title: 'One action left?',
    text: (_, actions) => `Under Gear, Raise Shield gives ${actions.find(a => a.id === 'raise-shield')!.desc}`,
    when: (_, c) => c.turn.actions === 1 && !!c.shield && !c.shield.raised && !shieldBroken(c.shield),
  },
  reactive: { title: 'Watch their reach', text: () => 'Striding, shooting or casting here can draw a free hit. Use Step under Move to go 5 feet safely. Look for “Clear of Reactive Strike” before casting.', when: (e, c) => e.threats(c).length > 0 },
  hero: { title: 'You have a Hero Point', text: () => 'It rolls your next check twice and keeps the better one, for free. Kept back, it can stop a hero from dying.', when: (e, c) => c.heroPoints > 0 && e.round >= 2 },
};

export function lessonFor(e: Encounter, c: Creature, taught: readonly string[]): string | null {
  // Leave the path to the socket unobscured and the last action free to connect.
  if (e.relay && taught.includes('relay') && (e.relay.holder === c || !e.relay.action(e, c).blocked)) return null;
  return Object.keys(LESSONS).find((id) => !taught.includes(id) && LESSONS[id]!.when(e, c)) ?? null;
}
