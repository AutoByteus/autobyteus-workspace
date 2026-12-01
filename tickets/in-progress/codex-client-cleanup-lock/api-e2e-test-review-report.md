# API/E2E Test Review Report — codex-client-cleanup-lock (autobyteus-43)

All paths are relative to `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/`.

## Review Meta

- Review Round: `2`
- Trigger (round 2): API/E2E Pass (API-REV-002) after CRR-003, branch at `24165c243c`; the test file changed in that commit only (`git diff --stat 068b5ea5b2..24165c243c`). Round 1 trigger: API/E2E Pass (API-REV-001) from `/api_e2e_engineer`, branch `codex/codex-client-cleanup-lock` at `e74da2386b` (local; source unchanged since `d42eee50cb`)
- Requirements Doc Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/requirements-doc.md` (AC-007, AC-008, REQ-002, REQ-005)
- Investigation Notes Reviewed As Context: not reopened (test review)
- Solution Revision Record Reviewed As Context: not reopened
- Design Spec Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/design-spec.md` (DS-002; N-1 from ARCH-REV-003)
- Supplemental Task Artifacts Reviewed As Context: `evidence/api-e2e/AE-03-LP-01-execve-summary.json` (group and command rows), `AE-03-05-live-suite-final-run.log`
- Architecture Review Revision Record Reviewed As Context: N/A for this entry point
- Implementation Revision Record Reviewed As Context: N/A for this entry point
- Original Code Review Report: `tickets/in-progress/codex-client-cleanup-lock/code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `tickets/in-progress/codex-client-cleanup-lock/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Coverage Investigation: `tickets/in-progress/codex-client-cleanup-lock/api-e2e-coverage-investigation.md`
- Execution Coverage Report: `tickets/in-progress/codex-client-cleanup-lock/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: TR-001, TR-002 (CRR-003). Both are resolved; see Findings.
- Project testing guideline(s) applied: root `TESTING.md` (clean env, built-server helpers, live gate, Codex model pin, throwaway `CODEX_HOME`, `CODEX_APP_SERVER_COMMAND`). The test follows all of these. Conflicts: none.
- Supported Product Scenario Basis Confirmed: `Yes`. SCN-001 (resume a run whose process died) and SCN-002 (the process exits on its own, here `kill -9`), REQ-002/REQ-005 / AC-007/AC-008.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts` | Added | SCN-001, SCN-002 / AC-007, AC-008, REQ-002, REQ-005 | A lost Codex app-server under two runs in one folder, on the built server with real Codex: execve form, wrapper form, input in flight | 368 lines, three cases (LP-01..LP-03); gated `RUN_CODEX_E2E=1`, POSIX |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | One `describe` per launch form or fault and one case each. The header comment explains each case. Shared expectations are named helpers: `expectBothRunsAnswer`, `expectNoIncidentRefusal`, `expectLostProcessLogged`, `expectLastHolderCloses`. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Most assertions prove AC-007/AC-008 directly: both runs answer, B through the restore path; one new app-server; no incident refusals; the exact `generation-exited-unexpectedly … signal=SIGKILL` line; the last holder closes. AE-06 shows LP-03 fails on the base code. But `expectLostProcessLogged` claims to prove N-1 ("stopped at once, without any new message"), and in LP-01 and LP-03 it runs only after both runs have messaged again (TR-001). Round 2: the header and the helper comment now say the group check runs after the recovery and does not isolate N-1, which the unit tests cover. The reason for not moving the check holds: a group check before the recovery cannot pass on base, which spawns inside the server's group, so the AE-06 base run would stop before the incident symptom. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses `startBuiltTestServer`, `executeGraphql`, `removeOwnedTestRuntime`, `sendE2eSendMessageCommand`, `agentStreamFramesOf`. `liveServer` and `twoRunsOneBusy` remove the per-case repetition. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Each case gets its own server, runtime root, database and `CODEX_HOME`, which is good. But `busyCommands()` matches any `sleep 127` on the host. It decides that B's command is running, and `tearDown` SIGKILLs every match, although the comment says it ends nothing this suite did not start (TR-002). This node runs other agents' work concurrently. The model-driven tool use is inherent to a gated live test and is acceptable. Round 2: `busyCommands(folder)` matches only commands whose `/proc/<pid>/cwd` is the suite's folder. It is used for readiness and in the summaries; teardown kills only that set plus its own server's descendants. AE-08: a foreign `sleep 127` started in `/tmp` survived the suite's teardown. |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | One surface: the lost process under shared runs. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | — |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The execution report is honest: AE-03 notes the app-server's group held only the leader (`commandsBefore`: `sleep 127` with its own pgid), and the dimension row says N-1 is unit-only. Only the test's own comments overstate (TR-001). |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Scenarios come from the requirements. The fault-injecting launch command only places a supported event (the process dies) at a supported lifecycle point (input pending); it runs the real Codex unchanged. |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Runs are created through GraphQL and driven over the agent WebSocket. The kill is a real SIGKILL of the real process. The wrapper form is the real `codex.js` with `process.execve` removed, the path it takes on older Node and on Windows. B resumes through stop and message, the real restore path. |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 (Resolved, round 2: option (b), `24165c243c`) | `expectLostProcessLogged` (`:246-254`), used in LP-01 (`:294`) and LP-03 (`:361`); header `:23-24` | The helper's comment and the header say the old group is emptied "at once, without any new message" (N-1). LP-01 and LP-03 call it only after `expectBothRunsAnswer` has sent new messages, and a new start empties the old group through `awaitPredecessors` anyway. With real Codex the group held only the leader (AE-03), so the check is also trivially true. The test claims a property it cannot distinguish, and a reader would believe N-1 is live-covered. The execution report itself correctly says it is unit-only. LP-02's wrapper step (`:325-326`) does check before any new message. | Either check the group in LP-01 and LP-03 right after the loss, before `expectBothRunsAnswer`, as LP-02's wrapper step does, so "without any new message" is true. Or drop the N-1 claim from the helper comment and the header. The group-empty assertion stays either way. | `Local Fix` / API/E2E |
| TR-002 (Resolved, round 2: `24165c243c`; AE-08) | `busyCommands()` (`:89`), used at `:236`, `:237`, `:296`, `:334` and in `tearDown` (`:216`) | It selects every process on the host whose args are `sleep 127`. `tearDown` SIGKILLs all of them, while the comment at `:215` promises "never anything else". The wait at `:236` can also pass on a foreign `sleep 127`. Codex starts the command in its own group and, after the crash, the command is no longer a descendant, which is why the suite reaches for a host-wide match. But the command still runs in the suite's folder. | Narrow the match to the suite's own processes, for example `cwdOf(proc.pid) === live.folder()` (Codex runs the command in the run's workspace folder). Keep the teardown kill to that set. | `Local Fix` / API/E2E |

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts`
- Unresolved finding IDs: None (TR-001 and TR-002 resolved in round 2)
- Recommended Recipient: `/delivery_engineer`
- Round 2 evidence: `AE-03-05-live-suite-round2-run.log` (`Tests  3 passed (3)`), `AE-08-tr002-foreign-sleep-check.log`, `AE-07-server-typecheck.log` (PASS at baseline).
- Round 1 notes, kept for history:
- Notes: the suite is otherwise well built and proves AC-007/REQ-005 on the real paths, including the real `codex.js` wrapper form and the base-code regression (AE-06). After the fixes, API/E2E reruns the affected cases and returns the result for a short test review. If TR-001 is fixed by rewording only, rerunning LP-01/LP-03 is not needed for it; TR-002 changes selection, so it does need a run.
