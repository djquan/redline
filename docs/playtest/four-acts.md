# Four acts on Normal

**Spoilers through chapter 52.** These results describe the campaign at `1a763f4`. The aim was to find where a party stalls and whether the suggested outfits help. We also checked how players can tell that a choice mattered.

## Can a party finish?

Two batches used the same 144 story seeds. Both reached the end 144 times. The hardest fights have ways to continue after losing. Those choices count as combat losses below.

| Measure | Leave shared gear alone | Share out finds |
| --- | ---: | ---: |
| Fights won on the first try | 1,798 / 1,867 | 1,806 / 1,857 |
| First tries with at least one hero down | 582 | 522 |
| First tries won at level 10 | 245 / 265 | 250 / 261 |
| All attempts including retries | 1,959 | 1,916 |
| Left former companions alone after defeat | 5 | 6 |
| Stood down at the platform after five defeats | 2 | 1 |
| Took the microphone after five defeats | 1 | 1 |

The [seeded reader](../../tests/rules/reader.ts) picks the party, conversations and routes. The [combat driver](../../tests/rules/balance.ts) fights from the scene’s starting squares with the recruits, talents and luck carried to that point. The second batch uses the Pack suggestions to fill empty slots before each fight. Earlier results can change later choices, so the two batches sometimes see different fights. These numbers measure the game’s own tactics. A new player’s odds, time spent reading and how often people find the peaceful routes still need human playtests.

To repeat the comparison, run these commands at the recorded revision. Each row includes a story seed and a separate battle seed. Filter to attempt 1 for the first three rows above.

```sh
npm run balance -- 144 "" journeys
npm run balance -- 144 "" outfit
```

## Three fights worth watching

- **The platform.** On story seed 2046, Jory Thimble faced Denise alone. She beat the wizard five times running in both batches. The very same party won 34 of 60 fresh rolls without extra gear. Keep the option to stand down visible.
- **Grandfather.** Someone went down on 21 of 23 first attempts without automatic outfits. That fell to 14 of 23 with suggestions. Seven parties lost the opener without suggestions, three with them. Check that a player knows how to stop the clock before making Grandfather weaker.
- **The Receiver.** Eleven first attempts failed out of 98 without suggested gear, seven out of 96 with it. The same cleric, rogue and wizard on seed 788 used the microphone both times. A campaign can end with a hard choice even if the party never wins the damage race.

## From a promise to a visible result

In Chrome we closed the taxi with five offers, turned the phone sideways and reopened it. The stock and silver stayed put. We bought a stamped Pocket Greenhouse, equipped it beside the Safety Vest, then reloaded and checked the active set. Earlier, leaving the glove box hid the whole shop until the player found more money.

At the Nine Locks, the whole shoal can survive. The first camera angle left Number Four hovering an arm’s length from Fin. In the [touch tests](../../tests/e2e/touch.spec.ts) we now check the distance between her nose and Fin’s palm, the silver bell reaching the hero’s hand and the wing brushing the eel in the signal box. Reduced motion shows the moment of contact. We met her after conducting the choir and after lighting the signals in combat.

After a date, we opened Dead Letters again on a phone and a foldable in landscape. The invitation used to displace the story of what happened at supper. Now Em can report what grew out of Ada’s bean game on the same postcard that carries a private note.

## Can an old party carry on?

At `c12ad1f` we used the story reader from `ede1490` to generate 240 completed Act I parties. We wrote each tale into that version’s save format and checked that both versions imported the same tale. The sample included all nine endings. Each party reached level 10 in the new story reader. We repeated each route with interruptions and compared the dialogue and final state. All 240 matched. The reader supplies fight results for this check. The combat trials above measure the fights separately.

We also imported one file per ending through Settings in Chrome at 360 × 680. All nine parties got their own opening call in Act II with their hero, silver, deaths and relationships intact.

For a repeatable check, [Bess Merrow’s save](../audit/last-seat-before.json) comes from the old reader on seed 112. Maren took the last seat and Denise died. This is a generated test party. Importing a save replaces the current party, so use a fresh browser profile.

1. In Settings, import the file and choose **Replace save**.
2. Choose **Continue** for Act II. Bess hopes the caller is Maren.
3. Advance one line. Joan Bird has taken over Denise’s shift.
4. Reload, continue and go across to ask Ada what was taken from the kitchen. Check for 136 silver, Brannoch and Grukka.

The [touch suite](../../tests/e2e/touch.spec.ts) repeats these steps and compares the party’s equipment and learned abilities with the imported file.

We took each of the nine imported parties through both [final choices](../story.md#postcards-from-em). The reader put the story down at random and resumed it. After each trip, we added the postcard to the same collection, saved and reimported it. All 18 cards kept the right addressee and news. The [postcard regression test](../../tests/rules/return-post.test.ts) runs both of Bess’s routes from the same file and checks that Maren stays dead.
