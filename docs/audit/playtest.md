# Red Line · Playtest and improvement backlog

> **Historical backlog.** The observations and priorities below predate the [audit fixes](follow-up.md) and [later playtests](../playtest/README.md). The [player guide](../playing.md) describes the current controls and encounters.

[Original technical audit](README.md) · [Reproduce the measurements](#repeat-the-ride-sample) · [Test record](#test-record)

**Keep the writing, the transit map and the tactical previews. Put the next design effort into helping players read their first turn, trust their choices and prepare for the last stop.** The most striking contrast was on the small screen. Two complete tickets compare well at 344 pixels wide. Tapping one leads to a fight where the current hero’s name vanishes and a party member’s health runs off-screen.

| Choosing a ticket | Playing the resulting fight |
|---|---|
| [![Two Last Train choices with enemies and rewards](ticketsphone.png)](ticketsphone.png) | [![Pip's action symbols run into Hero Point and the rightmost HP readout is clipped](trainfight.png)](trainfight.png) |

## What happened in play

**A new story.** The strangers offered were Snikket, a goblin ranger, Dagna Coalhand, a dwarf wizard, and Bess Merrow, a halfling bard. The cards made HP and AC easy to compare. I had to infer what each would actually do. I picked Snikket. The notice that says WORK with PLEASE added in a different hand gives the tavern an immediate purpose. It takes three short advances to reach the room. Keep that pace.

**The Copper Kettle.** On the [narrow screen](roamphone.png), six conversation labels and their arrows stayed distinct. They all looked equally important. I chose the soldier drinking alone and asked about the chair. Maren’s answer about the shield, her joining and her approval made a small exchange feel consequential. I left and resumed on the same reply. Both notices were gone. “The story so far” covers people and deeds, but a returning player also needs the last exchange and a reminder of what they were doing. A separate assisted browser run reached an ending on Gentle and returned to the menu.

**Building a fight.** I changed the room, victory condition and rat count, inspected the party, then returned to find my setup reset. In the default Farragut fight Brannoch acted first. [His opening turn](fight.png) shows the three-action lesson, an initiative list, several spells, Hero Point, Delay, the action tabs and a movement hint. The Heal label is visible while its choices sit below the scroll boundary. The lesson explains movement well. It leaves the cleric’s most interesting choice unexplained. The existing odds, movement costs, reaction warnings and undo limit are worth keeping.

**Returning to a fight.** Save and leave produced a clear shortcut back into the encounter. Undoing a move and keeping a rolled attack final worked in the tested browser route. A separate keyboard check revealed a costly exception. E advanced the turn under the Leave dialog. Both forms of exit should feel as dependable as the shortcut.

**Last Train.** Lost property gives the run personality before the first battle. On Tonight’s train at Gallery Place I chose between The Copper Kettle with a vending machine and The Siding with a Transfer Slip. The enemies, goal and prize were visible together. The connection between the station and the two locations took more interpretation. In a separate final-turn replay, Ilyrene killed the Motorman and fell to his last strike. The game recorded the victory and skipped the ending. [The audit includes the exact save and steps](README.md#a1--a-mutual-knockout-skips-the-last-train-ending--chrome-and-rules).

**Co-op.** Two Chrome contexts exercised a friend suggesting a dialogue choice, the host choosing a different answer, sharing combat, handover on disconnect, rejoining and preserving the guest’s own story. These checks establish that the flows work under local conditions. They do not measure whether two people understand who is in control or how long they are willing to wait.

## Balance measurements

### Last Train

Each row began with 24 rides and the same four premades. Values are the number of original rides that cleared each stop. A loss ends the ride. Stop six offers one ticket.

| Ticket policy | 1 | 2 | 3 | 4 | 5 | 6 | Won among those reaching the finale | Mean finale rounds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Standard, always left | 24 | 24 | 24 | 24 | 24 | 22 | 22/24 | 4.3 |
| Standard, always right | 24 | 24 | 23 | 23 | 20 | 12 | 12/20 | 4.3 |
| Express, always left | 24 | 24 | 22 | 22 | 19 | 11 | 11/19 | 5.1 |

- **The final stop accounted for 18 of 27 losses.** On the standard left route, the party took zero damage in 41 of 120 earlier fights. Only 3 of 24 finales on that route ended without a hero going down. The fight is a clear climax. Check whether players can anticipate the danger before reducing its damage.
- **The harder ticket has a substantial opportunity cost.** Standard right lost ten more rides than standard left. Parties also faced different enemies, rooms and resources. The sample cannot isolate any one cause. Record pre-boss HP, spells, wounds, potions, finds actually used and damage from the train. Compare choosing a suitable recipient with the first eligible recipient used here.
- **Difficulty labels break down for small parties.** Across first-stop seeds 1–100, all 100 solo Low and all 100 solo Moderate tickets cost 20 XP. All 100 two-hero Low tickets rated Trivial under the game’s own calculation. Both labels agreed with the calculated tier in all three- and four-hero samples. These are budget comparisons, not proof that two enemy types play identically.
- **Express promises more than the generator guarantees.** [The labels](../../src/ui/line.ts) promise a step up at every stop and a find at every one. [The generator](../../src/game/run.ts) caps ordinary threat at Severe, so both tickets at stops three and five read Severe on Express. The terminus has a separate boss modifier. Describe the actual changes, and give equal-tier tickets a clear tactical distinction.

### Campaign

The repository’s [story reader](../../tests/rules/story.test.ts) reached all eight endings across 900 scripted readings. Two endings accounted for only 4 and 7 readings. That is a useful prompt to inspect how players discover those branches. It says little about actual player preference.

The existing 30-trial fight samples covered 19 story lineups. The simple walk-and-strike policy won 16/30 against Denise and the other passengers and 17/30 against the three Wardens. Gentle raised those results to 25/30 and 26/30. Prioritize observing those fights with new players. The policy bypasses much of the tactics available to a human. The tests also skip fights against former companions and use a fixed party for the four-hero comparison.

### Repeat the ride sample

Run from the repository root with dependencies installed. [rides.mjs](rides.mjs) uses the bundled project tooling and actual encounter code. It creates no player save.

```sh
mkdir -p test-results/audit
node_modules/.bin/rolldown docs/audit/rides.mjs --platform node --format esm --file test-results/audit/rides.mjs
node test-results/audit/rides.mjs
```

Each policy uses seeds 1–24, normal difficulty, the first four premades in roster order, placement RNG seeded with 10000 + ride seed, and combat seed 100 × ride seed + stops cleared. The game AI chooses turns and accepts reaction prompts. It takes the final interlude option, gives a find to the first eligible rider and tries one potion per rider below 60% HP between fights. The simulation uses the real maps, encounter timelines, carryover and rewards. The browser sorts starting positions by durability and draws its fight seed from the app RNG. These controlled comparisons are not exact recreations of daily browser rides or estimates of human win rates.

## Design backlog

The [audit](README.md) covers confirmed bugs and implementation checks. The improvements below are design proposals. Start with the first group after fixing lost progress and the ending. Each row includes a way to decide if the change helped.

### First session and moment-to-moment combat

| Order | Improvement | How to evaluate it |
|---|---|---|
| 1 | **Give each stranger one concrete play style.** Pair the class with a signature move from that actual build and a short example turn. Show which modes use the Party roster and which start with one protagonist. | Before selecting, a new player can explain what one hero does and who will come with them. |
| 2 | **Offer a short practice fight.** Reuse Sandbox with a small attainable encounter, a visible objective and one optional prompt for movement, one attack and one defensive choice. Keep the current quick start. | A first-time player completes a round without opening Settings or needing outside rules knowledge. |
| 3 | **Make the first lesson fit the actor.** For Brannoch, point to a useful two-action spell and show what the last diamond can buy. Explain the blue R in place. Allow individual lesson review. | Ask a player to predict actions remaining and whether a reaction is still available. Check the answer before they commit. |
| 4 | **Expose hidden spell options.** Group Heal by touch, range and area with cost and remaining uses. Add a visible scroll cue when the action list overflows. Keep the selected action visible after changing target. | From the 1280×800 opening turn and a cover display, find the ranged heal without scrolling the entire page or casting accidentally. |
| 5 | **Keep the objective visible during hazards.** The train warning currently replaces the leader objective. Show both, mark the driver’s upcoming portrait and flag exposed allies in the health row. Preserve the existing lane and path warnings. | With sound off, identify whom to stop, when the train arrives and which hero must move. |
| 6 | **Attach a useful alternative to poor attacks.** When the second-strike lesson appears, show the changed odds alongside one legal alternative such as Raise Shield, Step or Demoralize. Avoid an extra confirmation every turn. | Players can explain the penalty and find a better third action without being forced to pick it. |
| 7 | **Keep preview and commitment easy to distinguish.** On touch, retain target name, action cost, remaining actions, friendly fire and reaction risk beside the commit button. On narrow screens, prioritize the cost and highest-risk warning. | Preview an approach-and-strike, change targets, cancel and rotate. No resources are spent before commitment. |
| 8 | **Explain a fall and a recovery.** Show dying, wounded, next check and reachable rescuers together. Make dead and unconscious heroes visually distinct without relying on color. | A player can identify who can be healed, choose the rescue and predict the cost of standing. |

### Campaign, creator and repeat play

| Order | Improvement | How to evaluate it |
|---|---|---|
| 9 | **Add an optional reminder to Continue.** Show the last exchange, recent approval or recruitment and one current lead in The story so far. Rebuild it from the journal without awarding effects again. | Leave after the chair choice, reload and explain why Maren joined. The party and bond change exactly once. |
| 10 | **Distinguish an exit from a conversation.** Keep the tavern labels in character, subtly mark visited contacts and identify the choice that moves the group onward. | A player can find another recruit and leave intentionally without seeing future consequences. |
| 11 | **Show what a build change costs.** Keep personal details, compare old and new AC, main attack and lost abilities, and put a repair link next to an unusable feat. Keep the suggested kit and undo tools. | Switch class or gear and recover a working build without guessing which tab needs attention. |
| 12 | **Make Sandbox a repeatable practice space.** Keep the configured fight when visiting Party. Offer separate choices to replay the same starting positions and dice or reroll the encounter. | Repeat the same opening commands and see the same result. Reroll only when requested. |
| 13 | **Connect stations, destinations and rewards.** Give the route heading a short indication that each ticket leads to a different battlefield. Add a short reason for the recommended recipient and any hand or equipment requirement. | Before boarding, predict the objective and who can use the prize. After boarding, verify that the suggested hero can actually use it. |
| 14 | **Show the cost of the last stop before the next one.** Add a compact change summary to the existing seat cards for HP restored, wound changes, spent spells, potion owner and the clean-win bonus. | Players can explain what carried over and decide between a rest and a find without reconstructing the previous screen. |
| 15 | **Give a loss one concrete lesson.** Use the fight log to flag the decisive event, such as a guarded ally falling or two riders caught in the lane. At victory recognize healing, rescues and objective play alongside damage. | Verify the recap against the event stream after a reload. Ask a player what they would do differently on the next ride. |
| 16 | **Support discovery after an ending.** Highlight a remembered decision or person in the ending recap and offer a spoiler-light clue to a different route. Keep exact branch conditions hidden by default. | Someone starting a second story can name a different plan without reading a solution. |

### Small screens, accessibility and playing together

| Order | Improvement | How to evaluate it |
|---|---|---|
| 17 | **Make off-screen threats distinguishable.** Name the foe, show distance or turn order, and provide a quick return to the active hero after looking away. | At 344px with two edge arrows, inspect the intended enemy and return without spending an action. |
| 18 | **Offer text and motion controls.** Respect system preferences, keep an explicit compact or large-text choice, reduce camera travel and make timed chatter reviewable as text. | Check zoom, reduced motion and muted play in dialogue, reactions and combat. No required cue depends on animation, sound or color alone. |
| 19 | **Make turn ownership persistent.** Mark the owner of each portrait, show who can act now and explain when the host takes over. Keep the guest’s suggestion visible until the decision resolves. | Two people can hand off, reconnect and identify the next actor without a separate voice call. |
| 20 | **Show recovery options in context.** Distinguish reconnecting, a closed table and a full relay. Keep access to the guest’s personal story clear. Explain which save the host will resume. | Put one device to sleep mid-turn, restore it, then end the session. Both players can explain what was saved. |
| 21 | **Preserve playtest notes across modes.** [App.here](../../src/game/app.ts) checks a shared walk field, while [Sandbox exploration](../../src/game/app.ts) holds a local walk. Record the current venue, location and last relevant action explicitly. | Write notes in Sandbox exploration, story after reload and between train stops. Export and verify that each location and action match. |

## Next playtest

Give first-time players a fresh profile and returning players a save paused at the chair exchange or before the terminus. Watch the first attempt without coaching.

1. Choose someone, recruit a companion and leave the tavern. Record what players think the Party screen controls and whether they know which choice advances the story.
2. In a caster-led Sandbox fight, move, attack, heal and use the last action. Record time to first intentional action, accidental commitments, undo attempts and how players discover hidden actions.
3. Compare tickets with a wounded party, then play the final encounter. Ask players to predict carryover and the train’s next arrival. Record the cause of each down and whether the player anticipated it.
4. Repeat one turn on a physical cover screen and unfold during targeting. Then run a two-person handoff over separate connections. Look for loss of focus, obscured controls and confusion about ownership.

Prioritize changes that remove repeated misreads or accidental losses. Repeat the same scenarios after the fixes. Broaden the simulation to mixed routes, different party compositions and skilled reward choices before tuning enemy values.

## Test record

| Area | Result and scope |
|---|---|
| Build | `npm run build` passed type checking and production bundling with a chunk-size warning. |
| Rules | **655/655 tests passed in 22 files** with `npm test -- --maxWorkers=3 --testTimeout=120000 --hookTimeout=30000` and local listening allowed. The first sandboxed run hit relay permissions and timeouts. |
| Browser | **53 distinct tests passed out of 149 discovered.** Two runs were interrupted after 19 and 8 passing cases. A focused 26-case run finished. The remaining 96 cases have no result in this audit. Chrome used the GPU flags from `playwright.config.ts` against the production preview. |
| Browser coverage | 5 Back/navigation, 1 camp keyboard, 9 creator/party, 4 Last Train, 3 Sandbox, 3 save/undo, 2 story, 5 co-op and 21 touch tests. The touch cases included six phone/foldable viewports plus unfold, pinch and half-fold checks. |
| Separate exploratory checks | Real Chrome inputs through Playwright, including mouse, keys and emulated touch. Checked first visits, conversations, reload, two tabs, import, roster changes, ticket selection, combat and the final-turn fixture. Compared screenshots and save state at key decisions. |
| Balance | 72 AI rides, plus 800 first-stop tickets across four party sizes. The campaign samples came from the existing rules tests. |

**Limits.** This is a code and browser playtest by one reviewer. No external players participated. The [browser helper](../../tests/e2e/play.ts) accelerates animation, reduces detail and accepts reactions. The full assisted story route used Gentle. Separate exploratory sessions used the defaults. Some [Last Train tests](../../tests/e2e/line.spec.ts) weaken enemies to exercise navigation. The final-turn fixture and the balance simulation retained normal stats. No complete six-stop ride was played by hand. Physical devices, other browser engines, screen readers, audio quality, production network conditions and long-session performance remain unverified.
