# Design Spec

## Basis

- SR-001. Requirements approved within the direction.
- Authorities read: architecture-design, design-principles (11, 15, 17), `DESIGN.md` (rules 9, 11, 12), `TESTING.md` (the demo coverage row), design cases 21, 31 and 34.

## Data Contract (Principle 17)

| Surface | Change | Validation |
| --- | --- | --- |
| Stored (new) | `<app data>/person-profile.json`: `{ "avatarUrl"?: string }`. A new file, absent means no picture. **No existing data changes, no migration** | Store spec |
| GraphQL (new) | `personProfile: PersonProfile!` with `PersonProfile { avatarUrl: String }`. `setPersonAvatar(avatarUrl: String): PersonProfile!`: `null` or `''` clears; a value is trimmed; a definition-avatar address is refused as clear (669's `userAvatarInput`, the one input rule). Owner and phone may read (the GraphQL default) | Resolver spec |
| The picture file | Uploaded through the existing `POST /upload-file` (images to media storage) and served by the existing `/rest/files/*` (owner and phone; a peer gets 403). **No new route** | Existing route specs; a peer 403 check |
| Phone demo | `personProfile` answered (`avatarUrl: null`); `setPersonAvatar` listed as unreachable with the reason `settings` (the 670 lesson) | Demo coverage spec and demo build |

## Task Size And Architectural Risk

- Size: `Medium`. Server: a small profile owner, its store and GraphQL. Web: a Settings section, a person avatar component on 669's base, the feed wiring, the demo, docs.
- Risk: `Low`. It is additive: a new file and new operations, with the serving, access and upload reused. The privacy rule holds by construction (nothing in the agent paths reads the profile) and is tested.
- Escalation trigger: a path that builds agent input or transcripts needs the person's data, or the feed cannot tell a peer run.

## Design

| D | Owner | Change |
| --- | --- | --- |
| S-1 | New `autobyteus-server-ts/src/person-profile/` (`person-profile-store.ts`, `person-profile-service.ts`) | Reads and writes `person-profile.json` atomically (write then rename) in the app data folder. `getProfile()`, `setAvatar(input)` through `userAvatarInput`. Imported only by its GraphQL resolver, never by agent execution, memory, journals or transcripts (a boundary spec asserts the import graph) |
| S-2 | `api/graphql/types/person-profile.ts` | The query and mutation of the contract |
| W-1 | New `components/common/PersonAvatar.vue` | Same base as `DefinitionAvatar`: `useAvatarObjectUrl` resolves the address against the bound node and loads protected addresses with the credential in a header. Its fallback is today's sky person icon (moved here from `UserMessage`). Its slot sizes are as `UserMessage` today (36 px, round). Its accessible name is "You" |
| W-2 | New `stores/personProfileStore.ts` | Reads `personProfile` once per page (desktop and phone) and after this window's own save. `avatarUrl` is the one source for the rows |
| W-3 | `UserMessage.vue`, `AgentConversationFeed.vue`, `EventMonitorLatestRow.vue`, `AgentEventMonitor.vue` | `UserMessage` renders `PersonAvatar` with an `avatarUrl` prop; its own `<img>` and error state go. The feed passes the store's address, **or null when the run is on another node** (`remoteRunFileNode(runId)` is non-null, REQ-004) |
| W-4 | `pages/settings.vue` and new `components/settings/profile/ProfileSettings.vue` | A "Profile" section, first in the list. The preview is `PersonAvatar`; Upload and Change use `useFileUploadStore` with an image file picker (PNG, JPEG, WebP); Remove saves null. Texts are localized (en, zh-CN): "Your picture", "Shown beside your messages on this node, on the desktop and the phone." |
| W-5 | `demo/graphql/operations.ts`, `demo/graphql/unreachable-operations.json` | As the contract |
| D-1 | Docs: `autobyteus-web/docs/settings.md` (Profile), the conversation docs, `autobyteus-server-ts/docs/modules/` (a short `person_profile.md`, or a section in the existing personal-settings doc) | Where the picture lives, per node, the defaults, privacy |

## Change Scope

- In scope:
  - the files above and their specs;
  - a built-server E2E: GraphQL round trip, the peer 403, and no avatar in agent input, provider payload, trace or journal;
  - a probe: desktop and phone screenshots with a synthetic picture, including Team and stored runs.
- Left alone:
  - 669's definition avatars;
  - the run lists;
  - transcripts and agent inputs;
  - the phone's screens other than its conversation rows.
- Follow-ups: FU-001.

## Guidance

- **Synthetic picture only:** a coloured shape with a letter. Never a photo of a person.
- **Demo:** run the demo coverage spec and the demo build before handoff (TESTING.md row; the 670 lesson).
