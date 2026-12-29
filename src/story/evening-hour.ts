import { setCounter } from './night-counter';
import { SERVICES, type Service } from './services';
import type { BootShot, Chapter, Director, Speaker } from './director';
import { dressMarket } from './porchlight';
import { reflection } from './long-distance';
import { announcement } from './receiver';
import { JOE } from './long-table';
import { KAVI, LUZ } from './market';
import { ALBA, here } from './number-six';
import { JOAN } from './other-side';
import { DENISE, WORKER, only } from './people';
import { FOURTH_ACT } from './school';
import { ESTHER } from './signal-box';
import type { World } from './world';

const emSpot = (em: Required<Speaker>) => here(em, 'em', 4, 5, 3, 5);
const stall = here(JOE, 'joe', 10, 3, 10, 5);
const alba = here(ALBA, 'alba', 17, 4, 16, 5);
const kavi = here(KAVI, 'kavi', 16, 5, 17, 4);
const luz = here(LUZ, 'luz', 11, 4, 11, 5);
const seller = here({ name: 'Mr. Brown', look: { ...WORKER, hair: '#bfbcb3', cloth: '#35654d', features: ['market-apron', 'glasses'] } }, 'apples', 7, 3, 3, 5);
const market = (em: Required<Speaker>) => [emSpot(em), esther, stall, luz, alba, kavi, seller];
const esther = here(ESTHER, 'esther', 3, 5, 4, 5);

async function shelter(d: Director, w: World) {
  const em = reflection(w);
  await d.scene('market', 'dusk');
  await dressMarket(d, w);
  if (w.has('bag-waiting')) await d.showObject('schoolbag-cart', true);
  await d.crowd(market(em));
  await d.look({ x: 3.3, y: 5 }, 0.91);
  await d.say(null, 'Friday evening. On the way back to Union Market, Em stops at every shop window. Sometimes there’s a face in the glass. Sometimes there are two.');
  const recording = announcement(w);
  if (recording) {
    await d.say(null, `A loudspeaker crackles overhead. “${recording}” A little snort. A woman at the fruit stall snorts back.`);
    await d.say(em, 'Oh, they got it.');
  }
  await d.say(em, 'Do people always stare like this?');
  await d.say(ESTHER, 'They’re trying to work out who’s going to tell you about your shoes.');
  const show = (shoes: BootShot) => d.look({ x: 3.3, y: 5 }, 0.78, { acting: { shoes } });
  await show('lefts');
  await d.say(null, 'Em looks down at two left boots. Inside each heel the cobbler has stamped a little L.');
  const shoes = await d.choose(null, 'They’re both very good boots.', [
    ...only(w.has('tonic'), { id: 'tonic-boot', text: 'Tap a spoon on a cup. See what Tonic brings.', why: 'The clinic’s orange cat' }),
    { id: 'swap-boot', text: 'Trade your right boot for one of theirs.' },
    { id: 'find-boot', text: 'Go to Lost Property. Ask for a right.' },
    ...only(w.tale.silver >= 5, { id: 'new-boots', text: 'Buy Em a pair at the market.', why: '5 silver' }),
  ]);
  w.flag(shoes.id);
  if (shoes.id === 'tonic-boot') {
    await d.look({ x: 3.3, y: 5 }, 0.72, { acting: { luggage: 'boot' } });
    await d.say(null, 'Three taps. A right boot slides out from under the soup stall. Two bright eyes peer over the top.');
    await d.say(em, 'Look at the heel. I wore it down waiting for you. Just like the other one.');
    w.did('Tonic found Em’s missing boot under Joe’s stall.');
  } else if (shoes.id === 'swap-boot') {
    await show('swap');
    await d.say(em, 'Now you’ve got two left ones. It’s a start.');
    await show('mended');
    await d.say(null, 'You take turns limping until a cobbler takes pity on you. He turns the spare left into a right. There’s a little square of new leather where your big toe goes.');
  } else if (shoes.id === 'find-boot') {
    await show('spare');
    await d.say(null, 'There’s a whole box of them. Em chooses one and puts a left in the box for the next person.');
    await d.say(em, 'It’s warm. Someone’s only just been here.');
  } else {
    w.earn(-5);
    await d.crowd(market(reflection(w)));
    await show('green');
    await d.say(em, 'The green ones. Please. I’ve wanted the green ones every time you walked past.');
  }
  await d.say(ESTHER, w.has('clinic-rooms') ? 'Your bed went to the night nurse. I got you two more at the far end. You can put your things down.'
    : w.has('clinic-load') ? 'Joe had your name down for a bed. I asked if you could have the next one along as well.'
    : 'There are two beds free at the end. Put your things on them. You’ll want somewhere to sleep tonight.');
  await d.say(em, 'I’ll take the one by the lamp. Is there a place I could get breakfast?');
  await d.say(ESTHER, 'Next stall over. He’ll give you a job if you stand still long enough.');
  await d.look({ x: 5, y: 5 }, 1.35, { acting: 'loose-wire' });
  await d.say(null, 'There’s a white wire trailing out of your pocket. The far end is still caught in the glass at Farragut North. This end is starting to ring.');
  w.flag('market-back');
}

async function streets(d: Director, w: World) {
  await d.look({ x: 16.4, y: 4.7 }, 0.69);
  if (w.has('city-roof')) {
    await d.say(KAVI, w.has('market-crew') ? 'My brother’s taking the early shift now. He rings down for breakfast. I’ve got very good at frying onions.'
      : w.has('toll-jobs') ? 'Remember those collectors up on the roof? We put them on wages. Every morning, six sharp, they come round and collect me.'
      : w.has('guarded-kavi') ? 'I went and looked at that beam in daylight. Found an arrow in it right where my neck was. I owe you.' : 'We’re running a car every half hour over Plover. Good views. You get used to the laundry.');
    await d.say(ALBA, w.has('light-rail') ? 'We’ve kept the footpath alongside it. It’s where people go to do their courting.' : 'I’m getting complaints about a man who keeps leaning out of the cab to water his tomatoes.');
    await d.say(KAVI, 'I should go.');
  } else if (w.has('city-flats')) {
    await d.say(ALBA, w.has('water-shift') ? 'Four o’clock tomorrow. You promised me a shift on the pump. I’ve got a pair of gloves in your size.'
      : w.has('water-fixed') ? 'Good pressure right up to the top on Eighth. If you get in before six you can have a hot bath.' : 'Thirty families under cover. No one’s taken the old street sign down. It’s hanging over the lift.');
    await d.say(KAVI, 'I promised a woman on Eighth I’d get her garden back. We’re going to have a go at it on the roof.');
    await d.say(ALBA, 'Put it over my kitchen. I miss the sound of people digging.');
  } else if (w.has('city-divide')) {
    await d.say(ALBA, w.has('flowers-sent') ? 'After May’s we thought we’d try another case. Opened it to see whose it was. Bees.'
      : 'First case came up from the luggage train this morning. Opened it to see whose it was. Bees.');
    await d.say(KAVI, w.has('sack-labels') ? 'Number thirty-seven on your list. The owner met them outside. Got nearly all of them back.'
      : 'Lucky you sent up the letters. One for the postman said what to do about the bees.');
    await d.say(ALBA, 'Four cars still to unload. We’ve sent for a bit more netting.');
  } else {
    await d.say(ALBA, 'They’ve voted to leave the lift where it jammed. Put a staircase through the end car and open up a second market.');
    await d.say(KAVI, w.has('tapping-back') ? 'You can hear the carpenters through the floor. People keep tapping back.'
      : 'All the way up in third class there’s a man selling hats. He’s making a fortune out of the low ceilings.');
  }
  if (w.has('pledge-kept')) await d.say(ALBA, 'You said your piece at the hearing. Same thing you told us when you came in here. I wrote it down in case you ever run for office.');
  w.flag('street-news');
}

async function soup(d: Director, w: World) {
  if (w.has('porchlight-up')) {
    await d.look({ x: 11.6, y: 4.85 }, 0.5);
    await d.say(null, w.has('one-each') ? 'One green hook has broken the surface of May’s coffee tin. An envelope lies beside it. “Right side up. B.”'
      : 'Two new shoots on the mail cart. There are four leaves between them and fourteen names on the waiting list.');
  }
  await d.look(stall.at, 0.67);
  await d.say(JOE, w.has('joe-home') ? 'I tried the old stove when I got home. There was a pot of water on it, just coming to the boil.'
    : w.has('hours-returned') ? 'First day off. I had breakfast in a café. Waited twenty minutes for the toast and enjoyed every one of them.'
    : w.has('day-off') ? 'I heard what you gave up to keep the water back. Here. Strongest coffee I can make without a permit.'
    : w.has('club-paid') ? 'At last. A customer with an account in good standing.' : 'Bowl of soup? On the house. I want to ask you something.');
  if (w.has('glass-sunday')) await d.say(JOE, 'Mrs. Glass wanted me to ask you how long before she can dig it up. She’s been sitting at the window with her fork.');
  await d.say(JOE, 'I could use a hand here at night. Your friend in the red scarf knows what it’s like on the other side of the counter.');
  const reply = await d.choose(JOE, 'Is it all right to ask?', [
    { id: 'joe-ask', text: '“Go on over. Their name’s Em.”' },
    { id: 'joe-wages', text: '“How much?”' },
    { id: 'joe-counter', text: '“Ask Em. Can I help with the night shift?”', why: 'Sponsor meals or help out' },
  ]);
  if (reply.id === 'joe-counter') await setCounter(d, w, JOE);
  else if (reply.id === 'joe-wages') await d.say(JOE, 'Six an hour and all the soup they can stand. I’ll go and see what they say.');
  else await d.say(JOE, 'Em. Right. Half a second. I’ll take a sample.');
  w.flag('joe-offer');
}

async function luggage(d: Director, w: World) {
  await d.look(luz.at, 0.66);
  await d.say(LUZ, 'We’ve got two shifts on the board downstairs now. One to take the calls and one to see the first one gets their dinner.');
  if (w.has('bag-waiting')) {
    await d.look({ x: 11.52, y: 4.68 }, 0.51, { acting: 'bag-corner' });
    await d.say(null, 'Hanging from the cart is the school bag May rescued. A corner of the flap has come loose. Four letters in purple ink. SYLV.');
    const pick = await d.choose(LUZ, 'Know anybody?', [
      { id: 'deliver-bag', text: '“Sylvie Bell. I’m going there tomorrow.”' },
      { id: 'tell-bag', text: 'Leave the address. Let her come and claim it.' },
    ]);
    if (pick.id === 'deliver-bag') await d.showObject('schoolbag-cart', false);
    w.unflag('bag-waiting');
    w.flag(pick.id);
    await d.say(LUZ, pick.id === 'deliver-bag' ? 'Get her to sign here for me, will you?' : 'I’ll have a word with her. Let her know there’s no charge.');
  } else if (w.has('bag-home')) await d.say(LUZ, 'Sylvie asked if I could look for something else she lost. I told her of course. She’s sent me a drawing of a tree.');
  else await d.say(LUZ, 'Somebody asked me if I’d mind keeping an eye on their suitcase. I said, “How long?” They said, “I don’t know. Is there a train on Monday?”');
  await d.say(LUZ, 'That’s a nice question to get. When’s the next train?');
  w.flag('luz-news');
}

async function questions(d: Director, w: World) {
  await d.look({ x: 3, y: 5 }, 0.76);
  await d.say(ESTHER, 'I know that ring. You can let it go a minute. There’s something I need to get done first.');
  await d.walk('extra-luz', [{ x: 10, y: 4 }, { x: 9, y: 5 }, { x: 8, y: 6 }, { x: 4, y: 6 }]);
  if (w.has('answer-listen')) {
    await d.say(LUZ, 'I’ve got your statement. Ready?');
    await d.say(ESTHER, 'No. Go ahead.');
    await d.say(null, 'Luz plays the tape. The apple sellers come out from under their awnings. Esther turns to face them as her own voice tells them what she did.');
    w.flag('statement-played');
  } else {
    if (w.has('answer-later')) {
      await d.say(ESTHER, 'You said to ask again when we were both dry. When you heard me on the phone, did you want to leave me down there?');
      const answer = await d.choose(null, 'Her hands are still shaking.', [
        { id: 'esther-yes', text: '“For a minute.”' },
        { id: 'esther-no', text: '“No. I wanted you up here where people could ask you things.”' },
        { id: 'esther-pass', text: '“I don’t think I want to tell you.”' },
      ]);
      w.flag(answer.id);
      if (answer.id === 'esther-pass') await d.say(ESTHER, 'Fair enough.');
    }
    await d.say(ESTHER, 'Some of you will know my voice. I’m the woman on the eight forty-seven. When we ran short of passengers I asked people to fill the seats.');
    await d.say(null, 'She tells them how much she knew about what happened to the people in those seats. Nobody goes back to work.');
    w.flag('statement-live');
  }
  await d.say(LUZ, 'I’ve got a question. When I took the board I found calls that went back sixty years. When you went home at night, did anybody take over?');
  await d.say(ESTHER, 'No.');
  await d.say(LUZ, 'I want a list of the calls you missed. I’ll work down from the top. You start at the bottom.');
  await d.say(ESTHER, 'There’s a second book for Sundays.');
  await d.say(LUZ, 'I’ll bring a bigger table.');
  w.flag('esther-answered');
}

async function wire(d: Director, w: World, em: Required<Speaker>) {
  const agent = w.dead('denise') ? JOAN : DENISE;
  const phone = { ...agent, name: agent.name + ' · on the phone' };
  await d.cue('ringback');
  await d.showObject('glass-cord', true);
  await d.look({ x: 2.5, y: 5 }, 0.65, { acting: 'market-plug' });
  const caller = { ...phone, acting: 'market-call' as const };
  await d.say(null, 'You plug the loose end of the wire into the blue phone. It stops ringing. In your ear, the sound of somebody eating crisps.');
  await d.say(caller, agent === JOAN ? 'Joan Bird. I’ve been feeding dimes into this thing for twenty minutes.' : 'Denise Okafor. Just so we’re clear, I’m on my break.');
  await d.say(caller, 'I’ve got people on the platform trying to get a message through the glass. There’s a man here with a fish. He’s holding it up to the window.');
  await d.say({ ...em, acting: 'market-call' }, 'What sort of fish?');
  await d.say(caller, 'Hang on. He says it’s the first one he’s ever caught. He wants to show his dad.');
  await d.say(LUZ, 'We can run the wire between the two stations for an hour every evening. That’s how long the glass stays warm. What shall we put on it?');
  const plan = await d.choose(null, 'They’ve left you a pair of pliers and a spool of solder.', [
    { id: 'calls', text: 'Wire up the two phones. A private line.', why: '20 calls a night · Three minutes each' },
    { id: 'post', text: 'Put a pen at each end. Have one follow the other.', why: '100 letters a night · Room for drawings' },
    { id: 'radio', text: 'Run it up to the station speakers.', why: 'An hour of radio · Everyone can hear' },
  ]);
  const key = plan.id as Service;
  w.flag('wire-' + key);
  if (key === 'calls') await d.say(LUZ, 'I’ll get something to hang up round the phone. Everybody, could you very kindly look the other way?');
  await d.showObject(`service-${key}`, true);
  await d.look({ x: 1.76, y: 4.42 }, 0.61);
  if (key === 'calls') {
    await d.walk('extra-apples', [{ x: 6, y: 3 }, { x: 5, y: 4 }, { x: 2, y: 4 }, { x: 1, y: 5 }, { x: 2, y: 6 }]);
    await d.look({ x: 1.76, y: 4.42 }, 0.61, { acting: 'market-father' });
    await d.say(null, 'Mr. Brown, the apple seller, wipes his hands on his white apron. You turn your back. For three whole minutes you listen to him laughing.');
  } else if (key === 'post') {
    await d.look({ x: 1.76, y: 4.42 }, 0.61, { acting: 'first-catch' });
    await d.say(null, 'The pen on the counter kicks once. Very slowly it draws a fish. It’s as long as the paper, so the tail has to go round the corner.');
    await d.look({ x: 1.76, y: 4.42 }, 0.61, { acting: 'weighed-fish' });
    await d.say(em, 'He’s put the weight underneath. Look how many times he’s changed it.');
    await d.walk('extra-apples', [{ x: 7, y: 2 }]);
    await d.look({ x: 6.5, y: 1.7 }, 0.38);
    w.flag('first-catch');
    await d.showObject('stall-fish', true);
    await d.say(null, 'Mr. Brown, the apple seller, pins the drawing to his stall. “My boy Harry. Never told a lie in his life.” You keep the carbon copy.');
  } else {
    await d.say(phone, 'You’re listening to Radio Plover. Our first guest is Mr. Harry Brown. Harry, where did you catch it?');
    await d.look(seller.at, 0.58);
    await d.say(null, 'A very soft voice says the name of a river. Mr. Brown, the apple seller, puts down his knife and looks straight up at the sky.');
    await d.say(null, '“I taught him to fish there,” he says.');
  }
  await d.say(em, 'Could I have tomorrow evening? Just a little bit of it. I’ve got somebody I want to reach.');
  w.did(SERVICES[key].name + ' opened at Union Market. ' + SERVICES[key].note);
}

export const EVENING_HOUR: Chapter = {
  id: 'evening-hour', title: 'The Evening Hour', place: FOURTH_ACT,
  lead: w => w.has('esther-answered') ? 'Find a use for the wire from Farragut North.' : 'Catch up with the market, then meet Esther at the blue phone.',
  async play(d, w) {
    await shelter(d, w);
    for (;;) {
      const spot = await d.roam([
        { id: 'street-news', label: 'Alba and Kavi', at: alba.at, actor: alba.id, done: w.has('street-news') },
        { id: 'soup-news', label: 'Joe’s offer', at: stall.at, actor: stall.id, done: w.has('joe-offer') },
        { id: 'luz-news', label: 'Luz · Lost Property', at: luz.at, actor: luz.id, done: w.has('luz-news') },
        { id: 'blue-wire', label: 'Esther · The blue phone', at: esther.at, actor: esther.id, height: 3.4, purpose: 'lead',
          gatherAt: [{ x: 3, y: 6 }, { x: 3, y: 7 }, { x: 4, y: 7 }, { x: 2, y: 8 }] },
      ]);
      if (spot === 'blue-wire') break;
      if (spot === 'street-news') await streets(d, w);
      if (spot === 'soup-news') await soup(d, w);
      if (spot === 'luz-news') await luggage(d, w);
    }
    await questions(d, w);
    await wire(d, w, reflection(w));
    await d.look({ x: 3.8, y: 5.1 }, 0.76);
    await d.say(null, 'On each of the camp beds you find a piece of folded paper. On yours, in orange crayon, two words. BRING EM.');
    w.flag('two-invites');
  },
};
