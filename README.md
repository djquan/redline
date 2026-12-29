# Red Line

A bell with no rope rings in the last arch of Thornwood’s ruined toll-house. Take the stairs beneath it and you’ll come out on the Washington, D.C. Metro. If a fight goes badly, the train brings you back. Your friends start to notice.

![Red Line’s title screen, with a medieval party facing a glowing rift in a city street](docs/images/red-line.jpg)

Red Line is a turn-based party RPG for the browser. Its four acts take a party from level 1 to level 10 over 52 chapters. Build one hero, recruit companions and decide who gets off the train. Play solo or share the story with friends. The game supports mouse, keyboard and touch, including foldable screens.

[How to play](docs/playing.md) · [Combat rules](docs/rules.md) · [Host a private game](docs/deploy.md) · [Contribute](CONTRIBUTING.md)

## Play locally

Use **Node.js 24** and npm. If you use nvm, run `nvm use` in the project directory. The models and scene previews are included.

```sh
npm ci
npm run dev
```

Open [Red Line](http://127.0.0.1:5180/) while the server is running. For repeatable dice, [start with seed 7](http://127.0.0.1:5180/?seed=7).

| If you want to… | Choose |
| --- | --- |
| Start a campaign | **Begin the story**. Pick a hero and ask Warden Vane about the notice at the Copper Kettle. |
| Learn the combat system | **Sandbox → Practice**. Try *Before the kettle boils*, the first of seven Night School drills. |
| Play a six-stop run | **Last Train**. Choose what to take from Lost Property and compare the tickets. |
| Build a fight | **Sandbox**. Pick one of 17 scenes, set a victory condition and choose your opponents. |

## From Thornwood to Farragut North

You can bring three of six companions into the field. Talk to someone at camp, then look for **Cook together** at the fire. Each of the 15 pairs has a recipe of their own. Bring both cooks along and they can trade places in battle to protect each other. A friend who stays behind can teach you a signature move. In conversation, the party member with the best relevant skill rolls the check. You’ll see their name and odds before you choose.

| Outside the toll-house | On the Metro |
| --- | --- |
| [![At Thornwood, choose whether to attack, negotiate or scare off the goblins](docs/images/thornwood.jpg)](docs/images/thornwood.jpg) | [![Denise asks about a sword at Farragut North, with Diplomacy and Medicine checks available](docs/images/farragut.jpg)](docs/images/farragut.jpg) |

Open **The story so far** to check your next lead, find something a companion said or review your choices in the current chapter. At the end of chapter 13, choose **Continue to Act II** to keep going with your party. All nine outcomes of the first act lead into [the rest of the campaign](docs/playing.md#beyond-the-first-act).

Each Act I ending leaves a letter addressed to the first hero who reached it. Bring a letter into a new story and listen for a caller on the taxi radio. A piece of mail can get you past a fight, send you looking for a missing glove or put you in charge of a night class. [How to follow a letter](docs/playing.md#a-letter-for-your-next-hero).

| The friends who stayed behind | The friends you took with you |
| --- | --- |
| [![Pip and Ilyrene show each other where to meet if they get separated](docs/images/blue-house.jpg)](docs/images/blue-house.jpg) | [![June’s photograph of the field party by the Reflecting Pool at sunset](docs/images/photograph.jpg)](docs/images/photograph.jpg) |
| On the second night, look for a blue house drawn in chalk. The initials depend on who stayed at camp. | Ask June for a photograph before you pay the toll. She keeps the second print. |

## Beyond the Red Line

Ada Bell has four tickets and no way home. Each line leads to a piece of her kitchen. Ride them in any order. Water from the Drowned Court can wake the roots in the Walking Orchard. Go to the orchard first and you’ll have something to offer the court.

| Platform Zero | The night ferry |
| --- | --- |
| [![A red train climbs into the stars behind the double clock at Platform Zero](docs/images/platform-zero.jpg)](docs/images/platform-zero.jpg) | [![Saucer, a giant river turtle with a ferry landing on her back, looks up at the party](docs/images/saucer.jpg)](docs/images/saucer.jpg) |
| On your first trip back, ask the porter what she found in her cart. | Free Saucer from her anchor and decide who needs her more, the families on the hill or the boats in the dark. |

## Three actions, one reaction

Each turn gives you three actions. Spend them moving, striking, casting or setting up a teammate. The combat system adapts the remastered Pathfinder Second Edition rules. See [rules and differences](docs/rules.md) for the details.

![The red-hooded Conductor in the crypt, with the round objective, turn order and Brannoch’s action bar visible](docs/images/crypt.jpg)

In the crypt, select **Defeat the Conductor** to center the camera on the target. Get the man in the red hood to zero HP and the fight ends, even if his guards are still standing. Watch the oil between you and the altar.

## Between fights

| The Siding | The Last Car |
| --- | --- |
| [![At the Siding, the party can talk by the fire, check the trunk or visit the taxi](docs/images/siding.jpg)](docs/images/siding.jpg) | [![A party exploring a lit train carriage before a Sandbox fight](docs/images/carriage.jpg)](docs/images/carriage.jpg) |
| Open **Your trunk** before sleeping on the first night. A baker on Bell Street remembers you. | In Sandbox, choose **Walk around** to scout the map before starting a fight. |

**Last Train** is a separate run from Gallery Place to Fort Totten. Wounds, spent spells and supplies carry over. Travel with one of four passengers, return a stranger’s lost property or collect signatures on a retirement card. Take a night job to earn something special for one rider. Gear can open up new choices between stops. Bring a passenger to Fort Totten and their next trip starts with the choices you made together. After a loss, you can practice the exact stop in Sandbox. [See how rides and rematches work](docs/playing.md#last-train).

## Saves and multiplayer

Saves live in this browser at this address. Use **Settings → Download a copy** before changing devices, switching addresses or clearing browser data. [Save and recovery guide](docs/playing.md#saves-and-notes)

**Play together** shares the campaign. The host makes story choices and friends can suggest answers and take turns controlling heroes. Share the invitation privately. Anyone with it can read the table history. The [Cloudflare version](docs/cloudflare.md) supports the host and three guests. You can also run a [private server](docs/deploy.md). Links using `localhost` or `127.0.0.1` only work on your own machine. [What gets shared](docs/playing.md#playing-together)

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server and relay on port 5180 |
| `npm run typecheck` | Check TypeScript without building |
| `npm run build` | Typecheck and write the production game to `dist/` |
| `npm run build:cloud` | Check the Worker and build the public game in `dist-cloud/` |
| `npm run preview:cloud` | Serve that build with local Durable Objects on port 8787 |
| `npm run test:cloud` | Build and play co-op in Chrome against local Cloudflare instances |
| `npm run release -- vX.Y.Z` | Check readiness for a [GitHub release](docs/cloudflare.md#release-from-github) without publishing |
| `npm run deploy:cloud` | Manually build and publish to the signed-in Cloudflare account |
| `npm run preview` | Serve the built game and relay on port 5181 |
| `npm test` | Run the rules, simulation, save and relay tests |
| `npm run balance -- 24 "" journeys` | Play 24 seeded campaigns with automatic decisions. Each fight starts on the scene’s starting squares. After five defeats the party accepts a story alternative if available. Otherwise the run stops. They always let former companions go after losing to them. The report counts these concessions as losses. To fill empty gear slots before each fight, replace `journeys` with `geared` for oldest finds first, `newest` for the latest drops, or `outfit` for the suggestions from Share out finds. |
| `npm run balance -- 24` | Simulate fights from all four acts at four party sizes. Only the full journeys include fights against former companions. Add a scene ID and `classes` or `difficulty` to focus a run, e.g. `npm run balance -- 60 plover classes` |
| `npm run test:tools` | Check asset downloads and release safeguards |
| `npm run e2e` | Build and play the game in Google Chrome |
| `npm run assets` | Rebuild models from six pinned KayKit packs |
| `npm run cards` | Photograph the scenes for the Sandbox menu in Chrome |

See the [contributor guide](CONTRIBUTING.md) for setup, architecture and browser checks. The [playtest archive](docs/playtest/README.md) covers balance and performance. The [four-act playtest](docs/playtest/four-acts.md) compares 288 simulated campaigns and follows choices across chapters in Chrome. The [story guide](docs/story.md) contains **major spoilers**. Report sensitive issues through the [security policy](SECURITY.md).

## Rights and credits

The contributors reserve rights to the original code and story. The adapted mechanics and rules text use the ORC License. KayKit models are CC0, the fonts use the SIL Open Font License, and three.js uses MIT. See [LICENSE](LICENSE) and [full credits](NOTICE.md).
