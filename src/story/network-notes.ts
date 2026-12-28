import { MATES, firstName, type Mate } from './companions';
import type { Tale } from './world';

interface Favor {
  icon: string;
  name: string;
  request: string;
  outcome: string;
  until: string;
}

const favors: Record<Mate, Favor> = {
  maren: { icon: 'knots', name: 'Bell rope', request: 'Tie a loop to the alarm in Room Nine so the children can reach it.', outcome: 'The smallest pupil can sound the alarm.', until: 'find-nico' },
  brannoch: { icon: 'boots', name: 'Pedal blocks', request: 'Find a driver at the school tram who needs help reaching the pedals.', outcome: 'Birdie can drive sitting down.', until: 'met-driver' },
  pip: { icon: 'front-key', name: 'Brass doorknob', request: 'Fit a handle inside the door of Room Nine.', outcome: 'The class can open the door from either side.', until: 'find-nico' },
  grukka: { icon: 'sneaker', name: 'White clay', request: 'Follow a barefoot pupil across the schoolyard. Look for the left foot.', outcome: 'You followed the trail as far as the fence.', until: 'beyond-fence' },
  fizzwick: { icon: 'dance', name: 'Playground song', request: 'Find out what the children sing at playtime. Keep the rude bits.', outcome: 'You have the whole rhyme, rude bits and all.', until: 'beyond-fence' },
  ilyrene: { icon: 'blindspot', name: 'Fast mirror', request: 'Hold the taxi mirror beside the school clock in Room Nine.', outcome: 'The clock still reads ten past ten an hour from now. You’re carrying a brass key.', until: 'find-nico' },
};

export function companionFavors(t: Tale) {
  return MATES.filter(m => t.flags.includes('carry-' + m)).map(m => {
    const { icon, name, request, outcome, until } = favors[m];
    const kept = t.flags.includes('delivered-' + m), open = !kept && !t.flags.includes(until);
    return { icon, name, open, who: firstName(m), text: open ? request : kept ? outcome : 'You left before you could keep this promise.' };
  });
}

export function unfinishedFavors(t: Tale, until: string) {
  return MATES.filter(m => favors[m].until === until && t.flags.includes('carry-' + m) && !t.flags.includes('delivered-' + m));
}

export function cityPapers(t: Tale) {
  const has = (key: string) => t.flags.includes(key);
  const items = companionFavors(t).map(({ icon, name, who, text }) => ({ icon, name: name + ' · ' + who, text }));
  if (has('ada-enrolled')) items.push({ icon: 'route', name: 'Roll of Room Nine',
    text: has('press-stopped') ? 'Ada is safe. The thirty drivers still need someone to take their shifts.'
      : has('carbon-class') ? 'Thirty pupils drive the rescue trains. Mr. Sutter must print a replacement before a child can leave. Ada is next.'
      : has('met-driver') ? 'The school driver is nine years old. Her name is Sylvie Bell, just like Ada’s mother.'
      : 'Thirty names in ink. The last name is in pencil. Ada Bell, starting on her ninth birthday.' });
  if (has('beyond-fence') && !has('proof-returned')) items.push({ icon: 'note', name: 'Nico’s proof',
    text: 'The form for Ada bears her grandfather’s old signature. Even the drawing of the glasses is there.' });
  if (has('rubbing')) items.push({ icon: 'note', name: 'Nico’s rubbing', text: 'Miss Keene kept a copy of the signature on Ada’s form.' });
  if (has('press-stopped')) items.push({ icon: 'front-key', name: 'Sutter’s key', text: 'The press is stopped. This brass key opens the file room downstairs.' });
  if (has('stop-lift-type')) items.push({ icon: 'register', name: 'Thirty nameplates', text: 'The names of the children who would have taken over from Room Nine.' });
  if (has('market-hearing')) {
    const promise = has('pledge-houses') ? 'You promised to speak for Plover Street.' : has('pledge-riders') ? 'You promised to speak for the riders.' : 'You wanted the passengers to have a say.';
    const vote = has('city-brake') ? has('riders-walked') ? 'The passengers walked out. The lift is jammed.' : 'Emergency stop. Get the passengers out below Plover Street.'
      : has('city-flats') ? 'The street gave way to a lift. The Bells now live on Eighth.'
      : has('city-divide') ? 'Passengers up through the market. Four cars of belongings left below.'
      : has('city-roof') ? 'The train took the high road over Plover Street.'
      : 'Two shifts before the vote. Each crew you help can put a proposal to the market.';
    items.push({ icon: 'receipt', name: 'The night hearing', text: promise + ' ' + vote });
  }
  return items;
}
