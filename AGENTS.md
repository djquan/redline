# Working on Red Line

- `src/rules` never imports from `render`, `ui`, or `game`. Keep it that way.
- A rule that needs randomness takes the encounter's `rng`. Never call `Math.random` in a fight, because seeded replays must match.
- No mocks. Rules get unit tests in `tests/rules`. Anything on screen gets a real browser test in `tests/e2e`.
- Builder options must do something. If one has no combat effect, mark it narrative in `src/rules/data/options.ts`.
- Add a scene in `src/world/scenes.ts` as a map and a list of props, then run `npm run cards`.
- Add a chapter in `src/story`. A chapter only uses the `Director`. Call `meet` before `fight`, so nobody appears from nowhere.
- Anything a player taps needs a check in `tests/e2e/touch.spec.ts`, which runs at foldable sizes.
- Use CC0 assets only, and pin their source in `scripts/build-assets.mjs`.
- Never copy Paizo names, places, or art. Rules text is under the ORC License. See `NOTICE.md`.
- Browser tests need the GPU flags in `playwright.config.ts`. Without them Chrome renders on the CPU, and the suite crawls.

## Releasing Red Line

When asked to release, follow [the release guide](docs/cloudflare.md#release-from-github). Review the intended changes, push to `main`, wait for its checks, write player-facing notes and publish the next stable version with `npm run release`. Use the package version for the first release, then bump the patch by default. Monitor **Deploy Red Line** and verify the live game before reporting success. An ordinary push should never publish a release.
