# Red Line playtest notes

25–26 December 2026, 16:02–00:02 UTC. The baseline for this pass is `603039a`. These are scripted playthroughs in Chrome. They exercise the actual controls, saves and rules. They can reveal a missing actor or a blocked route. They cannot tell us whether a person enjoys a storyline.

## From the Kettle to M Street

The volunteer at the fire spoke without a body. At the other end of his story, playing solo removed Coyle from the street because the game reduced the enemy count before anyone spoke. Named characters now appear for the conversation even if they will sit out the fight. Reinforcements still arrive on their own turn.

* Ask Vane about the work, then follow the sound of the spoon. In a different save, take the road without speaking to Tern.
* Find the loose stone at Thornwood. Try it before opening the chest and again with the chest already open. Look in the Story section of the pack. Continue from a save and check that both rewards are still there exactly once.
* On M Street, give Coyle the whistle with a solo hero. Check that he appears in the road, calls off the attack and keeps the whistle. Without it, the old choices should still work.
* Check the door notice and the bell on a narrow screen. Recruit Maren and check the empty chair. Tap the stone stair directly, then watch the altar and doors open together after dealing with Vell.

Nine targeted browser cases passed on the opening, the crypt and M Street, including a save created before loot was recorded. The preview cards for these three maps were regenerated from their scenes.

## Coming back to a save

The title buttons become active before the 3D background finishes loading. Both attempts to resume immediately reproduced a stray caster at the tavern. The title now checks whether its own scene finished before adding the menu party. Four repetitions each of fast Continue, the tavern letter, the farewell and the train rescue passed with the fix.

The first local browser pass stopped at 326 of 341 cases. Its one failed assertion expected the old tavern guest list. The updated guest list now includes Tern. All 15 remaining cases passed separately. On GitHub one of six browser jobs exceeded 45 minutes. Splitting the same 342 cases, including the new regression check, into nine jobs reduced the largest group from about 525 to 335 seconds of summed local test durations. The nine test lists covered the full suite exactly once. GitHub timings will differ.

## A place by the fire

* Speak to someone at the Siding. If both cooks are there, the fire offers a recipe. Each of the three pairs has its own conversation. You can start on either of the first two nights.
* Save during the exchange. Both cooks should be beside the fire when you return, even if they usually stay in camp. The pan should have bread on it when Ilyrene and Fizzwick cook. The others use the pot.
* Leave one of the cooks behind permanently. The remaining cook should notice the empty place. Nobody who left should speak. Look at the recipe in the Story tab before and after the second conversation.
* On the last night, share the food or save a plate. Marcus only becomes an option once you know who sent the message. Follow the parcel to the platform or the last car and check the pack again.

The first pictures had Ilyrene standing beside the taxi while she cooked. A browser check reproduced that placement. The cooks now walk to the fire and back, and a reload keeps them beside the right pan. All six targeted cases passed, including the crowded camp with eleven labels at five screen sizes. The rules suite passed 1,009 checks.

## What a find is worth

The first full story route reached Hold the Door after 420 recorded screens. Tern taught the knock, the party returned the whistle and nobody died on M Street. All 189 recorded lines with a portrait had a speaker label. The party ended with twelve shared finds and 23 silver. Even a full field team has only eight shared slots.

* Check each chest for a stamped find. Hand it to a second hero. Compare the sheet, supplies, combat inspection and a resumed fight. Old journals should keep their original plain finds.
* Fill both slots and compare an item already worn by someone else. Check the bonuses lost by the giver before choosing what to replace. Cancel, then try again and resume after the swap.
* At the taxi, quote an equipped item. Back out, confirm on the next attempt and read the owner’s note. Spend the reward at the press. Reload while choosing a stamp and again after payment.
* With 22 silver, stamp the lantern, return it for 12 and spend 25 on a keepsake. Reload immediately. The pack should show one silver. A raw snapshot taken at the instant of purchase still shows 26 until the journal applies the purchase. The test checks the player’s balance after Continue and again at the next recorded decision.

All six stamps appeared across 200 seeded chest draws. Each of the 21 returnable items has its own note. The sideways pack keeps the portraits in a separate column. Test the last portrait and both tabs with large text at 568 × 320 and 751 × 390.

## The night ferry

* Pick up both objects at Farragut North in either order. Leave one behind on another run. Both disappear before combat. The paper boat carries its rhyme into the pack.
* At the reflecting pool try the star first. The boat points out the bell. Light the bell, leave and return. The lit lamp and the position of the boat should survive. Check the gull’s reflection, the punched pass and the empty bank when Denise takes over.
* With no Pip in the party, present the pass. Nobody fights or dies, the wallet stays put and the Tollkeeper keeps the keys. At the Kettle, look for Hob’s new deliveries. On a different run, leave the boat to the wind and hand back Pip’s badge.
* The two orders of pickup, a wrong lamp, a resumed crossing and the toll were played at 412 × 570 and 751 × 390. The portrait run uses reduced motion. A separate campaign test interrupts the story repeatedly and follows the pass into the epilogue.

## Interrupted downloads

One of 351 browser cases stalled. Chrome reported a network change while downloading a model and left the crypt waiting. Both altar decisions passed when repeated. Taking Chrome offline reproduced a second interruption while the title screen was still dressing the party.

* Disconnect during the first title download. The game must show one pause notice. Reconnect and check for one party and an active menu. Three cold starts recovered in Chrome.
* Disconnect after the title loads, tap Continue, dismiss with Escape and try again while offline. The chapter log must stay unchanged. Reconnect without reloading. The original speaker must finish loading and accept a choice exactly once.

## Paying the Tollkeeper

In 14 recorded campaigns, the party arrived on the Mall with 33 to 76 silver and two or three companions. None could cover 50 per companion. Even when the purse was full, the old silver offer led to combat.

* Save Ray’s passengers. Denise can now secure a crew fare of 50 total. A party with 57 sees a quote of seven left. Reload during the handoff and check the receipt, the seven silver and Ray’s next line on the platform.
* Take two companions and 99 silver without the rescue. Check the quote, refuse the toll and compare the book and keys with the weapon he draws. A solo hero should be able to walk away on the fare they already paid.
* The speaker now stands by the near bank of the pool. The camera returns first to the monument and then to the Tollkeeper after Continue.

## Reinforcements and Fort Totten

The turn order now shows when reinforcements arrive. Select the badge in Special delivery. Check the skeleton in round two, the ghoul in round three, and the tap that finds **the courier**. End turns until round two. Only the ghoul should remain in the preview. Check at 360 × 640, 568 × 320 and 751 × 390.

In a set of 12 four-person browser rides on By the book, eight parties reached Fort Totten. A script using basic attacks and cantrips lost all eight. Switching to the leader first won one. On Gentle the same twelve routes produced five wins.

* Using the eight saved openings, run 48 more dice sequences per opening and tactic. Basic attacks won 12% with the original encounter and 29% with 54 driver HP and a round before the crew arrives. The tactical script won 86% and 88%. Replaying the eight original leader-first browser fights won one in each version, on different routes. These are scripted comparisons. They cannot estimate human win rates.
* Parties of three had a steeper jump than parties of four. Test the same opening window with 44 HP at three seats. Check that the ticket, turn order and arrival all agree. Gentle applies its normal adjustment after scaling. Pairs, solo heroes, Tonight’s train, Express and Merciless keep their opening. A saved fight still uses its own cast.

## Getting clear

With Brannoch standing in the lane, select **Train due**. Check that the warning lists every friend on the tracks. Preview a Step, find the green check, cancel and check actions. Then confirm and reload. Repeat with Brannoch clear and Pip in the lane. Both should cost exactly one action. The same checks passed on three phone sizes. At 568 × 320 the health rail also has to fit beside the action column without losing a digit.

A blocked escape is still a tactical choice. Test a Stride past a foe with a ready Reactive Strike, a burning landing square and a turn with no actions left. The shortcut must leave those decisions to the player.

## The last fight

In one recorded defeat the party lost 61 HP. The Motorman took 27, a Zombie Shambler took 23, and the express took 11. The report should show the train on its own line, count four hits from 17 Strikes and credit all 44 damage to attacks against the driver. At 360 px and 568 px in landscape the player should be able to reach the practice button with the report open.

Check a loss with one HP remaining at the start. A final hit for seven should show a loss of one HP. Practice the same stop in Sandbox, reload, let the same fight play out and compare reports. A second run should never double the totals.

## Night jobs

* Take one of three notices on the first platform on Any train or Express. Each has a different goal, a mid-trip story, equipment for one rider and a final scene in the results. A repeat ride remembers the job and resets progress. The daily route has no notices.
* A missed stop should explain the reason. If you pass four mail slots, there is no point marking a fifth. If you reached one, the last delivery at Brookland should still count. Only healing in the fight counts for the night ward. A potion during recovery should leave the card alone.
* Compare names before handing over the reward. Pip with the Kit should show House Call for the quilt. A rider in the Boots should show Express Service for the laces. Tap through, reload and check the same owner and set.
* Every ordinary interlude recognises one kind of job pay. Use the quilt to build a fort, send a letter through the tube, or tie a rope for three rats with the laces. Each choice keeps the item and saves the result. Tested all twelve on cover or landscape screens, plus the three job rewards in a saved fight.

## Remembering an earlier chapter

The watch whistle is a long way from M Street. At Thornwood, try searching for "whistle" in **The story so far**. Choose Warden Tern, then switch to Your choices. The clue belongs to Tern, so the second search should come up empty. Clear it and check that Vane’s unchosen replies are absent.

* After leaving the Kettle alone, reload in the ruins. Check the answer about the chair on a separate ride with Maren. The panel keeps its Close button in reach even at the bottom of a long transcript.
* A full campaign saved all thirteen chapters. After the ending, search for the Copper Kettle in Dead Letters. Only choosing a new hero clears the transcript. Saves from older builds start with the chapter in progress.
* A guest should be able to find the question about the trip after leaving camp. Check the guest’s own save for stray dialogue from the table. The campaign, multiplayer and save suite passed all 61 browser cases. Five targeted phone checks covered filtering, long lists, reloads and starting again.

## Getting to a ticket

On a 1280 × 720 screen at Union Station, Rosa, the job pay and the retirement card filled the screen before the first ticket. The shortcuts now take the player from the platform to the tickets and riders and back. They also reach the logbook before boarding. Taking a look leaves the train, find and reward decisions alone. The ticket count includes Platform Zero. At 344 pixels wide, check the full health bars and single-row menu as well.

## Asking for another minute in Studio B

A returning hero kept asking Lou for more time. After hearing the caller and reading the case, only the microphone remained. The old screen reproduced this with one marker where the test expected three. Reopening the room now restores the phone and case, while the two clues stay learned. Reload, check only the phone, then go on air. The answer should still be available. All six Studio B browser cases and 28 story cases passed.

## Sharing spare finds

Four journeys brought back eight to twelve items each. Equipping only the lead hero leaves most of that haul in the bag. **Share out finds** now offers a starting arrangement for the travellers. Try it with the Transit Authority Badge, a stamp and the Night Nurse’s Gloves. Removing a check should update the hero’s numbers and the set bonus. Cancel, then open it again and leave one item behind.

* Tested keeping two existing assignments, leaving a Transfer Slip behind, reloading and checking the gloves in combat. All three pack browser checks passed.
* With six suggestions at 568 × 320, the old layout gave the confirmation button nearly half the screen. The test now checks the order of the header, scrolling list and button at four sizes.

## Who is still standing there?

When the party fought Vane, the crowd vanished. Hob’s line about three winters had a portrait and no innkeeper. Two phone tests reproduced missing speakers on opposite sides of that fight.

* On M Street, look for Hob and the young man you helped at the gate. Stand with Vane on another run, then turn down each person in turn. Watch who leaves the curb.
* At Tollgate Bridge, hold the gate. Aldis should be in a wedding shirt. Hessa and Brannoch face each other when they speak. Continue on her first line.
* At Two Rivers, save Vreka. In the crypt, ask Vell about the train, agree to help and send the three back upstairs. Check that each surviving ally is still there to speak after Continue.

All seven browser checks passed. The story reader also checks the cast before lines and choices on 1,050 routes, including the scenes restored from the journal. Phone calls are labelled as such.

## Reaching the warning at Fort Totten

On seed 130684945 the retirement card made the objective three lines tall. At 1440 × 900, selecting Train due hit Maren’s health card. The party now follows the measured height of the header on desktop too. The new test reproduced the overlap, then opened the warning at five sizes. Replaying the saved turn let Pip, Maren and Brannoch step clear. The party finished the ride.

## Checking a job mid-fight

Across twelve scripted Gentle rides, seven crews made it home and eight earned job pay. Only one of four Night Ward crews finished the quilt. The player could check the rules on the platform and learn whether they succeeded after winning, but had to remember in between.

Open the log in a fight. Recover some HP and check the Ward reminder, then reload before winning. The patch should be ready and the counter unchanged. Win the fight to earn it. Check that a marked mail route shows the slot, and that the clock stops counting a fight after round two. The reminder uses the same conditions as the pay desk.

## A rat behind the log

At 1280 × 720 a Giant Rat’s button was behind the initiative list. The new test failed before the fix. It now selects the rat, returns to Pip without acting and continues the turn on a phone. The camera stays put when the log grows. Markers beside it use its left edge, while lower markers can still use the full screen. The two tests for a crowded edge and a 344-pixel screen passed too.

## What Denise saved us

A party reached the pool with 74 silver after selling a badge and stamping a Transfer Slip. Asking the price got “For them, fifty,” followed by Denise negotiating a fare of fifty. The first price was 150. The Tollkeeper now counts the paying passengers and quotes both prices. Denise signs for them. Look for the toll notice on the first night at the taxi, before buying anything. The pack remembers the notice up to the crossing.

Seven browser checks covered the taxi, a free crossing, a crew ticket with change, travelling alone and coming up one silver short. The fare and notice tests passed too.

## Counting bottles at the crypt

With a flask from the Warden in each pack, Tam took a First aid vest from Maren. The inventory showed three potions for Tam. The fight still gave three to Maren and two to Tam. The fight now takes supplies from the equipment worn at the start of combat. The test saw three for Tam and two for Maren on entry and again after a reload.

Seven browser cases covered the new counts, the set bonuses on suggested finds, and warnings before moving the lantern that makes a Night Watch pair. A companion loses the bonus only when fewer than two matching pieces remain.

## Two views of the same pack

Bob voted to fight and opened the pack while Ann was still deciding. Ann handed Maren the Track Lantern. Bob kept seeing it on Tam. That failed in two real browser sessions at the same table.

The host now sends equipment changes as they happen. Only finds the reader has already reached are visible. A guest looking at Maren sees the stamp and the Night Watch bonus without losing their place. The vote should stay put and rejoining should restore the assignment. The guest’s solo story stays separate. The test passed on the local relay and on the local Cloudflare build, where all five multiplayer checks passed.

## The red hood changes sides

Wenna sent the volunteers upstairs. The narrator said the wall was opening. It was still shut. Then the Conductor appeared in the turn order on the other side, and the two skeletons were labelled “Skel 1” and “Skelet”.

The collector now comes from one of the pits. The first phone picture showed the collector while Vell spoke, so the camera now turns to Vell when he explains the switch. The wall opens once, after the fight. The skeletons are marked Guard and Champ. In the turn order, allies identify themselves and their portraits explain what they do. Vell’s card used to say “Original stat block.” It now lists his spells. Denise’s gold Ally badge indicates that she has to survive.

Seven targeted browser checks passed, including the crypt, the gate and the two outcomes at the altar. The check for Vell opens his card at 344, 751 and 933 pixels, fights beside him, reloads and checks the open door.

## One ticket for a town

Two parties solved the lamp puzzle and crossed the Mall another way. The ticket sat in the pack for the rest of the trip. It now says how many people can fit. If you save the crossing for M Street, Hob can take the whole town. Vane doesn’t think she belongs on the list. He remembers her breakfast order.

* Give the pass to Hob with a crowded list of alternatives, rotate the phone and reload while Vane argues. Check the stub in the Story tab and the breakfast at the end. Use the pass at the toll on another run. It should be punched and the second offer should never appear.
* The first automated reader kept selecting Pay at the taxi. It now chooses a payment only when the ferry is also an option. A limit on steps per chapter will report a stuck route with the seed and last choice.

## Falling on the bridge

Wenna made it to the last round of the stand at the bridge. The recap said two raiders were left and one had 7 HP. Leaving them both standing would have been fine. The recap now says how long to last, whose life is at stake and when the party fell.

* Check an early wipe, the final round and both ways to lose an escort. On a phone, add six wights to the Sandbox party’s opposition, choose Hold out and pass until the party falls. The recap should mention round five.

## A ticket home

After Wenna became the operator, the first button invited me to start over. The only other clue was “You’ve seen 1 of 9.” The last ticket now names the traveler, the ending and, on return trips, whoever got the first envelope. Read the letter first, or go straight to the reply that came in under a different ending.

* Carry Fran’s letter from Hold the Door. Take the private call as Tam. Finish with Lights Out after Orrin has already reached it. The ticket should credit Tam, the letter should still be Orrin’s and the reply should be under Fran’s envelope. On a phone the reply itself should be in view.
* Repeat with a letter that belongs to the same ending. Only a new signature should earn the shortcut. An old save with an unknown recipient should keep the envelope addressed to the passenger.

## A smaller audience in the crypt

Hulda went up the road alone and met Fizzwick on the way. After “Doors closing” the two of them faced Vell alone. The elf described several skeletons drawing their swords, and the tutorial suggested ignoring the other enemies. The wrong cast was still on screen when the chant broke.

* Check the altar with two heroes. The second voice drops out when the chant breaks, including after a reload. The lesson should name only the Conductor. Bring four heroes and attack without interrupting. The lesson should explain that the other foes can stay on their feet.
* Pan until the log or the edge hides the red hood. His arrow should read Vell, with the full title and range available to the screen reader. Follow the arrow. The full name should return over his head.

## A map for the Tollkeeper

On the Mall, a map can thin the Tollkeeper’s ranks enough that nobody else will turn up. He used to promise more guards with every ring of the bell. The scene now shows the smaller force before combat. Check the book and keys, the guard’s departure and the change to a blade when the bell answers.

## Another shift on the night ward

The two-rider parties delivered all four letters and met all four deadlines, but finished only one of four shifts on the ward. Some died early. Others won several fights before anyone needed a potion. Getting hurt on purpose should never be the plan. The first patch now comes with one spare potion so the rider who spent their last dose has another chance to finish the job.

* Leave two riders out of flasks. The first patch should restock just one of them, with ties going in party order. A supplies ticket should still give everyone their ordinary flask.
* On a phone, drink Pip’s only potion, reload during the fight, then win. His recovery should show one used and two found. Reload at the platform. He should still have two. A second patch earns the quilt without paying the first bonus twice.

## What made it to the end

Seven scripted journeys reached the final ticket on Gentle. I resumed some runs from checkpoints while fixing the scenes they uncovered. These notes contain ending spoilers.

| Traveler | A choice or consequence along the way | Ending |
| --- | --- | --- |
| Corin Tack | Heard Tern out, spared Vell and returned the whistle | Hold the Door |
| Torvek | Lost Fizzwick and parted ways with Brannoch, but still made peace on M Street | Hold the Door |
| Isolt Marrow | Learned the stew recipe and saved the last helping for Marcus | Hold the Door |
| Snikket | Made pan bread and stayed with the cooks | End of the Line |
| Orrin Slate | Shared the spare gear, returned three finds and bought the crew fare | Hold the Door |
| Wenna Crane | Saw the reunions at the creek and the bridge, then sided with Vane | Relieved of Duty |
| Hulda Ironbraid | Left the tavern alone, solved the lamp puzzle and saved the pass for the town | End of the Line |

For the three complete journeys recorded after the journal change, I checked the saved text and choices against the trip through all 13 chapters. Orrin had 355 entries and 76 choices, Wenna had 352 and 68, and Hulda had 294 and 43. Snikket picked up the journal partway through the story. It began recording at the resumed chapter.

## Last Train with different crews

These 42 departures included 224 fights before the spare potion change. A job pays as soon as the crew collects its reward. The crew can still lose the ride. The groups used different seeds, builds and tactics, and included some Express trips. Use the results to pick cases to replay. They don’t estimate a player’s odds.

| Difficulty | Riders | Rides | Mail paid | Ward paid | Clock paid | Cleared all six stops |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gentle | 4 | 12 | 3 | 1 | 4 | 7 |
| By the book | 4 | 12 | 3 | 3 | 3 | 3 |
| Gentle | 2 | 12 | 4 | 1 | 4 | 9 |
| Gentle | 1 | 6 | 2 | 1 | 2 | 6 |
| **Total** | | **42** | **12** | **6** | **13** | **25** |

I replayed Maren and Pip’s four ward shifts on Gentle after adding the spare potion. The same three seeds still produced a first patch, and the pair earned two quilts instead of one. On seed `142477568` they patched up at stops three and four, collected the quilt and got through Fort Totten without taking damage. They also used Pull Clear on the tracks. The refill alone can’t explain the win.

For the last four departures I switched Pip for Brannoch and used the party portraits to cast Heal. Maren and Brannoch earned all four quilts and finished three rides. On seed `142414562` they earned the last patch at the fifth stop and lost to the Motorman. That’s a good case for checking whether a player can tell that they kept credit for the job after losing.

## Final checks

* The rules and game suite passed 1,065 tests across 60 files. The two tests for the asset and release tools passed, along with type checking and the production builds.
* All 409 browser cases passed in local Chrome. The runner stopped after 352 cases. I ran the remaining 57 against the same build and matched the combined list of names to the full suite. Six touch and reload cases also passed five consecutive runs each.
* A separate pass used normal animation speed and high graphics in the touch helper. All 20 cases passed, including Denise at the gate before and after a reload, the smaller fight with Vell, both early chests, a night ferry crossing at two widths, cooking with companions and the night ward.
* All five local Cloudflare cases passed, including a guest watching a gear transfer and a host returning to the same table after a reload. I repeated the suite three more times with fresh local servers.
* The [GitHub run for the baseline](https://github.com/djquan/redline/actions/runs/51811414142) failed. The local changes address the race on Continue, allow time for the socket to reconnect and divide the browser suite into nine jobs. The nine lists cover each browser test once. The revised workflow still needs a run on GitHub.
