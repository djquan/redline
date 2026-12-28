import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Director, Speaker } from './director';
import { as, DENISE, TRAVELLER } from './people';
import type { World } from './world';

export const JO = { name: 'Jo', look: MONSTER_LOOKS.commuter! };
export const MARCUS: Required<Speaker> = { name: 'Marcus Okafor', look: { ...TRAVELLER, hair: '#17130f', cloth: '#8a8f99', features: ['glow'] } };
const caller = { ...MARCUS, name: 'Marcus · on the phone' };

export async function dialZero(d: Director, w: World, clerk: Speaker) {
  await d.cue('service');
  await d.say(clerk, 'Lost phone? Hold it to the mouthpiece. I can give you whoever called it last. No charge.');
  await d.cue('ringback');
  await d.look({ x: 14, y: 8 }, 0.5, { acting: 'call-back' });
  await d.say(null, 'On the wall, 8:46. In your hand, 8:47. It still says NO SERVICE. It rings anyway.');
  const answer = await d.choose(caller, w.has('marcus')
    ? 'Neecy? Did you get my message? Listen, we’ve been through the same station six times.'
    : 'Who’s this? Denise is my sister. I’m on the 8:47. It won’t let us off.', [
    { id: 'red-wave', text: '“See anyone in red headphones?”' },
    { id: 'say-it', text: '“Any message for Denise?”' },
  ]);
  w.flag(answer.id); w.flag('marcus'); w.flag('called-marcus');
  if (answer.id === 'red-wave') {
    await d.say(caller, 'Jo? Right here. She saw someone on the platform she thought she knew. Hang on. Jo, who did you see?', 'She says it was you.');
    w.did('Marcus found the passenger in red headphones. Look for Jo on the 8:47.');
  } else {
    await d.say(caller, 'Neecy, eat while it’s hot. I know you. You’re sitting there with two plates getting cold. Go on. I’ll stay on the line.');
    w.did('You saved a message from Marcus for Denise. Take her phone back to Farragut North.');
  }
  await d.say(null, 'The line goes dead. On the glass, a little row of blue bars. You play the call back. Every word is there.');
}

export async function returnPhone(d: Director, w: World) {
  if (!w.has('marcus') || !w.has('phone') || w.has('phone-returned')) return;
  const fizz = w.along('fizzwick') && w.dead('nettle') && !w.dead('dreg');
  if (fizz) await d.say(as('fizzwick'), 'May I? Nettle made me promise. I’d like to put it in her hand myself.');
  const recorded = w.has('called-marcus');
  w.flag('phone-returned');
  if (recorded) w.flag('denise-trusts');
  const handoff = fizz ? 'Fizzwick gives Denise her phone back.' : 'You give Denise her phone back.';
  w.did(handoff);
  await d.look({ x: 8, y: 10 }, 0.64, { acting: recorded ? 'voice-note' : 'returned-phone' });
  await d.say(null, handoff + (recorded ? ' She listens to the last few seconds twice.' : ' This time she has a hand free. Her thumb goes straight to the chip.'));
  if (recorded) await d.say({ ...DENISE, acting: 'listen-again' }, w.has('red-wave')
    ? 'Jo with the headphones? She always gets on at the far end. Sits by the window, next to… Wait a minute.'
    : 'Play it again. The way he says “go on.” That’s how he used to get me to go down the big slide. He’d go down first and wait.');
}
