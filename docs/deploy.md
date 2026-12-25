# Run Red Line with Docker

For public hosting, use the [Cloudflare deployment](cloudflare.md).

Use Docker with Compose v2. The stack runs a static web server and a separate in-memory multiplayer relay. From the repository root, build both images and start the stack.

```sh
docker build --target game -t redline:latest .
docker build --target relay -t redline-relay:latest .
docker compose -f deploy/compose.yaml up -d
docker compose -f deploy/compose.yaml ps
```

Open [Red Line on this machine](http://127.0.0.1:5180/). The game image runs the rules tests and typechecks the production build. Run `npm run e2e` separately for the browser suite.

The [Compose file](../deploy/compose.yaml) binds the web service to loopback. To change the host port, set `REDLINE_PORT` in the shell or in an untracked `deploy/.env` file. Only the web service needs a host port. It routes requests under `/table` to the relay.

The default port is also used by `npm run dev`. If it is busy, start this stack on a different port from the repository root.

```sh
REDLINE_PORT=5190 docker compose -f deploy/compose.yaml up -d
```

Open [the alternate address](http://127.0.0.1:5190/). To check both services, open **Credits → Licenses and credits**, then return to **Play together → Open a table**. A six-letter code confirms the relay is responding. Close the test table.

## Playing with friends

Serve the game at the root of its own origin. Use a private HTTPS proxy with access controls for your group. Forward the whole origin to the loopback port, including the streaming responses under `/table`. Disable response buffering for those streams. Keep invitations private and avoid logging room codes or URLs. The relay trusts everyone with a room code. It has no accounts or separate host authentication.

Each browser stores its own saves per origin. [Back up your progress](playing.md#saves-and-notes) before changing the address, protocol or port. Replacing or stopping the relay ends every open table. After an update, everyone should reload the same build before reopening a table. For an upgrade, build the new images and repeat the Compose command. Keep the previous image pair under a version tag if you need to roll back.

To stop the stack, run `docker compose -f deploy/compose.yaml down`.

See the [security policy](../SECURITY.md) for how room access and retention work.
