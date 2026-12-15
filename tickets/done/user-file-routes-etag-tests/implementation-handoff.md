# Implementation handoff · autobyteus-111 (Task 98 Round 16)

## Upstream artifact package

Worktree `/home/autobyteus/workspace/.codex/worktrees/user-file-routes-etag-tests`, branch `codex/user-file-routes-etag-tests`. Base `origin/personal` at `ef1543f079`. All records below are in `tickets/in-progress/user-file-routes-etag-tests`.

- Package `bdfcb4aea0`: [requirements](requirements-doc.md) SR-001 approved, [investigation](investigation-notes.md) E1–E6, [design](design-spec.md) SR-002, [history](solution-revision-record.md), [handoff](solution-handoff.md), [SD-01](evidence/SD-01-stale-etag-production-probe.log), [SD-02](evidence/SD-02-test-fix-feasibility.log).
- [Architecture review](design-review-report.md) and [record](architecture-review-revision-record.md) at `d790566aa0`: ARCH-REV-001 Pass 10/10, no findings. No rework trigger.

## Current implementation summary

Initial [IR-001](implementation-revision-record.md) · SR-001/002 · ARCH-REV-001 · CRR, API-REV, DR and triggering findings: N/A. Plan recorded at `be56b31641` in [implementation coverage investigation](implementation-coverage-investigation.md). Code `db7ec490f2` changes only **F** = `autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts` (+41/−3).

The fixture now verifies a distinct change time for the in-place write. The replacement still relies on rename without a forced tick. An independent case fixes times and varies one field at a time through the actual reply implementation. **Not a production fix**: same-tick stale 304s remain possible (autobyteus-113).

## Routing classification

Design § Task Size And Architectural Risk: **Small / Low confirmed**. One test-local helper and one case. No service, API, shared fixture, graph, persisted state or build change. Lightweight self-review complete: unchanged existing assertions, real stats on all seven routes, bounded monotonic deadline, local server closed in finally, independent field checks and non-vacuous response checks. No escalation. DEC-004 requires **Code Review** before merge even though Small/Low normally goes directly to API/E2E.

## Reviewed behavior implementation trace

| UC ID | Outcome | Path | Evidence |
| --- | --- | --- | --- |
| UC-001 | Changed | F's in-place XML rewrite resets mtime to the same whole second until real ctime differs. Up to 3 s, then explicit assertion, never retry a route request. | IMP-01–05, 07a–c |
| UC-002 | Added | Local Fastify GET → real sendUserFile → versionOf. Real size and inode, fixed times. Require HTTP 200 and a string ETag; copy stable, +1 mtime, ctime or inode alone changes it. | IMP-05, 06 |
| UC-003 | Preserved | F3 media, F9–11 file changes and F13–15 message references still read real files and verify stale validators, changed bytes and replacement. | IMP-04, 06, 10 |
| UC-004 | Answered yes | SD-01: 43/100 real same-size write pairs with an intervening GET returned stale 304; already reported as [FU-001](follow-ups.md) → autobyteus-113. No change to production behavior. | SD-01, IMP-10 |

Scope Guardrail: **Yes**. F alone, no other test change. The unrelated architecture scan timing is recorded in FU-002.

## Key files, assumptions and known risks

The only controlled stat is in the new case. The real routes depend on kernel ctime eventually advancing; a filesystem that cannot advance it within 3 s fails explicitly, rather than skipping. The fine-grained workspace and the 1 ms overlay exercise different resolutions on Linux, not native macOS or Windows. If autobyteus-113 changes the version contract, revisit the format and per-field cases then.

## Task design health assessment implementation check

Matches design: test fixture timing and missing per-field coverage; **No Refactor Needed**. The production collision is a separate issue. No design challenge or exception. Test-local ownership is unchanged.

## Legacy / compatibility removal check

None added or retained; no dead code in scope, no new shared structure, source file growth or design deviation. Reapplied shared design principles. No separate dead-code finding.

## Persisted data transition check

Not Affected (design § Persisted Data / State Transition Decision: None). Disposable fixture and test DB only. No migration or deviation.

## Environment or dependency notes

Linux aarch64, Node 22.23.5, pnpm 10.28.2, worktree Prisma and shared packages prepared. Untracked SDK dist folders are generated; do not stage. R: clean environment, scratch HOME and TMPDIR under /tmp, private loopback-only network. FINE: R with a disposable TMPDIR on the workspace mount. U: uid/gid 65534 without capabilities, isolated network with no interface up, its own disposable tests/.tmp, original restored. L: local static check. No user nodes, live data or keys. Heavy checks serialized. IMP-09 restarted after an interrupted invocation; only the completed run counts.

## Checks run

Evidence through IMP-12 committed in 4778059934. Log headers include commit and command. V = pnpm -C autobyteus-server-ts exec vitest run, with --no-watch. Repetitions each start a new Vitest process with --reporter=verbose; no retries of failures. Mutation runs use one temporary copy per mutation bound over the target in a private mount namespace for the process only. Exiting unmounts it; git diff verified clean after each run. Logs excerpted from /tmp/etag-111-5hzfkE (disposable).

| ID | Command / steps | Commit | Env | Exercises | Criteria | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | V F before | `be56b31641` | R | Original route cases | AC-001 | Fail | [IMP-01-base.excerpt.log](evidence/IMP-01-base.excerpt.log) | F10 and F15 failed, 22 passed |
| IMP-02 | V F ×30 | `db7ec490f2` | R | All cases, 1 ms ticks | AC-001 | Pass | [IMP-02-repeat.log](evidence/IMP-02-repeat.log) | 30 consecutive passes |
| IMP-03 | V F ×5 | `db7ec490f2` | FINE | Workspace sub-ms ticks | AC-002 | Pass | [IMP-03-fine.log](evidence/IMP-03-fine.log) | 5 consecutive passes |
| IMP-04 | node ./node_modules/vitest/vitest.mjs run F --no-watch --cache=false --reporter=verbose | `db7ec490f2` | U | Real filesystem | AC-002 | Pass | [IMP-04-nobody.excerpt.log](evidence/IMP-04-nobody.excerpt.log) | CapEff and CapBnd zero, 25 passed |
| IMP-05 | V F ×3 per private mutation: zero ctime, ino, mtime in turn, then omit in-place wait | `db7ec490f2` | R | Actual versionOf and route wait | AC-003 | Pass | [IMP-05-mutations.log](evidence/IMP-05-mutations.log) | 3/3 for each mutation including wait |
| IMP-06 | V tests/unit/api/rest/user-files | `db7ec490f2` | R | REST user-files | AC-004 | Pass | [IMP-06-folder.excerpt.log](evidence/IMP-06-folder.excerpt.log) | 67 passed |
| IMP-07a | pnpm -C autobyteus-server-ts test:unit | `db7ec490f2` | R | Server suite 1 | AC-001/004 | Fail | [IMP-07a-suite.excerpt.log](evidence/IMP-07a-suite.excerpt.log) | F 25 passed |
| IMP-07b | pnpm -C autobyteus-server-ts test:unit | `db7ec490f2` | R | Server suite 2 | AC-001/004 | Fail | [IMP-07b-suite.excerpt.log](evidence/IMP-07b-suite.excerpt.log) | F 25 passed |
| IMP-07c | pnpm -C autobyteus-server-ts test:unit | `db7ec490f2` | R | Server suite 3 | AC-001/004 | Fail | [IMP-07c-suite.excerpt.log](evidence/IMP-07c-suite.excerpt.log) | F 25 passed |
| IMP-07d | Compare totals and all FAIL lines to Round 15 IMP-12 | `db7ec490f2` | L | Suite comparison | AC-004 | Pass | [IMP-07d-compare.log](evidence/IMP-07d-compare.log) | target 25 passed in each, exact failure delta by name |
| IMP-07e | Vitest -t on the two architecture scans ×3, default timeouts | `db7ec490f2` | R | Application framework scan controls | AC-004 | Fail | [IMP-07e-afb.log](evidence/IMP-07e-afb.log) | 2 passed twice, then SR-011 timeout |
| IMP-08 | pnpm -C autobyteus-server-ts typecheck | `db7ec490f2` | R | Server | AC-004 | Pass | [IMP-08-server.log](evidence/IMP-08-server.log) | 848 in 275 files |
| IMP-09 | pnpm -C autobyteus-web typecheck | `db7ec490f2` | R | Web and shared tests | AC-004 | Pass | [IMP-09-web.log](evidence/IMP-09-web.log) | 85 in 35 files |
| IMP-10 | Diff paths and removed lines, compare ordered expect lines and replacement block | `db7ec490f2` | L | Scope | AC-004 | Pass | [IMP-10-scope.log](evidence/IMP-10-scope.log) | 26 original assertion lines preserved |
| IMP-11 | pnpm check:module-cycles --ticket | `db7ec490f2` | R | Committed graph | AC-004 | Pass | [IMP-11-cycles.log](evidence/IMP-11-cycles.log) | new reciprocal folder pairs: 0 |
| IMP-12a | pnpm check:test-catalog | `db7ec490f2` | R | Catalog | AC-004 | Pass | [IMP-12a-catalog.log](evidence/IMP-12a-catalog.log) | 3618 test files |
| IMP-12b | python3 scripts/check_licensing.py | `db7ec490f2` | R | Licenses | AC-004 | Pass | [IMP-12b-license.log](evidence/IMP-12b-license.log) | Licensing is consistent |
| IMP-12c | python3 scripts/check_repository_artifact_hygiene.py | `db7ec490f2` | R | Tracked files | AC-004 | Pass | [IMP-12c-hygiene.log](evidence/IMP-12c-hygiene.log) | hygiene check passed |
| IMP-13 | bash scripts/check_secrets.sh ef1543f079..HEAD | `4778059934` | R | Commit range | Hygiene | Pass | [IMP-13-secret.log](evidence/IMP-13-secret.log) | no secrets found |

The Fail rows show actual command failures, not green suites. The earlier baseline is [Round 15 IMP-12](../../done/app-config-and-update-schema-tests/evidence/IMP-12-unit-suite-after.excerpt.log): 10,900 tests, four failures (three in F and the offline web-generated-graphql-current architecture case), 15 skipped. IMP-10 lists the three non-ticket files that changed between that run and this base: release notes, web package version, and a narrower mock in an unrelated GraphQL schema test (it passed again at 6d66a29b1c). No server code, unit harness, target, or package manager pin changed. IMP-01 independently reproduced the flake on this base.

**All three runs executed F successfully (25/25).** 10,901 cases each, 15 skipped. IMP-07a matches the baseline outside F: only `web-generated-graphql-current.test.ts` failed. It fails in all three runs because the nested Corepack tries to download pnpm 10.28.1 with the network disabled (EAI_AGAIN); no codegen comparison ran. No GraphQL input changed here. IMP-07b and c additionally timed out on different cases in `tests/architecture/others/application-framework-boundaries.test.ts`. Thus the full failure sets were **not identical** in runs b and c. IMP-07d reports the unfiltered difference; its pass concerns target, total and skip counts, not suite success.

- **b:** “keeps the complete current TS/JS/Vue tree inside AFB-001 through AFB-005” took 5,161 ms (1,634 / 5,161 / 4,689 across runs) against Vitest's 5,000 ms case timeout. The case at :1716 parses and resolves imports for the trees selected at :637 and checks assembly sources; none is F. Same timeout as [Round 13 FU-001](../../done/agent-runtime-node-installs-tests/follow-ups.md).
- **c:** “guards the exact SR-011 host definition and public/general run authority” took 5,728 ms (2,246 / 3,266 / 5,728). The test at :2573 walks the server src tree three times (:2587, :2696, :2725), reading and parsing files synchronously. F is under tests, outside its roots. The neighboring tool registration scan with its own 30 s limit took 2,904 / 4,519 / 10,879 ms. These are elapsed-time failures, not assertion differences. No assertion or timeout was relaxed. See IMP-07e and [FU-002](follow-ups.md).

**Control IMP-07e:** With just these two cases selected, AFB-001–005 passed 3/3; SR-011 passed twice and expired at 5,400 ms on the third run. The same test blob is present at the base, HEAD and Round 13. Neither scan runs F; the timeout recurs without the ETag fixture. TESTING.md rule 9's usual local test fix would change a second test file, expressly forbidden by this ticket. Recorded as FU-002 rather than changing another test. No module-cycle warnings.

Base merged this round: No. A later fetch moved origin/personal to `940936fd26` (only records for another ticket, no code changes); IMP-10 and IMP-11 used the original merge base `ef1543f079`. Delivery re-fetches before integration. Not run: integration, E2E, provider, desktop, web behavior and packaging tests, none of which import F. API/E2E owns independent executable validation and any outstanding ticket-wide guards. No publish, version, tag or release.

## Frontend rendered-result check

Not Applicable: test-only server change.

## Downstream coverage hints and API/E2E work remaining

Review the boundary between the real route fixture and the controlled stat case. Reuse the repeated runs and mutations for unchanged code. Independent code review (DEC-004) then API/E2E assessment before integration. DEC-005: re-fetch before merge and communicate merge SHA to Project Task Manager via Solution Designer for autobyteus-16. No work on autobyteus-113.
