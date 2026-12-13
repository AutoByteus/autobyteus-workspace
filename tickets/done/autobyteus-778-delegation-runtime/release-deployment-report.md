# Delivery / release / deployment — autobyteus-778

## DR-001 — Blocked: integration conflicts (Local Fix)

Large / High, independent architecture, implementation and API/E2E test-code reviews. RELEASE.md at origin/personal 441b6f8666 (no deviation or proposed fix); finalize to origin/personal, no release requested (guide default). No version, tag, publication, deployment or release notes required. No persisted-data action (API-REV-004: directly usable).

## Initial integration refresh

In codex/autobyteus-778-delegation-runtime, validated product 0c4216d01b, API-REV-004 ad10751c49 and CRR-010 HEAD 2bfccf8753. No checkpoint needed: candidate committed. Two architecture review record edits remain unstaged; application SDK/devkit and Brief Studio dist/ outputs remain untracked. Do not stage either with the merge.

- git fetch origin personal; git rev-list --left-right --count HEAD...origin/personal → 60 / 123. Merge base a8d348cd22; incoming 441b6f8666f23acfccf567c8b7ab53580915dbbd.
- git merge --no-ff --no-edit origin/personal → stopped, two UU paths confirmed with git ls-files -u. MERGE_HEAD is the incoming revision. No merge commit yet. Resume this merge; do not restart it.
- Both sides: GLOSSARY.md, autobyteus-server-ts/{src/agent-execution/runtime/process-run-supervisor.ts,src/agent-team-execution/domain/root-team-run.ts,typecheck-baseline.json}, autobyteus-web/{assets/icons/phone-icon-bundle.json,tests/e2e/mobile-shell-probe.mjs,tests/e2e/mobile-turn-failure-cases.mjs}. Only the icon bundle and turn failure cases conflict.
- Icon set comparison against index stage 1: stage 2 adds heroicons:chevron-up (AC-008), stage 3 adds heroicons:check-16-solid (Configure); neither removed icons. Regenerate from integrated sources; neither side alone suffices.
- MSP-83-5: two fixes for the same race. Incoming holdContinue scopes by turnId; the auto-merged results check below the conflict requires that turnId. Preserve one coordinated release per phone in both orders, same-turn Continue vs Switch, restore interception, and assert both replies (accepted/already_continued). Do not combine two interceptors.

## Integration rerun plan — pending, not executed on conflicts

Implementation owns resolution and records merge SHA, resolution choices, exact commands and results; downstream stages reuse that record, running only their own reached checks. Sets: git diff --name-only a8d348cd22 2bfccf8753 (own), git diff --name-only a8d348cd22 441b6f8666 (base); compare 2bfccf8753 to the resulting merge for actual incoming. Follow TESTING.md Node 22, isolated environment, machine load and serial builds.

1. Cheap gates on integrated commit: pnpm -C autobyteus-web typecheck; pnpm -C autobyteus-server-ts typecheck; pnpm check:contract-dist; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:module-cycles (new base gate; record target, base, HEAD, mode and warnings). No web GraphQL operation/generated delta identified.
2. Both/resolved: pnpm -C autobyteus-web icons:build then icons:check, API-05IX registry, mobile-shell-case-ids.spec.ts, ToolCallIndicator.spec.ts. Inspect combined probe registration, root launch/idle termination, supervisor wiring, baseline shrink and glossary. Rebuild used outputs, including production phone; exercise MSP-778-1 live/fold/reopen, MSP-83-5 both orders and incoming Configure MSP-781-6/MSP-789-1,2 with test:e2e:mobile-shell --cases=MSP-778-1,MSP-83-5,MSP-781-6,MSP-789-1,MSP-789-2. MSP-28 remains separate FU-005.
3. Own reached: all 30 server unit and 4 web spec files in own diff; delegation-runtime-schema integration. Refresh dependencies (pnpm install --frozen-lockfile); lock changes add application/devkit importers, not server/web version churn. New application run views, Team shutdown, shared fixtures and migration order: use the own six E2E paths (model routing, delegation-runtime-choice, existing-copy assignment, two-server delegation, stored-config launch and retired-agent startup), plus reached supervisor/Team launch, restore and delayed-start cases per API report. Check migration registry order and affected startup tests. Rebuild the server for built-node cases. Check affected desktop receipt journey on current outputs if reached; no new signing or live inference requirement.
4. Incoming exercising ticket code: root-team-run-termination, team-agent-segment-admission, application-run-single-stop and application-owned-studio-run-model-config, application agent conversation/launch and list-running-agents-native-and-mcp where they drive these roots or discovery. Check incoming startup migration cases and Configure cases above once. Filter by actual exercised paths and note exclusions.

Unreached checks stand with their recorded commits (including whole-suite evidence, subject to recorded FU-005; no blanket repeat). This is not a new verdict on the pre-merge evidence.

## Verification, finalization and escalation

Integration and post-integration verification blocked. Evidence audit of the integrated state deferred; API-REV-004 reports 9/9, 95%, not delivery verification. No user check requested. No docs sync or handoff summary yet. Ticket stays in progress. No final commit, push, target merge, checkout update, rollout or cleanup; no rollback needed. Keep this worktree for resolution. Implementation Engineer to complete the local merge and record the impact checks, then follow the reviewed route. Terminal package ineligible; none sent. See delivery-revision-record.md DR-001.

## DR-002 — Verified software, required beta

SR-008 / REQ-011 / DEC-012 supersedes DR-001's release decision. Founder requested release, beta as approved. No stable, SDK release or hosted deployment. RELEASE.md ba6c96048c as read on a8269cb0ed. No guide change. Large / High, independent reviews.

### Integration and checks

IR-006 and API-REV-005 completed DR-001's plan. Merge bfaeb3a7cc retained both icons and one coordinated phone gate. Structural check first found a reverse type import; ddab42d541 removed it using only the facts needed for matching. CRR-011 and CRR-012 passed. See implementation-handoff.md IMP-37..45 and api-e2e-execution-coverage-report.md r5, including 136 server passes, 3 skips and 5/5 selected mobile cases.

1. git fetch origin personal and git merge --no-ff --no-edit origin/personal: reviewed 8fd0b95935 + a8269cb0ed → cad9816dec, clean merge. Committed candidate, no checkpoint needed. Node 22.23.1. pnpm check:module-cycles strict origin/personal target and base a8269cb0ed, HEAD cad9816dec: no new reciprocal pair. Output from tool line on identical to IMP-37. Retain four reviewed items: three focused validation/projection files, depth 1 runtime report types and on-demand lookup, depths 2 and 3 runtime-choice joining existing consumers without a reverse dependency. python3 scripts/check_licensing.py and python3 scripts/check_repository_artifact_hygiene.py passed. pnpm check:contract-dist 3/3. pnpm -C autobyteus-server-ts typecheck and pnpm -C autobyteus-web typecheck passed: 0 production errors; tests at baseline 848/275 and 85/35. Serialized under amended DEC-011, launch loads 66.65, 63.15, 58.58, 58.58, 55.09 and 29.28 respectively.
2. Own: git diff --name-only 441b6f8666 8fd0b95935; incoming: git diff --name-only 8fd0b95935 cad9816dec. No shared or resolved paths. Neither side changed web GraphQL operations or generated types.
3. No own cases use the incoming seven changes: SDK versions, starter ranges, minimum devkit engine and custom application docs. No server/web version, lock, test setup or SDK interface change. Shared package builds covered by typechecks.
4. No incoming tests. Reuse earlier checks including fresh unsigned ARM64 package and terminal spawn (API-06/06V r4); no release workflow, build step or gate changed.

### Evidence audit

Sufficient for software. Read proof and named case logs in evidence/ and checked the results below. The 95% scoped confidence in each final category is supported by direct boundaries, restore and refusal checks; not a claim about all providers. No user check, waiver or DEC-* accepted unverified risk. DEC-011 changed scheduling only.

| AC | Files checked (log stems) | Direct observation | Verdict |
|---|---|---|---|
|001|API-02, API-04M-r5, IMP-43|Scoped Grok settings with allowed efforts and default, coordinator and two unset members, non-team refusal, runtime service and tool suites passed.|Proven|
|002|API-03-r5, API-03N-r5|gpt-e2e high then null when omitted; native selected launch and stored configuration tests passed.|Proven|
|003|API-03-r5, API-07|Three high first turns vs high/high/low after restore; Codex and Claude clients saw the override.|Proven|
|004|API-02M-r2, API-04M-r5, IMP-43|Four matching rows per routing state: A/B selected, C/D defaults or whole, MR-778 correction and late activation without routing.|Proven|
|005|API-04J-r5, API-04R-r5, IMP-43|Five saved Task refusals including duplicate, wrong model and run ID, then corrected assignment. RC-09 before sending; checked signed-out and settings assertions in runtime-choice unit spec.|Proven|
|006|API-03-r5, API-03N-r5|Block and reset, then paid-credit launch. Sonnet receipt says usage not reported.|Proven|
|007|API-04J/M/P/R-r5|Agent, Team and Org roots, forest restore, MR-01..09 and 61 peer cases including RC-26.|Proven|
|008|API-08-r5, API-08D-r5 plus both live and reopened PNG pairs, IMP-33|Phone editor chosen by copy_planner, reviewer default; desktop writer chosen, lead and review inherited. Lists and notes persisted, chevrons and old call covered.|Proven|
|009|API-09, IMP-03, actual agent tools docs and LLM contract|Agent, team and member examples match precedence and refusals. Contract suites 40 + 12 passed.|Proven|
|010|Pre-tag and publication below|See publication and rollout below.|Proven|

Controlled inference and quota fixtures; no physical handset, local signing or other OS proof. Whole-phone MSP-28 remains an unrelated preview race (CRR-009, FU-005), not a green whole probe. FU-001..003 pending; Solution Designer to confirm FU-004 closure against CR-005. No migration or rebuild of user data. Roll back regressions by reverting the merge and shipping forward on a new tag, never replacing a published tag. Docker users can pin a prior version; desktop does not downgrade.

Docs sync passed; see docs-sync-report.md, handoff-summary.md and release-notes.md. The architecture reviewer's own SR-007 pass records supersede the stale SR-005 failure in the archived ticket; they were not product edits. No generated application output included. Repository and release results follow.

### Repository finalization and pre-tag evidence

- Archived tickets/done/autobyteus-778-delegation-runtime. Final index hygiene passed (118374 tracked files, maximum length 200); diff check clean. Ticket branch codex/autobyteus-778-delegation-runtime committed and pushed at 642332c01b after scripts/check_secrets.sh origin/personal..HEAD passed (70 commits). Branch SDK verification 49031302541 passed; no SDK publication requested.
- Re-fetched a8269cb0ed, created finalize/autobyteus-778-delegation-runtime there in the dedicated worktree. git merge --no-ff produced 2bcb950ab9 with the identical ticket tree. Secret gate passed (71), fetched unchanged target and pushed HEAD:personal. No changes to the main checkout during finalization.
- On 2bcb950ab9: python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py and scripts/check_secrets.sh v1.5.16-beta.7..HEAD passed (73 commits). Signing check initially stopped at “Verify the official origin fetch/push destinations”: local SSH host alias github.com-ryan instead of github.com. Local checkout configuration, not a workflow or signing-key failure. Used process-scoped Git insteadOf to use the official HTTPS repository for fetch and push, confirmed remote personal SHA and ryan-zheng-teki admin. No persistent Git change. Unmodified node scripts/desktop-package/check-release-trust.mjs passed, including again in helper: witness v1.5.16-beta.7 run 49024224575 attempt 1; signing code 7ad305aeb0.
- Compared both embedded PEMs with their official public-key files via gh api. Fixed catalog and listing releases have JSON + signature; catalog includes voice-input. pnpm install --frozen-lockfile then pnpm -C autobyteus-server-ts build (including prebuild). No-override built-node probe tickets/done/applications-catalog/probes/api-post-release-check.mjs: verified, proofline 0.2.2 and lead-radar 1.1.0. See evidence/DEL-checks.log. No waiver.
- python3 scripts/release_smoke.py, exit 0. Unlike the functional probes this release check uses live CLI subscriptions for Claude, Codex and Grok. Summary (evidence/DEL-smoke.log):

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      PASS
codex       brand-new team member                    PASS
codex       different same-named skill               PASS
grok        new run + restore, linked workspace      PASS
grok        brand-new team member                    PASS
grok        different same-named skill               PASS
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    2bcb950ab9677536e92109e63999b95eff562ac1
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 103s, antigravity 23s, autobyteus 12s
result    PASS
```

- First-parent merges since beta.7: SDK 0.4.0 and this ticket, neither needs a user action. No stable notes or migration warning. Archived release-notes.md supplies the functional beta section required by REQ-011, in addition to generated notes.
- Removed five untracked application build folders from the worktree. Clean tree, bash scripts/desktop-release.sh beta --branch finalize/autobyteus-778-delegation-runtime --no-push. Migration order check passed (no diff). Version-only commit 5e81330a613b898ec0dd43302a4476883e56d324. Scanned commit; fetched and confirmed unchanged 2bcb950ab9; pushed personal then annotated tag v1.5.16-beta.8, verified remote peel. No duplicate dispatch.

### Publication, rollout and closeout — DR-002 final result

**AC-010 proven.** [v1.5.16-beta.8](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16-beta.8) is an annotated tag at 5e81330a61, a published GitHub pre-release. Watched four workflows concurrently from one tag push; all succeeded on attempt one, no retries, manual dispatch or partial release. See [artifact evidence](evidence/DEL-release.log) for all 27 names, sizes, timestamps, workflow links, signing witness, Docker digests and published notes.

| Workflow | Run | Verified |
|---|---|---|
| Desktop | 49031735471 | Both macOS installers, ZIPs and blockmaps, Windows executable, x64/ARM64 AppImages with signed sidecars. Signing witness independently rechecked for this run. Four updater files at 22:31:22 UTC, after the last server asset at 22:11:03 UTC. |
| Server Docker | 49031735380 | Both Linux architectures, Docker Hub version and beta digest match at publication; latest distinct. Both signed server packages with manifests, six files. |
| Android APK | 49031735474 | Signed APK and SHA-256. |
| iOS App Store Connect | 49031735543 | Build, tests, archive and IPA upload step successful. TestFlight upload only; no public App Store release claimed. |

After 4/4 success, compared all expected names against beta.7 with the version substituted, all nonempty and uploaded. Added the archived functional section above the generated changelog, keeping one copy of its duplicate link. Read back the exact notes including runtime_model and launch list, pre-release flag, non-draft status and 27 assets. No separate hosted deployment. The later autobyteus-789 merge and beta.9 are not this release; their commits contain this release and were fast-forwarded only to append these records, without changing the tag.

User checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal fast-forwarded from c76435dee5 to 0380e9ada7 including the release. Existing edits preserved. A second fast-forward after the records push is recorded with its resulting SHA in the terminal receipt. Dedicated worktree /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime and its two merged local branches to be removed after the records push and ancestry checks; no global prune or remote deletion needed. Remote ticket branch remains as review history. Verification, repository merge/push and release complete. Receipt is sent only after the final records push, checkout sync and cleanup, which it confirms.
