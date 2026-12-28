import { SPILLWAYS } from '../world/spillways';
import { LONG_HOUR, TURBINE } from './boiler-and-clock';
import type { Chapter, Director } from './director';
import { LUZ } from './market';
import { here } from './number-six';
import { VOICE, as } from './people';
import { TRANSFERS, type Line } from './plover';
import { BALL_FIELD, NINE_LOCKS } from './river-and-orchard';
import { FOURTH_ACT } from './school';
import type { World } from './world';

const plans: Record<Line, { effect: string; go: string; play: Chapter['play'] }> = {
  blue: { effect: 'Fin can put air into the tunnel. You could swim under the gate.', go: 'Open the Nine Locks', play: NINE_LOCKS },
  green: { effect: 'That pear tree drinks a river a day. You could cross on its roots.', go: 'Bring the orchard', play: BALL_FIELD },
  orange: { effect: 'Vera can turn the river into steam. You could power the lift.', go: 'Start the turbine', play: TURBINE },
  silver: { effect: 'The club can make an hour last a hundred years. You could stop the gate long enough to slip through.', go: 'Borrow an hour', play: LONG_HOUR },
};

function memory(w: World, line: Line) {
  switch (line) {
    case 'blue': return w.has('blue-ration') ? 'Fin’s wards are still taking turns to breathe.' : 'The divers have the pumps ready.';
    case 'green': return w.has('green-library') ? 'You’ve seen the way through the roots.' : 'Leon will need help directing traffic.';
    case 'orange': return w.has('orange-union') || w.has('orange-reversed') ? 'You’ve got friends on the other shift.' : 'Something is still burning in Furnace No. 3.';
    case 'silver': return w.has('soup-witness') ? 'Joe promised to stand up for you.' : 'Someone will have to give up an hour.';
  }
}

const open = (w: World) => SPILLWAYS.filter(s => w.has('spillway-' + s.id));

export async function controls(d: Director, w: World) {
  await d.scene('first', 'day');
  await d.showObject('first-controls', true);
  await d.showObject('first-alarm', true);
  for (const socket of open(w)) await d.showObject(`spillway-${socket.id}`, true);
  await d.crowd([here(LUZ, 'luz', 10, 5, 11, 7)]);
  await d.look({ x: 10.6, y: 5.9 }, 1.13);
}

async function instructions(d: Director, w: World) {
  await d.say(null, 'Luz has a screwdriver under the edge of the sun. The glass lifts a fraction. Four colored discs slide out of the floor.');
  await d.say(LUZ, 'You were talking to the box. I picked it up on the board at the market. I could only hear your half.');
  await d.say(VOICE, 'I can hear her perfectly well. Ask her if she’s got a pair of pliers.');
  await d.say(null, 'Luz hands you the pliers. You bend back a brass clip. Under it, a drawing of four pipes and two handles.');
  await d.say(LUZ, 'Two handles. We can send the river down any two lines. Half each. Then you can get down those stairs to Esther.');
  if (w.along('ilyrene')) await d.say(as('ilyrene'), 'We can look at all four. Once the water goes in, though, we’ll never get a handle back out.');
  await d.say(LUZ, 'Put a foot on a color and I’ll get you a connection. Find out what they can do before you pick. I’ll be here when you get back.');
  w.flag('found-spillways');
  w.did('Help two lines take the flood. Each will give you a different way into the signal box.');
}

async function choose(d: Director, w: World) {
  for (;;) {
    const left = SPILLWAYS.filter(s => !w.has('spillway-' + s.id));
    await d.look({ x: 10.5, y: 6 }, 1.25);
    const stop = await d.roam(left.map(s => ({
      id: 'inspect-' + s.id, label: s.label, at: { x: s.x, y: s.y }, height: 1.64,
    })));
    const route = left.find(s => stop === 'inspect-' + s.id)!;
    const plan = plans[route.id];
    const last = open(w).length > 0;
    const pick = await d.choose(LUZ, plan.effect + ' ' + memory(w, route.id), [
      { id: 'compare', text: 'Check another line.' },
      { id: 'pipe-' + route.id, text: plan.go + '.', why: last ? 'Commit the last handle' : 'Commit the first of two handles' },
    ]);
    if (pick.id !== 'compare') return route.id;
  }
}

const legs = ['Where the Water Goes', 'The Other Half'];
export const DIVERSION: Chapter[] = legs.map((title, i) => ({
  id: 'spillway-' + (i + 1), title, place: FOURTH_ACT,
  lead(w) {
    if (w.has('drained')) return 'Meet Luz by the stairs to the signal box.';
    const taking = TRANSFERS.find(l => w.has('divert-' + l.id) && !w.has('spillway-' + l.id));
    if (taking) return taking.line + ' Line · ' + plans[taking.id].go + '.';
    if (!w.has('found-spillways')) return 'Find out how to reach Esther below First Station.';
    return 'Choose two lines to take the river. ' + open(w).length + ' of 2 open.';
  },
  async play(d, w) {
    await controls(d, w);
    if (i === 0) await instructions(d, w);
    else {
      await d.say(VOICE, 'It’s level with the seat of my chair. I’ve marked it with a pencil. It hasn’t moved for a minute.');
      await d.say(LUZ, 'Good. We’ve stopped it rising. Pick a different line to bring it down.');
    }
    const id = await choose(d, w);
    w.flag('divert-' + id);
    await d.say(null, 'You push the handle home. The disc tilts like the first step of an escalator. You ride it down.');
    await plans[id].play(d, w);
    w.flag('spillway-' + id);
    await controls(d, w);
    const done = open(w).length === 2;
    const line = TRANSFERS.find(t => t.id === id)!;
    w.tell(line.line + ' Line open · ' + open(w).length + ' of 2');
    if (done) {
      w.flag('drained');
      await d.say(null, 'Both handles disappear into the floor. A long, low sucking noise comes up the stairwell.');
      await d.say(VOICE, 'My pencil mark’s dry. In case you were wondering, I’m the one in the red sweater.');
      await d.say(LUZ, 'Take this headset. When you get to the bottom, tell me what you see.');
      w.did('The water fell below the landing. Esther is wearing a red sweater. Luz is on the switchboard.');
    } else await d.say(LUZ, 'I can feel the water running under the tiles. Ask her if it’s made a difference.');
  },
}));
