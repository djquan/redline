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

export interface PhotoBack {
  names: string[];
  ink?: { from: string; message: string };
}

export function photoBack(t: Tale): PhotoBack | undefined {
  const has = (key: string) => t.flags.includes(key);
  if (!has('mall-photo') || !has('photo-names')) return;
  const names = inPhoto(t).map(b => b.name);
  const signed = MATES.find(id => has('photo-signed-' + id) && has('photo-' + id));
  if (signed) return { names, ink: { from: buildOf(signed).name, message: 'Still here.' } };
  const m = MATES.find(id => has('paid-' + id) && has('photo-' + id));
  if (!m || !has('photo-delivered')) return { names };
  const message = has('june-ahead') ? {
    maren: 'It was an order.', brannoch: 'Say who pointed.', grukka: 'I left no tracks.',
    pip: 'Tell her where I went.', fizzwick: 'That isn’t how it goes.', ilyrene: 'Correction: I died.',
  }[m] : {
    maren: 'Off duty, for once.', brannoch: 'For Hess to see the sun.', grukka: 'Wind out of the west.',
    pip: 'Given to me. Honestly.', fizzwick: 'Count me in on one.', ilyrene: 'I was making plans.',
  }[m];
  return { names, ink: { from: buildOf(m).name, message } };
}
