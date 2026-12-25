# Red Line · Second playtest

> These measurements and test counts describe this session. See [changes since the playtest](README.md#after-the-second-playtest) and [current test commands](../../CONTRIBUTING.md#local-checks).

24 December 2026, 12:55–17:55 UTC. Work began after the first pass reached main at `ca27f5a`. The [run sheet](second.tsv) covers 16 campaigns, 18 matched Last Train rides and two follow-ups played with Playwright in Chrome. The [Studio B table](studio.tsv) records a separate set of 12,000 rules simulations.

## Three places to start

- **First story** — At the Siding, open [Your trunk](screens/bell-street.png) before going to bed. Pick a reason Bess once gave you a key. Come back the next night to find out why she might need your help. The third night decides who else gets a key. The front door protects an ally. The back stair lets you slip past a guard.
- **Returning hero** — Open Dead Letters, choose a delivered letter and bring it into a new story. At [Studio B](screens/studio.png), listen to the telephone and inspect the case. You can solve the caller’s problem, hold the microphone against Dead Air for three rounds or take the private line. The first person to answer each way signs the letter. A pair of signatures reveals [Lou’s after-hours note](screens/after-hours.png).
- **Short session** — Try *Both sides of the story* under Sandbox → Practice. Call Crossfire, then inspect the green squares on a teammate’s turn. The bonus depends on the angle at the instant of the Strike. On Last Train, [take a passenger](screens/passengers.png) instead of the opening find. At Fort Totten, try [throwing the switch](screens/switch.png) from the lit lane.

## What the runs changed

### The party should have a life outside the main plot

One pair of campaigns started with an empty profile. Urzha earned Hold the Door. Dagna Coalhand carried Urzha’s letter, took the private line and finished with the dean. Both names survived a reload. For the nine individual dispatches, each profile started with the corresponding letter already delivered. The last three campaigns also started with a signature on the other channel to check the paired notes.

Bell Street came from a gap in that loop. A new player could listen to six companions at camp before getting a chance to say who they used to be. The bakery gives all 13 backgrounds a memory. In Chrome, Serah paid the rent, Isolt sold the big table, and Wenna asked a friend for help. All three reached the tavern epilogue. The story also works if the player skips the second night or leaves the trunk shut.

### A good call has to be worth the lost action

Each row below uses the same route seed, passenger, difficulty and dialogue choices across three runs. The number is stops cleared out of six. These are automated play styles, with different actions and dice consumption. Six routes are too few to infer a general win rate.

| Seed | Passenger | Difficulty | Straight attacks | Frequent calls | Selective calls |
| ---: | --- | --- | ---: | ---: | ---: |
| 742 | Mae | Gentle | 6 | 5 | 6 |
| 1057 | Tomas | Gentle | 5 | 6 | 6 |
| 112 | Ida | Gentle | 6 | 6 | 6 |
| 384 | Ida | By the book | 2 | 2 | 5 |
| 82 | Mae | By the book | 4 | 4 | 4 |
| 1919 | Tomas | By the book | 6 | 5 | 5 |

The straight attack strategy also used basic spells, potions and Hero Points. The other two strategies used the switch and hot supper when available. Spending the last action on Crossfire whenever possible led to 109 calls and two wins. Requiring two attacks first and checking for a nearby ally led to 30 calls and three wins. All three wins were on Gentle. The lesson now points out the angle, and the map previews the bonus before movement. The general difficulty is unchanged.

On seed 384, Pip went down with the driver at 7 of 60 HP. A party that wants to try a different opening can now rehearse that stop in Sandbox with the original health, gear, positions, difficulty and seed. A rehearsal cannot award Express access or a second logbook entry. Repeat route in the logbook instead starts the journey over with the current party.

### Following up at Brookland

On seed 82 the party took the severe ticket at Brookland for a fourth signature three times and lost all three fights. The retirement card needs only three signatures. In a follow-up ride at 4× animation speed, the party used Close ranks, spent two potions between fights and took the moderate Two Rivers ticket at Brookland. They reached Fort Totten with the retirement card, beat the driver in combat, heard Mae’s last line and unlocked Express. Maren led with 133 damage and seven foes dropped.

In the second follow-up at 5× speed, only the ticket choice changed from the selective strategy. This got the party past Brookland. The driver still had 13 HP when Brannoch fell in round four, with six potions left across the party. Compare early potion use and formation independently before changing the driver’s health.

### Real-time checks

Campaigns ran at normal animation speed with automated dialogue and mouse input. The matched Last Train runs used 2.5× speed on Gentle and 1× on By the book. The logbook and opening choices were checked again after reload. The two consecutive campaigns on a fresh profile used the actual earned letter. The individual letter and route tests used prepared collection or ride history. These runs exercise continuity, tactics and navigation. Reading time and player interest in replaying remain open questions.

- A rat and a goblin survived a chapter transition on screen. Replacing a unit twice could leave a model behind, and nine waves increased the geometry count from 61 to 181. Latest arrival now wins, and removal frees actor-owned graphics. In the repeat test, every 50-wave check through wave 600 showed 46 geometries and 30 textures. Across 302 campaign samples after the fix, no orphaned actor was found.
- The high-detail browser visited Studio B, the ruin, Metro, the Siding, the crypt and the Mall 24 times each. No orphaned actors appeared. Studio B held at 93 geometries and 48 textures. The renderer reports resource counts. Total GPU memory was not measured.
- A folded phone had 38 pixels of exposed map between a combat log and a train preview. The action list now collapses while comparing lanes. A Step avoids reactions but can still reach fire or a train. The preview now warns for both hazards.
- The Studio B defense used the first one to four premade heroes at the encounter level. We ran 500 seeds per party size, difficulty and strategy, with the same simple and tactical policies used in the story balance tests. On By the book the simple four-hero party won 467 times. The solo hero won 356. The clue and private routes let players resolve the call without fighting.

## Verification

- The production build and 941 tests across 48 Vitest files passed.
- All 268 Chrome cases passed across runs. After fixing first-frame marker placement and remeasuring the signal after the action menu settled, the full run passed 267. The remaining test could change the replay before the previous write finished. It now acquires the same Web Lock before altering the fixture. All nine affected cases passed three times each, followed by all 28 save and rendering tests. A final 14-case run also passed with the standard Playwright configuration.
- To repeat the checks with the project’s GPU flags, run `npm run build`, `npm test -- --maxWorkers=3` and `npm run e2e -- --fully-parallel --workers=2`. The browser suite requires Chrome and access to the local preview and relay.

## What to watch next

Observe a first-time player at the first Siding and again at the microphone. Do they find the trunk and understand that they can leave the case unanswered? For a larger balance pass, vary formation, starting health, signatures and the decision to use potions before the train arrives. Test the smallest layout on physical foldable hardware as well as Chrome’s touch emulation.
