import type { Director, Speaker } from './director';
import { TRAVELLER, WORKER } from './people';
import type { World } from './world';

export const VIOLET: Required<Speaker> = { name: 'Violet Reed', look: { ...TRAVELLER, hair: '#dad7ca', cloth: '#8c4471', accent: '#efa745', scale: 0.94 } };
export const LEN: Required<Speaker> = { name: 'Len Reed', look: { ...WORKER, hair: '#d6cdc3', cloth: '#435f67', features: ['beard', 'glow'] } };
const stand = { x: 10, y: 8 };

export function weatherWaiting(w: World) {
  return w.tale.letter?.id === 'seated' && (w.has('radio-line') || w.has('radio-air')) &&
    !w.full && !w.tale.ending && !w.has('volunteers') && !w.has('platform-blood') && !w.has('weather-passed') && !w.has('violet-door');
}

function bulletin(w: World) {
  if (w.has('street-peace')) return 'M STREET LAYS DOWN ARMS';
  if (w.dead('vane')) return 'WARDEN VANE KILLED';
  if (w.has('street-blood')) return 'SHOTS ON M STREET';
  if (w.has('minute-returned')) return 'LOCAL CALL LASTS ONE MINUTE';
  return 'NEXT TRAIN DUE AT 8:47';
}

/** A letter from a seated passenger gets Len a weather desk on this trip.
 * A living Violet can meet him at the door without having to give her name. */
export async function beforeBoarding(d: Director, w: World) {
  const board = { id: 'board', label: 'Step aboard', at: { x: 14, y: 4 } };
  if (!weatherWaiting(w)) {
    await d.roam([board]);
    return;
  }
  const id = await d.roam([
    { id: 'weather-desk', actor: 'extra-violet', label: 'Thursday’s paper', at: stand, height: 3 },
    { ...board, purpose: 'lead' },
  ]);
  if (id === 'board') { w.flag('weather-passed'); return; }

  const publicCall = w.has('radio-air');
  await d.look(stand, 0.62, { acting: { thursday: bulletin(w), publicCall } });
  await d.say(null, publicCall
    ? 'The second edition of The Passenger. “A street of umbrellas in Car Six.” Weather by Len Reed. The ink comes off on your thumb.'
    : 'The first edition of The Passenger. “Rain in Car Six.” Weather by Len Reed. Someone’s crossed out the word POSSIBLE.');
  await d.say({ ...VIOLET, acting: 'violet-reads' },
    'Len Reed. My husband. I’ve got a drawer full of letters to the editor that he never quite got round to sending. Look at him now.',
    'We’d had a row about who was getting up to shut the bedroom window. He went off to work without another word. That was the day he died.');
  await d.look(stand, 0.55, { acting: 'window-note' });
  await d.say(null, 'She takes an eyebrow pencil to the letters page. “It’s raining, Len. Your turn.”');
  w.flag('violet-door');
  w.did('You found Violet Reed on the platform. She wrote back to Len in Thursday’s paper and promised to help hold the doors.');
  await d.say({ ...VIOLET, acting: 'violet-reads' }, 'Will you pass it in? I’m staying out here. I can hold this door for you.');
  await d.roam([board]);
}

export async function weatherDesk(d: Director, w: World) {
  await d.look({ x: 4, y: 3 }, 0.57, { acting: 'late-edition' });
  await d.say(null, 'Len Reed elbows his way up to the door. You give him the paper. He holds it at arm’s length to read the small print.');
  await d.say({ ...LEN, acting: 'len-reads', to: VIOLET }, 'I did shut it, Vi. Before I went out. I went all the way back upstairs in my good boots.');
  await d.say({ ...VIOLET, acting: 'violet-replies', to: LEN }, 'I know. You left a print on the quilt.',
    'I opened it again. I wanted to hear you whistling on your way down the street.');
  w.flag('forecast-delivered');
  w.did('Len read Violet’s note. Across the threshold, he whistled her the first two bars.');
  await d.look({ x: 4, y: 3 }, 0.52, { acting: 'whistle-home' });
  await d.say(null, 'Len whistles the first two bars. Violet comes in on the note he always gets wrong.');
}

/** The weather desk has just enough type for one more story. */
export function lateEdition(w: World): [string, string] | undefined {
  if (!w.has('forecast-delivered')) return;
  switch (w.tale.ending) {
    case 'open': return ['DOORS OPEN', '900 STILL ABOARD'];
    case 'forward': return ['LAST CAR EMPTY', 'ALL 900 HOME'];
    case 'relieved': return w.has('eleven-off') ? ['ELEVEN GET OFF', 'SISTERS SAFE'] : ['NEW DRIVER', 'SAME OLD CAP'];
    case 'seated': return ['ALL TAKE TURNS', 'TEN MINUTES EACH'];
    case 'dean': return ['SCHOOL OPENS', '41,000 ENROL'];
    case 'terminus': return ['END OF THE LINE', 'TRACKS REMAIN'];
    case 'dark': return ['TRAINS HALTED', 'LIGHTS OUT'];
  }
}
