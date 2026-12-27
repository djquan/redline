import type { Look } from '../rules/look';
import type { Passage } from './aboard';
import type { Run } from './run';
import { returnTrip } from './returnTrips';
import { BOONS } from '../rules/boons';

export type Guest = 'pigeon' | 'corner' | 'supper' | 'nightshift';
type Replies = (0 | 1)[];
export interface Passenger { id: Guest; replies: Replies; previous?: Replies }
type Pair = [string, string];

interface Seatmate extends Story {
  name: string;
  pitch: string;
  look: Look;
  gift: string;
}

export interface Story {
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
  nightshift: {
    name: 'Rosa Peña',
    pitch: 'Rosa fixes the radios on the night shift. One of them has picked up her daughter, aged six. Her daughter turns thirty on Friday.',
    look: { body: 'Rogue', skin: '#ac6a4e', hair: '#393446', cloth: '#365977', accent: '#f5bd4c', scale: 0.94, headgear: false, cape: false, features: ['cap', 'glasses', 'satchel'] },
    gift: 'radio',
    first: '“Base to Mama. Are you there? Over.” Rosa nearly drops the handset. “Luz used to call me from bed on a pair of walkie-talkies. We lived right over the tracks.” A small, patient cough comes through.',
    second: [
      '“Did the moon get home?” Luz asks. Rosa covers the microphone. “I used to tell her the moon rode the train after work. We never got to the last page. She’d fall asleep.”',
      'Three clicks come back, then a sleepy giggle. “She thinks I’m the moon,” Rosa whispers. “I told her it rode the train home every morning. She’d stay up to hear it go by.”',
    ],
    last: [
      '“Mama, what if the moon misses its stop?” Before Rosa can answer, a grown woman cuts in. “Oh, I remember this one.” Two voices, twenty-four years apart, wait for the end of the story.',
      'You hear a child breathing in her sleep. Then a woman says, “Mama? That’s the sound I’ve been trying to get my little girl to make all night.” It’s Luz, grown up. Her baby is wide awake.',
    ],
    questions: [
      ['Hand Rosa the microphone. “She’s waiting.”', 'Tap the talk button three times, like a knock.'],
      ['Tell her the moon always sits by the window.', 'Rock the microphone against the glass. Let her hear the wheels.'],
      ['Let grown-up Luz finish the story.', 'Give the last line to Rosa.'],
    ],
    answers: [
      ['“I’m here, mi vida. Over.” She has to take her glasses off and dry them. “That’s my girl. She never did get the hang of good night.”', '“She used to do that on the wall when she wanted me to come in.” Rosa knocks back, softer this time.'],
      ['“So that’s why it follows us!” The girl sounds pleased. Rosa clips a spare radio to your belt. “Channel four. You can get a call through a little early on that one.”', 'The train takes the curve slowly. Rosa turns the volume down and hands you her spare set. “Channel four. If somebody needs a second, you can lend them one.”'],
      ['“The moon gets off one stop early. It likes the walk.” Rosa grins. “That’s your ending?” “It is now.”', '“The driver leaves the door open. Just in case.” Somewhere along the line a baby gives a great, luxurious yawn.'],
    ],
    parting: 'Rosa holds the button down while you find your feet. “Take your time. I’ve got you.”',
    ending: [
      ['Luz has kept the little yellow walkie-talkie.', 'Three taps on the kitchen wall still mean come in.'],
      ['There’s a paper moon in the nursery window.', 'The baby sleeps best on the train.'],
      ['Luz walks the last stop home with her mother.', 'Rosa gets a key to the flat. The chain stays off on nights she works.'],
    ],
  },
  pigeon: {
    name: 'Ida and Sixpence',
    pitch: 'A racing pigeon has been bringing Ida letters from a man sitting in the same car.',
    look: { body: 'Rogue', skin: '#91573e', hair: '#e8dbc4', cloth: '#306775', accent: '#ffd76c', scale: 1, headgear: false, cape: false, features: ['satchel', 'racing-pigeon'] },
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
    look: { body: 'Rogue', skin: '#82442f', hair: '#39201a', cloth: '#983745', accent: '#e4cba7', scale: 1, headgear: false, cape: false, features: ['boxing-band'] },
    gift: 'wraps',
    first: 'Mae Quick has been asleep standing up. When the bell goes she throws a beautiful left at a hanging strap. “I’m fighting my daughter tonight. I trained her myself. What if I win?”',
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
    look: { body: 'Mage', skin: '#ce8963', hair: '#52392e', cloth: '#42704d', accent: '#f3ba50', scale: 1, headgear: false, cape: false, features: ['beard', 'kettle-apron'] },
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
export function invite(run: Run, id: Guest, prior?: Passenger) {
  if (run.cleared || run.passenger || !run.aboard || run.aboard.way || run.found || run.at !== null) return;
  if (prior && (prior.id !== id || prior.previous || !completeTrip(prior) || run.day !== null)) return;
  run.passenger = { id, replies: [], ...(prior && { previous: [...prior.replies] }) };
  run.aboard = null;
}

export const storyOf = (p: Passenger) => p.previous ? returnTrip(p) : PASSENGERS[p.id];

/** Only refer to earlier answers so a reloaded choice still has its original question. */
export function conversation(passenger: Passenger, cleared: number): Passage {
  const { id, replies } = passenger, guest = PASSENGERS[id], story = storyOf(passenger);
  const chapter = (cleared - 1) / 2;
  const lines = chapter === 0 ? story.first : chapter === 1 ? story.second[replies[0]!] : story.last[replies[1]!];
  return {
    id: id + '-' + chapter, title: guest.name, look: guest.look, lines,
    ways: story.questions[chapter]!.map((text, i) => {
      const choice = { id: i ? 'right' : 'left', text };
      const answer = story.answers[chapter]![i]!;
      if (chapter === 1) {
        if (passenger.previous && i) return { ...choice, why: 'One healing potion for each rider', won: { text: answer, all: { potions: 1 } } };
        return { ...choice, why: BOONS[guest.gift]!.name + ' for one rider', won: { text: answer, find: guest.gift } };
      }
      return i ? { ...choice, why: 'Everyone heals up to 5 HP', won: { text: answer, all: { hp: 5 } } }
        : { ...choice, why: 'Everyone gains a Hero Point', won: { text: answer, all: { heroPoints: 1 } } };
    }),
  };
}

export function farewell(p: Passenger) {
  const story = storyOf(p);
  return p.replies.map((choice, i) => story.ending[i]![choice]).join(' ');
}

const replies = (value: unknown): value is Replies => Array.isArray(value) && value.every(x => x === 0 || x === 1);
export const completeTrip = (p: Passenger) => !!p && validPassenger(p, 6);

export function validPassenger(p: Passenger | undefined, cleared: number) {
  if (p === undefined) return true;
  return !!p && typeof p.id === 'string' && Object.hasOwn(PASSENGERS, p.id) &&
    replies(p.replies) && (p.previous === undefined || (replies(p.previous) && p.previous.length === 3)) &&
    p.replies.length >= Math.floor(cleared / 2) && p.replies.length <= Math.min(3, Math.ceil(cleared / 2));
}
