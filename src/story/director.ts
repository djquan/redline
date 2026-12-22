import type { Creature } from '../rules/creature';
import type { Skill } from '../rules/core';
import type { Pt } from '../rules/grid';
import type { Goal } from '../rules/encounter';
import type { Cast } from '../rules/monster';
import type { Look } from '../rules/look';
import type { Hotspot } from '../game/explore';
import type { TimeOfDay } from '../world/scenes';

export type Foes = (string | Cast)[];
export interface Speaker { name: string; look?: Look }
export interface Choice { id: string; text: string; check?: { skill: Skill; dc: number } }
/** `passed` is set only when the choice called for a roll. */
export interface Chosen { id: string; passed?: boolean; by?: Creature }

/** What a chapter can do. The game supplies this, so chapters read like a script. */
export interface Director {
  scene(id: string, time?: TimeOfDay): Promise<void>;
  say(who: Speaker | null, ...lines: string[]): Promise<void>;
  choose(who: Speaker | null, line: string, choices: Choice[]): Promise<Chosen>;
  roam(spots: Hotspot[]): Promise<string>;
  /** Turns the camera to what the next line is about. `wide` above 1 pulls back to fit more in. */
  look(at: Pt, wide?: number): Promise<void>;
  /** Puts foes on the map before the talking starts. The next fight finds them there. */
  meet(foes: Foes): Promise<void>;
  fight(foes: Foes, goal?: Goal): Promise<void>;
  flag(id: string): void;
  has(id: string): boolean;
  /** The name of a cleric in the party who serves this god. */
  worships(deity: string): string | null;
}

export interface Chapter { id: string; title: string; place: string; play(d: Director): Promise<void> }
