# Reporting a security issue

Use **Security → Report a vulnerability** on GitHub when available. Otherwise, ask for a private contact channel in a new issue without including sensitive details. Keep affected saves, invitations, server names, credentials and reproduction details out of public issues.

In the private report, include the revision, environment, likely impact and smallest reproduction you can provide using a local copy and invented player data. Reports against the current default branch are the priority.

## Hosting safely

Share invitations only with trusted friends. A table contains player names, story and combat data, including the host character’s biography. Everyone with a valid invitation can see table history. Close the table if a link goes to the wrong person. Participants can retain copies after closing.

**[Cloudflare](docs/cloudflare.md)** uses twelve-letter codes. The host keeps a separate secret in the browser tab’s session storage. Only the host can close the table or publish story and combat outcomes. Guests suggest choices and propose moves that the host checks against the active encounter. The server stores the ordered history in a SQLite-backed Durable Object until the table closes, fills up or reaches its twelve-hour expiry. Treat browser session data, WebSocket headers and request paths as private. Keep them out of diagnostic logs and screenshots.

**[Private Docker and local development](docs/deploy.md)** use six-letter codes and an in-memory relay. Anyone with the code can send messages and close the table. The host role is coordinated by the game clients. Keep these servers behind access controls. Empty tables expire after twelve hours of inactivity and may be evicted sooner under load.
