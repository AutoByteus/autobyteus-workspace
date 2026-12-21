# Delivery / release / deployment · autobyteus-149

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
