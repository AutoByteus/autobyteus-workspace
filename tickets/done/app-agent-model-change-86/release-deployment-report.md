# Delivery / Release / Deployment Report

autobyteus-86. `task_size=Small`, `architectural_risk=Low`, direct route.

## Release / Publication / Deployment Scope

Finalize into `origin/personal`, then a beta.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` `1dd12584ed`
- Deviations from the guide and why: none. Two notes: the pre-tag checks ran on the pushed merge `86c21f019a`; what the tag adds to it is one `tickets/**` record commit from autobyteus-925 (`0f25ddf902`) and the version bump. The first release smoke run was cut off when the application restarted (the user's update to beta.11) and was run again from the start.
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

## Repository Finalization

- Bootstrap context source: `requirements-doc.md` and `RELEASE.md`
- Ticket branch: `codex/autobyteus-86-app-agent-model-change`, last commit `ca4daa8eae`
- Ticket branch commit result: `Completed`
- Ticket branch push result: not pushed (the guide pushes the merged state only)
- Finalization target: `origin`, `personal`
- Target advanced after verification: `Yes`, `1dd12584ed` to `aa0e951327` (one `tickets/**` commit, no rerun needed), and after the merge to `0f25ddf902` (the same kind; the finalize branch was fast-forwarded to it before the release commit)
- Delivery-owned edits protected before re-integration: `Not needed` (committed)
- Merge into target result: `Completed`, merge `86c21f019a` (second parent `ca4daa8eae`); Secret Gate passed before the push
- Push target branch result: `Completed`
- User's checkout of the target branch (`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`): updated from `8fe116875f` to `6a9444ac13`, fast-forward only; its four untracked folders are untouched. Updated again after this record commit.
- Repository finalization status: `Completed`

## Checks Before Tagging (on `86c21f019a`)

- Desktop signing readiness: passed (run directly, and again by the release script).
- `check_licensing.py`, `check_repository_artifact_hygiene.py`: passed.
- Secret Gate, `v1.5.21-beta.11..HEAD`: 11 commits, passed.
- `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts prebuild`: passed.
- Extensions catalog check: built-in key equals the repository's; `catalog` holds the list and its `.sig`; `voice-input` listed.
- Applications listing check: built-in key equals the repository's; `listing` holds the list and its `.sig`; a built node verified it (`status: verified`, 2 entries).
- Grok plan before and after: complete answer with a reset time, no partial failure, under 80% used, on-demand use did not increase.
- Release smoke check: `PASS`, exit 0.

```
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.25)  PASS
grok        brand-new team member (2.0.25)                PASS
grok        different same-named skill (2.0.25)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.116)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.25)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS
commit    86c21f019a0140344a28bf78f02116c702cb054f
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
result    PASS
```

- Signed-in Grok 2.x turn (2.0.25): exit 0, the one selected test passed; instruction marker present, one successful `list_available_agents`, turn completed, recorded tokens equal to Grok's turn total.

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Command: `scripts/desktop-release.sh beta --branch finalize/app-agent-model-change-86 --no-push`, then push of the branch and the tag
- Release: `v1.5.21-beta.12`, release commit and tag `6a9444ac13`; 82 app-data migrations recorded, 0 new
- Pipelines triggered and their results:
  - Desktop Release `51866149730`: success, attempt 2
  - Android APK Release `51866149711`: success
  - iOS App Store Connect Release `51866149706`: success, TestFlight upload step succeeded
  - Server Docker Release `51866149635`: success

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop `51866149730`, Build macOS Intel x64 (job `160352870141`) | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; 0 steps | `gh run rerun --failed` after the run ended | success |

- Published artifacts checked against what the release should produce:
  - 30 files on the pre-release (27 and the WSL archive's description and two parts); GitHub "Latest" stays `v1.5.20`.
  - The four `latest*.yml` name `1.5.21-beta.12` and were uploaded after all six server package files.
  - Both server package descriptions verify against `autobyteus-server-ts/docker/server-package-signing-key.pem`; their archives' size and SHA-256 match.
  - Both WSL parts match the listed size and SHA-256 and are under the size limit. The parts were not rejoined here.
  - Docker `:beta` equals `1.5.21-beta.12` (`sha256:fe2d25e1f8ff`, amd64 and arm64); `:latest` unchanged.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Not required` for the beta (generated notes). No ticket in this beta needs a user action. `release-notes.md` is kept for the next stable.
- Not done: the beta was not installed or tried in the user's AutoByteus.

## Post-Finalization Cleanup

- Dedicated ticket worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-86-app-agent-model-change`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (ticket and finalize branches)
- Remote branch cleanup result: `Not required` (none pushed)
- Test data: `scratch-86-impl`, `scratch-86-api-e2e`, `scratch-86-delivery` and delivery's `/tmp` files removed. The logs and probe output that earlier reports point to in those folders are gone; the excerpts in `evidence/` remain.

## Verification Checks

See Verification and Initial Delivery Integration Refresh above.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release complete: `Yes`
- Applicable safe cleanup complete: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this record commit
