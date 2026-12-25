# Red Line playtest notes

The baseline for this pass is `603039a`. These are scripted playthroughs in Chrome. They exercise the actual controls, saves and rules. They can reveal a missing actor or a blocked route. They cannot tell us whether a person enjoys a storyline.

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
