# Contributing to Red Line

Playtest reports are especially useful. Include your browser, screen size, game mode, and the last choice or action before the problem. A seed and a short sequence of turns help reproduce combat issues. Mark story spoilers. Remove player names, invite links and private details from attachments.

Read [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) first. The original game code and story have reserved rights. For proposed changes, open an issue to discuss scope and permissions before submitting work. Only submit material you have permission to contribute.

## Project map

```mermaid
flowchart LR
  story["Story chapters"] -->|Director| app["Game and saves"]
  app --> battle["Battle"]
  battle --> timeline["Timeline"]
  timeline -->|commands| rules["Encounter"]
  rules -->|events and decisions| timeline
  battle --> view["Stage, HUD and audio"]
  world["Scenes and props"] --> view
  app --> table["Multiplayer table"]
  table <--> relay["HTTP relay"]
```

| If you’re changing… | Start here |
| --- | --- |
| Combat behavior | [Encounter](src/rules/encounter.ts) yields events and requests for decisions. [Timeline](src/game/timeline.ts) replays the encounter seed and answers. [Battle](src/game/battle.ts) connects that flow to player input and presentation. |
| A chapter | Register it in [story.ts](src/story/story.ts). Use the [Director](src/story/director.ts) for scenes, dialogue and battles, and [World](src/story/world.ts) for persistent consequences. Check a saved chapter after editing its choices. |
| A scene | Edit [the scene list](src/world/scenes.ts) and [props](src/world/props.ts). Run `npm run cards -- ruin` for the scene ID `ruin`, or `npm run cards` for every scene. Include changed previews. |
| Progress or co-op | [Saved data](src/game/saved.ts) handles import and recovery, [storage](src/game/store.ts) coordinates tabs, and [table](src/game/table.ts) replays notes from the [relay](server/relay.ts). |
| Last Train or Night School | Check [ride state](src/game/run.ts), [passengers](src/game/passengers.ts) and [drills](src/game/drills.ts). Update the [player guide](docs/playing.md) if objectives or rewards change. |

## Local checks

Use Node 24, npm, Git and Google Chrome. Run `npm ci` after cloning or changing the lockfile. Install Chrome with `npx playwright install chrome` if it is missing. The models are included. A normal build needs no downloads from the asset repositories.

The development server uses port 5180. Playwright starts its own production preview on 5181, so stop any manual preview first. Scene photography uses port 5182. Run these commands from the repository root.

```sh
npm run build
npm run test:tools
npm test -- --maxWorkers=3
npm run e2e
```

For a short feedback loop, run a single rules file with `npm test -- tests/rules/saved.test.ts` or a browser scenario with `npm run e2e -- --grep "opening a table"`. Leave the browser flags in [playwright.config.ts](playwright.config.ts) intact. Use disposable profiles when testing imported saves.

## Public multiplayer

Run `npm run test:cloud` to build the public game and exercise the [Worker](cloud/worker.ts) and [WebSocket client](src/game/cloud.ts) in Chrome. The tests start isolated local instances on 8787 and 8788, including one limited to a single table. No Cloudflare account is needed. Also run the regular co-op tests for the private server. See the [deployment guide](docs/cloudflare.md) for limits and operational checks.

## Rebuilding models

Run `npm run assets` only when working on the model set. The first run needs Git access to the six pinned KayKit repositories. The builder checks the cached revisions in `.assets-src/`, stages new files and replaces `public/models/` after the bake succeeds. If it reports local edits in a cache, move that checkout aside before retrying. Review `git status --short -- public/models` for new, removed or changed files.

## Changes and tests

- Follow [the project conventions](AGENTS.md). Keep the rules independent of the UI and use the encounter’s seeded dice.
- Add a test that reproduces the issue. Use real rules in `tests/rules`, real browser interactions in `tests/e2e`, and foldable checks in `tests/e2e/touch.spec.ts` for touch controls. Avoid mocks.
- For new art, use CC0 sources with pinned commits and record the credit. Run `npm run assets` to rebuild models and `npm run cards` after changing scenes.
- Keep private deployment details, downloaded packs and local playtest notes out of commits. Report sensitive issues [privately](SECURITY.md).

Keep screenshots in `docs/images/` current when changing a documented screen. Capture the running game in a disposable browser profile. Check that image links work in the rendered Markdown and that no invitation codes or personal data are visible.

A pull request should describe the player-visible change, the tests you ran and any save compatibility implications. GitHub checks build both Docker targets and split the browser suite across [nine parallel jobs](.github/workflows/ci.yml). The first job also runs the local Cloudflare tests. Running the workflow manually also verifies the pinned models.
