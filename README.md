# Red Line

A party RPG for the browser. It uses the Pathfinder Second Edition (Remaster) rules, a fixed isometric camera, and turn-based fights. You make one person, meet the rest, and all of you leave a fantasy world and come out in the Washington, D.C. Metro.

This build has the rules engine, character creation, a complete story, a combat sandbox, and a six-stop run. It works with a mouse or by touch, on phones and foldables.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:5180>. Add `?seed=7` to the address to make the dice repeatable.

## What you can do

- **Story.** Eleven chapters and eight endings. You build one hero and meet six written companions, who have opinions about what you do, secrets they'd rather keep, and room for a romance. Three come along and the rest wait at camp, where everyone also goes up a level and picks something to learn. You can refuse a fight, start one, or lose a friend for good. Filling the train is a full path of its own. Passing a check earns a Hero Point for the next fight.
- **Last Train.** Six stops with one party. Wounds and spent spells carry over. At each stop you choose the easier road, or the harder one with a find that teaches a new trick. Finish with nobody down and everyone gets a Hero Point. No place comes up twice in a ride, some stops have dead lamps, a wet floor, or live cables to shove people onto, and the Motorman is waiting at the last one, calling trains down lanes you have to get out of. A ride starts with a pick from the lost property box, and between some stops you meet somebody and choose what to do about them. Potions can be drunk on the way. Finishing a ride opens the express, which is harder and has a find at every stop. Tonight’s train offers the same stops all day, and a logbook keeps your last twelve rides.
- **Play together.** Open a table and send a friend the link. They see your story, tell you what they would choose, and play half the party in every fight. If they drop out, you take their heroes until they're back.
- **Notes.** Turn them on in Settings to get a Note button wherever you are. Each note remembers the place, the line or fight, your party, and your latest choices. They stay in your browser, apart from the save, until you download, send, or copy them.
- **Difficulty.** Gentle, By the book, or Merciless, in Settings. It applies from the next fight or ride.
- **Sandbox.** Pick one of thirteen scenes, a time of day, a goal, and any mix of foes, or roll a fight at a chosen threat. "Walk around" lets you explore first.
- **Party.** Six premade heroes, or build your own from six ancestries, thirteen backgrounds, and six classes.

Everything saves as you go, including the middle of a fight. The save lives in the browser, and Settings can download it as a file.

| In a fight | Mouse and keyboard | Touch |
| --- | --- | --- |
| Move | Click a highlighted square. Blue takes one action, gold takes more | Tap the square to see the path, then tap again |
| Strike | Click a foe. Hover first to see the odds | Tap the foe to see the odds, then tap again |
| Walk up and strike | Click a foe out of reach. It takes the flank if it can | Tap the foe, then the red button |
| Pick an action | Click it, or press 1 to 9 | Tap it |
| Take back a move | U | Undo |
| Look someone over | Click their portrait | Tap their portrait |
| Cancel | Esc or right-click | Cancel |
| Confirm several targets | Enter | Cast at 2 targets |
| End turn | E | End turn |
| Camera | Drag, WASD, or arrow keys. Scroll to zoom | Drag. Pinch to zoom |

On a foldable, the controls dock to the side when it's open sideways, and move to one half when it's partly folded.

## How it fits together

```mermaid
flowchart LR
  rules["src/rules<br>pure rules, no graphics"] -->|events and questions| battle["src/game/battle.ts"]
  battle -->|commands| rules
  battle --> stage["src/render<br>three.js stage"]
  battle --> audio["src/audio<br>synthesized sound and music"]
  battle --> hud["src/ui<br>HUD and menus"]
  world["src/world<br>scenes as data"] --> rules
  world --> stage
  story["src/story<br>chapters as scripts"] --> app["src/game/app.ts"]
  app --> battle
```

`Encounter.run()` is a generator. It yields what happened, or asks for a decision, and never touches the screen. That is why the same engine can play hundreds of fights in a test in seconds.

## Playing together

The host's story is already a list of decisions, and a fight is a seed plus answers. So nobody sends the state of the game. Each player runs all of it, and follows one ordered list of notes kept by a small relay (`server/relay.ts`). `src/game/table.ts` turns the list into who holds which hero and what has been decided. A hero's turn counts once it comes back from the relay, so two screens can't disagree. `npm run dev` and `vite preview` both serve the relay.

- The host makes every choice that lasts: what to say, where to go, who comes along, and what they learn. Friends tap an option to say what they'd do.
- In a fight, heroes are dealt out in turn to whoever is here. If somebody drops, their heroes go to the others until they're back.
- There's no undo at a table.
- A friend's own story is set aside while they sit at yours. An ending you reach together counts for both of you.
- Everybody needs the same build. The game says so if they differ.
- A table closes when its host closes it. An abandoned one is cleared after twelve hours.
- Only the story is shared. The Last Train and the sandbox are still for one.

## Commands

| Command | Does |
| --- | --- |
| `npm test` | Rules tests, including 300 full random fights |
| `npm run e2e` | Plays the real build in Chrome, story included |
| `npm run build` | Typechecks and builds to `dist` |
| `npm run assets` | Rebuilds the models from their pinned sources |
| `npm run cards` | Re-photographs the scenes for the sandbox menu |

Rules coverage and simplifications are in [docs/rules.md](docs/rules.md). Licenses are in [NOTICE.md](NOTICE.md).
