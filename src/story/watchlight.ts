import { BOONS } from '../rules/boons';
import type { Bystander, Director } from './director';
import { VANE } from './people';
import type { World } from './world';

export const oneDown = { id: 'one-down', label: 'Fogged glass', model: 'watch-pane', at: { x: 4, y: 3 }, height: 3.9 };
const pike = {
  id: 'extra-pike', name: 'Oona Pike', at: { x: 5, y: 2 }, facing: oneDown.at,
  look: { ...VANE.look, cape: false, hair: '#b04930', cloth: '#296575', accent: '#e7af4e', features: ['glow' as const] },
};

export const lostWatch = [
  pike,
  ...([['#4d3528', '#ae6a51'], ['#c3af98', '#70473e'], ['#272131', '#ecbc8b']] as const).map(([hair, skin], i) => ({
    id: 'extra-watch-' + (i + 1), look: { ...pike.look, hair, skin },
  })),
];

/** Vic and his correspondent disagree about one down. Either word will fit. */
export async function crossword(d: Director, w: World, clerk: Bystander) {
  await d.look(oneDown.at, 0.6, { acting: { crossword: 'blank' } });
  await d.say(null, 'A train window, filed under W. On the glass, NIGHTLIGHT in Vic’s handwriting. The last T has a square of its own, squeezed in at the edge.');
  await d.crowd([clerk, pike]);
  await d.say({ ...pike, acting: 'pike' }, 'Oona Pike. Vane sent six of us down. Four of us are still here. You the one who got Vic up the steps?', 'He lent me his torch. You can see right into the room where you’re standing. Coyle says there’s a man in there trying to mend a watch with pliers.');
  await d.look(oneDown.at, 0.6, { acting: { crossword: 'blank' } });
  await d.say(null, 'She breathes on the pane. Five empty squares come back. ONE DOWN. A way out of a dark place.');
  const taken = await d.choose({ ...pike, acting: 'pike' }, 'The woman in the kitchen sent us a word. Vic sent another. What would you put?', [
    { id: 'write-light', text: 'LIGHT. Leave the torch on for the next person.', why: 'Keep Pike’s Last Match · Dazzle the first foe to hurt you with a Strike' },
    { id: 'write-steps', text: 'STEPS. Show them the way up to the street.', why: 'Take a message to Vane · A peaceful way through M Street' },
  ]);
  const lit = taken.id === 'write-light';
  await d.look(oneDown.at, 0.56, { acting: { crossword: lit ? 'light' : 'steps' } });
  if (lit) {
    w.flag('pike-light');
    w.did('One down, LIGHT. Oona Pike left a torch burning for the next traveller and gave you her last match.');
    await d.say(null, 'You write LIGHT. Four little flames spring up on the far side of the glass. One stays by the bottom step. The other three start up the stairs.');
    w.find(w.you.id, 'last-match', BOONS['last-match']!.name);
    await d.say({ ...pike, acting: 'pike-lit' }, 'I’ll take first watch. Coyle’s bringing a chair. Here. My last match. I’ve been keeping it dry behind my ear.');
  } else {
    w.flag('pike-steps');
    w.did('One down, STEPS. Oona Pike sent her empty lamp up to Warden Vane. Show it to her on M Street.');
    await d.say(null, 'You write STEPS. Two short flashes and a long one. Four pairs of boots on the stairs. A brass handle knocks against the glass.');
    await d.say({ ...pike, acting: 'pike' }, 'Give Vane my lamp. Ask her how much oil we’d have needed to get home. She’ll know. She measured it out herself.');
  }
  await d.crowd([clerk]);
  await d.showObject('watch-pane', false);
}

export async function returnLamp(d: Director, w: World) {
  await d.look({ x: 15, y: 5 }, 0.51, { acting: 'pike-oil' });
  await d.say(null, 'You set Pike’s lamp down on the yellow line. “How much more oil would it have taken to get them home?”');
  await d.say({ ...VANE, acting: 'pike-oil' }, 'Half a cup.', 'She came back to the storehouse for it. I told her the barrel was dry. I could hear it slosh when I leaned against it.');
  w.flag('oil-returned');
  w.did('Vane took Pike’s lamp. Half a cup of oil would have brought the watch home.');
  await d.say({ ...VANE, acting: 'pike-oil' }, 'Tam. In my pack, next to the spare string. Fill this, please. Right up to the lip.');
}
