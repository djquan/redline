import { MATES, type Mate, type World, firstName } from './world';

export const HEAVY = 4;

export const julesHelps = (w: World) => w.has('jules-door') && !w.has('platform-blood');

export const violetHelps = (w: World) => w.has('violet-door') && !w.has('volunteers') && !w.has('platform-blood');

/** A promise is worth one hand, even if the person who made it brings friends. */
export function willing(w: World): { id: string; name: string; arrival?: string; mate?: Mate }[] {
  const friends = MATES.filter(m =>
    (w.trusts(m) || w.bond(m).heart === 'together') &&
    !(m === 'grukka' && w.has('grukka-waits')) && !(m === 'brannoch' && w.has('bridge-lied')));
  return [
    ...friends.map(m => ({ id: m, name: firstName(m), mate: m })),
    ...(w.has('denise-trusts') && !w.dead('denise') ? [{ id: 'extra-denise', name: 'Denise' }] : []),
    ...(w.has('riders-saved') ? [{ id: 'extra-ray', name: 'Ray' }] : []),
    ...(julesHelps(w) ? [{ id: 'extra-jules', name: 'Jules Porter', arrival: 'Jules Porter, digging two red heels into the floor' }] : []),
    ...(violetHelps(w) ? [{ id: 'extra-violet', name: 'Violet Reed', arrival: 'Violet Reed, with newspaper ink on her fingers' }] : []),
    ...(w.has('street-peace') ? [{ id: 'extra-hob', name: 'Hob Arden', arrival: 'Hob Arden, with Carol Whitlock hanging on to his belt' }] : []),
    ...(w.has('alighted') ? [{ id: 'wet-hat', name: 'The man in the wet hat', arrival: 'The man in the wet hat. He got off eleven years ago and thought he ought to come back and help' }] : []),
    ...(w.has('radio-air') ? [{ id: 'extra-lou', name: 'Lou Finch', arrival: 'Lou Finch, with one hand still on the fader' }] : []),
    ...(w.has('night-mail') ? [{ id: 'extra-rita', name: 'Rita Bell', arrival: 'Rita Bell, who used to do pianos' }] : []),
  ];
}

export function doorShots(w: World) {
  const help = willing(w);
  const pages: { line: string; ids: string[] }[] = [];
  for (const [i, person] of help.entries()) {
    const ids = person.id === 'extra-hob' ? [person.id, 'extra-carol'] : [person.id];
    const name = person.arrival ?? person.name;
    if (!i) {
      pages.push({ line: `The doors close on your wrist, and stop. You feel another hand beside yours. ${name}.`, ids: [w.you.id, ...ids] });
      continue;
    }
    const line = `Then ${name.replace(/^The /, 'the ')}.`;
    const last = pages.at(-1)!;
    if (i === 1 || last.ids.length + ids.length > 4 || last.line.length + line.length >= 120) pages.push({ line, ids });
    else {
      last.line += ' ' + line;
      last.ids.push(...ids);
    }
  }
  return pages;
}

export const hands = (w: World) => willing(w).length;

export const canForward = (w: World) =>
  !w.full && w.has('minute-returned') && w.has('night-mail') && hands(w) >= HEAVY;

/** Keep the journal at the same point in the story as the rider. */
export function doorNotes(w: World) {
  if (w.full) return w.has('seats') && w.has('hands') ? ['There’s only your seat left. The train will run straight through.'] : [];
  const notes: string[] = [];
  if (w.has('hands')) {
    const names = willing(w).map(x => x.name);
    notes.push(names.length ? `${names.length} willing to help. ${names.join(', ')}.` : 'Nobody has promised to help yet.');
    notes.push(names.length >= HEAVY ? 'Enough hands to hold a door.' : 'Four people must help you hold the door. Talk to people at the fire.');
  }
  if (canForward(w)) notes.push('Arthur can ring through to the last car. Ask Rita what it costs to send a hand.');
  if (w.has('song') && w.ours('fizzwick')) notes.push(w.along('fizzwick') ? 'Fizzwick is here. He knows how the tune ends.' : 'Bring Fizzwick if you want to hear the end of the tune.');
  if (w.has('vell-relief') && !w.dead('vell')) notes.push('Osric Vell offered to take the Motorman’s place.');
  return notes;
}
