# Person Profile

## Scope

The person's own profile on this node (autobyteus-674): their picture, shown
beside their messages ("You") on the desktop and on a paired phone. One profile
per node; nothing else (no display name). It is not a
[personal setting](./personal_settings.md): those belong to definitions.

## TS Source

- `src/person-profile/person-profile-store.ts`: the file.
- `src/person-profile/person-profile-service.ts`: reading and setting the
  picture; `getPersonProfileService()` binds it to the app data folder.
- `src/api/graphql/types/person-profile.ts`: the GraphQL type and resolver.

## The File

`<app-data>/person-profile.json`: `{ "avatarUrl": "/rest/files/images/<id>.png" }`,
or `{}` (no picture). An absent file is no picture; nothing is written before
the first save, and no migration exists. The write is atomic (written, then
renamed). An unreadable or malformed file reads as no picture, with a warning.

## GraphQL

- `personProfile: PersonProfile!` with `PersonProfile { avatarUrl: String }`.
- `setPersonAvatar(avatarUrl: String): PersonProfile!`: `null` or `''` removes
  the picture; a value is trimmed; a definition-avatar address
  (`/rest/definition-avatars/…`) is never the person's picture and removes it
  (the one input rule of
  `agent-package-definitions/domain/definition-avatar-address.ts`,
  `userAvatarInput`).

`personProfile` is on the phone list, so the owner and a paired phone may read
it. `setPersonAvatar` is the owner's: a phone may not set the picture (node
access model NA-7). A peer node may do neither.

## The Picture File

The picture is uploaded through the existing `/rest/upload-file` (PNG, JPEG,
WebP from Settings → Profile) and served through `/rest/files/*`. The owner and
a paired phone may read it; a peer node's request is refused (403), so a peer
never sees it. A phone reads it with its credential in the `Authorization`
header, never in the address.

## Privacy

The picture is for display only. Only its GraphQL resolver imports this module:
agent execution, memory, work journals, memory search and sync, run history,
team, org and collaboration code never do
(`tests/architecture/others/person-profile-boundaries.test.ts`). An agent's input, its
model requests, stored traces and work journal never hold the address
(`tests/e2e/person-profile/person-avatar-built-server.e2e.test.ts`).
