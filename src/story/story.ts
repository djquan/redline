import { CITY } from './city';
import type { Chapter } from './director';
import { DOORS, ENDINGS as NAMES, LAST_TRAIN } from './finale';
import { SIDING } from './siding';
import { TOLLGATE } from './tollgate';

/** The whole story, in order. */
export const STORY: Chapter[] = [...TOLLGATE, SIDING.first, CITY.farragut, CITY.mall, SIDING.second, CITY.street, SIDING.third, LAST_TRAIN, DOORS];
export const ENDINGS = Object.keys(NAMES).length;
