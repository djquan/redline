# Rules coverage

Red Line follows Pathfinder Player Core, GM Core, Monster Core, and NPC Core. This page lists where it differs on purpose.

## Covered

Three actions and a reaction, the multiple attack penalty, four degrees of success, typed bonuses, cover, flanking, concealment, reach, difficult terrain, conditions, persistent damage, dying and recovery, shields, spell attacks and saves, areas, focus spells, spellshaping, and XP budgets.

## Simplified

| Rule | Here | Why |
| --- | --- | --- |
| Daily limits | Reset for each fight | No rests or calendar yet |
| Recovery | The story heals everyone after a fight | Same reason |
| Prepared spells | You choose what you cast, with no separate spellbook | One fewer list at level 1 |
| Ammunition | Not counted | Bookkeeping |
| Battle Medicine | Once per target per fight, not per day | Follows the daily limit rule |
| Creature diseases | No effect during a fight | They play out over days |

## Not in this build

- Levels above 1
- Hero Points
- The bard's Counter Performance, critical specialization effects, and the goblin's Goblin Scuttle
- Ancestries, classes, and feats beyond those in the builder

An option whose effect only matters outside a fight says "No effect in this version" in the builder. A test in `tests/rules/character.test.ts` fails if any other option isn't read by the engine.

## Changed names

Deities, places, and people are original. Some foes keep a published stat block under a new name, such as the Rush-Hour Dead, who use the Plague Zombie's numbers.
