# Red Line playtest archive

The measurements, screenshots and test counts below describe the builds used in each session. For current instructions, see [Playing Red Line](../playing.md) and [local checks](../../CONTRIBUTING.md#local-checks).

| Session | What it covers |
| --- | --- |
| [Original audit](../audit/README.md) and [follow-up](../audit/follow-up.md) | Save recovery, encounter outcomes, controls and regression tests |
| [First playtest](#first-playtest) | The Night Window, formation balance, performance, teaching combat and co-op |
| [Second playtest](second.md) | Bell Street, Below the Dial, passengers, Crossfire, the express switch and practice rematches |
| [Continuity and replayability](continuity.md) | Visible speakers, campaign choices, returning passengers, equipment and the last stop |
| [Seven journeys and the night shift](roadmap.md) | Story and ending spoilers, companion meals, lost property, the ferry, encounter cues, night jobs and returning to a save |
| [Four acts on Normal](four-acts.md) | 288 campaign simulations, the platform, Grandfather, the Receiver and follow-through on the phone |

## After the second playtest

The opening encounters changed after player feedback. The [foldable browser checks](../../tests/e2e/touch.spec.ts) cover each of these cases.

- Changing direction while exploring lets companions who have already arrived return to idle.
- Story fights show silver earned from defeated enemies. The chest at Thornwood opens once and awards Express Boots. Reloading preserves the open lid and the reward.
- The crypt introduces Osric Vell before combat. Selecting **Defeat the Conductor** locates him and the tutorial spells out the victory condition.
- Grukka’s identical hatchets now share one melee and one thrown attack button. Twin Takedown remains separate.
- The multiplayer setup explains who can join and what the relay shares. The credits link opens the bundled notices with the authors’ names in UTF-8.

## First playtest

24 December 2026, 04:27–09:27 UTC. This pass started from the [audit fixes](../audit/follow-up.md). The [playtest log](checks.tsv) records the reason for each change, the experiment and the result, including failed attempts. The [original plan](plan.md) is here too.

## Where to start

- **For a short game**, choose Sandbox → Practice. Each of the six Night School fights in this session had a fixed opening, an optional star and a different way to win it. A [seventh drill](../playing.md#practice) now teaches Crossfire. You can revisit the instructions from Leave and retry with the same dice. The [report card](screens/school.png) remembers the hardest level you won and the hardest level you earned a star on, even if they differ.
- **For a story**, create a Courier. Run at least two squares on Back Streets or three on Post Road. Spend Momentum on a hit, pass it to a friend or deliver emergency supplies. Talk to people at the Siding. [A trusted friend waiting there](screens/camp.png) can lend you one signature move. The taxi also has a game for people with no money.
- **For a tactical run**, board Last Train. Compare the two tickets, set a [marching order](screens/formation.png) and look for signatures. At Union Station, consider a third ticket. The [other train](screens/zero.png) has your party on it too.

## What changed because of play

**The party matters after it splits up.** In an early run a solo cleric lost eleven duels against former allies. A lost fight can now end with a parting instead of a compulsory rematch. A teacher at camp gets a farewell, a place in the journal and a move that follows you into battle. I played through the last camp and finale once per teacher, used the move, reloaded the turn and verified it stayed spent. All six parties made it to Hold the Door.

**Mail has consequences.** Investigate the missing minute at the Night Window, decide what it's worth, and see who is waiting at Eckington Yard. You can talk, light the signals or fight. A choice in [the last car](screens/carriage.png) connects the investigation to a ninth ending. Dead Letters remembers the first hero to reach each ending and offers optional clues for the other routes. [The new letter](screens/letter.png) contains spoilers. All nine endings were reached in Chrome across the playtest builds.

**A turn should be understandable before you commit.** [The touch preview](screens/forecast.png) gives the full cost of walking up and striking, the remaining actions and the danger along the way. Cancelling spends nothing. The [enlarged map](screens/enlarged.png) stays clear of the controls even [after rotating](screens/rotated.png). Rescue options include Pull Clear, Guard Ally, First Aid and Keep Watch. A defeat now names the person who fell, the round and the cause when the game observed the fall. A recovery receipt distinguishes spells, potions and health spent from what came back.

**The other player needs a reliable seat.** [A guest at Farragut North](screens/guest.png) sees who controls each hero. Guests keep their seats when someone else goes away and wait for the host if the host loses contact. In two complete shared stories after adding lessons, the hosts and guests both saw Fizzwick's move in combat. Both pairs reached No Return Address, earned the same ending and left the guest's campaign slot empty. Separate tests cover a guest who already has a story.

## Balance

One run with little use of Gear lost to the driver 22 times. I kept the danger in the express lane and added another way to resolve the fight. Three signatures can get the driver to retire. You still have to reach him and give him the card while the express is due.

- **Solo travel.** A single fare protects the first turn and can recover one casting after a win. In two matched batches of 19,200 rides, losses before the first action dropped from 270 to zero. On the rest route, Ilyrene reached the last stop in 1,230 of 1,600 rides, up from 1,038.
- **Eckington Yard.** Attacking the night shift was so punishing that taking the obvious fight felt like a mistake. Reducing the sorters' health took the attack policy from 6.3% to 62.7% wins on By the book. Going for the lamps still won 99.7%. Each policy played 1,000 seeds per build.
- **Night School.** The original fire lesson pitted a lone caster against a captain who resisted the fire and started away from it. Captain Wick now stands in the spill and everyone has a match. On the first pass for stars the starting party earned 6 on Gentle, 5 on By the book and 5 on Merciless. Both misses took two rounds to clear the taproom. Brannoch casting Runic Weapon on Maren, Maren using Sudden Charge, then Ilyrene spending all three actions on Force Barrage cleared it in one. The next two sets earned all 12 stars, including the six on Merciless. Both report cards survived a reload.

### Does formation matter?

Wins out of 1,700 fights per cell. Each seed used the same generated leader, rotating premade companions, 75% starting HP, harder regular ticket at stops two to five and combat dice. The last column reverses the order of the close formation.

| Riders | Difficulty | Automatic | Close ranks | Spread out | Reversed |
| ---: | --- | ---: | ---: | ---: | ---: |
| 4 | By the book | 1,605 | 1,618 | 1,597 | 1,607 |
| 4 | Merciless | 1,414 | 1,472 | 1,428 | 1,443 |
| 2 | By the book | 1,488 | 1,498 | 1,471 | 1,490 |
| 2 | Merciless | 1,267 | 1,276 | 1,237 | 1,290 |

On the four-person runs, all 6,800 starting positions in close ranks had a neighbor within reach. Automatic gave 4,416 and spread gave none. Close helps a party that heals and guards its neighbors. Spread makes it easier to avoid catching friends in an area attack. Automatic remains the default. The simulation used the game's AI. Human players may exploit spacing differently.

## Performance

Three 300-frame sweeps on each of the 15 maps common to the two measured builds, using the mean of the per-scene medians. Platform Zero came later. The camera test used three 240-frame sweeps in a 14-character fight.

| Measurement | Before | After |
| --- | ---: | ---: |
| Draw calls per frame, 1280×820 high | 144.3 | 100.9 |
| Draw calls per frame, 412×570 low | 52.4 | 38.6 |
| Eckington Yard draw calls, desktop | 572 | 112 |
| Style recalculations during a pan, desktop | 5,716 | 240 |
| Style recalculations during a pan, cover | 5,770 | 240 |
| Frames drawn behind the opaque Sandbox during 8.5 seconds | 255 | 0 |

The median frame interval stayed at 16.7 ms. Grouping static geometry reduced draw calls. More detailed scenery increased triangle counts and added about 3 ms to average scene loading. The enclosed Last Car went from 55 to 123 desktop calls. The Night Window used more scripting time on the cover display. These are local Chrome results. They do not establish battery savings or frame rates on a physical phone.

## Verification and open questions

- **863 tests in 44 files** passed across rules, persistence, replay, simulation and the local relay. **241 Chrome tests** passed together after the last layout adjustment, including 117 [touch checks](../../tests/e2e/touch.spec.ts). The full runs used two workers and a local Vite preview. All 117 touch, 14 co-op and 27 story checks passed again against the production files in `dist`. The original [18 audit findings](../audit/follow-up.md) have their own regression index.
- **Eight final rides** used one to three maps per decision, different lineups and formations, and six viewport sizes. All 45 plans agreed with the opening positions. Six crews retired the driver. A four-person party fell to a Skeletal Champion at the bridge on Gentle. A three-person party fell to one in the Overlap on By the book. All eight rides left a logbook entry and no active run after reload. Both pairs that lost on the previous pass made it to the terminus this time.
- **One loss replayed.** On the 24 December daily ticket, Grukka, Fizzwick, Pip and Maren lost at Tollgate Bridge in close ranks with Grukka leading. I replayed the same route twice. Both crews reached the bridge with identical health and supplies. Spreading out with Grukka in front worked. Staying close and swapping Pip into the lead also worked. Both retired the driver. These two wins show the fight has alternatives, but they are too small a sample to rank the two plans.
- **Playtest limits.** The browser sessions used real controls, seeded choices and disposable profiles. The longer runs used normal playback speed. Automated play can test reachability and consequences. It cannot tell us whether a new player understands a clue or likes the ending. No outside players, physical foldables, mobile battery measurements or remote networks were involved.

### Next playtests

1. Give a new player the Night Window without a walkthrough. Watch whether they connect the tin, phone and missing minute to the offer in the last car before opening a clue in Dead Letters.
2. Have one group try to win at the yard without drawing a weapon. Time how long it takes to find the first lamp. If they kill the entire shift before noticing the objective, revisit the first camera position.
3. Review bridge losses with low-level parties. Two losses to a Skeletal Champion in one set warrant another look at equipment and tactics before changing its stats.
4. Put the enlarged map, casting preview and corner arrows on a physical foldable with a hinge and browser controls visible. Try returning to a saved turn after the OS suspends the tab.
5. Run co-op over a mobile connection. Interrupt the host during a reaction and during a chapter transition. Compare each guest's seat and each player's journal when the host returns.
6. Profile the moving carriage and the Night Window on a low-power GPU. The extra detail cost draw calls in the carriage and script time at the window. Keep the camera, quality and playback speed fixed when comparing changes.

## Reproduce

Run the [rules tests](../../tests/rules), then the [browser suite](../../tests/e2e) with the GPU flags in the project's Playwright configuration. The co-op checks need the real local relay. These examples also build and run the smaller headless simulations.

```sh
npm run build
npm test -- --maxWorkers=3
npm run e2e -- --fully-parallel --workers=2
mkdir -p test-results/sim
node_modules/.bin/rolldown docs/playtest/formations.mjs --platform node -f esm -o test-results/sim/formations.mjs
node test-results/sim/formations.mjs 1700 45131
node_modules/.bin/rolldown docs/playtest/routes.mjs --platform node -f esm -o test-results/sim/routes.mjs
node test-results/sim/routes.mjs 1 600 > test-results/sim/rides.jsonl
node docs/playtest/summarize.mjs test-results/sim/rides.jsonl
node test-results/sim/routes.mjs solo 1600 6,7 > test-results/sim/solo.jsonl
node docs/playtest/solo.mjs test-results/sim/solo.jsonl
```

The scripts use the current rules. Before-and-after figures describe the builds at the time of measurement. The solo comparison varies only the driver's HP among riders who got that far.
