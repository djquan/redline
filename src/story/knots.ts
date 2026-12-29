import type { Director, KnotsShot } from './director';
import { as } from './people';
import { firstName, type Mate, type World } from './world';
import type { Aid } from './aid';

function thread({ healer, patient, method, raised }: Aid) {
  const a = firstName(healer), b = firstName(patient);
  const when = raised ? `When ${b} fell` : `When ${b} was hurt`;
  switch (method) {
    case 'mail-tube': return `${when}, ${a} sent medicine down the blue tube. ${b} kept the red string from the parcel.`;
    case 'rescue-lamp': return `${when}, ${a} came running with the Rescue Lamp. Tonight ${b} unpicks the red cord from its handle. There’s just enough for two wrists.`;
    case 'tiffin': return `${when}, ${a} opened Tomas’s lunch tin. ${b} has been picking a red thread out of the napkin ever since.`;
    case 'quilt': return `${when}, ${a} tucked the patchwork quilt around the wound. Now ${b} has found a loose end of red wool.`;
    case 'house-call': return `${when}, ${a} got to work. With House Call the bleeding stopped so quickly there was red thread to spare.`;
    case 'healing': return `${when}, ${a} patched the wound. Tonight ${b} is unravelling a red cuff, an inch at a time.`;
  }
}

const offer: Record<Mate, string> = {
  maren: 'At the bridge we wore these in pairs. You could see a flash of red through the dust and know who needed you. Wrist, please.',
  brannoch: 'My hands shook after my first bad burn. Wouldn’t let anyone see. Here. Hold out your wrist and I’ll show you how I hid it.',
  grukka: 'We do this for the smallest in the pack. So we can find them in the snow. Give me your wrist. Yes, I know how tall you are.',
  pip: 'Hold still. I’m putting something on you. Good practice for me, doing it the other way round.',
  fizzwick: 'We tied these on before a show. If I dried up, the other fellow would sing my part. I know yours now. Give me your wrist.',
  ilyrene: 'I’ve had eleven years to think of a better way to say thank you. I’ve got as far as a piece of string. Could I borrow your wrist?',
};

const answer: Record<Mate, string> = {
  maren: 'Tighter. I don’t want to lose it getting the gauntlet off. Now let me do yours.',
  brannoch: 'There. How’s that? I can tie a fly small enough for a trout, but it’s been years since I made anything for a friend.',
  grukka: 'You left me enough for a second one. Good. Hold still. I need my teeth for this bit.',
  pip: 'You know, I can reach both your pockets from here. There. That’s yours done. You can check if you like.',
  fizzwick: 'My turn. Don’t talk for a second. I can’t do the rabbit going round the tree if somebody’s talking.',
  ilyrene: 'You’ve tied a granny knot. It’ll slip. Let me do both. No, wait. Leave mine the way you did it.',
};

const debt: Record<Mate, string> = {
  maren: 'You took a hit for me. Where I come from, that’s a debt. Name your price.',
  brannoch: 'I’d have gone down if you hadn’t seen me. Tell me what I owe you. Anything I can make, it’s yours.',
  grukka: 'You saw the blow before I did. That makes three things alive that can do that. What do I owe you?',
  pip: 'You saved my life. I’ve had a good look in both pockets and I’m afraid I’m going to have to owe you.',
  fizzwick: 'I had the last line all picked out. Then you stepped in. How do I pay you back for that?',
  ilyrene: 'There’s a table in the back of my book for settling debts. I can’t find an entry for what you did for me.',
};

const price: Record<Mate, string> = {
  maren: 'Take my watch tomorrow. Just the first hour. I want to know what it’s like to wake up in daylight.',
  brannoch: 'Sit with me while I mend my shirt. I’ve been putting it off. Gets quiet once the rest of you go to sleep.',
  grukka: 'Tell me if I snore. Everybody says I don’t. Everybody moves their bed.',
  pip: 'Next time somebody asks where I was, you were with me. Don’t ask when. I’ll give you a nudge.',
  fizzwick: 'When I get to the good bit, laugh. You’ll know it. I look at you every time.',
  ilyrene: 'Read to me. Anything. I’d like to get to the bottom of a page without knowing what’s coming.',
};

const paid: Record<Mate, { deed: (friend: string) => string; reply: string }> = {
  maren: {
    deed: friend => `${friend} took the first hour of Maren’s watch. When she woke, the sun was on her arm.`,
    reply: 'I counted the freckles from here to here. Lost count twice. Nobody came to get me.',
  },
  brannoch: {
    deed: friend => `${friend} sat up with Brannoch while he mended his shirt. They got all the way down one sleeve.`,
    reply: 'I did the other sleeve last week. Took me ten minutes. I reckon I can find us a pair of trousers for tomorrow.',
  },
  grukka: {
    deed: friend => `${friend} gave Grukka an honest account of the snoring. With a demonstration.`,
    reply: 'Both noises? At once? And you moved your bed closer?',
  },
  pip: {
    deed: friend => `Somebody asked where Pip had been. One little nudge and ${friend} could account for every minute.`,
    reply: 'Lovely work. One detail for next time. If we’d spent all morning fishing, at least one of us would smell of bait.',
  },
  fizzwick: {
    deed: friend => `Fizzwick looked up halfway through the joke. ${friend} was already laughing.`,
    reply: 'I had to stop. You do a little whistle when you laugh for real. I’ve been trying to get that whistle for weeks.',
  },
  ilyrene: {
    deed: friend => `${friend} read Ilyrene a page from a book someone left on the train. It began halfway through a wedding.`,
    reply: 'Slow down. She’s still got the ring on her tongue. How’s she going to say “I do”?',
  },
};

async function settle(d: Director, w: World, { patient, healer }: Aid, named?: Mate) {
  // The pool watch also counts as thanks. Only a separate conversation sets a price.
  const watch = w.has('pool-watch') && !w.has('knot-price');
  if (watch && !named) return;
  if (!w.once('knot-paid')) return;
  const speaker = watch && named ? named : patient, friend = speaker === patient ? healer : patient;
  const acting: KnotsShot = { knots: [speaker, friend], moment: 'bound' };
  const memory = watch
    ? `${firstName(speaker)} writes both names in the watch book. The last stroke of ${firstName(friend)}’s name loops back round the pair of them.`
    : paid[patient].deed(firstName(healer));
  const reply = watch ? 'There. Let him try and rub one of us out of that. Go on, it’s your turn to sleep.' : paid[patient].reply;
  await d.look({ x: 9, y: 9 }, 0.7, { acting });
  await d.say(null, memory);
  w.did(memory);
  await d.say({ ...as(speaker), to: as(friend), acting }, reply);
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}

/** Only the first three camps have a reckoning with departures and the pool. */
export async function twoKnots(d: Director, w: World, leaving?: readonly Mate[]) {
  const aid = w.tale.aid;
  if (!aid) return;
  const { patient, healer } = aid;
  if (!w.ours(patient) || !w.ours(healer)) {
    if (!w.has('two-knots')) delete w.tale.aid;
    else if (leaving) await emptyPlace(d, w, w.ours(patient) ? healer : patient, leaving);
    return;
  }
  const acting: KnotsShot = { knots: [patient, healer], moment: 'thread' };
  if (w.has('two-knots')) {
    const named = acting.knots.find(m => w.has('withdrew-' + m));
    if (leaving && named && w.once('pool-watch')) return keepWatch(d, w, named, named === patient ? healer : patient);
    if (!w.has('knot-held')) return;
    if (w.has('knot-thanks')) {
      if (!leaving) await settle(d, w, aid, named);
      return;
    }
    w.flag('knot-thanks');
    w.flag('knot-price');
    await d.say({ ...as(healer), to: as(patient), acting: { ...acting, moment: 'reply' } }, debt[healer]);
    await d.say({ ...as(patient), to: as(healer), acting: { ...acting, moment: 'bound' } }, price[patient]);
    await d.look({ x: 9.5, y: 7.5 }, 0.83);
    return;
  }
  await d.look({ x: 9, y: 9 }, 0.7, { acting });
  await d.say(null, thread(aid));
  await d.say({ ...as(patient), to: as(healer), acting: { ...acting, moment: 'offer' } }, offer[patient]);
  w.flag('two-knots');
  const who = firstName(patient), friend = firstName(healer);
  w.did(`${friend} healed ${who}. They tied red thread around each other’s wrists.`);
  await d.say({ ...as(healer), to: as(patient), acting: { ...acting, moment: 'reply' } }, answer[healer]);
  await d.look({ x: 9, y: 9 }, 0.7, { acting: { ...acting, moment: 'bound' } });
  await d.say(null, `Two Knots · Once a fight, ${who} can stop up to 4 damage when a hit would leave ${friend} at half health or less. Keep them within 10 feet and in sight.`);
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}

const vouch: Record<Mate, (name: string) => string> = {
  pip: name => `Hang on. Under my name. See where it’s rubbed out? ${name} did that. Saved my life.`,
  maren: name => `You’ve got me down as a passenger. You’d have me down as cargo if it weren’t for ${name}.`,
  brannoch: name => `Here. I’ve signed a book like that before. I’d be in yours twice if ${name} hadn’t caught me.`,
  grukka: name => `You keep a list of people who cheat you? Put ${name} down. I was yours for a breath there.`,
  fizzwick: name => `Has my name got a line through it? Thank ${name}. Came in right on cue.`,
  ilyrene: name => `I can account for that erasure. You entered my name a little prematurely. ${name} intervened.`,
};

const returnFavor: Record<Mate, (name: string) => string> = {
  pip: name => `Check mine while you’re in there. ${name} patched me up. You missed out on a perfectly good thief.`,
  maren: name => `${name} got to me first. See these knots? That’s how we find each other in a fight.`,
  brannoch: name => `I’ve still got a scar where ${name} put me back together. Want to see?`,
  grukka: name => `${name} mended me first. I was a poor patient. Ask anybody.`,
  fizzwick: name => `You should see what ${name} did for me. Look. Both arms still go all the way up.`,
  ilyrene: name => `And ${name} treated my injuries. If you’re keeping records I’d like them to be complete.`,
};

export async function appeal(d: Director, { patient, healer }: Aid) {
  await d.say({ ...as(healer), to: as(patient), acting: { knots: [patient, healer], moment: 'vouch' } }, vouch[healer](firstName(patient)));
  await d.say({ ...as(patient), to: as(healer), acting: { knots: [patient, healer], moment: 'confirm' } }, returnFavor[patient](firstName(healer)));
}

const gone: Record<Mate, (name: string) => string> = {
  maren: name => `I’ve walked half a mile down the road with ${name}. We agreed that was far enough. We stood there till the lamps came on.`,
  brannoch: name => `I gave ${name} my good coat. It was that or go along too. This way at least one of us is warm.`,
  grukka: name => `${name} stopped at the trees and put a hand up. I could see the red for a long time after I couldn’t see the hand.`,
  pip: name => `I’d put a little money away. It’s in the toe of ${name}’s spare boot. I hope it rattles.`,
  fizzwick: name => `I got three verses down the road with ${name}. I didn’t sing them. I just know how far three verses is.`,
  ilyrene: name => `I gave ${name} the map I made. I hope there are still some roads where I put them.`,
};

const dead: Record<Mate, (name: string) => string> = {
  maren: name => `I’m making up the roster. I’ve rubbed ${name} out twice. I keep writing the name back in.`,
  brannoch: name => `I could tie a hundred knots like this. There’s only the one ${name} tied. I’ve been keeping it well back from the fire.`,
  grukka: name => `Somebody sat here and I made them get up. I know ${name} won’t need the space. I do.`,
  pip: name => `I know three ways to get this thing off without cutting it. ${name} only knew the one. I’ll leave it on.`,
  fizzwick: name => `I’ve been trying to get ${name}’s voice right. I get the laugh, and I lose the rest of the sentence.`,
  ilyrene: name => `I could tell you the length of this thread to a tenth of an inch. I don’t know when ${name}’s birthday was.`,
};

async function emptyPlace(d: Director, w: World, missing: Mate, leaving: readonly Mate[]) {
  const here = w.knotPartner(missing), fate = w.bond(missing).standing;
  if (!here || (fate !== 'dead' && fate !== 'gone') || !w.once('one-knot')) return;
  const name = firstName(missing);
  const line = fate === 'dead' ? dead[here](name) : leaving.includes(missing) ? gone[here](name)
    : `I’m watching the road. If ${name} comes back, I want to be the first one there.`;
  await d.say({ ...as(here), acting: { knots: [here, missing], moment: 'alone' } }, line);
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}

const promise: Record<Mate, string> = {
  maren: 'I’ll take first watch. If you hear me walking past you, that’s all I’m doing. I’ll keep walking.',
  brannoch: 'Sit here with me on first watch. I’ll show you how to get the fire going without striking a spark.',
  grukka: 'I’ll take first watch. You sleep against my back. You’ll feel me get up before I’ve taken a step.',
  pip: 'I’m on first watch. I’ve got a pocketful of gravel. If I see anybody coming I’ll throw it at you. Gently.',
  fizzwick: 'You can have first watch if I can stay up with you. I know a very quiet song. It’s mostly rests.',
  ilyrene: 'I’ve put us both down for first watch. I know it only takes one. I’d like the company.',
};

async function keepWatch(d: Director, w: World, named: Mate, friend: Mate) {
  if (w.has('knot-held')) w.flag('knot-thanks');
  const knots: [Mate, Mate] = [friend, named];
  await d.say({ ...as(named), to: as(friend), acting: { knots, moment: 'reply' } },
    'At the pool, when you took my hand, I thought you were going to walk me over to him.');
  await d.say({ ...as(friend), to: as(named), acting: { knots, moment: 'bound' } }, promise[friend]);
  w.did(`${firstName(friend)} and ${firstName(named)} made their own arrangements for the night.`);
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}
