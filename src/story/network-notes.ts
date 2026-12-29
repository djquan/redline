import { nightCounter } from './night-counter';
import { workCars, yellowDog } from './work-car';
import { permission, paperText, paperAnswer } from './permission';
import { windowSign } from './window-sign';
import { markedLoad } from './hill-map';
import { welcomeNote } from './welcome';
import { wageSlip } from './first-penny';
import { birdNote } from './paper-birds';
import { lostMorning } from './mornings';
import { rayName } from './bell-pup';
import { breadNote, invitation, supperPair } from './guest-list';
import { RIDER_NUMBER, PORTER_NUMBER, service, SERVICES, gift, GIFTS } from './services';
import type { End } from './letters';
import { MATES, firstName, type Mate } from './companions';
import { TRANSFERS, type Line } from './plover';
import type { Tale } from './world';

/** A trace of each original ending. No entry reverses what the passenger paid. */
export const CLAIMS: Record<End, { name: string; note: string }> = {
  open: {
    name: 'A strip of rubber',
    note: 'Taken from a train door. It carries the print of your wrist and, on the other side, three overlapping thumbs.',
  },
  dark: {
    name: 'A warm battery',
    note: 'Recovered from a passenger’s torch on the dark train. He kept it warm in his armpit. There are still people knocking on the windows.',
  },
  exchange: {
    name: 'A corner of upholstery',
    note: 'Someone in your old seat has been picking at a loose thread. It goes on unravelling as you hold it.',
  },
  relieved: {
    name: 'A driver’s pencil',
    note: 'It rolled off the console just before you answered the phone. The clock in the cab has only moved four seconds since.',
  },
  nonstop: {
    name: 'A paper cup',
    note: 'From the last car of the empty train. Inside, in pencil, the names of the last eighteen people to walk past your seat.',
  },
  seated: {
    name: 'A flask lid',
    note: 'From the man who took the next ten minutes. Somebody has soldered a little spout onto the rim so you can pour on the bends.',
  },
  terminus: {
    name: 'A tuning peg',
    note: 'Found between the empty rails after the last note. It still turns quite easily. Only the wood remembers the strain.',
  },
  dean: {
    name: 'An attendance book',
    note: 'Professor Vell has given up marking people absent. In the margin beside each name he writes how to get to their house.',
  },
  forward: {
    name: 'A photograph of a stranger',
    note: 'Everyone in the picture has signed the back beside a little drawing of their face. You recognize every one of them. Only your own face has no name.',
  },
};

export function trace(ending: string | null) {
  const key = ending && Object.hasOwn(CLAIMS, ending) ? ending as End : 'open';
  return { ...CLAIMS[key], trainKeepsake: key };
}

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
    const text = open ? request : kept ? outcome : t.flags.includes('settled-' + m)
      ? 'You told ' + firstName(m) + ' why you couldn’t keep your promise. There’s a place for you both at supper.'
      : 'You left before you could keep this promise.';
    return { icon, name, open, who: firstName(m), text };
  });
}

export function unfinishedFavors(t: Tale, until: string) {
  return MATES.filter(m => favors[m].until === until && t.flags.includes('carry-' + m) && !t.flags.includes('delivered-' + m));
}

const crossing: Record<Line, string> = {
  blue: 'Fin’s air hose reaches under the gate.',
  green: 'Walk across on the roots of the pear tree.',
  orange: 'Vera’s turbine can run the lift.',
  silver: 'Use Joe’s key to stop the gate for one minute.',
};

export type CityPicture = 'chairs' | 'numbers' | 'six-fingers' | 'first-catch' | 'hem' | 'survey' | 'charcoal' | 'pica' | 'postage' | 'permission' | 'proof' | 'rubbing';

export function cityPapers(t: Tale) {
  const has = (key: string) => t.flags.includes(key);
  const items: { icon: string; name: string; text: string; picture?: CityPicture }[] = companionFavors(t).map(({ icon, name, who, text }) => ({ icon, name: name + ' · ' + who, text }));
  if (has('yellow-dog')) {
    const car = workCars.find(id => has('car-' + id));
    const start = has('lost-wood') ? 'You told Em about the dog who went back for your hat. His reflection brought it home.'
      : has('pa-seat') ? 'Em’s announcement reached the far side of the glass. The man with the suitcase looked under his seat.'
      : 'Em’s announcement made the man with the suitcase look back. He held the door for one more passenger.';
    items.push({ icon: 'note', name: 'The yellow dog', text: start + (car ? ' ' + yellowDog[car] : '') });
  }
  if (has('half-plan')) items.push({ icon: 'note', picture: 'survey', name: 'Floor plan of Number Six',
    text: 'Red pencil marks the kitchen wall that holds up the house. Someone circled a door under the stairs.' });
  const link = service(t.flags);
  if (has('found-mail')) items.push({ icon: 'note', name: 'A letter for Mum', picture: 'postage',
    text: has('letter-mum') ? 'Mila asked for a jar of her mother’s laughter. She got to hear it in person.'
      : has('letter-mila') ? 'Mila has her letter. Find her and her mum upstairs at First Station.'
      : 'A sealed letter from Mila in Room Nine. Look for her in the schoolyard.' });
  const slate = welcomeNote(t);
  if (slate) items.push({ icon: 'note', ...slate });
  const wages = wageSlip(t);
  if (wages) items.push({ icon: 'receipt', ...wages });
  const bread = breadNote(t);
  if (bread) items.push(bread);
  const bird = birdNote(t);
  if (bird) items.push({ icon: 'note', ...bird });
  if (has('whale-read')) items.push({ icon: 'note', name: has('whale-reply') ? 'Winnie’s library card' : 'An overnight loan', text: has('whale-reply')
    ? 'Due back Friday. Underneath, in the same purple ink, RENEWED TILL MONDAY. A tiny whale sits in the loop of the D.'
    : 'The library’s first overnight loan in forty years. Find Winnie at Ada’s party to see what happened to Pearl.' });
  if (has('rosa-map')) items.push({ icon: 'boots', name: 'Rosa’s insoles', text: has('boot-vent')
    ? 'The drawing on the right heel showed you how to vent the steam lift. Your boot has a perfect brass circle on the sole.'
    : 'Left boot to the coal room. Right boot home. A pedal in the floor of the steam lift lets the pressure out.' });
  const morning = lostMorning(t);
  if (morning && has('side-b')) items.push({ icon: 'dance', name: 'Side B', text: morning.note + ' Drawn by Em on the back of your empty sleeve.' });
  else if (has('orange-forgot')) items.push({ icon: 'dance', name: 'Empty record sleeve', text: 'Your first morning in Washington heated the children’s ward. The other side is still blank.' +
    (morning && has('party-started') && !has('nine-today') ? ' Sit with Em before the candles.' : '') });
  if (has('porchlight')) items.push({ icon: 'note', name: 'Porchlight tomatoes',
    text: has('barbara-here') ? 'May and Barbara have one seed each. They finished the truck book on the way to Low Fell.'
      : has('one-each') ? (has('porchlight-up') ? 'A green shoot in May’s tin. Barbara wrote back to say it’s right side up.' : 'May planted one seed on the mail cart. Barbara’s went by post.')
      : has('market-box') ? (has('porchlight-up') ? 'Two shoots on the mail cart at Union Market. Fourteen names on the market waiting list.' : 'May is growing tomatoes for the market. The first cutting goes to the night nurse.')
      : has('porchlight-post') ? 'May put both seeds in the post to her sister. Barbara still has the front steps.'
      : has('thirty-names') ? 'May is driving Car Two. Give her the seeds on her next trip to Low Fell.'
      : has('first-twenty') ? 'May is by the mail cart at Union Market. Show her the packet before choosing a crew.'
      : has('heard-flowers') ? 'You spoke with April’s daughter May on the phone. Bring the packet when you meet her at Union Market.'
      : 'Two seeds from the Walking Orchard. Find the daughters of April Flowers. They used to read to the dogs.' });
  if (has('glass-key')) items.push({ icon: 'front-key', name: 'Joe’s winding key',
    text: has('ride-silver') ? 'The last turn took you twenty miles along a telephone wire. The little key still hums.'
      : has('spent-key') ? 'You spent the last minute on the floodgate. The key turns freely now.'
      : has('lock-open') ? 'One minute left. The little key fits the slot under the phone in the signal box.'
      : 'One minute left. Wind back the floodgate in the signal box or save the turn for the ride beyond it.' });
  if (has('hours-returned')) items.push({ icon: 'note', name: 'Bent oyster fork', text: 'A little gold dust between the tines. Joe used it to pry a week’s worth of lunch breaks out of Grandfather.' });
  if (has('joe-dinner')) items.push({ icon: 'note', name: 'Dinner for twelve', text: has('joe-home')
    ? 'Joe Thursday has his kitchen back. Mrs. Glass kept the good pan.'
    : has('soup-witness') ? 'Joe Thursday, the twelfth guest, offered to be a witness against the club.'
    : 'The order book is closed. Joe Thursday kept the last slip for you. Twelve paid, twelve served.' });
  if (has('hem-safe') || has('hem-water')) items.push({ icon: 'note', picture: 'hem', name: 'The Queen’s hem', text: has('washed-jaw')
    ? 'Two knocks. Sylvie opened the main and you freed the jaw without risking the truck.'
    : has('ada-home') ? 'Sylvie sewed your message inside her apron.'
    : has('hem-safe') ? 'You sent word down the pipe to Number Six that Ada was safe.'
    : 'Knock twice on a pipe on Plover Street. Sylvie will open the main for you.' });
  if (has('blue-ration')) items.push({ icon: 'note', name: 'Air rota', text: has('pumps-running')
    ? 'Fin crossed out the schedule. The river pumps enough air for both wards, all day.'
    : has('borrowed-air') ? 'The laundry on Eighth lent the wards enough air for the morning. Its dryers are out of service.'
    : 'East and West take turns on reserve, ten minutes each. Fin put her own house first.' });
  if (has('blue-rehearsal')) items.push({ icon: 'dance', name: 'Two knocks', text: has('sprat-solo')
    ? 'Sprat conducted the school choir. Every bell ray made it home.'
    : 'At the Nine Locks, two knocks on the glass mean it’s your turn to conduct. Sprat keeps a teaspoon handy.' });
  const ray = rayName(t);
  if (ray) items.push({ icon: 'silver-bell', name: 'Silver bell · ' + ray, text: has('call-ray')
    ? ray + ' led the wire eels away from the phone. Two rings to go home. Two rings back.'
    : has('connected-em') ? 'A friend at the Nine Locks. You sometimes hear her bell when you turn on a tap.'
    : 'One ring to ask ' + ray + ' to play. Two to go home. She can hear you from the signal box.' });
  if (has('birthday-list')) items.unshift({ icon: 'note', name: 'Em’s guest list', text: invitation(t), picture: supperPair(t) ? 'chairs' : has('em-signed') || windowSign(t) ? 'charcoal' : undefined });
  const counter = nightCounter(t);
  if (counter) items.push({ icon: 'note', name: 'Joe’s night counter', text: counter.note + (has('counter-open') ? ' ' + counter.after : ' Joe will take the first night.') });
  if (has('first-catch')) items.push({ icon: 'note', name: 'Harry’s first catch', picture: 'first-catch',
    text: 'The carbon copy of the very first Letter Train delivery. Harry drew his father a fish. Two pounds. Three pounds. Five pounds.' });
  if (link === 'post' && has('yellow-gloves')) items.push({ icon: 'note', name: 'Six Fingers', picture: 'six-fingers',
    text: 'Em drew six fingers. The woman inside the glass sent back five. “You owe me a week’s cleaning.” Down in the corner, “Missed you.”' });
  if (link) items.push({ icon: 'route', name: SERVICES[link].name, text: SERVICES[link].note });
  if (has('bag-waiting')) items.push({ icon: 'note', name: 'The blue school bag', text: has('two-invites')
    ? 'May left it with Luz at Lost Property. The strap has two initials in purple ink.' : 'Luz has the bag May caught at the lift. Check back at Lost Property in Union Market.' });
  else if (has('bag-home') || has('deliver-bag') || has('tell-bag')) {
    const note = has('tell-bag') ? (has('party-sylvie') ? 'Sylvie wants the little tin from the bottom. Luz can keep the bag.' : 'Luz will get word to Sylvie about her bag.')
      : has('deliver-bag') ? (has('bag-home') ? 'Sylvie gave you her signature at the ball field. The S still leans to the left.' : 'Bring it to the birthday party. Luz needs a signature.')
      : has('party-sylvie') ? 'Birdie knew the combination on the tin. It was Niles’s birthday.'
      : has('bag-returned') ? 'Luz found the name under the flap and took the bag to Sylvie.' : 'A permission slip from forty years ago. A school trip to First Station, dated tomorrow.';
    const receipt = has('party-sylvie') && has('bag-home') ? ' Niles paid for the same tooth twice. Two silver for each girl.' : '';
    items.push({ icon: 'note', name: 'Sylvie’s school bag', text: note + receipt });
  }
  if (has('lock-open')) {
    const present = gift(t.flags);
    const name = has('em-home') ? 'Em · The Clock Room' : has('em-called') ? 'Em · Farragut North' : 'Esther Lane · The signal box';
    const text = has('em-home') && present ? 'Night porter, Union Market. Three flights up. Dial ' + PORTER_NUMBER + '. ' + GIFTS[present].home
      : has('em-out') ? 'Em found a way out of the glass. They’re looking for somewhere to live. Their number is ' + PORTER_NUMBER + '. Yours is ' + RIDER_NUMBER + '.'
      : has('called-zero') ? 'The Receiver thinks Em is a message you left on the phone. The dial has reached zero.'
      : has('heard-blue') ? 'A rule for twins. If two people can speak at the same time, they each get a line.'
      : has('saw-em') ? 'Em is behind the window at Long Distance. Try the platform phone for help.'
      : has('esther-out') ? 'Luz has the board. Esther made it out. Somebody has opened the door at Em’s end of the line.'
      : has('connected-em') ? 'The new cable is live. Esther can get out of the signal box.'
      : has('em-called') ? 'Your reflection stayed behind to hold the phone. Em wants to know what will happen when you go back through the glass.'
      : has('met-esther') ? 'Esther made the announcements on the eight forty-seven. The call from Farragut North is still connected.'
      : 'The gate is open. Find the woman in the red sweater by the desk.';
    items.push({ icon: 'route', name, text, ...(has('em-out') && { picture: 'numbers' as const }) });
    if (has('free-hand')) items.push({ icon: 'front-key', name: 'Brass crank', text: 'You caught it as the floodgate opened. A square socket, worn at the corners.' });
  } else if (has('esther-called')) {
    const open = TRANSFERS.filter(line => has('spillway-' + line.id));
    const note = has('drained') ? 'The stairwell is clear.' : has('found-spillways') ? 'Give half the river to each of two lines.' : 'Find a way to drain the stairs below First Station.';
    items.push({ icon: 'route', name: 'Esther Lane · ' + open.length + ' of 2 lines open',
      text: 'She’s in the signal box, behind the floodgate. ' + note + open.map(line => ' ' + line.line + ' · ' + crossing[line.id]).join('') });
  }
  if (has('ferry-hill') || has('ferry-river')) items.push({
    icon: 'boat', name: 'Saucer’s timetable', text: has('ferry-river')
      ? has('ring-buoy') ? 'The eels followed May’s bell downriver.' : has('ran-cable') || has('led-eels')
        ? 'The boatmen carried May’s life ring to the signal box.' : 'Follow the lights to First Station. May sent a life ring and a bell into the tunnels.'
      : has('deck-load') ? 'Saucer took the third load down from the hill.' : has('hill-loaded')
        ? 'The night ferry is back at Low Fell.' : 'One extra load from the hill at Low Fell. Take it all the way to the platform.',
  });
  if (has('kavi-rope') && !has('rope-used')) items.push({ icon: 'knots', name: 'Kavi’s coil of rope', text: 'Two turns around a post. Heavy gloves for the one who has to hold it.' });
  if (has('sela-found') || has('sela-reached') || has('sela-waiting')) {
    const text = has('sela-found') ? 'Sela arrived at First Station. You sent word up to her aunt at the mill.'
      : has('sela-reached') ? has('coat-mark') ? 'Word reached the last car. Sela knows where to find her coat.' : 'The coat reached Sela on the last car. She’s still wearing the satchel.'
      : has('coat-mark') ? 'Pella looks for her niece’s coat on the clock each trip back to Low Fell.' : 'Em keeps the coat at Union Market. Ask at any hour.';
    items.push({ icon: 'note', name: 'Sela of Low Fell', text });
  } else if (has('coat-aboard')) items.push({ icon: 'note', name: 'Sela’s coat', text: 'Pella stitched her niece’s name in the collar in green thread. Still dry on the inside.' });
  else if (has('coat-mark')) items.push({ icon: 'route', name: 'A message for Sela', text: 'You hung the coat on the clock at Low Fell. Pinned to the left pocket, directions to the school train.' });
  if (has('sunday-eye')) items.push({ icon: 'note', name: 'Early Sunday',
    text: has('sunday-home') ? 'Five leaves on the way home. Water to the top line in August. Write to May.'
      : has('class-sunday') && has('whale-reply') ? 'Five leaves in a milk carton. ' + (has('whale-gull') ? 'Winnie promised the first potato to Pearl.' : 'The fifth leaf opened while Winnie was in the bathroom.')
      : has('class-sunday') ? 'The children are growing a potato in a milk carton. Miss Keene has put herself down for Sundays.'
      : has('glass-sunday') ? 'On the sunny side of the Annuity Club, a potato in a silver gravy boat. Mrs. Glass chose it herself.'
      : 'One potato shoot in your Pocket Greenhouse. The farmer at Low Fell says it’ll grow on a windowsill.' });
  if (has('hill-loaded')) {
    const load = markedLoad(t);
    const left = load === 'flock' ? 'The ewes are on the high pasture.' : load === 'seed' ? 'The seed boxes are buried in the bank.'
      : load === 'plates' ? 'The glass negatives are in the loft.' : 'You brought the ewes, the seed potatoes and the photographs.';
    const map = !load ? '' : has('map-aboard') ? ' Pella has your map.' : ' Pella will need your map on the way back.';
    items.push({ icon: 'register', name: 'The list from Low Fell', text: 'Forty-seven names. One written in a different hand. ' + left + map });
  }
  if (has('thirty-names')) {
    const crew = has('class-off') ? 'All thirty adults signed for a shift. The children are free to go.' : has('crew-divers') ? 'Nine divers can get under the mill.' : has('crew-operators') ? 'Luz can call houses cut off by the flood.' : 'Kavi has a bridge in pieces.';
    const terms = has('terms-pairs') ? 'Each pupil will ask a friend to learn next.' : has('terms-open-book') ? 'The relief book is open at the market.' : 'The volunteers asked for a public vote before each trip.';
    items.push({ icon: 'register', name: 'Thirty volunteers', text: crew + ' ' + terms });
  }
  const paper = permission(t);
  if (paper) items.push({ icon: 'note', name: 'Ada’s copy', picture: 'permission', text: paperText(paper) + ' ' +
    (paper.answered ? paperAnswer(paper) : has('nine-today') ? 'The train went past without her.' : 'Give it to her at ten past ten on her birthday.') });
  if (has('ada-enrolled')) items.push({ icon: 'route', name: 'Roll of Room Nine',
    text: has('eleven-past') ? 'Eleven minutes past ten. Tomorrow, Miss Keene has asked everyone to bring a clean shirt for pictures.'
      : has('class-off') ? 'All thirty drivers stepped down after teaching their pupils. The class is due back at school.'
      : has('driver-lesson') ? 'Each driver can teach an adult to take over. They must make one journey together.'
      : has('press-stopped') ? 'Ada is safe. The thirty drivers still need someone to take their shifts.'
      : has('carbon-class') ? 'Thirty pupils drive the rescue trains. Mr. Sutter must print a replacement before a child can leave. Ada is next.'
      : has('met-driver') ? 'The school driver is nine years old. Her name is Sylvie Bell, just like Ada’s mother.'
      : 'Thirty names in ink. The last name is in pencil. Ada Bell, starting on her ninth birthday.' });
  if (has('beyond-fence') && !has('proof-returned')) items.push({ icon: 'note', name: 'Nico’s proof', picture: 'proof',
    text: 'Sutter put Ada Bell down as a driver. Her handprint is missing. On the back he copied her grandfather’s signature, Niles Bell, right down to the glasses Birdie drew.' });
  if (has('rubbing')) items.push({ icon: 'note', name: 'Nico’s rubbing', picture: 'rubbing',
    text: 'Niles Bell in soft pencil. Even the spectacles came through. Nico made a second copy for Miss Keene.' });
  if (has('kept-trace')) {
    const item = trace(t.ending);
    items.push({ icon: 'note', name: item.name, text: item.note });
  }
  if (has('pica-proof')) items.push({ icon: 'note', picture: 'pica', name: 'Pica’s proof',
    text: (has('paid-omission') ? 'A copy of the label you put on drawer 148.' : 'Look for drawer 148 in the file room. Printer’s fees.') +
      (!has('pica-apprentice') ? ' Printed on the smallest press at First Station.'
        : has('print-bike') ? ' Your first job with Sid was setting the type for Mila’s ad.'
        : has('print-bell') ? ' Your first job with Sid was setting the type for Salt’s correction.'
        : ' One blue paw print makes you an apprentice.') });
  if (has('paid-omission')) items.push({ icon: 'receipt', name: 'Drawer 148', text:
    has('print-bike') ? 'Salt paid off his debt to Sid by putting up notices. Mila is looking for a bicycle teacher who can keep up.'
    : has('print-bell') ? 'Salt paid off his debt to Sid by posting a correction at every stop. He had Mila’s bell disconnected.'
    : has('salt-debt')
    ? 'Salt paid five silver out of his pocket. He borrowed the sixth from a man in the print shop. He still owes it.'
    : 'Six silver to leave out the rule about changing drivers. Signed by the first superintendent.' });
  if (has('found-clause')) items.push({ icon: 'receipt', name: 'Drawer 147', text: has('driver-lesson')
    ? 'A driver may give up the wheel to a pupil of that driver, after one journey made together.' : 'Half a sentence. Seven teeth and a jam stain.' });
  if (has('press-stopped') && !has('found-clause')) items.push({ icon: 'front-key', name: 'Sutter’s key', text: 'The press is stopped. This brass key opens the file room downstairs.' });
  if (has('stop-lift-type')) items.push({ icon: 'register', name: 'Thirty nameplates', text: 'The names of the children who would have taken over from Room Nine.' });
  if (has('moved-street')) {
    const keep = has('salvage-strip') ? 'Ada’s height marks are up by the front door. Anchovy’s is the lowest.'
      : has('salvage-plank') ? 'The green boards came on the bus. The one outside the kitchen still squeaks.'
      : 'The blue door came off its hinges. Even the scratch under the knob made the trip.';
    const water = has('water-fixed') ? 'The water is back on.' : has('pump-done') ? 'You took your turn at the pump.'
      : has('water-shift') ? 'Meet Alba for the four o’clock water run.' : '';
    items.push({ icon: 'front-key', name: 'Number Six on Eighth', text: [keep, water].filter(Boolean).join(' ') });
  }
  if (has('flowers-home')) items.push({ icon: 'receipt', name: 'May’s red case',
    text: 'Five jars of garden soil. Roy rides up front with May, just as he promised.' });
  else if (has('flowers-claim')) items.push({ icon: 'receipt', name: 'May’s claim check',
    text: has('flowers-sent') ? 'The umbrella matched. May has all six jars back.'
      : has('city-roof') || has('city-flats') ? 'The red case travels with May’s train. Look for a red umbrella.'
      : 'A red umbrella marks May’s little case. Keep it upright.' });
  if (has('bunks-ready')) {
    const height = has('height-ribbon') ? 'Ada helped cut a ribbon exactly as long as Birdie is tall.'
      : has('height-door') ? 'Ada marked Birdie’s height on the door. In socks.' : '';
    const gaps = has('measured-taps') ? 'You counted twenty-four empty driving seats under Plover Street.'
      : has('drivers-class') ? '' : 'Look for gaps. If you stop the train below Plover Street, try measuring the silences between taps.';
    items.push({ icon: 'note', name: 'Linnet’s ruler', text: [gaps, height].filter(Boolean).join(' ') || 'Linnet fitted four people into three beds. “Mark the gaps.”' });
  }
  if (has('city-brake') && (has('empty-cabs') || has('tapping-back') || has('cold-air'))) {
    const wayOut = has('walk-lantern') ? 'You walked to the last car by lamplight.'
      : has('walk-pa') ? 'All twelve cars heard your voice over the loudspeaker.'
      : has('walk-pass-taps') ? 'May answered your knock with her wedding ring.' : 'Everyone got out.';
    const clue = has('measured-taps') ? 'The driving cabs are empty. Try the loudspeaker.' : has('empty-cabs') ? 'Ilyrene counted twenty-four empty cabs. Try the loudspeaker.'
      : has('cold-air') ? 'The keys from the hatch should fit the cab.' : 'The passengers know your knock. Try the handrail.';
    items.push({ icon: 'route', name: 'Car Three', text: has('riders-walked') ? wayOut + ' May Flowers was last up the stairs.'
      : 'Four feet under Plover Street. Stop the school tram to open the walkway. ' + clue });
  }
  if (has('market-hearing')) {
    const promise = has('pledge-houses') ? 'You promised to speak for Plover Street.' : has('pledge-riders') ? 'You promised to speak for the riders.' : 'You wanted the passengers to have a say.';
    const vote = has('city-brake') ? has('riders-walked') ? 'The passengers walked out. The lift is jammed.' : 'Emergency stop. Get the passengers out below Plover Street.'
      : has('city-flats') ? has('moved-street') || has('drivers-class') ? 'The street gave way to a lift. The Bells now live on Eighth.' : 'Help the Bells move before the street lift comes up.'
      : has('city-divide') ? has('bag-home') || has('bag-waiting') || has('drivers-class') ? 'Passengers up through the market. Four cars of belongings left below.' : 'Meet the passengers at Union Market. The luggage has to stay below.'
      : has('city-roof') ? has('drivers-class') ? 'The train took the high road over Plover Street.' : 'Help Kavi hold the brakes above Plover Street.'
      : 'Two shifts before the vote. Each crew you help can put a proposal to the market.';
    items.push({ icon: 'receipt', name: 'The night hearing', text: promise + ' ' + vote + (has('guest-roll') ? ' The clerk read every promise back to the room.' : '') });
  }
  return items;
}
