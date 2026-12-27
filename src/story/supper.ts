import { RECIPES, type Recipe, recipeFor } from './recipes';
import type { Director, Speaker } from './director';
import { as, DENISE, only } from './people';
import { firstName, type World } from './world';

export const FIRE = { x: 9, y: 7 };
export const COOKS = [{ x: 8, y: 7 }, { x: 10, y: 7 }];

async function byTheFire(d: Director, w: World, meal: Recipe) {
  for (const [i, m] of meal.cooks.entries()) if (w.ours(m)) await d.walk(m, [COOKS[i]!]);
}

export async function setSupper(d: Director, w: World, served: boolean) {
  const bread = w.has('cooked-bread');
  await d.showObject('supper-pot', served && !bread);
  await d.showObject('bread-pan', served && bread);
}

export const availableRecipes = (w: World) => RECIPES.filter(r => r.cooks.every(m => w.ours(m)));

export function supperLabel(w: World, night: number, talked: Set<string>) {
  if (talked.has('supper') || w.has('supper-packed') || w.has('supper-shared')) return;
  if (recipeFor(w.tale)) return night === 2 ? 'The last helping' : 'Tend the pot';
  // One conversation frees a label on the small screens and gives the cooks time to get started.
  if (night !== 2 && w.mates.some(m => talked.has(m)) && availableRecipes(w).length) return 'Cook together';
}

/** Either cook might have left, died or paid the toll since the previous night. */
async function exchange(d: Director, w: World, recipe: Recipe, first: boolean) {
  const [one, two] = recipe.cooks;
  const here = recipe.cooks.filter(m => w.ours(m));
  if (here.length < 2) {
    await d.say(null, here.length
      ? `${firstName(here[0]!)} takes two spoons out of the bundle by the fire. It takes a moment to put one back.`
      : 'The two spoons are still crossed on the lid. You wash them and put them away.');
    return;
  }
  const [a, b, c] = first ? recipe.start : recipe.next;
  await d.say({ ...as(one), to: as(two) }, a);
  await d.say({ ...as(two), to: as(one) }, b);
  await d.say({ ...as(one), to: as(two) }, c);
}

export async function supper(d: Director, w: World, night: number) {
  await d.look({ x: 9.5, y: 7.5 }, 0.74);
  const meal = recipeFor(w.tale);
  if (!meal) {
    const options = availableRecipes(w);
    const intro = w.has('phone')
      ? '“Save me a plate.” Who’s cooking?'
      : 'The pot’s boiling. Who’s cooking?';
    const pick = await d.choose(null, intro + ' Make Room lets the cooks swap places once a fight.', [
      ...options.map(r => ({ id: r.id, text: r.name, why: r.cooks.map(firstName).join(' and ') })),
      { id: 'pass', text: 'Leave them to it.' },
    ]);
    const recipe = options.find(r => r.id === pick.id);
    if (!recipe) {
      w.flag('skip-pot-' + night);
      await setSupper(d, w, false);
      return;
    }
    w.flag('cooked-' + recipe.id);
    await setSupper(d, w, true);
    w.did(`You cooked with ${recipe.cooks.map(firstName).join(' and ')}. Check the pot at the next camp.`);
    await byTheFire(d, w, recipe);
    await exchange(d, w, recipe, true);
    await d.look({ x: 9.5, y: 7.5 }, 0.71);
    await d.circleFire(...recipe.cooks);
    await d.say(null, 'They change places without spilling a drop. On a scrap of bark, the recipe, with a space at the bottom for improvements.');
    return;
  }
  await byTheFire(d, w, meal);
  if (!w.has('supper-lesson')) {
    w.flag('supper-lesson');
    await exchange(d, w, meal, false);
    w.did(meal.lesson);
    await d.say(null, `You fill in the space at the bottom of the recipe. “${meal.lesson}”`);
  }
  if (night !== 2) return;
  const cooks = meal.cooks.filter(m => w.ours(m));
  const pick = await d.choose(null, 'One helping left, and the fire’s going out. Who gets it?', [
    ...only(cooks.length > 0, { id: 'share', text: 'Stay up and share it with the cooks.', why: cooks.map(firstName).join(' and ') + ' will remember' }),
    { id: 'platform', text: 'Wrap it up for Denise. She’s been on her feet all night.' },
    ...only(w.has('marcus'), { id: 'brother', text: 'Save Marcus a plate. Bring it aboard the 8:47.' }),
  ]);
  if (pick.id === 'share') {
    w.flag('supper-shared');
    w.did(`You spent your last evening by the fire with ${cooks.map(firstName).join(' and ')}.`);
    for (const m of cooks) w.regard(m, 1);
    await d.say(null, cooks.length === 2 ? meal.thanks : 'The two of you stay until the fire’s out. Every now and then you pass the bowl back, so the other one will stay a little longer.');
  } else {
    const forMarcus = pick.id === 'brother';
    w.flag('supper-packed');
    if (forMarcus) w.flag('supper-marcus');
    w.did(`You saved the last helping for ${forMarcus ? 'Marcus' : 'Denise'}.`);
    await d.look({ x: 9.5, y: 7.5 }, 0.74, { acting: forMarcus ? 'for-marcus' : 'for-denise' });
    await d.say(null, `You fold the corners up tight and write ${forMarcus ? 'MARCUS' : 'DENISE'} on the top. Under the name you add, “Still warm.”`);
  }
  await setSupper(d, w, false);
}

export async function serveDenise(d: Director, w: World) {
  if (!w.has('supper-packed') || w.has('supper-marcus') || !w.once('supper-served')) return;
  w.flag('denise-trusts');
  w.did('Denise got to sit down for five minutes.');
  await d.look({ x: 8, y: 10 }, 0.52, { acting: 'another-denise' });
  await d.say(null, 'Denise reads the name on the parcel and looks behind her, as though there might be another Denise.');
  await d.say({ ...DENISE, acting: 'missed-dinner' }, 'You know, about a hundred people have asked me what time it is. You’re the first person who’s noticed I missed dinner.');
  await d.look({ x: 7, y: 9 }, 0.59, { acting: { meal: recipeFor(w.tale)?.id, moment: 'gate' } });
  await d.say(null, 'You take her place at the gate. For five minutes, everyone who asks you the time gets the same answer.');
}

export async function serveMarcus(d: Director, w: World, who: Speaker) {
  if (!w.has('supper-marcus') || !w.once('supper-served')) return;
  w.did('You kept a place for Marcus on the 8:47.');
  const recipe = recipeFor(w.tale);
  const dish = recipe?.name.toLowerCase();
  await d.look({ x: 11, y: 3 }, 0.5, { acting: { meal: recipe?.id, moment: 'steam' } });
  await d.say(null, `You open the parcel on the seat between you. ${dish ? 'The smell of ' + dish + ' fills the car. ' : ''}Steam curls straight through his hand.`);
  await d.say({ ...who, acting: { meal: recipe?.id, moment: 'stay' } }, 'I can’t taste it. But I can smell it. I didn’t know I could still do that.', 'Would you mind sitting here a minute? We used to wait till the other one got home.');
}
