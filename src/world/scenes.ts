import { RAIL_START } from '../rules/trolley';
import { RETURN_LIGHTS } from './ferry';
import { CAMP_ENTRANCE } from './camp';
import { type Hazard, type Pt, type Terrain, Grid, key } from '../rules/grid';
import type { Lighting } from '../rules/encounter';
import { type Placed, type PropId, footprintOf, propDef } from './props';

export type TimeOfDay = 'day' | 'dusk' | 'night';
export type Ground = 'glass' | 'carpet' | 'planks' | 'forest' | 'flagstone' | 'metro' | 'mall' | 'street' | 'rift' | 'office' | 'yard';
export interface Lamp { x: number; y: number; height: number; color: string; power: number }

type Area = [x: number, y: number, w: number, h: number];

export interface Scene {
  id: string; name: string; place: string; world: 'old' | 'dc' | 'rift'; blurb: string;
  ground: Ground; walls?: 'stone' | 'plaster'; indoor: boolean; dark?: boolean; times: TimeOfDay[];
  /** Where each side stands at the start, as [x, y, width, height]. Squares something blocks are skipped. */
  starts: { party: Area[]; foes: Area[] };
  /** A fixed entrance for scenes played without the party. */
  solo?: Pt;
  map: string[]; props: Placed[]; lamps: Lamp[]; backdrop?: Placed[];
  /** A detour, still available for practice but outside the seeded ticket rotation. */
  sideTrip?: boolean;
  /** What waits below the squares marked x. */
  drop?: Hazard;
}

const at = (prop: PropId, x: number, y: number, turn: 0 | 1 | 2 | 3 = 0, o: Partial<Placed> = {}): Placed => ({ prop, x, y, turn, ...o });
const lamp = (x: number, y: number, color = '#ffb866', height = 2.6, power = 1): Lamp => ({ x, y, height, color, power });

export const THORNWOOD_STEPS: Pt[] = [{ x: 11, y: 10 }, { x: 12, y: 10 }, { x: 11, y: 9 }, { x: 12, y: 9 }];

/**
 * Map legend.
 *   .  floor      =  second surface (path, road, carpet)    -  third surface (curb, platform edge)
 *   ,  rubble     "  undergrowth     i  ink     ~  shallow water       x  a drop, only by accident   #  solid wall
 */
export const SCENES: Record<string, Scene> = {
  tavern: {
    id: 'tavern', name: 'The Copper Kettle', place: 'Tollgate, the old world', world: 'old', ground: 'planks', walls: 'plaster', indoor: true, times: ['night'],
    blurb: 'Low beams, long tables, and plenty to hide behind. Bar fights are a local tradition.',
    starts: { party: [[3, 7, 4, 4]], foes: [[11, 3, 5, 4]] },
    map: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
    ],
    props: [
      at('bar', 5, 2), at('kegs', 5, 0), at('barrel-stack', 8, 0), at('keg', 10, 0), at('shelves', 12, 0), at('hearth', 0, 5, 1), at('table-long', 5, 6), at('table-bare', 9, 5), at('table-bare', 9, 9), at('table', 13, 9), at('table', 5, 11), at('table-bare', 16, 9, 1),
      at('stool', 6, 3), at('stool', 8, 3), at('stool', 10, 3), at('chair', 4, 6, 1), at('chair', 6, 7, 3), at('chair', 8, 5, 1), at('chair', 10, 10, 3), at('chair', 12, 9, 1), at('barrel', 19, 0), at('barrel', 18, 0), at('crates', 19, 12), at('barrel', 0, 13), at('rug', 2, 7), at('box', 19, 13), at('stool', 7, 11),
    ],
    lamps: [lamp(1, 5.5, '#ff8a3c', 1.4, 1.6), lamp(8, 2, '#ffc27a', 3.4), lamp(9.5, 7.5, '#ffb866', 3.6), lamp(15, 6, '#ffb866', 3.6), lamp(4, 11, '#ffb866', 3.4)],
  },

  ruin: {
    id: 'ruin', name: 'Thornwood Ruin', place: 'North of Tollgate, the old world', world: 'old', ground: 'forest', indoor: false, times: ['day', 'dusk', 'night'],
    blurb: 'A watchpost the forest took back. Broken walls for cover, undergrowth that slows everyone down.',
    starts: { party: [[4, 11, 5, 4]], foes: [[12, 5, 5, 4]] },
    map: [
      '..""...............""...',
      '.""................."...',
      '........................',
      '........................',
      '.......,,...............',
      '......,,..........."....',
      '..."............"""""...',
      '..""".........==""""....',
      '............===.........',
      '..........===......,....',
      '........===.......,,....',
      '......===...............',
      '...====.......""""......',
      '...==........"""""......',
      '..............""".....""',
      '......................""',
      '..................."....',
      '........................',
    ],
    props: [
      at('wall-broken', 8, 3), at('wall-cracked', 10, 3), at('wall-window', 12, 5, 1), at('wall-stub', 8, 4, 1), at('rubble', 9, 7), at('rubble', 13, 11, 1), at('pillar', 17, 7), at('pillar', 6, 8), at('arch', 11, 9, 0), at('pine', 1, 4), at('pine-gold', 4, 1), at('pine-small', 21, 5), at('pine', 22, 12), at('pine-gold-small', 9, 15),
      at('dead-tree', 17, 13), at('pine', 13, 0), at('pine-gold', 0, 10), at('pine-small', 6, 16), at('box', 14, 6), at('barrel', 11, 5), at('chest', 10, 5), at('skull-post', 14, 3), at('lantern-post', 7, 12), at('bones', 16, 5), at('lantern', 11, 7),
    ],
    lamps: [lamp(7.5, 12.5, '#ffb866', 3), lamp(11.5, 7.5, '#ffb866', 1.08, 0.74), lamp(14.73, 3.76, '#ff8a3c', 0.62, 0.78)],
    backdrop: [at('pine', -3, 2), at('pine-gold', -4, 7), at('pine', -3, 12), at('pine-gold', 2, -4), at('pine', 7, -3), at('pine', 11, -5), at('pine-gold', 17, -3), at('pine', 21, -4), at('pine-small', -2, 16), at('pine-gold-small', 24, -2)],
  },

  crypt: {
    id: 'crypt', name: 'The Toll-House Crypt', place: 'Under Thornwood, the old world', world: 'old', ground: 'flagstone', walls: 'stone', indoor: true, dark: true, times: ['night'],
    blurb: 'Dark between the candles. Bring someone who can see, or someone who can cast Light.',
    starts: { party: [[8, 11, 6, 3]], foes: [[8, 3, 6, 3]] },
    map: [
      '......................',
      '......................',
      '......................',
      '......................',
      '.........====.........',
      '..........==..........',
      '........xx==xx........',
      '....,...xx==xx........',
      '...,,.....==......,...',
      '..........==.....,,...',
      '..........==..........',
      '..........==..........',
      '..........==..........',
      '......................',
      '......................',
      '......................',
    ],
    props: [
      at('pillar-carved', 6, 4), at('pillar-carved', 15, 4), at('pillar', 6, 8), at('pillar', 15, 8), at('pillar', 6, 12), at('pillar', 15, 12), at('coffin-dressed', 2, 2), at('coffin', 2, 5), at('coffin', 19, 2), at('coffin-dressed', 19, 5), at('coffin', 2, 10), at('coffin', 19, 11), at('altar', 10, 0),
      at('candles', 7, 5), at('candles', 14, 5), at('skull-candle', 8, 9), at('skull-candle', 13, 9), at('grave-broken', 4, 14), at('headstone', 17, 14), at('bones', 5, 7), at('ribcage', 17, 6), at('chest', 7, 1), at('rubble', 17, 10), at('pit', 8, 6), at('pit', 12, 6),
    ],
    drop: { name: 'the open grave', dice: '2d6', type: 'bludgeoning', dc: 17, falls: 'drops into the open grave' },
    lamps: [lamp(11, 1, '#8fe0c0', 2.2, 1.2), lamp(7.5, 5.5, '#ffb866', 1.3, 0.8), lamp(14.5, 5.5, '#ffb866', 1.3, 0.8), lamp(8.5, 9.5, '#ffb866', 1.3, 0.8), lamp(13.5, 9.5, '#ffb866', 1.3, 0.8)],
  },

  metro: {
    id: 'metro', name: 'Farragut North', place: 'Red Line, Washington, D.C.', world: 'dc', ground: 'metro', indoor: true, times: ['night'],
    blurb: 'The last train has been sitting here for an hour. Nobody has come out of it. Not as such.',
    starts: { party: [[3, 8, 5, 4]], foes: [[13, 5, 5, 5]] },
    map: [
      'xxxxxxxxxxxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxxxxxxxxxxx',
      '------------------------',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '------------------------',
      'xxxxxxxxxxxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxxxxxxxxxxx',
    ],
    props: [
      at('train', 0, 0), at('pylon', 5, 6), at('pylon', 12, 6), at('pylon', 19, 9), at('pylon', 12, 11), at('granite-bench', 7, 8), at('granite-bench', 14, 9), at('granite-bench', 8, 12), at('kiosk', 22, 11), at('faregate', 5, 10), at('trash', 10, 7), at('litter', 15, 6), at('litter', 6, 5), at('cardboard-box', 10, 10), at('cardboard-box', 17, 12), at('trash', 18, 11), at('granite-bench', 15, 12),
    ],
    drop: { name: 'the third rail', dice: '3d6', type: 'electricity', dc: 17, falls: 'lands on the third rail' },
    lamps: [lamp(3, 8, '#ffe2b8', 4.5, 1.1), lamp(10, 6, '#ffe2b8', 4.5, 1.1), lamp(17, 8, '#ffe2b8', 4.5, 1.1), lamp(12, 12, '#ffe2b8', 4.5, 0.9), lamp(22, 6, '#ff3b4f', 2, 0.8)],
    backdrop: [at('vault', 0, -1)],
  },

  mall: {
    id: 'mall', name: 'The National Mall', place: 'Washington, D.C.', world: 'dc', ground: 'mall', indoor: false, times: ['day', 'dusk', 'night'],
    blurb: 'Open lawns, a long pool, and nowhere to hide. Archers love it here.',
    starts: { party: [[4, 11, 5, 4]], foes: [[13, 11, 5, 4], [10, 2, 5, 2]] },
    map: [
      '.......................=..',
      '.......................=..',
      '.......................=..',
      '==========================',
      '--------------------------',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '--------------------------',
      '==========================',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
    ],
    props: [
      at('park-bench', 5, 9), at('park-bench', 14, 9), at('streetlight', 3, 3), at('streetlight', 12, 3), at('streetlight', 20, 3), at('streetlight', 9, 9), at('streetlight', 18, 9), at('pine-gold-small', 9, 12), at('bush', 12, 14), at('bush', 13, 14), at('pine-gold-small', 16, 15), at('plinth', 11, 11), at('sedan', 23, 15, 1, { tint: '#2b2f38' }),
      at('obelisk', 8, 0), at('bush', 6, 1), at('pine-gold-small', 4, 1), at('trash', 6, 11), at('dumpster', 15, 12), at('cardboard-box', 10, 16), at('wall-stub', 14, 10), at('rubble', 8, 14),
    ],
    lamps: [lamp(3.5, 3.5, '#ffd9a0', 4.4), lamp(12.5, 3.5, '#ffd9a0', 4.4), lamp(20.5, 3.5, '#ffd9a0', 4.4), lamp(9.5, 9.5, '#ffd9a0', 4.4), lamp(18.5, 9.5, '#ffd9a0', 4.4)],
    backdrop: [at('ghost-tower', 12, -5), at('memorial', -11, 1, 3), at('pine-gold', 0, -3), at('pine-gold', 4, -4), at('pine-gold', 17, -4), at('pine-gold', 22, -3), at('pine-gold', -3, 13)],
  },

  georgetown: {
    id: 'georgetown', name: 'M Street, Georgetown', place: 'Washington, D.C.', world: 'dc', ground: 'street', indoor: false, times: ['day', 'dusk', 'night'],
    blurb: 'Parked cars, brick sidewalks, and somebody already broke the cupcake shop window.',
    starts: { party: [[5, 10, 5, 3]], foes: [[13, 2, 4, 2], [14, 5, 4, 4]] },
    map: [
      '..........................',
      '..........................',
      '..........................',
      '--------------------------',
      '==========================',
      '==========================',
      '==========================',
      '==========================',
      '==========================',
      '==========================',
      '--------------------------',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
    ],
    props: [
      at('taxi', 8, 4, 1), at('sedan', 4, 4, 1, { tint: '#5a6b7c' }), at('police', 13, 6, 0), at('hatchback', 15, 9, 1), at('wagon', 7, 9, 1), at('streetlight', 6, 3), at('streetlight', 12, 3), at('streetlight', 19, 3), at('streetlight', 4, 10), at('streetlight', 11, 10), at('streetlight', 18, 10), at('hydrant', 9, 11), at('dumpster', 20, 13), at('trash', 19, 14), at('trash', 22, 12), at('traffic-light', 24, 3), at('park-bench', 13, 12), at('cardboard-box', 16, 13), at('cardboard-box', 17, 13), at('bush', 8, 1), at('bush', 21, 1), at('litter', 11, 6), at('bollard', 2, 10), at('bollard', 14, 3), at('bush', 8, 14),
    ],
    lamps: [lamp(6.5, 3.5, '#ffd9a0', 4.4), lamp(12.5, 3.5, '#ffd9a0', 4.4), lamp(19.5, 3.5, '#ffd9a0', 4.4), lamp(4.5, 10.5, '#ffd9a0', 4.4), lamp(11.5, 10.5, '#ffd9a0', 4.4), lamp(18.5, 10.5, '#ffd9a0', 4.4)],
    backdrop: [0, 1, 2, 3, 4, 5, 6].map((i) => at('rowhouse', i * 4 - 1, -3, 0, { variant: i })),
  },

  rift: {
    id: 'rift', name: 'The Overlap', place: 'Neither here nor there', world: 'rift', ground: 'rift', indoor: false, times: ['night'],
    blurb: 'Half of it is a crypt and half of it is a taxi stand. The middle is an argument.',
    starts: { party: [[6, 10, 5, 4]], foes: [[14, 4, 5, 4]] },
    map: [
      '.............===========',
      '.............===========',
      '............============',
      '............============',
      '...........=============',
      '....,......=============',
      '...,,.....==============',
      '..........==============',
      '.........====xx=========',
      '........====xxxx========',
      '........=====xx=========',
      '.......================,',
      '.......===============,,',
      '....==================,=',
      '....==================..',
      '....==================..',
      '.....=================..',
    ],
    props: [
      at('rift', 13, 9), at('pillar-carved', 3, 2), at('pillar', 7, 5), at('coffin', 1, 7), at('wall-broken', 5, 1), at('wall-cracked', 8, 8, 1), at('rubble', 6, 10), at('candles', 4, 3), at('headstone', 2, 10), at('taxi', 14, 3, 0), at('sedan', 20, 7, 1, { tint: '#6b7f94' }), at('streetlight', 17, 6), at('streetlight', 12, 13), at('barrier', 17, 11), at('dumpster', 14, 14),
      at('cardboard-box', 19, 13), at('pylon', 11, 6, 0, { variant: 1 }), at('hydrant', 21, 10), at('slab', 9, 1), at('bones', 5, 7), at('lantern', 6, 3), at('grave', 0, 4), at('trash', 15, 7),
    ],
    drop: { name: 'the tear', dice: '3d6', type: 'force', dc: 18, falls: 'falls through the tear and comes back out of it' },
    lamps: [lamp(14, 9.5, '#c05cff', 3, 2.4), lamp(17.5, 6.5, '#ffd9a0', 4.4), lamp(12.5, 13.5, '#ffd9a0', 4.4), lamp(4.5, 3.5, '#ffb866', 1.4), lamp(6, 3, '#ffb866', 1.2, 0.8)],
  },

  siding: {
    solo: CAMP_ENTRANCE,
    id: 'siding', name: 'The Siding', place: 'Between stops', world: 'rift', ground: 'forest', indoor: false, times: ['night'],
    blurb: 'Where the line keeps what it hasn’t found a use for. Somebody left the fire going.',
    starts: { party: [[4, 8, 5, 4]], foes: [[13, 3, 5, 4]] },
    map: [
      '."".................."".',
      '."....................".',
      '........................',
      '........................',
      '...........====.........',
      '........========........',
      '.......=========........',
      '......==========........',
      '.......========.........',
      '........======..........',
      '..........==............',
      '........................',
      '."....................".',
      '."".................."".',
      '------------------------',
      'xxxxxxxxxxxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxxxxxxxxxxx',
    ],
    props: [
      at('brazier', 9, 7), at('lantern', 8, 6), at('lantern', 11, 8), at('bench', 7, 7, 1), at('bench', 10, 5), at('bench', 11, 9), at('taxi', 18, 5), at('pylon', 20, 11, 0, { variant: 2 }), at('wall-broken', 1, 3), at('granite-bench', 15, 12), at('bed', 4, 8), at('bed', 2, 7), at('bell-trunk', 3, 10), at('streetlight', 16, 3),
      at('dead-tree', 0, 6), at('pine', 5, 1), at('pine-small', 9, 1), at('dead-tree', 14, 1), at('pine', 21, 3), at('crates', 13, 11), at('lantern-post', 6, 12), at('rubble', 21, 8),
    ],
    drop: { name: 'the gap', dice: '3d6', type: 'force', dc: 17, falls: 'falls off the edge of the platform, and back onto it' },
    lamps: [lamp(9.5, 7.5, '#ff9e51', 1.36, 1.24), lamp(18.5, 6.5, '#ffdc88', 3.8, 0.7), lamp(16.5, 3.5, '#ffd9a0', 4.4), lamp(6.5, 12.5, '#ffb866', 2.2)],
    backdrop: [at('pine-gold', -2, 2), at('pine-small', -3, 6), at('pine-gold-small', -2, 9), at('pine', -3, 12),
      at('pine', 0, -3), at('pine-gold-small', 3, -2), at('pine', 7, -3), at('pine-gold', 12, -3),
      at('pine-small', 15, -2), at('pine-gold-small', 19, -2), at('pine', 23, -3)],
  },

  glass: {
    id: 'glass', name: 'Platform Zero', place: 'The other Union Station', world: 'rift', ground: 'glass', sideTrip: true, indoor: false, times: ['night'],
    blurb: 'The minute hands go in opposite directions. At a quarter to nine they meet.',
    starts: { party: [[3, 4, 3, 5]], foes: [[11, 4, 3, 5]] },
    map: [
      'xxxxxxxxxxxxxxxxx',
      'xxx-----------xxx',
      'xx.......=.....xx',
      'x........=......x',
      'x.......=.......x',
      'x=======-=======x',
      'x.......-.......x',
      'x=======-=======x',
      'x.......=.......x',
      'x......=........x',
      'xx.....=.......xx',
      'xxx-----------xxx',
      'xxxxxxxxxxxxxxxxx',
    ],
    props: [
      at('granite-bench', 3, 3), at('granite-bench', 12, 3), at('granite-bench', 3, 9), at('granite-bench', 12, 9),
      at('plinth', 7, 3), at('plinth', 9, 9), at('plinth', 15, 6), at('plinth', 1, 6),
    ],
    backdrop: [at('glass-clock', 0, 0)],
    drop: { name: 'the second sky', dice: '2d6', type: 'force', dc: 16, falls: 'falls into the second sky and lands back on the platform' },
    lamps: [lamp(8, 3, '#86d6ff', 4, 1.75), lamp(8, 9, '#ffca85', 3.5, 1.4), lamp(3, 6, '#ffb567', 4.8), lamp(13, 6, '#c8b3ff', 4.8)],
  },

  carriage: {
    id: 'carriage', name: 'The Last Car', place: 'The 8:47, not in service', world: 'rift', ground: 'carpet', indoor: false, times: ['night'],
    blurb: 'Standing room only for ninety years. The windows show whatever you were hoping not to see.',
    starts: { party: [[2, 4, 5, 5]], foes: [[13, 4, 5, 5]] },
    map: [
      'xxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxx',
      '------------------------', '........................', '........................', '........................', '........................', '........................', '------------------------',
      'xxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxx',
    ],
    props: [
      at('velvet-seat', 1, 3), at('velvet-seat', 5, 3), at('velvet-seat', 11, 3), at('velvet-seat', 15, 3), at('velvet-seat', 20, 3), at('velvet-seat', 3, 9, 2), at('velvet-seat', 8, 9, 2), at('velvet-seat', 13, 9, 2), at('velvet-seat', 18, 9, 2),
      at('handrail', 4, 6), at('handrail', 10, 6), at('handrail', 16, 6), at('litter', 7, 7), at('litter', 14, 5), at('candles', 21, 7),
    ],
    backdrop: [at('last-car', -6, 2)],
    drop: { name: 'the dark between stops', dice: '3d6', type: 'force', dc: 17, falls: 'goes out through the doors, and comes back in through the other side' },
    lamps: [lamp(3, 6, '#ffe2b8', 3.6, 1.1), lamp(9, 6, '#ffe2b8', 3.6, 1.1), lamp(15, 6, '#ffe2b8', 3.6, 1.1), lamp(21, 6, '#ff3b4f', 2.4, 1.1)],
  },

  bridge: {
    id: 'bridge', name: 'Tollgate Bridge', place: 'The old world, five years ago', world: 'old', ground: 'flagstone', indoor: false, times: ['night'],
    blurb: 'One way in, one way over, and a long way down on both sides.',
    starts: { party: [[4, 4, 5, 5]], foes: [[14, 4, 5, 5]] },
    map: [
      'xxxxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxxxx',
      '==........................', '==............,...........', '===...........,,..........', '===................,......', '==................,,......', '==........................', '==........................',
      'xxxxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxxxxxxxx',
    ],
    props: [
      at('wall-cracked', 1, 3, 1), at('wall-broken', 1, 8, 1), at('bridge-gate', 1, 6, 1), at('lantern-post', 3, 3), at('lantern-post', 3, 9), at('barrier', 9, 3), at('barrier', 11, 9), at('crates', 10, 6), at('barrel', 12, 4), at('barrel', 13, 7), at('lantern-post', 17, 3), at('lantern-post', 17, 9), at('rubble', 20, 4), at('box', 22, 8), at('coins', 11, 7), at('chair', 8, 8, 1),
    ],
    drop: { name: 'the river', dice: '2d6', type: 'cold', dc: 17, falls: 'goes over the side, and climbs out of the river a good while later' },
    lamps: [lamp(3.5, 3.5, '#ffb866', 2.6, 1.3), lamp(3.5, 9.5, '#ffb866', 2.6, 1.3), lamp(17.5, 3.5, '#ffb866', 2.6), lamp(17.5, 9.5, '#ffb866', 2.6), lamp(10.5, 6.5, '#ffb866', 3.4, 0.9), lamp(24, 6.5, '#ff5a2c', 2.4, 2)],
  },

  hall: {
    id: 'hall', name: 'The Coronation', place: 'The old capital, four years ago', world: 'old', ground: 'planks', walls: 'stone', indoor: true, times: ['night'],
    blurb: 'Swans on the tables, trumpets on the balcony, and one very small crown.',
    starts: { party: [[3, 9, 5, 4]], foes: [[13, 5, 5, 4]] },
    map: [
      '......................', '......................', '......................', '......................', '......................', '......................', '......................', '......................',
      '......................', '......................', '......................', '......................', '......................', '......................', '......................',
    ],
    props: [
      at('throne', 10, 1), at('pedestal', 12, 1), at('gallery', 8, 1), at('candles', 9, 2), at('candles', 12, 2), at('pillar-carved', 5, 3), at('pillar-carved', 16, 3), at('pillar-carved', 5, 7), at('pillar-carved', 16, 9), at('table-long', 7, 5), at('table-long', 7, 8), at('banquet', 12, 5, 0, { variant: 0 }), at('table-long', 12, 9), at('chair', 6, 5, 1), at('chair', 8, 9, 3), at('chair', 13, 6, 3),
      at('stool', 11, 9), at('kegs', 1, 1), at('barrel-stack', 3, 1), at('shelves', 19, 0), at('table', 19, 6), at('chair', 18, 6, 1), at('table', 2, 6), at('box', 20, 13), at('crates', 0, 13),
    ],
    lamps: [lamp(10.9, 2.5, '#ffd27a', 4.7, 1.18), lamp(7.5, 6.5, '#ffb866', 3.2), lamp(12.5, 7, '#ffb866', 3.2), lamp(3, 10, '#ffb866', 3.2), lamp(18, 11, '#ffb866', 3.2)],
  },

  creek: {
    id: 'creek', name: 'Two Rivers', place: 'Rock Creek Park, and somewhere colder', world: 'rift', ground: 'forest', indoor: false, times: ['dusk', 'night'],
    blurb: 'There’s a park bench on this side. On the other side there isn’t anything that anybody built.',
    starts: { party: [[8, 11, 6, 4]], foes: [[8, 2, 6, 3]] },
    map: [
      '..""..............""....', '..."...............""...', '.......................,', '....,,..................', '.....,.........."".....,', '................""......', '........................',
      '~~~~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~~~~',
      '........................', '..""....................', '........................', '==......................', '=====...........======..', '..=====================.', '.....==================='
    ],
    props: [
      at('pine', 2, 2), at('pine-gold', 5, 0), at('dead-tree', 16, 1), at('pine', 20, 4), at('pine-small', 14, 0), at('pine-gold', 0, 5), at('dead-tree', 23, 1), at('rubble', 13, 5), at('bones', 10, 1), at('dead-tree', 18, 5), at('pine-small', 6, 5),
      at('park-bench', 6, 12), at('streetlight', 5, 11), at('trash', 7, 13), at('streetlight', 18, 12), at('pine-gold', 21, 10), at('pine-small', 1, 9), at('holly', 15, 11), at('holly', 11, 10), at('hydrant', 20, 12),
    ],
    lamps: [lamp(5.5, 11.5, '#ffd9a0', 4.4), lamp(18.5, 12.5, '#ffd9a0', 4.4), lamp(10, 2, '#7fb4ff', 3, 0.9), lamp(8.2, 6.39, '#d2efff', 3.3, 0.74)],
    backdrop: [at('pine', -3, 2), at('pine-gold', -4, 6), at('pine', 3, -3), at('pine', 9, -4), at('pine-gold', 14, -3), at('pine', 20, -4), at('pine-small', 25, 4), at('pine-gold', -3, 12)],
  },

  lecture: {
    id: 'lecture', name: 'Lecture Hall B', place: 'The academy, eleven years ago', world: 'old', ground: 'planks', walls: 'plaster', indoor: true, times: ['night'],
    blurb: 'Rain on the windows, chalk in the air, and a door in the wall where the blackboard was.',
    starts: { party: [[4, 9, 6, 4]], foes: [[8, 1, 6, 3]] },
    map: [
      '....................', '....................', '....................', '....................', '....................', '....................', '....................',
      '....................', '....................', '....................', '....................', '....................', '....................', '....................',
    ],
    props: [
      at('blackboard', 10, 0), at('table-bare', 13, 2, 1), at('shelves', 1, 0), at('shelves', 2, 0), at('shelves', 17, 0), at('candles', 7, 1), at('bench', 4, 6), at('bench', 6, 6), at('bench', 8, 6), at('bench', 12, 6), at('bench', 14, 6), at('bench', 16, 6), at('bench', 3, 8), at('bench', 5, 8), at('bench', 13, 8), at('bench', 15, 8), at('bench', 17, 8),
      at('lamp', 0, 4), at('lamp', 19, 4), at('chair', 15, 1, 3), at('stairRail', 18, 11), at('box', 0, 13), at('armchair', 1, 11), at('barrel', 19, 13),
    ],
    lamps: [lamp(10.5, 1.4, '#c4bdff', 3.8, 1.2), lamp(0.5, 4.5, '#ffb866', 2.6, 1.2), lamp(19.5, 4.5, '#ffb866', 2.6, 1.2), lamp(9.5, 9, '#ffc98a', 4)],
  },
  yard: {
    id: 'yard', name: 'Eckington Yard', place: 'The night mail, Washington, D.C.', world: 'dc',
    ground: 'yard', indoor: false, times: ['night', 'dusk'], sideTrip: true,
    blurb: 'A mail car under steam. Keep the sacks between you and the sorters, or cut straight across the rails.',
    starts: { party: [[3, 7, 5, 4]], foes: [[13, 4, 5, 5]] },
    map: [
      '......................',
      '======================',
      '----------------------',
      '......................',
      '......................',
      '......................',
      '----------------------',
      '======================',
      '----------------------',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
    ],
    props: [
      at('mail-car', 5, 0), at('mail-clock', 4, 2), at('crates', 1, 1), at('box', 3, 1),
      at('mail-cart', 7, 3), at('mail-cart', 11, 5), at('crates', 16, 1), at('streetlight', 17, 3),
      at('mail-cart', 19, 4, 1), at('barrel', 20, 5), at('cardboard-box', 18, 5),
      at('mail-cart', 2, 6), at('mail-cart', 8, 9, 1), at('cardboard-box', 9, 10),
      at('crates', 1, 11), at('box', 2, 11), at('streetlight', 2, 12), at('mail-cart', 15, 10),
      at('bollard', 13, 12), at('bollard', 16, 12), at('crates', 20, 10), at('mail-clock', 20, 8),
    ],
    lamps: [lamp(5.4, 3.48, '#ffcb89', 4.1), lamp(10, 2, '#ffb262', 3.8, 2), lamp(17, 4), lamp(20, 8), lamp(3, 11), lamp(11, 10, '#a6ccff', 4, 1.2)],
  },

  studio: {
    id: 'studio', name: 'Studio B', place: 'The night desk, Washington, D.C.', world: 'dc', ground: 'carpet',
    sideTrip: true, indoor: true, times: ['night'],
    blurb: 'A window on a city that hasn’t been built yet. An open microphone. The mixing desk makes good cover.',
    starts: { party: [[3, 7, 4, 4]], foes: [[12, 3, 5, 6]] },
    map: [
      '....................', '....................', '......========......', '......========......',
      '......========......', '......========......', '....============....', '....============....',
      '....============....', '----............----', '....................', '....................',
      '....................', '....................',
    ],
    props: [
      at('control-room', 5, 0), at('drawers', 1, 0), at('drawers', 16, 0),
      at('armchair', 2, 3), at('lamp', 1, 3), at('armchair', 4, 3), at('payphone', 3, 2),
      at('mixing-desk', 8, 5), at('chair', 8, 4), at('chair', 10, 4),
      at('suitcase', 16, 2), at('suitcase', 17, 2), at('lamp', 18, 2), at('box', 16, 4),
      at('granite-bench', 9, 10), at('armchair', 14, 11), at('lamp', 15, 11), at('parcel', 17, 11),
      at('box', 2, 11), at('suitcase', 3, 12), at('lamp', 4, 12), at('cardboard-box', 6, 12),
    ],
    lamps: [lamp(9.5, 5, '#ffc186', 3.8, 1.8), lamp(2, 3), lamp(17.5, 2), lamp(14.8, 11.6, '#aabfff', 3), lamp(4, 12)],
  },

  window: {
    id: 'window', name: 'The Night Window', place: 'Lost property, somewhere under M Street', world: 'dc',
    sideTrip: true, indoor: true, ground: 'office', times: ['night'],
    blurb: 'A little brass bell. Three hundred drawers. Everything that goes missing on the train comes through here.',
    starts: { party: [[3, 8, 4, 4]], foes: [[11, 2, 5, 5]] },
    map: [
      '....................', '....................', '....................', '....................',
      '....................', '....................', '......----------....', '....................',
      '....................', '....=============...', '....=============...', '....................',
      '....................', '....................',
    ],
    props: [
      ...[1, 4, 7, 10, 13, 16].map((x, i) => at('drawers', x, 0, 0, { variant: 1 + i * 30 })),
      ...[1, 4, 7, 10].map((y, i) => at('drawers', 0, y, 3, { variant: 181 + i * 30 })),
      at('night-window', 8, 5), at('suitcase', 4, 3), at('cardboard-box', 4, 4), at('lantern', 2, 1),
      at('chair', 9, 3), at('chair', 10, 3), at('parcel', 5, 6), at('payphone', 14, 8),
      at('granite-bench', 8, 11), at('suitcase', 17, 3), at('kiosk', 17, 5), at('cardboard-box', 17, 9),
      at('armchair', 2, 12), at('lamp', 1, 12), at('box', 16, 12), at('suitcase', 17, 12), at('lamp', 18, 12),
    ],
    lamps: [lamp(9.8, 6.5, '#ffe6a0', 3.1, 1.6), lamp(14.3, 8.6, '#9ee7ff', 2.9, 1.15),
      lamp(5.5, 6.6, '#fca352', 2, 1.25), lamp(2.4, 1.5, '#ffb566', 2.5), lamp(16.5, 2.4, '#b7d8c8', 3.8)],
  },
  birthday: {
    id: 'birthday', name: 'The Ball Field', place: 'The Unfinished City · South of Plover Street', world: 'dc',
    ground: 'mall', indoor: false, times: ['day', 'dusk', 'night'], sideTrip: true,
    blurb: 'A party on the diamond. You can run the bases if you go round the sycamore on second.',
    starts: { party: [[3, 7, 4, 4]], foes: [[13, 4, 5, 5]] },
    map: [
      '......................', '......................',
      '......................', '......................',
      '......................', '......................',
      '......................', '......................',
      '......................', '......................',
      '......................', '......................',
      '......................', '......................',
      '......................', '......................',
    ],
    props: [
      ...[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map(x => at('fence', x, 0)),
      at('sycamore', 10, 1), at('cake', 9, 4), at('bunting', 6, 2), at('field-camera', 16, 3),
      at('balloons', 7, 4), at('balloons', 13, 4), at('balloons', 17, 9),
      at('ring-toss', 14, 9), at('holly', 2, 2), at('park-bench', 2, 6, 3), at('park-bench', 2, 8, 3),
      at('bush', 2, 10), at('streetlight', 1, 4), at('streetlight', 20, 4),
      at('hydrant', 19, 2), at('pine-gold', 20, 11), at('pine-gold-small', 1, 12),
      at('park-bench', 8, 14, 2), at('park-bench', 12, 14, 2),
      at('park-bench', 19, 7, 1), at('holly', 19, 6), at('parcel', 6, 3), at('box', 5, 3),
      at('streetlight', 19, 14), at('bush', 4, 13),
    ],
    backdrop: [at('rowhouse', 1, -4, 0, { variant: 3 }), at('rowhouse', 5, -4),
      at('rowhouse', 16, -4, 0, { variant: 2 }), at('pine-gold', -2, 8),
      at('pine-gold-small', 0, -2), at('pine', 10, -4), at('rowhouse', 11, -5, 0, { variant: 1 }), at('pine-gold', 22, 4)],
    lamps: [lamp(10, 4, '#ffad59', 3.35, 1.32), lamp(1, 4), lamp(20, 4), lamp(19, 14)],
  },
  distance: {
    id: 'distance', name: 'Long Distance', place: 'Farragut North · Behind the glass', world: 'rift',
    ground: 'glass', indoor: true, times: ['night'], sideTrip: true,
    blurb: 'A dial big enough to stand in. The booths break up the long sight lines on either side of the glass.',
    starts: { party: [[4, 6, 4, 5]], foes: [[14, 5, 4, 5]] },
    map: [
      '======================',
      '=.------.====.------.=',
      '=........====........=',
      '=........====........=',
      '=.......------.......=',
      '=......=......=......=',
      '=.....=........=.....=',
      '=.....=........=.....=',
      '=.....=........=.....=',
      '=......=......=......=',
      '=.......======.......=',
      '=....................=',
      '=.------......------.=',
      '======================',
    ],
    props: [
      at('listening-window', 9, 4), at('call-bank', 1, 0), at('call-bank', 4, 0),
      at('call-bank', 15, 0), at('call-bank', 18, 0), at('call-point', 6, 4), at('call-point', 15, 4),
      at('pylon', 2, 7), at('pylon', 19, 7), at('call-bank', 5, 11), at('call-bank', 14, 11),
      at('granite-bench', 8, 9), at('granite-bench', 12, 9), at('suitcase', 17, 3), at('chair', 3, 2),
      at('lamp', 2, 11), at('lamp', 19, 11), at('cardboard-box', 16, 12),
    ],
    lamps: [lamp(11, 2.4, '#ffe19e', 5.9, 1.65), lamp(6.2, 4.6, '#ff6449', 3.6), lamp(15.4, 4.4, '#5bdaff', 3.8),
      lamp(11, 7, '#84e6ef', 4.9, 1.43), lamp(2, 11, '#ffb66b'), lamp(19, 11, '#ffd693')],
  },
  lock: {
    id: 'lock', name: 'The Signal Box', place: 'First Station · Under the river', world: 'rift',
    ground: 'glass', indoor: true, times: ['night'], sideTrip: true,
    blurb: 'The middle gate is the quickest way across. Expect wet feet on the long way around.',
    starts: { party: [[3, 4, 4, 5]], foes: [[13, 4, 4, 5]] },
    map: [
      '======================',
      '=.......~~~~~........=',
      '=.......~~~~~........=',
      '=......~~~~~........~=',
      '=.....~~~~~~.......~~=',
      '=.......~~~~~.......~=',
      '======================',
      '======================',
      '=.......~~~~~........=',
      '=.......~~~~~~.......=',
      '=~.......~~~~~~......=',
      '=~~.....~~~~~........=',
      '=~.....~~~~~.........=',
      '======================',
    ],
    props: [
      at('dispatch-desk', 15, 2), at('switchboard', 13, 0), at('chair', 19, 3),
      at('iron-post', 10, 5), at('iron-post', 10, 8), at('call-point', 6, 3),
      at('tool-trolley', 2, 1), at('lamp', 1, 1), at('suitcase', 4, 1),
      at('iron-post', 2, 5), at('iron-post', 18, 8), at('tool-trolley', 14, 10),
      at('chest-gold', 7, 9), at('suitcase', 3, 10), at('lamp', 4, 11), at('chair', 17, 11),
      at('cardboard-box', 20, 5), at('lamp', 20, 10), at('suitcase', 16, 10),
    ],
    lamps: [lamp(9, 1, '#31e6ff', 4, 1.8), lamp(6.5, 3.5, '#ffc55b', 3),
      lamp(11, 7, '#62e8ed', 4, 1.25), lamp(16, 4, '#ffbe61', 3.8, 1.62), lamp(18, 10, '#ff9961', 3.4)],
  },
  first: {
    id: 'first', name: 'First Station', place: 'Concourse · The thirty doors', world: 'rift',
    ground: 'glass', indoor: true, times: ['day'], sideTrip: true,
    blurb: 'Thirty front doors. A sun of colored glass. Under the benches, a small fortune in lost keys.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 5, 5, 5]] },
    map: [
      '======================',
      '=....................=',
      '=..=..............=..=',
      '=..=..............=..=',
      '=..=..............=..=',
      '=....................=',
      '=....................=',
      '=....................=',
      '=....................=',
      '=..=..............=..=',
      '=..=..............=..=',
      '=..=..............=..=',
      '=....................=',
      '======================',
    ],
    props: [
      at('call-point', 10, 2), at('granite-bench', 3, 2, 1), at('granite-bench', 18, 2, 1), at('holly', 3, 4), at('holly', 18, 4),
      at('suitcase', 2, 3), at('suitcase', 17, 3), at('tool-trolley', 19, 6),
      at('holly', 3, 10), at('holly', 18, 9), at('granite-bench', 3, 11, 1), at('granite-bench', 18, 10, 1),
      at('suitcase', 4, 11), at('suitcase', 19, 11), at('kiosk', 10, 12), at('suitcase', 9, 12),
    ],
    lamps: [lamp(7, 0.6, '#ffaa61', 2.8), lamp(13, 0.6, '#fcb152', 2.8), lamp(0.6, 7, '#ff9951', 2.8),
      lamp(11, 6, '#ffd99d', 4, 1.6), lamp(11, 12, '#c3defe', 3.9)],
  },
  zero: {
    id: 'zero', name: 'Mile Zero', place: 'The turn above two cities', world: 'rift',
    ground: 'yard', indoor: false, times: ['night'], sideTrip: true,
    blurb: 'The head of the train catches sight of its own tail. Stay on the steelwork. It’s a long way down.',
    drop: { name: 'the gap in the trestle', dice: '4d6', type: 'bludgeoning', dc: 24, falls: 'hits the safety net and bounces back up' },
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 5, 5, 5]] },
    map: [
      '......................',
      '======================',
      '......................',
      '----------------------',
      '......................',
      '.......xxx...xxx......',
      '.......xxx...xxx......',
      '......................',
      '======================',
      '......................',
      '...-----..xxx..-----..',
      'xx.......xxxxx.......x',
      'xx......xxxxxxx.....xx',
      'xxxxxxxxxxxxxxxxxxxxxx',
    ],
    props: [
      at('home-car', 1, 0, 0, { variant: 1 }), at('zero-post', 11, 2), at('lamp-room', 17, 0),
      at('tool-trolley', 1, 4), at('box', 4, 4), at('brazier', 6, 5),
      at('barrier', 8, 4), at('lantern', 10, 5), at('lantern', 12, 6),
      at('tool-trolley', 14, 4), at('barrier', 18, 5), at('lantern', 20, 4), at('crates', 20, 6),
      at('barrier', 1, 10), at('barrel', 5, 11), at('lantern', 7, 11), at('box', 8, 10),
      at('brazier', 13, 10), at('barrier', 14, 11), at('box', 19, 10), at('lantern', 18, 11),
    ],
    backdrop: [
      at('home-car', -5, 0, 0, { variant: 2 }), at('home-car', -11, 0, 0, { variant: 3 }),
      at('home-car', 3, -6, 0, { variant: 30 }), at('home-car', 9, -6, 0, { variant: 29 }),
      at('home-car', 15, -6, 0, { variant: 28 }), at('home-car', 21, -6, 0, { variant: 27 }),
    ],
    lamps: [lamp(5.3, -2.4, '#ffda8a', 4.28, 0.97), lamp(3, 3, '#ffbd6a', 3.7), lamp(7.6, 1, '#ffe989', 3.4, 1.3), lamp(11, 2, '#ff5949', 4.6, 0.76),
      lamp(19, 2, '#ffa763', 3.21), lamp(6, 5), lamp(10, 5), lamp(12, 6), lamp(7, 11), lamp(13, 10), lamp(18, 11)],
  },
  green: {
    id: 'green', name: 'The Common', place: 'Low Fell · Above the mill', world: 'old',
    ground: 'forest', indoor: false, times: ['dusk', 'day', 'night'], sideTrip: true,
    blurb: 'A village built over a buried station. The cart tracks run down to the mill. There’s good cover on the green, if you don’t mind sheep.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 5, 5, 5]] },
    map: [
      '......................',
      '......................',
      '.......=.......=......',
      '......===.....===.....',
      '...==============.....',
      '...====..====..=====..',
      '..===.....===...====..',
      '...==....====....==...',
      '....======.===.====...',
      '......===...======...~',
      '~......==.....==....~~',
      '~~....===.....==...~~~',
      '~~~~..====.........~~~',
      '~~~~~..===..~~~~~~~~~~',
    ],
    props: [
      at('fell-house', 0, 1, 0, { variant: 2 }), at('fell-house', 5, 0, 0, { variant: 0 }),
      at('fallen-clock', 9, 0), at('fell-house', 14, 0, 0, { variant: 1 }), at('fell-house', 18, 1, 0, { variant: 0 }),
      at('bush', 4, 2), at('lantern', 8, 2), at('lantern', 12, 2), at('barrel-stack', 17, 2), at('lantern', 19, 3),
      at('hurdles', 1, 4), at('fence-broken', 0, 7), at('lantern', 3, 6), at('stool', 5, 4),
      at('seed-bins', 17, 4), at('keg', 20, 5), at('pine-small', 21, 4), at('bush', 20, 6),
      at('handcart', 8, 6), at('suitcase', 8, 7), at('lantern', 9, 7),
      at('field-camera', 12, 10), at('bench', 14, 11, 1), at('lantern', 11, 10), at('fence', 16, 11),
      at('pine-gold', 1, 9), at('box', 4, 10), at('fence', 4, 11), at('lantern', 6, 12),
      at('fence-broken', 10, 12), at('pine-gold-small', 19, 9), at('bush', 18, 10),
    ],
    backdrop: [
      at('pine-small', -1, 1), at('pine-gold', 0, -1), at('pine', 3, 1), at('pine-small', 8, -1),
      at('fell-house', 2, -2, 0, { variant: 1 }), at('fell-house', 8, -3, 0, { variant: 2 }),
      at('pine-small', 11, -2), at('pine-gold', 13, -1), at('pine', 17, -1),
      at('fell-house', 19, -2, 0, { variant: 1 }), at('pine-small', 21, 0), at('pine-gold-small', 22, 2),
      at('pine', -2, 5), at('pine-gold', -1, 7), at('pine-small', 23, 5),
    ],
    lamps: [lamp(8, 2), lamp(12, 2), lamp(19, 3), lamp(3, 6), lamp(9, 7), lamp(11, 10), lamp(6, 12),
      lamp(2.2, 3.5, '#ffb172', 3.3, 0.82), lamp(15, 2.5, '#ffd894', 3.1, 0.92)],
  },
  saucer: {
    id: 'saucer', name: 'The Night Ferry', place: 'The old world · Below Low Fell', world: 'old',
    ground: 'planks', indoor: false, times: ['dusk', 'day', 'night'], sideTrip: true,
    blurb: 'Low Fell’s platform has gone for a swim. Take cover behind the luggage or cut straight across the deck.',
    starts: { party: [[2, 3, 4, 4]], foes: [[11, 3, 5, 4]] },
    map: Array<string>(10).fill('.................'),
    props: [
      ...RETURN_LIGHTS.map(({ at: p }, variant) => at('return-lamp', p.x, p.y, 0, { variant })),
      at('bench', 1, 1), at('box', 0, 6), at('barrel', 1, 7),
      at('park-bench', 6, 1), at('suitcase', 7, 1), at('mail-clock', 10, 1),
      at('box', 6, 5), at('suitcase', 6, 6), at('crates', 10, 4), at('barrel', 10, 5),
      at('park-bench', 14, 1), at('chest-gold', 15, 2), at('barrel', 16, 7),
      at('lantern', 1, 4), at('lantern', 15, 1), at('lantern', 9, 8),
    ],
    backdrop: [
      at('motor-car', 0, -4, 0, { variant: 3 }), at('motor-car', 6, -4, 0, { variant: 2 }),
      at('motor-car', 12, -4, 0, { variant: 1 }),
    ],
    lamps: [lamp(1, 4), lamp(15, 1), lamp(9, 8), lamp(3.5, 0.2, '#ffb258', 3.4, 0.84),
      lamp(18.8, 6.5, '#9dffeb', 4, 0.85)],
  },
  lowfell: {
    id: 'lowfell', name: 'Low Fell Mill', place: 'The old world · The high water', world: 'old',
    ground: 'flagstone', indoor: false, times: ['dusk', 'day', 'night'], sideTrip: true,
    blurb: 'The river has come up through the village. The mill yard is dry enough to fight in. Stay out of the flood if you see lightning.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 5, 5, 5]] },
    map: [
      '......~~......~~......',
      '......~~......~~......',
      '....~~~~......~~~.....',
      '....~~~~......~~~~....',
      '...~~~~~~~~~~~~~~~....',
      '~~~~~~..~..~~~...~~~~~',
      '~~..........~......~~~',
      '....................~~',
      '......~~.............~',
      '.....~~~.....~~.......',
      '~~~..~~~~....~~~~~..~~',
      '~~~~~~~~~....~~~~~~~~~',
      '~~~~~~.......~~~~~~~~~',
      '~~~~~..........~~~~~~~',
    ],
    props: [
      at('mill', 8, 0), at('fell-house', 1, 0, 0, { variant: 1 }), at('fell-house', 18, 1, 0, { variant: 2 }),
      at('barrel', 2, 3), at('barrel-stack', 4, 3), at('lantern', 7, 5), at('barrel', 1, 7),
      at('crates', 8, 8), at('box', 9, 9), at('lantern', 12, 9), at('barrel', 17, 4),
      at('bench', 18, 8, 1), at('box', 19, 9), at('lantern', 20, 9), at('chest-gold', 11, 12),
      at('pine-gold-small', 6, 13), at('bush', 8, 13), at('lantern', 9, 12),
    ],
    backdrop: [
      at('fell-house', -2, -2, 0, { variant: 0 }), at('fell-house', 4, -3, 0, { variant: 2 }),
      at('fell-house', 15, -3, 0, { variant: 1 }), at('fell-house', 22, 1, 0, { variant: 0 }),
      at('pine', 2, -3), at('pine-small', 1, -1), at('pine-gold', 7, -2), at('pine', 13, -3),
      at('pine-small', 17, -1), at('pine-gold-small', 20, -1), at('pine', 22, -2),
    ],
    lamps: [lamp(3, 2.6, '#ffb66a', 3.1), lamp(7, 5), lamp(11.3, 4.6, '#a5f0fa', 3.7, 0.89), lamp(19, 3.6, '#ffe2a5', 3.8),
      lamp(12, 9), lamp(9, 12), lamp(20, 9)],
  },
  runout: {
    id: 'runout', name: 'School Train', place: 'First Station · The departure yard', world: 'rift',
    ground: 'yard', indoor: false, times: ['dusk', 'night', 'day'], sideTrip: true,
    blurb: 'Thirty cars in a row. Watch the lights on the check board. The last driver has the final say.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 5, 5, 5]] },
    map: [
      '......................',
      '======================',
      '......................',
      '----------------------',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '----------------------',
      '======================',
      '......................',
      '......................',
    ],
    props: [
      at('motor-car', 0, 0, 0, { variant: 3 }), at('motor-car', 6, 0, 0, { variant: 2 }), at('motor-car', 12, 0, 0, { variant: 1 }),
      at('check-board', 14, 4), at('streetlight', 19, 4), at('mail-clock', 5, 4),
      at('tool-trolley', 2, 4), at('mail-cart', 7, 4), at('suitcase', 3, 5), at('parcel', 9, 4),
      at('park-bench', 9, 8), at('box', 11, 9), at('barrier', 18, 9), at('crates', 20, 8),
      at('streetlight', 2, 9), at('cardboard-box', 3, 12), at('crates', 4, 12), at('tool-trolley', 14, 12),
      at('bollard', 8, 10), at('bollard', 17, 10), at('litter', 6, 5),
    ],
    backdrop: [
      at('motor-car', -6, 0, 0, { variant: 4 }), at('motor-car', -12, 0, 0, { variant: 5 }),
      at('motor-car', -18, 0, 0, { variant: 6 }), at('pine-small', 2, -1), at('pine', 7, -2),
      at('pine', 16, -3), at('pine-small', 18, -1), at('pine', 20, -2), at('pine-small', 21, -1),
    ],
    lamps: [lamp(5.6, 4.3), lamp(10.7, 3.7, '#ffdf97', 3.2, 0.56), lamp(13.3, 4.1, '#ffd469', 3.2, 0.76),
      lamp(18.5, 2.5, '#ffe3b3', 3.2, 1.7), lamp(19, 4), lamp(3, 9), lamp(16.5, 6.8, '#a5ebfc', 2.6, 0.68)],
  },
  composing: {
    id: 'composing', name: 'The Composing Room', place: 'First Station · Printing works', world: 'rift',
    ground: 'planks', walls: 'plaster', indoor: true, times: ['night'], sideTrip: true,
    blurb: 'Three tons of cast iron and a floor slick with ink. Keep the type cases between you and the loading bay.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 4, 5, 5]] },
    map: [
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '........ii............',
      '........iii...........',
      '.........ii...........',
      '......................',
      '..............ii......',
      '..............ii......',
      '......................',
      '......................',
      '......................',
    ],
    props: [
      at('letterpress', 7, 0), at('classroom-door', 2, 0), at('lamp', 4, 0), at('lesson-clock', 15, 0),
      ...[16, 17, 18, 19, 20].map(x => at('shelves', x, 0)), at('drawers', 0, 2, 3), at('drawers', 0, 5, 3),
      at('type-case', 3, 3, 1, { variant: 1 }), at('type-case', 6, 5), at('type-case', 11, 5, 0, { variant: 1 }),
      at('type-case', 16, 3, 1), at('type-case', 7, 9, 2, { variant: 1 }), at('type-case', 12, 10, 2),
      at('type-case', 2, 12), at('type-case', 16, 12, 0, { variant: 1 }), at('parcel', 1, 11),
      at('tool-trolley', 19, 6, 1), at('lamp', 0, 8), at('barrel', 14, 0), at('barrel', 14, 1),
      at('barrel-stack', 5, 1), at('crates', 20, 9), at('parcel', 19, 10), at('litter', 6, 4),
    ],
    lamps: [lamp(10, 3, '#83faff', 4.4, 2.2), lamp(3, 1, '#ffc259'), lamp(16, 4, '#ffbd87', 3.8, 1.5),
      lamp(6, 10, '#ffad53', 3.5, 1.6), lamp(16, 11, '#79c3ff', 4.5, 1.9)],
  },
  recess: {
    id: 'recess', name: 'The Chalk Railway', place: 'First Station · The schoolyard', world: 'dc',
    ground: 'rift', indoor: false, times: ['day', 'dusk'], sideTrip: true,
    blurb: 'Hop on at the boot. Fallen leaves collect against the fence. Watch for the gap near the slide.',
    starts: { party: [[3, 7, 4, 4]], foes: [[13, 4, 5, 5]] },
    map: [
      '......................', '......................',
      '..==================..', '..==================..',
      '..==================..', '..==================..',
      '..==================..', '..==================..',
      '..==================..', '..==================..',
      '..==================..', '..==================..',
      '..==================..', '..==================..',
      '......................', '......................',
    ],
    props: [
      ...[0, 2, 4, 6, 8, 10, 12, 16, 18, 20].map(x => at('fence', x, 0)), at('fence-broken', 14, 0),
      at('pine-gold', 1, 2), at('swings', 2, 2), at('slide', 16, 2), at('bush', 20, 2),
      at('park-bench', 2, 7, 3), at('park-bench', 2, 10, 3), at('streetlight', 1, 8), at('park-bench', 17, 11, 1),
      at('pine-gold-small', 1, 13), at('hydrant', 19, 12), at('pine-gold-small', 20, 11),
      at('litter', 18, 8), at('streetlight', 20, 5), at('bush', 5, 14), at('bush', 6, 14), at('bush', 19, 14),
    ],
    lamps: [lamp(3, 5, '#ffad6d'), lamp(18, 5, '#ffbc62'), lamp(10, 9, '#ffcf83')],
    backdrop: [at('rowhouse', 4, -4), at('rowhouse', 8, -4, 0, { variant: 3 }), at('rowhouse', 12, -4),
      at('pine-gold', -2, 4), at('pine-gold', 18, -3), at('pine-gold', -3, 9), at('pine-gold-small', 2, -2)],
  },
  library: {
    id: 'library', name: 'The Lending Library', place: 'First Station · Downstairs', world: 'rift',
    ground: 'planks', walls: 'plaster', indoor: true, times: ['night'], sideTrip: true,
    blurb: 'Six beds in the children’s section. Mind the book cart halfway down the aisle.',
    starts: { party: [[3, 5, 3, 4]], foes: [[10, 3, 4, 4]] },
    map: Array<string>(12).fill('................'),
    props: [
      at('classroom-door', 1, 0), at('lamp', 3, 0),
      ...[4, 6, 8, 10].map((x, variant) => at('book-case', x, 0, 0, { variant })),
      at('book-cart', 11, 6, 3),
      at('lamp', 12, 0), at('armchair', 13, 1, 0, { scale: 1.3 }), at('suitcase', 14, 1),
      ...[3, 6, 9].flatMap(y => [
        at('bed', 0, y, 1), at('bed', 14, y, 3),
        at('rug-oval', 0, y + 1), at('rug-oval', 14, y + 1),
      ]),
      at('table-bare', 7, 2, 1), at('stool', 6, 2), at('stool', 9, 2),
      at('reading-rug', 5, 3),
      at('armchair', 7, 10, 2), at('armchair', 8, 10, 2), at('lamp', 9, 10),
      at('lamp', 0, 8), at('lamp', 15, 8), at('suitcase', 2, 10), at('parcel', 13, 10),
    ],
    lamps: [lamp(3, 0), lamp(12, 0), lamp(0, 8), lamp(15, 8), lamp(9, 10), lamp(7.5, 2, '#ffcf81', 3.5, 1.3)],
  },
  school: {
    id: 'school', name: 'Room Nine', place: 'First Station · The practice class', world: 'rift',
    ground: 'planks', walls: 'plaster', indoor: true, times: ['day'], sideTrip: true,
    blurb: 'The same five minutes before home time. Low desks for cover and a wide aisle to the bell.',
    starts: { party: [[3, 6, 4, 5]], foes: [[13, 3, 5, 5]] },
    map: Array<string>(15).fill('......................'),
    props: [
      at('school-board', 7, 0), at('classroom-door', 2, 0), at('alarm-bell', 5, 0), at('lesson-clock', 14, 0),
      at('shelves', 17, 0), at('shelves', 18, 0), at('shelves', 19, 0), at('lamp', 16, 0),
      ...[5, 9, 13].flatMap((y, row) => [2, 6, 10, 14, 18].map((x, i) => at('desk-pair', x, y, 0, { variant: 5 * row + i }))),
      at('desk-pair', 12, 2, 2, { variant: 2 }), at('lamp', 0, 3), at('drawers', 0, 6, 3),
      at('drawers', 0, 10, 3), at('suitcase', 19, 12), at('parcel', 15, 12), at('shelves', 20, 0),
    ],
    lamps: [lamp(10, 3, '#ffbc67', 3.6, 1.64), lamp(3, 2, '#ffbf5f', 2.6, 1.42), lamp(19, 5, '#ffcd7b', 4, 1.44),
      lamp(6, 11, '#acd6ff', 4.5, 1.21), lamp(14, 11, '#ffe6c3', 4, 1.13)],
  },
  depot: {
    id: 'depot', name: 'The Rolling Road', place: 'Below the market · Driving school', world: 'dc',
    ground: 'yard', indoor: true, times: ['night'], sideTrip: true,
    blurb: 'A tram running flat out on four rollers. Watch the service pits when the dogs come through.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 4, 5, 5]] },
    map: [
      '......................',
      '......................',
      '......................',
      '----------------------',
      '......................',
      '......---....---......',
      '......xxx....xxx......',
      '......---....---......',
      '......................',
      '......................',
      '........---...........',
      '........xxx...........',
      '........---...........',
      '......................',
    ],
    props: [
      at('school-car', 7, 0), at('tool-trolley', 4, 4), at('tool-trolley', 14, 3, 2),
      at('tool-trolley', 12, 9, 1), at('tool-trolley', 4, 12), at('switchboard', 0, 2, 3),
      at('crates', 2, 0), at('crates', 3, 1), at('barrier', 18, 10), at('barrier', 1, 11),
      at('barrel', 5, 1), at('barrel', 16, 1), at('barrel', 16, 0), at('barrel-stack', 20, 2),
      at('litter', 7, 9), at('suitcase', 3, 3), at('parcel', 8, 4), at('payphone', 19, 0),
    ],
    drop: { name: 'the service pit', dice: '3d6', type: 'bludgeoning', dc: 21, falls: 'falls into a service pit and climbs back out' },
    lamps: [lamp(10, 4, '#ffe6a4', 4, 1.6), lamp(2, 7, '#ff7755'), lamp(16, 5, '#93f7ff', 2.8, 1.3), lamp(10, 11, '#ffc95a'), lamp(18, 11, '#d4e5ff')],
  },
  laundry: {
    id: 'laundry', name: 'Suds on Eighth', place: 'The Unfinished City · The Authority', world: 'dc',
    ground: 'office', indoor: true, times: ['day', 'night'], sideTrip: true,
    blurb: 'A burst water main has split the floor in two. The machines on the back wall are the quiet ones.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 4, 4, 4]] },
    map: [
      '....................',
      '.==================.',
      '.=......~.........=.',
      '.=.....~~.........=.',
      '.=.....~~~........=.',
      '.=......~~~~~~....=.',
      '.=.......~~~......=.',
      '.=................=.',
      '.=........~~......=.',
      '.=........~~~.....=.',
      '.=.........~~~....=.',
      '.=..........~~....=.',
      '.============~=====.',
      '....................',
    ],
    props: [
      ...[1, 2, 3, 4, 6, 7, 10, 11, 12, 13, 16, 17, 18].map(x => at('washer', x, 0)),
      ...[3, 4, 5, 7, 8, 9].map(y => at('washer', 0, y, 3)),
      at('soap-box', 8, 0), at('soap-box', 17, 11), at('table-bare', 4, 4, 1), at('table-bare', 12, 4, 1),
      at('table-bare', 7, 9, 1), at('washer', 3, 11), at('washer', 4, 11), at('washer', 5, 11),
      at('suitcase', 7, 10), at('suitcase', 16, 3), at('parcel', 15, 3), at('park-bench', 14, 10),
      at('litter', 2, 6), at('payphone', 19, 6, 1), at('coins', 9, 1),
    ],
    lamps: [lamp(9, 2.2, '#ff9254', 4.4, 0.72), lamp(1, 4, '#88e9ff', 3.6), lamp(12, 5, '#a4e7fd', 3.1, 1.8), lamp(5, 10, '#faffa3')],
  },
  roofs: {
    id: 'roofs', name: 'The High Road', place: 'The Unfinished City · Free Platforms', world: 'dc',
    ground: 'yard', indoor: false, times: ['dusk', 'night', 'day'], sideTrip: true,
    blurb: 'A disused stretch of elevated track joins the two roofs. Keep a hand on the rail when the wind picks up.',
    starts: { party: [[4, 6, 4, 4]], foes: [[14, 4, 4, 4]] },
    drop: { name: 'the alley', dice: '3d6', type: 'bludgeoning', dc: 21, falls: 'hits an awning and bounces back up' },
    map: [
      'xxxxxxxxxxxxxxxxxxxxxx',
      'x.......xxxxxx.......x',
      'x.......xxxxxx.......x',
      'x.......------.......x',
      'x.......------.......x',
      'x.......xxxxxx.......x',
      '----------------------',
      '======================',
      '======================',
      '----------------------',
      'x.......xxxxxx.......x',
      'x.......xxxxxx.......x',
      'x.......xxxxxx.......x',
      'xxxxxxxxxxxxxxxxxxxxxx',
    ],
    props: [
      at('stairRail', 2, 2), at('stairRail', 3, 2), at('crates', 4, 2), at('cardboard-box', 5, 2),
      at('brake-stand', 8, 7), at('brake-stand', 13, 7), at('brake-stand', 8, 9), at('brake-stand', 13, 9),
      at('streetlight', 7, 5), at('streetlight', 14, 5), at('ballast-wagon', RAIL_START.x, RAIL_START.y), at('barrier', 3, 5),
      at('barrier', 17, 9), at('stairRail', 16, 2), at('stairRail', 17, 2), at('crates', 19, 11),
      at('streetlight', 7, 10), at('streetlight', 14, 10), at('bean-patch', 2, 11),
      at('holly', 1, 11), at('payphone', 19, 2, 1), at('suitcase', 6, 11), at('mail-cart', 15, 11),
    ],
    lamps: [lamp(7, 5), lamp(14, 5), lamp(7, 10), lamp(14, 10)],
  },
  exchange: {
    id: 'exchange', name: 'The Telephone Exchange', place: 'The Unfinished City · The Unclaimed', world: 'dc',
    ground: 'carpet', indoor: true, times: ['night', 'day'], sideTrip: true,
    blurb: 'Two rows of coin phones, nine miles of copper wire and a single working receiver.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 4, 4, 4]] },
    map: [
      '....................',
      '....................',
      '...==============...',
      '...=............=...',
      '...=............=...',
      '...=...------...=...',
      '...=...------...=...',
      '...=...------...=...',
      '...=...------...=...',
      '...=............=...',
      '...=............=...',
      '...==============...',
      '....................',
      '....................',
    ],
    props: [
      ...[1, 3, 5, 7, 9, 11].flatMap(y => [at('payphone', 1, y, 3), at('payphone', 18, y, 1)]),
      at('switchboard', 6, 0), at('drawers', 2, 0), at('drawers', 15, 0), at('armchair', 10, 2, 2),
      at('parcel', 7, 4), at('suitcase', 8, 4), at('lamp', 5, 4), at('lamp', 14, 4),
      at('table-bare', 9, 6, 1), at('stool', 9, 5), at('stool', 10, 7), at('parcel', 13, 9),
      at('lamp', 14, 9), at('lamp', 5, 10), at('shelves', 8, 12), at('shelves', 9, 12), at('shelves', 10, 12),
    ],
    lamps: [lamp(5, 4, '#feb786'), lamp(14, 4, '#a889f4'), lamp(14, 9, '#feb786'), lamp(5, 10, '#a889f4'),
      lamp(9, 1, '#ffa951', 2.5, 1.75)],
  },
  market: {
    id: 'market', name: 'Union Market', place: 'The Unfinished City · The day shelter', world: 'dc',
    ground: 'street', indoor: false, times: ['dusk', 'day', 'night'], sideTrip: true,
    blurb: 'A fruit stall, a public telephone and three blocks of people waiting for a bed. Keep the middle aisle clear.',
    starts: { party: [[3, 6, 4, 4]], foes: [[13, 4, 4, 4]] },
    map: [
      '......................',
      '......................',
      '......................',
      '....--------------....',
      '....-............-....',
      '....-............-....',
      '----==============----',
      '----==============----',
      '....-............-....',
      '....-............-....',
      '....--------------....',
      '......................',
      '......................',
      '......................',
    ],
    props: [
      at('produce', 7, 1), at('produce', 10, 1, 0, { variant: 2 }), at('produce', 13, 1, 0, { variant: 3 }),
      at('box', 6, 1), at('bush', 3, 2), at('streetlight', 4, 3), at('pine-small', 18, 1), at('holly', 19, 2),
      at('payphone', 2, 5), at('park-bench', 5, 5), at('litter', 8, 4), at('mail-cart', 11, 5), at('suitcase', 13, 4),
      at('table-bare', 17, 5, 1), at('armchair', 19, 4, 3), at('lamp', 19, 5), at('parcel', 20, 5),
      at('streetlight', 4, 10), at('streetlight', 17, 10), at('pylon', 9, 9), at('keg', 12, 9),
      at('bed', 14, 11), at('bed', 16, 11), at('bed', 18, 11), at('suitcase', 15, 12), at('parcel', 17, 12),
      at('armchair', 2, 11), at('table-long', 6, 11, 1), at('lantern', 8, 11), at('stool', 7, 12),
    ],
    backdrop: [at('market-sign', 6, -1), at('rowhouse', 2, -3, 0, { variant: 1 }), at('rowhouse', 16, -3, 0, { variant: 3 })],
    lamps: [lamp(4, 3), lamp(4, 10), lamp(17, 10), lamp(9, 2, '#ffc569', 3.3, 1.45), lamp(13, 2, '#ffba66', 3.3, 1.45), lamp(19, 5), lamp(8, 11)],
  },
  plover: {
    id: 'plover', name: 'Plover Street', place: 'The Unfinished City · East End', world: 'dc', ground: 'street',
    indoor: false, sideTrip: true, times: ['dusk', 'day', 'night'],
    blurb: 'The diggers have taken the far end of the road. Mind your footing near the cut.',
    starts: { party: [[3, 4, 4, 4]], foes: [[13, 5, 4, 4]] },
    drop: { name: 'the excavation', falls: 'falls into the excavation', dice: '2d6', type: 'bludgeoning', dc: 17 },
    map: [
      '....................',
      '....................',
      '.................,,,',
      '---------------,,,xx',
      '===============,xxxx',
      '=================,xx',
      '==================,,',
      '====================',
      '====================',
      '-----------,,-------',
      '....................',
      '.........,,.........',
      '.........,,.........',
      '....................',
    ],
    props: [
      at('park-bench', 1, 1), at('bush', 4, 0), at('bush', 5, 0), at('hydrant', 6, 2), at('streetlight', 3, 2),
      at('streetlight', 16, 2), at('barrier', 15, 3), at('mail-cart', 15, 1), at('cardboard-box', 14, 1),
      at('suitcase', 8, 1), at('parcel', 7, 1), at('rubble', 10, 5), at('bollard', 12, 3),
      at('hatchback', 2, 8, 1, { tint: '#be5b48' }), at('sedan', 15, 10, 1, { tint: '#497c80' }),
      at('barrier', 10, 9), at('streetlight', 6, 10), at('holly', 2, 12), at('pine-gold', 18, 12),
      at('trash', 8, 11), at('litter', 9, 10), at('cardboard-box', 14, 12), at('armchair', 13, 12),
    ],
    backdrop: [at('rowhouse', 0, -3, 0, { variant: 3 }), at('rowhouse', 4, -3, 0, { variant: 1 }),
      at('number-six', 8, -3), at('rowhouse', 12, -3, 0, { variant: 3 }), at('wall-broken', 16, -1)],
    lamps: [lamp(11, 0, '#ffb763', 2, 1.7), lamp(3, 2), lamp(16, 2), lamp(6, 10), lamp(15, 3, '#ff4a33', 1.3, 1.4)],
  },
  loft: {
    solo: { x: 5, y: 3 },
    id: 'loft', name: 'The Clock Room', place: 'Union Market · Up three flights', world: 'dc',
    ground: 'planks', indoor: true, times: ['night'], sideTrip: true,
    blurb: 'They took the clock out and left the window. A tight little space with a clear shot down the middle.',
    starts: { party: [[3, 4, 3, 4]], foes: [[9, 2, 3, 5]] },
    map: Array.from({ length: 10 }, () => '.............'),
    props: [
      at('shelves', 1, 0), at('shelves', 2, 0), at('lamp', 3, 0), at('table-bare', 6, 0, 1),
      at('stool', 7, 1), at('bed', 11, 0, 0, { scale: 1.28 }), at('lamp', 10, 0), at('bedside-phone', 10, 1), at('rug-oval', 10, 2, 0, { scale: 1.12 }),
      at('armchair', 1, 3, 1, { scale: 1.28 }), at('suitcase', 2, 7),
      at('parcel', 8, 5), at('cardboard-box', 8, 6), at('cardboard-box', 9, 6),
      at('lamp', 1, 8), at('armchair', 11, 8, 2, { scale: 1.2 }), at('parcel', 12, 8),
    ],
    lamps: [lamp(3, 0), lamp(10, 0, '#ffd08f', 2.9, 1.4), lamp(1, 8), lamp(6, 1, '#70cbff', 4.6, 1.65)],
  },
  kitchen: {
    id: 'kitchen', name: 'Number Six', place: 'Plover Street · The Bell household', world: 'dc',
    ground: 'planks', indoor: true, times: ['day', 'night'], sideTrip: true,
    blurb: 'Somebody’s taken the wall out between the kitchen and the sitting room. The long table splits the floor in two.',
    starts: { party: [[1, 5, 4, 4]], foes: [[11, 2, 4, 4]] },
    map: Array.from({ length: 12 }, () => '................'),
    props: [
      at('breakfast', 5, 0), at('shelves', 1, 1), at('shelves', 2, 1), at('shelves', 11, 0), at('lamp', 12, 1),
      at('armchair', 14, 1, 3), at('rug-oval', 13, 2), at('stool', 4, 1), at('suitcase', 1, 3),
      at('table-bare', 7, 5, 1), at('table-long', 9, 5, 1), at('chair', 8, 4, 2), at('chair', 9, 6),
      at('chair', 11, 5, 3), at('chair', 6, 5, 1), at('rug', 7, 8), at('bed', 1, 10, 1),
      at('armchair', 4, 10, 2), at('lamp', 5, 10), at('parcel', 13, 8), at('parcel', 13, 9),
      at('suitcase', 14, 9), at('payphone', 0, 7, 1), at('bell-trunk', 10, 10),
    ],
    lamps: [lamp(7, 1, '#ffd489', 2.7, 2), lamp(9, 5, '#ffc677', 3.7, 1.6), lamp(12, 1), lamp(5, 10)],
  },
  tidecourt: {
    id: 'tidecourt', name: 'The Drowned Court', place: 'Blue Line · Low Water', world: 'rift', ground: 'flagstone',
    indoor: false, times: ['night'], sideTrip: true,
    blurb: 'The tide still comes up the steps to petition the Queen. Cross on the stones or wade through the channels.',
    starts: { party: [[3, 8, 4, 4]], foes: [[12, 3, 5, 4]] },
    map: [
      '~~~~~~~~~~~~~~~~~~~~', '~~~~~..........~~~~~', '~~....========....~~', '~......======......~',
      '~~~.....====.....~~~', '~~~~~..==..==..~~~~~', '~~~~...==~~==...~~~~', '~~.....==~~==.....~~',
      '~......==..==......~', '~~~.....====.....~~~', '~~~~~....==....~~~~~', '~~~......==......~~~',
      '~~....========....~~', '~~~~~~~~~~~~~~~~~~~~',
    ],
    props: [
      at('choir-window', 5, 1), at('air-pump', 11, 1),
      at('summer-chair', 9, 1), at('candles', 10, 2),
      ...[3, 16].flatMap(x => [at('lock-tower', x, 3), at('lock-tower', x, 7), at('wall-stub', x, 10)]),
      at('rubble', 1, 5), at('rubble-heap', 13, 9), at('rubble', 7, 10), at('dead-tree', 1, 2),
      at('barrel', 6, 5), at('keg', 12, 11), at('lantern', 6, 6), at('lantern', 13, 8),
      at('hydrant', 10, 4), at('chair', 8, 3, 1), at('chair', 11, 3, 3),
    ],
    lamps: [lamp(7.5, 3.8, '#bdeeff', 4.6, 0.48), lamp(13, 3.5, '#ffd299', 4.2, 0.71), lamp(10.8, 5.8, '#fff2cc', 3.6, 0.54), lamp(6.5, 6.5, '#ffce83', 1.3), lamp(13.5, 8.5, '#ffce83', 1.3),
      lamp(3.5, 7, '#48c3ff', 2.3), lamp(16.5, 3, '#47e0ed', 2.3)],
  },
  orchard: {
    id: 'orchard', name: 'The Walking Orchard', place: 'Green Line · Anacostia', world: 'dc', ground: 'forest',
    indoor: false, times: ['dusk', 'day', 'night'], sideTrip: true,
    blurb: 'A bus stop caught in an orchard on the move. Undergrowth slows a chase. The old bike path is clear.',
    starts: { party: [[3, 8, 4, 4]], foes: [[12, 3, 5, 4]] },
    map: [
      '""...""......""...""', '""...."....."""...."', '......"".......""...', '.===..""..."".......',
      '...===....""...=====', '.""..===.....===....', '."""...==..===..."".', '.......=====....."""',
      '........==..""......', '..""..===...."".....', '....===.............', '=====....""....""...',
      '........""".....""..', '.""...""..........""',
    ],
    props: [
      ...[0, 2, 6, 7, 12, 15, 18].map((x, i) => at(x === 15 ? 'walking-pear' : i % 3 ? 'pine' : 'pine-gold', x, i % 2)),
      at('seed-library', 8, 0), at('traffic-light', 7, 4), at('sedan', 4, 4, 1, { tint: '#71875e' }),
      at('pine-small', 2, 6), at('holly', 3, 5), at('park-bench', 6, 6), at('bush', 7, 6), at('litter', 6, 7),
      at('hydrant', 12, 5), at('pine-gold', 18, 6), at('bush', 17, 7), at('green-stop', 13, 9),
      at('dead-tree', 1, 9), at('bush', 9, 11), at('bush', 10, 11), at('bush', 15, 11), at('streetlight', 16, 10),
      at('pine-gold-small', 19, 12), at('pine-small', 1, 13), at('pine-gold-small', 12, 13), at('pine', 19, 2),
    ],
    lamps: [lamp(7.5, 4.5, '#91e698'), lamp(10, 3, '#ffdf9a', 2.5, 1.8), lamp(16.5, 10.5, '#ffc889', 4), lamp(6.5, 6.5, '#ffe2a9')],
  },
  kiln: {
    id: 'kiln', name: 'The Memory Works', place: 'Orange Line · Furnace No. 3', world: 'old', ground: 'yard',
    indoor: true, walls: 'stone', times: ['night'], sideTrip: true,
    blurb: 'Furnaces burn through a lifetime in a shift. Push a foe into the fire or take cover behind the carts.',
    starts: { party: [[3, 7, 4, 4]], foes: [[12, 4, 5, 4]] },
    map: [
      '....................', '....................', '--------------------', '====================',
      '--------------------', '..,,.............,..', '....,,...........,..', '....................',
      '--------------------', '====================', '--------------------', '......,......,,.....',
      '....,,..............', '....................',
    ],
    props: [
      ...[3, 9, 15].flatMap(x => [at('hearth', x, 0), at('pillar', x - 1, 0), at('pillar', x + 2, 0), at('brazier', x, 2)]),
      at('mail-cart', 5, 3), at('mail-cart', 13, 3), at('mail-cart', 7, 9), at('mail-cart', 15, 9),
      at('parcel', 6, 4), at('barrel-stack', 1, 6), at('crates', 8, 4), at('barrier', 11, 4), at('mail-clock', 18, 5),
      at('mixing-desk', 8, 11), at('stool', 10, 12), at('drawers', 0, 1, 3), at('drawers', 19, 1, 1),
      at('suitcase', 2, 10), at('barrel', 17, 11), at('kegs', 16, 12), at('payphone', 1, 12),
    ],
    lamps: [...[4, 10, 16].map(x => lamp(x, 1.9, '#ff6927', 2, 2.6)), lamp(9.8, 10.9, '#7fe3ff', 2.1, 1.35), lamp(3, 8, '#ffac61')],
  },
  annuity: {
    id: 'annuity', name: 'The Long Table', place: 'Silver Line · The Annuity Club', world: 'old', ground: 'carpet',
    indoor: true, walls: 'plaster', times: ['night'], sideTrip: true,
    blurb: 'Twelve chairs, eleven diners and a clock that keeps striking midnight. Take cover behind the sideboards.',
    starts: { party: [[3, 7, 4, 4]], foes: [[12, 4, 5, 4]] },
    map: [
      '....................', '.------------------.', '.-................-.', '.-.==============.-.',
      '.-.=............=.-.', '.-.=............=.-.', '.-.==============.-.', '.-.==============.-.',
      '.-.=............=.-.', '.-.=............=.-.', '.-.==============.-.', '.-................-.',
      '.------------------.', '....................',
    ],
    props: [
      ...[2, 6, 13, 17].flatMap(x => [at('pillar-carved', x, 1), at('pedestal', x, 2), at('candles', x + 1, 1)]),
      at('bar', 7, 1), at('mail-clock', 10, 0), at('armchair', 9, 2), at('rug', 9, 3),
      at('banquet', 5, 4, 1, { variant: 1 }), at('banquet', 5, 9, 1, { variant: 2 }),
      ...[8, 11, 14].flatMap(x => [at('banquet', x, 4, 1, { variant: 3 }), at('banquet', x, 9, 1, { variant: x === 11 ? 4 : 3 }),
        at('chair', x, 5), at('chair', x + 1, 8, 2), at('chair', x + 1, 3, 2), at('chair', x, 10)]),
      at('lamp', 3, 5), at('lamp', 17, 8), at('armchair', 2, 11, 1), at('armchair', 17, 11, 3),
      at('velvet-seat', 9, 12, 2), at('suitcase', 11, 12), at('table', 1, 6), at('table', 18, 6),
    ],
    lamps: [lamp(10, 2.5, '#f9e9ff', 3.5, 1.6), lamp(3.5, 5.5, '#ffca7c'), lamp(17.5, 8.5, '#ffca7c'),
      lamp(8.5, 8, '#f3daaf', 3.9, 1.3), lamp(14, 5, '#c1d5ff', 3.2, 1.1)],
  },
};

const TERRAIN: Record<string, Terrain> = { i: 'ink', ',': 'rubble', '"': 'undergrowth', '~': 'water' };

export function buildGrid(s: Scene): Grid {
  const g = new Grid(s.map[0]!.length, s.map.length);
  s.map.forEach((row, y) => [...row].forEach((ch, x) => {
    const c = g.at({ x, y })!;
    if (ch === '#') { c.blocked = true; c.sight = true; }
    if (ch === 'x') { c.blocked = true; if (s.drop) c.hazard = s.drop; }
    const t = TERRAIN[ch];
    if (t) c.difficult = t;
  }));
  for (const p of s.props) {
    const { kind, hazard } = propDef(p.prop);
    if (kind === 'deco') continue;
    const [w, h] = footprintOf(p);
    for (let y = p.y; y < p.y + h; y++) for (let x = p.x; x < p.x + w; x++) {
      const c = g.at({ x, y });
      if (!c) throw new Error(`${s.id}: ${p.prop} at ${p.x},${p.y} hangs off the map`);
      c.blocked = true;
      if (hazard) c.hazard = hazard; else delete c.hazard;
      if (kind === 'solid') c.sight = true; else c.cover = true;
    }
  }
  return g;
}

export function spawnPoints(s: Scene, side: keyof Scene['starts'], g = buildGrid(s)): Pt[] {
  return s.starts[side].flatMap(([x, y, w, h]) => Array.from({ length: w * h }, (_, i) => ({ x: x + (i % w), y: y + Math.floor(i / w) }))).filter((p) => g.open(p));
}

/** Seats bodies on their spawn marks, biggest first, spread out, without overlap. */
export function seat(s: Scene, side: keyof Scene['starts'], spaces: number[], random: () => number, occupied: Pt[] = [], preferred: Pt[] | { assigned: (Pt | undefined)[] } = []): Pt[] {
  const g = buildGrid(s), taken = new Set(occupied.map(key)), marks = spawnPoints(s, side, g);
  const spots: Pt[] = [];
  const cellsOf = (p: Pt, n: number) => Array.from({ length: n * n }, (_, i) => ({ x: p.x + (i % n), y: p.y + Math.floor(i / n) }));
  const center = { x: marks.reduce((t, p) => t + p.x, 0) / marks.length, y: marks.reduce((t, p) => t + p.y, 0) / marks.length };
  const nearby = g.cells.map((_, i) => ({ x: i % g.w, y: Math.floor(i / g.w) })).sort((a, b) => Math.hypot(a.x - center.x, a.y - center.y) - Math.hypot(b.x - center.x, b.y - center.y));
  const order = spaces.map((n, i) => ({ n, i })).sort((a, b) => b.n - a.n);
  const shuffled = marks.map((p) => ({ p, r: random() })).sort((a, b) => a.r - b.r).map((x) => x.p);
  const available = (p: Pt, n: number) => cellsOf(p, n).every(c => g.open(c) && !taken.has(key(c)));
  const place = (p: Pt, n: number, i: number) => {
    for (const c of cellsOf(p, n)) taken.add(key(c));
    spots[i] = { x: p.x, y: p.y };
  };
  // Reserve each actor's exact mark before allowing anyone to use a neighboring
  // square. A lone mark still forms a group around its leader as in the Last Train.
  const assigned = Array.isArray(preferred) ? [] : preferred.assigned;
  const anchors = assigned.filter((p): p is Pt => !!p);
  if (anchors.length > 1) for (const { n, i } of order) {
    const at = assigned[i];
    if (at && available(at, n)) place(at, n, i);
  }
  const cluster = (at: Pt) => [at, ...[1, 0, -1].flatMap(dy => (dy ? [0, -1, 1] : [-1, 1]).map(dx => ({ x: at.x + dx, y: at.y + dy })))];
  const shared = Array.isArray(preferred) ? preferred : anchors.length === 1 ? cluster(anchors[0]!) : [];
  for (const { n, i } of order) {
    if (spots[i]) continue;
    const at = assigned[i], priority = at && anchors.length > 1 ? cluster(at) : shared;
    const spot = [...priority, ...shuffled, ...nearby].find(p => available(p, n));
    if (!spot) throw new Error(`${s.id} has no room`);
    place(spot, n, i);
  }
  return spots;
}

export const lightingFor = (s: Scene, time: TimeOfDay): Lighting => ({ dim: !!s.dark || (!s.indoor && time === 'night'), lamps: s.lamps.map((l) => ({ x: Math.floor(l.x), y: Math.floor(l.y) })) });
