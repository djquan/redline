import type { Speaker } from './director';
import { reflection } from './long-distance';
import { ADA } from './other-side';
import type { PhotoBack } from './photograph';
import { GIRL } from './school';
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
