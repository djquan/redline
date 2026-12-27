import type { Sound } from '../audio/sound';
import type { Reunion } from '../render/lost-property';
import type { PassengerShot } from '../render/seatmates';
import type { Stage } from '../render/stage';
import type { Creature } from '../rules/creature';
import type { Look } from '../rules/look';
import { RAY } from '../story/people';
import type { Dialogue } from '../ui/dialogue';
import { SCENES, type Scene, buildGrid } from '../world/scenes';
import { claimant } from './claims';
import { PASSENGERS, farewell, type Passenger } from './passengers';
import { STAFF } from './retirement';
import { MOTORMAN, STATIONS, type Run } from './run';

/** The last stop shares Farragut’s layout, including the exact squares in saved fights. */
export function terminus(): Scene {
  const station = SCENES.metro!;
  return {
    ...station, name: STATIONS.at(-1)!,
    backdrop: station.backdrop?.map(p => p.prop === 'vault' ? { ...p, variant: 3 } : p),
    props: station.props.map(p => p.prop === 'pylon' || p.prop === 'train' ? { ...p, variant: 3 } : p),
  };
}

const gate = { x: 5, y: 10 };

export async function lastCall(stage: Stage, dialogue: Dialogue, run: Run, ready: boolean) {
  stage.converse('foe-0', run.riders[0]!.build.id, MOTORMAN.name);
  const first = STAFF[(run.signatures?.[0] ?? 0) - 1];
  const card = ready ? 'Is that a card? I know that handwriting. When I call the express, come stand beside me. That’s the only time I can take my hand off the brake.'
    : first ? `${first.memory} Takes three signatures to get me off this shift.`
    : 'No? Five stops I’ve carried you, and not one of you asked who was driving.';
  const shift = stage.driverShot('tickets');
  try {
    if (run.other) await dialogue.say(MOTORMAN, [`Which one of you is ${run.other}? Good. I’ve got a message for you.`, '“Made it home. They were still up.” That’s the whole thing. Came in on the other line.']);
    else if (run.been.includes('glass')) await dialogue.say(MOTORMAN, ['Mind your shoes. Some of that glass gets in the works and the clock runs backwards for a week.']);
    await dialogue.say(MOTORMAN, ['Tickets, please.', card, 'This train has never once gone back empty. Take your seats.'],
      ready ? 'When a train is due, stand beside him. Gear → Give the card costs two actions.' : undefined, [], shift?.page);
  } finally {
    shift?.dispose();
    stage.clearSpeaker();
  }
}

/** Clear the battlefield before the last passengers step onto the platform. */
export async function endOfLine(stage: Stage, dialogue: Dialogue, sound: Sound, run: Run, heroes: Creature[], retired: boolean, star: Pick<Creature, 'id' | 'name'> | null) {
  const lead = heroes[0]!.id;
  for (const c of heroes) {
    if (!c.hp) stage.units.get(c.id)?.actor.getUp();
    stage.hideRing(c.id);
  }
  for (const id of [...stage.units.keys()]) if (id !== 'foe-0' && !heroes.some(h => h.id === id)) stage.removeUnit(id);
  const driver = stage.units.get('foe-0')?.actor;
  driver?.lie(false);
  stage.hideRing('foe-0');
  stage.converse('foe-0', lead, MOTORMAN.name);
  const shift = stage.driverShot(retired ? 'retire' : 'relief');
  try {
    if (retired) {
      await dialogue.say(MOTORMAN, ['I thought they’d forgotten.']);
      stage.clearSpeaker();
      const card = stage.retirementCard(run.signatures ?? []);
      try {
        await dialogue.say(MOTORMAN, [run.signatures?.includes(4) ? 'Even the choir. They sang for me on my first day. I missed my stop.' : 'I’d better read the rest of these at home. It’s the print.']);
        card.fold();
        await dialogue.say(null, ['He folds the card along its old crease and tucks it behind his badge.']);
      } finally { card.dispose(); }
    } else {
      await dialogue.say(MOTORMAN, ['Well. End of the line, then.', 'Somebody has to drive it back.']);
    }
  } finally {
    shift?.dispose();
    stage.clearSpeaker();
  }
  if (!retired) stage.removeUnit('foe-0');
  stage.survey({ x: 5.5, y: 10.5 }, 0.64);
  await stage.openExit(true);
  stage.showObject('driver-cap', !retired);
  if (!retired) {
    const cap = stage.atGate('cap', star?.id);
    try {
      await dialogue.say(null, [star ? `He’s gone before the echo is. ${star.name} picks the cap up off the platform and sets it on the gate.` : 'When you come to, he’s gone. His cap is on the gate. Nobody remembers putting it there.']);
    } finally { cap?.dispose(); }
  }

  const grid = buildGrid(SCENES.metro!);
  const places = grid.cells.map((_, n) => ({ x: n % grid.w, y: Math.floor(n / grid.w) }))
    .filter(p => grid.open(p) && !heroes.some(c => c.pos.x === p.x && c.pos.y === p.y))
    .sort((p, q) => Math.hypot(p.x - gate.x, p.y - gate.y) - Math.hypot(q.x - gate.x, q.y - gate.y));
  async function arrive(id: string, look: Look) {
    const spot = places.shift()!;
    await stage.addFigure(id, look, spot, heroes[0]!.pos);
  }

  if (retired) stage.place('foe-0', places.find(p => p.y === 4)!);
  const departure = stage.lastDeparture();
  try {
    sound.play('doors');
    await stage.moveTrain(false);
    await dialogue.say(null, [retired
      ? 'For the first time, the Motorman watches his train leave. He takes the stairs two at a time.'
      : 'The train goes home with nobody aboard.']);
  } finally { departure.dispose(); }
  if (retired) stage.removeUnit('foe-0');
  else {
    await arrive('relief-driver', RAY.look);
    stage.converse('relief-driver', lead, RAY.name);
    const ray = stage.atGate('ray', 'relief-driver');
    try {
      await dialogue.say(RAY, ['Ray Castellano. I’m his relief. I was supposed to be here at eight. What year is it?']);
    } finally {
      ray?.dispose();
      stage.clearSpeaker();
    }
  }
  if (run.claim?.answer) {
    const owner = claimant(run.claim.item)!;
    const returned = run.claim.answer === 'return';
    let beat: Reunion, subject: string;
    if (owner.gift === 'thermos') {
      subject = 'daughter';
      beat = returned ? 'tea' : 'stitch';
      await arrive(subject, { ...owner.look, hair: '#48312a', cloth: '#669599', features: [] });
    } else if (owner.gift === 'coil') {
      subject = 'apprentice';
      beat = returned ? 'glove' : 'family';
      await arrive(subject, { ...owner.look, features: ['radio-vest'], cloth: '#df813f', scale: 0.92 });
      if (!returned) await arrive('electrician', { ...owner.look, features: [...owner.look.features, 'radio-vest'] });
    } else {
      subject = 'neighbour';
      beat = returned ? 'house' : 'window';
      await arrive(subject, {
        ...owner.look, cloth: '#e0bd62', scale: returned ? 0.72 : 1,
        hair: returned ? '#7c3c27' : '#998074', features: returned ? [] : ['glasses', 'beard'],
      });
    }
    const shot = stage.atGate(beat, subject);
    try {
      await dialogue.say(null, [owner.after[run.claim.answer]]);
    } finally { shot?.dispose(); }
  }
  if (run.passenger) {
    const person = PASSENGERS[run.passenger.id];
    const { scene, partner } = reunion(run.passenger, person.look);
    await arrive('seatmate', person.look);
    if (scene.with && partner) await arrive(scene.with, partner);
    const shot = stage.atGate(scene, 'seatmate');
    try {
      await dialogue.say(null, [`At Fort Totten, one last look back at ${person.name}.`, farewell(run.passenger)], undefined, [], shot?.page);
    } finally { shot?.dispose(); }
  }
}

/** The second ride remembers which cart and which walkie-talkie came home. */
function reunion({ id, replies, previous }: Passenger, look: Look): { scene: PassengerShot; partner?: Look } {
  const [first, second, last] = previous ?? replies;
  switch (id) {
    case 'pigeon': return {
      scene: { guest: id, with: 'hal', mail: previous ? 'letter' : second ? 'peas' : 'plane' },
      partner: { ...look, body: 'Mage', cloth: '#8d3745', skin: '#ca8d68', hair: '#d7cbbf', features: ['glasses', 'beard'] },
    };
    case 'nightshift': return {
      scene: { guest: id, with: 'luz', yellow: !first, nursery: !!previous, key: !!last, moon: !second },
      partner: { ...look, hair: '#472a24', cloth: '#bd583a', scale: 1, features: [] },
    };
    case 'corner': return {
      scene: { guest: id, with: 'lou', gym: previous ? (replies[0] ? 'steps' : 'light') : (second ? 'tin' : 'bell') },
      partner: { ...look, hair: '#251e26', cloth: '#306881', scale: 0.95, features: [] },
    };
    case 'supper': {
      const helper = previous ? 'schoolgirl' : first ? 'painter' : undefined;
      return {
        scene: {
          guest: id, sunrise: !!first, menu: !!second, bell: !!last, with: helper,
          places: previous ? (replies[2] ? 1 : 2) : 0,
        },
        partner: helper && {
          ...look, body: 'Rogue', scale: 0.75, hair: previous ? '#2c2534' : '#643524',
          skin: previous ? '#945538' : '#c17d54', cloth: previous ? '#35568a' : '#dfa44c', features: previous ? ['tie'] : [],
        },
      };
    }
  }
}
