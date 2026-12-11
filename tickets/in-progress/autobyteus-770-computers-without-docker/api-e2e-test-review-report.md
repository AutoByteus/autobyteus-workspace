# API/E2E Test Review Report — autobyteus-770 T-1

Paths are relative to the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-api-e2e`. `S/` = `autobyteus-server-ts/`; `C/` = `S/tests/e2e/computers/`.

## Review Meta

- Review Round: 1. It covers the durable test changes of both API/E2E rounds; round 1's were never test-reviewed, because that round failed.
- Trigger: API/E2E, API-REV-002 `Pass`; proportional test-code review requested.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-001…AC-012)
- Investigation Notes Reviewed As Context: N/A for this review
- Solution Revision Record Reviewed As Context: SR-008/SR-009 (as cited in the design)
- Design Spec Reviewed As Context: `design-spec.md` (DS-004, DS-006, the walk rows for Off/Update/Remove during a start)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: N/A for this review
- Implementation Revision Record Reviewed As Context: N/A for this review
- Original Code Review Report: `code-review-report.md` (CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass` (API-REV-002)
- Final Validation Confidence: 95% (post-repository 80%)
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline applied: root `TESTING.md` (Rules 2, 5, 9, 12; Environments). The coverage investigation records one discrepancy, TESTING.md § Computers still describing host Docker; it is held for the founder's yes, as the investigation says, and is not a test-code matter.
- Commits: branch `codex/autobyteus-770-api-e2e` `23b69d0496`, which includes the ticket branch `188e13049a` through merge `03e696a866` (code `5c8e5f0a48`, extensions `ac4ed3d`). Diff of the durable tests: `git diff 188e13049a 23b69d0496 -- S/tests`.
- Supported Product Scenario Basis Confirmed: `Yes`. Every case maps to an AC, a DS step or a walk row: AC-002…AC-008 and AC-011; DS-001, DS-004, DS-006; SR-008 FO-1/FO-2; SR-009 AR-010.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `C/computer-engine-live.e2e.test.ts` | Added (round 1), updated (round 2) | AC-001 (test node), AC-002…AC-008; DS-001, DS-004 (FO-1, FO-2), DS-006; QR-001/002/004/005; R-F; C-15 | The real Computer Engine end to end on one built node, cases in order: CEL-01, then CEL-09 → 02 → 03 → 04 → 05 → 06 → 07 → 12 → 13 → 08 → 11 → 10 | 877 lines, one coherent surface. The order dependencies are stated in the cases (`first`, CEL-11's `finally` → CEL-10). Its index is stale: TF-1 |
| `C/remove-docker-desktop-computers-live.e2e.test.ts` | Added | AC-011, REQ-012, design C-4 | The sealed migration on a built node, against released data in a test-owned Docker | RDC-01…03 |
| `C/helpers/test-engine.ts` | Added | REQ-006, AC-005; C-2 endpoint | The test engine's endpoint and CLI, the recording, shim and hanging `docker` scripts, the stand-in provider and the test-signed catalog | Reused by six suites |
| `C/helpers/test-engine-host.mjs` | Added | — | Runs a shared test engine from the package for the suites that need only an endpoint | Uses the part's own install, start and stop |
| `C/computer-live.e2e.test.ts` | Updated | AC-004, AC-005, DS-006 (CMP-07) | Host computers through a stand-in provider installed from the catalog; the host's PATH `docker` records calls | CMP-07 now proves that the container goes at the engine's next start |
| `C/computer-desktop-live.e2e.test.ts` | Updated | AC-004, AC-006 | The screen and lifetime in-process; the role is mocked to answer the test engine | Header wording: TF-2 |
| `S/tests/e2e/applications/application-computers-live.e2e.test.ts` | Updated | AC-006, DS-006 (CFA-08) | Application computers through the stand-in provider | No assertion weakened: CFA-08 still asserts the container is gone, now after the next create |
| `C/plain-computer-live.e2e.test.ts`, `C/sandboxes-migration-live.e2e.test.ts` | Updated | AC-004 (PLC), 739 AC-010 (MIG-01) | The same cases on the test engine instead of host Docker | Shared helpers replace two private `docker` runners |
| `S/tests/fixtures/agy-failure-cli.mjs` | Updated | — (fixture) | The scripted evaluator's `callTool` options | Correct for `@modelcontextprotocol/client` 2.3.1: `callTool(params, options?)` (`dist/index.d.mts` l.2694). Before, every scripted call gave up at 60 s |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Fail | The case names are clear and carry their AC and DS IDs. But the engine suite's index has not kept up with round 2: TF-1. The desktop suite's header describes a seam it does not use: TF-2 |
| Assertions prove approved requirements, not incidental details | Pass | The cases assert product outcomes: tool refusal codes and texts (C-3), records and their states, Off/Remove answer times against the 5 s bound, process listings (`watchProcesses`), folders, VM counts, extension item states, and the host `docker` never called. CEL-04's direct `limactl stop --force` on a stopped machine is a labelled premise check (C-15) inside a real scenario, not the scenario itself |
| Fixtures, setup, helpers reuse meaningful repetition | Pass | `test-engine.ts` replaces five private `docker` runners. `TestExtensionCatalog`, `installStandInEngine` and `recordingDockerShim` are shared |
| Isolation and determinism fit the boundary | Pass | Each suite has its own data root, `HOME`, catalog keys and evidence folder. Failsafes remove by exact names. Waits use `until` with labelled limits (Rule 12). The timing windows are made reachable on purpose: a fresh engine pulls its image (CEL-11); `until(isLimactlStart / isHostAgent)` catches the boot (CEL-10, CEL-13). Optional: CEL-11's `finally` asserts that On succeeded, so a failure there would hide the case's own failure. Not required |
| Large files stay coherent and navigable | Pass, with TF-1 | 877 lines, one surface: the real engine on one node. The sequence is necessary, because one VM serves the whole chain (DEC-012) |
| No stale, duplicated, disabled-without-reason or compatibility-only tests | Pass | Host-Docker paths are removed from the five reworked suites, not kept beside the new ones. No `.skip` or `.only`: the gates are `describe.skipIf` on documented variables |
| Coverage agrees with the investigation and execution evidence | Pass | CEL-01…13, RDC-01…03, PLC, CMP, CFA, DSK and MIG as in the execution report. Round 2's evidence (`evidence/api-e2e/CEL-r2/`) matches the assertions: CEL-11 `recordsWhenOffAnswered: []`; CEL-10 Remove at 784 ms, empty listing; CEL-13; CEL-12; CEL-04 exit 0 |
| Callers and fixtures exercise an independently established scenario | Pass | Off, Update and Remove during a start come from SR-008. The migration's seeded data has the released 739/752 shape, the input an upgrade receives (AC-011) |
| Each test enters through its real trigger and follows the real steps | Pass | Built nodes; real tool calls through the scripted evaluator; the real Extensions GraphQL mutations; the shipped package from a signed catalog; the real VM. The stand-in provider for the endpoint-only suites goes through the real Install route. The desktop suite mocks the role in its in-process server (TF-2 concerns only the words); that suite already mocked images and settings this way, and its subject is the screen, not the role |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TF-1 | `C/computer-engine-live.e2e.test.ts`, its header index (l.8-36) and the second `describe` title (l.356) | The index lists CEL-01…09 and CEL-11 only: CEL-10, CEL-12 and CEL-13 are missing. It says CEL-11 ends with "then Remove through the product", but since round 2 CEL-11's `finally` turns the engine On again and CEL-10 removes it (l.823-828, 868-875). The order line (l.13) and the `describe` title "CEL-02…CEL-09" don't show that the chain now runs to CEL-10, in the order 09 → 02 → … → 07 → 12 → 13 → 08 → 11 → 10. This suite's cases depend on their order; the index is where a maintainer learns it | Update the index: add CEL-10, 12 and 13 with their AC/DS, correct CEL-11's ending, give the run order, and retitle the `describe` (for example "CEL-02…CEL-13"). Comments only | `Local Fix`, `api_e2e_engineer` |
| TF-2 | `C/computer-desktop-live.e2e.test.ts` header (l.4-6) | "the role's provider is a stand-in whose `start` answers its endpoint and whose `stop` leaves it running". The code instead mocks `ComputerEngineRole` itself (`vi.mock("…/computer-engine-role.js")`, l.73-82), so no provider or extension is involved, unlike the suites that install the stand-in from the catalog | Say what the suite does: the role is mocked in-process to answer the test engine, and the real role and provider are proven in `computer-engine-live` and the stand-in suites. Comment only | `Local Fix`, `api_e2e_engineer` |

- Rerun after the fix: no live suite needs to run again, because no code or assertion changes. A typecheck of the two files (or the server typecheck against its baseline) is enough, and the re-review is the two comments.

## Follow-ups

- Follow-ups this review added: None.
- Record note: API/E2E renumbered the R-B row from FU-770-05 to FU-770-07, because FU-770-05 is the Solution Designer's Windows row. My CRR-003 entry's "FU-770-05" means the R-B row, now FU-770-07. CRR-005 says so; the historical entry is left as written.

## Latest Authoritative Result

- Result: `Fail`, two comment-only `Local Fix` findings. No test logic, assertion or coverage finding.
- Changed durable test paths reviewed: the 10 paths above.
- Unresolved finding IDs: TF-1, TF-2
- Recommended Recipient: `api_e2e_engineer`
- Notes: the durable tests are sound. They enter through real triggers, assert product outcomes, share one helper module, and clean up by exact names. After the two comment fixes, a quick re-review passes this to delivery.
