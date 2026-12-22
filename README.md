# Red Line

A party RPG for the browser. It uses the Pathfinder Second Edition (Remaster) rules, a fixed isometric camera, and turn-based fights. Four heroes leave a fantasy world and come out in the Washington, D.C. Metro.

This build has the rules engine, character creation at level 1, a combat sandbox, and a playable opening chapter.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:5180>. Add `?seed=7` to the address to make the dice repeatable.

## What you can do

- **Story.** Six short chapters with dialogue, skill checks, and three fights. Progress saves at each chapter.
- **Sandbox.** Pick one of seven scenes, a time of day, and any mix of foes, or roll a fight at a chosen threat. "Walk around" lets you explore first.
- **Party.** Six premade heroes, or build your own from six ancestries, thirteen backgrounds, and six classes.

| In a fight | |
| --- | --- |
| Move | Click a highlighted square. Blue takes one action, gold takes more |
| Strike | Click a foe. Hover first to see the odds |
| Pick an action | Click it, or press 1 to 9 |
| Cancel | Esc or right-click |
| Confirm targets | Enter |
| End turn | E |
| Camera | Drag, WASD, or arrow keys. Scroll to zoom |

## How it fits together

```mermaid
flowchart LR
  rules["src/rules<br>pure rules, no graphics"] -->|events and questions| battle["src/game/battle.ts"]
  battle -->|commands| rules
  battle --> stage["src/render<br>three.js stage"]
  battle --> audio["src/audio<br>synthesized sound"]
  battle --> hud["src/ui<br>HUD and menus"]
  world["src/world<br>scenes as data"] --> rules
  world --> stage
  story["src/story<br>chapters as scripts"] --> app["src/game/app.ts"]
  app --> battle
```

`Encounter.run()` is a generator. It yields what happened, or asks for a decision, and never touches the screen. That is why the same engine can play hundreds of fights in a test in seconds.

## Commands

| Command | Does |
| --- | --- |
| `npm test` | Rules tests, including 300 full random fights |
| `npm run e2e` | Plays the real build in Chrome, story included |
| `npm run build` | Typechecks and builds to `dist` |
| `npm run assets` | Rebuilds the models from their pinned sources |
| `npm run cards` | Re-photographs the scenes for the sandbox menu |

Rules coverage and simplifications are in [docs/rules.md](docs/rules.md). Licenses are in [NOTICE.md](NOTICE.md).
