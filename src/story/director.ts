import type { Creature } from '../rules/creature';
import type { Skill } from '../rules/core';
import type { Look } from '../rules/look';
import type { Hotspot } from '../game/explore';
import type { TimeOfDay } from '../world/scenes';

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
  fight(foes: string[]): Promise<void>;
  flag(id: string): void;
  has(id: string): boolean;
}

export interface Chapter { id: string; title: string; place: string; play(d: Director): Promise<void> }
