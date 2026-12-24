import type { Fare } from '../rules/meter';
import type { Twist } from '../rules/twists';
import type { Creature } from '../rules/creature';
import type { Skill } from '../rules/core';
import type { Pt } from '../rules/grid';
import type { Goal } from '../rules/encounter';
import type { Cast } from '../rules/monster';
import type { Look } from '../rules/look';
import type { Hotspot } from '../game/explore';
import type { TimeOfDay } from '../world/scenes';
import type { Mate, World } from './world';

export interface Muster { who: Mate[]; teacher?: Mate }
export interface Speaker { name: string; look?: Look }
export interface Prompt extends Speaker { meter?: Fare }
/** `flirt` and `blood` are marked on screen, so nobody starts a romance or a killing by accident. */
export type Tone = 'flirt' | 'blood';
export interface Choice { id: string; text: string; coin?: number; check?: { skill: Skill; dc: number }; tone?: Tone; /** Why this one is on offer at all, such as your background or a friend. */ why?: string }
/** `passed` is set only when the choice called for a roll. */
export interface Chosen { id: string; passed?: boolean; by?: Creature }
/** How a won fight went. `falls` counts the times the party lost first, `fallen` names everyone with a name who died, on either side, and `living` counts everyone who died and was alive to begin with, not counting beasts. */
export interface Fought { falls: number; fallen: string[]; living: number; /** Hostiles reduced to zero HP. Absent in older journals. */ defeated?: number; /** Accepted defeat and let the other side leave. */ yielded?: true }

/** Somebody who is only standing there. */
export interface Bystander { look: Look; at: Pt; facing: Pt }

/** What a chapter can do. The game supplies this, so chapters read like a script. */
export interface Director {
  /** `alone` leaves the companions to be placed by hand, for camp. */
  scene(id: string, time?: TimeOfDay, alone?: boolean): Promise<void>;
  say(who: Speaker | null, ...lines: string[]): Promise<void>;
  choose(who: Prompt | null, line: string, choices: Choice[]): Promise<Chosen>;
  roam(spots: Hotspot[]): Promise<string>;
  /** Turns the camera to what the next line is about. `wide` above 1 pulls back to fit more in. */
  look(at: Pt, wide?: number): Promise<void>;
  /** Puts foes on the map before the talking starts. The next fight finds them there. */
  meet(foes: Cast[]): Promise<void>;
  /** Fills in the crowd. They leave when a fight starts. */
  crowd(people: Bystander[]): Promise<void>;
  /** The cast is written for four heroes and shrinks to fit fewer. */
  fight(foes: Cast[], goal?: Goal, twist?: Twist, defeat?: 'let-go'): Promise<Fought>;
  /** Brings the people on the map in line with who is in the party now. */
  gather(): Promise<void>;
  /** Everyone is about to go up a level. The player picks what they learn, by who. */
  grow(): Promise<Record<string, string>>;
  /** The player picks who comes along. */
  muster(): Promise<Muster>;
}

export interface Chapter { id: string; title: string; place: string; lead?(w: World): string; play(d: Director, w: World): Promise<void> }
