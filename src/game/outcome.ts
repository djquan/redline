import { alive, isHero } from '../rules/creature';
import type { Encounter } from '../rules/encounter';

export function won({ goal, paidWasher, tickets, trolley, belt, relay, creatures, retired, signaled, reunited, pulls }: Encounter) {
  if (goal.kind === 'hold' && goal.stairs) return 'The boy counts three passengers. Ray makes four.';
  if (goal.kind === 'hold' && goal.stopBell) return 'Salt crosses the t in his name. The brass hooks fold away.';
  if (paidWasher) return paidWasher + ' gives a satisfied click. The water settles.';
  if (tickets) return (signaled ? 'Two green lights. The tram rolls to a stop.' : 'The depot is clear. You stop the tram.') +
    (tickets.punches ? ' A hound waits by the steps.' : '');
  if (trolley) return trolley.arrived ? 'Three catches. Kavi throws the brake on the far roof.' : 'The track is clear. You push the trolley to the far roof.';
  if (belt) return 'Ada’s breakfast comes back down the chute.' + (belt.rescued.length ? ' Extra records saved · ' + belt.rescued.length : '');
  if (relay) return relay.connected ? 'The plug clicks home. The line is live.' : 'With the way clear, you carry the cable across and plug it in.';
  if (reunited) return '“That’s what they called me too.” Your double presses half a ticket into your hand. Two trains leave the platform, one going each way.';
  if (creatures.some(c => c.echoOf)) return 'The clock starts up again. The glass is full of empty seats. There’s half a ticket under your shoe.';
  if (goal.kind === 'winch') return pulls === 2 ? 'The catch holds. The gate is up and the way is clear.' : 'The winch is yours. You raise the gate in peace.';
  if (goal.kind === 'signal' && goal.shoal) {
    const lost = creatures.filter(c => c.side === 'foe' && c.hp <= 0).length;
    return !lost ? 'Every bell is ringing on the far side of the gate.' : 'The gate is clear. Fin counts the bells that went quiet.';
  }
  if (signaled) return 'Two green signals. The way is clear, and you’re through.';
  if (retired) return 'The Motorman has made his last run.';
  if (goal.kind === 'leader') {
    const leader = creatures.find(c => c.id === goal.id);
    if (leader) return `${leader.name} is down, and nobody else wants the job.`;
  }
  return goal.kind === 'hold' ? 'You’re still standing, and they’ve had enough.' : 'Nothing left in here wants to argue.';
}

/** The objective can fail even when the last visible foe is down. */
function defeat({ creatures, goal, signals, pulls, round }: Encounter) {
  if (goal.kind === 'slay' && goal.quarter) return 'Try electricity. When a washer is hurt or prone, use Return quarter beside it under Skills to stop it. You have one quarter.';
  if (goal.kind === 'trolley') return 'Use Find to reach the trolley. Push from beside it for two actions. Kavi can reset the brake once a round.';
  if (goal.kind === 'relay') return 'The line went dead. Use Take cable near the gold plug or its carrier, then Plug in beside the blue socket. Both actions are under Gear.';
  if (goal.kind === 'winch') return `${pulls ? 'One pull short.' : 'The gate stayed shut.'} Keep a conscious hero on a blue square at the end of any two rounds. You can take turns.`;
  if (goal.kind === 'signal' && goal.fetch) return 'Choose Throw ticket under Skills. A hound within 25 feet can let go of a hero and light a lamp for you. One ticket per round.';
  if (goal.kind === 'signal' && goal.belt) return 'Light both signals. The belt moves at the end of the round you light the first signal and once more next round. The blue records are optional.';
  if (goal.kind === 'signal' && goal.shoal && signals.every(s => s.lit)) return 'The lamps were green. Fin can lead one ray out each round. Get beside the others and use Free ray under Skills.';
  if (goal.kind === 'signal' && signals.length) return `${signals.some(s => s.lit) ? 'One signal was still dark.' : 'Neither signal was lit.'} Stand beside a gold lamp and pick Light signal under Gear.`;
  if (goal.kind === 'hold') {
    const guard = creatures.find(c => c.id === goal.guard);
    const why = guard && !alive(guard) ? `${guard.name} fell before help arrived.`
      : round === goal.rounds ? 'You made it to the last round.' : `The party fell in round ${round} of ${goal.rounds}.`;
    if (goal.stopBell) return `${why} Signal Mila under Gear to stall the machines already on the track. Stand between Salt and the hooks. Fire burns the kites.`;
    return `${why} Keep ${guard ? guard.name + ' and ' : ''}at least one hero above 0 HP through round ${goal.rounds}.`;
  }
  const leader = goal.kind === 'leader' && creatures.find(c => c.id === goal.id);
  if (leader && alive(leader)) return `${leader.name} was still up, with ${leader.hp} of ${leader.maxHp} HP left.`;
  const [last, ...more] = creatures.filter(c => c.side === 'foe' && alive(c)).sort((a, b) => a.hp - b.hp);
  if (!last) return 'The party fell before the next reinforcements arrived.';
  if (!more.length) return `${last.name} was the last one up, with ${last.hp} HP left.`;
  if (last.hp === last.maxHp && more.every(c => c.hp === c.maxHp)) return `${more.length + 1} enemies were still standing.`;
  return `${more.length + 1} enemies were still up. ${last.name} had the least HP left (${last.hp}).`;
}

function turningPoint(e: Encounter) {
  const fall = e.lastFall;
  if (!fall || alive(e.get(fall.id))) return;
  const { name, maxHp } = e.get(fall.id), { round, attacker, cause, damage, crit } = fall;
  const when = `Round ${round}. `;
  if (cause === 'playback') return when + `Playback caught ${name} for ${damage} damage. Move off the red circles before the round ends. The Receiver can get caught too.`;
  if (cause === 'express') return when + `The express caught ${name} for ${damage} damage. Leave the marked lane before the driver’s next turn.`;
  if (cause === 'oil') return when + `Burning oil dropped ${name} for ${damage} damage. Stay off the flames for two rounds.`;
  if (cause === 'reaction') return when + `${attacker} dropped ${name} with a reaction for ${damage} damage. Step away before running or casting.`;
  if (cause === 'parting') return when + `${attacker} dropped ${name} with a parting blow for ${damage} damage. Finish that foe from a distance.`;
  const limit = damage >= maxHp ? ` (${maxHp} HP at full health)` : '';
  if (attacker) return when + `${attacker} dropped ${name}${crit ? ' with a critical hit' : ''} for ${damage} damage${limit}.`;
  return when + `${name} fell after taking ${damage} damage${limit}.`;
}

function advice(e: Encounter) {
  const { goal, lastFall } = e;
  if (goal.kind === 'leader') {
    const leader = e.creatures.find(c => c.id === goal.id);
    if (leader && alive(leader)) {
      switch (leader.look.body) {
        case 'grandfather':
          if (e.winding.recovered) return `Grandfather wound back ${e.winding.recovered} HP. Each round, have one hero within 30 feet use Gear → Jam clock to stop him healing.`;
          break;
        case 'receiver':
          if (!e.playback.calls) return 'Once a round, one hero on red can use Gear → Return call. It clears their square and shocks the Receiver.';
          if (lastFall?.cause === 'playback') return;
          return 'At half health the Receiver marks a cross around each hero. Get off red before the round ends.';
        case 'night-shift': {
          const sheet = e.timeCards.report();
          const worker = sheet?.borrowed[0] ?? e.timeCards.waiting;
          if (worker && !sheet?.clocked.length) return `When ${worker}’s card comes loose, any hero can use Gear → Clock ${worker} out. It chills the stove and costs it an action.`;
          break;
        }
        case 'mudhook':
          return 'Keep a friend or a crate between you and the Mudhook to jam the chain. The kick hurts it. Electricity does too.';
      }
    }
  }
  if (goal.kind === 'relay' || goal.kind === 'signal' || goal.kind === 'winch') return;
  if (lastFall && (lastFall.cause || lastFall.damage >= e.get(lastFall.id).maxHp)) return;
  const bottles = e.creatures.filter(isHero).reduce((n, c) => n + (c.items['healing-potion'] ?? 0), 0);
  if (bottles) return `You had ${bottles} healing potion${bottles === 1 ? '' : 's'} left. Under Gear, spend one action to heal yourself or an adjacent friend.`;
}

export function lost(e: Encounter) {
  return [defeat(e), turningPoint(e), advice(e)].filter(Boolean).join(' ');
}
