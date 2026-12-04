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
- **Refresh 3** (`5b5cf02824` merges origin/personal `130b3056fa`): the only incoming change is a ticket document (autobyteus-54's finalization record), so nothing reran for it.
- **The PTM's go-ahead conditions** (2026-12-04, agreed with the Mac PTM):
  1. Merge `130b3056fa`: done (`5b5cf02824`).
  2. Search the diff for TURN_STARTED and for every event the sign-in-failure paths create, and confirm `origin`:
     - autobyteus-695 (`4ee91427f6`, `1c5bb8da07`) is already in this ticket's base `4a8c53c0f4`, so the ticket was built on it.
     - The ticket's diff against `130b3056fa` has no line with `TURN_STARTED` or `origin`, and creates no `TURN_STARTED`.
     - The events it creates are only `ERROR`s:
       - Codex: `CodexSignInFailure` emits one local `ERROR` (`RUNTIME_NOT_SIGNED_IN`, `error_scope: "turn"`, `error_effect: "terminal"`, `turn_id`), then `markTurnFailed`. The handler drops Codex's own `TURN_COMPLETED`, failure and error for that turn. Codex's `turn/started` still passes through the base handler unchanged.
       - Claude: only the payload of the existing terminal turn `ERROR` changes (`buildClaudeTurnTerminalErrorEvent`). Claude's `TURN_STARTED` (`claude-session.ts` L460–463, base code) carries `origin`.
       - Grok Build, Antigravity CLI and the launch check create no events: they refuse before a run starts.
     - API-04/API-15 showed the run returns to idle and accepts the next message. Finding: none.
  3. Test runs:
     - The whole `tests/architecture` folder (15 files here): `Tests 75 passed (75)`.
     - The backend unit tests for claude, codex, acp, grok and antigravity: `Test Files 90 passed | 4 skipped (94)`, `Tests 1233 passed | 7 skipped (1240)` (`DEL-09`).
     - The load was 1.28, so the whole server unit suite also ran: `Tests 1 failed | 9877 passed | 4 expected fail | 10 skipped (9892)` (`DEL-10`).
     - The one failure is `tests/unit/application-agent-streaming/application-agent-runtime-source.test.ts`. It fails the same way on origin/personal `130b3056fa` in its own worktree, and both files are identical on the base and the ticket (`DEL-11`). It is the base's: autobyteus-688 `809acffadb` changed the team `subscribeToEvents` callback, and the test was not updated. Recorded as FU-010, urgent, sent to the Solution Designer.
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
- User check reference, when needed: the PTM's answer, 2026-12-04: "AC-D2a: merge now. The user checks Phone Setup for docker-8001 after the next release that carries this change. Record it as a check the user owes after the release." **The user owes this check after that release.** It is not a gate on this merge.
- D.3: the PTM's answer: archive this ticket as done for A to E; the PTM makes D.3 its own Task once the user answers DEC-005.
- Re-verification after later re-integration: refresh 2 checked (server typecheck); fetch again before the merge

## Release Decision

- Decision: `No release`
- Decided by: the ticket (CON-005: "no release") and RELEASE.md's default

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/credential_proxy.md`, `autobyteus-web/docs/settings.md`, `autobyteus-web/docs/remote_access.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, done for A to E (the PTM's answer on D.3)
- Archived ticket path: `tickets/done/autobyteus-22-small-follow-ups/`

## Version / Tag / Release Commit

Not applicable (no release).

## Repository Finalization

- Bootstrap context source: investigation-notes.md (finalization target origin/personal, merge hold) and RELEASE.md
- Ticket branch: `fix/autobyteus-22-small-follow-ups`
- The PTM's go-ahead: received 2026-12-04, agreed with the Mac PTM, on conditions 1 to 3 (above). Before any push, the results and the hash to push go to the PTM, which passes them to the Mac PTM.
- Ticket branch commit result: committed. The ticket is archived to `tickets/done/` in the final ticket commit.
- Ticket branch push result, finalize merge, Secret Gate results, target push and the user's checkout: recorded in the finalization record after the push. This file is part of the tree that is pushed, so it cannot hold its own merge hash.
- Finalization target remote: `origin`
- Finalization target branch: `personal`

## Release / Publication / Deployment

- Applicable: `No`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` now. `release-notes.md` is written for the next stable release.

## Post-Finalization Cleanup

- Pending finalization. The worktree and the local branch are removed after the merge. The untracked `*/dist/` folders are build output and are not committed.

## Release Notes Summary

- Release notes artifact: `tickets/done/autobyteus-22-small-follow-ups/release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal`. No data migration, so a rollback is possible.

## Final Status

- Verification complete: `Yes`, from the evidence. AC-D2a's Tailscale form is a check the user owes after the next release (the PTM's decision). DEC-012 is an accepted risk.
- Repository finalization, cleanup and terminal return: see the finalization record after the push.

## Finalization Record (after the push, 2026-12-04)

- The PTM's word to push: 2026-12-04. It had verified the parents of `bc04333976`, its tree and the 58 files, and told the Mac PTM.
- Secret Gate before the first push, `scripts/check_secrets.sh origin/personal..fix/autobyteus-22-small-follow-ups`: 36 commits, `PASS`, exit 0.
  - gitleaks 8.30.1 is not installed on this host. The official linux_x64 tarball was downloaded and its SHA-256 `551f6fc8…f2470eb` checked against the release checksums file. Deviation from RELEASE.md's `brew install`.
- Ticket branch push: `fix/autobyteus-22-small-follow-ups` → origin, a new branch at `5ad2bb5d51`.
- Fetched again: origin/personal still `130b3056fa`.
- Finalize branch: `finalize/autobyteus-22-small-follow-ups` = origin/personal plus `git merge --no-ff fix/autobyteus-22-small-follow-ups`. The merge is `bc04333976e45e8fb8195b75576c52b0cddcee4e`, with parents `130b3056fa` and `5ad2bb5d51`.
- Secret Gate on the merged state (`origin/personal..HEAD`): 37 commits, `PASS`, exit 0.
- Push of the target branch: `130b3056fa..bc04333976 → personal`.
  - After a fetch, origin/personal = `bc04333976`.
  - Tree check: the merge tree, the local branch-tip tree and the pushed ticket branch's tree are all `183718675d6724ca3c68c65dfaef57e249be3450`.
  - 58 files outside `tickets/`, as listed in `merge-plan.md`.
- User's checkout `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`, on `personal`, with no local commits:
  - Before the merge it was at `d3205f3ec9`, 365 commits behind. `git merge --ff-only --no-overwrite-ignore origin/personal` brought it to `bc04333976`.
  - Its 4 untracked entries (`.claude/`, `.codex/`, `computer-tools/`, `tickets/linux-electron-invisible-text/`) were left as they were.
- This record is a separate commit on top of the merge. It is pushed after its own Secret Gate, and the user's checkout is fast-forwarded again. The final hash is in the terminal message.
- FU-010 is the PTM's known base failure "D6 in autobyteus-725", owned by the Mac PTM, and needs no new Task (the PTM, 2026-12-04).
- Release: none (no release, per the PTM).
- Cleanup: the ticket worktree, the local ticket and finalize branches and the remote ticket branch are removed after this record is pushed. The scratch folder is removed too. The result is in the terminal message.
