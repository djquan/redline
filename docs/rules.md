# Rules coverage

Red Line follows Pathfinder Player Core, GM Core, Monster Core, and NPC Core. This page covers combat and the game’s house rules. For controls, your first fight and the seven practice drills, see [Playing Red Line](playing.md).

## Covered

Three actions and a reaction, the multiple attack penalty, four degrees of success, typed bonuses, cover, flanking, concealment, reach, difficult terrain, conditions, persistent damage, dying and recovery, Hero Points, shields, falling and hazards, spell attacks and saves, areas, focus spells, spellshaping, and XP budgets.

## Winning an encounter

The objective is next to the round counter. A named target can be selected to center the camera on them. The [encounter engine](../src/rules/encounter.ts) checks victory as the fight progresses, including reinforcements that have yet to arrive.

| Objective | How to finish |
| --- | --- |
| Defeat the opposition | Defeat the enemies or break their morale. Check for later waves. |
| Defeat a leader | Reduce the named target to zero HP. Remaining guards need no further attacks. |
| Hold out | Keep a hero in the fight through the required rounds or defeat the opposition earlier. If a protected character is named, they must survive. |
| Light the way | Use **Gear → Light signal** beside each gold lamp. Two green lights usually win. See the exceptions below. |
| Run the cable | Take the gold plug under **Gear** and connect it beside the blue socket. You can pass it between heroes. |
| Raise the gate | End two rounds with a conscious hero on any blue winch square. The rounds needn’t be consecutive. |
| Trolley | Spend two actions beside the trolley on **Gear → Push trolley**. One push per round, three pushes to cross. Rotate the crew to learn the brakes. |

You can also win these last four objectives by clearing the opposition. Select the objective or its **Find** button to locate the equipment.

- **Memory Works.** The first light reverses the belt. You need two green lights and two turns of the belt. End a round beside a blue record to save it.
- **Rolling Road.** Once per round, use **Skills → Throw ticket** on a ticket hound within 25 feet. The hound lights a lamp for you.
- **Nine Locks.** Both lights open the channel. Fin leads one ray out per round. Use **Skills → Free ray** beside another to speed things along.

Story victories award **three silver per defeated enemy**. The game counts opposing creatures at zero HP, excluding allies, survivors and enemies who retreat. Yielding a fight pays nothing. Replaying a chapter from a save restores the recorded result. For older journals that recorded a victory without a count, the game awards five silver. See [story rewards](../src/story/world.ts) and [fight results](../src/game/app.ts).

## Red Line actions

- **Crossfire.** Spend one action under Attack to call a visible enemy within 30 feet. Another hero gains a +1 circumstance bonus on the next Strike against that target, or +3 from the opposite side. The engine checks the angle when the attack happens. A miss spends the call. It also ends when the caller falls or their next turn starts.
- **Paired weapons.** Matching attacks share one button per attack type. Grukka can strike or throw with a hatchet and still use Twin Takedown. Weapons with different bonuses or reload requirements stay separate. Old saves can replay the original off-hand commands.
- **Courier.** A voluntary run in one move earns Momentum once per turn. Back Streets requires two squares for 1d6. Post Road requires three for 1d8. Spend the die on the next Strike that hits, pass it with Relay, or use Emergency Parcel if trained. A recipient cannot pass the die on again.
- **Protection.** Keep Watch costs an action. Spend a reaction to Strike a foe that closes on the person you chose, if the weapon can reach. The current attack penalty still applies. Guard Ally prepares a shield block for an adjacent ally. A single blow can only be blocked once.
- **Rescue.** Pull Clear moves a companion out of danger. First Aid can stabilize a dying friend. Healing can bring them back into the fight. Getting up still costs an action.
- **Last Train.** Solo riders stay on their feet until their first turn and can recover a casting after a win. Manual formations use legal party marks and leave the other side’s draws alone. A detour at Union Station offers a peaceful way past your doubles. Speak your name beside your own double for two actions. Three staff signatures unlock a different two-action finish beside the driver while a train is due.
- **Training.** A trusted friend at camp can lend one signature to the protagonist. It costs one action even if the teacher would use it for free. Only one lesson is active at a time.

## Last Train and story equipment

- **Recovery between stops.** After a win, riders recover half their missing HP rounded up and regain focus. A rider down at the finish gains another wound before any rest. A rest resets health, wounds and casting resources while preserving carried items and Hero Points. Supplies add a healing potion and a Hero Point per rider. A clean win can earn another Hero Point, up to three.
- **Passenger rewards.** Trade the opening find for a companion. At Gallery Place and Brookland, choose up to 5 HP or one Hero Point for each rider. At Union Station the passenger gives one rider a keepsake. On a return trip you can take a healing potion for each rider instead. The ticket still pays its own reward.
- **Lost property.** A pink tag identifies an owner. At Union Station, trading replaces that item on the same rider. Using an item in a teal dialogue choice lets you keep it. The album remembers finds after at least one cleared stop, including items traded away.
- **Signatures.** Two signatures open the crew locker at Fort Totten. Pick one of the offers. The locker favors items that complete a set. Three signatures let a hero give the card to the adjacent Motorman for two actions while a train is due.
- **Equipment sets.** Put two different pieces of a set on one hero. Personal keepsakes count. Each bonus applies once, even with more than two pieces.

| Set | Bonus |
| --- | --- |
| Night Watch | +1 Armor Class |
| Express Service | +5 feet of Speed and +1 to Reflex saves |
| House Call | Recover 2 extra HP whenever healed in combat |
| Line Crew | Strikes deal 1 extra electricity damage |
| Last Chance | The first critical failure on a save each fight becomes a failure |

### Actions from equipment and the map

- **Throw the switch.** Once per fight, a hero standing in the lit lane can spend two actions under Gear to divert a coming express. Choose the center of a three-row lane. Allies and enemies can both be hit. The train still arrives on the driver’s next turn.
- **Bell Street.** The Front Door Key grants **Gear → Open House** once per fight. The hero or an ally within 30 feet gains +2 status to AC and saves until the hero’s next turn. The Back Stair Key grants **Move → Out the Back**, up to 15 feet without provoking reactions once per fight. Floor hazards still apply.

See the [ride rules](../src/game/run.ts), [passenger conversations](../src/game/passengers.ts), [return trips](../src/game/returnTrips.ts), [equipment effects](../src/rules/boons.ts) and [set membership](../src/rules/sets.ts).

## Simplified

| Rule | Here | Why |
| --- | --- | --- |
| Daily limits | Reset for each fight, except on the Last Train, where they come back at a rest | No calendar yet |
| Recovery | The story heals everyone after a fight | Same reason |
| Prepared spells | You choose what you cast, with no separate spellbook | One fewer list at level 1 |
| Hero Points | One a fight, plus one for each check passed in conversation, to a limit of three. On the Last Train, a stop where nobody goes down earns one each, and so do supplies. You spend one before the roll, to roll twice and keep the better. Spent on death, it leaves the hero at dying 0 | Stopping to ask after every failed roll would slow each fight down |
| Shoving | A shield will do in place of a free hand | A shield is made for it, and the starting fighter carries one |
| Pits and drops | A shoved creature makes a Reflex save. On a failure it takes the damage and climbs back to the edge, prone | Nobody has to spend a fight at the bottom of a hole |
| Morale | Outside Hold out, a last foe of level 1 or lower can flee if there were at least three foes, no waves remain and at least two allies can act. Undead and mindless foes stay | The last few rounds were a formality |
| Leaders and holding out | Some fights end when a leader falls or a round count is reached | Same reason |
| Mercy in round one | Foes prefer a fresh target over a hurt hero who hasn't acted yet | Nobody should drop before their first turn |
| Twists on the line | Dead lamps, a wet floor (DC 15 Reflex or fall), spilled oil (the same, until it burns), loose wires (2d6 electricity to anyone shoved onto one, no save), or a busker (+1 to hit and damage for everyone) | Makes each stop play differently |
| What’s on the floor | Fire damage to somebody standing in oil, or a fire spell across it, lights it and any oil touching it. It burns for two rounds: 1d6 fire when it catches, when you step in, and when you end your turn there. Grease is oil. Electricity that hits somebody standing in water does half as much to everybody else in water within 15 feet | Gives the ground a part to play |
| Difficulty | Gentle and Merciless move every foe’s AC, saves, DCs, Perception, and accuracy by 1 and its Hit Points by a quarter. By the book changes nothing | The published weak and elite adjustments swing a level 1 fight too far |
| Levels | Story milestones bring the party to levels 4, 6, 8 and 10 by the ends of the four acts. Sandbox and the separate Last Train run use level 1 heroes | Negotiation and combat earn the same progress |
| Talents | Everyone gains a talent at each new level, including friends at camp. The best trained skill gets another +2 at level 3. Level 5 also gives each class a new action. From level 7 you can specialize in that action | One choice per hero at a time |
| Weapon dice | Two dice from level 5, three from level 9 | A favorite weapon stays useful |
| Higher spells | Casters gain a spell use each level. Spell rank rises at levels 3, 5, 7 and 9. Rolls that heighten add a die per rank above the spell’s starting rank. Casters get a rank 3 class spell and can learn a rank 5 spell | A small spell list with new tactical options |
| Foes in the story | Each level of enemy growth adds 1 to defenses and accuracy, 2 to Strike damage and a quarter of base HP. Some encounters adjust reinforcements, HP or growth for smaller parties | A lone hero still meets the people named in the story |
| House talents | Red Line adds [class actions and specialties](../src/rules/data/training.ts) and [talents](../src/rules/talents.ts). For example, Through Service gives an extra action in rounds two and three | Later choices can change how you plan a turn |
| Signatures | Each companion has one original move, once a fight. It unlocks when they trust you, and is free once they're devoted (`src/rules/signatures.ts`) | Trust should matter before the last chapter |
| Ammunition | Not counted | Bookkeeping |
| Battle Medicine | Once per target per fight, not per day | Follows the daily limit rule |
| Creature diseases | No effect during a fight | They play out over days |

## Not in this build

- Levels above 10 and spell ranks above 5
- The bard's Counter Performance, critical specialization effects, and the goblin's Goblin Scuttle
- Ancestries, classes, and feats beyond those in the builder

An option whose effect only matters outside a fight says "No effect in this version" in the builder. A test in `tests/rules/character.test.ts` fails if any other option isn't read by the engine.

## Changed names

Deities, places, and people are original. Some foes keep a published stat block under a new name, such as the Rush-Hour Dead, who use the Plague Zombie's numbers.
