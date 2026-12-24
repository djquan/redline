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

- **Story.** Start as one hero. Six companions have opinions about your choices, secrets of their own and room for a romance. Bring up to three. When a trusted friend stays behind, they can teach you their signature move. The story spans thirteen chapters, including an optional investigation at the Night Window.
- **Dead Letters.** Each of the nine endings delivers a letter to the first hero to reach it. After your first ending, open the other envelopes for optional clues.
- **Last Train.** Take your Party through six stops. Wounds, spent spells and supplies carry over. Set a formation, compare the tickets and stop at Union Station for a very unusual connection. Three signatures on a retirement card can get the driver home alive. Finish a ride to unlock the express. Tonight’s train offers the same stops until local midnight. The logbook keeps twelve rides.
- **Play together.** Open a table and send friends the link. They can suggest answers and control heroes in your story. The host covers absent players, and guests wait if the host disconnects.
- **Notes.** Turn them on in Settings to get a Note button wherever you are. Each note remembers the place, the line or fight, your party, and your latest choices. They stay in your browser, apart from the save, until you download, send, or copy them.
- **Settings.** Choose Gentle, By the book or Merciless for the next fight or ride. Increase reading size or reduce motion independently.
- **Sandbox.** Pick from sixteen scenes, change the light and choose an objective. Choose foes or roll a fight at a given threat. Walk around the scene before you fight, or open Night School for six repeatable tactical drills. Each has an optional star. Your report card keeps the highest difficulty you cleared and the highest difficulty you earned the star on.
- **Party.** Use the six premade heroes or build your own from six ancestries, thirteen backgrounds and seven classes. Try a Courier to turn a running start into a harder hit, a pass to a friend or an emergency delivery.

Everything saves as you go, including the middle of a fight. The save lives in the browser, and Settings can download it as a file.

| In a fight | Mouse and keyboard | Touch |
| --- | --- | --- |
| Move | Click a highlighted square. Blue takes one action, gold takes more | Tap the square to see the path, then tap again |
| Strike | Click a foe. Hover first to see the odds | Tap the foe to see the odds, then tap again |
| Walk up and strike | Click a foe out of reach. It takes the flank if it can | Tap the foe, check the action cost and confirm or cancel |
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

- The host makes every choice that lasts, including where to go, who comes along, and what they learn. Friends tap an option to say what they'd do.
- In a fight, heroes are dealt out in turn to whoever is here. If somebody drops, the host covers their heroes. Players who stay keep their seats.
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

The [playtest report](docs/playtest/README.md) covers new routes, balance trials and performance measurements. Rules coverage and simplifications are in [docs/rules.md](docs/rules.md). Licenses are in [NOTICE.md](NOTICE.md).
