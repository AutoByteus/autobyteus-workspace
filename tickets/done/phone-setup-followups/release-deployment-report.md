# Delivery / Release / Deployment Report — phone-setup-followups

## Release / Publication / Deployment Scope

- Ticket `phone-setup-followups` (PFU-001 … PFU-005), `task_size: Medium`, `architectural_risk: High`, route `Reviewed`. Repository finalization into `origin/personal`. **No release** (see Release Decision).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the merged branch head (`origin/personal` @ `262545ca43` plus this ticket's PFU-005 and iOS-workflow-bullet edits). Read from the ticket worktree after the base refresh, not from the main checkout.
- Deviations from the guide and why: `None`.
- Proposed guide fixes, and whether the user agreed: `None`. One discrepancy found while reading it, which this ticket already fixed: the guide named a ticket branch pattern and a main-checkout path that did not exist (PFU-005, REQ-010). Delivery added one bullet for the hosted ATS test to the iOS part of the Workflow Reference (see `docs-sync-report.md`).

## Handoff Summary

- Handoff summary artifact: `tickets/done/phone-setup-followups/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/phone-setup-followups/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: written after the ticket branch held the integrated base and the rerun results below.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `b441ecbb5c`.
- Latest tracked remote base reference checked: `origin/personal` @ `262545ca43` (fetched at the start of delivery, and again before the final merge).
- Base advanced since bootstrap or previous refresh: `Yes`, 42 commits. Three first-parent merges plus their records: the beta.11 release (`a650d25c4b` version bump, `aabfedf64a` release record and `RELEASE.md` corrections), autobyteus-732 (`a53309f6f6`, application full-mode exit, with a migration-registry addition and a GraphQL change) and its record (`262545ca43`). Outside `tickets/`, 292 files differ between the bootstrap base and `262545ca43`.
- New base commits integrated into the ticket branch: `Yes`.
- Local checkpoint commit result: `Completed` — `d8da8ee294` (the code reviewer's CRR-005 records, ticket documents only), made before the merge. The untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` were left out.
- Integration method: `Merge` (`git merge origin/personal`), merge commit `ef5bd7be68`.
- Integration result: `Completed`. One conflict, `RELEASE.md` (Finalization Target, two hunks). Product decision the resolution made: both sides had fixed PFU-005's same lines. The ticket's `<ticket-branch>` commands and wording were kept, the base's release-request sentence ("create `finalize/<ticket-name>` from `origin/personal`…") was added to the same bullet, and the base's longer main-checkout wording (with "`git worktree list` shows it first") replaced the ticket's shorter text. `GLOSSARY.md` and both `localization/messages/*/settings.ts` merged without conflict (both sides edited them).
- Post-integration executable checks rerun: `Yes` — the plan, per TESTING.md "Rerun by impact → After a base refresh":
  - **Sets.** Own (merge base `b441ecbb5c` → `d8da8ee294`): 53 files, 33 outside `tickets/`. Incoming (`d8da8ee294` → `ef5bd7be68`): 697 files. Both: `GLOSSARY.md`, `RELEASE.md`, `autobyteus-web/localization/messages/en/settings.ts`, `…/zh-CN/settings.ts` (the last three are text-only; `RELEASE.md` is the resolved conflict).
  - **Step 1, cheap gates**, all on Node 22 at head `ef5bd7be68`, logs in `evidence/delivery/`: `pnpm -C autobyteus-server-ts typecheck` PASS (production errors 0; test-file errors 924 in 291 files = baseline 924 in 291); `pnpm -C autobyteus-web typecheck` PASS (0; 85 in 35 = baseline); `pnpm -C autobyteus-web codegen:check` PASS (`generated/graphql.ts` is current, the incoming side changed GraphQL); `pnpm check:contract-dist` PASS (an incoming contract package changed); `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` PASS; `ios-release-contract-check.py` PASS.
  - **Steps 2 and 3, tests of both sides and the ticket's own tests that exercise an incoming file:** the web `utils/phoneAccess`, `phoneAccessStore.spec.ts`, `components/settings/phone`, `utils/__tests__/nodeEndpoints.spec.ts` (the incoming side added `runningApplicationsWs` to `NodeEndpoints`, which `phoneAccessStore.ts` reads), `localization` catalogs, `pages/__tests__/settings.spec.ts`: 28 files, 175 tests PASS. The incoming `layouts/__tests__/settings.spec.ts` no longer exists after the merge (autobyteus-732 deleted the file); the page spec stands.
  - **Step 5, layer setup:** the incoming side changed `autobyteus-server-ts/tests/setup/prisma-env.ts`, so all of the ticket's own server tests were rerun: `tests/unit/remote-access` and `tests/unit/node-access` (a superset of the ticket's three unit files): 25 files, 212 tests PASS; `tests/e2e/remote-access` (includes `phone-access-running-routes.e2e.test.ts`) under `env -i PATH HOME=<new temp dir> TMPDIR`: 2 files, 14 tests PASS. No `pnpm-lock.yaml`, dependency, vitest or Nuxt configuration change came in; `autobyteus-web/package.json` changed only the version and two script lines.
  - **Step 4, incoming tests that exercise a ticket file:** none found. No incoming spec references Phone Setup, the remote-access route or the network admission (a search of the incoming spec files).
  - **Step 6, lists both sides add to:** the phone-probe case IDs and `released-migration-order.json` were changed by only one side (autobyteus-732 added an application-folders migration; this ticket adds none), so no list was rerun.
  - **What stands.** The server E2E suite, the whole web suite, the whole server unit suite and the integration suite stand with the commits they passed on (TESTING.md: a large merge is not a reason to rerun them). The two iOS CI runs (`47624441721` red, `47627455646` green) predate the merge; no file under `autobyteus-ios/` or `.github/` came in with the base (`git diff 02f05e518a HEAD -- autobyteus-ios .github` is empty on the base's side), so they stand. The live Serve read (API-01) reads this computer's Tailscale, not the base's code, and the files it exercises did not change on the incoming side.
- Post-integration verification result: `Passed`.
- No-rerun rationale: not applicable (reran).
- Delivery edits started only after integrated state was current: `Yes`. The docs edits, `release-notes.md`, `docs-sync-report.md` and `handoff-summary.md` were written after the merge and the reruns.
- Handoff state current with latest tracked remote base: `Yes` (rechecked before the final merge, below).
- Blocker (if applicable): None.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the API/E2E execution report (API-REV-002 `Pass`, final confidence 94%, no category below 90%; the rubric's default 95% target is missed by one point, with the one limiting row — user-surface — cosmetic and weighed upstream); its API-01 rerun log (`evidence/API-01-rerun-round2-tailscale-serve-fix-verified.log`, lines 33–35, 52: the real route's body equals the real `tailscale serve status --json`, `RESULT: PASS`, under a hand-built copy of the production environment); the implementation handoff's Checks Run (`Reused` cases IMP-01…IMP-17); the test review CRR-005 (`Pass`, no findings); the two iOS CI runs, which I read on GitHub Actions myself (below); and my integrated-state reruns (above).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-002 (critical; ATS allows the four ranges) | IMP-10 (red) and IMP-11 (green); GitHub Actions run `47624441721` job `146002954948` on `eb5730d7de`, run `47627455646` job `146012580584` on `02f05e518a` (the iOS code is unchanged since); `evidence/` carries the implementation's extracts | Red: `100.64.0.10: code -1022` and `100.127.255.10: code -1022` (refused on the base), failing `XCTAssertNotEqual … must not be refused by ATS` twice. Green: `TransportSecurityPolicyTests` passed with `10.255.0.10`, `100.127.255.10`, `100.64.0.10`, `172.31.0.10`, `192.168.255.10` all `-1001` (timed out, so not refused), and `** TEST SUCCEEDED **` for core and smoke | `Proven` |
| AC-003 (critical; everything else still refused) | Same green run | `203.0.113.10: -1022`, `100.128.0.10: -1022` (just outside `100.64/10`), `ats-check.autobyteus.example: -1022` | `Proven` |
| AC-004 (critical; the contract check fails on a wrong exception set) | IMP-12 (the mutation harness, five mutated copies); my run of `ios-release-contract-check.py` on the merged head | Unmutated: exit 0; five mutations (fifth range, a range removed, `NSAllowsArbitraryLoads`, an extra key, the workflow's `-only-testing` removed): each exit 1 with its message (implementation handoff's IMP-12). Merged head: `iOS release contract checks passed.` | `Proven` |
| AC-005 (not critical; a real device opens a node over Tailscale/Wi-Fi) | — | The user's own check after the first TestFlight build with this change (DEC-003, by design; not a gate) | `User Check` (declared by the requirements as not a gate; not asked of the user now, because there is no build to check yet) |
| AC-006, AC-007, AC-008, AC-015 (critical; the port rules) | `tailscaleServeCommand.spec.ts` and `phoneAccessStore.spec.ts` (unit, measured Serve JSON from P-1); API-01 rerun log; `phoneAccessStore.spec.ts` "AC-007 (embedded window)" (API-02) | Unit rows for each state in D-4's table; live: the route returns `read` with all five real mappings (443→29695, 8443→8001, 8444→5193, 8445→4851, 8446→5233), equal to the real Serve state; rerun on the merged head: 14 + 26 tests pass | `Proven` |
| AC-009 (not critical; Serve unreadable → usual port + caution) | `phoneAccessStore.spec.ts`; `PhonesPanel.spec.ts` (the rendered caution line) | Passing on the merged head | `Proven` |
| AC-010 (critical; read-only) | `tailscale-serve-status.test.ts` (exact args `["serve","status","--json"]`, no shell); code review's structural check (CRR-002, CRR-004); the logs | No `tailscale serve` mutation command anywhere in the change or in any check; the unit test asserts the arguments | `Proven` |
| AC-011, AC-012, AC-013 (AC-011 and AC-013 critical; the phone-facing name) | `phoneNodeName.spec.ts` (14), `phoneAccessStore.spec.ts` AC-011 case; API-03 (real data); `phoneAccessStore.ts` | API-03: `REAL_AC011_RESULT NormyMac — Docker 8001`, the string the requirements name. AC-013: `phoneAccessStore.ts` only reads the registry (`nodeStore.getEntryById`) and calls no rename or update | `Proven` |
| AC-014 (critical; RELEASE.md) | `grep` of `RELEASE.md` on the merged head | No `codex/<ticket-name>`, `autobyteus_org` or `superrepo`; the commands use `<ticket-branch>`; `/Users/normy/autobyteus-org/autobyteus-workspace` exists (`git worktree list` shows it first) | `Proven` |
| AC-016 … AC-020 (critical; D-6, allow on a refusal) | `phoneAccessStore.spec.ts` (26 tests: allow, alternate re-check, write failures, timeout case), `phoneConnectionWays.spec.ts` (`wifiAllowOffer`), `PhonesPanel.spec.ts` (the refused remote node renders the status text, the Allow block and the enabled button) | All pass on the merged head. The mocked probe stands in for a second computer that refuses the network | `Proven` at the store and component level; the live second-node confirmation is a known, accepted residual (investigation P-3…P-5), not asked of the user |

- More evidence requested (from whom, what, result): `None`. The one defect API/E2E's own run found (API-01) was routed through the failure-origin review and fixed (IR-006, CRR-004 `Pass`) and the rerun passed.
- User check needed: `No`. The only user-only item is AC-005, which the requirements declare not a gate and which cannot be done before a build exists.
- User check reference, when needed: not applicable.
- Re-verification after later re-integration: `Not needed` unless the target moves again before the final merge (see Repository Finalization).
- Accepted unverified risks (`DEC-*`): `DEC-012` (the ATS proof is the decision, not reachability; AC-005 stays the device check). No other `DEC-*` accepts an unverified criterion.

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default (the user did not ask for a release in this ticket; the requirements' Non-Goals say "No App Store/TestFlight release as part of this ticket (the user decides a release)"). A release is available when the user asks: beta.11 is the latest, so `scripts/desktop-release.sh beta` would cut `v1.5.15-beta.12`. The `v*` tag would also start the iOS App Store Connect Release, which is how the ATS change reaches an iPhone or iPad. The user's earlier release request (beta.11) was for the already-merged LAN fix and is not this ticket's.

## Docs Sync Result

- Docs sync artifact: `tickets/done/phone-setup-followups/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `TESTING.md` (one cell, committed on its own as `docs(testing): …`), `RELEASE.md` (one bullet; plus the merge resolution of PFU-005's lines). The implementation stage updated the iOS README, `docs/ios_mobile_access.md`, `docs/android_mobile_access.md`, the server and web `remote_access.md` and `GLOSSARY.md`; `DESIGN.md` needs no change.
- No-impact rationale (if applicable): not applicable.

## Ticket State Transition

- Ticket moved to `tickets/done/phone-setup-followups`: `Yes`, after verification and before the final commit.
- Archived ticket path: `tickets/done/phone-setup-followups/`

## Version / Tag / Release Commit

- Not applicable: no release.

## Repository Finalization

- Bootstrap context source: the Solution Designer's handoff (`handoff.md`): worktree `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205`, branch `task/phone-setup-followups-20261205`, finalization target `origin/personal`.
- Ticket branch: `task/phone-setup-followups-20261205`
- Ticket branch commit result: `Completed`: `fb12d5eafa` (the delivery documents and the move to `tickets/done/`), on top of the base merge `ef5bd7be68`, the `docs(testing)` commit `77227df91d` and the checkpoint `d8da8ee294`. `RELEASE.md`'s bullet and the ticket documents are in that commit; the SDK `dist/` folders were not staged.
- Ticket branch push result: `Completed`: `git push origin task/phone-setup-followups-20261205`, `1d9b1ba423..fb12d5eafa`. The branch had been pushed earlier by implementation (the iOS dispatches need it on the remote). `scripts/check_secrets.sh origin/personal..HEAD` over the 13 commits of the branch against the target: PASS, no secrets, before this push
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`. `origin/personal` read `262545ca43` when delivery started, after the move to `tickets/done/`, after the ticket-branch push, before the merge and before the push (four fetches)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed` (the target had not moved since `ef5bd7be68` took it in)
- Target branch update result: `Completed`: `git checkout -b finalize/phone-setup-followups origin/personal` at `262545ca43`
- Merge into target result: `Completed`: `git merge --no-ff task/phone-setup-followups-20261205` gave **`f9d66598ca7cade343e5119001044e64db240e32`** (parents `262545ca43` and `fb12d5eafa`, no conflict). `scripts/check_secrets.sh` on the merged state over 14 commits: PASS. The merge changes 34 files outside `tickets/` relative to `262545ca43` (the ticket's own 33, plus `TESTING.md`) and adds the archived ticket folder
- Push target branch result: `Completed`: `git push origin HEAD:personal`, `262545ca43..f9d66598ca`; `origin/personal` read back as `f9d66598ca`. GitHub printed its standing Dependabot notice for the default branch, unrelated to this change
- User's checkout of the target branch (path): `/Users/normy/autobyteus-org/autobyteus-workspace` (on `personal`, 0 local commits, 54 behind): `git merge --ff-only origin/personal` after the merge push took it from `aabfedf64a` to `f9d66598ca`. Its 2 untracked entries (`.claude/`, `task-plans/`) were the same before and after; nothing was stashed, reset, checked out or committed there. A second `--ff-only` after this record commit is stated in the terminal message
- Repository finalization status: `Completed`
- Blocker (if applicable): None.

## Release / Publication / Deployment

- Applicable: `No`
- Method: not applicable (`No release`)
- Method reference / command: not applicable
- Pipelines triggered and their results: none. The two `release-ios.yml` dispatches (publish off) ran earlier on the ticket branch for the ATS proof; they published nothing.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| `47503431123` (host precheck, `1a7559c46c`), `47618063469` (diagnostics, `8ecb28cdbf`), `47624441721` (red-first, `eb5730d7de`) | Not release failures: dispatches on the ticket branch (publish off), each failing for its designed or investigated reason (ticket history) | Implementation handoff, "PFU-002 history" | The alias-based approach was replaced (SR-006) and reverted | Superseded by the green run `47627455646` |

- Published artifacts checked against what the release should produce: not applicable.
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` for this finalization. `release-notes.md` is in the archived ticket for whichever release carries the change.
- Blocker (if applicable): None.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205`
- Worktree cleanup result: `Completed`: `git worktree remove --force` from the user's checkout. Before it, `git status` of the ticket worktree showed only the two untracked generated `*/dist/` folders (build output, never committed: `RELEASE.md`), and the ticket head `fb12d5eafa` was already in `origin/personal`
- Worktree prune result: `Completed`: `git worktree prune`; `git worktree list` no longer shows the ticket, and its directory is gone
- Local ticket branch cleanup result: `Completed`: `git branch -d task/phone-setup-followups-20261205 finalize/phone-setup-followups` (both merged); none left
- Remote branch cleanup result: `Completed`: `git push origin --delete task/phone-setup-followups-20261205` (the branch had been pushed for the iOS dispatches; its head is in `origin/personal`)
- Blocker (if applicable): None.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/in-progress/phone-setup-followups/release-notes.md` (user-facing, no internal IDs, no "What you need to do" section: nothing for users to do).
- Archived release notes artifact used for release/publication: not applicable (no release); `tickets/done/phone-setup-followups/release-notes.md`.
- Release notes status: `Updated`

## Deployment Steps

Not applicable: this repository deploys no hosted service, and no release was requested.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (no schema or persisted-data shape changed; the incoming autobyteus-732 migration is the base's, not this ticket's).
- Delivery action required: `None`
- Result and evidence: `api-e2e-execution-coverage-report.md`, "Persisted-Data Transition Checks".
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: not applicable.

## Verification Checks

- Listed in "Initial Delivery Integration Refresh" and "Verification". Logs: `tickets/done/phone-setup-followups/evidence/delivery/` (`_summary.txt` names every step and its exit code).

## Rollback Criteria

- Nothing is released. After the merge, a problem found in the finalized code is fixed by reverting the merge commit on `personal` (a new commit), since an unreleased change has no installed copies. A released build is never downgraded by the updater: a defect found after a release is fixed forward in the next version (RELEASE.md, Rollback).

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes` (from the evidence)
- Repository finalization complete: `Yes` (merge `f9d66598ca` on `origin/personal`)
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes`, sent right after this record commit
- Terminal message/reference: the `Delivery Completed` message to `/solution_designer` that names this record commit
