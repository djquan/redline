# Public hosting on Cloudflare

The public game runs on Workers with static assets. Solo play uses only those files and local browser saves. Each shared table has a separate SQLite-backed Durable Object. A second object counts new tables across the deployment. [Private Docker hosting](deploy.md) remains available separately.

## Try it locally

Use Node 24 and run these commands from the project root.

```sh
npm ci
npm run build:cloud
npm run preview:cloud
```

Open [the local preview](http://127.0.0.1:8787/) in two browser profiles. Open a table, copy the invitation into the second profile and join. Try a shared fight, reload a tab and have the host close the table. The emulator stores development data under `.wrangler/`. Stop it before running `npm run test:cloud`.

## Publish

1. Use a Cloudflare account on Workers Free and choose a workers.dev subdomain. Check the Worker name in [wrangler.jsonc](../wrangler.jsonc) before deploying. Reusing an existing name updates that service.
2. Run `npx wrangler login` and confirm the account with `npx wrangler whoami`.
3. Run `npm run deploy:cloud`. This builds the web files, uploads the Worker and applies the SQLite class migrations. Use the HTTPS address Wrangler prints.
4. Verify the title, licenses, solo story and a two-browser invitation. Close the test table. This counts as one new table. Existing saves stay at the old address. [Export and import](playing.md#saves-and-notes) to move them.

Deploying a new build can interrupt active fights. Ask everyone to save and reload together. Keep the Worker name and migration history stable to retain the existing namespaces.

## Limits and monitoring

- The default daily allowance is 24 new tables across the deployment, resetting at midnight UTC. Reconnecting uses the existing room. Set `DAILY_TABLES` between 0 and 24 and redeploy to adjust admissions. Zero stops new tables while allowing existing rooms to continue.
- Set `MULTIPLAYER` to `off` and redeploy to pause online play. It blocks new connections and game messages. Static solo play and local hosting remain available.
- A table holds a host and three guests. Its history is bounded by 1,024 records or 4 MiB. Closing or filling a table clears its history. An alarm clears remaining tables twelve hours after creation. Keep the host tab open to retain its private credential.
- Cloudflare limits room creation and connection attempts per IP at each location. Each connection also has a message limit. The server uses hibernating WebSockets and handles keepalives without waking the room. During reconnects it replays missed events.
- Monitor Worker requests, Durable Object duration, storage reads and writes in Cloudflare’s dashboard. The application logs aggregate admission counts and full-room events. Avoid collecting raw URLs or headers containing invitations or credentials.
- The admission limit bounds game activity but cannot guarantee an account-wide usage ceiling. Other services, invalid requests and reconnects also consume resources. On Workers Free, [Cloudflare’s daily quotas](https://developers.cloudflare.com/durable-objects/platform/pricing/) can interrupt online play. Check account usage before changing plans.

## Release from GitHub

Pushes to `main` and pull requests [run checks](../.github/workflows/ci.yml). Only publishing a stable GitHub Release starts the [deployment workflow](../.github/workflows/release.yml). Pushing a tag, saving a draft or publishing a prerelease leaves production alone.

### One-time setup

1. Deploy the Worker once using the manual steps above. In [Cloudflare account API tokens](https://dash.cloudflare.com/?to=/:account/api-tokens), grant [Individual Workers → Editor](https://developers.cloudflare.com/workers/authorization/workers/) for this Worker only.
2. In GitHub **Settings → Environments**, create `production`. Under **Selected branches and tags**, allow only a **tag** rule matching `v*.*.*`. Restrict who can push release tags and change workflows to trusted maintainers.
3. Add `CLOUDFLARE_API_TOKEN` as an **environment secret**. Add `CLOUDFLARE_ACCOUNT_ID` and `GAME_URL` as **environment variables**. Use the public HTTPS origin without a trailing slash. Never paste the token into a release, commit or chat.

### Ship a version

From a clean checkout of `main`, push the intended commits and wait for **Check Red Line** to pass. Sign in with the GitHub CLI as a maintainer who can list environment secrets. Choose the next unused version and write player-facing notes in an ignored file such as `.release/notes.md`. Include any effects on saves and active tables.

```sh
npm run release -- v0.1.0
npm run release -- v0.1.0 --publish .release/notes.md
```

The first command checks readiness without publishing. The second repeats those checks, then asks GitHub to create the tag and release at the exact tested commit. The release tag determines the deployed version. GitHub Actions checks that the tag still points to the tested tip of `main` and the release is still **Latest**. It builds that commit, deploys it to Cloudflare and compares the live homepage and `/release.txt` with the uploaded files.

Watch **Actions → Deploy Red Line** through verification. A published release alone does not establish that the game is live. If a check fails before upload, fix the cause and rerun the failed job while the release is current. If verification fails after upload, inspect the public page and Cloudflare deployment history first. For a bad build, revert the offending change on `main`, run checks and ship a new version. Keep existing tags intact.
