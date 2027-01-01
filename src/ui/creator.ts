import { type Build, armorRank, classFeatBlocked, classFeatSlots, generalFeatBlocked, generalFeatSlots, goldSpent, grantedSkills, keyOptions, problems, skillPicks, spellPicks, toCreature, weaponRank } from '../rules/character';
import { ABILITIES, ABILITY_NAMES, type Ability, SKILLS, SKILL_IDS, SKILL_USES, type Skill } from '../rules/core';
import { ARMORS, CONSUMABLES, SHIELDS, STARTING_GOLD, WEAPONS } from '../rules/data/gear';
import { ANCESTRIES, BACKGROUNDS, CLASSES, DEITIES, GENERAL_FEATS, type Option } from '../rules/data/options';
import { SPELLS, type Spell, spellsFor } from '../rules/data/spells';
import { type BodyModel, CLOTHS, HAIRS, type Look } from '../rules/look';
import { SCALE_FOR, idleFeats, newId, outfit, randomBuild, randomName, restyle, settle, skinsFor } from '../rules/premades';
import { h, present, signed } from './dom';
import { castingCost, spellArt } from './spellArt';
import { gearArt } from './gearArt';
import { sheet, titleCase } from './sheet';

const STOPS = ['Class', 'Ancestry', 'Background', 'Abilities', 'Training', 'Magic', 'Gear', 'Appearance'] as const;
type Stop = (typeof STOPS)[number];

const HUNT_TRAINING: Partial<Record<Skill, string>> = {
  nature: 'Identify animals.', society: 'Identify humanoids.', religion: 'Identify undead and fiends.', occultism: 'Identify oozes.',
  arcana: 'Identify constructs with your better skill, Arcana or Crafting.',
  crafting: 'Identify constructs with your better skill, Crafting or Arcana.',
};

/** Character creation. Each stop on the line edits one part of a build, and the build is always kept legal. */
export function creator(start: Build | null, done: (b: Build | null, changed: boolean) => void): HTMLElement {
  let b = structuredClone(start ?? randomBuild(newId())), stop: Stop = 'Class';
  const first = JSON.stringify(b);
  const root = h('section', { class: 'screen creator' }), body = h('div', { class: 'stop-body' }), side = h('aside', { class: 'side' }), line = h('nav', { class: 'stations', 'aria-label': 'Creation steps' }), foot = h('footer', { class: 'foot' });
  root.append(line, body, side, foot);

  const set = (change: (n: Build) => void, o: { regear?: boolean; restyle?: boolean; loose?: boolean } = {}) => {
    const n = structuredClone(b), scroll = body.scrollTop;
    change(n);
    b = o.loose ? n : settle(n);
    if (o.regear) b = outfit(b);
    if (o.restyle) b = restyle(b);
    draw(); body.scrollTop = scroll;
  };

  interface CardOptions { spell?: Spell; art?: string; on: boolean; pick: () => void; blocked?: string | null; meta?: string | undefined; key?: string }
  const card = (x: Pick<Option, 'name' | 'desc' | 'narrative'>, o: CardOptions) => h('button', { class: `card${o.on ? ' on' : ''}`, 'aria-pressed': o.on, disabled: !!o.blocked, 'data-pick': o.key, onclick: o.pick }, o.art && gearArt(o.art), o.spell && spellArt(o.spell), h('b', {}, x.name, o.meta && h('em', {}, o.meta)), h('span', {}, x.desc), x.narrative && h('i', {}, 'No effect in this version'), o.blocked && h('i', {}, o.blocked));
  const group = (title: string, note: string, ...cards: (HTMLElement | null)[]) => h('section', { class: 'group' }, h('h3', {}, title, note && h('small', {}, note)), h('div', { class: 'cards' }, cards));
  const one = (title: string, options: Option[], value: string | undefined, choose: (n: Build, id: string) => void, note = '') => group(title, note, ...options.map((x) => card(x, { on: value === x.id, key: x.id, pick: () => value !== x.id && set((n) => choose(n, x.id)) })));
  /** One more casting while there's room. With none left, takes this spell's castings away, or swaps out the oldest. */
  const restock = (have: string[], id: string, max: number) => (have.length < max ? [...have, id] : have.includes(id) ? have.filter((x) => x !== id) : [...have, id].slice(-max));
  /** Adds a pick or takes it away. A full hand swaps out the oldest. */
  const several = <T extends string>(have: T[], id: T, max: number): T[] => (have.includes(id) ? have.filter((x) => x !== id) : [...have, id].slice(-max));
  const counter = (max: number, have = max, oldest = 'your oldest') => (have < max ? `Pick ${max - have} more` : `Pick ${max}. A new pick replaces ${oldest}`);
  /** Leaves an edit exactly as made. Otherwise gaps are filled in for the player. */
  const loose = { loose: true };
  let everything = false;

  const views: Record<Stop, () => (HTMLElement | null)[]> = {
    Ancestry: () => {
      const a = ANCESTRIES[b.ancestry]!;
      return [
        group('Ancestry', 'Changing ancestry replaces your heritage, ancestry feat and appearance details.', ...Object.values(ANCESTRIES).map((x) => card(x, { on: x.id === b.ancestry, key: x.id, meta: `${x.hp} HP, ${x.speed} ft`, pick: () => x.id !== b.ancestry && set((n) => { n.ancestry = x.id; n.look.skin = skinsFor(x.id)[1]!; }, { restyle: true }) }))),
        one('Heritage', a.heritages, b.heritage, (n, id) => { n.heritage = id; }), one('Ancestry feat', a.feats, b.ancestryFeat, (n, id) => { n.ancestryFeat = id; }),
      ];
    },
    Background: () => [group('Background', 'Trains a skill and grants a feat', ...Object.values(BACKGROUNDS).map((x) => card({ name: x.name, desc: `${x.desc} Trained in ${titleCase(x.skill)}. ${x.feat.name}: ${x.feat.desc}` }, { on: x.id === b.background, key: x.id, meta: x.boosts.join(' or '), pick: () => x.id !== b.background && set((n) => { n.background = x.id; }) })))],
    Class: () => {
      const c = CLASSES[b.cls]!;
      return [
        group('Class', 'Changing class replaces your kit, class feats and ability boosts.', ...Object.values(CLASSES).map((x) => card(x, { on: x.id === b.cls, key: x.id, meta: `${x.hp} HP a level`, pick: () => x.id !== b.cls && set((n) => { n.cls = x.id; n.keyAbility = x.keys[0]!; n.subclass = ''; n.classFeats = []; n.ancestryBoosts = []; n.freeBoosts = []; n.backgroundBoosts = [n.keyAbility, n.keyAbility]; }, { regear: true, restyle: true }) }))),
        group('You start with', '', ...c.features.map((x) => h('div', { class: 'card fixed' }, h('b', {}, x.name), h('span', {}, x.desc)))),
        one(c.subclassLabel, c.subclasses.map((x) => ({ ...x, desc: [x.desc, ...(x.focus ?? []).map((id) => `${SPELLS[id]!.name}: ${SPELLS[id]!.desc}`)].join(' ') })), b.subclass, (n, id) => { n.subclass = id; }), c.second ? one(c.second.label, c.second.options, b.second, (n, id) => { n.second = id; }) : null,
        b.cls === 'cleric' ? one('Deity', Object.values(DEITIES), b.deity, (n, id) => { n.deity = id; }) : null,
        b.cls === 'cleric' ? group('Divine font', 'Four extra castings', ...DEITIES[b.deity!]!.fonts.map((x) => card({ name: titleCase(x), desc: x === 'heal' ? 'Restore the living, or burn the undead.' : 'Drain the living. It does nothing to the undead, and you’ll meet a lot of them.' }, { on: b.font === x, pick: () => x !== b.font && set((n) => { n.font = x; }) }))) : null,
        b.subclass === 'cloistered' ? one('Domain', DEITIES[b.deity!]!.domains.map((d) => ({ ...d, desc: SPELLS[d.spell]!.desc })), b.domain, (n, id) => { n.domain = id; }) : null,
      ];
    },
    Abilities: () => {
      const a = ANCESTRIES[b.ancestry]!, bg = BACKGROUNDS[b.background]!, mods = toCreature(b).mods;
      const chips = (title: string, note: string, on: (x: Ability) => boolean, ok: (x: Ability) => boolean, pick: (x: Ability) => void) => h('div', { class: 'boost' }, h('h3', {}, title, h('small', {}, note)), h('div', { class: 'chips' }, ABILITIES.map((x) => h('button', { class: on(x) ? 'on' : '', 'aria-pressed': on(x), disabled: !ok(x), onclick: () => pick(x) }, ABILITY_NAMES[x]))));
      return [
        h('dl', { class: 'big-abilities' }, ABILITIES.map((x) => h('div', { class: x === b.keyAbility ? 'key' : '' }, h('dt', {}, ABILITY_NAMES[x]), h('dd', {}, signed(mods[x]))))),
        a.boosts.length || a.flaw ? h('p', { class: 'note' }, `${a.name.replace(/f$/, 've')}s get ${a.boosts.map((x) => ABILITY_NAMES[x]).join(' and ')}${a.flaw ? `, and a penalty to ${ABILITY_NAMES[a.flaw]}` : ''}.`) : null,
        chips('Class', 'Your key ability', (x) => b.keyAbility === x, (x) => keyOptions(b).includes(x), (x) => x !== b.keyAbility && set((n) => { n.keyAbility = x; })),
        chips('Ancestry', counter(a.free), (x) => b.ancestryBoosts.includes(x), (x) => !a.boosts.includes(x), (x) => set((n) => { n.ancestryBoosts = several(n.ancestryBoosts, x, a.free); })),
        chips('Background', `${bg.name}: one of two`, (x) => b.backgroundBoosts[0] === x, (x) => bg.boosts.includes(x), (x) => x !== b.backgroundBoosts[0] && set((n) => { n.backgroundBoosts = [x, n.backgroundBoosts[1]]; })),
        chips('Background, free', 'Any other', (x) => b.backgroundBoosts[1] === x, (x) => b.backgroundBoosts[0] !== x, (x) => x !== b.backgroundBoosts[1] && set((n) => { n.backgroundBoosts = [n.backgroundBoosts[0], x]; })),
        chips('Free boosts', 'Four different', (x) => b.freeBoosts.includes(x), () => true, (x) => set((n) => { n.freeBoosts = several(n.freeBoosts, x, 4); })),
      ];
    },
    Training: () => {
      const c = CLASSES[b.cls]!, granted = grantedSkills(b), picks = skillPicks(b), sheetNow = toCreature(b);
      const skillCard = (s: Skill) => {
        const hunt = sheetNow.feats.has('monster-hunter') && HUNT_TRAINING[s];
        const desc = `${SKILL_USES[s]} ${ABILITY_NAMES[SKILLS[s]]}.` + (hunt ? ' Monster Hunter · ' + hunt : '');
        return card({ name: titleCase(s), desc }, { on: b.skills.includes(s) || granted.includes(s), key: s, meta: signed(sheetNow.skills[s]),
          blocked: granted.includes(s) ? 'Already trained' : null, pick: () => set(n => { n.skills = several(n.skills, s, picks); }, loose) });
      };
      return [
        group('Skills', counter(picks, b.skills.length), ...SKILL_IDS.map(skillCard)),
        classFeatSlots(b) ? group(`${c.name} feat${classFeatSlots(b) > 1 ? 's' : ''}`, counter(classFeatSlots(b), b.classFeats.length, c.feats.find(f => f.id === b.classFeats[0])?.name), ...c.feats.map((x) => card(x, { on: b.classFeats.includes(x.id), key: x.id, blocked: classFeatBlocked(b, x), pick: () => set((n) => { n.classFeats = several(n.classFeats, x.id, classFeatSlots(n)); }, loose) }))) : null,
        generalFeatSlots(b) ? group('General feats', counter(generalFeatSlots(b), b.generalFeats.length, GENERAL_FEATS.find(f => f.id === b.generalFeats[0])?.name), ...GENERAL_FEATS.map((x) => card(x, { on: b.generalFeats.includes(x.id), key: x.id, blocked: generalFeatBlocked(b, x.id), pick: () => set((n) => { n.generalFeats = several(n.generalFeats, x.id, generalFeatSlots(n)); }, loose) }))) : null,
      ];
    },
    Magic: () => {
      const caster = CLASSES[b.cls]!.caster!;
      const picks = spellPicks(b);
      const prepared = caster.kind === 'prepared';
      return [
        group('Cantrips', counter(picks.cantrips, b.cantrips.length), ...spellsFor(caster.tradition, 0).map((x) => card(x, { spell: x, on: b.cantrips.includes(x.id), key: x.id, meta: castingCost(x), pick: () => set((n) => { n.cantrips = several(n.cantrips, x.id, picks.cantrips); }, loose) }))),
        group(prepared ? 'Prepared spells' : 'Known spells', `${counter(picks.spells, b.spells.length)}${prepared && picks.spells > 1 ? '. Pick one again for a second casting' : ''}`, ...spellsFor(caster.tradition, 1).map((x) => { const count = b.spells.filter((s) => s === x.id).length; return card(x, { spell: x, on: count > 0, key: x.id, meta: count > 1 ? `×${count}, ${castingCost(x)}` : castingCost(x), pick: () => set((n) => { n.spells = prepared ? restock(n.spells, x.id, picks.spells) : several(n.spells, x.id, picks.spells); }, loose) }); })),
      ];
    },
    Gear: () => {
      const spent = goldSpent(b), left = Math.round((STARTING_GOLD - spent) * 10) / 10, rank = ['Untrained', '', 'Expert'];
      const usable = <T extends { id: string }>(xs: T[], rankOf: (x: T) => number, held: string | undefined) => xs.filter((x) => everything || rankOf(x) > 0 || x.id === held);
      const weaponCards = (slot: 'main' | 'off') => usable(Object.values(WEAPONS), (w) => weaponRank(b, w), b.hands[slot]).filter((w) => (!w.ancestry || w.ancestry === b.ancestry) && (slot === 'main' || (w.hands === 1 && w.category !== 'unarmed'))).map((w) => card({ name: w.name, desc: `1d${w.die} ${w.type}${w.range ? `, ${w.range} ft` : ''}. ${w.traits.map((x) => x.replace(/^versatile-([bps])$/, (_, t: string) => `or ${{ b: 'bludgeoning', p: 'piercing', s: 'slashing' }[t]}`).replace(/-d(\d+)$/, ' d$1').replace(/^thrown-(\d+)$/, 'thrown $1 ft').replace(/^volley-(\d+)$/, 'volley $1 ft')).join(', ')}` }, { on: b.hands[slot] === w.id, art: w.id, key: `${slot}-${w.id}`, meta: [rank[weaponRank(b, w)], w.price ? `${w.price} gp` : ''].filter(Boolean).join(', '), pick: () => set((n) => { if (slot === 'main') { n.hands = { main: w.id, ...(w.hands === 1 && n.hands.off ? { off: n.hands.off } : {}) }; } else if (n.hands.off === w.id) delete n.hands.off; else n.hands.off = w.id; }, loose) }));
      const sidearms = usable(['shortbow', 'crossbow', 'shortsword', 'mace', 'dagger', 'greatsword', 'longbow'].map(id => WEAPONS[id]!), w => weaponRank(b, w), b.altHands?.main);
      const twoHanded = WEAPONS[b.hands.main]!.hands === 2;
      return [
        h('div', { class: `purse${left < 0 ? ' over-budget' : ''}` },
          h('span', { role: 'status' }, h('b', {}, left < 0 ? `${-left} gp over` : `${left} gp left`), left < 0 ? ' budget' : ` of ${STARTING_GOLD}`),
          h('button', { onclick: () => { b = outfit(b); draw(); } }, 'Suggest a kit'),
          h('button', { 'aria-pressed': everything, onclick: () => { everything = !everything; draw(); } }, 'Show everything')),
        ...idleFeats(b).map((x) => h('p', { class: 'note' }, `${CLASSES[b.cls]!.feats.find((f) => f.id === x.id)!.name} needs ${x.needs}, and this kit doesn’t have one.`)),
        group('Main hand', '', ...weaponCards('main')),
        twoHanded ? h('p', { class: 'note' }, `${WEAPONS[b.hands.main]!.name} takes both hands.`) : group('Off hand', 'A shield, a second weapon, or nothing', ...Object.values(SHIELDS).map((s) => card({ name: s.name, desc: `+${s.ac} AC when raised. Hardness ${s.hardness}, ${s.hp} HP.` }, { on: b.hands.off === s.id, art: s.id, key: `off-${s.id}`, meta: `${s.price} gp`, pick: () => set((n) => { if (n.hands.off === s.id) delete n.hands.off; else n.hands.off = s.id; }, loose) })), ...weaponCards('off')),
        group('Armor', '', ...usable(Object.values(ARMORS), (a) => armorRank(b, a.category), b.armor).map((a) => card({ name: a.name, desc: `+${a.ac} AC, Dexterity up to +${a.dexCap}.${a.check ? ` ${a.check} to checks` : ''}${a.speed ? `, ${a.speed} feet` : ''}${a.check ? ` below Strength +${a.str}.` : ''}` }, { on: b.armor === a.id, art: a.id, key: a.id, meta: [rank[armorRank(b, a.category)], a.category, `${a.price} gp`].filter(Boolean).join(', '), pick: () => set((n) => { n.armor = a.id; }, loose) }))),
        group('Sidearm', 'Choose Gear → Swap Weapons in a fight. It costs one action.',
          card({ name: 'None', desc: 'Travel light.' }, { on: !b.altHands, key: 'alt-null', pick: () => set(n => { delete n.altHands; }, loose) }),
          sidearms.includes(WEAPONS.shortsword!) ? card({ name: 'Shortsword and buckler', desc: 'A blade and a shield. Leaves one hand free.' }, {
            art: 'buckler', key: 'alt-sword-buckler', meta: `${WEAPONS.shortsword!.price + SHIELDS.buckler!.price} gp`,
            on: b.altHands?.main === 'shortsword' && b.altHands.off === 'buckler',
            pick: () => set(n => { n.altHands = { main: 'shortsword', off: 'buckler' }; }, loose),
          }) : null,
          ...sidearms.map(w => card({ name: w.name, desc: `1d${w.die} ${w.type}` }, {
            on: b.altHands?.main === w.id && !b.altHands.off, art: w.id, key: `alt-${w.id}`, meta: `${w.price} gp`,
            pick: () => set(n => { n.altHands = { main: w.id }; }, loose),
          }))),
        group('Pack', '', ...Object.values(CONSUMABLES).map((x) => h('div', { class: 'card fixed' }, gearArt(x.id), h('b', {}, x.name, h('em', {}, `${x.price} gp`)), h('span', {}, x.desc), h('div', { class: 'stepper' }, h('button', { 'aria-label': `Fewer ${x.name}`, disabled: !b.items[x.id], onclick: () => set((n) => { n.items[x.id] = (n.items[x.id] ?? 0) - 1; if (!n.items[x.id]) delete n.items[x.id]; }, loose) }, '−'), h('output', {}, b.items[x.id] ?? 0), h('button', { 'aria-label': `More ${x.name}`, onclick: () => set((n) => { n.items[x.id] = (n.items[x.id] ?? 0) + 1; }, loose) }, '+'))))),
      ];
    },
    Appearance: () => {
      const swatches = (title: string, colors: string[], value: string, pick: (n: Look, c: string) => void) => h('div', { class: 'boost' }, h('h3', {}, title), h('div', { class: 'swatches' }, colors.map((c, i) => h('button', { style: `--c:${c}`, class: c === value ? 'on' : '', 'aria-label': `${title} ${i + 1}`, 'aria-pressed': c === value, onclick: () => set((n) => pick(n.look, c), { loose: true }) }))));
      const toggles = (title: string, items: [string, boolean, (l: Look) => void][]) => h('div', { class: 'boost' }, h('h3', {}, title), h('div', { class: 'chips' }, items.map(([label, on, go]) => h('button', { class: on ? 'on' : '', 'aria-pressed': on, onclick: () => set((n) => go(n.look), { loose: true }) }, label))));
      const bodies: [string, BodyModel][] = [['Armored', 'Knight'], ['Fur and leather', 'Barbarian'], ['Robes', 'Mage'], ['Traveler', 'Rogue'], ['Hooded', 'Rogue_Hooded']], extras: [string, Look['features'][number]][] = [['Beard', 'beard'], ['Tusks', 'tusks'], ['Horns', 'horns']];
      return [
        h('div', { class: 'boost' }, h('h3', {}, 'Name'), h('div', { class: 'row' }, h('input', { value: b.name, maxLength: 28, 'aria-label': 'Name', oninput: (ev: Event) => { b.name = (ev.target as HTMLInputElement).value; drawSide(); } }), h('button', { onclick: () => set((n) => { n.name = randomName(n.ancestry); }, { loose: true }) }, 'Suggest a name'))),
        h('div', { class: 'boost' }, h('h3', {}, 'Story'), h('textarea', { value: b.bio, rows: 3, maxLength: 240, 'aria-label': 'Story', placeholder: 'What do they get wrong about themself?', oninput: (ev: Event) => { b.bio = (ev.target as HTMLTextAreaElement).value; } })),
        toggles('Outfit', bodies.map(([label, id]) => [label, b.look.body === id, (l) => { l.body = id; }])),
        toggles('Details', [['Hat or helmet', b.look.headgear, (l) => { l.headgear = !l.headgear; }], ['Cape', b.look.cape, (l) => { l.cape = !l.cape; }], ...extras.map(([label, f]): [string, boolean, (l: Look) => void] => [label, b.look.features.includes(f), (l) => { l.features = l.features.includes(f) ? l.features.filter((x) => x !== f) : [...l.features, f]; }])]),
        toggles('Build', ([['Slight', 0.94], ['Average', 1], ['Broad', 1.06]] as const).map(([label, k]) => [label, Math.abs(b.look.scale - SCALE_FOR[b.ancestry]! * k) < 0.005, (l) => { l.scale = SCALE_FOR[b.ancestry]! * k; }])),
        swatches('Skin', skinsFor(b.ancestry), b.look.skin, (l, c) => { l.skin = c; }), swatches('Hair', HAIRS, b.look.hair, (l, c) => { l.hair = c; }), swatches('Main color', CLOTHS, b.look.cloth, (l, c) => { l.cloth = c; }), swatches('Trim', CLOTHS, b.look.accent, (l, c) => { l.accent = c; }),
      ];
    },
  };

  const stops = () => STOPS.filter((s) => s !== 'Magic' || CLASSES[b.cls]!.caster);
  /** Who was here before the first surprise. */
  let before: Build | null = null;
  const become = (x: Build) => { b = x; if (!stops().includes(stop)) stop = 'Gear'; draw(); };
  const drawSide = () => {
    const wrong = problems(b);
    const shownInPurse = stop === 'Gear' && wrong.length === 1 && goldSpent(b) > STARTING_GOLD;
    const details = h('button', { class: 'expand-sheet', 'aria-label': 'Character sheet', 'aria-expanded': side.classList.contains('open') });
    side.replaceChildren(sheet(b), details);
    side.onclick = event => {
      if (event.target instanceof Element && event.target.closest('details')) return;
      const expanded = side.classList.toggle('open');
      details.setAttribute('aria-expanded', String(expanded));
      side.querySelector('.sheet')!.scrollTop = 0;
    };
    const on = stops(), at = on.indexOf(stop);
    foot.replaceChildren(...present(
      h('button', { 'data-back': at === 0, onclick: () => done(null, JSON.stringify(b) !== first) }, 'Discard'), h('button', { onclick: () => { before ??= b; become(randomBuild(b.id)); } }, 'Surprise me'), before ? h('button', { onclick: () => { const was = before!; before = null; become(was); } }, `Back to ${before.name}`) : null,
      h('p', { class: 'wrong', role: 'status' }, shownInPurse ? '' : wrong[0] ?? ''),
      at > 0 ? h('button', { 'data-back': true, onclick: () => go(on[at - 1]!) }, 'Back') : null, at < on.length - 1 ? h('button', { class: 'primary', onclick: () => go(on[at + 1]!) }, `Next: ${on[at + 1]}`) : null,
      h('button', { class: at === on.length - 1 ? 'primary' : '', disabled: wrong.length > 0, onclick: () => done(b, true) }, 'Join the party'),
    ));
  };
  const go = (s: Stop) => { stop = s; body.scrollTop = 0; draw(); };
  const draw = () => {
    side.classList.remove('open');
    line.replaceChildren(...stops().map((s) => h('button', { class: s === stop ? 'here' : STOPS.indexOf(s) < STOPS.indexOf(stop) ? 'past' : '', 'aria-label': s, 'aria-current': s === stop ? 'step' : undefined, onclick: () => go(s) }, h('span', {}, s))));
    body.replaceChildren(...present(...views[stop]()));
    drawSide();
  };
  draw();
  return root;
}
