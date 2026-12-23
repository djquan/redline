# Deploying

The game runs on the Unraid box as two containers: static files, and the relay that lets friends play together. It is at <https://unraid.taild6e7b.ts.net:8447> (tailnet only). [deploy/compose.yaml](../deploy/compose.yaml) is the stack; the box keeps its copy in the Compose Manager project `redline`. Saves are in each browser, tied to the address.

Every push to `main` is tested on fw13 ([ci](../.github/workflows/ci.yml)). Nothing goes live until somebody presses the button: on GitHub, **Actions**, **release**, **Run workflow**. It refuses a commit whose tests have not passed.

The button runs `bin/release` from the `unraid-workspace` repo. It builds the images, copies them to the box, switches to them, and checks that this version answers and that a table can be opened. If that fails, it puts the old version back. A release recreates the containers that changed, which can end a table that is open.

If [deploy/compose.yaml](../deploy/compose.yaml) changed, the release stops until you tick the box that says you have looked at the change.

To release from a clean checkout on fw13 without GitHub:

```sh
npm ci
~/code/unraid-workspace/bin/release redline .
```

To go back later, tag an older `redline:<sha>` and `redline-relay:<sha>` as `latest` on the box, then run this:

```sh
ssh unraid 'cd /boot/config/plugins/compose.manager/projects/redline && docker compose -p redline -f compose.yaml up -d'
```
