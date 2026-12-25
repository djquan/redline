# Continuity and replayability

25 December 2026. These observations come from scripted games in Chrome on successive local builds. They include story spoilers. See [Playing Red Line](../playing.md) for the controls.

## Following the story

Twelve complete campaigns on Gentle reached eight of the nine endings. The scripts recorded 4,523 screens, including choices, fights, exploration and reloads. A separate check started at Doors Closing and played **One in, one out** with each of the six companions.

| Where to look | What should carry through |
| --- | --- |
| Thornwood and the crypt | Open each chest and reload. The lid stays open. The pack records the source of the find. Drawer W at the Night Window matches the torn slip from the crypt. |
| Farragut North | Take the collar from the bench. Follow Denise to the gate. Select her objective after a reload. On the return trip, give the collar back and check the reward in the pack. |
| The Siding | Give Bess an answer. Read the key before and after the next letter. Check the shop sign in the epilogue. |
| Studio B | Take the same ending letter into two different campaigns. Answer on air in one and in private in the other. Reopen the original envelope to see both names. |
| Lecture Hall B | Find the passenger in the blackboard opening. Learn her name and bring Ilyrene into the last car. |
| Doors Closing | Let a companion take the seat. Check who steps off, wait for the train to leave, reload and look for the empty tracks. |

In the fifth campaign, all 184 recorded in-person dialogue screens with portraits had a speaker label clear of the interface. This checks a label’s position. It cannot establish whether a new player understands who is speaking. The [touch tests](../../tests/e2e/touch.spec.ts) also check scene objects, characters and screen positions.

## Last Train

The script played 67 rides and 354 fights. Some departures were selected for particular items or story branches. Some runs deliberately avoided detours. All three groups used the same simple combat decisions, which can leave healing potions unused.

| Service | Difficulty | Rides | Lost before Fort Totten | Lost at Fort Totten | Won |
| --- | --- | ---: | ---: | ---: | ---: |
| Regular | Gentle | 52 | 10 | 16 | 26 |
| Regular | By the book | 10 | 4 | 6 | 0 |
| Express | Gentle | 5 | 5 | 0 | 0 |

Fort Totten accounted for 22 of 41 losses. To separate the effect of a locker item from the choice of route, the script replayed 14 final fights with identical starting positions, opponents and dice seeds. It won eight without the extra item and nine with the first locker offer. Live Wire changed the outcome of one fight. Enemy stats stayed the same.

The script accepted ten trades and kept the original item seven times. Across the recorded rides it brought back 29 different finds. For a separate collection check, the test combined those finds in one album and took Maren, Grukka, Brannoch and Ilyrene on seed `82243833`. Grukka could use the Blind Spot Mirror. After the win, the album showed 30 of 30. The next departure honored a request for the mirror after a reload.

The [return trip checks](../../tests/rules/returnTrips.test.ts) cover each passenger’s eight original outcomes crossed with eight return outcomes. The browser checks follow the conversations through the three stations and reopen the save between an answer and its reward.

## Next human playtest

Watch someone try **By the book** without prompting them. Before the last fight, ask what the signatures earned, who can use the locker items and what the glowing tracks mean. After a loss, see whether they find the practice rematch and use their remaining supplies. The scripted runs leave open how much of the difficulty comes from understanding those choices.
