# Deploying

The game runs on the Unraid box as one container of static files, at <https://unraid.taild6e7b.ts.net:8447> (tailnet only). [deploy/compose.yaml](../deploy/compose.yaml) is the stack; the box keeps its copy in the Compose Manager project `redline`. Saves are in each browser, tied to the address.

To ship a commit, from a clean checkout of it with the tests passing:

```sh
npm run build
sha=$(git rev-parse --short HEAD)
docker build -t redline:$sha .
docker save redline:$sha | gzip -1 | ssh unraid "gunzip | docker load && docker tag redline:$sha redline:latest"
ssh unraid 'cd /boot/config/plugins/compose.manager/projects/redline && docker compose -p redline -f compose.yaml up -d'
```

To go back, tag an older `redline:<sha>` as `latest` on the box and run the last line again.
