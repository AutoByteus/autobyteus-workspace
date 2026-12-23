# Code Review Report — autobyteus-153 `red-and-gated-tests`

## CRR-002: Implementation Review of IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 2. Prior result: CRR-001, Fail (CR-001, CR-002).
- **Review scope:** `Targeted Delta Review` of `81077cc7d5..0d37f9639f` outside `tickets/`: 7 test files. Head `6b639f55cc` adds only ticket documents. The base is still `origin/personal` `9705dc1c2d`.
- **Why targeted:** the delta removes unused items, rewrites one comment and repairs one more test file, which I reviewed as new code. No shared behavior or spine changes. The one shared helper it touches loses a parameter that no call passed.
- **Classification:** Medium / Low, confirmed. 45 files, test code and two module documents, nothing under `src/`.

### Prior Findings

| Finding | Status | Verification in the current code |
| --- | --- | --- |
| CR-001 | Resolved | All four items are gone and the 20 s value is unchanged. The implementer's new scan found four more of the same kind that I had missed: `calls(mentions)`, and the returned `runId`, `requests` and `messages`. They are removed too, each with no reader. The compiler still reports no unused name |
| CR-002 | Resolved | The header now says what is measured and that the lists carry no delegated runs. The 5 s it names is the web's `RUN_HISTORY_REFRESH_INTERVAL_MS` |

My statement in CRR-001 that no further leftovers were expected was wrong.

### New Code: `search-memory-owners` (`0d37f9639f`)

- **In scope.** REQ-009 covers a failure that this Task's acceptance runs find when its cause is small and clear. AC-002 did not hold under `TMPDIR=/tmp`, the default of the commands in TESTING.md.
- **The cause is right.** `agent-memory-layout.ts:36` shortens a folder name only when the ID is over 255 bytes. The application agent's ID holds its package path in hex, so its length followed the temporary folder's path.
- **The repair is at the cause.** The test owns its package path, so it makes that path long enough. The added folder is 42 characters with its separator, which adds 84 bytes to the ID: about 304 under `/tmp`, well over the limit.
- **Nothing is weakened.** OW-01 still requires the shortened name. OW-02 now takes the application's folder from the builder's return value instead of rebuilding the path, which removes a second copy of the builder's layout.
- **My runs at the head:** 3/3 with `TMPDIR=/tmp`, and 3/3 with a path of about 68 characters, as long as macOS gives.

### Candidate Finding And Mechanism Gate

| ID | Observation | Reality Check | Disposition | Reason |
| --- | --- | --- | --- | --- |
| C-7 | A test depends on the length of `TMPDIR` | A developer or agent runs the documented command, which falls back to `/tmp`. No coincidence needed | Reject as a finding; repaired | The premise is real, so the repair is justified |
| C-8 | Another suite behind the Antigravity gate could depend on it too | Same actor and command | Reject as a finding; note for API/E2E | No evidence of a second case. The implementer searched for other assertions on a shortened name and found none, and my 13-file sample in CRR-001 ran with `TMPDIR=/tmp` and passed |
| C-9 | The fake LM Studio's `requests` list is now read only for its length | N/A, structural | Reject | It numbers the replies, so it is used |

### Checks

- **Structural checks for the delta: Pass.** One owner for the package layout (category 4). No import change (category 5; no new folder pair, IMP-09). Names and comments are clear (category 8). Dead code: Pass (category 10).
- **Test plan (category 11): Pass.** `search-memory-owners`, the 45th file, is in the updated plan under `memory`. No test was added, moved or renamed, and the catalog check passes (IMP-09).
- **Recorded results used:** typecheck at baseline (IMP-09); the named suites, 237 passed (IMP-10); all 17 callers of the shared `calls` and both edited suites, 153 passed, 2 skipped, and the one failure that `0d37f9639f` repairs (IMP-11); architecture and helper tests, only NAS-86 fails (IMP-14).

### Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | – |
| 2 | Data Contract And Data-Model Tightness | 10, carried from CRR-001 | – |
| 3 | Data-Flow Spine Clarity And Preservation | 10, carried from CRR-001 | – |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | – |
| 5 | Dependency Graph And Direction | 10 | – |
| 6 | API / Interface / Query / Command Clarity | 10 | – |
| 7 | Separation Of Concerns And File Placement | 10, carried from CRR-001 | – |
| 8 | Naming Quality And Local Readability | 10 | – |
| 9 | No Backward-Compatibility / No Legacy Retention | 10, carried from CRR-001 | – |
| 10 | Cleanup Completeness | 10 | – (CR-001, CR-002 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | – |

### Findings, Follow-ups And Residual Risks

- **Findings:** None. **Follow-ups added:** None; FU-001 to FU-005 stand.
- **Not run:** the whole Antigravity set with `TMPDIR=/tmp`, and live suites. API/E2E decides on the first; it needs no provider and takes about 100 minutes.
- NAS-86 and `test:native-input-history` (autobyteus-827) stand from before.

### Latest Authoritative Result

- **Review decision:** `Pass` (CRR-002), **10/10**, no open finding.
- **Supported Product Scenario Gate:** Pass. **Material-Premise Gate:** Pass.
- **Recipient:** `/api_e2e_engineer` (primary); `/implementation_engineer` (informational).

---

# CRR-001: Implementation Review of IR-001 (superseded by CRR-002; evidence carried forward)

## Review Round Meta

- **Review entry point:** `Implementation Review`, round 1, `CRR-001`. Prior result: N/A.
- **Review scope:** `Full Review` of `9705dc1c2d..0b6b57aca8` outside `tickets/`: 44 files, +369/−272. Head `81077cc7d5` adds only ticket documents. The base is still `origin/personal`.
- **Reviewed as context:** requirements doc, design spec (SR-003), investigation notes, solution revision record (SR-001–SR-003), design review report (ARCH-REV-002, Pass 10/10), implementation handoff and record (IR-001), evidence SD-03, SD-04 and IMP-01 to IMP-08.
- **API/E2E and delivery inputs:** N/A.

## Routing Classification Review

- **Medium / Low, confirmed.** The change is test code plus two module documents. No file under `src/`, no contract, stored data, security or deployment surface.
- **Route:** Implementation Review, by the user's standing rule that every refactoring is reviewed before merge.

## Use Cases And Behavior Basis

Behavior-basis status: `Confirmed`. No new or contradicted behavior.

| UC | Status | Evidence in the code |
| --- | --- | --- |
| UC-001 | Confirmed | The stand-in backend answers `processAccount: () => null`, which the interface allows (`ProcessAccount \| null`). My run: passes |
| UC-002 | Confirmed | A Team or Org member's turn is read from the member's own stream, whose address comes from one owner, `memberStreamPath`. The changed expectations keep or strengthen their checks: NAT-1/2 name exact tools, C14-01's count must equal `delegated`, and the failure suite also requires the root stream to carry no ERROR |
| UC-003 | Confirmed | `withoutComputersFolder` and EC-04 put a file in the folder's place, so making the folder fails with EEXIST for root too. The failure really happens |
| UC-004, UC-005 | Confirmed | `builtTestServerProcessEnvironment` is the only place that decides what a started server gets: the preload, the caller's own `NODE_OPTIONS`, and `CHECKPOINT_DISABLE`. Both starters use it, and every use spreads it last |
| UC-006 | Confirmed | Live suites change only through the shared starters. Read and typechecked, not run |
| UC-007 | Confirmed | The probe uses the documented Nuxt proxy variables, as three other probes do. The shutdown fixture waits up to 2 s for a killed process to leave the table; a process that was not killed runs for minutes, so the check still fails for it |

The two module-document corrections match the code: the standalone host composes the credential proxy (`start-standalone-application-host.ts:232`), and the DeepSeek reason text is the one in `deepseek-harness-capability.ts:36`.

## Supported Product Scenario Gate

`Pass`. No finding here rests on a production or timing scenario. The findings are structural and rest on Core Principle 17, so they need no reality check.

### Candidate Finding And Mechanism Gate

| ID | Observation | Contract | Reality Check | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 | Four unused items remain in three touched test files | Principle 17; handoff "Dead code in the touched files and modules removed: `Yes`" | N/A, structural | CR-001 | Promote, this ticket | Same kind as the nine items the handoff removed, two of them in the same files |
| C-2 | The header of the list-timing suite describes a read the product no longer does | Principle 17 | N/A, structural | CR-002 | Promote, this ticket | The change rewrote this measurement, and its new comment contradicts the header |
| C-3 | The four wait limits the implementer removed on his own judgment | Principle 17 | N/A, structural | No call passes one; each value is unchanged | Reject | The removal is right. See "Two Questions" |
| C-4 | The 107-file Antigravity run was not repeated | Reuse of recorded results | N/A | IMP-05, IMP-07, my sample | Reject | See "Two Questions" |
| C-5 | Scan hits on wire types (`Frame.payload`, `ProcessEvent.at`, `hasMore`), evidence fields (`sentMs`, `journalMs`, the feed's `at`) and exports used only inside their file | Principle 17 | N/A, structural | Traced by hand | Reject | They describe a message that arrives, are written to an evidence file, or are used in their own file |
| C-6 | `remove-retired-built-in-agents-startup` sets `CHECKPOINT_DISABLE` itself | Principle 10 | N/A, structural | `:68`, `:122` | Follow-up FU-005 | The ticket does not touch this file |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Table above; no assertion weakened, no case removed, skipped or given a longer limit |
| Supplemental artifacts | 1 | N/A | None define behavior |
| Data contract; persisted data | 2 | N/A | No stored or exchanged shape changes |
| Reusable structures; shape tightness | 2 | Pass | Three local content readers became the shared `contentTextOf`; the web's two list queries are read from the web's source instead of copied |
| Spines; off-spine concerns | 3 | Pass | Tests follow the product's path: commands on the Team's stream, a member's turn on the member's stream |
| Design health assessment | 4 | Pass | As reviewed |
| Ownership; reuse; coordination; duplication | 4 | Pass | One owner each for the started server's environment and the member stream's address; two local-host lists and one suite's own preload lines are gone |
| Empty indirection; Authoritative Boundary Rule | 4 | Pass | No forwarding wrapper; suites do not build the preload themselves |
| Dependency graph; visible dependencies | 5 | Pass | IMP-03: no new reciprocal folder pair. No `src/` import changed |
| Interface clarity | 6 | Pass | `memberStreamPath(agent, root kind, root run)` names its subject |
| Separation, placement, layout | 7 | Pass | Helpers sit in their existing owner files |
| Naming | 8 | Pass | Names say what they do |
| Patch-on-patch | 9 | Pass | Causes repaired, no wrapper around an old fix |
| Test clarity, reuse, stale tests | 11 | Pass | One cause, one repair |
| Test plan: tests outside the picked groups | 11 | Pass | None. Every changed test is in the Coverage Decisions |
| Test plan: added, moved or renamed tests | 11 | Pass | None. All 44 files are modifications |
| Test plan: catalog | 11 | Pass | No entry needed; the catalog check passes (IMP-03) |
| API/E2E readiness | 11 | Pass | After the fix below |

**Source file size audit:** N/A, no source implementation file changed.

## Legacy And Cleanup

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanism | Pass | None |
| No old behavior retained | Pass | None |
| Dead code removed in touched files | **Fail** | CR-001 |

| Item | Type | Evidence | Required action |
| --- | --- | --- | --- |
| `TestNode.runningRuns`, `read-file-large-built-server.e2e.test.ts:113` | DeadCode | The only occurrence in the file; the class is not exported | Remove the getter |
| `ms = 20_000` of `openRun`'s `until`, `agy-interrupt-resend-transport.e2e.test.ts:104` | UnusedFlag | None of its calls (`:126`, `:129`, and every `run.until(…)`) passes it | Write `20_000` where it is used |
| `from = 0` of `replyText`, same file `:122` | UnusedFlag | `run.replyText()` is always called without it | `contentTextOf(messages)` |
| `containers` in what `scriptedDocker` returns, `computer-manager-harness.ts:41` | DeadCode | No test reads `docker.containers`; the local set is used inside | Remove the key, keep the local |

**Docs impact:** the two module documents are in the change and correct. No other document is affected.

**Additional material premises:** None.

## Two Questions From The Implementer

1. **The four wait limits: the call is right.** Principle 17 lists "configuration options with only one value still in use". No call passed any of them and the values did not change. CR-001's `until` at `:104` is the same case, in the same file.
2. **Not repeating the 107-file Antigravity run: accepted.** The type errors are the same with and without the removals (IMP-07), no untyped code reads a dropped field, and the nine suites that exercise the removals pass (IMP-05). As a cross-check I ran 13 other changed or dependent files at the head, with the scripted gate on: **61 passed, 2 skipped, 0 failed**. API/E2E can reuse SD-04 run 7.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | – |
| 2 | Data Contract And Data-Model Tightness | 10 | – |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | – |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | – |
| 5 | Dependency Graph And Direction | 10 | – |
| 6 | API / Interface / Query / Command Clarity | 10 | – |
| 7 | Separation Of Concerns And File Placement | 10 | – |
| 8 | Naming Quality And Local Readability | 10 | – |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | – |
| 10 | Cleanup Completeness | **8** | CR-001 (Medium), CR-002 (Low) |
| 11 | Tests And API/E2E Readiness | 10 | – |

Overall 9.8/10. Category 10 is below the 9.2 bar.

## Findings

### CR-001 — Medium, category 10: four unused items remain in touched test files

- **Protects:** Core Principle 17 (dead code in touched files goes, including what was dead before). Candidate C-1.
- **Problem:** the four items in the table above. Each offers a reader something nobody uses. The handoff says its scan's remaining hits are read by destructuring, a matcher or an evidence file; these four are not. `replyText(from)` is on a line this change edited, and the other `until` in the same file had this same limit removed.
- **Required action:** the four small edits in the table. No value changes. I scanned declared members, optional parameters, returned keys and exports of all changed TypeScript files and traced the hits, so I expect no further ones.
- **Checks for the fix:** the server typecheck and the affected suites (`agy-interrupt-resend-transport`, `read-file-large-built-server`, `tests/unit/computers`). Nothing else needs a rerun.
- **Classification:** `Local Fix`, implementation.

### CR-002 — Low, category 10: a header describes a read that no longer exists

- **Protects:** Core Principle 17. Candidate C-2.
- **Problem:** `history-list-read-timing.e2e.test.ts:8-9` says every list read reads "each delegated child's own file, through RunViewChildren.read() (listed-team-rows.ts, collaboration-root-history.ts)". `RunViewChildren` and `listed-team-rows.ts` are gone from `src/` (autobyteus-461), and the comment this change adds to the same file says "the list reads carry none". A reader cannot tell what the measurement measures.
- **Required action:** say what the suite measures now: the web's two list reads, with and without many delegated runs, which those reads no longer carry.
- **Classification:** `Local Fix`, implementation, with CR-001.

## Follow-ups

- Added: FU-005 (one suite's own `CHECKPOINT_DISABLE`). FU-001 to FU-004 stand.

## Classification And Recipient

- `Local Fix`, implementation-owned. Recipient: `/implementation_engineer`. It returns here for a targeted review.

## Residual Risks

- Live suites were not run; on an image host they now start ordinary nodes, as the design records.
- C14-01 finds two web queries by name. If one is renamed it fails with a clear message.
- NAS-86 and `test:native-input-history` (autobyteus-827) stand from before.

## Result Of CRR-001

- **Review decision:** `Fail` (CRR-001)
- **Entry point:** Implementation Review
- **Supported Product Scenario Gate:** Pass
- **Material-Premise Gate:** Pass
- **Score:** 9.8/10; category 10 at 8 (CR-001, CR-002), all others 10
- **Recipient:** `/implementation_engineer`
- **Note:** the repairs and their structure are good. Only small leftovers stand between this and a pass.
