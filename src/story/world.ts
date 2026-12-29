import type { Ledger } from './kettle-book';
import { STAMPS, stampText } from '../rules/stamps';
import { recipeFor } from './recipes';
import { gear, type Find } from './pack';
import type { Fought } from './director';
import type { CarriedLetter } from './letters';
import { type Build, trainedSkills } from '../rules/character';
import type { Ties } from '../rules/creature';
import { TOP_LEVEL, talentsFor } from '../rules/talents';
import { BOONS } from '../rules/boons';
import { buildOf, firstName, MATES, type Mate } from './companions';
import { type Aid, rememberAid } from './aid';
import { SIGNATURES } from '../rules/signatures';

export { MATES, type Mate };
export type Standing = 'unmet' | 'along' | 'camp' | 'gone' | 'dead';
export type Heart = 'none' | 'spark' | 'together' | 'over';
export interface Bond { standing: Standing; regard: number; heart: Heart }

/** Everything the story remembers. Plain data, so a save is a copy of it. */
export interface Tale { ledger?: Ledger; aid?: Aid; pack?: Find[]; equipped?: Record<string, string>; letter?: CarriedLetter; teacher?: Mate; you: Build; bonds: Record<Mate, Bond>; flags: string[]; slain: string[]; /** Living people who died near the line since you got off it. */ aboard: number; silver: number; falls: number; /** The level of everyone with you, and what each of them learned on the way there. */ level: number; learned: Record<string, string[]>; finds: Record<string, string[]>; /** What you did that people will remember, oldest first. */ deeds: string[]; ending: string | null }

/** Companions who go with you at once. */
export const ALONG = 3;
const REGARD = { trusts: 3, devoted: 6, leaves: -4 };
const LIMIT = 10;
/** Empty seats when the story begins. One is yours, and the train runs through once the rest are taken. */
export const SEATS = 19;

export { buildOf, firstName, namesOf } from './companions';

export const newTale = (you: Build, letter?: CarriedLetter): Tale => ({
  ...(letter && { letter: { ...letter } }),
  you: structuredClone(you), bonds: Object.fromEntries(MATES.map((m) => [m, { standing: 'unmet', regard: 0, heart: 'none' }])) as Record<Mate, Bond>,
  flags: [], slain: [], aboard: 0, silver: 0, falls: 0, level: 1, learned: {}, finds: {}, deeds: [], ending: null,
});

/** Transient notices use the same find as the pack. The journal already holds its roll. */
export type Notice = string | { kind: 'battle'; text: string } | { kind: 'find'; item: Find; text: string };
const plain = (notice: Notice) => typeof notice === 'string' ? notice : notice.text;

/** Reads and changes a tale. Scripts run again from the start of a chapter when a save is resumed, so nothing here may roll dice or look at a clock. */
export class World {
  /** What just changed, in words, for the next line on screen to show. */
  private news: Notice[] = [];
  /** The last notices, including those reconstructed when a chapter resumes. */
  readonly recent: Notice[] = [];
  constructor(readonly tale: Tale) {}

  // ---- facts ----
  flag(id: string) { if (!this.has(id)) this.tale.flags.push(id); }
  unflag(id: string) { this.tale.flags = this.tale.flags.filter((f) => f !== id); }
  has(id: string) { return this.tale.flags.includes(id); }
  /** Whether this is the first time anyone asked. */
  once(id: string) { const first = !this.has(id); this.flag(id); return first; }
  did(deed: string) { this.tale.deeds.push(deed); }
  end(id: string) { this.tale.ending = id; }
  tell(news: Notice, mode?: 'narrated') {
    if (!mode) this.news.push(news);
    this.recent.push(news);
    if (this.recent.length > 3) this.recent.shift();
  }
  notices() { return this.news.splice(0); }
  hear(): string[] { return this.notices().map(plain); }

  // ---- you ----
  get you() { return this.tale.you; }
  /** Your given name, the way people use it. */
  get name() { return this.you.name.split(' ')[0]!; }
  is(what: string) { const { ancestry, cls, background, deity } = this.you; return [ancestry, cls, background, deity].includes(what); }
  knows(skill: string) { return trainedSkills(this.you).some((s) => s === skill); }
  /** The name of whoever here serves this god. */
  worships(deity: string): string | null { return this.party().find((b) => b.cls === 'cleric' && b.deity === deity)?.name ?? null; }

  // ---- money and finds ----
  earn(silver: number) { this.tale.silver += silver; this.tell(silver < 0 ? `You pay ${-silver} silver.` : `You gain ${silver} silver.`); }
  find(who: string, boon: string, name: string, mode?: 'narrated') {
    const held = (this.tale.finds[who] ??= []);
    if (held.includes(boon)) return;
    held.push(boon); this.tell(`${this.mates.map(buildOf).find((b) => b.id === who)?.name ?? 'You'}: ${name}.`, mode);
    if (this.tale.equipped?.[boon] === who) this.stow(boon);
  }

  private stow(id: string) {
    delete this.tale.equipped?.[id];
    if (this.tale.pack?.some(f => f.id === id)) this.tell(`${BOONS[id]!.name} returned to the pack.`);
  }

  private chest?: Find;
  private stash(item: Find) {
    const pack = this.tale.pack ??= [];
    if (pack.some(f => f.id === item.id)) return;
    pack.push(item);
    const stamp = item.stamp ? ' · ' + STAMPS[item.stamp].name : '';
    this.tell({ kind: 'find', item, text: `${BOONS[item.id]!.name}${stamp} · Equip in Pack` });
  }
  openChest(item = this.chest) {
    if (!item) return;
    this.chest = undefined;
    this.stash(item);
    const { name, text } = BOONS[item.id]!;
    return { name, text: item.stamp ? text + ' Stamp · ' + stampText(item.stamp) : text };
  }

  // ---- the dead ----
  /** Somebody with a name is dead. */
  bury(who: string) { if (!this.dead(who)) this.tale.slain.push(who); }
  dead(who: string) { return this.tale.slain.includes(who); }
  /** The living who just died take their seats. The count means nothing to you until somebody explains it. */
  board(people: number) {
    if (!people || this.full) return;
    this.tale.aboard = Math.min(SEATS - 1, this.tale.aboard + people);
    if (this.has('seats')) this.tell(!this.full ? `${this.seats} empty seats.` : this.has('own-seat') ? 'Every seat is taken but yours.' : 'One empty seat.');
  }
  get seats() { return SEATS - this.tale.aboard; }
  /** Nobody is standing but you. */
  get full() { return this.seats === 1; }
  /** Older journals recorded victories without a body count. Give those a single purse. */
  afterFight({ falls, defeated, yielded, loot, aid, caught, lifted = 0 }: Fought) {
    const tied = this.tale.aid;
    if (caught && !yielded && tied && this.guardedBy(tied.healer) && this.once('knot-held')) {
      this.did(`${firstName(tied.patient)} kept ${firstName(tied.healer)} standing. The red thread held.`);
    }
    if (aid && !yielded && !this.has('two-knots') && this.along(aid.healer) && this.along(aid.patient)) {
      this.tale.aid = rememberAid(this.tale.aid, aid);
    }
    const mark = (id: string) => loot?.stamps?.[id] ? { stamp: loot.stamps[id] } : {};
    this.chest = loot?.chest ? { id: loot.chest, ...mark(loot.chest), source: loot.scene === 'crypt' ? 'Crypt chest' : 'Thornwood chest' } : undefined;
    this.fell(falls);
    if (yielded || (defeated === 0 && !lifted)) return;
    const silver = (defeated === undefined ? 5 : 3 * defeated) + lifted;
    this.tale.silver += silver;
    const text = `Battle loot · +${silver} silver` + (lifted ? ` (${lifted} from Light Fingers)` : '');
    this.tell({ kind: 'battle', text });
    this.did([text, ...(loot?.drops ?? []).map(id => BOONS[id]!.name)].join(' · '));
    for (const id of loot?.drops ?? []) this.stash({ id, ...mark(id), source: 'Battle', ...(loot?.scene && { scene: loot.scene }) });
  }
  /** Going down and getting up again. */
  fell(times: number) { this.tale.falls += times; }

  // ---- companions ----
  bond(m: Mate) { return this.tale.bonds[m]; }
  along(m: Mate) { return this.bond(m).standing === 'along'; }
  /** Still one of yours, wherever they are. */
  ours(m: Mate) { return this.along(m) || this.bond(m).standing === 'camp'; }
  get mates() { return MATES.filter((m) => this.ours(m)); }
  get beside() { return MATES.filter((m) => this.along(m)); }
  party(): Build[] { return [this.you, ...this.beside.map(buildOf)].map((b) => this.grown(b)); }
  /** Somebody as they are by now. Whoever joined late has kept pace without you. */
  grown(b: Build): Build {
    const { level, learned } = this.tale, saved = learned[b.id] ?? [];
    const chosen: string[] = [], out: Build = { ...b, level: 1, learned: chosen };
    for (let i = 0; i + 1 < level; i++) {
      let id = saved[i];
      if (!id) {
        // A rider joining late gets default choices. Reserve any later explicit picks.
        const offers = talentsFor(out, this.finds(b));
        id = (offers.find(t => !saved.includes(t.id)) ?? offers[0])?.id;
      }
      if (id) chosen.push(id);
      out.level = i + 2;
    }
    return out;
  }
  private finds(b: Build) { return (this.tale.finds[b.id] ?? []).flatMap((x) => BOONS[x]!.teaches ?? []); }
  /** What somebody could learn next. */
  offers(b: Build) { return talentsFor(this.grown(b), this.finds(b)); }
  /** Everyone goes up a level. `picks` says who chose what. */
  grow(picks: Record<string, string>) {
    if (this.tale.level >= TOP_LEVEL) return;
    const heroes = [this.you, ...this.mates.map(buildOf)];
    for (const b of heroes) {
      const grown = this.grown(b);
      const next = picks[b.id] ?? talentsFor(grown, this.finds(b))[0]?.id ?? '';
      this.tale.learned[b.id] = [...grown.learned!, next];
    }
    this.tale.level++;
    // The journal may already contain assignments for finds earned later in the chapter.
    for (const b of heroes) {
      const shared = this.tale.pack?.filter(f => this.tale.equipped?.[f.id] === b.id);
      if (!shared?.length) continue;
      const { worn } = gear(this.tale, this.grown(b));
      for (const { id } of shared) if (!worn.includes(id)) this.stow(id);
    }
  }

  /** Somebody new, beside you if there's room. */
  join(m: Mate) { this.bond(m).standing = this.beside.length < ALONG ? 'along' : 'camp'; if (this.along(m)) this.tell(`${firstName(m)} joins you.`); }
  /** A lesson belongs to the friend keeping the fire. It ends when they rejoin or withdraw their trust. */
  get teacher() {
    const m = this.tale.teacher;
    return m && this.bond(m).standing === 'camp' && this.trusts(m) ? m : undefined;
  }
  muster(who: Mate[], teacher?: Mate) {
    for (const m of this.mates) this.bond(m).standing = who.slice(0, ALONG).includes(m) ? 'along' : 'camp';
    if (teacher && !this.along(teacher) && this.trusts(teacher)) this.tale.teacher = teacher;
    else delete this.tale.teacher;
  }
  part(m: Mate, how: 'gone' | 'dead') {
    if (this.teacher === m) delete this.tale.teacher;
    const b = this.bond(m);
    b.standing = how;
    if (b.heart !== 'none') b.heart = 'over';
    this.tell(`${firstName(m)} is ${how}.`);
    for (const [id, owner] of Object.entries(this.tale.equipped ?? {})) if (owner === m) this.stow(id);
  }

  /** A companion's opinion of you moves. Somebody you've only just met keeps it to themselves. */
  regard(m: Mate, by: number) {
    const b = this.bond(m);
    if (!by || b.standing === 'gone' || b.standing === 'dead') return;
    const was = this.tie(m);
    b.regard = Math.max(-LIMIT, Math.min(LIMIT, b.regard + by));
    if (this.tale.teacher === m && !this.trusts(m)) delete this.tale.teacher;
    if (!this.ours(m)) return;
    this.tell(`${firstName(m)} ${by > 0 ? 'approves' : 'disapproves'}${Math.abs(by) > 1 ? ' strongly' : ''}.`);
    const now = this.tie(m);
    if (by > 0 && now !== was) this.tell(now === 'devoted' ? `${firstName(m)} would do anything for you. ${SIGNATURES[m]!.name} is free.` : `${firstName(m)} trusts you, and will use ${SIGNATURES[m]!.name} in a fight.`);
  }
  /** Everyone beside you takes a view of what you just did. */
  judged(views: Partial<Record<Mate, number>>) { for (const m of this.beside) this.regard(m, views[m] ?? 0); }
  trusts(m: Mate) { return this.ours(m) && this.bond(m).regard >= REGARD.trusts; }
  devoted(m: Mate) { return this.ours(m) && this.bond(m).regard >= REGARD.devoted; }
  wearsKnot(id: string) {
    const a = this.tale.aid;
    return this.has('two-knots') && (a?.healer === id || a?.patient === id);
  }
  /** The companion still here to answer, even if the other has gone. */
  knotPartner(m: Mate, where?: 'along') {
    const a = this.tale.aid;
    if (!a || !this.has('two-knots')) return;
    const friend = a.patient === m ? a.healer : a.healer === m ? a.patient : undefined;
    if (friend && (where ? this.along(friend) : this.ours(friend))) return friend;
  }
  guardedBy(id: string) {
    const a = this.tale.aid;
    if (a && a.healer === id && this.has('two-knots') && this.along(a.healer) && this.along(a.patient)) return a.patient;
  }
  cookWith(id: string) {
    const cooks = recipeFor(this.tale)?.cooks;
    if (!cooks || !cooks.some(m => m === id) || !cooks.every(m => this.along(m))) return;
    return cooks.find(m => m !== id);
  }
  /** How somebody in the party stands with you, in a fight. */
  tie(id: string): Ties['bond'] { const m = MATES.find((x) => x === id); return m && (this.devoted(m) ? 'devoted' : this.trusts(m) ? 'trusting' : undefined); }
  fedUp(m: Mate) { return this.ours(m) && this.bond(m).regard <= REGARD.leaves; }

  // ---- hearts ----
  heart(m: Mate, to: Heart) { this.bond(m).heart = to; }
  get sweetheart(): Mate | null { return this.mates.find((m) => this.bond(m).heart === 'together') ?? null; }
  get sparks() { return this.mates.filter((m) => this.bond(m).heart === 'spark'); }
}
