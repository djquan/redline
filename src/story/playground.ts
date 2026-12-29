import { MASTERWORKS } from '../rules/masterworks';
import type { Tale } from './world';

interface Game {
  title: string;
  rule: string;
  play: string;
  birdie: string;
  rematch: string;
}

/** At third base, Ada writes the rules. Birdie gets to amend them after one game. */
const games: Record<string, Game> = {
  snail: {
    title: 'Last One Home',
    rule: 'Finish after the snail. Both feet must keep moving.',
    play: 'You take the smallest steps you know. Out of the corner of your eye you see Birdie, walking backwards.',
    birdie: 'Well, it didn’t say which way.',
    rematch: 'The snail came second. I came in just after breakfast.',
  },
  glasshouse: {
    title: 'Beanstalk',
    rule: 'Pick a bean. First one to touch the roof wins.',
    play: 'Three green hooks come up through the earth. Ada gets down on her stomach and whispers to the one in the middle.',
    birdie: 'She’s telling it there’s a window open at the top.',
    rematch: 'My bean got out. It’s halfway up the departure board.',
  },
  mitt: {
    title: 'Hot Potato',
    rule: 'Throw the glove. If it catches the ball, both of you win.',
    play: 'Ada throws the ball straight up. Birdie sends the mitt after it. They come down together in your arms.',
    birdie: 'Three winners. Ada, you’ll have to change that bit.',
    rematch: 'We tried it with a real potato. It was lovely with butter.',
  },
  bandstand: {
    title: 'Grand Parade',
    rule: 'Copy the leader. Last one to join in leads.',
    play: 'The little drummer lifts one knee. Ada lifts hers. By the second lap you’ve collected six children and a man delivering ice.',
    birdie: 'Wait. He’s going back for the horse.',
    rematch: 'Nobody told the drummer when to stop. We went right round the lake.',
  },
  theatre: {
    title: 'Understudy',
    rule: 'Your shadow acts a part. You guess who you are.',
    play: 'Your shadow puffs out its chest and struts across the grass. It stops every few steps to peck at the ground.',
    birdie: 'No, try again. You’re the front half of a chicken. I’m the rest.',
    rematch: 'I drew a shadow on a bit of paper. It did a very good me.',
  },
  alleycat: {
    title: 'Cat Census',
    rule: 'Hide. Meow once. The seeker must guess how many cats.',
    play: 'You close your eyes. Two meows come from the bench. A third comes from your pocket. Several more follow from under a hedge.',
    birdie: 'The orange one’s been here since we started. Count him.',
    rematch: 'We counted seven. The eighth one came out when I opened the cream.',
  },
  boxcamera: {
    title: 'Back in a Flash',
    rule: 'Take a picture. Get back to your mark before the picture does.',
    play: 'Ada chalks a cross on the base. There’s a click. You sprint for the fence and find yourself back on the cross, still running.',
    birdie: 'Dead heat. Will you do it again? I want to watch your face.',
    rematch: 'I took a picture of the cake before we cut it. No luck.',
  },
  pencil: {
    title: 'One Red Line',
    rule: 'Change a drawing with one stroke. Pass it on.',
    play: 'You draw a small blue fish. Ada gives it a string. Birdie draws a little girl on the other end, hanging on for dear life.',
    birdie: 'It’s a kite. See, she’s got the wind in her skirt.',
    rematch: 'We passed your drawing round. The fish has taken up the violin.',
  },
  bellows: {
    title: 'Air Mail',
    rule: 'Post a paper plane through a hoop. One puff each.',
    play: 'Your plane makes a slow loop, sails through the hoop and lands in Niles’s breast pocket. He puts on his glasses.',
    birdie: 'Oh, I hope he doesn’t mind. I only put LOVE on it.',
    rematch: 'The postman came. He wants a hoop like ours for the office.',
  },
  'rescue-lamp': {
    title: 'Sardines',
    rule: 'Find the light. Hide beside it. Leave room for the next one.',
    play: 'There’s a glow under the bench. You squeeze in beside Ada. A moment later somebody’s elbow settles comfortably in your ear.',
    birdie: 'Move up a bit. I brought my dad.',
    rematch: 'We all fitted under the table. Best bit of the evening.',
  },
  kingfisher: {
    title: 'Gone Fishing',
    rule: 'Choose a ribbon. First one the bird takes wins.',
    play: 'The bird hovers, folds its wings and dives. Ada and Birdie clap both hands to their hair. It comes up with your shoelace.',
    birdie: 'I’m giving you that. It’s a bow, isn’t it?',
    rematch: 'I tied my ribbon round a sardine. Won by a mile.',
  },
  stormjar: {
    title: 'Weather Report',
    rule: 'Guess how long between the flash and the bang. Keep the lid on.',
    play: 'The glass lights up. You count to four. Birdie gets to five. From somewhere inside the jar comes a very small, tired cough.',
    birdie: 'Poor thing. Shall we give it the afternoon off?',
    rematch: 'It snowed inside the jar. I shook it again for everybody.',
  },
  pilot: {
    title: 'River Pilot',
    rule: 'Shut your eyes. Let the pilot talk you into port.',
    play: 'Two steps left. One ahead. The pilot takes you the long way round a treacherous patch of daisies. A little hand slips into yours.',
    birdie: 'You can open them. We’re on the island. Want to look for shells?',
    rematch: 'Ada got me safely past the fire. I ran aground in the trifle.',
  },
  fastclock: {
    title: 'Borrow a Second',
    rule: 'Clap on the tick. When the clock skips a beat, keep it for later.',
    play: 'Clap. Clap. Silence. A sparrow on the fence tips its head to one side. Nobody moves a muscle.',
    birdie: 'I’m saving mine for when Dad’s asleep.',
    rematch: 'I saved up a whole minute and used it for another wish.',
  },
  planetarium: {
    title: 'Join the Stars',
    rule: 'Pick three stars. Tell us what you see.',
    play: 'Under a borrowed coat, seven points of light swim into focus. You trace a bear. Ada sees a saucepan. Birdie picks the three in the handle.',
    birdie: 'Three ants. See that little one? She’s carrying the moon.',
    rematch: 'I found Birdie’s ants in the real sky. They’re still going.',
  },
};

export function toys(t: Tale) {
  return (t.pack ?? []).filter(p => games[p.id] && MASTERWORKS[p.id]).reverse()
    .map(p => ({ ...p, name: MASTERWORKS[p.id]!.name, game: games[p.id]! }));
}

export function partyGame(t: Tale) {
  const id = t.flags.find(f => f.startsWith('ball-game-'))?.slice('ball-game-'.length);
  if (id && Object.hasOwn(games, id) && Object.hasOwn(MASTERWORKS, id)) return { toy: id, ...games[id]!, tool: MASTERWORKS[id]!.name };
}

/** Em writes on the cake paper or, if a different promise took that moment, on the postcard. */
export function supperGift(t: Tale) {
  if (t.flags.includes('bring-game')) return partyGame(t)?.toy;
  if (t.flags.includes('bring-flame')) return 'candle';
  if (t.flags.includes('bring-recipe')) return 'recipe';
}

export function supperNews(id: string) {
  if (id === 'candle') return 'The candle came. It took two goes. Wish you’d seen it.';
  if (id === 'recipe') return 'I fed twenty on your recipe. I had to do the washing up in the bath.';
  if (Object.hasOwn(games, id)) return games[id]!.rematch;
}
