import { MATES, buildOf } from './companions';
import type { Tale, World } from './world';

/** The roster at the pool can be quite different from the one that boards. */
export function takePhoto(w: World) {
  if (!w.once('mall-photo')) return;
  for (const m of w.beside) w.flag('photo-' + m);
  w.did('June took two pictures by the pool. You kept one apiece.');
}

export function inPhoto(t: Tale) {
  return [t.you, ...MATES.filter(m => t.flags.includes('photo-' + m)).map(buildOf)];
}
