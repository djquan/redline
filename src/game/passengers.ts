import type { Look } from '../rules/look';
import type { Passage } from './aboard';
import type { Run } from './run';

export type Guest = 'pigeon' | 'corner' | 'supper';
export interface Passenger { id: Guest; replies: (0 | 1)[] }
type Pair = [string, string];

interface Seatmate {
  name: string;
  pitch: string;
  look: Look;
  gift: string;
  first: string;
  second: Pair;
  last: Pair;
  questions: [Pair, Pair, Pair];
  answers: [Pair, Pair, Pair];
  /** At the terminus, all three decisions leave a trace. */
  ending: [Pair, Pair, Pair];
  parting: string;
}

export const PASSENGERS: Record<Guest, Seatmate> = {
  pigeon: {
    name: 'Ida and Sixpence',
    pitch: 'A racing pigeon has been bringing Ida letters from a man sitting in the same car.',
    look: { body: 'Rogue', skin: '#91573e', hair: '#e8dbc4', cloth: '#306775', accent: '#ffd76c', scale: 1, headgear: false, cape: false, features: ['satchel'] },
    gift: 'band',
    first: 'Sixpence lands on your knee. The note on her leg says “Dear Ida, is this seat taken?” Ida is eighty-six. The man is holding his breath.',
    second: [
      'The man sits down. His name is Hal. He and Ida sit very straight and look ahead. Sixpence, unemployed for the first time in her life, pecks at a speck of paint.',
      'Hal reads the reply through his spectacles. “Good,” he says. “Can’t have her flying on an empty stomach.” The pigeon is looking at your pockets.',
    ],
    last: [
      'The little paper aeroplane comes back with a date in June. Ida puts out a hand. It shakes. “I was married to him for sixty years,” she says. “He asks every June.”',
      'You hear the little rattle of peas in a tin. The man tells you that on their wedding day Ida’s bouquet had peas in it. “Sixty years come June.”',
    ],
    questions: [
      ['Slide along. Make room for him.', 'Give the bird a reply. “Buy her lunch first.”'],
      ['Fold the next letter into a plane. Give Sixpence the night off.', 'Find a handful of peas. Let the professionals work.'],
      ['Witness their vows in the aisle.', 'Pull the blind. They know the words.'],
    ],
    answers: [
      ['“Thank you,” he says. A moment later, “Thank you,” she says. Neither of them takes your place.', 'The bird comes back with a paper packet of biscuits, enough for everyone.'],
      ['It takes three tries and the back of the conductor’s head. Ida slips the spare racing band onto your finger.', 'Sixpence picks out every green pea. When she leaves there’s a little silver ring on your palm.'],
      ['The congregation is thirty-seven people, a dog, and the official photographer, who has a camera but no film.', 'A hand appears under the blind with a slice of cake on a napkin.'],
    ],
    parting: 'Sixpence won’t get back in the basket. Ida lets her walk you to the stairs.',
    ending: [
      ['Ida and Hal sit hip to hip.', 'Hal buys Ida lunch at the all-night counter.'],
      ['Their paper plane is in the town museum.', 'They leave a dish of peas on the windowsill.'],
      ['Your name is third on the certificate. The bird signed fourth.', 'What they promised each other is still between the two of them.'],
    ],
  },
  corner: {
    name: 'Mae Quick',
    pitch: 'Her hands are taped for the last bout of her career. Her opponent is her daughter.',
    look: { body: 'Barbarian', skin: '#82442f', hair: '#39201a', cloth: '#983745', accent: '#e4cba7', scale: 1, headgear: false, cape: false, features: [] },
    gift: 'wraps',
    first: 'Mae Quick has been asleep standing up. When the bell goes she throws a beautiful left at a hanging strap. “I trained the girl myself. What if I win?”',
    second: [
      'You’ve held your hands up for her to hit since Gallery Place. Now a young woman at the far end of the car is copying every move you make. “That’s my Lou,” says Mae.',
      'Mae has got one glove off. Her daughter is standing in the doorway wearing two. “Has she told you,” the girl asks, “that it’s for the rent?”',
    ],
    last: [
      'The chalkboard now reads MAE QUICK & DAUGHTER. Two columns of names run down underneath. Mae has left a space at the top for the name of the school.',
      'The collection tin is full. Lou runs the coins through her hands. “That’s the rent. Now what do we do about the crowd?”',
    ],
    questions: [
      ['Hold the pads. Find out if the old left still works.', 'Untie her gloves. Ask what the purse is worth.'],
      ['Sell lessons. Half now, half when they can duck.', 'Pass a tin. Nobody should have to fight family for rent.'],
      ['Put Lou in charge tonight.', 'Take the first round yourself.'],
    ],
    answers: [
      ['It does. Your teeth go together with a click. Mae finds you an ice pack and something stronger.', '“Two hundred.” She flexes her fingers. “God, that feels nice.” She shows you how to get the cramp out.'],
      ['Half the car signs up. Mae hands you a roll of linen. “You’ll need that for the practical.”', 'There’s a soft little shower of silver. Mae winds her old wraps round your fists. One, two, tuck.'],
      ['Lou has everybody ducking on the bell. “I taught her that,” says Mae, ducking.', 'You get in one good punch. Mae assures you it was a good one several times while you’re coming round.'],
    ],
    parting: 'Mae taps your gloves. “Now you know which hand to watch.”',
    ending: [
      ['Mae frames the pads with your dents in them.', 'Mae never laces up her own gloves again.'],
      ['The gym fills twice a week.', 'There’s a tin by the ring for anyone short on rent.'],
      ['Lou’s students know the bell by heart.', 'The sign above the ring says NO REMATCHES and, underneath, your name.'],
    ],
  },
  supper: {
    name: 'Tomas Vale',
    pitch: 'The last lunch cart in the city is looking for its first customer.',
    look: { body: 'Mage', skin: '#ce8963', hair: '#52392e', cloth: '#42704d', accent: '#f3ba50', scale: 1, headgear: false, cape: false, features: ['beard'] },
    gift: 'tiffin',
    first: 'Tomas has a pan of onions on his knees. “You’re meant to fry them where people can smell them. If you do that first, you’ve got a restaurant.” He offers you the wooden spoon.',
    second: [
      'Somebody writes the menu in the steam on the glass. By Union Station half the car has put in an order for your soup. There is one onion left.',
      'A little boy who has never eaten breakfast before dark has collected a line of empty bowls. He has drawn a sun on each one.',
    ],
    last: [
      'Everyone is eating from the same pot. Tomas tastes it. “My mother’s recipe,” he says. “I made it up just now.” He looks at the empty seat beside him.',
      'The recipes are tucked behind the little clips that used to hold the advertisements. One is for an egg that takes three days. Tomas says he’s got time.',
    ],
    questions: [
      ['Write SOUP on the window with a finger.', 'Tell the boy on the step breakfast is ready.'],
      ['Put everything in one pot. Make it stretch.', 'Collect a recipe from every car.'],
      ['Open a stall at the end of the line.', 'Stay on board. There will be another shift.'],
    ],
    answers: [
      ['The word runs down the glass. A spoon taps against the window from outside. Then another.', 'He eats two bowls and asks whether you’d mind telling his little sister too.'],
      ['Someone adds a potato. Someone else has a chicken. Tomas gives you the top tier of his lunch tin and says it stays hot forever.', 'Someone knows a trick involving a hot brick and a towel. Tomas demonstrates it with a tin of stew and gives it to you to keep.'],
      ['“Good foot traffic,” says Tomas, looking up the escalator. “Bit of a climb for a cart.” You take an end.', 'He hangs a small brass bell on the handle. An order comes in before he can put it down.'],
    ],
    parting: 'Tomas wraps the heel of the loaf in paper. “For the way back.”',
    ending: [
      ['The soup is still a little thin.', 'The boy paints a sunrise on the cart.'],
      ['Everybody gets the same bowlful.', 'The menu is a yard long.'],
      ['The cart stands at the top of the stairs. On windy days you can smell it all the way down.', 'The cart goes all the way back. People stay on an extra stop for seconds.'],
    ],
  },
};

export const guests = Object.keys(PASSENGERS).filter((id): id is Guest => Object.hasOwn(PASSENGERS, id));
export function invite(run: Run, id: Guest) {
  if (run.cleared || run.passenger || !run.aboard || run.aboard.way || run.found || run.at !== null) return;
  run.passenger = { id, replies: [] };
  run.aboard = null;
}

/** Only refer to earlier answers so a reloaded choice still has its original question. */
export function conversation(passenger: Passenger, cleared: number): Passage {
  const { id, replies } = passenger, guest = PASSENGERS[id];
  const chapter = (cleared - 1) / 2;
  const lines = chapter === 0 ? guest.first : chapter === 1 ? guest.second[replies[0]!] : guest.last[replies[1]!];
  return {
    id: id + '-' + chapter, title: guest.name, look: guest.look, lines,
    ways: guest.questions[chapter]!.map((text, i) => {
      const reward = chapter === 1 ? { find: guest.gift } : i ? { all: { hp: 5 } } : { all: { heroPoints: 1 } };
      const why = chapter === 1 ? 'A keepsake for one rider' : i ? 'Everyone heals up to 5 HP' : 'Everyone gains a Hero Point';
      return { id: i ? 'right' : 'left', text, why, won: { text: guest.answers[chapter]![i]!, ...reward } };
    }),
  };
}

export function farewell({ id, replies }: Passenger) {
  const guest = PASSENGERS[id];
  return replies.map((choice, i) => guest.ending[i]![choice]).join(' ');
}

export function validPassenger(p: Passenger | undefined, cleared: number) {
  if (p === undefined) return true;
  return !!p && typeof p.id === 'string' && Object.hasOwn(PASSENGERS, p.id) &&
    Array.isArray(p.replies) && p.replies.every(x => x === 0 || x === 1) &&
    p.replies.length >= Math.floor(cleared / 2) && p.replies.length <= Math.min(3, Math.ceil(cleared / 2));
}
