import { claimant, taggedFind } from './claims';
import { improvise } from './improvise';
import { conversation } from './passengers';
import { BOONS, FINDS } from '../rules/boons';
import { MOST_HERO_POINTS, carried, restoreSpell } from '../rules/carry';
import { toCreature } from '../rules/character';
import { SeededRng, degreeOf, rollDice, rollDie } from '../rules/core';
import type { Creature } from '../rules/creature';
import { CONSUMABLES } from '../rules/data/gear';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import { CLOTHS, HAIRS, type Look, SKINS } from '../rules/look';
import type { Choice } from '../story/director';
import { type Rider, type Run, castings, rider } from './run';

/** What a hero gains or loses. Nobody drops below 1 HP or goes over a limit. */
interface Change { hp?: number; heroPoints?: number; potions?: number; /** Spells back. */ spells?: number }
/** `by` is whoever rolled, or whoever paid, or else the most hurt. */
interface Outcome { text: string; all?: Change; by?: Change; /** Something to keep, picked by the seed unless it's named. */ find?: true | string }
/** A choice either rolls, costs a potion, or simply happens. */
interface Way extends Choice { tool?: { item: string; holder: string }; tagged?: boolean; pays?: 'potion'; won: Outcome; lost?: Outcome }
export interface Passage { id: string; title: string; look?: Look; lines: string; ways: Way[]; /** Nothing to read afterward. */ brisk?: true }

const look = (o: Partial<Look> & Pick<Look, 'body'>): Look => ({ skin: SKINS[1]!, hair: HAIRS[1]!, cloth: CLOTHS[7]!, accent: CLOTHS[8]!, scale: 1, headgear: false, cape: false, features: [], ...o });

/** Things that happen between stations. */
export const PASSAGES: Passage[] = [
  {
    id: 'inspector', title: 'The fare inspector', look: { ...MONSTER_LOOKS.skeleton!, features: [...MONSTER_LOOKS.skeleton!.features, 'radio-vest'] },
    lines: 'A skeleton in a reflective vest works its way down the car with a clipboard. It has been checking fares since before it was a skeleton. It stops at you and holds out a hand.',
    ways: [
      { id: 'bluff', text: 'Show it any old card, with total confidence.', check: { skill: 'deception', dc: 15 }, won: { text: 'It studies the card, stamps the card, and stamps the back of your hand for good measure. You have never felt so official.', all: { heroPoints: 1 } }, lost: { text: 'It writes everyone up. The fine is collected on the spot, with the edge of the clipboard.', all: { hp: -3 } } },
      { id: 'pay', text: 'Offer it a potion instead.', pays: 'potion', won: { text: 'It uncorks the potion, sniffs, and tips the lot down its neck. All of it lands on the floor. Satisfied, it hands you a claim slip for the lost property box.', find: true } },
      { id: 'shrug', text: 'Turn out your empty pockets.', won: { text: 'It sighs, which is impressive without lungs, and moves on to an empty seat.' } },
    ],
  },
  {
    id: 'cabinet', title: 'In case of emergency',
    lines: 'A red cabinet on the wall says EMERGENCY EQUIPMENT. Somebody in a transit cap has taped a note beside it. “Key is with the station manager. Station manager is with God. Good luck.”',
    ways: [
      { id: 'pick', text: 'Pick the lock.', check: { skill: 'thievery', dc: 16 }, won: { text: 'The door swings open on two sealed flasks and a sandwich from another administration. You take the flasks.', by: { potions: 2 } }, lost: { text: 'The lock is wired to the rail. This was presumably somebody’s idea of a deterrent, and it works.', by: { hp: -6 } } },
      { id: 'force', text: 'Take the door off.', check: { skill: 'athletics', dc: 16 }, won: { text: 'The door comes off, and so does some of the wall. One of the flasks inside survives.', by: { potions: 1 } }, lost: { text: 'The cabinet wins. You’ll feel it in that shoulder for a while.', by: { hp: -4 } } },
      { id: 'leave', text: 'Leave it for somebody with a real emergency.', won: { text: 'You look around the car, and at yourselves, and wonder who that would be.' } },
    ],
  },
  {
    id: 'nurse', title: 'End of a double shift', look: look({ body: 'Rogue', skin: SKINS[4]!, hair: HAIRS[1]!, cloth: '#4f8f8a', accent: '#e8e2d2', features: ['satchel'] }),
    lines: 'A woman in green scrubs is asleep against the window with a full medical bag on her lap. According to her badge she got off shift two days ago. She has missed her stop by some distance.',
    ways: [
      { id: 'wake', text: 'Wake her, very gently.', check: { skill: 'diplomacy', dc: 15 }, won: { text: 'She takes one look at you and says “Sit.” You all sit. She works down the row without another word, and she is extremely good.', all: { hp: 8 } }, lost: { text: 'She wakes up swinging. Then she sees what she’s hit, apologizes, and patches it, along with whoever is closest.', all: { hp: 2 } } },
      { id: 'borrow', text: 'Borrow a few bandages and leave a note.', check: { skill: 'medicine', dc: 15 }, won: { text: 'You know what you’re looking for, and you put the rest back the way you found it. The note says thank you.', all: { hp: 5 }, by: { potions: 1 } }, lost: { text: 'You come away with a blood pressure cuff and a deep sense of shame.' } },
      { id: 'sleep', text: 'Let her sleep. Sit down too.', won: { text: 'Ten minutes, and nobody says a word. It’s the best part of the night.', all: { hp: 3 } } },
    ],
  },
  {
    id: 'tourist', title: 'A family from out of town', look: look({ body: 'Barbarian', skin: SKINS[0]!, hair: HAIRS[3]!, cloth: '#b8433a', accent: '#e8e2d2', features: ['satchel'], scale: 0.98 }),
    lines: 'A man in a matching set of family T-shirts, minus the family, unfolds a map across all of you. He’d like to know which stop is best for the museums, and whether it’s always like this.',
    ways: [
      { id: 'map', text: 'Work out where he actually is.', check: { skill: 'society', dc: 15 }, won: { text: 'You find him on the map, then find his family two cars down. He’s so grateful that he empties his gift shop bag into your arms.', find: true }, lost: { text: 'You send him the wrong way with complete confidence, like everyone who has ever lived here.' } },
      { id: 'escort', text: 'Walk him down the train yourselves.', won: { text: 'Something in the next car takes an interest in the T-shirt. You discourage it. His children applaud, and they want to see it again.', all: { hp: -3, heroPoints: 1 } } },
      { id: 'yes', text: 'Tell him it’s always like this.', won: { text: 'He writes that down.' } },
    ],
  },
  {
    id: 'circle', title: 'The quiet car',
    lines: 'Somebody has chalked a circle on the floor of the quiet car, got nearly all the way round, and left in a hurry. It’s humming. An empty robe is folded on the seat with a paperback on top.',
    ways: [
      { id: 'finish', text: 'Close the circle, the right way this time.', check: { skill: 'arcana', dc: 15 }, won: { text: 'The hum drops into a chord, and everything you’ve cast tonight comes back a little easier.', all: { spells: 1 }, by: { heroPoints: 1 } }, lost: { text: 'It closes on its own, faster than you do.', by: { hp: -6 } } },
      { id: 'bless', text: 'Say something kind over the robe.', check: { skill: 'religion', dc: 15 }, won: { text: 'The humming stops. The car gets warmer, by about the amount one person would.', all: { hp: 6 } }, lost: { text: 'The words come out in the wrong order. The robe is polite about it.' } },
      { id: 'scuff', text: 'Scuff it out and move down.', won: { text: 'The chalk comes up on your boots. For the next two stops, your footsteps are in tune.' } },
    ],
  },
  {
    id: 'rats', title: 'Local residents', look: MONSTER_LOOKS.rat!,
    lines: 'Three rats are dragging a bicycle courier’s satchel along the aisle, with great purpose and no plan for the step at the end. They notice you noticing.',
    ways: [
      { id: 'trade', text: 'Offer them your lunch for it.', check: { skill: 'nature', dc: 14 }, won: { text: 'There’s a short conference. They take the lunch, and leave you the satchel and what’s in it.', find: true }, lost: { text: 'They take the lunch. They also keep the satchel. You have been handled by professionals.' } },
      { id: 'lift', text: 'Lift the satchel off them quietly.', check: { skill: 'stealth', dc: 15 }, won: { text: 'They’re still pulling when you’re three seats away. Inside is a flask, well wrapped.', by: { potions: 1 } }, lost: { text: 'It turns out there were more than three.', by: { hp: -4 } } },
      { id: 'door', text: 'Hold the door for them.', won: { text: 'The last one stops on the step and looks back. You’re almost sure that was a nod.', by: { heroPoints: 1 } } },
    ],
  },
  {
    id: 'speaker', title: 'This is your operator',
    lines: 'The speaker over the door is trying to say something. You catch “next station”, and “do not”, and a long hiss that might be “lean on” or might be “breathe”.',
    ways: [
      { id: 'answer', text: 'Answer it, in the announcer’s voice.', check: { skill: 'performance', dc: 15 }, won: { text: '“Copy that, seven-oh-four,” says the speaker, clear as a bell, and it reads you every platform between here and the end. You know what’s coming, for once.', all: { heroPoints: 1 } }, lost: { text: 'The speaker takes offense at a volume you can feel in your teeth.', all: { hp: -2 } } },
      { id: 'mend', text: 'Open the panel and fix the wiring.', check: { skill: 'crafting', dc: 15 }, won: { text: 'Two wires, crossed. Behind them, somebody has hidden something they meant to come back for.', find: true }, lost: { text: 'You close the panel with one more loose wire than you opened it with. You were holding it at the time.', by: { hp: -4 } } },
      { id: 'ignore', text: 'Ignore it, like a local.', won: { text: 'Nobody has ever understood that speaker. Why start now?' } },
    ],
  },
  {
    id: 'monte', title: 'Find the lady', look: look({ body: 'Rogue', skin: SKINS[3]!, hair: HAIRS[5]!, cloth: '#5b3a22', accent: '#d8b13a', features: ['beard', 'tie'] }),
    lines: 'A man in a wide brown tie has three cards going on a folded newspaper. The front page says METRO OPENS TODAY. It’s dated March 1976, and it’s crisp. “Easy money,” he says. “Watch the queen.”',
    ways: [
      { id: 'palm', text: 'Take the queen before he moves it.', check: { skill: 'thievery', dc: 17 }, won: { text: 'He turns over three black tens and starts to laugh. “Been doing this for fifty years,” he says, and hands over the pot.', find: true }, lost: { text: 'He takes your hand off the newspaper, finger by finger, and keeps your luck.', by: { heroPoints: -1 } } },
      { id: 'mark', text: 'Play the mark until he gets greedy.', check: { skill: 'deception', dc: 16 }, won: { text: 'You lose twice, sadly. He doubles the pot, and you pick the queen without looking. He tips his hat.', all: { heroPoints: 1 } }, lost: { text: 'He has met every kind of mark there is, including that one.', by: { heroPoints: -1 } } },
      { id: 'pass', text: 'Keep your hands in your pockets.', won: { text: '“Smart,” he says, a little sadly. “Nobody’s smart anymore.”' } },
    ],
  },
  {
    id: 'child', title: 'Unaccompanied', look: look({ body: 'Rogue', skin: SKINS[2]!, hair: HAIRS[0]!, cloth: '#c98a3e', accent: '#35568a', features: ['satchel'], scale: 0.72 }),
    lines: 'A girl of about nine is sitting by herself with a backpack on both shoulders. She isn’t lost, she says. She’s waiting for the monsters to finish, and do you have any snacks?',
    ways: [
      { id: 'story', text: 'Tell her how the fight went, with voices.', check: { skill: 'performance', dc: 14 }, won: { text: 'She makes you do the skeleton twice. By the second time you half believe you were that brave.', all: { heroPoints: 1 } }, lost: { text: '“That’s not how it went,” she says. “I was watching through the door.”' } },
      { id: 'trail', text: 'Work out which way her people went.', check: { skill: 'survival', dc: 15 }, won: { text: 'Two cars up, behind a barricade of strollers. Her grandmother looks you over, says something under her breath, and presses a thing into your hands.', find: true }, lost: { text: 'You lead her confidently to a broom closet. She takes it from there.' } },
      { id: 'snack', text: 'Sit with her and share what you have.', won: { text: 'Trail bread, it turns out, is “kind of like a granola bar.” It’s nice to sit down.', all: { hp: 3 } } },
    ],
  },
  {
    id: 'mirror', title: 'The window seat',
    lines: 'The tunnel outside is black, and the window shows you the car behind you. In the reflection there’s one more of you than there should be. It’s sitting in the back, and it hasn’t looked up yet.',
    ways: [
      { id: 'name', text: 'Work out what sort of thing does this.', check: { skill: 'occultism', dc: 15 }, won: { text: 'It’s an echo, and echoes trade. You hold up something of yours to the glass, and find something else in your hand when you lower it.', find: true }, lost: { text: 'It looks up. It has your face, and it’s disappointed.', by: { hp: -5 } } },
      { id: 'stare', text: 'Stare it down.', check: { skill: 'intimidation', dc: 15 }, won: { text: 'It drops its eyes first. You ride on a little taller than you got in.', by: { heroPoints: 2 } }, lost: { text: 'It has all night, and no eyelids.', all: { hp: -2 } } },
      { id: 'away', text: 'Stop looking at the window.', won: { text: 'Everyone studies the floor until the next set of lights. Nobody counts heads out loud.' } },
    ],
  },
  {
    id: 'mechanic', title: 'Out of service', look: look({ body: 'Rogue', skin: SKINS[4]!, hair: HAIRS[0]!, cloth: '#c7772e', accent: '#e8e2d2', features: ['radio-vest', 'hard-hat'] }),
    lines: 'The train stops between stations. A track worker in an orange vest climbs in through the end door, sees the swords, and decides you’ll do. There’s something on the coupling, she says, and it’s chewing.',
    ways: [
      { id: 'pull', text: 'Go down there and pull it off.', check: { skill: 'athletics', dc: 15 }, won: { text: 'It comes away in the end, with some of the train. She gives you what it was chewing, which she says is yours now, legally.', find: true }, lost: { text: 'It comes away, and so does some of you.', by: { hp: -6 } } },
      { id: 'squeeze', text: 'Crawl under and cut it loose.', check: { skill: 'acrobatics', dc: 15 }, won: { text: 'In, out, and one very surprised noise. She hands you the flask from her lunchbox and doesn’t say what’s in it. It’s a healing potion.', by: { potions: 1, heroPoints: 1 } }, lost: { text: 'You get your arm back with most of the sleeve.', by: { hp: -4 } } },
      { id: 'wait', text: 'Wait until it’s full.', won: { text: 'It takes a while. When the train moves again, everyone has got their breath back.', all: { hp: 2 } } },
    ],
  },
  {
    id: 'knight', title: 'Priority seating', look: look({ body: 'Knight', skin: SKINS[1]!, hair: HAIRS[5]!, cloth: CLOTHS[5]!, accent: CLOTHS[2]!, cape: true, features: ['beard'] }),
    lines: 'An old knight of the Tollgate watch is sitting very upright in the priority seat, with one hand pressed to his side. He went down the Thornwood stair a month ago. He asks if this is the train to Thornwood.',
    ways: [
      { id: 'tend', text: 'See to the wound.', check: { skill: 'medicine', dc: 15 }, won: { text: 'It’s deep, but it’s clean. He watches you tie it off, then unbuckles something from his belt. “I won’t need it sitting down,” he says.', find: true }, lost: { text: 'You do what you can. He thanks you as though it were more.', by: { heroPoints: 1 } } },
      { id: 'drink', text: 'Give him a potion.', pays: 'potion', won: { text: 'The color comes back to his face. He stands up, salutes, and rides the next stretch at the door with his sword drawn, so the rest of you can sit.', all: { hp: 6, heroPoints: 1 } } },
      { id: 'tell', text: 'Tell him it’s the next stop.', won: { text: 'He nods and settles his cloak. He’ll ask the next people the same thing.' } },
    ],
  },
];

/** The scene between stations: not answered yet, or answered and waiting to be read. */
export interface Aboard {
  way?: string; die?: number; passed?: boolean; by?: string;
  /** Actual changes in seat order, frozen before anyone can drink or take the find. */
  changes?: Required<Change>[];
}

export function validChanges(changes: Aboard['changes'], seats: number) {
  return changes === undefined || (Array.isArray(changes) && changes.length === seats &&
    changes.every(c => c && [c.hp, c.heroPoints, c.potions, c.spells].every(Number.isSafeInteger)));
}

/** Every ride starts with a choice of finds. */
function lostProperty(run: Run): Passage {
  const rng = new SeededRng(run.seed ^ 0x1057), party = run.riders.map(rider), box = FINDS.filter((b) => party.some((c) => BOONS[b]!.fits(c)));
  const three = Array.from({ length: 3 }, () => box.splice(Math.floor(rng.next() * box.length), 1)[0]!);
  const tag = taggedFind(run.seed, three);
  return {
    id: 'box', title: 'Lost property', brisk: true, lines: 'There’s a cardboard box on the platform, marked LOST PROPERTY. Somebody has added PLEASE TAKE ONE, and somebody else has underlined ONE.',
    ways: [...three.map((id): Way => ({ id, tagged: tag === id, text: `${BOONS[id]!.name}. ${BOONS[id]!.text}`, won: { text: '', find: id } })), { id: 'none', text: 'Leave it. Somebody might come back for it.', won: { text: '' } }],
  };
}

/** Which scene is playing. A ride never sees the same one twice. */
export function passageOf(run: Run): Passage {
  if (!run.cleared) return lostProperty(run);
  if (run.passenger && run.cleared % 2) return conversation(run.passenger, run.cleared);
  const rng = new SeededRng(run.seed ^ 0x5eed), deck = [...PASSAGES];
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [deck[i], deck[j]] = [deck[j]!, deck[i]!]; }
  return improvise(deck[run.cleared % deck.length]!, run.riders);
}

/** A personal choice names its actor. Otherwise the most skilled party member rolls. */
export function bestAt(way: Choice, party: Creature[]) {
  const { skill, by } = way.check!;
  return party.find(c => c.id === by) ?? party.reduce((a, b) => b.skills[skill] > a.skills[skill] ? b : a);
}
export const payer = (party: Creature[]) => party.filter((c) => c.items['healing-potion']).sort((a, b) => b.items['healing-potion']! - a.items['healing-potion']!)[0];
export const affordable = (way: Way, party: Creature[]) => !way.pays || !!payer(party);

/** Show the terms for a sure thing without giving away the result of a roll. */
export function termsOf(way: Way, party: Creature[]) {
  if (way.pays) {
    const from = payer(party);
    return from ? `Costs 1 of ${from.name}’s potions` : 'You need a healing potion';
  }
  if (!way.why) return;
  if (way.tool) {
    if (way.won.find) return 'A new find';
    if (way.won.by?.potions) return '+1 potion';
    if (way.won.all?.spells) return party.some(c => c.caster) ? 'Recover up to one spent spell per caster' : 'No caster in the party';
  }
  const { hp, heroPoints } = way.won.all ?? {};
  if (hp) {
    const injured = party.filter(c => c.hp < c.maxHp);
    if (!injured.length) return 'Everyone is already at full health';
    const [only] = injured;
    if (only && injured.length === 1) return `${only.name} recovers ${Math.min(hp, only.maxHp - only.hp)} HP`;
    return `${injured.length} riders can recover up to ${hp} HP each`;
  }
  if (heroPoints) {
    const room = party.filter(c => c.heroPoints < MOST_HERO_POINTS);
    if (!room.length) return `Everyone already has ${MOST_HERO_POINTS} Hero Points`;
    if (room.length < party.length) return room.map(c => c.name).join(' and ') + (room.length === 1 ? ' gains' : ' gain') + ' a Hero Point';
  }
  return way.tool ? 'A Hero Point each' : way.why;
}

export const outcomeOf = (run: Run): Outcome => { const { way, passed } = run.aboard!, w = passageOf(run).ways.find((x) => x.id === way)!; return passed === false ? w.lost! : w.won; };

function apply(r: Rider, change: Change) {
  const c = rider(r);
  if (change.hp) c.hp = Math.max(1, Math.min(c.maxHp, c.hp + change.hp));
  if (change.heroPoints) c.heroPoints = Math.max(0, Math.min(MOST_HERO_POINTS, c.heroPoints + change.heroPoints));
  if (change.potions) c.items['healing-potion'] = (c.items['healing-potion'] ?? 0) + change.potions;
  const state = carried(c);
  if (change.spells) {
    const full = toCreature(r.build).caster;
    for (let i = 0; i < change.spells; i++) restoreSpell(state, full);
  }
  r.state = state;
}

/** On a regular departure the clerk will take one flask in exchange for a familiar find. */
export function requestFind(run: Run, album: string[], id: string): boolean {
  if (run.day !== null || run.express || run.at !== null || run.cleared || !run.aboard || run.aboard.way ||
      run.found || run.passenger || run.claim || !FINDS.includes(id) || !album.includes(id)) return false;
  const party = run.riders.map(rider), from = payer(party);
  if (!from || !party.some(c => BOONS[id]!.fits(c))) return false;
  apply(run.riders[party.indexOf(from)]!, { potions: -1 });
  run.aboard = null;
  run.found = id;
  if (claimant(id)) run.claim = { item: id };
  return true;
}

/** Whose potion somebody would drink between fights: their own first, then whoever has the most to spare. */
export const flaskFor = (party: Creature[], to: Creature) => (to.hp >= to.maxHp ? undefined : to.items['healing-potion'] ? to : payer(party));

export function drink(run: Run, to: number) {
  const party = run.riders.map(rider), from = flaskFor(party, party[to]!);
  if (!from) return;
  const left = party.reduce((t, c) => t + (c.items['healing-potion'] ?? 0), 0);
  apply(run.riders.find((r) => r.build.id === from.id)!, { potions: -1 });
  apply(run.riders[to]!, { hp: rollDice(new SeededRng(run.seed + run.cleared * 104729 + left), CONSUMABLES['healing-potion']!.heal!) });
}

/** Settles a scene. The roll follows from the ride's seed, so leaving and coming back doesn't change it. */
export function settle(run: Run, id: string) {
  if (!run.aboard || run.aboard.way || run.found) return;
  const p = passageOf(run), index = p.ways.findIndex(x => x.id === id), way = p.ways[index];
  if (!way) return;
  const party = run.riders.map(rider), rng = new SeededRng(run.seed + run.cleared * 7919 + index + 1);
  if (!affordable(way, party)) return;
  const by = way.tool ? party.find(c => c.id === way.tool!.holder)!
    : way.check ? bestAt(way, party)
    : way.pays ? payer(party)!
    : party.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a));
  const die = way.check ? rollDie(rng, 20) : 0;
  run.aboard = { way: id, by: by.id, ...(way.check ? { die, passed: degreeOf(die, die + by.skills[way.check.skill], way.check.dc) >= 2 } : {}) };
  const { all, by: own, find } = outcomeOf(run), payee = run.riders.find((r) => r.build.id === by.id)!;
  if (way.pays) apply(payee, { potions: -1 });
  if (all) for (const r of run.riders) apply(r, all);
  if (own) apply(payee, own);
  if (all || own || way.pays) run.aboard.changes = run.riders.map((seat, i) => {
    const before = party[i]!, after = rider(seat);
    return {
      hp: after.hp - before.hp, heroPoints: after.heroPoints - before.heroPoints,
      potions: (after.items['healing-potion'] ?? 0) - (before.items['healing-potion'] ?? 0),
      spells: castings(after) - castings(before),
    };
  });
  if (way.tagged) run.claim = { item: id };
  if (typeof find === 'string') run.found = find;
  else if (find) {
    const taken = new Set(run.riders.flatMap((r) => r.boons)), fits = FINDS.filter((b) => b !== run.claim?.item && !taken.has(b) && party.some((c) => BOONS[b]!.fits(c)));
    run.found = fits[Math.floor(rng.next() * fits.length)] ?? null;
  }
  if (run.passenger) run.passenger.replies.push(index ? 1 : 0);
  if (p.brisk) run.aboard = null;
}

/** What the party actually got, including the cost. Older saves lack a receipt. */
export function tellOutcome(run: Run): string {
  const { all, by, find } = outcomeOf(run), { changes } = run.aboard!;
  const lines: string[] = [];
  if (changes) {
    const report = (key: keyof Change, gain: string, loss: string, unit: string, capped?: string) => {
      const first = changes[0]![key], same = changes.every(d => d[key] === first);
      if (same && !first && capped && (all?.[key] || by?.[key])) lines.push(capped);
      for (const [i, d] of changes.entries()) {
        const n = d[key];
        if (!n || (same && i)) continue;
        const who = same && changes.length > 1 ? 'Everyone' : run.riders[i]!.build.name;
        const plural = Math.abs(n) !== 1 && unit !== 'HP' ? 's' : '';
        lines.push(`${who} ${n > 0 ? gain : loss} ${Math.abs(n)} ${unit}${plural}`);
      }
    };
    report('potions', 'received', 'spent', 'potion');
    report('hp', 'recovered', 'lost', 'HP', (all?.hp ?? by?.hp ?? 0) > 0 ? 'Everyone was already at full health' : 'No HP lost');
    report('spells', 'recovered', 'spent', 'spell', 'No spent spells to recover');
    const cap = by?.heroPoints ? 'No change in Hero Points' : `Everyone already had ${MOST_HERO_POINTS} Hero Points`;
    report('heroPoints', 'gained', 'lost', 'Hero Point', cap);
  }
  if (find && run.found) lines.push('You found ' + BOONS[run.found]!.name);
  return lines.map(line => line + '.').join(' ');
}
