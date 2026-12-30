import type { End } from './letters';
import type { Tale } from './world';

interface LastWord {
  id: string;
  text: string;
  title: string;
  answer: string;
}

interface Stop {
  question: string;
  ways: [LastWord, LastWord];
}

/** The choice at the end of Act I is permanent. This is what you make of it. */
export const LAST_STOPS: Record<End, Stop> = {
  open: {
    question: 'Eleven people got out of the last car on Tuesday. Tonight there are hands at every window. Somebody has brought a long plank and a coil of rope.',
    ways: [
      {
        id: 'gangway', text: 'Lay the plank across the gap. Help the ones who can’t jump.',
        title: 'The gangway',
        answer: 'A man in a wheelchair comes over backwards, working the rims with his thumbs. His daughter meets him halfway. He makes her get behind him. He’s been practising.',
      }, {
        id: 'rope', text: 'Run the rope the length of the platform. Give everyone something to pull on.',
        title: 'All together',
        answer: 'The driver feels it, forty yards of good hemp coming tight, and gives you half a second more. Twenty-three people come through. On the platform twenty-three more pairs of hands take hold.',
      },
    ],
  },
  forward: {
    question: 'In your pocket, Nell’s letter. She got your name off a scrap of paper with the side of a pencil. Where will you put it?',
    ways: [
      {
        id: 'hello', text: 'Put on a name badge. Introduce yourself at the station.',
        title: 'Pleased to meet you',
        answer: 'By closing time you’ve shaken hands with a hundred and seven people. A woman comes back to do it twice. “I know,” she says. “I wanted to see if you’d remember me.”',
      }, {
        id: 'reply', text: 'Write Nell a letter. Start with the day her father came to school.',
        title: 'Dear Nell',
        answer: 'You run out of paper halfway through the part about her dad. A week later a parcel comes. A new exercise book. On the cover, in Nell’s best hand, VOLUME TWO.',
      },
    ],
  },
  seated: {
    question: 'The man with the flask is starting a newspaper in the next car. You’re the only one who’s been outside lately. He’s saved you half the front page.',
    ways: [
      {
        id: 'weather', text: 'Do the weather. Start with the rain at Low Fell.',
        title: 'The evening forecast',
        answer: 'You draw the rain, and the little house with water halfway up the door. Underneath, in red, you put ALL FORTY-SEVEN SAFE. By morning you’ve had three offers of a spare room.',
      }, {
        id: 'births', text: 'Print the births column. You’ve got two.',
        title: 'Births and announcements',
        answer: 'A baby girl born on a hill. A night porter born on a Friday at a telephone. Under the announcements a reader has pencilled in an offer to knit. What size is the porter?',
      },
    ],
  },
  relieved: {
    question: 'Eighty-six seconds at Farragut North. You can spend them any way you like.',
    ways: [
      {
        id: 'cab', text: 'Invite a passenger into the cab. Show them where the brake is.',
        title: 'The second driver',
        answer: 'The first lesson takes eighty seconds. In the six you have left, your pupil asks when you last had a day off. You’ve gone three more stops before you think to ask when they have.',
      }, {
        id: 'step', text: 'Put down the step. Go out on the platform yourself.',
        title: 'Eighty-six seconds',
        answer: 'You buy an orange. Peel it. Give half to the person on the next bench. There’s time to get the white bits off, and ask how their day’s been, and hear the answer.',
      },
    ],
  },
  nonstop: {
    question: 'There’s no one left to see off. Just you and an empty train and a good long stretch of evening.',
    ways: [
      {
        id: 'coats', text: 'Find the owners of the last eighteen coats.',
        title: 'Left in the pockets',
        answer: 'From a half-finished shopping list, a matchbook and a bus transfer, you get the first coat as far as a street in Baltimore. There’s a dog at the gate. He knows the sleeve.',
      }, {
        id: 'flowers', text: 'See what will grow in the sunshine coming through the windows.',
        title: 'The greenhouse car',
        answer: 'The first thing up is a tomato. You have to run a string right up to the luggage rack. In August a packet of seeds arrives from a town that hasn’t had a summer in years.',
      },
    ],
  },
  exchange: {
    question: 'At the station they ask if you’d like a little plate on the bench. There’s room for a name and one line underneath.',
    ways: [
      {
        id: 'plate', text: 'Put down the name. Underneath it, “I let you go.”',
        title: 'The brass plate',
        answer: 'You sit there until they’ve put the last screw in. Someone asks if you knew each other. You say yes. It takes you the better part of the night to tell the rest.',
      }, {
        id: 'bench', text: 'Leave the bench as it is. Sit down and write the letter you owe.',
        title: 'Yours to say',
        answer: 'You spoil three sheets trying to find a word big enough. On the fourth you put down what you had for breakfast, who you met, and what you wish you’d said when there was time.',
      },
    ],
  },
  dean: {
    question: 'Osric Vell puts a piece of chalk in your hand. For once he’s in the front row. He’s brought a fresh notebook.',
    ways: [
      {
        id: 'vowels', text: 'Ask him to teach the class how to say Low Fell.',
        title: 'Two vowels',
        answer: '“Pencils down. Watch my mouth.” He sounds just like Sela. He gets both vowels right. A mile away the ivy over a ruined platform stirs, and the first two letters of the station name come back.',
      }, {
        id: 'erasure', text: 'Write out the missing clause that let the children go home.',
        title: 'Read the small print',
        answer: 'Somebody in the back asks who left it out. Vell sits down. He stays for the whole discussion. At the end he tears the attendance page out of his book and passes it back for corrections.',
      },
    ],
  },
  terminus: {
    question: 'Between the rails you find a telephone directory. It lists the people who got off on the wrong side. Most of the addresses begin with “Near”.',
    ways: [
      {
        id: 'map', text: 'Turn the book sideways. Start a map.',
        title: 'Near the barley field',
        answer: 'A barley field. A dentist’s chair. A road with two names. The first time somebody uses your map they go six miles out of their way. Two sisters meet in the middle of a ford.',
      }, {
        id: 'list', text: 'Leave space beside each name for someone who’s looking for them.',
        title: 'The other column',
        answer: 'The first entry is a recipe for a birthday cake. The second is a correction in another hand. The two cooks have been living on opposite sides of the same hill.',
      },
    ],
  },
  dark: {
    question: 'Somebody in the dark has drawn a crossword on the inside of the glass. There’s room for one more clue on your side.',
    ways: [
      {
        id: 'light', text: '“A light to steer by. Six letters.”',
        title: 'Six across',
        answer: 'A finger writes BEACON. Then it wipes out the word and draws a little lighthouse. You draw the rocks underneath it. The next night the sea goes on for three windows.',
      }, {
        id: 'company', text: '“What I can give you. Seven letters.”',
        title: 'Seven down',
        answer: 'COMPANY. The Y runs off the pane. A hand reaches up and draws another square. You go back every night. Sometimes you do the crossword. Sometimes you just sit.',
      },
    ],
  },
};

export function lastWord(t: Pick<Tale, 'ending' | 'flags'>) {
  const end = t.ending;
  if (!end || !Object.hasOwn(LAST_STOPS, end)) return;
  return LAST_STOPS[end as End].ways.find(c => t.flags.includes('last-word-' + c.id));
}
