# Delivery / release / deployment · autobyteus-149

**DR-002 · Verification passed, superseding the DR-001 block.** See the integrated reassessment below.

## Historical DR-001 (reports as of 1262c5d03e)

**DR-001 · Blocked at integration (Design Impact) · 2026-12-21.** Urgent standalone test repair. Small / Low, standing independent architecture and code review (ARCH-REV-002 and CRR-001 passed), direct API/E2E → Delivery; no additional test review required. [Revision record](delivery-revision-record.md) · [integration evidence and commands](evidence/DR-001-integration.log).

## Refresh and impact plan

From [solution-handoff.md](solution-handoff.md), origin/personal at 61c1561f6d. No checkpoint needed: candidate and evidence committed at 097195b021, only ticket records since API's 65fbb7ff92. Fetched personal, advanced 89 commits to 37759a46160b9ca8ccb40b86abb4beb7c92b3217. Integrated that base into codex/update-notifications-image-host before delivery edits. Merge 4414cd4cd763dcddaee9929aa4fe8a3b90a9bb59, both parents verified. No conflicts. Compared paths from 61c1561f6d to each parent (58 ticket-side, 796 incoming, none shared). Compared integrated tree to each parent. Despite no common files, the incoming runtime-auth change reaches the ticket via real GraphQL. No service credentials, live nodes or shared user data needed. Env, exact commands and outputs in DR-001 integration log.

1. Cheap gates: contract dist, generated GraphQL incl. server build, typechecks, optional unused diagnostic, web guards and literals audit, strict graph, licensing, artifact hygiene, catalog and secret checks. See log for outcomes.
2. Manual resolutions: none.
3. Own tests reached: real server composition, auth and GraphQL documents → run the three suites separately with API's recorder on the image, then complete five consecutive runtime passes only if green. 12/12, 7/7, **1/3**. Stopped the series at the first failure. Rechecked IMP-08 resolver and schema: 11/11. Its four remaining unit files test unchanged policy, settings, notification composition and scheduler; reuse. Keep API-02 rule matrix, IMP-02 and IMP-09 scope/emit proofs. Historical baseline NAS-80 (827 B); migration-order 827 C not selected. No broad suite or live provider rerun: only test setup changed on the ticket, no shared production or general runner change here.
4. Incoming tests that exercise ticket edits: none. The new helper is private to the three mock sites. Incoming resolver unit is also covered in group 3.

## Evidence judgement

[API-REV-001](api-e2e-execution-coverage-report.md) at 97.5% supports the pre-merge candidate (scripted CLIs, vendor answers and fake clock, real HTTP, scheduler and child processes). **Insufficient for the integrated tree**: direct counterexample, not a confidence shortfall or a request for user testing. No accepted unverified risk. Paths below under evidence/.

| Criterion | Evidence inspected and judgement |
| --- | --- |
| AC-001 | Proven. IMP-02, API-01/02: one helper, three mocks, user/non-temporary facts with desktop flag and both rule functions delegated; four combinations. No incoming changes to the helper or policy. |
| AC-002 | Proven on this revision. IMP-02/09 and diff vs 37759a4616: four test files +47, 22 cases, 149 expects intact, no production or limits changed. |
| AC-003 | **Not proven.** API-03/04/05 previously passed 12+7+3 (251 fetches, 31 Node peers on loopback). DR-001: loopback only, but runtime API-21 and API-22 fail. |
| AC-004 | IMP-05 flipped mode previously reproduced 12, 3 and 3 failures (settings count timing-sensitive). Do not attribute a new vault failure to the image pin. Re-establish the affected runtime negative control against the refreshed setup after repair. |
| AC-005 | **Not proven.** IMP-04 five straight 3/3 and API-05's 14 successful version children held before integration. Now the query inside nextTick itself fails before the jump. |
| AC-006 | Proven. IMP-06, IMP-07, IMP-11 and DR-001: integrated gates at server 840 and web 85, no production errors. Extra unused diagnostic exit 2, 1,118 diagnostics, none in the four paths. |

## Blocking finding and next action

**Design Impact → Solution Designer.** The incoming deafd36340 change makes the agentRuntimes resolver read auth for every row, even when the query does not select auth. In autobyteus-server-ts/src:

- api/graphql/types/agent-runtimes.ts:221–223 → runtime-management/agent-runtimes/agent-runtime-status-service.ts:161 → agent-runtime-sign-in-reader.ts:51 → credential-proxy/provider-relays/provider-relay-access.ts:201 (authOf).
- For a runtime with an auth choice, management() calls getSecretVaultRuntime().requireService() (credential-proxy/credential-proxy-host.ts:141). Without initialization requireOwners() throws synchronously (secret-management/secret-vault-runtime.ts:47), before the catch on describeKey's promise. This suite starts the in-process studio without opening its own local vault. No real provider setup is called for.
- The HTTP query at tests/e2e/helpers/agent-runtimes-e2e-harness.ts:206 fails in API-21 startCodexAgent and API-22 nextTick. Three version probes closed successfully in 20–40 ms of fake time. This is not a version-read timeout. Integrated runs: 134 fetches, 30 Node peers, all 127.0.0.1.
- Control on 37759a4616 executable tree (private namespace restored all four non-record differences with base bytes; image marker present) failed 3/3. API-21 had the same error **without** the new mock or wait. API-20 failed defaults; API-22 timed out waiting for outcomes, not the same stack. Base attempted four npm registry fetches; no external connectivity and only loopback peers.

This blocks the very fixture under repair, not a deferrable follow-up. The approved Change Scope and AC-002 allow only the mock and wait in the runtime suite. Please revisit that setup and evidence boundary before implementation. Consider a suite-local empty application vault lifecycle like tests/e2e/runtime/runtime-management/available-agent-runtimes-graphql.e2e.test.ts, without widening the shared harness, changing production, masking auth, introducing live credentials or weakening assertions. Revalidate affected checks, especially API-20–22, five consecutive standalone passes, loopback and version-child observations, and the image control. Carry forward other results by impact. FU-001–003 remain separate.

## Finalization status

RELEASE.md (a8485b2853), no deviation or guide change. No release per solution handoff; version, tag, publication, deployment, release notes, pipelines and data transition not required. No rollback: nothing delivered. Verification blocked before docs sync, handoff summary, archive and finalization. Ticket remains in tickets/in-progress/update-notifications-image-host, worktree /home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host retained for repair, SDK outputs untracked. No target merge, push or update of /home/autobyteus/workspace/autobyteus-workspace. Re-fetch origin/personal before resuming; target --no-ff merge and cleanup deferred. No terminal receipt eligible or sent.

## DR-002 · Integrated reassessment · 2026-12-21

**Sufficient.** Verified from the [API-REV-002 cases and proof](api-e2e-execution-coverage-report.md) and original evidence. SR-005/006 approved the fixture lifecycle and clarified the settings negative control. ARCH-REV-003 9.95/10 and CRR-002 10/10 passed; Small / Low, standing reviews then direct API/E2E handoff, no additional test review. At entry and again after verification, git fetch origin personal returned 37759a4616, already an ancestor. No checkpoint, new integration, conflicts or additional behavioral rerun. DR-001's four-group plan stands. Since 4414cd4cd7 only the runtime suite changed outside records (+12, abaf056b48). Tested e058677435 to evidence commit 92436b813a is records only.

| Criterion | Integrated evidence under evidence/ | Decision |
| --- | --- | --- |
| AC-001 | API-01-R2 and API-02: same three mock imports, one facts helper; four combinations return user, non-temporary, installs false, checks follow embedded flag and two rule calls. | Proven |
| AC-002 | Diff and IMP-14-scope: +59 across four tests/helper paths. Subtracting the approved additions restores all 22 cases, 149 expectations. API-07: suite-owned migrated DB, READY with zero entries after each case, closing the runtime restores shared DB binding and real timers. No shared harness or production edit. | Proven |
| AC-003 | DR-001-integration (unaffected notification and settings runs) plus API-05-R2: 12/12, 7/7, 3/3. Fetch counts 88+36+125 and observed Node TCP peers 25+3+3, all 127.0.0.1. No vault error. | Proven |
| AC-004 | IMP-16-flip: with image mode, 12 notification and 3 runtime failures, no vault error. Settings passed 7/7 but attempted eight registry fetches, blocked externally. Per SR-006 the attempts, not variable timeouts, distinguish this control. Helper restored. | Proven |
| AC-005 | IMP-13-unopened reproduced DR-001. IMP-15-vault: five consecutive 3/3, 626 loopback fetches. API-05-R2: all 14 version children exit 0 in 20–40 ms suite time. API-22 Codex waited then handled 0.163.0 automatically; Claude failure recorded. API-07 independently verified setup and teardown. | Proven |
| AC-006 | IMP-17-18-21-types: zero production errors, server and web at test baselines 840 and 85. Strict unused probe exits 2 with 1,118 diagnostics outside the four files, zero inside. IMP-19 imports 2/2; IMP-22 gates passed. | Proven |

API-06-R2 strict against 37759a4616 on e058677435: 76/220/254, zero new pairs or findings. DR-001 contract, generated GraphQL, build and web checks unaffected. Confidence 97.5% exceeds 95% target (requirements/boundary/realism 100, environment/recovery/durable 95, UI N/A). Real server and fixture database; scripted CLIs and vendor responses, fake time, network observers not a syscall audit. No physical desktop, real provider or performance claim. No broader run required, evidence gap, DEC risk or user check. [FU-001–005](follow-ups.md) for separate triage.

[Docs sync](docs-sync-report.md): no impact. [Handoff](handoff-summary.md) updated. Archive preparation only strips excess blank EOF lines/trailing whitespace from SD evidence. Applied normalized SD-10/15 against original suites and SD-19 against 4414cd4cd7 in scratch; all nine patch result hashes matched the recorded index prefixes. Original evidence retained at 92436b813a.

RELEASE.md at a8485b2853 applies without deviation. No release per solution handoff; no version, tag, publication, release notes, pipeline, deployment, migration or persisted-data work. Finalize by --no-ff on origin/personal only, no ticket branch push. If rollback is needed for a regression, revert the target merge with git revert -m 1 via the normal review path.

## DR-003 · Repository finalization

Archived in tickets/done/update-notifications-image-host on codex/update-notifications-image-host at 41a74fd5a102758fbdeef4bfa5a56ab3425629e7. Artifact hygiene including portable paths, diff check and secret gate passed. No SDK output staged. Fetched unchanged personal and merged --no-ff in finalize/update-notifications-image-host at **c5e075527f11d41753605724fed96541fd11d7e1**. Confirmed first parent 37759a4616, second 41a74fd5a1 and identical tree to ticket before gates.

On c5e075527f: pnpm check:module-cycles (integrated strict target/base origin/personal 37759a4616) 76/220/254, zero new pairs, no findings; python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py, pnpm check:test-catalog (3,665 files), scripts/check_secrets.sh origin/personal..HEAD (24 commits) passed. Re-fetched unchanged target, pushed HEAD:personal only and confirmed remote SHA. User checkout /home/autobyteus/workspace/autobyteus-workspace fast-forwarded from 61c1561f6d to c5e075527f on personal. Existing untracked directories retained. No release or deployment. For rollback use git revert -m 1 c5e075527f via review; no external state.

The final records-only push, subsequent checkout SHA and actual cleanup are reported in the terminal receipt after they complete. Only remove the integrated ticket worktree and its two local branches. No ticket branch was published.
