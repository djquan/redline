/** What one hero has done to the other side, and for their own. */
export interface Tally { damage: number; downs: number; healing: number }
export const blank = (): Tally => ({ damage: 0, downs: 0, healing: 0 });
export const plus = (a: Tally, b: Tally): Tally => ({ damage: a.damage + b.damage, downs: a.downs + b.downs, healing: a.healing + b.healing });
