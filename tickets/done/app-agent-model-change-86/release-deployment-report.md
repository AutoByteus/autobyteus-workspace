# Delivery / Release / Deployment Report

autobyteus-86. `task_size=Small`, `architectural_risk=Low`, direct route.

## Release / Publication / Deployment Scope

Finalize into `origin/personal`, then a beta.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` `1dd12584ed`
- Deviations from the guide and why: none so far
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`, `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `8fe116875f`
- Latest tracked remote base reference checked: `1dd12584ed`
- Base advanced since bootstrap: `Yes` (94 commits)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (branch was clean apart from untracked `*/dist/`)
- Integration method: `Merge`
- Integration result: `Completed`, `8581408dc1`, no conflicts. Commit validated before it: `ce4e74e821` (product source `f92a00678c`).
- Rerun plan (TESTING.md, Rerun by impact):
  - own: 12 files outside `tickets/`; incoming: 159; both: none.
  - Incoming work is autobyteus-925 (messages to a busy agent): server `agent-execution`, `autobyteus-ts` agent loop and terminal tools, web composer and stream services. No GraphQL, generated, contract, lockfile, Prisma or test-setup change on either side.
  - Step 1, cheap gates on `8581408dc1`: server build (rebuilt, stale after the merge), web typecheck PASS (production 0; test files 84, baseline 84), server typecheck PASS (production 0; test files 760, baseline 760), licensing, artifact hygiene, `check:test-catalog` (3783 files), `check:module-cycles` strict (target and base `1dd12584ed`, candidate `8581408dc1`, new pairs 0): all exit 0. `codegen:check` and `check:contract-dist`: not needed.
  - Step 2: nothing.
  - Step 3: the ticket's probes send messages through the Antigravity and AutoByteus backends the base changed, so all three were rerun: `configure-existing-conversation.mjs` 11/11, `api-e2e-runtime-folder-restart.mjs` 6/6, `api-e2e-team-conversation.mjs` 5/5.
  - Step 4: no incoming test drives a file this ticket changed.
  - Step 6: the phone case-ID spec, 5/5.
  - Stands: the web specs (IMP-03), the phone cases including `MSP-86-1` and its base control (API-07 to API-09), the setup probe (IMP-05), the `others` group (IMP-10).
  - Commands: `pnpm -C autobyteus-server-ts build`; `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck`; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `pnpm check:module-cycles`; `pnpm -C autobyteus-web test:nuxt tests/e2e/__tests__/phone --run --maxWorkers=2`; `node tickets/…/probes/<probe>.mjs --output-dir=<new>` under `env -i` with a scratch HOME. Logs: `/home/ryan-ai/hdd_drive/autobyteus_org/scratch-86-delivery/`.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases (final confidence 96%), the logs and screenshots it names, and the integrated reruns above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | IMP-04 log and `IMP-04-page.png`; `IMP-05-cannot-run.png` | Not running and unchanged: the sentence once above the first team; below the cannot-run notice | `Proven` |
| AC-002 | IMP-04 checks; `IMP-04-panel-after-save.png`; integrated rerun | Untouched, changed, after Save, reopened: same place | `Proven` |
| AC-003 | IMP-03 log (run 1, 1490 passed) and the new panel spec's cases; `MSP-86-1` facts | No "new work" note for an agent change; it shows by the Settings' Save | `Proven` |
| AC-004 | `API-07-phone-case.log`, `API-07-phone-setting-changed.png`, `API-08-base-control.log` | Count 1 in every state; the save-bar note only with a changed setting; the case fails on the base (count 0) | `Proven` |
| AC-005 | `IMP-04-page-zh.png`, `API-07-phone-chinese.png` | The approved Chinese sentence | `Proven` |
| AC-006 | The new panel spec and the phone spec (IMP-03) | No sentence without an agent or team | `Proven` |
| AC-007 | `API-10` log and `API-10-chat-after-switch.png`, `API-11` log; integrated reruns | Existing conversations keep runtime, model and folder, also after a restart; new ones take Configure's; a switch in the chat works | `Proven` |

- More evidence requested: none
- User check needed: `No`

## Release Decision

- Decision: `Beta`
- Decided by: the user's direction, recorded in `requirements-doc.md`, Delivery Conditions; the user, 2026-12-24: a new version after every ticket.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/applications.md`

## Ticket State Transition

- Ticket moved to `tickets/done/app-agent-model-change-86`: `Yes`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta. No stored data changes, so nothing else to undo.

## Repository Finalization, Release, Cleanup

Recorded after they ran, in the section added by the record commit.
