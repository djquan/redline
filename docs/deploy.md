# Deploying

The game runs on the Unraid box as two containers: static files, and the relay that lets friends play together. It is at <https://unraid.taild6e7b.ts.net:8447> (tailnet only). [deploy/compose.yaml](../deploy/compose.yaml) is the stack; the box keeps its copy in the Compose Manager project `redline`. Saves are in each browser, tied to the address.

The image builds the game and runs `npm test` itself, so it only needs Docker. The browser tests are not part of it; run `npm run e2e` before pushing.

To ship a commit, from a clean checkout of it:

```sh
sha=$(git rev-parse --short HEAD)
docker build --target game -t redline:$sha .
docker build --target relay -t redline-relay:$sha .
docker save redline:$sha redline-relay:$sha | gzip -1 | ssh unraid "gunzip | docker load && docker tag redline:$sha redline:latest && docker tag redline-relay:$sha redline-relay:latest"
ssh unraid 'cd /boot/config/plugins/compose.manager/projects/redline && docker compose -p redline -f compose.yaml up -d'
```

The `up` recreates the containers, which ends any table that is open. Copy [deploy/compose.yaml](../deploy/compose.yaml) to the box first if it has changed.

To go back, tag an older `redline:<sha>` as `latest` on the box and run the last line again.
