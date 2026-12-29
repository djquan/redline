import type { Speaker } from './director';
import { reflection } from './long-distance';
import { ADA } from './other-side';
import type { PhotoBack } from './photograph';
import { GIRL, MISS_KEENE } from './school';
import { readers } from './lending-library';
import { MILA, NICO } from './recess';
import { TRAVELLER } from './people';
import { CLOTHS, HAIRS, SKINS, type Look } from '../rules/look';
import type { World } from './world';

/** Her first Saturday without the uniform. */
export const BIRD: Required<Speaker> = { ...GIRL, look: { ...GIRL.look, features: ['braids'], cloth: '#377cb1', accent: '#fff5cd' } };

export function ballPlayers(w: World) {
  const em = reflection(w), you = w.you;
  return w.has('em-left') ? [em, BIRD, ADA, you] : [you, ADA, BIRD, em];
}

export function ballPhotoBack(w: World): PhotoBack {
  return { names: ballPlayers(w).map(p => p.name), ink: { from: 'Em', message: w.has('em-left') ? 'I’m on the left. I checked.' : 'I’m on the right. I checked.' } };
}

/** All thirty drivers, back to front. Nico stands just to the left of the gap. */
export function classPhoto(): Look[] {
  const pupils = Array.from({ length: 21 }, (_, i): Look => ({
    ...TRAVELLER, scale: 0.69 + (i * 3 % 5) * 0.019,
    skin: SKINS[(i * 5 + Math.floor(i / 3)) % SKINS.length]!, hair: HAIRS[(i * 3 + Math.floor(i / 4)) % 5]!,
    cloth: CLOTHS[(i * 4) % CLOTHS.length]!, accent: i % 2 ? '#ebc551' : '#fff1d5',
    features: i % 5 === 1 ? ['braids'] : i % 7 === 5 ? ['glasses'] : i % 3 === 0 ? ['tie'] : [],
  }));
  return [
    ...pupils.slice(0, 5), MISS_KEENE.look, ...pupils.slice(5, 10),
    ...pupils.slice(10, 14), ...readers.map(child => child.look),
    ...pupils.slice(14, 17), MILA.look, NICO.look, ...pupils.slice(17, 19), BIRD.look, ...pupils.slice(19),
  ];
}
