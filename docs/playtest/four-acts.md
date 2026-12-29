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
