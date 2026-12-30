import type { Cast } from '../rules/monster';
import { RAIL_START, RAIL_END } from '../rules/trolley';
import type { Director, Speaker } from './director';
import { KAVI } from './market';
import { here } from './number-six';
import { foundBefore } from './pack';
import { as, only, WORKER } from './people';
import type { World } from './world';

export const SANJAY: Required<Speaker> = {
  name: 'Sanjay Dayal', look: { ...WORKER, skin: '#905236', hair: '#44322e', cloth: '#b53520', accent: '#f7da7e', features: ['beard', 'kettle-apron', 'cook-hat'] },
};
export const atStove = { ...here(SANJAY, 'sanjay', 10, 12, 12, 14), lift: -7.6, offset: { x: -0.24, y: -0.13 } };
// Keep his eyes on the pan while he answers the phone.
const cooking = { ...SANJAY, to: SANJAY };
const driver = here(KAVI, 'kavi', 7, 6, 9, 7);
const shoulder = [{ x: 9, y: 8 }, { x: 9, y: 7 }, { x: 9, y: 9 }, { x: 8, y: 8 }];

async function lunch(d: Director, w: World) {
  const spare = foundBefore(w.tale, 'bandstand');
  await d.look({ x: 3.8, y: 10.8 }, 0.5);
  const order = await d.choose(null, 'A string runs from the brass bell down to the kitchen.', [
    { id: 'lunch-mild', text: 'Ring once for mild.', ...(!spare && { stamp: 'aid', why: 'A healing potion each fight' }) },
    { id: 'lunch-hot', text: 'Ring three times for hot.', ...(!spare && { stamp: 'cargo', why: 'Alchemist’s Fire each fight' }) },
  ]);
  const hot = order.id === 'lunch-hot';
  w.flag(order.id);
  await d.showObject(hot ? 'roof-hot' : 'roof-mild', true);
  await d.look({ x: 7.19, y: 9.77 }, 0.39);
  await d.showObject(spare ? 'roof-change' : 'roof-bandstand', true);
  await d.look({ x: 8.2, y: 10.9 }, 0.39, { acting: 'lunch-hoist' });
  if (spare) {
    w.earn(16);
    await d.say(null, 'A basket of hot flatbreads comes up, with sixteen silver on top of the pickle tin. The note says, “For the crew. You’ve missed your break.”');
  } else {
    w.openChest({ id: 'bandstand', stamp: hot ? 'cargo' : 'aid', source: 'The High Road', scene: 'roofs' });
    await d.say(null, 'Hot flatbreads. A pickle tin. A tiny drummer in silver boots marches on the lid.');
    await d.say(cooking, 'Take him along. Somebody left him on my counter. When he gets going he walks everything else off it.');
  }
  await d.say(KAVI, hot ? 'You rang three times? Put your bread down. Use the napkin to pick it up. No, fold it again.'
    : 'That’s what I get. He makes mine extra mild. He’s left the pepper in another room.');
}

async function inspect(d: Director, w: World) {
  let checked = false, told = false;
  for (;;) {
    await d.look({ x: 10.3, y: 6.4 }, 1.4);
    const study = await d.roam([
      { id: 'flower', label: 'Inspect the rooftop garden', at: { x: 3, y: 11 }, done: w.has('garden-wire'),
        gatherAt: [{ x: 3, y: 10 }, { x: 2, y: 10 }, { x: 3, y: 9 }, { x: 4, y: 9 }] },
      { id: 'wire', label: 'Try the far phone', at: { x: 19, y: 2 }, height: 2.8, done: w.has('far-phone'),
        gatherAt: [{ x: 18, y: 3 }, { x: 18, y: 4 }, { x: 17, y: 4 }, { x: 17, y: 3 }] },
      { id: 'weight', label: 'Test the trolley', at: RAIL_START, footprint: [RAIL_START, { ...RAIL_START, x: RAIL_START.x + 1 }],
        gatherAt: shoulder, purpose: 'lead', done: checked },
    ]);
    if (study === 'flower') {
      w.flag('garden-wire');
      await d.look({ x: 3.21, y: 10.62 }, 0.36);
      await d.say(null, 'A runner bean has wound itself around the brake cable. The bean’s a yard long. The cable is down to its last strand.');
      if (w.has('green-bench-gone')) await d.say(null, 'Behind the pot a familiar bus bench is putting out tentative little leaves.');
      if (!w.has('far-phone')) await d.say(null, 'A little brass bell on a string. On the handle someone has written, FOR SERVICE CALL THE MARKET.');
    } else if (study === 'wire') {
      w.flag('far-phone');
      await d.look({ x: 19, y: 2.12 }, 0.46, { acting: 'roof-call' });
      await d.say(null, 'You ring the market. A man answers over the sizzle of onions.');
      await d.say(cooking, 'Testing again? Take the brake off both ends this time. I can see the catch from here.');
      await d.say(cooking, 'If you’re working through lunch, ring the bell by the beans. Once for mild, three for hot.');
    } else {
      checked = true;
      await d.look({ x: 11.13, y: 7.8 }, 0.52);
      await d.say(null, 'The iron’s cold. The green grip is warm where Kavi’s been holding on.');
    }
    const both = w.has('garden-wire') && w.has('far-phone');
    if (both) await lunch(d, w);
    await d.regroup(shoulder);
    await d.look({ x: 8.9, y: 7.6 }, 0.96);
    if (!told) {
      if (w.has('shift-exchange')) await d.say(KAVI, 'You got a voice through? All I ever heard was the wheels. I didn’t know if there was anybody left.');
      await d.say(KAVI, 'I was up here with Sylvie when the last test failed. Told her I felt a rail give. It was my knees.');
    }
    const test = await d.choose(KAVI, told ? 'Ready to give it a try?' : 'Let me ride it this time.', [
      ...only(w.has('garden-wire'), { id: 'splice', text: 'Mend the cable and send Kavi across.' }),
      ...only(w.has('far-phone'), { id: 'call', text: 'Release both brakes on the cook’s signal.' }),
      ...only(w.along('grukka'), { id: 'rope', text: 'Grukka, hold the safety rope.' }),
      { id: 'run', text: 'Run alongside and catch the brake.', check: { skill: 'acrobatics', dc: 21 }, why: 'Fight if the test stalls' },
      ...only(!both, { id: 'more-roof', text: '“Let me check something first.”', why: w.has('garden-wire') ? 'Call the market' : w.has('far-phone') ? 'Find the lunch bell' : 'Inspect the line' }),
      { id: 'lights', text: '“You take the brake. I’ll push.”', why: 'Fight · Get the trolley across in three pushes' },
      { id: 'crawl', text: 'Take off half the iron and walk it across.', why: 'Some passengers will have to walk' },
    ]);
    if (test.id !== 'more-roof') return test;
    told = true;
  }
}

export async function roofs(d: Director, w: World) {
  await d.scene('roofs', 'dusk', { marks: [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 6, y: 8 }, { x: 5, y: 8 }] });
  await d.crowd([driver, atStove]);
  if (w.has('green-bench-gone')) await d.showObject('roof-bench', true);
  await d.look({ x: 10.3, y: 6.4 }, 1.4);
  await d.say(null, 'Above the market, the rails narrow to a bright line against the sky. Far below, a man is frying onions.');
  await d.look(driver.at, 0.66);
  await d.say({ ...KAVI, addressParty: true }, 'Between you and me, I tie my shoes downstairs. I can see the street through the planks.');
  await d.look(driver.at, 1.02);
  await d.say(KAVI, 'That trolley’s loaded with iron. Weighs as much as a full car. Get it across and we can bring the train over these roofs.');
  const test = await inspect(d, w);
  const contested = test.id === 'lights' || test.passed === false;
  if (contested) {
    if (test.passed === false) await d.say(null, 'You miss the handle by an inch. Kavi catches you by the belt. Far off a whistle blows.');
    await d.say(KAVI, 'Here come the toll collectors. They still reckon we owe them for the first test.');
    await d.say(KAVI, 'Three good pushes should do it. Give me a round between each to set the brake.' +
      (w.party().length > 1 ? ' Take turns. I want every hand I can get on this crew.' : ' Come and find me after. I’ll show you what this handle does.'));
    await d.crowd([]);
    const collectors: Cast[] = [
      { id: 'archer-sentry', name: 'The Roof Tax', hp: 24, easeBy: [2, 1] }, { id: 'orc-scrapper', name: 'Crossing Guard' },
      { id: 'imp', name: 'Interest', round: 2 }, { id: 'imp', name: 'Compound Interest', round: 3 },
    ];
    await d.meet(collectors);
    const crossing = await d.fight(collectors, { kind: 'trolley', start: RAIL_START });
    w.afterFight(crossing);
    if (crossing.trainedCrew) w.flag('brake-crew');
    await d.showObject('roof-crossed', true, true);
    await d.crowd([here(KAVI, 'kavi', RAIL_END, 7, 13, 7), atStove]);
  } else if (test.id === 'rope') {
    await d.say(as('grukka'), 'Tie the rope round your middle. If you’re going over the edge, we’re all going. I find that helps.');
    w.regard('grukka', 1);
  }
  if (!contested) {
    if (test.id === 'splice') {
      await d.look({ x: 3.5, y: 10.5 }, 0.44);
      await d.showObject('roof-mended', true);
      await d.say(null, 'You wind the two ends together and crimp the join. The bean, relieved of its duties, hangs straight down.');
    }
    if (test.id === 'call') await d.say(cooking, 'When I flip these onions. Ready? Now!');
    if (test.id === 'crawl') await d.showObject('roof-half', true);
    await d.crowd([{ ...here(KAVI, 'brakeman', 11, 8, 13, 8), lift: 0.82, offset: { x: -0.24, y: 0 } }, atStove]);
    await d.look({ x: 13.5, y: 8 }, 1.17);
    await d.showObject('roof-crossed', true, true);
  }
  await d.look({ x: RAIL_END + 0.9, y: 7.7 }, 0.58, { acting: 'winding-brake' });
  await d.say(null, 'The trolley comes to rest on the far roof. Kavi is still making the little winding motion with his hand.');
  if (w.has('brake-crew')) {
    await d.say(KAVI, 'Hold out your hands. See that line of green paint? You’re qualified now. If the train comes this way I’ll put you on the brakes.');
    w.did('Kavi certified you to work the roof brakes. You’ve got the paint to prove it.');
  }
  if (test.id === 'crawl') {
    w.flag('light-rail');
    await d.say(KAVI, 'Half loads. I can do that. If the train comes this way, half the passengers walk.');
    w.did('The high road will carry half a load. Some passengers will need to walk.');
  } else {
    w.flag('high-rail');
    await d.say({ ...KAVI, to: SANJAY }, 'I can see the onions. Look at that. I can see each one. Sanjay! That’s my brother down there.');
    await d.look(atStove.at, 0.49, { acting: 'sanjay-wave' });
    await d.say({ ...SANJAY, to: KAVI }, w.has('far-phone') ? 'Kav! Nine years I’ve been waving this spoon at you. You finally looked down!' : 'Kav! I saved you a seat. Come round the back. You know where I keep the key.');
    w.did('Kavi proved a full train can cross above the houses.');
  }
}
