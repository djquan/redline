/** The camera and the objects left behind share these marks, in tile units.
 * Rise is the height of the detail of interest above the ground, in world units. */
export const CAMP_DETAILS = {
  'fallen-shield': { x: 8.27, y: 8.01, rise: 0.34, wide: 0.127 },
  'saved-place': { x: 7.94, y: 7.41, rise: 0.77, wide: 0.168 },
  'two-cups': { x: 10.32, y: 6.43, rise: 0.31, wide: 0.125 },
  'washed-cup': { x: 10.32, y: 6.43, rise: 0.28, wide: 0.115 },
  'burnt-stew': { x: 9.5, y: 7.5, rise: 1.88, wide: 0.21 },
  'grukka-trail': { x: 8.45, y: 10.12, rise: 0, wide: 0.28 },
  'returned-things': { x: 10.17, y: 9.18, rise: 0.11, wide: 0.131 },
  'silent-lute': { x: 11.89, y: 6.85, rise: 0.16, wide: 0.135 },
  'verse-nine': { x: 11.89, y: 6.85, rise: 0.11, wide: 0.113 },
  'method-page': { x: 10.77, y: 8.16, rise: 0.11, wide: 0.113 },
  'crossed-name': { x: 10.77, y: 8.16, rise: 0.11, wide: 0.113 },
};
export type CampDetail = keyof typeof CAMP_DETAILS;

export function isCampDetail(item: string): item is CampDetail {
  return Object.hasOwn(CAMP_DETAILS, item);
}

/** Clear of Grukka by the beds and the two places reserved for the cooks. */
export const CAMP_ENTRANCE = { x: 8, y: 9 };

/** Open stretch of platform in front of the camp, away from the luggage. */
export const MORNING_MARK = { x: 12.45, y: 12.86 };

/** Maren crosses from the broken wall to the seat beside the smith. */
export const WALL = { x: 3, y: 4 }, BESIDE_SMITH = { x: 8, y: 5 };

/** A slate on the open ground near the lantern post. */
export const SLATE = { x: 8, y: 12 };

/** By the platform edge, between the crate and the blue house. */
export const FURROW = { x: 11, y: 12 };
