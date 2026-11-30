# Handoff Summary

## Summary Meta

- Ticket: `agent-avatars-669` (Project Task `autobyteus-669`; requested by `/project_task_manager` for the founder, 2026-11-26 and 2026-11-28: "avatars so the product feels more human; the order is his")
- Date: `2026-11-28`
- Classification: `task_size: Large`, `architectural_risk: High`; route: reviewed (architecture review ARCH-REV-001 `Fail` (AR-001: a field given a second meaning kept its old consumers), ARCH-REV-002 `Pass`; source review CRR-001 `Pass`, CRR-002 `Fail` (CR-001: a picture replaced with the same size within the same whole second kept its old version), CRR-003 `Pass`; API/E2E `API-REV-001` `Fail` (F-1), `API-REV-002` `Pass`, `API-REV-003` `Pass`, final confidence 96 %, no category below 90 %; test-code review CRR-004 and CRR-005 `Pass`).
- Current Status: `Verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/agent-avatars-669`, base `origin/personal` `ea787a37b1` at bootstrap; the base never moved, so there was no merge.
- Delivery rounds: `DR-001` evidence requested from API/E2E; `DR-002` `Blocked` on a Local Fix sent to implementation; `DR-003` delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (server, web, two contract packages):
  - **A package can carry its picture** (REQ-001, REQ-002, DEC-001): one file `avatar.png`, `avatar.jpg`, `avatar.jpeg` or `avatar.webp` in an agent's, team's or org's folder (at most 1 MiB, its bytes of its type, one candidate; SVG and GIF are not read). It works the same for packages from GitHub and from a local folder, at import and at every update. A missing file is no picture; an invalid one is ignored with one `DEFINITION_AVATAR_IGNORED` log line and the fallback shows; nothing fails to load because of a picture. The picture is read with the definition, never copied or stored, and its hash is part of the definition's fingerprint, so replacing it reloads that definition.
  - **A new node route serves it** (`GET /rest/definition-avatars/:kind/:definitionId?v=<version>`): to the owner and phones (the credential in the `Authorization` header), a peer gets 403 and no credential 401. The path comes only from the definition the node read and a fixed file name, never from the request; the file is checked again before it is sent.
  - **The order is the founder's** (REQ-003, DEC-002): the user's picture, then the package's, then the fallback (initials for an agent, the team icon, the org icon). Two fields carry it: `avatarUrl` (what every client shows) and the new `userAvatarUrl` (the user's own picture, the only one the editors fill and save). The package's picture never becomes the user's; Remove is offered only for the user's own.
  - **One avatar component on every surface** (REQ-004, REQ-005, REQ-007): `DefinitionAvatar` in the existing slots on desktop (the Runs view, the Workspaces tree, the chat assistant row, workspace headers, cards and details, the editors) and on the phone's run list at every depth; copies of one definition show one picture, and run-tree rows carry their own `definitionId` (an optional field on the collaboration-stream contract, its tracked `dist/` rebuilt) so a row knows its definition. A peer node's rows have none and show the fallback (DEC-006).
  - **The phone reads each picture once** (REQ-006, DEC-004): one authorized fetch per address into one shared object URL, the credential in a header, never in the address.
  - **Found after the first pass, fixed:** the design would have let a form save the package's picture as the user's (ARCH-REV-001 AR-001: the `userAvatarUrl` split, design case 34); the picture cache keyed on size and modification time, so a picture replaced with the same size and the same whole-second time (tar keeps whole seconds) kept its old version (F-1, CR-001: it now keys on size, mtime, ctime and inode); one existing integration test pinned the old run-tree member shape (delivery DR-002, IR-003).
- Docs synced (`docs-sync-report.md`): the server's `agent_packages.md` (the cache identity), `features/remote_access.md` (the route's access), the team and org definition docs (a null `avatarUrl`), the web's architecture doc (the team glyph is the fallback), `remote_access.md` (the phone's rows) and `agent_management.md` (a failed read); kept from the ticket: `agent_definition.md`, `agent_package_definitions.md`, `personal_settings.md`, `agent_teams.md`, `agent_orgs.md` and design case 34.
- Durable coverage: `tests/e2e/agent-definitions/definition-avatars-github.e2e.test.ts` (AV-01, AV-02: a GitHub import and update with a fake GitHub); `definition-avatars-probe.mjs` (A-001 to A-003, D-001 to D-003, P-001 to P-003, R-001: a rendered same-size, same-time replace that fails on the old cache); `mobile-definition-avatar-cases.mjs` MSP-121 (a peer row); server unit specs for the reader (17), the address (18) and the route (9); web specs for the component, the store and the rows; the integration case F-1 rewritten to S-4's member shape.

## Delivery's rounds

- **DR-001 asked for the fresh-start build.** The contract packages' tracked `src/` and `dist/` and `generated/graphql.ts` are build inputs, and the proof (a build from a fresh clone) did not exist. API/E2E ran it on the final head and ran E-001, the installed-window case, on that build's app: the packaged `file://` window loads all 26 pictures from the node's route, and its bundled server holds IR-002's fix.
- **DR-002 found one failing test the change caused.** The whole server integration suite's `org-container-stored.integration.test.ts` F-1 asserted the run-tree member entries exactly; the ticket adds `definitionId` to them. Neither implementation (unit and web suites) nor API/E2E (unit and e2e suites) had run `test:integration`. It was a `Local Fix` for implementation (IR-003, a test-only change, CRR-005 `Pass`); the code reviewer recorded the same gap in his own re-run.
- **DR-003** reran the server typecheck and the whole integration suite (93 files, 534 tests, green), ran the demo build (below), finished the docs and finalized.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-007) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 96 % (the 95 % default target met; no category below 90 %).
- Key evidence opened by delivery (details in `release-deployment-report.md`):
  - AC-001: AV-02 with the replacement's time pinned, 10 of 10 (it was red 3 of 3 on IR-001); the rendered R-001 `?v=6978db30d5b2` → `?v=665fd6c71713` on the open desktop and phone, which fails on IR-001's cache (`"after": null`); the packaged app's bundled server serves Hub Manager at `?v=665fd6c71713`.
  - AC-004 and AC-005: the phone's run list screenshot (20 copies of the "crew" team show one picture, the Story Writer agent another), 25 rows all pictured with `distinctObjectUrls: 3` and one fetch per address, `Authorization: Bearer <phone credential>` and no key in any address; the installed window's screenshot (Hub Manager's replaced picture, the crew's picture); MSP-121 (a peer row falls back); the route's unit spec (a peer 403, none 401).
  - AC-002, AC-003: a 2 MiB PNG and text named `avatar.png` and `avatar.jpg` give one log line each and the definition loads; upload, save another field, Remove then save in the agent and team editors.
- Integrated-state checks by delivery (`evidence/delivery/`): both typechecks at baseline (server 972 in 299 files, web 85 in 35 files, 0 production errors); `check:contract-dist` `PASS`; the three contract packages' suites 24 / 40 / 14; the whole server unit suite `1117 files`, `9309 tests`; the whole server integration suite `93 files`, `534 tests` after IR-003; the e2e `agent-definitions` folder 37 passed; server and phone bundle rebuilt; the ticket's probe 10 of 10; MSP-121 `Pass`; the whole web suite 819 files, 6399 tests with two failures, both the base's; API/E2E's fresh-start build and E-001 on the final head (`Pass`).

## Residual Risks For The User

- **FU-001 breaks the next iOS release (not this ticket's):** `pnpm -C autobyteus-web build:mobile-web --demo`, the step `prepare-demo-web.sh --build` that `release-ios.yml` runs twice, fails because the mutation `SetUsageLimitSwitchEnabled` (autobyteus-646, on the base and not in `v1.5.15-beta.3`) is neither answered by the phone demo nor listed as unreachable. Delivery ran the build and saw exit 1. This ticket's own operations are answered. It must be fixed before a release or a build-only iOS run from this base.
- **C-3, by design (the code reviewer holds it; API/E2E measured it):** on the phone, a failed picture fetch, or a failed first read of a kind's pictures, shows the fallback until a reload or a definition change. The fallback is correct and nothing is lost.
- **C-4, three form files at the size limit:** `AgentDefinitionForm.vue`, `AgentTeamDefinitionForm.vue` and `AgentOrgExperience.vue`. The code reviewer counts them at 495, 499 and 493 lines ("just under the limit; the next change there needs a split"); a raw `wc -l` reads 535, 542 and 508, and they were 527, 537 and 506 on the base, so the ticket added 8, 5 and 2 lines. Not a finding; the next change to them should split them.
- **FU-002 (outside this ticket):** the node's shared user-file `ETag` (`"<size>-<floor(mtimeMs)>"`, autobyteus-574) has CR-001's weakness on every file route (workspace files, node files, references): a file replaced by one of the same size and whole-second time answers 304 to a client that revalidates. The avatar route is not affected, because its address carries the picture's hash.
- **Not tested here:** signing, notarization, macOS x64, Windows, Linux and the server Docker image (the release runners); a physical phone or the phone apps (the phone is headless Chrome); a realistic picture (synthetic ones only).
- **Environment (outside this ticket):** the whole web suite has two failures on the base: the demo operation coverage (FU-001) and the fixed-px font audit at `NodeRow.vue:39` (autobyteus-541's FU-001).

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet):

- **FU-001, urgent:** answer `SetUsageLimitSwitchEnabled` in the phone demo (or list it with its reason in `unreachable-operations.json`), so the demo build, the demo coverage spec and the whole web suite pass again. Delivery's finding added: the demo build fails, and the iOS release job runs it.
- **FU-002:** make the node's user-file `ETag` change when a file is replaced by one of the same size and whole-second time (add the change time and inode, as the avatar reader does).
- autobyteus-541's FU-001, the fixed-px font audit at `NodeRow.vue:39`, is recorded in that ticket's follow-ups and not repeated here.

## Release

- No release: no release was asked for and `RELEASE.md` makes none the default. A release is available: `release-notes.md` holds the user-facing notes (no `## What you need to do`). Fix FU-001 first.
