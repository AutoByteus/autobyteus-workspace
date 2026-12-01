# Delivery / Release / Deployment Report — codex-client-cleanup-lock (autobyteus-43)

## Release / Publication / Deployment Scope

Finalize `codex/codex-client-cleanup-lock` into `origin/personal`. No release, tag or deployment (see Release Decision). `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed` (ARCH-REV-003, CRR-001..CRR-004 present).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` as on `origin/personal` `b0b34c8fe0`, read in the ticket worktree after integration. This ticket does not edit it.
- Deviations from the guide and why:
  - The guide names the main checkout as `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` (macOS). On this node it is `/home/autobyteus/workspace/autobyteus-workspace`. Finalization ran in the ticket worktree, as the guide requires.
  - `gitleaks` was run from `~/.local/bin` because it is not on `PATH` (same tool and config).
- Proposed guide fixes, and whether the user agreed: `None`.
- Build-only release run: not required. The ticket touches no release workflow, packaging, runner or build step or gate. Its only source changes are server runtime code under `autobyteus-server-ts/src/`.

## Handoff Summary

- Handoff summary artifact: `tickets/done/codex-client-cleanup-lock/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/codex-client-cleanup-lock/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `b835c56f5c`
- Latest tracked remote base reference checked: `origin/personal` `b0b34c8fe0` (fetched 2026-12-01)
- Base advanced since bootstrap: `Yes`. It brought the v1.5.15-beta.6 release bump (`autobyteus-web/package.json` version only), autobyteus-684 (Org composer: `agentOrgContextsStore.ts` and web tests), autobyteus-685 Round A (web and remote-collaboration e2e test edits, a TESTING.md rule) and tickets. No changed file is under `src/runtime-management/codex`, `src/agent-execution/backends/codex` or any other module the ticket changes or its tests drive.
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed`, but after the merge rather than before it. The review chain had left `design-review-report.md`, `architecture-review-revision-record.md` (both untracked) and a one-line routing note in `handoff-sr003.md` uncommitted. The merge touched none of them, and they were preserved unchanged and committed as `b6d74ad462` straight after the merge. A checkpoint before the merge would have been the safer order; no content was at risk because the merge does not change files outside its diff.
- Integration method: `Merge` (`git merge --no-edit origin/personal` → `3f051b01f7`, no conflicts)
- Integration result: `Completed`
- Post-integration executable checks rerun: `Yes`. The plan follows TESTING.md "Rerun by impact". The diff `git diff --name-only ba415b8d24 b6d74ad462` holds only the base's files listed above plus this ticket's own documents. No API/E2E case (AE-01..AE-08) exercises those base files, and no shared foundation changed (no dependency or lockfile, schema, `autobyteus-ts`, contract package, harness or build configuration change: the only `package.json` change is the web app's version string). So all cases are **Still valid**. Step 5 still applies: both typechecks, plus one relevant check, the four unit files of AE-01:
  - `DEL-01-codex-units-merged.log`: `pnpm exec vitest run` on `codex-app-server-client-manager.test.ts`, `codex-app-server-client.test.ts`, `codex-thread-manager-lost-process.test.ts`, `available-agent-runtimes-concurrency.test.ts` with `--reporter=verbose` → `Test Files  4 passed (4)`, `Tests  35 passed (35)`, `exit=0`. These include `AC-001: a start during a close waits for that close, then starts a new generation`, `AC-002: after the process exits, the next lease starts a new generation although a holder never releases`, `AC-003: a close that cannot confirm the exit is retried (forced) by the next start, which starts only after the exit`, `AC-004: a startup that never settles does not block the folder once its process is ended`, `AC-005: refuses a start while the old process cannot be proved gone, with an actionable message, and tries again next time`, and `AR-005 (i), N-1: a crashed app-server whose group lives on is stopped at once …`
  - `DEL-02-web-typecheck.log`: `pnpm -C autobyteus-web typecheck` → `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS`, `exit=0`
  - `DEL-03-server-typecheck.log`: `pnpm -C autobyteus-server-ts typecheck` → `production errors: 0; test-file errors: 971 in 298 files (baseline 971 in 298 files)`, `PASS`, `exit=0`
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` (rechecked before the merge; see Finalization Record)
- Blocker: None

## Verification

- Evidence judged: `Sufficient`. API/E2E's final confidence is 95%, with no category below 90%, and every critical AC is directly proven. I opened the files for each critical criterion:

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-002 (critical) | AE-01 `evidence/api-e2e/AE-01-units.log` and my merged-state rerun `DEL-01`; live AE-03..AE-05 `AE-03-05-live-suite-round2-run.log`, `AE-05-LP-03-input-in-flight-summary.json` | Unit `AC-002: after the process exits, the next lease starts a new generation although a holder never releases` ✓ (DEL-01). Live: `Tests  3 passed (3)`. `exitLine … generation-exited-unexpectedly … pid=87076 code=null signal=SIGKILL holders=2`: the new generation started while the old holders remained | Proven |
| AC-003 (critical) | AE-01 / DEL-01 (manager unit tests: a `close()` that rejects; the next acquire succeeds after the forced exit) | `AC-003: a close that cannot confirm the exit is retried (forced) by the next start, which starts only after the exit` ✓ (DEL-01) | Proven (unit, the verification intent the AC names) |
| AC-004 (critical) | AE-01 / DEL-01 (manager unit tests: a startup that never settles) | `AC-004: a startup that never settles does not block the folder once its process is ended` ✓ (DEL-01) | Proven (unit, as the AC names) |
| AC-006 (critical) | AE-02 `AE-02-client-integration.log`; AE-04 | `(a) ends a process that ignores SIGTERM and stdin EOF` ✓, `(b) resolves only when a grandchild that holds stdout …` ✓, `(c) reaches the native child behind a forwarding wrapper` ✓, `(d) stops the remembered group after its leader exited` ✓; `Tests  8 passed \| 4 skipped` (the 4 skipped are another file's native multi-agent gate). AE-04 does the same with the real codex.js wrapper | Proven (POSIX). Windows is logic-tested only (RSK-002; the AC's alternate outcome, recorded upstream) |
| AC-007 (critical) | AE-03/04/05 (`AE-03-05-live-suite-round2-run.log`, `AE-03-LP-01-execve-summary.json`, `AE-05-…json`), AE-06 `AE-06-base-regression-check.log` | Real Codex on the built server, `kill -9` under two runs: `answerA OK`, `answerB OK` in LP-01 and LP-03. LP-03's lost input: `AGENT_COMMAND_ACK accepted` then `ERROR CODEX_APP_SERVER_CLOSED`, then B resumes and answers. On the base code the same suite fails with "Codex client generation for '…' has unresolved cleanup" (LP-03) and with `Timed out: LP-01: the exit is logged` | Proven, and the suite catches the incident |
| AC-001, AC-005 (High) | AE-01 / DEL-01 | Manager wait (scripted ~1 s close) and refusal message cases | Proven (unit) |
| AC-008 (Medium) | AE-03..05 live `generation-exited-unexpectedly` line with cwd, pid, code/signal, holders and cause; the other four events in unit tests | As above | Proven (the four events that real Codex cannot reach are unit-only) |
| AC-009 | — | The Solution Designer's result to the user | For the Solution Designer's terminal message |

- More evidence requested: `None`
- User check needed: `No`. Everything was proven on this host with real Codex. Nothing needs the user's accounts or nodes, and the user did not ask to check.
- Accepted unverified risks (`DEC-*`): none. RSK-002 (Windows) is the AC-006 alternate outcome, logic-tested, and recorded as a residual risk.
- Re-verification after later re-integration: see Finalization Record.

## Release Decision

- Decision: `No release`
- Decided by: the requirements doc lists "A release (the user's decision)" as Out Of Scope, and the release guide's default is "No release … when the user does not ask for one". The user did not ask for one. A release is available, and `release-notes.md` is ready for the next beta or stable.

## Docs Sync Result

- Docs sync artifact: `tickets/done/codex-client-cleanup-lock/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/codex_integration.md` (new subsection "App-server generations per folder", Validation Notes), `autobyteus-server-ts/docs/modules/agent_runtimes.md` (the Codex client hold paragraph).

## Ticket State Transition

- Ticket moved to `tickets/done/codex-client-cleanup-lock`: `Yes` (in the final ticket commit)

## Version / Tag / Release Commit

None (no release).

## Release / Publication / Deployment

- Applicable: `No`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (prepared for the next release)

## Release Notes Summary

- Release notes artifact: `tickets/done/codex-client-cleanup-lock/release-notes.md` (user-facing; no internal IDs)
- Release notes status: `Updated`

## Deployment Steps

None. A running node keeps the old behavior until it runs a release that contains this change; until then a locked folder recovers only by a server restart.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none (requirements: in-memory process management only)
- Delivery action required: `None`

## Rollback Criteria

- `git revert -m 1 <merge commit>` on `personal` restores the previous manager and client. Nothing is published.
- After a release: a regression in Codex runs sharing a folder (a run refused or stuck waiting, an app-server left running) would be fixed forward. The new log events name the folder and pid.

## Finalization Record

Repository finalization (RELEASE.md § Finalization Target, in the ticket worktree):

- Bootstrap context source: Solution Designer bootstrap (worktree `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock`, branch `codex/codex-client-cleanup-lock`, base `origin/personal`), the same as the guide's target.
- Ticket branch commit result: `Completed`. `74cb33b131` (delivery DR-001; ticket archived to `tickets/done/`).
- Artifact hygiene on the staged final state: `python3 scripts/check_repository_artifact_hygiene.py` exit 0 (longest path 200, pre-existing). No staged path uses a Windows-hostile character.
- Secret Gate before the first push of the ticket branch: `scripts/check_secrets.sh origin/personal..HEAD` → `scanning 19 commit(s)`, `PASS (no secrets found)`.
- Ticket branch push result: `Completed` (`* [new branch] codex/codex-client-cleanup-lock`).
- Finalization target: `origin` / `personal`.
- Target advanced after verification: `No`. `origin/personal` was still `b0b34c8fe0` at the fetch after verification and at the fetch right before the push.
- Re-integration before final merge: `Not needed`.
- Merge into target result: `Completed`. `git checkout -b finalize/codex-client-cleanup-lock origin/personal`, then `git merge --no-ff codex/codex-client-cleanup-lock` → `88ac6f7057` (parents `b0b34c8fe0`, `74cb33b131`). The Secret Gate on the merged state passed.
- Push target branch result: `Completed`. `b0b34c8fe0..88ac6f7057  HEAD -> personal`. No workflow runs on a push to `personal` (`gh run list --branch personal` shows only earlier `workflow_dispatch` runs).
- This record commit goes on top of `88ac6f7057` and is pushed after the same fetch-and-compare. The terminal message names its commit.
- User's checkout of the target branch (`/home/autobyteus/workspace/autobyteus-workspace`): it is on `personal` with no local commits. After the merge push, `git merge --ff-only origin/personal` was refused ("remove the file manually to continue"), so it stays at `a07767f4d0`. The cause is the stale, empty `.git/index.lock` dated 2026-11-21 06:48, with no git process running. Per the delivery rule it is left untouched and the lock is not deleted. It is retried after this record commit's push, and the result is in the terminal message.
- Repository finalization status: `Completed`

Post-finalization cleanup (after the record commit is pushed; the results are in the terminal message):

- Worktree: `git worktree remove --force /home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock`. The force is needed only for the untracked build output (`applications/brief-studio/dist/`, `autobyteus-application-{backend-sdk,devkit,frontend-sdk,sdk-contracts}/dist/`). Nothing else is untracked or modified. Then `git worktree prune`.
- Local branches: delete `codex/codex-client-cleanup-lock` and `finalize/codex-client-cleanup-lock` (both contained in `origin/personal`).
- Remote branch: `Not required` (`origin/codex/codex-client-cleanup-lock` is kept by convention).
- API/E2E's own `/root/.autobyteus-e2e/ae43/` is outside delivery's ownership. The execution report says API/E2E removes it after the test review passes; delivery does not touch it.
