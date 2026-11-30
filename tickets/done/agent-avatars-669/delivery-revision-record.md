# Delivery Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | code reviewer: ready for delivery after the test-code review CRR-004 `Pass` (2026-11-28), reviewed route, Large / High | N/A | **Evidence requested from API/E2E**: no fresh-start build of a change to the contract packages' tracked `src/` and `dist/`; docs sync, verification reruns, archive and finalization not started | `delivery-revision-record.md` |
| DR-002 | API/E2E: the DR-001 evidence delivered (API-REV-003, 96 %: the fresh-start build of the final head and E-001 on its app, both `Pass`) | DR-001 `Evidence requested` | **Blocked**: delivery's reruns on the final tree found one failing existing test, caused by the ticket (a Local Fix); docs sync partly done; archive and finalization not started | `delivery-revision-record.md`, `evidence/delivery/` |
| DR-003 | code reviewer: ready for delivery to resume after IR-003 (a test-only Local Fix, CRR-005 `Pass`) (2026-11-28) | DR-002 `Blocked` | **Delivered**: the whole integration suite green, the demo build run (it fails on a base operation: FU-001, urgent), docs corrected, ticket archived and finalized, no release | `docs-sync-report.md`, `handoff-summary.md`, `release-notes.md`, `release-deployment-report.md`, `follow-ups.md`, `evidence/delivery/` |

## Revision Entries

### DR-001 — First delivery round: evidence requested

- Delivery round and trigger: first delivery round; the code reviewer's handoff after CRR-004 (`task_size` `Large`, `architectural_risk` `High`, reviewed route). The handoff names "docs sync, finalization and release per RELEASE.md"; no document of the ticket asks for a release, so the release decision is `RELEASE.md`'s default (none).
- Triggering upstream report, verification, or evidence: `code-review-report.md` (CRR-001 `Pass`, CRR-002 `Fail` CR-001, CRR-003 `Pass`), `api-e2e-test-review-report.md` (CRR-004 `Pass`), `api-e2e-execution-coverage-report.md` (API-REV-001 `Fail` F-1; API-REV-002 `Pass`, confidence 95 %).
- Prior authoritative result: N/A
- Current authoritative result: `Evidence requested`. Delivery found one gap and sent it to API/E2E (below). Nothing was archived, pushed, merged or released.
- Docs sync report: `Not started`
- Handoff summary: `Not started`
- Release/publication/deployment report: `Not started`
- Integration and post-integration verification: `origin/personal` has not moved since the bootstrap base `ea787a37b1` (`git merge-base HEAD origin/personal` is that commit), so there is nothing to integrate. The Architecture Reviewer's two untracked documents were committed as a checkpoint (`53db7709af`). Delivery's own reruns wait for the evidence round, since the request below may change the code and API/E2E will run heavy builds.
- Verification (evidence judgement or user check) and finalization state: evidence judged `Insufficient` for one thing only. The ticket changes build inputs named in TESTING.md's "Fresh-start build": `autobyteus-collaboration-stream-contracts` (`src/run-tree-dtos.ts` and its tracked `dist/`), `autobyteus-team-stream-contracts` (`dist/`) and `autobyteus-web/generated/graphql.ts`. The rule, and RELEASE.md's "Build-only release run" section, make the fresh-start build API/E2E's proof for every change that touches a build input. Neither the execution report nor the implementation evidence holds one: implementation ran `check:contract-dist` and the contracts suite (IMP-002) and a worktree build (IMP-003), and API/E2E's installed app (E-001) was built in this worktree, on round 1's code, which is not a fresh clone. Every acceptance criterion is otherwise proven on the evidence opened so far.
- Terminal return to the Solution Designer: `Not yet eligible`
- Terminal return message/reference: N/A
- Why this baseline was recorded: delivery's first round stopped at verification, before any finalization.
- Next recipient/action: `/api_e2e_engineer` (handoff rule "evidence too weak"): the fresh-start build of the final head, and with the build's own app the installed-window case E-001 (the code reviewer's note: the installed app bundles a server built before IR-002). Delivery resumes (reruns on the final tree, docs sync, handoff summary, archive, finalization) as `DR-002`.
- Remaining blockers, rollback concerns, or untested scope: the gap above. Held, for the final message: C-3 (on the phone, a failed picture fetch or a failed first read shows fallbacks until a reload or a definition change; measured as designed), C-4 (three form files at the 500-line limit), FU-001, FU-002.

### DR-002 — Second delivery round, blocked on a Local Fix

- Delivery round and trigger: API/E2E's message that the DR-001 evidence passes (commit `72caadebba`, API-REV-003, 96 %). Delivery resumed on the unchanged tree: `origin/personal` was still `ea787a37b1`, and no product file had changed since `da2500e220`.
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md` (ENV-6, API-023 the fresh-start build of the final head, API-024 E-001 on its app); delivery opened `API-023-fresh-start/` itself: `build:electron:mac -- --arm64` from a fresh clone exit 0 (guards, literal audit, typecheck production 0 and tests at baseline 85 in 35), the Prisma and terminal-runtime verify steps exit 0, no tracked file changed by the build, E-001 `Pass` with 26 pictures all from `http://127.0.0.1:<port>/rest/definition-avatars/…`; the 11 `browserErrors` in its JSON are phone-page lines (the known 401 favicon and the C-3 case's aborted fetches), none on the desktop. That closes DR-001's gap.
- Prior authoritative result: DR-001 `Evidence requested`
- Current authoritative result: `Blocked`. Delivery's reruns found a failing test that the ticket's change caused; nothing was archived, pushed, merged or released.
- Docs sync report: `Not started` (the docs edits below are valid whatever the fix is, and are committed with this record)
- Handoff summary: `Not started`
- Release/publication/deployment report: `Not started`
- Integration and post-integration verification: no integration was needed (the base had not moved). On the tree: both typechecks at baseline, `check:contract-dist` `PASS`, the three contract packages' suites 24 / 40 / 14 passed, the whole server unit suite 1117 files / 9309 tests, the server e2e `agent-definitions` folder 37 passed, both rebuilds, the ticket's probe 10 of 10, MSP-121 `Pass`. Two base failures in the whole web suite, as API/E2E recorded (the demo operation coverage naming `SetUsageLimitSwitchEnabled`, autobyteus-646: FU-001; the fixed-px font audit at `NodeRow.vue:39`, autobyteus-541's FU-001). **One failure caused by the ticket**, below.
- The finding (`Local Fix`): the whole server integration suite has one failing test, `tests/integration/agent-org-execution/org-container-stored.integration.test.ts` "F-1: a Team unit's member leaving its Team is its row, tagged leaving, only while that Team unit runs". It expects `RunOwnAgentsReader.ownTreeOf`'s parts to contain the member entries exactly as `{ address, agentRunId[, leaving] }`; the ticket (design S-4) adds `definitionId` to every local member entry (`run-own-agents-reader.ts`: `...(member.agentDefinitionId ? { definitionId: … } : {})`), and to the part's own fields (`address`, `coordinatorAddress`, `kind`, `definitionId`). The product change is the approved behavior; the test pins the old shape and is untouched by the ticket. Nobody ran it on the change: implementation's IMP-002 lists the server unit and the web suites, API/E2E's cases the server unit and e2e suites, and `test:integration` is neither. `ticket-scope.md`: existing tests that assert behavior the change replaced are this ticket's, rewritten to the approved behavior.
- Verification (evidence judgement or user check) and finalization state: the acceptance criteria are `Proven` on the evidence opened (AC-001 to AC-007); finalization waits for the fix and a green integration suite.
- Terminal return to the Solution Designer: `Blocked` is not sent to the Solution Designer: this is a Local Fix, which goes to implementation.
- Next recipient/action: `/implementation_engineer` (handoff rule "a code Local Fix"): rewrite the test's expected members and part to the approved shape, run the whole `test:integration` suite (and look for any other test pinning a run-tree member or part shape), then the route continues as for any implementation change (the code reviewer's check of the test change). Delivery resumes as `DR-003` (docs sync report, handoff summary, release notes, archive, finalization), rerunning the integration suite on the final tree.
- Remaining blockers, rollback concerns, or untested scope: the Local Fix. Held, for the final message: C-3, C-4, FU-001, FU-002.

#### Docs edits made in DR-002 (valid whatever the fix is)

- `autobyteus-server-ts/docs/modules/agent_packages.md`: "An unchanged file (same size and time) is not read again" was IR-001's rule; IR-002 (CR-001) keys the cache on size, mtime, ctime and inode. Corrected, with why.
- `autobyteus-server-ts/docs/features/remote_access.md` (Route Permissions): definition pictures added to the owner-and-phone families, and a line for `GET /rest/definition-avatars/:kind/:definitionId` (a peer's credential 403, none 401).
- `autobyteus-server-ts/docs/modules/agent_team_definition.md` and `agent_orgs.md`: "a missing `avatarUrl` means no image" now says no configured image (a folder picture or the user's own still shows).
- `autobyteus-web/docs/agent_execution_architecture.md`: the team group glyph is the fallback of `DefinitionAvatar`; a Team's picture shows on every row of it.
- `autobyteus-web/docs/remote_access.md`: the phone's run list rows show the definition's picture (a peer's row the fallback; the credential in the header, once per address).
- `autobyteus-web/docs/agent_management.md`: a failed read of a kind's pictures stays on the fallbacks until the next announcement, save or reset, or a reload (C-3).

### DR-003 — Third delivery round, delivered

- Delivery round and trigger: the code reviewer's message that IR-003 (`893fd31d9c`, the Local Fix of DR-002, test only) passed the test-code review (CRR-005) and delivery resumes; the review docs are `2c0d8d5364`.
- Triggering upstream report, verification, or evidence: `api-e2e-test-review-report.md` (CRR-005, "Round 2"), `evidence/implementation/IMP-005-integration-test-shape.md` (the whole integration suite from 1 failed to 534 passed in 93 files), `code-review-revision-record.md` (the reviewer's own gap: his CRR-001 re-ran unit suites only).
- Prior authoritative result: DR-002 `Blocked`
- Current authoritative result: `Delivered`. Verification, docs sync, handoff summary, release notes, archive and finalization are done; the finalization commits are in the Finalization Record of `release-deployment-report.md`.
- Docs sync report: `docs-sync-report.md` (`Updated`: the cache identity, the route's access, the team and org definition docs, the architecture doc's team glyph, the phone's rows, the failed-read behavior)
- Handoff summary: `handoff-summary.md` (`Updated`)
- Release/publication/deployment report: `release-deployment-report.md` (complete; `No release`)
- Integration and post-integration verification: `origin/personal` still `ea787a37b1`; the product code equals `da2500e220`, and IR-003 changed one test file. Delivery reran the server typecheck (baseline) and the whole server integration suite (`93 passed | 21 skipped`, `534 passed`; DR-002: 1 failed). It also ran `pnpm -C autobyteus-web build:mobile-web --demo`, the demo build TESTING.md names the authority for changed GraphQL operations and `demo/**`: **exit 1**, `compiled but neither answered nor listed as unreachable: SetUsageLimitSwitchEnabled` (autobyteus-646, on the base, not in `v1.5.15-beta.3`; the file and the demo lists are not this ticket's; its own operations are answered). `release-ios.yml` runs that build twice, so the next iOS release or build-only run from this base fails there. Delivery marked FU-001 urgent and added the evidence (`DEL-08`). The other DR-002 results stand.
- Verification (evidence judgement or user check) and finalization state: `Sufficient`; AC-001 to AC-007 `Proven`; no accepted unverified risk; no user check.
- Terminal return to the Solution Designer: `Delivery Completed` after the record commit's push and the cleanup
- Terminal return message/reference: the `send_message_to` message to `/solution_designer`
- Why this baseline was recorded: the ticket's third and last delivery round.
- Next recipient/action: the Solution Designer verifies the receipt and sends the follow-ups (`follow-ups.md`: FU-001 urgent, FU-002).
- Remaining blockers, rollback concerns, or untested scope: none blocking. FU-001 must be fixed before a release or a build-only iOS run; C-3 (phone fallbacks after a failed read), C-4 (three form files at the size limit), signing and the other operating systems. Rollback: revert the finalization merge.
