import { HOME_SERVICE } from './home-service';
import { CLOCK_ROOM } from './clock-room';
import { SATURDAY } from './saturday';
import { BIRTHDAY } from './birthday';
import { EVENING_HOUR } from './evening-hour';
import { RECEIVER } from './receiver';
import { LONG_DISTANCE } from './long-distance';
import { KEEP_TALKING } from './keep-talking';
import { SIGNAL_BOX } from './signal-box';
import { DIVERSION } from './spillways';
import { FIRST_STATION } from './first-station';
import { ELEVEN_PAST } from './eleven-past';
import { MILE_ZERO } from './mile-zero';
import { COMMON } from './common';
import { NIGHT_FERRY } from './night-ferry';
import { LOW_FELL } from './low-fell';
import { DRIVING } from './driving';
import { VOLUNTEERS } from './volunteers';
import { FILE_ROOM } from './file-room';
import { COMPOSING } from './composing';
import { RECESS } from './recess';
import { SCHOOL } from './school';
import { DEPOT } from './depot';
import { LAYOVER } from './layover';
import { RESCUE } from './rescue';
import { HEARING } from './hearing';
import { CITY_JOBS } from './shifts';
import { UNION_MARKET } from './market';
import { BLUE_DOOR, HEAVY_CUP } from './number-six';
import { OTHER_LINES } from './transfers';
import { OTHER_SIDE } from './other-side';
import { isEnding } from './letters';
import type { Tale } from './world';
import { WINDOW } from './window';
import { CITY } from './city';
import type { Chapter } from './director';
import { DOORS, ENDINGS as NAMES, LAST_TRAIN } from './finale';
import { LOCAL } from './local';
import { SIDING } from './siding';
import { TOLLGATE } from './tollgate';

export const ACT_ONE: Chapter[] = [...TOLLGATE, SIDING.first, CITY.farragut, CITY.mall, SIDING.second, WINDOW, LOCAL, CITY.street, SIDING.third, LAST_TRAIN, DOORS];
export const ENDINGS = Object.keys(NAMES).length;

export const ACT_TWO: Chapter[] = [OTHER_SIDE, ...OTHER_LINES];
export const ACT_THREE: Chapter[] = [BLUE_DOOR, HEAVY_CUP, UNION_MARKET, ...CITY_JOBS, HEARING, RESCUE, LAYOVER, DEPOT];
export const ACT_FOUR: Chapter[] = [SCHOOL, RECESS, COMPOSING, FILE_ROOM, VOLUNTEERS, DRIVING, NIGHT_FERRY, LOW_FELL, COMMON, MILE_ZERO, ELEVEN_PAST, FIRST_STATION, ...DIVERSION, SIGNAL_BOX, KEEP_TALKING, LONG_DISTANCE, RECEIVER, EVENING_HOUR, BIRTHDAY, SATURDAY, CLOCK_ROOM, HOME_SERVICE];
export const STORY: Chapter[] = [...ACT_ONE, ...ACT_TWO, ...ACT_THREE, ...ACT_FOUR];

/** A completed pre-expansion save still has its final tale. Keep the old journal
 * intact until the player elects to cross, so Dead Letters can show the trip. */
export function resumeChapter(save: { chapter: string | null; tale: Tale | null }): Chapter | undefined {
  if (save.chapter) return STORY.find(c => c.id === save.chapter);
  if (save.tale && isEnding(save.tale.ending) && !save.tale.flags.includes('network-complete')) return OTHER_SIDE;
}
