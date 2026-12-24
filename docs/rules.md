# Rules coverage

Red Line follows Pathfinder Player Core, GM Core, Monster Core, and NPC Core. This page lists where it differs on purpose.

## Covered

Three actions and a reaction, the multiple attack penalty, four degrees of success, typed bonuses, cover, flanking, concealment, reach, difficult terrain, conditions, persistent damage, dying and recovery, Hero Points, shields, falling and hazards, spell attacks and saves, areas, focus spells, spellshaping, and XP budgets.

## Red Line actions

- **Courier.** A voluntary run in one move earns Momentum once per turn. Back Streets requires two squares for 1d6. Post Road requires three for 1d8. Spend the die on the next Strike that hits, pass it with Relay, or use Emergency Parcel if trained. A recipient cannot pass the die on again.
- **Protection.** Keep Watch costs an action. Spend a reaction to Strike a foe that closes on the person you chose, if the weapon can reach. The current attack penalty still applies. Guard Ally prepares a shield block for an adjacent ally. A single blow can only be blocked once.
- **Rescue.** Pull Clear moves a companion out of danger. First Aid can stabilize a dying friend. Healing can bring them back into the fight. Getting up still costs an action.
- **Last Train.** Solo riders stay on their feet until their first turn and can recover a casting after a win. Manual formations use legal party marks and leave the other side’s draws alone. A detour at Union Station offers a peaceful way past your doubles. Speak your name beside your own double for two actions. Three staff signatures unlock a different two-action finish beside the driver while a train is due.
- **Training.** A trusted friend at camp can lend one signature to the protagonist. It costs one action even if the teacher would use it for free. Only one lesson is active at a time.

## Simplified

| Rule | Here | Why |
| --- | --- | --- |
| Daily limits | Reset for each fight, except on the Last Train, where they come back at a rest | No calendar yet |
| Recovery | The story heals everyone after a fight | Same reason |
| Prepared spells | You choose what you cast, with no separate spellbook | One fewer list at level 1 |
| Hero Points | One a fight, plus one for each check passed in conversation, to a limit of three. On the Last Train, a stop where nobody goes down earns one each, and so do supplies. You spend one before the roll, to roll twice and keep the better. Spent on death, it leaves the hero at dying 0 | Stopping to ask after every failed roll would slow each fight down |
| Shoving | A shield will do in place of a free hand | A shield is made for it, and the starting fighter carries one |
| Pits and drops | A shoved creature makes a Reflex save. On a failure it takes the damage and climbs back to the edge, prone | Nobody has to spend a fight at the bottom of a hole |
| Morale | The last foe of three or more runs if it's level 1 or lower and has the sense to, except in a Hold out | The last few rounds were a formality |
| Leaders and holding out | Some fights end when a leader falls or a round count is reached | Same reason |
| Mercy in round one | Foes prefer a fresh target over a hurt hero who hasn't acted yet | Nobody should drop before their first turn |
| Twists on the line | Dead lamps, a wet floor (DC 15 Reflex or fall), spilled oil (the same, until it burns), loose wires (2d6 electricity to anyone shoved onto one, no save), or a busker (+1 to hit and damage for everyone) | Makes each stop play differently |
| What’s on the floor | Fire damage to somebody standing in oil, or a fire spell across it, lights it and any oil touching it. It burns for two rounds: 1d6 fire when it catches, when you step in, and when you end your turn there. Grease is oil. Electricity that hits somebody standing in water does half as much to everybody else in water within 15 feet | Gives the ground a part to play |
| Difficulty | Gentle and Merciless move every foe’s AC, saves, DCs, Perception, and accuracy by 1 and its Hit Points by a quarter. By the book changes nothing | The published weak and elite adjustments swing a level 1 fight too far |
| Levels | The story goes up to level 4, one level at each camp. The sandbox and the Last Train stay at level 1 | Three camps, three levels |
| Getting better | A new level adds Hit Points and proficiency, and one talent: a class talent at 2 and 4, a general feat at 3. Skill feats and later class features aren't there. From level 3 each hero's best skill is up by 2 more | One choice each, on a phone |
| Higher spells | A caster gets one more spell to cast each level, and from level 3 every spell rolls one more die. There are no rank 2 spells | Same list, less to read |
| Foes in the story | A foe gains 1 to its numbers, 2 damage, and a quarter of its Hit Points for each level the heroes have past the first | The fights are written once |
| House talents | Shared Light, Overflow, and Showstopper are original. Rallying Anthem is folded into Courageous Anthem | Casters had little to pick from |
| Signatures | Each companion has one original move, once a fight. It unlocks when they trust you, and is free once they're devoted (`src/rules/signatures.ts`) | Trust should matter before the last chapter |
| Ammunition | Not counted | Bookkeeping |
| Battle Medicine | Once per target per fight, not per day | Follows the daily limit rule |
| Creature diseases | No effect during a fight | They play out over days |

## Not in this build

- Levels above 4, and rank 2 spells
- The bard's Counter Performance, critical specialization effects, and the goblin's Goblin Scuttle
- Ancestries, classes, and feats beyond those in the builder

An option whose effect only matters outside a fight says "No effect in this version" in the builder. A test in `tests/rules/character.test.ts` fails if any other option isn't read by the engine.

## Changed names

Deities, places, and people are original. Some foes keep a published stat block under a new name, such as the Rush-Hour Dead, who use the Plague Zombie's numbers.
