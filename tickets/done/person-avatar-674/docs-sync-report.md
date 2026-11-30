# Docs Sync Report — autobyteus-674 (person-avatar-674)

## Scope

- Ticket: `person-avatar-674` (Project Task `autobyteus-674`, requested by `/project_task_manager` for the founder, 2026-11-30): the person's own picture, per node, set in desktop Settings → Profile (REQ-001, REQ-002), shown beside their own messages ("You") in agent, Team and Org runs of that node, live and stored, on the desktop and the phone, with today's person icon when none is set or the picture fails to load (REQ-003); a run another node runs shows the icon (REQ-004); the picture and its address never reach a model provider, an agent's input, a transcript or a work journal, and it is served only through the node's authenticated route (REQ-005); the docs say where it lives and how to set it (REQ-006).
- Trigger: API-REV-001 `Pass` (96 %). `task_size` `Medium`, `architectural_risk` `Low`, route `Direct` (no architecture review, no code review, no test-code review).
- Bootstrap base reference: `origin/personal` `0fdf69b620`.
- Integrated base reference used for docs sync: `origin/personal` `0fdf69b620` (the base has not moved; no merge was needed).
- Post-integration verification reference: `evidence/delivery/` on the ticket branch; the release/deployment report lists it.

## Why Docs Were Updated

- Summary: the ticket wrote the change itself (the new server module doc `person_profile.md` and its index line; the web's "The person's picture" section in `agent_management.md` and "Settings: Profile" in `settings.md`). Delivery's review of the branch against the code found them accurate: the file `<app-data>/person-profile.json` and its shape, `personProfile` and `setPersonAvatar` and the input rule, the upload through `/rest/upload-file` and the serving through `/rest/files/*` with a peer refused (403), the architecture test that keeps the module's only importer the GraphQL resolver, `PersonAvatar.vue`, `personProfileStore.ts`, the 36 px and 22 px slots, and the `remoteRunFileNode(runId)` peer rule. **Delivery's own doc change is one clause in the phone doc** (below): it described the phone conversation's 22 px avatar without saying that the person's own rows now show their picture.
- Why this should live in long-lived project docs: a later change to message rows must keep the one avatar component and the peer rule, and a later reader of the node's data folder must know `person-profile.json` and that nothing but the GraphQL resolver may import the module (the privacy boundary of REQ-005).

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; rule 9 (no compatibility between versions); principle of one owner per fact | No change | The ticket applies them: one avatar component, one file per node, no migration (an absent file is no picture), no new route |
| `TESTING.md` | Test layers; "Fresh-start build"; the demo operation coverage rule; the rule added in autobyteus-673 (a removed or replaced behavior) | No change | Its rules cover the ticket: `autobyteus-web/generated/graphql.ts` is a build input, so API/E2E ran the fresh-start build (API-005); the new GraphQL operations needed the demo coverage and the demo build (delivery `DEL-05`, `DEL-10`); nothing was removed or replaced, so the autobyteus-673 row did not apply (the change is additive) |
| `RELEASE.md` | Finalization and release rules | No change | Read from the branch; unchanged by the ticket |
| `autobyteus-server-ts/docs/modules/person_profile.md`, `modules/README.md` | The new module and its index | Updated in the ticket (kept) | Scope, TS source, the file, GraphQL, the picture file's route and access, privacy |
| `autobyteus-web/docs/agent_management.md` ("The person's picture"), `settings.md` ("Settings: Profile") | The avatar component and the Profile section | Updated in the ticket (kept) | Component, store, slots, the peer rule; Upload, Change, Remove, the failure line, `?section=profile` |
| `autobyteus-web/docs/remote_access.md` (line 27, the phone conversation) | It describes the phone's 22 px avatar and name per speaker turn | **Updated by delivery** | One clause: on the person's own messages ("You") the avatar is their picture from Settings → Profile when the node has one, else the person icon; a run another node runs shows the icon; the phone has no Profile section |
| `autobyteus-server-ts/docs/features/remote_access.md`, `autobyteus-server-ts/docs/design/node_access_model.md` | Route permissions: whether the picture needs a new entry | No change | No new route: the picture is an uploaded media file served by `/rest/files/*`, a family the docs already list for the owner and the phone; a peer's request is refused (the ticket's `person-picture-access.test.ts` with the real gate) |
| `GLOSSARY.md` | Whether "Person profile" needs a term | No change | The ticket's docs name the concept in plain words where it is used; the glossary's "Personal setting" is a different thing (a definition's), which `person_profile.md` says in its first paragraph |
| `autobyteus-web/docs/agent_execution_architecture.md`, `chat.md`, `agent_artifacts.md` | Whether they describe the "You" row | No change | They mention `UserMessage` for hydration and `@Name` rendering, not the row's avatar |
| `autobyteus-web/demo/graphql/unreachable-operations.json` rule (`remote_access.md` line 221) | The ticket lists `SetPersonAvatar` as `settings` | No change | The rule is already documented; the `settings` reason already covers "the phone has no Settings page for its node" |
| `docs/design-cases.md` | A design case the ticket may add | No change | Nothing new was learned about a design: the ticket's design is a straightforward additive one |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/remote_access.md` | Behavior | The phone conversation's avatar: the person's own messages ("You") show their picture from Settings → Profile when this node has one (else the icon); a peer node's run shows the icon; the phone has no Profile section | REQ-003, REQ-004; API-002 (P-001, P-002) and API-003 (MSP-124) render it |

All statements were checked against the code on the branch (`person-profile-service.ts`, `person-profile-store.ts`, `person-profile.ts`, `PersonAvatar.vue`, `UserMessage.vue`, `AgentEventMonitor.vue`) and the evidence: API-002's phone screenshots (22 px, drawn, the Org member and Team member), API-003's MSP-124 (alpha's run shows alpha's picture; the peer run shows the icon; beta's picture is never requested).

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The person's picture is per node and display-only | One `person-profile.json` per node, a plain address of an uploaded media file; only the GraphQL resolver imports the module, so no agent, memory, journal or provider code can read it | `design-spec.md`; DEC-001; AC-004 | `person_profile.md` |
| A peer run shows the icon | The picture is this node's; another node's "You" is another person | DEC-003; REQ-004 | `agent_management.md`, `remote_access.md` |
| The picture's route and access | `/rest/upload-file` to upload, `/rest/files/*` to serve, owner and phone only, a phone's credential in a header | REQ-005 | `person_profile.md` |

## Discrepancies Recorded In The Ticket's Reports

- `follow-ups.md` FU-001 and FU-002: a message another node's owner posts into a run, and a delegated task's first message written by the delegating agent, are stored as ordinary user messages and render as "You". With this ticket those rows draw the person's picture. This is the base's rendering with the picture in the existing slot, so the docs describe it correctly (the picture shows beside every "You" row of a run on this node); the two follow-ups propose a structured sender.

## Final Result

- Result: `Updated` (one long-lived doc, `autobyteus-web/docs/remote_access.md`); the ticket's own doc edits were checked against the code and kept.
- Follow-up needed: `None` for docs.
