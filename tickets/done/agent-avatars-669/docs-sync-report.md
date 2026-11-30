# Docs Sync Report — autobyteus-669 (agent-avatars-669)

## Scope

- Ticket: `agent-avatars-669` (Project Task `autobyteus-669`, for the founder: "avatars so the product feels more human; the order is his"): an agent, team or org package can carry its picture, a file `avatar.{png,jpg,jpeg,webp}` in the definition's folder (REQ-001, REQ-002); the order is the user's picture, then the package's, then the fallback (REQ-003); one avatar component on every desktop and phone surface, with copies of one definition showing one picture (REQ-004, REQ-005, REQ-007); the phone reads the picture with its credential in a header, once per address, and a peer cannot (REQ-006); the docs describe the convention (REQ-008).
- Trigger: API-REV-003 `Pass` (round 3, 96 %); test-code reviews CRR-004 and CRR-005 `Pass`; source review CRR-001 `Pass`, CRR-002 `Fail` (CR-001: a picture replaced with the same size within the same whole second kept its old version, API/E2E's F-1), CRR-003 `Pass`. Architecture review ARCH-REV-001 `Fail` (AR-001), ARCH-REV-002 `Pass`. `task_size` `Large`, `architectural_risk` `High`, route `Code Review` (reviewed).
- Bootstrap base reference: `origin/personal` `ea787a37b1`.
- Integrated base reference used for docs sync: `origin/personal` `ea787a37b1` (the base has not moved; no merge was needed).
- Post-integration verification reference: `evidence/delivery/` on the ticket branch; the release/deployment report lists it.

## Why Docs Were Updated

- Summary: the ticket wrote the convention itself (a "Package Pictures" section in `agent_packages.md`, an "Avatar" section in `agent_definition.md`, "Avatars" in the web's `agent_management.md`, and design case 34). Delivery's review of the branch against the code found what that left false or missing:
  - `agent_packages.md` said an unchanged picture "(same size and time)" is not read again. That was IR-001's rule: IR-002 (CR-001) keys the cache on size, modification time, change time and inode, because tar and other time-preserving tools replace a file with one of the same size and the same whole-second time;
  - the node's Route Permissions list (`features/remote_access.md`) did not name the new `GET /rest/definition-avatars/:kind/:definitionId` family, or how a peer and a request without a credential are answered;
  - the team and org definition docs said "a missing or null `avatarUrl` means no image", which is now only the config's value: a folder picture, or the user's own, still shows;
  - the web architecture doc said Team identity "uses this group glyph regardless of configured or delegated role", which is now the fallback of the one avatar component; a Team's picture shows on every row of it;
  - the phone doc's run list description did not say that rows show the definition's picture, with the credential in the header, a peer row the fallback;
  - the web's Avatars section did not say what a failed read of a kind's pictures does on the phone (CRR-001's C-3).
- Why this should live in long-lived project docs: a later change to the picture cache must keep the four-part identity (size and time alone silently keep an old picture), a later route must know the avatar route's access class, and a later row component must use the one avatar component or the order, the shared fetch and the fallback are lost.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; rule 9 (no compatibility between versions), Principle 11 (one owner per fact), Principle 15 (one word, one meaning), Principle 17 (data contract) | No change | The ticket applies existing rules: the optional `RunTreeRowDto.definitionId` is the contract as built (rule 9); `userAvatarUrl` gives the user's own picture its own field (case 34) |
| `TESTING.md` | Test layers; Fresh-start build; the demo operation coverage rule | No change | Its rules cover this ticket: contract packages' `src/` and `dist/` and `generated/graphql.ts` need the fresh-start build (API/E2E ran it: API-023), and changed GraphQL operations need the demo coverage check (delivery ran it: FU-001) |
| `RELEASE.md` | Finalization and release rules | No change | Read from the branch; unchanged by the ticket |
| `autobyteus-server-ts/docs/modules/agent_packages.md` | The package convention | Updated in the ticket; one rule corrected by delivery | "Package Pictures" (names, 1 MiB, signature, one candidate, `DEFINITION_AVATAR_IGNORED`, the route); the cache identity sentence |
| `autobyteus-server-ts/docs/modules/agent_definition.md`, `agent_package_definitions.md`, `personal_settings.md` | The GraphQL fields and the personal setting | Updated in the ticket (kept) | `avatarUrl` and `userAvatarUrl`, the input rule (`userAvatarInput`), `RunTreeRowDto.definitionId`; checked against `definition-avatar-address.ts` |
| `autobyteus-server-ts/docs/features/remote_access.md` | Route Permissions | Updated by delivery | The family and its access class |
| `autobyteus-server-ts/docs/modules/agent_team_definition.md`, `agent_orgs.md` | "Missing or null `avatarUrl` means no image" | Updated by delivery | Clarified to the config's value |
| `autobyteus-web/docs/agent_management.md` | The web's Avatars section | Updated in the ticket; one sentence added by delivery | `DefinitionAvatar`, `useAvatarObjectUrl`, `definitionAvatarStore`, the editors; delivery added the failed-read behavior |
| `autobyteus-web/docs/agent_teams.md`, `agent_orgs.md` | The team and org editors | Updated in the ticket (kept) | The editors hold only the user's own picture |
| `autobyteus-web/docs/agent_execution_architecture.md` | Team row identity | Updated by delivery | The group glyph is the fallback |
| `autobyteus-web/docs/remote_access.md` | The phone's run list | Updated by delivery | Row pictures |
| `docs/design-cases.md` | Design cases | Updated in the ticket (kept) | Case 34 (a field given a second meaning keeps its old consumers) |
| `autobyteus-web/docs/chat.md`, `FILE_RENDERING_AND_MEDIA_PIPELINE.md`, `modules/README.md` | They mention avatars or pictures | No change | `chat.md` says the avatar shows "only when the definition has one" and names the header avatar, both still true; the others do not describe definition pictures |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_packages.md` | Behavior | A picture is not read again while its identity is unchanged: size, modification time, change time and inode from one `lstat`; why size and time alone are not enough (CR-001); a replacement always changes the change time | IR-002's rule replaced IR-001's |
| `autobyteus-server-ts/docs/features/remote_access.md` | Contract | "definition pictures" among the owner-and-phone REST families; a line for `GET /rest/definition-avatars/:kind/:definitionId`: the default rule, the phone sends its credential in the `Authorization` header, a peer's credential gets 403 (NA-7: a peer reaches only the peer routes), none 401 | The route is new |
| `autobyteus-server-ts/docs/modules/agent_team_definition.md`, `agent_orgs.md` | Behavior | A missing or null `avatarUrl` is no configured image: the displayed picture is the definition's computed `avatarUrl`; a folder picture is not written into `team.md` | REQ-003, DEC-002 |
| `autobyteus-web/docs/agent_execution_architecture.md` | Behavior | Team identity's group glyph is the fallback of `DefinitionAvatar`; where the definition has a picture, every row of it shows it in the same slot | REQ-004, REQ-005 |
| `autobyteus-web/docs/remote_access.md` | Behavior | The phone run list's rows show their definition's picture, the same for every copy; a peer's row the fallback; the credential in the header, once per address | REQ-004, REQ-006 |
| `autobyteus-web/docs/agent_management.md` | Behavior | A failed read of a kind's pictures leaves the last addresses (or none) until the next announcement, save or reset, or a reload | CRR-001 C-3, measured by API/E2E (P-002, P-003) |

All statements were checked against the code on the branch: `definition-avatar-file.ts` (`FileIdentity`, `sameIdentity`), `definition-avatars.ts` (the route and its comment), the route's unit spec (a peer 403, none 401), `node_access_model.md` NA-7, `definition-avatar-address.ts`, `WorkspaceDelegatedRunRow.vue` (a task team row's `DefinitionAvatar` with the team icon as its fallback), `definitionAvatarStore.ts`, and the ticket's probe results (P-002 and P-003).

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The package picture's convention and cache identity | One file name set, 1 MiB, signature checked, one candidate, ignored with one log line, never copied; its hash is the version, and a replacement is detected by size, time, change time and inode | `design-spec.md` S-1, N-3; CR-001 | `agent_packages.md` |
| Two fields for two meanings | `avatarUrl` is for display; `userAvatarUrl` is the user's own picture, the one the editors fill and save | `design-spec.md` Data Contract; ARCH-REV-001 AR-001 | `agent_definition.md`, `docs/design-cases.md` (case 34) |
| One avatar component and one phone fetch | `DefinitionAvatar` on every surface; the phone reads a picture once per address with its credential in a header | `design-spec.md` W-items; DEC-004 | `agent_management.md`, `remote_access.md` |
| A peer's rows | A peer node's run shows the fallback; this node cannot vouch for or serve its definition's picture | DEC-006 | `agent_definition.md`, `agent_management.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The per-surface avatar renderers and the broken-image maps in `useRunHistoryAvatarState` | `components/common/DefinitionAvatar.vue` (its own broken-image handling) | `agent_management.md` |
| The editors saving a form's `avatarUrl` as the user's picture | `userAvatarUrl`, edited alone | `agent_definition.md`, `agent_teams.md`, `agent_orgs.md` |
| "Same size and time" as the picture cache's identity | size, mtime, ctime and inode | `agent_packages.md` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: docs changed (above).

## Delivery Continuation

- Result: `Pass` for the docs.
- Next delivery action: the verification record, handoff summary, release notes, archive, finalization.
- Notes: the ticket's follow-ups FU-001 (the demo coverage spec names `SetUsageLimitSwitchEnabled`, from autobyteus-646) and FU-002 (the node's user-file `ETag`, `"<size>-<floor(mtimeMs)>"`, has the same weakness as CR-001 on every file route) are in `follow-ups.md`; the avatar route's `ETag` comes from the same owner, `sendUserFile`, but its `?v=` address changes with the picture's hash (which CR-001's fix computes from a changed file), so a client that follows the address does not depend on the `ETag` to see a replaced picture.
