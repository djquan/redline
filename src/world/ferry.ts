/** The landing is on the south edge of the reflecting pool. */
export const FERRY_LIGHTS = [
  { id: 'bell', label: 'Bell lamp', at: { x: 11, y: 8 } },
  { id: 'gull', label: 'Gull lamp', at: { x: 5, y: 8 } },
  { id: 'star', label: 'Star lamp', at: { x: 16, y: 8 } },
] as const;
export type Beacon = typeof FERRY_LIGHTS[number]['id'];
export const RHYME = 'Ring the bell to wake the gull. Follow her to the first star.';
export const BOAT_BENCH = { x: 8, y: 12 };
