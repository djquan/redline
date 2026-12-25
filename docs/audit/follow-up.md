# Red Line · Audit follow-up

> This records the fixes and checks at the end of the original review. Continue to the [playtest archive](../playtest/README.md) for later work or the [contributor guide](../../CONTRIBUTING.md#local-checks) to run the current checks.

The [original audit](README.md) describes revision `864b29c`. Its reproduction steps and screenshots are historical. The highest priority was keeping progress safe and making a completed run finish every time. The [design backlog](playtest.md#design-backlog) remains a list of proposals. This page records the changes that were made.

## What changed

Each row points to a test that exercises the change. Browser tests run the game in Chrome, including its renderer.

| Audit | Result | Regression coverage |
|---|---|---|
| A1 | A mutual knockout has its own ending. The rider who picks up the cap must be standing. The logbook still counts everybody. The last fight and its result are saved together. | [Final click, unlock, menu and reload](../../tests/e2e/line.spec.ts), [ending decision](../../tests/rules/run.test.ts) |
| A2 | Saving compares the stored revision with the one the tab read. A stale tab can download its work or reload the newer save. Web Locks serialize the check and write where available. | [Two tabs and a speed change](../../tests/e2e/saves.spec.ts) |
| A3 | Import checks the complete file and replays saved decisions before replacement. It previews progress, offers a download, asks for confirmation and backs up the previous save. Local recovery remains tolerant. | [Malformed and legacy files](../../tests/rules/saved.test.ts), [cancel and confirm](../../tests/e2e/touch.spec.ts) |
| A4 | Leave and the note pad are modal. Back and Escape close the top dialog and restore focus. Covered combat controls cannot spend a turn. | [Keyboard, focus, history and drafts](../../tests/e2e/hud.spec.ts) |
| A5 | Replays check legal decisions, prompts, targets, consumption and dice state. New saves record a checkpoint per decision. Mismatches restart the affected encounter with an explanation when resuming locally. Changed scenes or opponents invalidate stale story fights. | [Replay and chapter reconstruction](../../tests/rules/timeline.test.ts), [resume and undo](../../tests/e2e/saves.spec.ts) |
| A6 | Named and unnamed foes receive their own scaled stats, including duplicate monsters. | [Spawn overrides](../../tests/rules/talents.test.ts) |
| A7 | Creation and switching weapons agree on free hands, including bucklers and two-handed weapons. | [Round-trip gear swaps](../../tests/rules/turns.test.ts) |
| A8 | Unattainable rolls are disabled, and tickets show the actual encounter rating. Low budgets for one and two heroes are 15 and 30 XP. | [Budgets](../../tests/rules/core.test.ts), [ticket generation](../../tests/rules/run.test.ts), [solo controls](../../tests/e2e/touch.spec.ts) |
| A9 | The title accommodates laptop heights and extra resume options. | [Laptop viewports](../../tests/e2e/hud.spec.ts) |
| A10 | The narrow layout keeps the active name, action diamonds, reaction, Hero Point and all four HP values separate. Off-screen targets no longer share a tap area. | [Resize, zoom and touch](../../tests/e2e/touch.spec.ts), [action overflow](../../tests/e2e/hud.spec.ts) |
| A11 | Storage failures surface immediately. The player can retry or export. A failed note write preserves prior snapshots and the current draft. | [Real quota pressure](../../tests/e2e/notes.spec.ts), [save recovery](../../tests/e2e/touch.spec.ts) |
| A12 | Sandbox keeps the draft through Party and recalculates the budget. | [Party round trip](../../tests/e2e/touch.spec.ts) |
| A13 | Reselecting an option preserves typed names and gear. Forget has an undo. | [Creator and roster](../../tests/e2e/touch.spec.ts) |
| A14 | Battle Medicine excludes dead allies. Kit recommendations account for usable hands and backups. Brannoch can stow his gear, and obsolete unusable rewards can be skipped. | [Treatment and kit eligibility](../../tests/rules/turns.test.ts), [actual actions](../../tests/e2e/touch.spec.ts) |
| A15 | Healing, damage and falls carry their source. A potion, reaction or environmental hazard no longer borrows credit from the last attack. | [Event attribution](../../tests/rules/combat.test.ts) |
| A16 | Delay needs somebody still to act. A returning actor cannot delay again or refresh start-of-turn benefits. | [Turn order](../../tests/rules/turns.test.ts), [real controls](../../tests/e2e/delay.spec.ts) |
| A17 | Initiative and log controls have keyboard semantics, explicit states and distinct names. Keyboard users can select destinations, inspect opponents and end turns. | [Keyboard and accessible names](../../tests/e2e/hud.spec.ts), [touch controls](../../tests/e2e/touch.spec.ts) |
| A18 | Combat speech has a separate seeded stream. Reconstruction advances it silently. Presentation no longer consumes ambient randomness during battle. | [Repeatable speech](../../tests/rules/barks.test.ts), [import and randomness checks](../../tests/rules/architecture.test.ts) |

## Playing the changes

- [The 344 × 882 opening turn](phone-after.png) shows Brannoch, all four health bars and the new lesson. A caster learns the cost of a spell actually on the bar and what the last action buys. The reaction is explained separately. [Lesson checks](../../tests/rules/lessons.test.ts)
- [The new stop report](recovery-after.png) shows each rider's HP after recovery, HP gained and remaining wounds. Pip finished this stop at 12 HP and recovered to 14/16. The next screen agreed. The train warning also leaves the objective visible and marks riders in its path.
- The stranger selection describes playing styles. The recap recalls the previous choice and reply. Notes distinguish the platform from a Sandbox walk.

### Last Train

The two completed browser runs used the four premades, Normal difficulty, automatic reactions, accelerated animation and the left ticket. The test driver used the actual action controls. No enemy stats were changed. The seed 7 run won the first five fights in 2, 2, 3, 2 and 2 rounds, lost at Fort Totten with the Motorman at 10/60 HP and returned to the menu. A second run with seed 19 used potions more aggressively between stops. All four heroes entered Fort Totten at full HP, but the Motorman won with 39/60 HP. Different combat seeds prevent a direct comparison of the potion strategies. The separate [mutual knockout fixture](motorman-before.json) covers the rare final-turn win that used to throw `Reduce of empty array with no initial value`.

Both runs led to another change. A defeat now counts the healing potions left in the party's inventory and explains how to use them on an adjacent ally. A separate [rules regression](../../tests/rules/outcome.test.ts) caught a crash between waves when the result screen tried to name a surviving enemy and none was on the board. A [Sandbox loss](../../tests/e2e/sandbox.spec.ts) checks the advice on screen.

The [repeatable simulation](rides.mjs) uses a different decision policy from the browser. Each group started 24 rides. These are counts of simulated parties, not estimates of player win rates.

| Policy | Reached finale | Won | Mean finale rounds | Wins before changes |
|---|---:|---:|---:|---:|
| Standard, left | 24 | 22 | 4.3 | 22 |
| Standard, right | 20 | 12 | 4.4 | 12 |
| Express, left | 20 | 11 | 4.8 | 11 |

All 800 opening tickets sampled across party sizes matched their XP rating. The final fight still accounted for 19 of 27 losses. I kept the boss stats and rewards intact. In a human playtest, watch whether players understand the warning early enough to move and whether they feel the harder ticket's reward paid for their wounds.

## Engineering checks and limits

- The relay now distinguishes a full room from an unavailable or closed one. [Relay tests](../../tests/rules/relay.test.ts) exercise message validation. [Multiplayer tests](../../tests/e2e/together.spec.ts) cover reconnecting and filling a real local room. The relay still has a 4 MiB limit.
- Failed model loads can be retried. A lost WebGL context offers a download, a reload and a simple-graphics option. The [touch suite](../../tests/e2e/touch.spec.ts) triggers real context loss. The portrait cache retains up to 96 entries. In one Chrome run with garbage collection at 25-roll intervals, JS heap was 10.3 MB initially, 12.6 MB after 100 rerolls and 13.0 MB after 150. These measurements exclude GPU memory.
- Three.js built to 680 kB and the game to 596 kB, about 378 kB gzip combined. The Three.js filename stayed unchanged on a subsequent game-only build. In three fresh Chrome contexts at 390 × 660, the median time from navigation to opening Party was 2.58 s before splitting and 1.94 s afterward. Local tests were running concurrently, so this small sample cannot establish a speedup.
- Browser checks used Chrome with GPU flags and emulated screen sizes. Physical foldables, external screen readers and live human co-op remain unverified. Browsers without Web Locks use the revision comparison alone, so precisely simultaneous writes there are a residual risk.

## Verification

The final test inventories list 707 Vitest cases across 26 files and 174 Playwright cases across 12 files. All have passing results across the full runs and targeted reruns. The broad runs started before the last changes. The updated lesson failed against the earlier preview, then passed in Chrome after a rebuild. The [verification log](verification.tsv) records the batches and what changed.

To repeat locally, run `npm run build`, `npm test` and `npm run e2e`. Keep the GPU flags from `playwright.config.ts`. The tests use disposable profiles. To replay A1 by hand, use a fresh profile, load the [fixture](motorman-before.json) through Settings, confirm Replace save and follow the [original steps](README.md#a1--a-mutual-knockout-skips-the-last-train-ending--chrome-and-rules).
