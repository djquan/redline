import type { Director, KnotsShot } from './director';
import { as } from './people';
import { firstName, type Mate, type World } from './world';
import type { Aid } from './aid';

function thread({ healer, patient, method, raised }: Aid) {
  const a = firstName(healer), b = firstName(patient);
  const when = raised ? `When ${b} fell` : `When ${b} was hurt`;
  switch (method) {
    case 'mail-tube': return `${when}, ${a} sent medicine down the blue tube. ${b} kept the red string from the parcel.`;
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

export async function twoKnots(d: Director, w: World) {
  const aid = w.tale.aid;
  if (!aid) return;
  const { patient, healer } = aid;
  if (!w.ours(patient) || !w.ours(healer)) {
    if (!w.has('two-knots')) delete w.tale.aid;
    return;
  }
  const acting: KnotsShot = { knots: [patient, healer], moment: 'thread' };
  if (w.has('two-knots')) {
    if (!w.has('knot-held') || !w.once('knot-thanks')) return;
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
