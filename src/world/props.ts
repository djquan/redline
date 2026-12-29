import type { Hazard } from '../rules/grid';

/**
 * What a prop does to the squares under it.
 * solid: blocks movement and sight. low: blocks movement, gives cover. post: a thin blocker with cover. deco: walk right over it.
 */
export type PropKind = 'solid' | 'low' | 'post' | 'deco';
export interface PropDef { model?: string; build?: string; foot: [w: number, h: number]; kind: PropKind; scale?: number; tall?: boolean; lift?: number; turn?: number; hazard?: Hazard }

const m = (model: string, w: number, h: number, kind: PropKind, o: Partial<PropDef> = {}): PropDef => ({ model, foot: [w, h], kind, ...o });
const b = (build: string, w: number, h: number, kind: PropKind, o: Partial<PropDef> = {}): PropDef => ({ build, foot: [w, h], kind, ...o });
const CITY = 5;
// These cars share an origin just above the wheel hubs, with tyres extending 0.061 below it.
const car = (model: string) => m('city/car_' + model, 1, 2, 'low', { scale: CITY, lift: CITY * 0.061 });

export const PROPS = {
  barrel: m('dungeon/barrel_large', 1, 1, 'low'), 'barrel-stack': m('dungeon/barrel_small_stack', 1, 1, 'low'), keg: m('dungeon/keg', 1, 1, 'low'), kegs: m('dungeon/keg_decorated', 2, 1, 'low'),
  box: m('dungeon/box_large', 1, 1, 'low'), crates: m('dungeon/crates_stacked', 1, 1, 'low', { scale: 0.9 }), 'table-long': m('dungeon/table_long_decorated_A', 1, 2, 'low'), 'table-bare': m('dungeon/table_long', 1, 2, 'low'),
  table: m('dungeon/table_medium_decorated_A', 1, 1, 'low'), chair: m('dungeon/chair', 1, 1, 'deco'), stool: m('dungeon/stool', 1, 1, 'deco'), pillar: m('dungeon/pillar', 1, 1, 'solid', { tall: true }), 'pillar-carved': m('dungeon/pillar_decorated', 1, 1, 'solid', { tall: true }),
  chest: m('dungeon/chest', 1, 1, 'low'), 'chest-gold': m('dungeon/chest_gold', 1, 1, 'low'), shelves: m('dungeon/shelves', 1, 1, 'low'), rubble: m('dungeon/rubble_half', 2, 1, 'low', { scale: 0.62 }), 'rubble-heap': m('dungeon/rubble_large', 3, 1, 'low', { scale: 0.7 }),
  barrier: m('dungeon/barrier', 2, 1, 'low'), candles: m('dungeon/candle_triple', 1, 1, 'deco'), coins: m('dungeon/coin_stack_large', 1, 1, 'deco', { scale: 0.7 }), bed: m('dungeon/bed_decorated', 1, 2, 'low', { scale: 0.8 }), suitcase: b('suitcase', 1, 1, 'low'),
  'wall-broken': m('dungeon/wall_broken', 2, 1, 'solid', { tall: true }), 'wall-cracked': m('dungeon/wall_cracked', 2, 1, 'solid', { tall: true }), 'wall-window': m('dungeon/wall_archedwindow_open', 2, 1, 'solid', { tall: true }), 'wall-stub': m('dungeon/wall_half', 1, 1, 'solid', { tall: true }),
  armchair: m('furniture/armchair', 1, 1, 'low'), rug: m('furniture/rug_rectangle_A', 2, 1, 'deco', { scale: 1.3 }), 'rug-oval': m('furniture/rug_oval_A', 2, 1, 'deco', { scale: 1.4 }), lamp: m('furniture/lamp_standing', 1, 1, 'post', { scale: 1.2 }),
  'bedside-phone': b('bedside-phone', 1, 1, 'low'),
  cake: b('cake', 3, 1, 'low'), balloons: b('balloons', 1, 1, 'post', { tall: true }),
  bunting: b('bunting', 8, 1, 'deco'), sycamore: b('sycamore', 1, 1, 'post', { tall: true }),
  'ring-toss': b('ring-toss', 3, 1, 'low'),
  letterpress: b('letterpress', 6, 3, 'solid'), 'type-case': b('type-case', 2, 1, 'low'),
  swings: b('swings', 4, 2, 'low', { tall: true }), slide: b('slide', 4, 2, 'low', { tall: true }),
  'desk-pair': b('desk-pair', 2, 1, 'low'), 'school-board': b('school-board', 6, 1, 'solid'),
  'bread-oven': b('bread-oven', 3, 2, 'solid'), 'bake-window': b('bake-window', 4, 3, 'solid'), 'bake-bench': b('bake-bench', 3, 1, 'low'),
  'reading-rug': b('reading-rug', 5, 6, 'deco'),
  'book-case': b('book-case', 2, 1, 'solid'), 'book-cart': b('book-cart', 2, 1, 'low'),
  'classroom-door': b('classroom-door', 2, 1, 'solid'), 'lesson-clock': b('lesson-clock', 1, 1, 'solid'),
  'alarm-bell': b('alarm-bell', 1, 1, 'solid'),
  'home-car': b('home-car', 6, 3, 'solid'), 'zero-post': b('zero-post', 1, 1, 'post', { tall: true }),
  'dispatch-desk': b('dispatch-desk', 4, 1, 'low'), 'iron-post': b('iron-post', 1, 1, 'post', { tall: true }),
  'listening-window': b('listening-window', 4, 1, 'solid'), 'call-bank': b('call-bank', 3, 1, 'solid', { tall: true }),
  'platform-phone': b('platform-phone', 1, 1, 'post', { tall: true }),
  'message-phone': b('message-phone', 1, 1, 'post', { tall: true }),
  'call-point': b('call-point', 1, 1, 'post', { tall: true }),
  'lamp-room': b('lamp-room', 4, 2, 'solid'),
  handcart: b('handcart', 2, 1, 'low'), hurdles: b('hurdles', 3, 2, 'low'), 'fallen-clock': b('fallen-clock', 4, 2, 'solid'),
  'seed-bins': b('seed-bins', 2, 1, 'low'), 'field-camera': b('field-camera', 2, 1, 'low'),
  mill: b('mill', 6, 4, 'solid'), 'fell-house': b('fell-house', 3, 2, 'solid'),
  'return-lamp': b('return-lamp', 1, 1, 'post'),
  'motor-car': b('motor-car', 6, 3, 'solid'), 'check-board': b('check-board', 4, 1, 'solid'),
  'school-car': b('school-car', 6, 3, 'solid'), 'tool-trolley': b('tool-trolley', 2, 1, 'low'),
  switchboard: b('switchboard', 8, 1, 'solid', { tall: true }),
  washer: b('washer', 1, 1, 'low'), 'soap-box': b('soap-box', 2, 1, 'solid', { tall: true }),
  produce: b('produce', 3, 1, 'low', { tall: true }), 'market-sign': b('market-sign', 10, 1, 'solid'),
  'number-six': b('number-six', 4, 3, 'solid'), breakfast: b('breakfast', 5, 1, 'solid', { tall: true }),
  holly: b('holly', 1, 1, 'low'),
  'bridge-gate': b('bridge-gate', 2, 1, 'deco', { tall: true }),
  arch: m('halloween/arch', 2, 1, 'deco', { tall: true }), bench: m('halloween/bench', 1, 1, 'low'), bones: m('halloween/bone_A', 1, 1, 'deco'), ribcage: m('halloween/ribcage', 1, 1, 'deco'), coffin: m('halloween/coffin', 1, 2, 'low', { scale: 0.85 }), 'coffin-dressed': m('halloween/coffin_decorated', 1, 2, 'low', { scale: 0.85 }),
  crypt: m('halloween/crypt', 3, 4, 'solid', { tall: true }), fence: m('halloween/fence', 2, 1, 'low'), 'fence-broken': m('halloween/fence_broken', 2, 1, 'deco'), grave: m('halloween/grave_A', 1, 1, 'low'), 'grave-broken': m('halloween/grave_A_destroyed', 1, 1, 'low'), headstone: m('halloween/gravestone', 1, 1, 'low'),
  'lantern-post': m('halloween/post_lantern', 1, 1, 'post'), lantern: m('halloween/lantern_standing', 1, 1, 'deco'), altar: b('altar', 2, 1, 'low'), 'skull-candle': m('halloween/skull_candle', 1, 1, 'deco'), 'skull-post': m('halloween/post_skull', 1, 1, 'post'),
  'choir-window': b('choir-window', 4, 1, 'solid', { tall: true }), 'air-pump': b('air-pump', 4, 1, 'solid', { tall: true }),
  'summer-chair': b('summer-chair', 1, 1, 'low'), 'lock-tower': b('lock-tower', 1, 1, 'solid', { tall: true }),
  'bean-patch': b('bean-patch', 2, 1, 'low'),
  'green-stop': b('green-stop', 1, 1, 'low'),
  'walking-pear': b('walking-pear', 1, 1, 'post', { tall: true }), 'seed-library': b('seed-library', 4, 3, 'solid'),
  'dead-tree': m('halloween/tree_dead_large', 1, 1, 'post', { tall: true }), pine: m('halloween/tree_pine_orange_large', 1, 1, 'post', { tall: true }), 'pine-small': m('halloween/tree_pine_orange_medium', 1, 1, 'post', { tall: true }), 'pine-gold': m('halloween/tree_pine_yellow_large', 1, 1, 'post', { tall: true }), 'pine-gold-small': m('halloween/tree_pine_yellow_medium', 1, 1, 'post', { tall: true }),
  sedan: car('sedan'), taxi: car('taxi'), police: car('police'), hatchback: car('hatchback'), wagon: car('stationwagon'),
  streetlight: m('city/streetlight', 1, 1, 'post', { scale: CITY }), 'traffic-light': m('city/trafficlight_A', 1, 1, 'post', { scale: CITY }), 'park-bench': m('city/bench', 1, 1, 'low', { scale: CITY }), bush: m('city/bush', 1, 1, 'low', { scale: 6 }), dumpster: m('city/dumpster', 2, 1, 'low', { scale: CITY }), hydrant: m('city/firehydrant', 1, 1, 'post', { scale: CITY }), trash: m('city/trash_A', 1, 1, 'deco', { scale: CITY }), litter: m('city/trash_B', 1, 1, 'deco', { scale: CITY }), 'cardboard-box': m('city/box_A', 1, 1, 'low', { scale: CITY }),
  'tower-b': m('city/building_E_withoutBase', 6, 4, 'solid', { scale: 6 }), 'tower-c': m('city/building_H_withoutBase', 6, 4, 'solid', { scale: 6 }),

  'control-room': b('control-room', 10, 1, 'solid', { tall: true }), 'mixing-desk': b('mixing-desk', 4, 1, 'low'),
  'glass-clock': b('glass-clock', 17, 1, 'deco'),
  'last-car': b('last-car', 36, 1, 'deco'), 'velvet-seat': b('velvet-seat', 2, 1, 'low'), handrail: b('handrail', 1, 1, 'post', { tall: true }),
  'brake-stand': b('brake-stand', 1, 1, 'low'),
  'ballast-wagon': b('ballast-wagon', 2, 1, 'low'),
  'mail-car': b('mail-car', 10, 2, 'solid', { tall: true }), 'mail-cart': b('mail-cart', 2, 1, 'low'), 'mail-clock': b('mail-clock', 1, 1, 'post', { tall: true }),
  'club-clock': b('club-clock', 1, 1, 'post', { tall: true }),
  drawers: b('drawers', 3, 1, 'solid', { tall: true }), 'night-window': b('night-window', 4, 1, 'low'),
  parcel: b('parcel', 1, 1, 'low'), payphone: b('payphone', 1, 1, 'post', { tall: true }),
  blackboard: b('blackboard', 1, 1, 'deco'), stairRail: b('stairRail', 1, 1, 'low'),
  throne: b('throne', 1, 1, 'low'), gallery: b('gallery', 1, 1, 'low'), pedestal: b('pedestal', 1, 1, 'low'), banquet: b('banquet', 1, 2, 'low'),
  'bell-trunk': b('bell-trunk', 1, 1, 'low'),
  brazier: b('brazier', 1, 1, 'low'),
  bar: b('bar', 6, 1, 'low'), hearth: b('hearth', 2, 1, 'solid', { hazard: { name: 'the fire', dice: '2d6', type: 'fire', dc: 17, falls: 'goes into the fire' } }), pylon: b('pylon', 1, 1, 'solid', { tall: true }), 'granite-bench': b('granite-bench', 2, 1, 'low'), faregate: b('faregate', 1, 1, 'low'), train: b('train', 24, 3, 'solid'), vault: b('vault', 1, 1, 'deco'),
  obelisk: b('obelisk', 3, 3, 'solid'), 'ghost-tower': b('ghost-tower', 2, 2, 'deco'), rowhouse: b('rowhouse', 4, 3, 'solid'), rift: b('rift', 1, 1, 'deco'), memorial: b('memorial', 12, 6, 'solid'), plinth: b('plinth', 1, 1, 'low'), kiosk: b('kiosk', 2, 1, 'solid', { tall: true }), slab: b('slab', 3, 2, 'deco'), pit: b('pit', 2, 2, 'deco'), bollard: b('bollard', 1, 1, 'post'),
} satisfies Record<string, PropDef>;
export type PropId = keyof typeof PROPS;
export const propDef = (id: PropId): PropDef => PROPS[id];

/** `x`, `y` is the low corner in squares. `turn` is quarter turns, which swap the footprint. */
export interface Placed { prop: PropId; x: number; y: number; turn?: 0 | 1 | 2 | 3; scale?: number; tint?: string; variant?: number }

export function footprintOf(p: Placed): [number, number] {
  const [w, h] = propDef(p.prop).foot;
  return (p.turn ?? 0) % 2 ? [h, w] : [w, h];
}
