# Handoff Summary

## Summary Meta

- Ticket: `person-avatar-674` (Project Task `autobyteus-674`; requested by `/project_task_manager` for the founder, 2026-11-30)
- Date: `2026-11-30`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct (no architecture review, no code review, no test-code review); API/E2E `API-REV-001` `Pass`, confidence 96 %, no category below 90 %.
- Current Status: `Verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/person-avatar-674`, base `origin/personal` `0fdf69b620` at bootstrap; the base never moved, so there was no merge.
- Delivery rounds: `DR-001` delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (server, web, the phone demo; no contract package):
  - **The person's own picture, per node** (REQ-001, DEC-001): one file `<app-data>/person-profile.json` (`{ "avatarUrl": "/rest/files/images/<id>.png" }`, or `{}`), written atomically, no migration (an absent file is no picture). The picture is an ordinary uploaded media file: uploaded through the existing `/rest/upload-file`, served through the existing `/rest/files/*` (owner and paired phone; a peer's request is refused 403). No new route.
  - **Two GraphQL operations**: `personProfile` and `setPersonAvatar(avatarUrl)` (null or `''` removes it; a value is trimmed; a definition-avatar address is never the person's picture and removes it). `autobyteus-web/generated/graphql.ts` is regenerated and current (`codegen:check`). The demo node answers `GetPersonProfile` with null and lists `SetPersonAvatar` as unreachable (`settings`).
  - **Settings → Profile** (REQ-002, first in the Settings list): the picture, Upload, Change, Remove (PNG, JPEG, WebP; another type refused before upload; a failed upload or save keeps the last picture, en and zh-CN).
  - **The picture beside "You"** (REQ-003, REQ-004): one `PersonAvatar` component in the existing slot of `UserMessage.vue` (36 px round on the desktop, 22 px on the phone), for agent runs, Team members, Org members and stored runs; the node's picture is read once per page by `personProfileStore`, through `useAvatarObjectUrl` (a phone sends its credential in a header). A run another node runs shows the icon (`remoteRunFileNode(runId)`), and so does a missing or broken picture.
  - **Privacy** (REQ-005): only the GraphQL resolver imports the person-profile module (an architecture test, `person-profile-boundaries.test.ts`), so no agent, memory, journal, run-history or provider code can read it. With a picture set, the built-server e2e finds its address in no chat request the model received, no stream frame, no file of the run's memory or work journal; under the data root only `person-profile.json` names it.
  - **Docs** (REQ-006): the new `person_profile.md`, "The person's picture" in the web's `agent_management.md` and "Settings: Profile" in `settings.md`.
- Docs synced (`docs-sync-report.md`): the ticket's own edits checked against the code and kept; delivery added one clause to `autobyteus-web/docs/remote_access.md` (the phone conversation's avatar).
- Durable coverage: `tests/e2e/person-profile/person-avatar-built-server.e2e.test.ts` (PA-E2E-001, PA-E2E-002); `person-avatar-probe.mjs` (S-001, D-001 to D-003, O-001, P-001, P-002, B-001, R-001: desktop 1440×900 and phone 390×844); `mobile-person-avatar-cases.mjs` MSP-124 (two paired nodes, own run and peer run); server unit specs for the service and the picture's access behind the real gate (a peer 403); the architecture test; web specs for `PersonAvatar`, `ProfileSettings`, `personProfileStore`, `AgentEventMonitor.personAvatar` and the settings page.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-005) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 96 % (the 95 % default target met; no category below 90 %).
- Key evidence opened by delivery (details in `release-deployment-report.md`):
  - AC-001: PA-E2E-001 on a built server (upload → save → read back → the file → the bytes served → restart → the clears); the rendered Settings → Profile (the picture, Change and Remove, Profile first in the menu, screenshot opened).
  - AC-002: the probe on a real node, desktop and phone: agent, Team member, Org member and stored runs all show the picture; a broken address and Remove show the icon (phone Org member screenshot opened: the picture on the "You" row at 22 px).
  - AC-003: MSP-124 on two paired nodes: alpha's own run shows alpha's picture (5 "You" rows, drawn); the peer run on beta, after the phone's message reached beta, shows the icon on both "You" rows with no `src`, and beta's picture is never requested.
  - AC-004: PA-E2E-002's receipt (0 chat requests, 0 of 20 stream frames, 0 of 7 memory files and the journal hold the address; only `person-profile.json` names it), reproduced by delivery on its own build (`DEL-08`); the phone's request carries `Authorization: Bearer <phone credential>` with no key in the address (P-001); the peer 403 by the spec with the real gate.
  - AC-005: 669's avatar specs and the demo coverage pass; the demo build answers all 267 compiled operations.
- Integrated-state checks by delivery (`evidence/delivery/`): both typechecks at baseline (server 972 in 299 files, web 85 in 35 files, 0 production errors); `codegen:check` `generated/graphql.ts is current`; `check:contract-dist` `PASS`; both web guards and the literal audit `Passed`; the demo coverage spec 8 passed; the whole server unit suite 1119 files / 9306 tests; the whole server integration suite 93 files / 532 tests; the ticket's built-server e2e 2 passed on delivery's own build; the whole web suite 824 files / 6400 tests; the demo build `exit 0`. API/E2E's fresh-start release build (`generated/graphql.ts` is a build input): `install 0`, `build 0`, both release-job verify steps `0`, no tracked file changed.

## Residual Risks For The User

- **A delegated task's message and a peer owner's message show as "You" with your picture** (FU-002, FU-001; not urgent; the base's "You" rendering with the picture in its slot). A delegated task's first message, written by the delegating *agent*, is stored as an ordinary user message, so it renders as a "You" row, beside text you did not write. API/E2E saw it on a peer run (with the icon); on a local delegated run the picture is inferred from the code path (`AgentEventMonitor` passes the node's picture to every user row of a local run), not rendered. The fix is a structured sender in the input metadata (FU-001's, extended to agent senders by FU-002). In a shared setup, a peer owner's message would show this node's person's picture (DEC-005, decided).
- **The peer's 403 on the picture rests on a spec with the real gate and routes** (a probe cannot sign as a peer); it is the node's existing request gate, unchanged.
- **Not tested here:** signing, notarization, macOS x64, Windows, Linux and the Docker image (the release runners); a physical phone or the phone apps (headless Chrome at 390×844 stands in); a photograph (synthetic pictures only); a second desktop window of the same node (documented: it shows a change after its next page load).
- **Environment (outside this ticket):** none. API/E2E's `languageDetector.spec.ts` timeout at load 455 did not recur in the whole suite here.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet):

- **FU-001 (not urgent, the Solution Designer's):** a message another node's owner posts into a run here has no structured sender: give it `input_origin` with the node name and show it with that node's name and the icon instead of "You".
- **FU-002 (not urgent, API/E2E's):** a delegated task's first message (and an agent's `send_message_to` input) has no structured sender either: show it with the sending agent's name and avatar instead of "You" and the person's picture; extend FU-001's sender to agent senders.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. A release is available: `release-notes.md` holds the user-facing notes (no `## What you need to do`). `autobyteus-web/generated/graphql.ts` is a build input, and API/E2E's fresh-start build of the head passed.
