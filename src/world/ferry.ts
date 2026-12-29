/** The landing is on the south edge of the reflecting pool. */
export const FERRY_LIGHTS = [
  { id: 'bell', label: 'Bell lamp', at: { x: 11, y: 8 } },
  { id: 'gull', label: 'Gull lamp', at: { x: 5, y: 8 } },
  { id: 'star', label: 'Star lamp', at: { x: 16, y: 8 } },
] as const;
export type Beacon = typeof FERRY_LIGHTS[number]['id'];
// The two-square capstan looks out between the star lamp and the luggage.
export const MOORING = { at: { x: 12, y: 4 }, facing: { x: 15, y: 9.5 } } as const;
// Inbound ferries read the landing lights in reverse.
export const RETURN_LIGHTS = [
  { ...FERRY_LIGHTS[2], at: { x: 13, y: 7 } },
  { ...FERRY_LIGHTS[1], at: { x: 5, y: 8 } },
  { ...FERRY_LIGHTS[0], at: { x: 8, y: 2 } },
] as const;
export const RHYME = 'Ring the bell to wake the gull. Follow her to the first star.';
export const BOAT_BENCH = { x: 8, y: 12 };
