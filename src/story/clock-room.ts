import { dressMarket } from './porchlight';
import { porterSign } from './welcome';
import type { Chapter, Director, Speaker } from './director';
import { reflection } from './long-distance';
import { LUZ } from './market';
import { here } from './number-six';
import { JOAN } from './other-side';
import { DENISE } from './people';
import { FOURTH_ACT } from './school';
import { PORTER_NUMBER, GIFTS, type Gift, service, type Service } from './services';
import type { World } from './world';

async function upstairs(d: Director, w: World, em: Required<Speaker>) {
  await d.scene('loft', 'night', 'solo');
  await d.crowd([here(em, 'em', 6, 2, 4, 4)]);
  await d.look({ x: 5.45, y: 1.96 }, 1.08, { acting: { porter: 'key' } });
  await d.say(null, 'Three flights up. There’s a key in the door. A label on the string says NIGHT PORTER.');
  await d.look({ x: 5.45, y: 1.96 }, 1.08);
  await d.say(em, 'I got the job. When they close the shelter, I come on. See that bit of white in the window?');
  await d.look({ x: 6.06, y: 0.1 }, 0.74);
  await d.say({ ...em, acting: { porter: 'rope' } }, 'A pillowcase. So you can find the rope in the dark. Give it a tug downstairs and a bell goes off under my bed.');
  if (w.has('joe-offer')) await d.say(em, 'Joe wanted me for mornings. I told him about the bell. He says he’ll take me for the lunch rush if I’m up.');
  if (w.has('penny-found')) await d.say(em, w.has('penny-sent')
    ? 'When I get paid I’m buying your tea. I want to see if I like the chocolate better. I watched you drink every drop.'
    : 'I’m buying red wool with my first pay. I’ve worked out a scarf with two buttonholes. One at each end.');
  await porterSign(d, w, em);
  await d.look({ x: 8, y: 5 }, 0.47, { acting: { porter: 'plaque' } });
  await d.say(null, 'You help unpack. Three boxes, mostly newspaper. At the very bottom of the last one, a brass plaque. PLEASE LEAVE THE ROOM AS YOU FOUND IT.');
  await d.look({ x: 6, y: 2 }, 0.77);
  const choose = await d.choose(em, 'Well, that would be a shame. What shall we put up here?', (Object.keys(GIFTS) as Gift[]).map(key => ({
    id: key, text: GIFTS[key].offer, why: GIFTS[key].use,
  })));
  const key = choose.id as Gift;
  w.flag('loft-' + key);
  await d.showObject(`loft-${key}`, true);
  await d.say({ ...em, acting: { porter: key } }, GIFTS[key].reply);
  await d.look({ x: 6, y: 2 }, 0.77);
  const relation = await d.choose(em, 'There’s a line at the bottom of my lease. “In an emergency, notify.” Can I put you?', [
    { id: 'em-family', text: '“Yes. Under relationship, put family.”' },
    { id: 'em-friends', text: '“Of course. That’s what friends are for.”' },
    { id: 'em-local', text: '“I might be too far away. Ask somebody here in the market.”' },
  ]);
  w.flag(relation.id);
  if (relation.id === 'em-family') await d.say(em, 'I was hoping you’d say that. I’ve put it in very lightly in pencil.');
  else if (relation.id === 'em-friends') await d.say(em, 'I put “oldest friend.” I’ve known you all my life, and there’s almost two days of it now.');
  else await d.say(em, 'Luz, then. She lent me the pillowcase. I’ll ask her when we go down.');
  w.flag('em-home');
  w.did('Em took the night porter’s job at Union Market. ' + GIFTS[key].home);
}

async function gloves(d: Director, w: World, em: Speaker, link: Service) {
  const station = w.dead('denise') ? JOAN : DENISE;
  const agent = { ...station, name: station.name + ' · on the phone' };
  if (link === 'post') {
    const counter = { x: 2.3, y: 5.15 };
    await d.look(counter, 0.83, { acting: 'six-fingers' });
    await d.say(null, 'Em puts a piece of paper under the pen and draws a yellow glove. Six fingers. The pen draws it again. Five.');
    await d.look(counter, 0.83, { acting: 'five-back' });
    await d.say(em, 'She’s there. Look. Every night I’d put an extra finger on the glass and she’d rub it out.');
    await d.look(counter, 0.83, { acting: 'cleaning-bill' });
    await d.say(null, 'In beautiful backwards writing, “You owe me a week’s cleaning.” Em moves their thumb. Underneath, in much smaller letters, “Missed you.”');
    await d.look(counter, 0.83);
  } else if (link === 'radio') {
    await d.say(em, 'Good evening. If you’re wearing yellow gloves and you work nights on the inside of a window, would you please bang on the glass?');
    await d.say(agent, 'I’ve got one here at Farragut North. Hold on, I’ll get the mike up to the window.');
    await d.look({ x: 2, y: 6 }, 0.63, { acting: 'little-laugh' });
    await d.cue('glass-taps');
    await d.say(null, 'Three sharp blows, an almighty squeak and a little laugh. Em puts both hands over their mouth.');
  } else {
    await d.say({ ...agent, acting: 'porter-call' }, 'Right. Phone against the window, just like you asked. If anybody needs me I’ll be over by the stairs.');
    await d.say({ ...em, acting: 'porter-call' }, 'Are you there? It’s me. Six Fingers.');
    await d.look({ x: 2, y: 6 }, 0.63, { acting: 'wet-scarf' });
    await d.say(null, 'Em turns away. When the curtain opens again there’s a wet patch on the shoulder of the red scarf.');
  }
}

async function downstairs(d: Director, w: World, em: Required<Speaker>) {
  const link = service(w.tale.flags) ?? 'calls';
  await d.scene('market', 'night', 'solo');
  await dressMarket(d, w);
  await d.showObject(`service-${link}`, true, false);
  await d.crowd([here(em, 'em', 2, 6, 2, 5), here(LUZ, 'luz', 4, 5, 2, 6)]);
  await d.look({ x: 2.3, y: 5.15 }, 0.83);
  await d.say(LUZ, w.has('em-local') ? 'Of course I’ll sign. They’re just opening the line. You’d better hurry.'
    : 'You’re first up tonight, Em. Who are we looking for?');
  await d.say(em, 'There’s a woman at Farragut North. She cleans the windows. At the end of her shift she goes home, but her reflection goes on doing the insides.');
  await d.say(em, 'She used to come and sit with me. I never got to tell her I was leaving.');
  await gloves(d, w, em, link);
  w.flag('yellow-gloves');
  await d.say(em, 'I asked if she wanted to come through. She likes it in there. She’s got the whole station to herself for four hours a night.');
  await d.say(em, 'But there’s a man seven windows down with a suitcase. He’s been trying to get our attention for a week.');
  await d.look({ x: 3, y: 5.62 }, 0.65);
  await d.say(LUZ, 'Give him your number, Em. I’ll put him straight through to the clock room.');
  await d.look({ x: 3, y: 5.62 }, 0.65, { acting: 'first-caller' });
  await d.say(null, 'Em takes out the little slip from the Receiver. ' + PORTER_NUMBER + '. A finger on the last digit. Three. Somewhere above you a phone rings.');
  await d.cue('ringback');
  await d.say(em, 'That’s mine! I’ll go up and get it. Wait for me.');
  w.did('Em found the friend who kept them company behind the glass. Seven windows down, a man needs a hand.');
}

export const CLOCK_ROOM: Chapter = {
  id: 'clock-room', title: 'The Night Porter', place: FOURTH_ACT,
  lead: w => w.has('em-home') ? 'Help Em reach the woman in the yellow gloves.' : 'Help Em move in above Union Market.',
  async play(d, w) {
    const em = reflection(w);
    await upstairs(d, w, em);
    await downstairs(d, w, em);
  },
};
