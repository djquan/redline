import { SeededRng } from '../rules/core';
import { type Mate, MATES } from '../story/companions';

const call: Record<Mate, (name: string) => string> = {
  maren: name => `Behind me, ${name}!`,
  brannoch: name => `Lean on me, ${name}!`,
  grukka: name => `${name}! Down!`,
  pip: name => `Duck, ${name}!`,
  fizzwick: name => `My part, ${name}!`,
  ilyrene: name => `${name}, I see it!`,
};

export type Cue = 'crit' | 'drop' | 'low' | 'friend' | 'up';
type Lines = Partial<Record<Cue, string[]>>;

/** Things people say in a fight, by class. `friend` is said over somebody who just fell, `up` by whoever gets back on their feet. */
const HEROES: Record<string, Lines> = {
  fighter: {
    crit: ['That one’s staying hit.', 'I practiced that.', 'Again? No? Good.'], drop: ['Next.', 'Mind the body.', 'That’s one fewer to walk around.'],
    low: ['I’ve stood on worse legs.', 'Still up. Don’t look at the blood.'], friend: ['Get them up! I’ve got the front.', 'No. Not on my bridge.'], up: ['How long was I down? Don’t tell me.', 'Right. Where were we.'],
  },
  rogue: {
    crit: ['You weren’t using that.', 'Oh, was that important?', 'Sorry! Reflex.'], drop: ['He had it when I got here.', 'Dibs.', 'Nobody saw that.'],
    low: ['I’d like to go home now.', 'I have places to be. All of them elsewhere.'], friend: ['Hey. Hey! You still owe me money.', 'This is not the plan!'], up: ['Who’s been in my pockets?', 'I was resting.'],
  },
  cleric: {
    crit: ['Struck while hot.', 'That’s good iron.', 'Even the coals felt that.'], drop: ['Go easy, then.', 'Done and cooling.', 'May somebody else forgive you.'],
    low: ['A dent. It’ll hammer out.', 'I’ve had worse from my mother’s cooking.'], friend: ['Hold on. I’m coming, hold on.', 'You don’t get to stop yet.'], up: ['The fire’s not out.', 'He sent me back. Said I was arguing.'],
  },
  wizard: {
    crit: ['As predicted.', 'I’d like that written down.', 'Page forty. They laughed at page forty.'], drop: ['A closed question.', 'And that is why we show our work.', 'Peer review.'],
    low: ['I’m bleeding on my notes.', 'This is not a controlled environment.'], friend: ['No, no, I hadn’t accounted for that.', 'Somebody fix them! I only do the other thing!'], up: ['Fascinating. Unpleasant.', 'I’ve lost my place.'],
  },
  ranger: {
    crit: ['Right where it lives.', 'Told you to run.', 'Clean.'], drop: ['Trail ends here.', 'Had it coming.', 'Quarry down.'],
    low: ['It’s mostly mine. Mostly.', 'Now I’m annoyed.'], friend: ['Up! We don’t leave ours.', 'I’ll track what did that. It’s close.'], up: ['Bad place to sleep.', 'I smelled rain.'],
  },
  courier: {
    crit: ['Sign here.', 'Right on time.', 'That was the express.'], drop: ['Delivered.', 'No forwarding address.', 'Next house.'],
    low: ['Just round the corner.', 'I’m going to be late.'], friend: ['Wait for me!', 'I’ve got a letter here for you.'], up: ['Long way home.', 'Still on the clock.'],
  },
  bard: {
    crit: ['That’s going in the ballad!', 'Did everybody see that? Nobody look away again.', 'And THAT is the chorus!'], drop: ['Tough crowd.', 'No encores!', 'He’ll be in verse six. Briefly.'],
    low: ['I’m too famous for this.', 'Verse nine is about running away.'], friend: ['No sad songs! I don’t know any!', 'Get up, I’ve rhymed your name already!'], up: ['Did they miss me?', 'And the crowd goes mild!'],
  },
};
/** Foes with enough left upstairs to gloat when a hero goes down. */
const FOES: Record<string, string[]> = {
  'goblin-warrior': ['Shiny ones fall down too!', 'Mine! That one’s boots, mine!'], 'goblin-commando': ['Shiny ones fall down too!', 'Ha! Tall is just more to hit!'], 'goblin-pyro': ['Burned! Burned good!', 'More fire! Always more fire!'],
  'orc-scrapper': ['Who’s next in line?', 'Soft.'], 'orc-veteran': ['Good. Now a hard one.', 'I’ll remember that one.'], cultist: ['One more name for the road.', 'Mind the gap.'], 'rift-adept': ['Transfer complete.', 'You’ll like it where it goes.'],
  bandit: ['Shouldn’t have come down here.', 'Check the pockets.'], 'ruffian-foe': ['No fare, no ride.', 'Should’ve jumped the turnstile.'], 'archer-sentry': ['Got one.', 'Wind’s good tonight.'],
  'plague-zombie': ['…is this… the 8:47…', '…stand… to the right…'], wight: ['One toll.', 'Everybody pays.'], imp: ['Per my last scratch.', 'Initial here. And here.'],
};

/** Picks something for someone to say. Nobody repeats a line in a fight, and there's one remark a round, unless somebody falls or their guard steps in. */
export class Barks {
  private readonly said = new Set<string>();
  private spoke = 0;
  private readonly rng: SeededRng;
  constructor(seed = 1) { this.rng = new SeededRng(seed ^ 0x761ca); }

  protect(id: string, target: string, round: number) {
    const guard = MATES.find(m => m === id);
    return guard && this.say([call[guard](target.split(' ')[0]!)], round, true);
  }

  gloat(id: string, round: number) { return this.rng.next() < 0.5 ? this.foe(id, round) : null; }

  hero(cls: string, cue: Cue, round: number) { return this.say(HEROES[cls]?.[cue], round, cue === 'friend'); }
  foe(id: string, round: number) { return this.say(FOES[id], round); }

  private say(lines: string[] | undefined, round: number, always = false): string | null {
    const fresh = (lines ?? []).filter((x) => !this.said.has(x));
    if (!fresh.length || (this.spoke === round && !always)) return null;
    const line = fresh[Math.floor(this.rng.next() * fresh.length)]!;
    this.said.add(line); this.spoke = round;
    return line;
  }
}
