import { paySlipWaiting } from './room-seven';
import { pigeonWaiting } from './pigeon';
import type { Goal } from '../rules/encounter';
import type { Cast } from '../rules/monster';
import type { Bystander, Chapter, Director, Speaker } from './director';
import { campers } from './siding';
import { knowsOrchard } from './orchard';
import { LOCAL_STOPS, requestSource, type LocalStop } from './request-stop';
import { nightMail } from './yard';
import { plea } from './fireside';
import { ABERNATHY, ALDIS, HESSA, TRAVELLER, VANE, WORKER, VELL, VOICE, WET_HAT, as, chorus, setOut, crowd, only } from './people';
import { type Mate, type World, firstName } from './world';

const RAIDERS: Cast[] = [{ id: 'orc-veteran', name: 'A raider with a torch' }, { id: 'orc-scrapper' }, { id: 'orc-scrapper', round: 2 }, { id: 'orc-scrapper', round: 2 }, { id: 'orc-scrapper', round: 3 }];
const GUARDS: Cast[] = [{ id: 'ruffian-foe', name: 'The captain of the palace guard', hp: 24, look: { ...VANE.look, cloth: '#7a1428', skin: '#e0a878' } }, { id: 'archer-sentry', name: 'A guard on the balcony', hp: 14, look: { ...VANE.look, cloth: '#7a1428', cape: false } }, { id: 'cultist', name: 'A guard with soup on him', hp: 11, look: { ...WORKER, cloth: '#7a1428' } }];
/** Vreka comes first, because she is the one to keep alive. */
const PACK: Cast[] = [{ id: 'orc-veteran', name: 'Vreka', look: { ...as('grukka').look, hair: '#b9542c', cloth: '#395a43', cape: false, headgear: false, features: ['tusks', 'winter-wraps'] }, guest: true }, { id: 'wolf' }, { id: 'wolf' }, { id: 'wolf', round: 2 }, { id: 'wolf', round: 3 }];
const OUTSIDE: Cast[] = [{ id: 'ghoul-stalker', name: 'Something off the outside of the train' }, { id: 'skeleton-guard' }, { id: 'zombie-shambler' }, { id: 'ghoul-stalker', round: 2 }, { id: 'skeleton-guard', round: 3 }];

const CAPTAIN: Required<Speaker> = { name: 'The captain', look: as('maren').look };
const BARD: Required<Speaker> = { name: 'The goblin on the table', look: { ...as('fizzwick').look, features: ['goblin-ears'], cloth: '#4e236a', accent: '#f5b457', cape: false } };
const ELF: Required<Speaker> = { name: 'The young elf', look: as('ilyrene').look };
const WIFE: Required<Speaker> = { name: HESSA.name, look: { ...HESSA.look, skin: '#e0a878', features: ['red-scarf'] } };
const VREKA: Required<Speaker> = { name: 'Vreka', look: PACK[0]!.look! };
const LINNET: Required<Speaker> = { name: 'Linnet', look: { ...TRAVELLER, skin: '#f6c9a4', hair: '#c98a3e', cloth: '#35568a', features: ['braids'], scale: 0.92 } };

const stand = (who: Required<Speaker>, x: number, y: number, facing: Bystander['facing']): Bystander => ({ ...who, at: { x, y }, facing });

/** What happened at a local stop has already happened, so nobody who dies there takes a seat. */
async function skirmish(d: Director, w: World, foes: Cast[], goal: Goal) { w.afterFight(await d.fight(foes, goal)); }

interface Stop { id: LocalStop; whose: Mate[]; play(d: Director, w: World): Promise<void>; /** What it costs to let it go by. */ missed(d: Director, w: World): Promise<void> }

async function shutGate(d: Director, scarf = false) {
  await d.look({ x: 2.95, y: 5.8 }, 0.73);
  await d.showObject('portcullis', true);
  if (scarf) await d.showObject('caught-scarf', true);
}

const BRIDGE: Stop = {
  id: 'bridge', whose: ['maren', 'brannoch'],
  async play(d, w) {
    const maren = w.along('maren'), bran = w.along('brannoch'), knew = w.has('bridge-told');
    await d.scene('bridge', 'night');
    const captain = { ...stand(CAPTAIN, 3, 6, { x: 9, y: 9 }), holding: { off: 'steel-shield' }, gesture: 'halt' as const };
    await d.crowd([captain, stand(WIFE, 9, 6, { x: 3, y: 6 }), ...crowd(10, [9, 4, 6, 5], { x: 2, y: 6 })]);
    await d.look({ x: 6.8, y: 5.66 }, 1.49);
    await d.say(null, 'Cold air, and running water a long way down. It’s a stone bridge, at night. Behind you there’s a gate with its teeth up. Ahead of you there’s a wedding. You can hear that it’s a wedding. It’s running.');
    if (maren) await d.say(as('maren'), 'No.', 'That’s the bell. That’s the first bell. We’ve got about four minutes.');
    if (bran && !knew) await d.say(as('brannoch'), 'I was at the forge. I heard it from the forge. What are we doing here, lass?');
    await d.look({ x: 3.72, y: 5.8 }, 0.75);
    await d.say(null, maren ? 'There’s a captain under the gate with one hand in the air. She’s five years younger than Maren, and she has the same eleven buckles. Her shield hasn’t got a dent in it.' : 'There’s a captain under the gate with one hand in the air. You know the shield. It hasn’t got a dent in it yet. Brannoch knows it, too. You watch him know it.');
    if (!maren) { w.flag('bridge'); w.flag('bridge-told'); await d.say(as('brannoch'), knew ? 'She told me how young she was. I didn’t take her meaning.' : 'That’s the lass from the Kettle. I gave her my good chair.'); }
    const c = await d.choose(CAPTAIN, 'You! Inside or out, I don’t care which! It’s coming down!', [
      { id: 'out', text: 'Out. Buy them a minute.' }, ...only(maren, { id: 'stand', text: 'Let Maren talk to her.', why: 'Maren' }), { id: 'watch', text: 'Stay where you are. It’s already happened.' },
    ]);
    if (c.id === 'watch') {
      await d.crowd([captain]);
      await shutGate(d, true);
      await d.say(null, 'You stand still, and they go by on both sides of you. A fiddler. A bride with her shoes in her hand. The hand comes down. It takes four seconds, and there’s a red scarf on the wrong side of it, and then there’s only the gate.');
      if (maren && bran && !knew) await heard(d, w, false);
      for (const m of ['maren', 'brannoch'] as const) if (w.along(m)) w.regard(m, -1);
      if (maren) await d.say(as('maren'), 'I thought there might be something I’d missed. I’ve looked for it every night. I thought from over here I might see it.');
      w.did('You watched the gate come down.');
      return;
    }
    if (c.id === 'stand') {
      await d.walk('maren', [{ x: 3, y: 7 }]);
      await d.look({ x: 3.74, y: 6.28 }, 0.63);
      await d.say(null, 'Maren goes and stands next to her. Neither of them looks round.');
      await d.say(as('maren'), 'You’re going to wait. You’re about to think of a reason.');
      await d.say(CAPTAIN, 'There are people out there.');
      await d.say(as('maren'), 'Thirty-one. I counted, after. If you do it now, the town’s still here in the morning. Then you hold the rest of the night, and then you don’t ever get to put it down. I came back to see if there was something I’d missed.');
      await d.say(CAPTAIN, 'Was there?');
      await d.say(as('maren'), 'No.');
      await shutGate(d);
      await d.say(null, 'The hand comes down. The captain never does look round. But for five years Maren has told people that she was alone under that gate, and she’s never been able to say why it felt like a lie.');
      w.flag('maren-saw'); w.regard('maren', 3); if (w.has('cause')) w.flag('maren-sum');
      if (bran && !knew) await heard(d, w, false);
      w.did('Maren stood next to herself, and gave the order twice.');
      return;
    }
    await d.meet(RAIDERS);
    await d.showObject('bridge-torches', true);
    await d.look({ x: 19.72, y: 6.16 }, 1.26);
    await d.say(null, 'They come past you on both sides. A fiddler. Two farmers carrying a third. A bride with her shoes in her hand. Behind them, from one parapet to the other, it’s torches.');
    await skirmish(d, w, RAIDERS, { kind: 'hold', rounds: 4 });
    const boy: Required<Speaker> = { name: ALDIS.name, look: { ...ALDIS.look, body: 'Rogue', cloth: '#ebe4d3', scale: 0.8 } };
    await d.crowd([captain, stand(boy, 5, 6, { x: 10, y: 6 })]);
    await d.look({ x: 5, y: 6 }, 0.62, { acting: 'aldis' });
    await d.say(null, 'You hold it for about as long as it takes to say so. A boy in a wedding shirt has got as far as the gate and stopped there, looking back for somebody. He’s about thirteen. You put a hand in the middle of his back.');
    await d.say({ ...boy, acting: 'aldis' }, 'My brother’s still. Hey. Aren’t you coming?');
    await d.look({ x: 3, y: 6 }, 0.75, { acting: 'under-gate' });
    await d.say(null, 'You push. He goes under the teeth with about a second to spare.');
    w.flag('aldis');
    await d.crowd([captain, { ...stand(WIFE, 9, 6, { x: 5, y: 6 }), id: 'hessa' },
      { id: 'wren', look: { ...WIFE.look, features: [], cloth: '#416c90', scale: 0.57 }, at: { x: 9, y: 5 }, facing: { x: 9, y: 6 } }]);
    await d.look({ x: 9, y: 6 }, 0.62, { acting: 'find-wren' });
    await goodbye(d, w, maren, bran, knew);
    w.did('You were on the bridge the night it shut.');
  },
  async missed(d, w) {
    if (!w.ours('maren') || !w.ours('brannoch') || w.has('bridge-told')) { await d.say(null, 'TOLLGATE BRIDGE goes out. For a moment, before it does, you can hear a fiddle.'); return; }
    await d.say(as('brannoch'), 'Tollgate Bridge. Now, I know why that’d be one of mine. Why did it light up when she walked past?');
    const c = await d.choose(as('maren'), 'Brannoch.', [{ id: 'tell', text: 'Tell him, Maren.' }, { id: 'later', text: 'We haven’t got time for this.' }]);
    w.flag('bridge');
    if (c.id === 'tell') await heard(d, w, true);
    else { w.regard('brannoch', -1); w.regard('maren', -1); await d.say(as('brannoch'), 'No. We never have, have we.'); }
  },
};

/** Brannoch finds out whose voice it was. */
async function heard(d: Director, w: World, told: boolean) {
  w.flag('bridge'); w.flag('bridge-told');
  await d.say(as('brannoch'), told ? 'It was you. On the gate. You had your breakfast across from me all week.' : 'That was your voice.');
  await d.say(as('maren'), 'Yes.');
  if (w.bond('brannoch').regard >= 3) { w.flag('bridge-forgiven'); await d.say(as('brannoch'), 'I’ve hated whoever it was for five years. I’d a face for him and all. He’d a beard.', 'Walk next to me. I’m not done being angry. I’d just rather not do it at your back.'); }
  else { w.regard('maren', -1); await d.say(as('brannoch'), 'I’ll do my job. I’ll patch you up if you’re bleeding. Don’t talk to me while I do it.'); }
}

/** Four seconds with Hessa, while she's warm. It's Maren who gives the order, if Maren is here to give it. */
async function goodbye(d: Director, w: World, maren: boolean, bran: boolean, knew: boolean) {
  const hessa = { ...WIFE, acting: 'bran' as const };
  const smith = { ...as('brannoch'), acting: 'hess' as const };
  await d.say(null, 'A flash of red wool, going the wrong way. A little girl has stopped in the middle of the bridge. Hessa goes back for her.');
  if (maren) await d.walk('maren', [{ x: 8, y: bran ? 7 : 6 }]);
  if (bran) {
    await d.walk('brannoch', [{ x: 8, y: 6 }]);
    await d.say({ ...smith, to: WIFE }, 'Hess.');
    await d.say({ ...hessa, to: smith }, 'Bran? What are you doing out here with no coat on? You’ve gone gray. When did you go gray?');
    await d.say({ ...smith, to: WIFE }, 'It was a long day.');
    await d.look({ x: 9, y: 6 }, 0.6, { acting: 'take-stock' });
    await d.say(null, 'She looks at the gate, and the torches, and him. You can see that she was always the quick one.');
    const love = w.bond('brannoch').heart === 'together';
    const c = await d.choose(hessa, 'Oh. It’s that, is it. Well, you, then, whoever you are. Quick. Is he eating?', [
      { id: 'cups', text: 'He still lays out two cups.' }, { id: 'town', text: 'He feeds half the town, and forgets himself.' }, ...only(love, { id: 'love', text: 'I make sure of it.', why: 'You and Brannoch', tone: 'flirt' as const }),
    ]);
    await d.say(hessa, c.id === 'cups' ? 'Then drink the other one, you daft man, it’ll be stone cold.' : c.id === 'town' ? 'That’s him. That’s him all over. Somebody sit on him.' : 'Do you. Good. I was afraid he’d pick somebody quiet.');
    await d.look({ x: 9, y: 6 }, 0.6, { acting: 'last-touch' });
    await d.say(null, 'The girl has hold of her scarf. Hessa puts a hand flat against Brannoch’s cheek. Afterwards, when he tells you about it, he keeps coming back to how warm it was.');
    if (c.id === 'cups') w.flag('hessa-cups');
    w.flag('hessa-met'); w.regard('brannoch', 3);
  } else {
    await d.say(hessa, 'You’re her. You’re the one on the gate.');
    await d.say({ ...as('maren'), acting: 'shout' }, 'Not yet. Yes.');
    await d.say(hessa, 'You’ve an awful face on you. Is it bad, after?');
    await d.say({ ...as('maren'), acting: 'shout' }, 'Yes.');
  }
  if (!maren) { await d.say(hessa, 'Don’t you go hating that girl on the gate, Bran. Look behind me, and count.'); w.flag('bridge-forgiven'); await shutGate(d); await d.say(null, 'DROP IT, somebody shouts. She sounds very young. It takes four seconds.'); return; }
  if (bran) {
    await d.look({ x: 3.43, y: 6 }, 0.53, { acting: 'still-up' });
    await d.say(null, 'Behind you, the captain has thought of a reason. Her hand is still up. The torches are at the third lantern.');
  }
  await d.say({ ...hessa, acting: 'shout' }, 'Then don’t hang about, love. Shout.');
  if (bran) {
    await d.look({ x: 8, y: 6 }, 0.6, { acting: 'the-order' });
    await d.say(null, knew ? 'Maren looks at Brannoch.' : 'Maren looks at Brannoch, and he looks at her, and that’s all the telling there is.');
    await d.say({ ...smith, acting: 'shout-lass' }, 'Shout, lass.');
    w.flag('bridge-told'); w.flag('bridge-forgiven');
  }
  await d.say({ ...as('maren'), acting: 'drop-it' }, 'DROP IT!');
  await shutGate(d);
  await d.say(null, 'The captain hears it, and her hand comes down. She’ll think for five years that it was her own voice.', 'It takes four seconds. The doors close on the last one.');
  w.flag('bridge'); w.flag('hessa-forgave'); w.regard('maren', 3);
  if (bran) w.did('Hessa told Maren to shout, and Brannoch said it too.'); else w.did('Hessa told Maren to shout.');
}

const CORONATION: Stop = {
  id: 'hall', whose: ['pip', 'fizzwick'],
  async play(d, w) {
    const pip = w.along('pip'), fizz = w.along('fizzwick');
    await d.scene('hall', 'night');
    const toSinger = { x: 12, y: 6 };
    const soloist: Bystander = { ...stand(BARD, 12, 6, { x: 11, y: 11 }), id: 'young-fizzwick', lift: 1.2, offset: { x: 0, y: -0.5 }, gesture: 'sing' };
    await d.crowd([
      { id: 'young-king', look: { ...VANE.look, body: 'Rogue', scale: 0.72, cloth: '#523485', hair: '#e89d44' }, at: { x: 11, y: 1 }, facing: toSinger },
      { id: 'chamberlain', look: { ...VANE.look, body: 'Mage', cloth: '#353159', features: ['glasses', 'beard'] }, at: { x: 11, y: 2 }, facing: { x: 11, y: 1 }, offset: { x: -0.18, y: 0.04 } },
      { id: 'young-pip', look: { ...as('pip').look, features: [], scale: 0.66, cloth: '#433860' }, at: { x: 8, y: 1 }, facing: toSinger, lift: 3.6, offset: { x: 0.1, y: 0.29 }, gesture: 'listen' },
      soloist,
      ...[5, 6, 14, 15].map((x, i): Bystander => ({
        look: { ...VANE.look, scale: 0.83, cloth: '#88263c', skin: i % 2 ? '#9a6045' : '#f2c78e', headgear: true },
        at: { x, y: 0 }, facing: { x: 10, y: 13 }, lift: 3.64, gesture: 'trumpet',
      })),
      ...crowd(5, [8, 7, 2, 6], toSinger), ...crowd(5, [14, 5, 2, 7], toSinger),
    ]);
    const plinth = { x: 12, y: 1.5 };
    await d.look(plinth, 0.72);
    await d.say(null, 'Trumpets. There are a lot of them, and they aren’t all on the same page. At the far end of a red carpet, a boy of nine is being told not to touch his own crown.');
    await d.look({ x: 12.3, y: 5.65 }, 0.59);
    await d.say(null, 'Between the swans, a goblin in a borrowed coat is doing all three parts of a three-part song. Nobody in the room is looking at anything else. That’s the idea.');
    if (fizz) await d.say(as('fizzwick'), 'Oh! Oh, I know this one! I’m about to be wonderful!');
    if (pip) await d.say(as('pip'), 'Can we get back on the train, please?');
    await d.look({ x: 7.4, y: 0.42 }, 0.54);
    await d.say(null, 'Above the hall, behind a banner, there’s a very small burglar. He’s meant to be at the crown by the second chorus. He’s got his chin on his hands.');
    if (pip && fizz) {
      w.flag('pip-fizz');
      await d.say(as('fizzwick'), 'You’re listening!');
      await d.say(as('pip'), 'I heard both encores. Then I went out of the window, and I didn’t take a thing.');
      await d.say(as('fizzwick'), 'I know. I’d worked that out by about month five. The crown went, you see. Somebody had it. They did me for it. Eight months! I kept quiet, because I thought it was you, and I was giving you time.');
      await d.say(as('pip'), 'Eight... You never said.');
      await d.say(as('fizzwick'), 'You never asked where I’d been.');
    } else if (fizz) await d.say(as('fizzwick'), 'The crown goes missing in a minute. They did me for it. Eight months! I kept quiet, because I thought Pip had it, and I was giving him time. He hadn’t, though. Nobody ever found out who did.');
    else await d.say(as('pip'), 'I went out of the window. I didn’t take a thing. But the crown went, that night, and he did eight months for it, and I let everybody go on thinking it was us. Nobody ever found out who.');
    await d.look(plinth, 0.72);
    const c = await d.choose(null, 'Everybody in the hall has their back to the crown.', [
      ...only(pip, { id: 'send', text: 'Go down there, Pip. You’ve got until the last chorus to say goodbye to him.', why: 'Pip' }),
      { id: 'clap', text: 'Stay for the song.' }, { id: 'crown', text: 'Nobody ever found out who. Take the crown.', check: { skill: 'thievery', dc: 16, by: w.you.id } },
    ]);
    if (c.id === 'crown') await d.showObject('little-crown', false);
    if (c.passed) {
      w.flag('crown'); w.earn(60); w.did('You stole a crown, and Fizzwick had already done the time for it.');
      await d.say(null, 'It’s heavier than it looks. A purse of sixty silver is tucked inside the velvet. You’re back behind the pillar before the second chorus. Somewhere in the last four years, a small mystery shuts behind you like a door.');
      if (fizz) { w.regard('fizzwick', -4); await d.say(as('fizzwick'), 'That was you.', 'That was YOU. I made up a whole person! I gave him a hat! I used to talk to him, at night, and ask if it was worth it!'); }
      if (pip) { w.regard('pip', -2); await d.say(as('pip'), 'I put things back. I know that nobody believes it. But I’d have put that back.'); }
      return;
    }
    if (c.id === 'crown') await d.say(null, 'Your hand is about an inch away when somebody says “Oi.” You let go. Everybody looks at you. When everybody looks back at the plinth, there’s nothing on it, and you never do see who.');
    if (c.id === 'send') {
      await d.walk('pip', [{ x: 10, y: 11 }, { x: 10, y: 6 }]);
      await d.look({ x: 11.5, y: 6.5 }, 0.78);
      await d.say(null, 'He goes. He’s the best thief in two worlds, and he walks right up the middle of the carpet, like a man delivering a letter.');
      await d.say(BARD, 'Pip! You got OLD! You’re meant to be up in the GALLERY!');
      await d.say(as('pip'), 'I’m going to leave, in about a minute. I won’t say goodbye. It isn’t that you were bad. You were so good that I couldn’t stand it. I’d never wanted to stay anywhere before.');
      await d.say(BARD, 'Well, hurry up and say it, then. I’ve only got four bars.');
      await d.say({ ...as('pip'), to: BARD }, 'Goodbye, Fizz.');
      await d.say(BARD, 'Goodbye, Pip. You can stay for the last bit, though, can’t you?');
      if (fizz) await d.say(as('fizzwick'), 'I had a fever, after. In the cell. I thought I’d made that up, to be nice to myself.');
      w.flag('pip-and-fizz'); w.regard('pip', 3); w.regard('fizzwick', 3); w.did('Pip said goodbye to Fizzwick, four years late.');
    }
    if (c.id === 'clap') {
      w.flag('hall-applause');
      await d.look({ x: 12, y: 6 }, 0.85);
      await d.say(null, 'You stay for all of it. At the end there’s that half a second when nobody’s sure. You start the clapping.');
      if (fizz) await d.say(as('fizzwick'), 'There WAS somebody! I always said so! Somebody started it, from the back, before the duchess did. You can live on that for eight months. I did.');
      if (pip) await d.say(as('pip'), 'I heard that, from the gallery. I thought, good. He’s got somebody.');
      w.regard('fizzwick', 3); w.regard('pip', 1); w.did('You started the clapping.');
    }
    if (c.id !== 'crown') await d.showObject('little-crown', false);
    await d.showObject('fanfare', false);
    await d.look(plinth, 0.72);
    await d.say(null, 'Then a trumpet stops, and another one, and somebody screams at an empty plinth. The guards all look at the goblin.');
    await d.meet(GUARDS);
    const stay = await d.choose(BARD, 'Encore?', [{ id: 'fight', text: 'Get in their way.' }, { id: 'let', text: 'Let it happen. He does the eight months either way.' }]);
    if (stay.id === 'let') {
      await d.showObject('guarded-bow', true);
      await d.look({ x: 12.3, y: 5.65 }, 0.62);
      await d.say(null, 'He takes a bow, with a guard on each arm. He gets it nearly all the way down.');
      return;
    }
    await skirmish(d, w, GUARDS, { kind: 'hold', rounds: 3 });
    await d.crowd([soloist]);
    await d.showObject('curtain-call', true);
    await d.look({ x: 12.3, y: 5.65 }, 0.62);
    await d.say(null, 'You buy him the length of the hall. He uses it to bow. Then he runs out of the wrong door, straight into the other eleven.');
    w.regard('fizzwick', 1); w.regard('pip', 1);
    if (fizz) await d.say(as('fizzwick'), 'I went the wrong way! I remember! I’ve told people the door was locked!');
  },
  async missed(d, w) {
    if (w.ours('fizzwick')) await d.say(as('fizzwick'), 'I was wonderful, that night. I just thought that somebody should know.');
    await d.say(null, 'CORONATION goes out. The trumpets take a little longer.');
  },
};

async function followTracks(d: Director, w: World) {
  const grukka = as('grukka');
  await d.look({ x: 7.65, y: 5.3 }, 0.46);
  await d.say(null, 'A heel, a scrape, a heel, a scrape. Then a deep furrow off to one side. It ends at the red sack by her foot.');
  await d.say(grukka, 'That’s the old man’s winter ham. Hah! She went back for it.');
  await d.look({ x: 8.85, y: 5.25 }, 0.72);
  const c = await d.choose(null, 'The paw prints follow the furrow. Both wolves are watching the sack.', [
    { id: 'share-food', text: '“Vreka! Throw them the ham. You can have half my supper.”', why: 'Draw the wolves away without a fight' },
    { id: 'protect-food', text: 'She’ll need that food. Cross with Grukka.', why: 'Hold off the pack for four rounds' },
  ]);
  if (c.id !== 'share-food') return false;
  await d.say(VREKA, 'What’s for supper?');
  await d.say({ ...grukka, to: VREKA }, 'For pity’s sake, Vrek. Take the offer.');
  await d.say({ ...VREKA, to: grukka }, 'I’m going to. I want to know what I’m looking forward to.');
  await d.look({ x: 8.9, y: 4.87 }, 0.72);
  await d.say(null, 'She hooks the drawstring over the point of one knife.');
  await d.showObject('wolves-fed', true);
  w.flag('fed-pack');
  w.did('Vreka threw the wolves the old man’s ham. You promised her half your supper.');
  await d.say(null, 'The sack sails past the first wolf. The second gets a mouthful of red wool. There’s a clear way down to the water.');
  return true;
}

const CREEK: Stop = {
  id: 'creek', whose: ['grukka'],
  async play(d, w) {
    const who = as('grukka');
    await d.scene('creek', 'dusk');
    await d.meet(PACK.map((wolf, i) => i ? wolf : { ...wolf, holding: { main: 'dagger', off: 'dagger' } }));
    await d.showObject('vreka-tree', true);
    await d.look({ x: 7.6, y: 9.38 }, 1.1);
    await d.say(null, 'Water, and trees. On this side there’s a park bench, and a sign about dogs. On the other side there isn’t anything that anybody built.');
    await d.say(who, 'Two-Rivers. They gave me that name for following a trail across two rivers in winter.');
    await d.say(who, 'We were hungry. The old man worked out how many mouths we could feed. Made a list of the rest. My sister Vreka was on it, for her leg. She ran. They sent the best there was. So I went.',
      'Four days I followed her. Got here. Sat on that rock with my back to the water. Went home and told them I’d swum across and lost her at the second river.',
      'There’s only the one.');
    await d.look({ x: 8.4, y: 5.08 }, 0.68);
    await d.say(null, 'On the far bank there’s somebody sitting against a tree, with one leg out straight and a knife in each hand. Two wolves have come out of the trees. Behind her, something’s been dragged through the snow.');
    const c = await d.choose(who, 'There. I could still not look.', [
      { id: 'ask', text: 'What do you want to do?' },
      { id: 'tracks', text: 'Look closer at the marks in the snow.' },
      { id: 'go', text: 'Look, Grukka. Then get your feet wet.' },
      { id: 'leave', text: 'Then don’t. Some things are better not known.' },
    ]);
    if (c.id === 'leave') {
      w.flag('vreka-left'); w.regard('grukka', -1); w.did('You sat with Grukka while the wolves closed in across the river.');
      await d.say(who, 'Move over. If you’re going to sit here with me, you’re going to listen too.');
      await d.showObject('river-stone', true);
      await d.look({ x: 8.03, y: 7.8 }, 0.83);
      await d.say(null, 'She sits down on the rock with her back to the water. After a while you hear the wolves. She doesn’t turn round. She counts them, though. You can see her lips move.');
      return;
    }
    if (c.id === 'ask') { w.regard('grukka', 1); await d.say(who, 'Hah. Nobody’s ever asked me that at a river.'); }
    const shared = c.id === 'tracks' && await followTracks(d, w);
    await d.look({ x: 8.24, y: 7.28 }, 0.8);
    await d.showObject('creek-crossing', true);
    await d.say(null, shared ? 'Grukka wades in. On the far bank her sister puts the knives away.' : 'She’s already in it up to the knees.');
    await d.showObject('vreka-tree', false);
    await d.showObject('creek-crossing', false);
    if (shared) await d.meet([]);
    else await skirmish(d, w, PACK, { kind: 'hold', rounds: 4, guard: 'foe-0' });
    await d.crowd([{ ...stand(VREKA, 7, 9, { x: 8, y: 9 }), id: 'extra-vreka' }]);
    const sister = { ...VREKA, acting: 'dry-bank' as const, to: who };
    const tracker = { ...who, acting: 'dry-bank' as const, to: VREKA };
    await d.look({ x: 7.8, y: 9.6 }, 0.66);
    await d.say(sister, 'You took your time.');
    await d.say(tracker, 'I was sitting down.');
    await d.say(sister, 'I know. I watched you. An hour you sat there making up that second river. You gave it fish, Gruk. You gave the fish spots.');
    await d.look({ x: 7.8, y: 9.6 }, 0.66, { acting: 'spotted-fish' });
    await d.say(null, 'Grukka makes a noise. It takes you a moment to work out that it’s laughing, and a moment longer to work out that it isn’t.');
    const way = await d.choose(sister, 'So. I’ve one good leg. Which way?', [{ id: 'park', text: 'This side. There’s a city up that hill, and nobody in it has a list.' }, { id: 'home', text: 'Back. Tell them all what the old man did.' }]);
    w.flag(way.id === 'park' ? 'vreka-park' : 'vreka-home'); w.regard('grukka', 3);
    w.did(way.id === 'park' ? 'Grukka crossed the river. Vreka took the path up to Rock Creek Park.' : 'Grukka crossed the river. Vreka went home to take the old man’s chair.');
    const together = way.id === 'park' ? 'room-for-two' : 'dry-bank';
    await d.say(sister, way.id === 'park' ? 'What’s that? A bench? Just for sitting? Whose is it?' : 'Hah! Yes. I’ll walk in at supper. I’ll sit down in his chair.');
    await d.say({ ...tracker, acting: together }, way.id === 'park' ? 'Yours. Move over a bit.' : 'Your knife goes on the left. He hates that.');
    if (shared) {
      await d.say({ ...tracker, acting: together }, 'Rabbit. You were asking about supper.');
      await d.say({ ...sister, acting: together }, 'With the little onions?');
      await d.say({ ...tracker, acting: together }, 'You can have mine. Never cared for them.');
      await d.look({ x: 7.8, y: 9.6 }, 0.6, { acting: way.id === 'park' ? 'bench-supper' : 'bank-supper' });
      await d.say(null, 'You give Vreka half your rabbit. Grukka picks the onions out of her own parcel and adds them, one by one.');
      w.did('You kept your promise to Vreka. Grukka gave her the little onions.');
    }
    await d.crowd([]);
    if (w.has('cause')) await d.say(null, 'Grukka watches her go. Then she looks at you, and she isn’t smiling anymore.');
    await plea(d, w, 'grukka', 'The old man wasn’t cruel. He could count, that’s all. You’ve got a list as well. Is there anybody on it with a bad leg?', 'No. He never answered me, either.');
  },
  async missed(d, w) {
    w.flag('creek-alone');
    w.regard('grukka', -1);
    await d.say(null, 'Grukka steps off the edge, just where TWO RIVERS was a moment ago. Before anybody can shout she’s back. There’s mud to her knees, and it’s dry.');
    await d.say(as('grukka'), 'I went by myself. I sat on a rock. Don’t ask.');
  },
};

const LECTURE: Stop = {
  id: 'lecture', whose: ['ilyrene'],
  async play(d, w) {
    const who = as('ilyrene');
    await d.scene('lecture', 'night');
    const board = { x: 10, y: 1 };
    const seats = [[4, 6], [6, 6], [12, 6], [14, 6], [16, 6], [5, 8], [13, 8], [15, 8], [17, 8]] as const;
    const readers = crowd(10, [4, 5, 14, 1], board);
    const audience: Bystander[] = [
      { id: 'extra-lecturer', ...stand(ELF, 11, 2, { x: 13, y: 8 }), holding: { main: 'chalk' } },
      { id: 'extra-scribe', ...stand(VELL, 8, 6, board), seated: 'scribe', look: { ...VELL.look, features: ['academy-stole', 'glasses'] } },
      { id: 'extra-student', ...stand(LINNET, 18, 11, board), lift: 0.75, holding: { off: 'toll-book' } },
      ...seats.map(([x, y], i): Bystander => ({ ...readers[i]!, at: { x, y }, seated: i % 4 ? 'reader' : 'bench' })),
      { ...readers[9]!, at: { x: 2, y: 7 }, holding: { off: 'toll-book' } },
    ];
    const passenger = { id: 'abernathy', ...stand(ABERNATHY, 10, 0, { x: 10, y: 2 }) };
    await d.crowd(audience);
    await d.look({ x: 10.4, y: 4.08 }, 1.02, { line: 2, at: { x: 11.5, y: 2.35 }, wide: 0.62 });
    await d.say(null, 'Rain on tall windows. There’s a committee, on benches, and most of them have brought something else to read.', 'At the board, Ilyrene Vash, eleven years younger. She holds a piece of chalk as if somebody might take it away.');
    await d.say({ ...who, acting: 'vell-writing' }, 'Osric Vell. The red hood. I was so pleased to see him taking notes. He’s even put down where I coughed.');
    await d.look({ x: 18.5, y: 11.5 }, 0.55, { acting: 'on-the-stairs' });
    await d.say(null, '“There’s my student. Linnet.” Ilyrene lowers her voice. “I saved her a seat in front. She said she could see more from the stairs.”');
    await d.look({ x: 11, y: 2.5 }, 0.66);
    await d.say(ELF, '“Shady Grove. Rockville. Twinbrook.”');
    await d.look({ x: 10.5, y: 1.5 }, 0.76);
    await d.openExit();
    await d.crowd([passenger, ...audience]);
    await d.say(null, 'The blackboard opens down the middle. A gap three inches wide. Somehow you can see a woman in a wet coat from shoulder to shoulder, and the people on either side of her.');
    await d.say({ ...ABERNATHY, to: ELF }, 'Excuse me, dear. Is this my stop?');
    const c = await d.choose(null, 'Young Ilyrene turns to the board. She’s about to shut the door.', [
      { id: 'hold', text: 'Get there first. Hold it open.' }, { id: 'answer', text: 'Ilyrene, answer her before it shuts.' }, { id: 'linnet', text: 'Take Ilyrene to Linnet on the stairs.' },
    ]);
    if (c.id === 'linnet') {
      await d.walk('ilyrene', [{ x: 16, y: 11 }]);
      const professor = { ...who, to: LINNET, acting: 'by-the-rail' as const };
      const pupil = { ...LINNET, to: who, acting: 'by-the-rail' as const };
      await d.look({ x: 17, y: 11 }, 0.75, { acting: 'by-the-rail' });
      await d.say(null, 'Linnet looks over the banister at her professor, then back at the board. Two identical hats. She checks again.');
      await d.say(professor, 'In a month the committee will ask what you saw. I’ll say it was a trick of the light. You’ll tell them the truth, just as I taught you. And I’ll let you stand there alone.');
      await d.say(pupil, 'For how long?');
      await d.say(professor, 'Eleven years. I’m sorry, Linnet. Tell them anyway. It’s the best work either of us ever does.');
      await d.say(pupil, 'I’d rather like to do my best work a little later than nineteen. May I borrow your ruler?');
      await d.look({ x: 17, y: 11 }, 0.75, { acting: { nightRegister: 'lecture', borrowed: true } });
      await d.say(null, 'On the inside cover of her notebook Linnet draws the gap to scale. Between the two lines she writes down what the woman said.');
      w.flag('linnet'); w.regard('ilyrene', 3); w.did('Ilyrene told her student to tell on her.');
      return;
    }
    if (c.id === 'hold') {
      await d.meet(OUTSIDE);
      await d.say(null, 'It’s a heavy door. It wants to close, the way water wants to go downhill. You get a shoulder into it, and somebody gets a shoulder next to yours, and it stops.', 'The passengers don’t push. The things that have been riding on the outside do.');
      await skirmish(d, w, OUTSIDE, { kind: 'hold', rounds: 4 });
      await d.crowd([passenger, { id: 'wet-hat', ...WET_HAT, at: { x: 3, y: 8 }, facing: board, seated: 'bench' }, ...audience]);
      await d.look({ x: 4.25, y: 7.6 }, 0.67);
      await d.say(null, 'An old man in a wet hat gets one foot over the sill, and then the other one. He looks down at them. He says “Well, now,” and goes and sits on the end of a bench, next to the committee, with his hands on his knees.');
      await d.say(who, 'There were twelve. At the hearing. I always said that there were twelve of them, and everybody told me eleven. I thought I’d been rattled.');
      w.flag('hands'); w.flag('alighted'); w.did('You held a door, and somebody got off.');
      await chorus(d, w, { maren: 'It stopped dead. You can hold it. All this time, and you can just hold it.', pip: 'It was only a door. All that, and it’s only a door.', brannoch: 'He got off. Did you see? He just stepped off.', fizzwick: 'That’s the verse! That’s the verse where it turns round!', grukka: 'So it can be held. Good. I like knowing that about a thing.' }, 1);
    }
    await d.walk('ilyrene', [{ x: 9, y: 1 }]);
    const professor = { ...who, to: ABERNATHY, acting: 'through-the-slate' as const };
    const neighbor = { ...ABERNATHY, name: 'Mrs. Abernathy', to: who, acting: 'through-the-slate' as const };
    await d.look({ x: 10.5, y: 1.5 }, 0.76, { acting: 'through-the-slate' });
    await d.say(null, c.id === 'hold' ? 'The woman in the wet coat hasn’t moved. She’s still waiting to be told. Ilyrene goes up to the gap.' : 'Ilyrene slips past her younger self. The woman in the wet coat is still waiting for an answer.');
    await d.say(professor, 'No, I’m sorry. What’s your name? Where do you get off?');
    await d.say(neighbor, 'Abernathy. Van Ness. I left the hall light on for the dog. He’s afraid of thunder.');
    await d.say(professor, 'I shut this door on you, Mrs. Abernathy. It’s taken me eleven years to come back and answer you. I’ll know you on the train.');
    await d.say(neighbor, 'And I’ll know you, dear. You’ve got a very honest hat.');
    w.flag('abernathy'); w.regard('ilyrene', 3); if (c.id === 'answer') w.did('Ilyrene answered the question.');
  },
  async missed(d, w) {
    w.regard('ilyrene', -1);
    await d.say(as('ilyrene'), 'Lecture Hall B. No. It’ll keep. It’s kept for eleven years.');
  },
};

const MAIL: Stop = { id: 'yard', whose: [], play: nightMail, async missed() {} };
const STOPS = [BRIDGE, CORONATION, CREEK, LECTURE];
/** How many times the doors open before Georgetown. */
const TIMES = 2;

/** Sees to it that whoever's stop this is gets off with you. */
async function bring(d: Director, w: World, stop: Stop) {
  for (const m of stop.whose.filter((x) => w.ours(x) && !w.along(x))) {
    if (w.beside.length < 3) { w.muster([...w.beside, m], w.teacher); continue; }
    const c = await d.choose(as(m), 'That one’s mine. I’d like to be there, if somebody will give up their place.', w.beside.filter((x) => !stop.whose.includes(x)).map((x) => ({ id: x, text: `${firstName(x)} can wait here.` })));
    w.muster([...w.beside.filter((x) => x !== c.id), m], w.teacher);
  }
  await d.gather();
}

/** The line stops wherever somebody got left behind. There's time for two of them. */
export const LOCAL: Chapter = {
  id: 'local', title: 'Local Service', place: 'Stops that aren’t on the map',
  lead: (_, scene) => scene === 'siding'
    ? 'Choose a stop to visit, or head straight to Georgetown. You can’t come back once you leave.'
    : 'When the doors open again, you’ll be back at the Siding.',
  async play(d, w) {
    const left = STOPS.filter((s) => s.whose.some((m) => w.ours(m)));
    await d.scene('siding', 'night');
    await d.crowd(campers(w));
    const hen = pigeonWaiting(w.tale);
    const slip = paySlipWaiting(w.tale);
    const mailClue = slip ? 'Room 7 · Rub the pay slip'
      : hen ? 'Sixpence · Carry the all-clear'
      : knowsOrchard(w) ? '14 Orchard Place · A letter for your seat' : 'A letter addressed to your seat';
    if (!left.length || w.has('minute-returned') || w.has('riders-saved') || knowsOrchard(w) || hen || slip) left.push(MAIL);
    const board = async () => {
      await d.departures('GEORGETOWN', left.map(stop => LOCAL_STOPS[stop.id]));
      await d.look({ x: 19.5, y: 10.5 }, 0.75);
    };
    await board();
    await d.say(null, `GEORGETOWN isn’t the only thing on the pylon. Under it, smaller, ${left.length === 1 ? 'another name is' : 'other names are'} coming up through the brown paint, the way frost comes up on a window.`);
    await d.say(VOICE, `This train stops where somebody was left behind. Before Georgetown, the doors will open ${Math.min(TIMES, left.length) === 1 ? 'once' : 'twice'}.`);
    const conductor = { ...VOICE, acting: 'local-board' as const };
    let asked = false;
    for (let times = Math.min(TIMES, left.length); times > 0;) {
      const source = requestSource(w.tale, left.length, times);
      const stops = left.map(s => ({ id: s.id, text: LOCAL_STOPS[s.id] + '.', why: s === MAIL
        ? mailClue
        : s.whose.filter(m => w.ours(m)).map(firstName).join(' and ') }));
      const c = await d.choose(conductor, times === 1 ? 'Last stop before Georgetown. Which stop, please?' : 'Two stops left. Which stop, please?', [
        ...only(!!source, { id: 'request', text: 'Ask for an extra stop.', why: source === 'receipt' ? 'Show the Ticket Punch receipt' : 'Open the Ticket Punch' }),
        ...stops,
        ...only(!asked, { id: 'rules', text: 'Can I change what happened there?' }),
        { id: 'skip', text: 'None of them. Georgetown.', why: left.length === 1 ? 'Leave this stop behind' : 'Leave the other stops behind' },
      ]);
      if (c.id === 'skip') break;
      if (c.id === 'rules') { asked = true; await d.say(VOICE, 'What happened there has happened. You cannot change it.', 'You may find that you were part of it. Nobody who dies at a local stop needs a seat. They have one, or they found their own way.'); continue; }
      let destination = c.id;
      if (c.id === 'request') {
        const pick = await d.choose(conductor, 'The conductor’s granddaughter invented this fare. Six paper moons for one extra stop. Where would you like to go?', [
          ...stops, { id: 'back', text: 'Save the moons for later.' },
        ]);
        if (pick.id === 'back') continue;
        destination = pick.id;
      }
      const [stop] = left.splice(left.findIndex(s => s.id === destination), 1);
      if (!stop) throw new Error('Unknown local stop: ' + destination);
      if (c.id === 'request') {
        const name = LOCAL_STOPS[stop.id];
        w.flag('request-' + stop.id);
        w.did('Six paper moons bought you a request stop at ' + name + '.');
        await d.look({ x: 19.5, y: 10.5 }, 0.75, { acting: { request: name } });
        await d.say(null, (source === 'receipt'
          ? 'The machine takes a row of six little moons out of the edge of your receipt.'
          : 'Six paper crescents fall out of the punch. The slot below GEORGETOWN takes them one at a time.') + ' Out comes a ticket for ' + name + '.');
        await d.say(VOICE, 'The first time, we asked her why she wanted to go back. She said, “I forgot to wave.” We don’t ask anymore.');
      } else times--;
      await bring(d, w, stop);
      await stop.play(d, w);
      await d.scene('siding', 'night');
      if (c.id === 'request') {
        const friend = stop.whose.find(m => w.along(m));
        await d.crowd([{ id: 'extra-wave', name: 'The conductor’s granddaughter',
          look: { ...TRAVELLER, scale: 0.64, cloth: '#e9aa27', accent: '#d34a39', features: ['mail-cap'] },
          at: { x: 18, y: 12 }, facing: { x: 17, y: 12 } }]);
        await d.look({ x: 17.5, y: 12 }, 1, { acting: { wave: friend ?? w.you.id } });
        await d.say(null, 'A little girl in a conductor’s cap is waving. ' + (friend ? firstName(friend) + ' waves back.' : 'You wave back.') +
          (friend === 'maren' ? ' For once, Maren can put her hand down whenever she likes.' : ' Neither wants to be the first to stop.'));
      }
      await d.crowd(campers(w));
      await board();
      if (times) await d.say(null, 'The fire’s still going. Nobody has been away for any time at all. One name has gone from the pylon.');
    }
    if (paySlipWaiting(w.tale)) w.flag('pay-slip-closed');
    if (pigeonWaiting(w.tale)) w.flag('bird-passed');
    for (const s of left) if (s.whose.some((m) => w.ours(m))) await s.missed(d, w);
    await setOut(d, w);
    await d.gather();
    await d.say(VOICE, 'This train is now running express. Next stop, Georgetown.');
  },
};
