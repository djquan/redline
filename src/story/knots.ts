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

export async function twoKnots(d: Director, w: World) {
  const aid = w.tale.aid;
  if (!aid || w.has('two-knots')) return;
  const { patient, healer } = aid;
  if (!w.ours(patient) || !w.ours(healer)) { delete w.tale.aid; return; }
  const acting: KnotsShot = { knots: [patient, healer], moment: 'thread' };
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
