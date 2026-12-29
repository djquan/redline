import { SIGNATURES } from '../rules/signatures';
import type { Twist } from '../rules/twists';
import { CLOTHS, HAIRS, type Look, SKINS } from '../rules/look';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import { SeededRng } from '../rules/core';
import type { Pt } from '../rules/grid';
import type { Goal } from '../rules/encounter';
import type { Cast } from '../rules/monster';
import type { Bystander, Choice, DefeatChoice, Director, Fought, Speaker } from './director';
import { type Mate, type World, buildOf, firstName, namesOf } from './world';

const look = (o: Partial<Look> & Pick<Look, 'body'>): Look => ({ skin: SKINS[1]!, hair: HAIRS[1]!, cloth: CLOTHS[7]!, accent: CLOTHS[8]!, scale: 1, headgear: false, cape: false, features: [], ...o });
type Person = Required<Speaker>;

export const HOB: Person = { name: 'Hob Arden', look: look({ body: 'Rogue', skin: SKINS[1]!, hair: HAIRS[2]!, cloth: CLOTHS[2]!, accent: CLOTHS[1]!, features: ['beard', 'kettle-apron'], scale: 0.98 }) };
export const VANE: Person = { name: 'Warden Vane', look: look({ body: 'Knight', skin: SKINS[4]!, hair: HAIRS[5]!, cloth: CLOTHS[5]!, accent: CLOTHS[2]!, cape: true }) };
export const TERN: Person = { name: 'Warden Tern', look: { ...VANE.look, cape: false, skin: '#e0a878', hair: '#4a2f22', features: ['beard'] } };
export const COYLE: Person = { name: 'Warden Coyle', look: { ...VANE.look, cape: false, hair: '#312429', features: ['beard'] } };
export const TRAVELLER = look({ body: 'Rogue', skin: SKINS[4]!, hair: HAIRS[0]!, cloth: '#2a3a5e', accent: '#bf0d3e', features: ['satchel'] });
export const ALDIS: Person = { name: 'Aldis Marsh', look: { ...VANE.look, cape: false, hair: '#48291e', accent: '#d69a42' } };
export const MOTHER: Person = { name: 'The woman with the girl', look: { ...TRAVELLER, cloth: '#7a4d8f' } };
export const GIRL = { name: 'The girl with the rake', look: { ...MOTHER.look, scale: 0.63, cloth: '#bc8532' }, holding: { off: 'garden-rake' } };
export const JUNE: Person = { name: 'June', look: look({ body: 'Rogue', skin: SKINS[3]!, hair: HAIRS[0]!, scale: 0.72, cloth: '#d55032', accent: '#fbb443', features: ['instant-camera'] }) };
export const DENISE: Person = { name: 'Denise Okafor', look: { ...TRAVELLER, features: ['radio-vest'] } };
export const VELL: Person = { name: 'The Conductor', look: look({ body: 'Rogue_Hooded', skin: SKINS[0]!, hair: '#e2d6c9', cloth: '#7a1428', accent: '#e8c15a', cape: true, features: ['glow', 'academy-stole', 'glasses'] }) };
export const TOMAS: Person = { name: 'Tomas', look: look({ body: 'Mage', hair: '#e9e1cd', features: ['beard'], cloth: '#377770', accent: '#e4ba7c' }) };
export const EDE: Person = { name: 'Ede', look: look({ body: 'Rogue', skin: SKINS[3]!, hair: '#4b2920', cloth: '#c47433', accent: '#efd099', features: ['satchel'] }) };
export const LISBET: Person = { name: 'Lisbet', look: look({ body: 'Rogue', skin: SKINS[3]!, hair: '#522c20', cloth: '#665694', accent: '#efd099', scale: 0.94 }) };
export const VOLUNTEERS = [TOMAS, EDE, LISBET];
export const KEEPER: Person = { name: 'The Tollkeeper', look: look({ body: 'Skeleton_Minion', cloth: '#212e43', accent: '#e4b351', features: ['station-coat'], scale: 1.1 }) };
export const MOTORMAN: Person = { name: 'The Motorman', look: MONSTER_LOOKS.motorman! };
export const HESSA: Person = { name: 'Hessa Emberhand', look: look({ body: 'Rogue', skin: '#a9b0b8', hair: HAIRS[2]!, cloth: CLOTHS[1]!, scale: 0.82, features: ['glow', 'red-scarf'] }) };
export const ABERNATHY: Person = { name: 'A woman in a drenched coat', look: { ...HESSA.look, features: ['glow'], scale: 1, hair: '#b9bcc4', cloth: '#5f6875' } };
export const WET_HAT: Person = { name: 'A man in a wet hat', look: { ...HESSA.look, features: ['glow', 'wet-hat'], hair: '#d1d2cd', cloth: '#594960', headgear: false, scale: 0.96 } };
export const WORKER = look({ body: 'Barbarian', skin: SKINS[1]!, hair: HAIRS[5]!, cloth: '#2f3540', accent: '#d8b13a' });
export const RAY: Person = { name: 'Ray Castellano', look: { ...WORKER, features: ['driver-jacket'] } };
export const JULES: Person = { name: 'Jules Porter', look: { ...TRAVELLER, cloth: '#26504b', skin: '#c3805b', hair: '#483428' } };
export const CAROL: Person = { name: 'Carol Whitlock', look: look({ body: 'Mage', skin: SKINS[0]!, hair: HAIRS[5]!, cloth: '#4f6b5a', accent: '#e8e0cc', scale: 0.94, features: ['glasses'] }) };
export const DREG: Person = { name: 'Dreg', look: MONSTER_LOOKS.goblin! };
export const NETTLE: Person = { name: 'Nettle', look: { ...DREG.look, cloth: '#336969', hair: '#ad5023', accent: '#ffba58' } };
/** A crowd that always looks the same, so it's the same people when you come back. The dead are gray, and shine a little. */
export function crowd(people: number, [x0, y0, w, h]: [number, number, number, number], facing: Pt, dead = false): Bystander[] {
  const rng = new SeededRng(people * 31 + x0), any = <T>(from: readonly T[]) => from[Math.floor(rng.next() * from.length)]!, spots = Array.from({ length: w * h }, (_, i) => ({ x: x0 + (i % w), y: y0 + Math.floor(i / w), r: rng.next() }));
  return spots.sort((a, b) => a.r - b.r).slice(0, people).map(({ x, y }) => ({ at: { x, y }, facing, look: look({ body: any(['Rogue', 'Barbarian', 'Mage', 'Rogue_Hooded']), skin: dead ? '#a9b0b8' : any(SKINS.slice(0, 6)), hair: any(HAIRS), cloth: dead ? any(['#5f6875', '#6b6478', '#59706f']) : any(CLOTHS), scale: 0.88 + rng.next() * 0.2, features: dead ? ['glow'] : [] }) }));
}

/** The line itself. Only you hear it. */
export const VOICE: Speaker = { name: 'The voice overhead' };

export const as = (m: Mate): Person => { const { name, look: l } = buildOf(m); return { name, look: l }; };

/** People whose deaths matter later, by the name they fight under. */
const REMEMBERED: Record<string, string> = { [VANE.name]: 'vane', [DENISE.name]: 'denise', [VELL.name]: 'vell', [KEEPER.name]: 'keeper', [RAY.name]: 'ray', [DREG.name]: 'dreg', Nettle: 'nettle' };

/** A fight, and everything the world learns from it. */
export async function battle(d: Director, w: World, foes: Cast[], goal?: Goal, twist?: Twist, defeat?: DefeatChoice): Promise<Fought> {
  const r = await d.fight(foes, goal, twist, defeat);
  for (const name of r.fallen) if (REMEMBERED[name]) w.bury(REMEMBERED[name]);
  w.afterFight(r); w.board(r.living);
  return r;
}

/** Whoever is beside you has something to say, up to `most` of them, in the order given. */
export async function chorus(d: Director, w: World, lines: Partial<Record<Mate, string>>, most = 2, speaker: (m: Mate) => Speaker = as) {
  for (const m of (Object.keys(lines) as Mate[]).filter((x) => w.along(x)).slice(0, most)) await d.say(speaker(m), lines[m]!);
}

const LESSONS: Record<Mate, string> = {
  maren: 'Stand where I was. Get your shoulder under mine. Now I’m going to take a step away. There. You’ve got the weight of it.',
  brannoch: 'Take both cups. See the little line on the inside of that one? That’s where you stop pouring for your friend. The rest is for you. Promise me.',
  grukka: 'Look at my feet. Tell me which way I’m going. Good. Now put your foot there. You can take it off mine now.',
  pip: 'The trick is to be very interested in where they’re standing. People will go a long way to see what they’ve been standing on.',
  fizzwick: 'As soon as they’re done, shout for more. Don’t wait to find out if it was good. You only get the one little moment, and it goes.',
  ilyrene: 'Do the calculation in pencil. Leave the answer blank. Quite often the universe will lean over your shoulder and put it in. Rub it out.',
};

/** At most one friend can leave a move with you. Replaying the choice also replays the farewell. */
export async function setOut(d: Director, w: World) {
  const was = w.teacher, { who, teacher } = await d.muster();
  w.muster(who, teacher);
  const m = w.teacher;
  if (m && m !== was) {
    w.tell(`${firstName(m)} taught you ${SIGNATURES[m]!.name}. Look under Attack.`);
    await d.say(as(m), LESSONS[m]);
  }
}

/** Somebody new. If there isn't room for them beside you, you say who waits at camp. */
export async function recruit(d: Director, w: World, m: Mate, regroup = false) {
  w.join(m);
  const full = !w.along(m);
  if (full) {
    await setOut(d, w);
    w.tell(`${namesOf(w.mates.filter(x => !w.along(x)))} will wait for you at camp.`);
  }
  if (full || regroup) await d.gather();
}

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
/** A count of people, as somebody would say it at the start of a sentence. */
export const spoken = (n: number) => NUMBERS[n]!;

/** An option that is only there for some people. */
export const only = (yes: boolean, c: Choice): Choice[] => (yes ? [c] : []);
