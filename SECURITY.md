# Reporting a security issue

Use **Security → Report a vulnerability** on GitHub when available. Otherwise, ask for a private contact channel in a new issue without including sensitive details. Keep affected saves, invitations, server names, credentials and reproduction details out of public issues.

In the private report, include the revision, environment, likely impact and smallest reproduction you can provide using a local copy and invented player data. Reports against the current default branch are the priority.

## Hosting safely

The multiplayer relay is for trusted groups. Anyone with a room code can read the table history, send messages and close the room. The host role is coordinated by the game clients. Keep the service behind access controls, share invitations privately and close a table if a link goes to the wrong person.

A table contains player names, story and combat data, including the host character’s biography. The relay keeps this data in memory. Empty rooms expire after 12 hours of inactivity and may be evicted sooner under load. Closing the table removes it from the relay. Copies already received by participants can persist.

See the [deployment guide](docs/deploy.md) for loopback binding and proxy settings. Avoid logging request URLs, which can contain invitations and table codes.
