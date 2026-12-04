# Delivery / Release / Deployment Report — autobyteus-22 (small follow-ups: A, B, C, D.1, D.2, E)

## Release / Publication / Deployment Scope

Finalize onto `origin/personal` once the Project Task Manager says go (CON-005). No release, tag or deployment. D.3 is not part of this delivery.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `4a8c53c0f4` (2026-12-03), read in the ticket worktree after integrating origin/personal `02f76dacb0`
- Deviations from the guide and why:
  - Ticket branch name `fix/autobyteus-22-small-follow-ups`, not `codex/<ticket-name>`: the branch was created that way at bootstrap. The finalize branch will be `finalize/autobyteus-22-small-follow-ups`.
  - The merge waits for the PTM's go-ahead (CON-005), a constraint of this ticket that the guide does not have.
- Proposed guide fixes: none. CON-002 forbids guide edits without the founder's yes.

## Handoff Summary

- Handoff summary artifact: `tickets/in-progress/autobyteus-22-small-follow-ups/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: merge plan for the PTM in `merge-plan.md`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `4a8c53c0f4`
- Latest tracked remote base reference checked: `02f76dacb0` (fetched 2026-12-04)
- Base advanced since bootstrap or previous refresh: `Yes`, by 202 commits to `c0f7cfe7b0`, then by autobyteus-54 to `02f76dacb0` while the reruns were going
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed`. `6649cb8ee5` commits the code reviewer's CRR-004 documents, which were not yet committed.
- Integration method: `Merge`. `6baae4664f` merges origin/personal `c0f7cfe7b0`; `3fcfdcc0a2` merges `02f76dacb0`.
- Integration result: `Completed`, no conflicts. Two files were changed by both sides, in separate hunks: `autobyteus-server-ts/docs/modules/agent_execution.md` (base: the autobyteus-688 admission-time paragraph; ticket: the not-signed-in section) and `autobyteus-server-ts/tests/e2e/runtime/grok-build-runtime-replay.e2e.test.ts` (base: projection queries moved to `agentRunHistoryPage`; ticket: the AC-012 expectation).
- Rerun plan for the integrated base commits (reusing-test-results.md; merged commit `3fcfdcc0a2`, validated before it `e59cd3e6b5` plus ticket documents up to `6649cb8ee5`). Every command ran in the worktree with Node 22.23.2 and pnpm 10.28.2 (corepack), after `pnpm install --frozen-lockfile` and `pnpm -C autobyteus-server-ts prebuild` on the merged tree.
  1. **Cheap whole-tree checks:**
     - `pnpm -C autobyteus-server-ts typecheck`: production errors 0; test-file errors 925 in 291 files, at the baseline (`DEL-01`; after refresh 2 `DEL-08`, same result).
     - `pnpm -C autobyteus-web typecheck`: production errors 0; test-file errors 85 in 35 files, at the baseline (`DEL-02`).
     - `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:contract-dist`: exit 0 each, "PASS: the tracked dist/ of 3 contract packages matches their source" (`DEL-03`).
     - Web guards `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`: Passed (`DEL-07`).
  2. **Files resolved by hand:** none.
  3. **This ticket's tests whose code the base changed:** the base changed `agent-execution/domain` (`agent-run.ts`, `agent-run-event.ts`, the command-observer files), which the ticket's backend, converter and coordinator tests run on, and the Grok replay E2E file. Reran:
     - all 15 of the ticket's server unit and architecture test files, with the group-4 unit files below: `Test Files 19 passed (19)`, `Tests 396 passed (396)` (`DEL-04`);
     - E2E `grok-build-runtime-replay` (all 11 cases, ungated), `server-settings-graphql` and `run-projection-toolcalls-graphql`: `Test Files 3 passed (3)`, `Tests 30 passed (30)` (`DEL-06`);
     - the ticket's web specs (`NodeAccessNotice`, `NodeRow`, `phoneAccessStore`, `phoneConnectionWays`) with the web integration file below: `Test Files 5 passed (5)`, `Tests 55 passed (55)` (`DEL-07`);
     - `launchEnvironment.node-test.mjs`: `# pass 2`, `# fail 0` (`DEL-07`).
  4. **Incoming tests that exercise code this ticket changed** (base-changed test files that import the ticket's modules, and are not gated):
     - unit: `tests/architecture/application-framework-boundaries.test.ts`, `agent-run-input-row-order-runtimes.test.ts`, `stopped-tool-call-read-back.test.ts`, `standalone-application-host-lifecycle.test.ts` (in `DEL-04`, pass);
     - integration: `codex-command-failure-transport`, `team-agent-segment-admission`: `Tests 12 passed (12)` (`DEL-06`);
     - `pnpm test:conversation-order` (`test-support/conversation-order`): `Tests 52 passed (52)` (`DEL-07`);
     - web `codex-turn-lifecycle-native-to-live-projection.integration.test.ts`: pass (`DEL-07`).
     - Not rerun: the gated files (`RUN_AGY_FAILURE_E2E` `collaboration-contract-stories` and `agent-package-definitions-live-refresh`; the live Claude and Codex E2E files). The base side of these was delivered with them, and this ticket's side of the code they reach is covered by groups 3 and 4 above.
  - **Refresh 2** (`c0f7cfe7b0..02f76dacb0`, autobyteus-54 native tool search: `autobyteus-ts` tool search and one server application-tool file) touches no file and no module of this ticket. Reran only the server typecheck (`DEL-08`, pass). The web had no incoming change.
  - **Pre-existing failure:** `tests/agent-work-journal/services/work-journal-run-updater.test.ts` failed on the ticket's base (IMP-05/IMP-14, "TURN_STARTED has no valid turn origin"). It passes on the merged state, `Tests 6 passed (6)` (`DEL-05`), because the base fix `056f117a23` is now in.
  - **Stands:** every other recorded result of implementation (IMP-*) and API/E2E (API-01..18), as the execution report records them.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`. The docs edits were made after refresh 1. Refresh 2 touched none of the same files and brought no change to this ticket's areas.
- Handoff state current with latest tracked remote base: `Yes` (`02f76dacb0`). Fetch again before finalizing.
- Blocker: the merge hold (CON-005). This is not a defect.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's Acceptance-Criteria Proof and Cases (API-REV-002, final confidence 93%, every category ≥ 92%; the 95% default target is not met only because of DEC-012 and the user-only AC-D2a form, both recorded), the implementation's Checks Run, CRR-003/CRR-004, and the rerun plan above. Delivery opened the files below.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement (`Proven`/`Not Proven`/`User Check`/`Accepted Risk (DEC-*)`) |
| --- | --- | --- | --- |
| AC-A1, AC-A2 | API-03 `API-03-settings-graphql.log`; API-16 (report row, screenshots listed); DEL-06 rerun | `Tests 13 passed (13)`; the case saves both settings, refuses `codex`/`yes`, and refuses and hides `CUSTOM_ACCESS_TOKEN`, `OPENAI_API_KEY`, `…_SECRET`; passes again on the merged state | Proven |
| AC-B1, REQ-B3, QR-002 | API-04 `API-04-r2-codex-not-signed-in.json` and `.log` | `Tests 1 passed (1)`; per turn one `RUNTIME_NOT_SIGNED_IN` "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node.", `elapsedMs` 417, details "unexpected status 401 Unauthorized…", no "Reconnecting" | Proven |
| AC-B2 | API-17 `API-17-claude-live-no-credential.log` | `Tests 2 passed \| 2 skipped (4)` (PATH and SDK-bundled CLIs) | Proven |
| AC-B3 | API-02 `API-02-r2-grok-replay-ac012.log` (`Tests 1 passed \| 10 skipped`), API-05 `API-05-07-r2-container-probe.json`; DEL-06 (whole replay file on the merged state) | "(Grok Build said: Authentication required…" in 17 places in the probe JSON; no sign-in URL | Proven |
| AC-B4 | API-06 (same JSON) | the Antigravity CLI shared text in 15 places, with no "said" clause | Proven |
| AC-B5 | API-04 details, API-17, API-02/05 "said" clause, API-06 shared text only | as above | Proven |
| AC-B6 | API-07b in the probe JSON (exact text: "…cannot run there: Antigravity CLI isn't signed in on the node the agent would run on (sign in to Antigravity CLI in Settings → Agent Runtimes for that node), and Model Routing is off on node…"), API-18 `API-18b-gated-reruns-with-claude.log` (MR-06 ✓, `Tests 9 passed (9)`), API-05c/06c team members, API-15 desktop node | as described | Proven, apart from the live same-node fallback note: Accepted Risk (DEC-012) |
| AC-C1, AC-C2 | `IMP-C1-hdd-20-runs.log`, `IMP-C1-tmpfs-20-runs.log`, `IMP-C1-mutation-check.log` | 20 × "Test Files 2 passed (2)" in each; the mutation fails with "Timed out after 4000 ms waiting for: the re-armed watch." | Proven |
| AC-D1 | `API-09-d1-needs-connecting.png` (viewed); IMP-10 `Tests 9 passed (9)`; API-08 logs; DEL-07 rerun | the screenshot shows the new hint with "(the one with port 38967)" and `access-code --name <node>` | Proven |
| AC-D2a | `API-09-d3-phone-setup-tailscale-ready.png` (viewed) | Phone Setup for the node added at this computer's LAN address: Tailscale tab "Ready: Tailscale is on, on this computer." | Proven at the LAN address. At the Tailscale address: **User Check**. API/E2E tried; the desktop refuses a 100.x code until this computer's node has joined the user's tailnet (the user's account) |
| AC-D2b | IMP-07/IMP-10; DEL-07 rerun | unit pass | Proven |
| AC-D3 | — | not in this delivery (DEC-005 `Needs user`) | — |
| AC-E1 | `API-10-isolated-sandbox-doc-steps.log` | `"ok": true`, renderer "NoNewPrivs: 1 Seccomp: 2", `--no-sandbox` count 0 | Proven |
| AC-E2 | IMP-11 (`# pass 2`), API-10; DEL-07 rerun | pass | Proven |

- More evidence requested: `None`
- User check needed: `Yes`, for AC-D2a at the Tailscale address only. API/E2E showed it cannot be reached without the user's tailnet account. The user's own app receives the change only through a release. Delivery proposes that this check happen after the next release that carries the change, and asks the PTM and the user in the merge plan. The LAN-address form of the same rule is proven live.
- User check reference, when needed: pending the PTM's answer to the merge plan
- Re-verification after later re-integration: refresh 2 checked (server typecheck); fetch again before the merge

## Release Decision

- Decision: `No release`
- Decided by: the ticket (CON-005: "no release") and RELEASE.md's default

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/credential_proxy.md`, `autobyteus-web/docs/settings.md`, `autobyteus-web/docs/remote_access.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `No`. Pending the PTM's go-ahead and its answer on D.3 (merge plan).

## Version / Tag / Release Commit

Not applicable (no release).

## Repository Finalization

- Bootstrap context source: investigation-notes.md (finalization target origin/personal, merge hold) and RELEASE.md
- Ticket branch: `fix/autobyteus-22-small-follow-ups`
- Ticket branch commit result: the delivery documents are committed locally
- Ticket branch push result: not yet. It waits for the go-ahead; the Secret Gate runs first.
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Repository finalization status: `Blocked`, held by CON-005 until the Project Task Manager confirms
- Blocker: the merge hold (CON-005). Merge plan sent to the PTM.

## Release / Publication / Deployment

- Applicable: `No`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` now. `release-notes.md` is written for the next stable release.

## Post-Finalization Cleanup

- Pending finalization. The worktree and the local branch are removed after the merge. The untracked `*/dist/` folders are build output and are not committed.

## Release Notes Summary

- Release notes artifact: `tickets/in-progress/autobyteus-22-small-follow-ups/release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal`. No data migration, so a rollback is possible.

## Final Status

- Verification complete: `Yes` from the evidence; AC-D2a's Tailscale form is a user check, pending the PTM's and the user's decision on when it happens
- Repository finalization complete: `No` (held, CON-005)
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `No` (after finalization)
- Unresolved blocker: the merge hold (CON-005)
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No`
