import { buildOf, firstName } from './companions';
import type { Director, Speaker } from './director';
import type { Tale, World } from './world';

const customs = [
  {
    ancestry: 'human', symbol: 'kettle', draw: 'A kettle with two spouts.',
    story: 'One spout points out to the road. You can have a cup and be on your way. The other points in.',
    friend: 'My mother used to paint one on the gate. When she was cross with us she painted both spouts pointing out.',
    guest: 'A bricklayer came in for tea. He put a loose brick back in the step. I think he felt bad about knocking it out yesterday.',
  },
  {
    ancestry: 'elf', symbol: 'moon', draw: 'A crescent moon in a hammock.',
    story: 'Even the moon needs somewhere to put its feet up. In the hill towns you can stay till it’s full.',
    friend: 'I once arrived at an inn on a full moon. The landlady shut the curtains and told me she couldn’t see a thing.',
    guest: 'A woman got off the night shift and slept on the kitchen rug for six hours. We had to step over her to do the washing up.',
  },
  {
    ancestry: 'dwarf', symbol: 'mitten', draw: 'One striped mitten.',
    story: 'The other one is drying by the fire. If you come in out of the snow you can have it.',
    friend: 'Every house in our street had a left one. My aunt put up a right and got all the visitors.',
    guest: 'The man who delivers the ice came in to warm his hands. He’s been coming to this house for years. I finally found out his name.',
  },
  {
    ancestry: 'halfling', symbol: 'pear', draw: 'A pear cut down the middle.',
    story: 'Half for you. Half for the next person. If two of you come together you can save the pips.',
    friend: 'We had that sign on the back gate. There’s a whole orchard on the other side of the fence now.',
    guest: 'Two boys brought me half an apple. I baked it with sugar and we cut it in three.',
  },
  {
    ancestry: 'goblin', symbol: 'chair', draw: 'A chair with wings.',
    story: 'A spare chair. If you can’t get up the steps, somebody will come down and sit with you.',
    friend: 'My first paying audience sat in one of those. I sat on the kerb. We never did get round to the song.',
    guest: 'I took a chair down to the bus stop. Six people took turns. The last one carried it back and stayed for dinner.',
  },
  {
    ancestry: 'orc', symbol: 'nest', draw: 'A nest with one blue egg.',
    story: 'Somebody’s keeping watch. You can leave your little ones here while you go to work.',
    friend: 'At home we’d paint in an egg for each child. Some days you couldn’t see the nest.',
    guest: 'A nurse left her twins with me for an hour. When she came back Ada was fast asleep and the twins were still telling her a story.',
  },
] as const;

export type Welcome = typeof customs[number]['symbol'];
export const welcome = (t: Tale) => customs.find(c => t.flags.includes('welcome-' + c.symbol));

export function welcomeNote(t: Tale) {
  const custom = welcome(t);
  if (!custom) return;
  const far = t.flags.includes('loft-chalk') ? 'Em put the same sign on the night porter’s door.'
    : t.flags.includes('case-chain') ? 'The neighbors followed it all the way to the clinic.'
    : 'Sylvie will hang it outside Number Six for the people coming off the trains.';
  return { name: 'Room for one more', text: custom.draw + ' ' + custom.story + ' ' + far };
}

const wall = { x: -0.97, y: 4.91 };

export async function drawWelcome(d: Director, w: World, sylvie: Speaker, ada: Speaker) {
  await d.say(sylvie, 'People keep getting off the train here in the middle of the night. I can always find room for one more. How do I tell them that?');
  await d.look(wall, 0.34);
  await d.say(null, 'Ada turns over the old shopping list. A clean slate. A short stick of yellow chalk.');
  const marks = new Set(w.party().map(b => b.ancestry));
  const options = [...marks].flatMap(ancestry => {
    const custom = customs.find(c => c.ancestry === ancestry);
    if (!custom) return [];
    const mate = w.beside.find(m => buildOf(m).ancestry === ancestry);
    const teacher = ancestry === w.you.ancestry ? 'Your sign' : mate ? firstName(mate) + '’s sign' : 'A sign';
    return [{ id: 'welcome-' + custom.symbol, text: custom.draw, why: teacher }];
  });
  const choice = await d.choose(null, 'Which sign should Ada hang on the door?', [
    ...options, { id: 'slate-blank', text: '“Wait until the house is safe.”' },
  ]);
  w.flag(choice.id);
  const custom = welcome(w.tale);
  if (!custom) {
    await d.say(sylvie, 'Fair enough. We’ll put the shopping list back up. Somebody remind me to get milk.');
    return;
  }
  await d.showObject(`welcome-${custom.symbol}`, true, false);
  await d.say(null, custom.story);
  const mate = w.beside.find(m => buildOf(m).ancestry === custom.ancestry);
  if (mate) {
    const { name, look } = buildOf(mate);
    await d.say({ name, look }, custom.friend);
    w.regard(mate, 1);
  }
  await d.say(ada, 'Let me do the other side. Then if the wind turns it round it’ll still work.');
  w.did('You helped Ada draw a welcome sign for Number Six. ' + custom.draw);
}

export async function porterSign(d: Director, w: World, em: Speaker) {
  const sign = welcome(w.tale);
  if (!sign) return;
  await d.say(em, 'Sylvie sent me a drawing. I put it up myself. She wrote a little report on the back.');
  await d.showObject(`welcome-${sign.symbol}`, true, false);
  await d.look({ x: -0.7, y: 3.9 }, 0.26);
  await d.say(null, 'On the door, a copy of the sign you drew with Ada. ' + sign.draw);
  await d.say(null, w.has('moved-street')
    ? '“Ada drew the ' + sign.symbol + ' again on the door of our flat. We’ve had three visitors already. Two from our old street. One looking for the laundry. He did a load for us.”'
    : '“' + sign.guest + '”');
  w.flag('loft-chalk');
  await d.look({ x: 6, y: 2 }, 0.77);
}
