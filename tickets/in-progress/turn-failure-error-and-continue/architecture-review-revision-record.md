# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete SR-004 | SR-001..SR-004 | N/A | Fail (Design Impact) | 8.5; 7 (Ownership, Design Walk) | AR-001..AR-011 |
| ARCH-REV-002 | Round 2 / SR-005 answers | SR-005 | Fail | Fail (Design Impact) | 9.5; 7 (Shared Structures, Design Walk) | AR-001, AR-004, AR-011 open; AR-002, AR-003, AR-005..AR-010 resolved |
| ARCH-REV-003 | Round 3 / SR-006 answers | SR-006 | Fail | Fail (Design Impact) | 9.7; 7 (Design Walk) | AR-012 (new), AR-011 open; AR-001, AR-004 resolved |
| ARCH-REV-004 | Round 4 / SR-007 answers | SR-007 | Fail | Fail (Design Impact) | 9.7; 7 (Use Cases, supplement) | AR-013 (new); AR-011, AR-012 resolved |
| ARCH-REV-005 | Round 5 / SR-008 answer | SR-008 | Fail | Pass | 10; 10 | AR-013 resolved; none open |

## Revision Entries

### ARCH-REV-001 — First review of the SR-004 package

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 1; the Solution Designer's SR-004 package (commit `d89c35e157`), which supersedes SR-003. The SR-003 review was interrupted by the user before any result, so there is no earlier result.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-004.md`; N/A
- Relevant solution revision IDs: SR-001, SR-002, SR-003, SR-004
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, Design Impact
- What changed in the review result or what baseline was established: baseline. Module graph of `autobyteus-server-ts/src` at `211d405d3e` built with the AST parser (`/tmp/ar83/base.json`); no new module pair from the planned edges; kept cycles recorded as FU-005.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003..AR-009 (Medium), AR-010, AR-011 (Low)
- Material classification changes: none (Large / High confirmed)
- Score change and the resolved or new findings behind it: initial score 8.5; categories 5 and 11 at 7 (AR-002, AR-001)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: U-001 reproduction; native adjacent user messages per provider; list-row file reads; see the report's Residual Risks.

### ARCH-REV-002 — Re-review of SR-005

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 2; SR-005 (commit `86cd63849c`), the Solution Designer's answers to ARCH-REV-001
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-005.md`; AR-001..AR-011
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Fail (8.5)
- Current authoritative decision: Fail, Design Impact
- What changed in the review result: eight findings resolved; AR-001 and AR-004 still open. SR-005's rule is sound, but its display-boundary list includes an internal source (`team-leaf-agent-statuses.ts`, which feeds `RunningAgents` and Task status) and leaves out the run status feed (the phone list's and desktop trees' status, and the web's liveness signal). DEC-016 judged within REQ-008. Module graph reused (base unchanged); the new direct edge `projects → agent-execution` lies inside an existing strongly connected component and follows DS-005 forward, so it is not a break.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Still open (High), revised once | SR-005 display boundaries, `restoreOpenTurnFailure` | Restart and the two list sites fixed; the run status feed is kept `offline` (`run-status-service.ts:51,225,247,252`; read by `useMobileRunTree.ts:79-84`, Team/Task/Org trees) |
| AR-002 | Open (High) | Resolved | DEC-016, `claimOpen` | One claim for both continuers; listener claims before the chooser; releases on no_fallback/failure |
| AR-003 | Open | Resolved | DS-002 | Native failure = active identified turn |
| AR-004 | Open | Still open (High, raised from Medium), revised once | SR-005 display rule, web `runStatusOf` | `team-leaf-agent-statuses.ts` feeds `RunningAgents.statusesOf` (`team-run-agent-access.ts:109-116`, `running-agents.ts:46-48`) and `task-run-control.ts:52`; web `runStatusStore.isLive/isRunLive` = status ≠ offline (`runStatusStore.ts:55,62-63`) |
| AR-005 | Open | Resolved | DS-009, `prefaceShownWithInput(fields)` | `INTER_AGENT_MESSAGE` on payload, accumulator, native ingest, replay, web |
| AR-006 | Open | Resolved | `CONTINUE_TURN_RESULT`, `continued`, DEC-017 | Seven outcomes, one text each |
| AR-007 | Open | Resolved | `PROCESS_FALLBACK_LAUNCH` + `isFallbackLaunchConfigured` | Loud when unbound; one binding |
| AR-008 | Open | Resolved | `fallbackLaunch(..., exclude)` | Excluded before both picks; delegation passes null |
| AR-009 | Open | Resolved | `turn-failure-records.ts` / `TurnFailureStore` | Plain sync reads imported; store passed in to three owners |
| AR-010 | Open (Low) | Resolved | requirements SR-005 | UC-013 and UI section corrected |
| AR-011 | Open (Low) | Still open (Low), partly fixed | design spec | Remaining stale lines 141, 172, 219, 286, 358, 370, 523, 634; inter-agent component unnamed |

- New or remaining finding IDs: AR-001 (High), AR-004 (High), AR-011 (Low)
- Material classification changes: AR-004 raised to High (the SR-005 conversion at the leaf statuses would break preserved running-agent behavior)
- Score change: 8.5 → 9.5 overall; categories 8 and 11 at 7
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: if AR-001 or AR-004 are still open after the next revision, they become `recurring` and return as a Requirement Gap.

### ARCH-REV-003 — Re-review of SR-006

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 3; SR-006 (commit `1081a9a630`), the answers to ARCH-REV-002
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-006.md`; AR-001, AR-004, AR-011
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: Fail (9.5 average; categories 8 and 11 at 7)
- Current authoritative decision: Fail, Design Impact
- What changed in the review result: the server side is complete. One carrier per meaning: `status` = liveness, unchanged; `last_turn_failed` = open failure, on every client contract including the run status feed. AR-001 and AR-004 resolved. New AR-012: the web renderers of the status word (phone and desktop run headers, desktop list row dots, Team member row, delegated/stable rows) don't read the flag, and the open context has no field for it. The user chose the separate failure file over raw traces in this round (recorded, not a finding).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High), revised once | Resolved | SR-006 carriers table | Feed: every OFFLINE answer becomes `offlineAnswerOf(memoryDir)`, `agentsOf` entries carry `memoryDir`; list items, Team member rows, Org unit rows and task root views carry `last_turn_failed` |
| AR-004 | Open (High), revised once | Resolved | SR-006 rule | `status` never converted; liveness readers listed unchanged; `team-leaf-agent-statuses.ts` untouched; `last_turn_failed` separate |
| AR-011 | Open (Low) | Still open (Low), mostly fixed | design spec | Remaining: lines 176 and 526 say `TURN_ALREADY_SWITCHED` (outcome `already_switched`) |
| AR-002, AR-003, AR-005..AR-010 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: AR-012 (High, new), AR-011 (Low)
- Material classification changes: none
- Score change: 9.5 → 9.7 overall; category 8 back to 10; category 11 at 7 (AR-012)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: none beyond the report's Residual Risks

### ARCH-REV-004 — Re-review of SR-007

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 4; SR-007 (commit `009b542a4f`), answers to ARCH-REV-003
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-007.md`; AR-012, AR-011
- Relevant solution revision IDs: SR-007
- Prior authoritative decision: Fail (9.7; category 11 at 7)
- Current authoritative decision: Fail, Design Impact
- What changed in the review result: the web side of `last_turn_failed` is complete for every agent status renderer. New AR-013: SR-007 keeps a Team's own aggregate dot unchanged "by decision", against the approved UI spec (UXJ-001 "its Team row follows the Team rule"; VIS-016 "red dots … on the Release Team", built from a not-live failed member).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-012 | Open (High) | Resolved | SR-007 flag holders and renderer table | Checked each renderer at its lines (headers, list rows, member row, delegated/stable rows, Org tree, phone rows, task roots); liveness readers unchanged |
| AR-011 | Open (Low) | Resolved | lines 176, 526 | `already_switched` |
| AR-001..AR-010 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: AR-013 (High, new)
- Material classification changes: none
- Score change: 9.7 → 9.7 overall; category 11 back to 10; category 1 at 7 (AR-013)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: none beyond Residual Risks

### ARCH-REV-005 — Re-review of SR-008

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 5; SR-008 (commit `86faf825d9`), answer to ARCH-REV-004 AR-013
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-008.md`; AR-013
- Relevant solution revision IDs: SR-008
- Prior authoritative decision: Fail (9.7)
- Current authoritative decision: Pass
- What changed in the review result: AR-013 resolved. The Team row follows the Team rule over its members' shown statuses: the feed's `RunState.lastTurnFailed` and `displayedTeamStatus`. The web's own folds use the members' flags. Every Team-row reader is display-only; liveness stays on the raw state.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-013 | Open (High) | Resolved | SR-008 | `run-status-service.ts:143-149` (state) and `:193-199` (`tellState`) carry the flag; `teamRunStatus` readers `RunListRow.vue:38`, `RunDefinitionGroups.vue:176,248`, `mobileRunListRows.ts:120` are all display |
| AR-001..AR-012 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change: 9.7 → 10
- Recommended recipient: implementation engineer; Solution Designer informed
- Remaining risks or uncertainty: the report's Residual Risks

### ARCH-REV-006 — Review of SR-009 (the user's storage decision, DEC-020)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 6; SR-009 (commit `23077c41a4`): a failed turn is a `turn_failure` raw trace; `closed` and `continued` are derived from the traces
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-009.md`; no prior open finding
- Relevant solution revision IDs: SR-009 (DEC-020)
- Prior authoritative decision: Pass (ARCH-REV-005, 10/10)
- Current authoritative decision: Fail, Design Impact
- What changed in the review result: the storage, the writer and the reader's signatures pass, including the server's append into the native file. Two reading rules don't pass. AR-014: the derived facts are defined by record position, while a late classification can be appended after a newer turn. AR-015: the after-a-switch fallback reads only the newest archive segment, which after a second switch holds only the first marker.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001..AR-013 | Resolved | Resolved | SR-009 keeps the reader's signatures, the carriers, the claims' semantics and the web | unchanged callers of `turnFailedOf`/`openTurnFailureOf`; `claimOpen` still shared with Model Routing |

- New or remaining finding IDs: AR-014 (Medium, new), AR-015 (Medium, new)
- Material classification changes: none (`Large` / `High`)
- Score change: 10 → 9.6; category 2 at 8 (AR-014), category 11 at 8 (AR-015)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: the report's Residual Risks (journal hand-over line, native `seq`, Team snapshot tail reads)

### ARCH-REV-007 — Re-review of SR-010

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 7; SR-010 (commits `ae0c32ffd9`, `7b45b05263`), answers to ARCH-REV-006
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-010.md`; AR-014, AR-015
- Relevant solution revision IDs: SR-010
- Prior authoritative decision: Fail (9.6)
- Current authoritative decision: Fail, Design Impact
- What changed in the review result: AR-014 and AR-015 are resolved. New AR-016: the new backward JSONL reader would sit in the server and re-implement the line rule that autobyteus-ts `jsonl-log-file.ts` owns, where `readLastJsonlRecord` already reads backwards and the rule's helpers are private.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-014 | Open (Medium) | Resolved | SR-010 "The rules", "The backward read", the replay, walk rows | Each walk row checked against the rules. Also checked: the native next-input race (L = T2) and R-18 under T2 (a residual: refusal text only, needs a client left open across a restart) |
| AR-015 | Open (Medium) | Resolved | SR-010 archive walk | `run-memory-file-store.ts:182-190` methods exist; the two-switch and late-after-switch rows hold |
| AR-001..AR-013 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: AR-016 (Medium, new)
- Material classification changes: none (`Large` / `High`)
- Score change: 9.6 → 9.8; categories 2 and 11 back to 10; category 5 at 8 (AR-016)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: the report's Residual Risks (R-18 notice under a newer turn added)

### ARCH-REV-008 — Re-review of SR-011

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 8; SR-011 (commits `2d4672ad57`, `bd1b4b3d25`), answer to ARCH-REV-007
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-011.md`; AR-016
- Relevant solution revision IDs: SR-011
- Prior authoritative decision: Fail (9.8)
- Current authoritative decision: Pass
- What changed in the review result: AR-016 is resolved. `scanJsonlRecordsFromEnd` sits in `jsonl-log-file.ts` and shares its line rule. The store exposes `scanActiveRawTracesFromEnd` and `scanCompleteArchiveSegmentFromEnd`. The server reads only through the store. The R-18 note is an accepted residual.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-016 | Open (Medium) | Resolved | SR-011 | `jsonl-log-file.ts:167` (forward scan), `:212` (`readLastJsonlRecord`); store `:182-188`, `:250-261`; the withdrawn reader is marked at design-spec.md:950 |
| AR-001..AR-015 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 9.8 → 10
- Recommended recipient: implementation engineer; Solution Designer informed
- Remaining risks or uncertainty: the report's Residual Risks

### ARCH-REV-009 — Review of SR-012 (answer to code review CRR-001 CR-002)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 9; SR-012 (commit `3e5d3cc822`), Design Impact from code review CRR-001 CR-002 (two new depth-2 pairs)
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-012.md`; Code Reviewer `code-review-report.md` CR-002
- Relevant solution revision IDs: SR-012
- Prior authoritative decision: Pass (ARCH-REV-008)
- Current authoritative decision: Pass
- What changed in the review result: the Dependency Rules make `turn-failures` a leaf. `AgentRun` reads the flag from its lifecycle state, and `FailedTurnContinuation` moves to `agent-collaboration/execution/services`. Simulated on head `a10128e8e6`: two-way pairs 116 → 114 (= base), with no new pair. The remaining component membership goes through base edges (FU-005). Reviewer's own miss: rounds 6–8 did not run the graph on the SR-009 edges.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CRR-001 CR-002 | Open (Design Impact, from code review) | Resolved in design | SR-012 | depth-2 AST graph: base / head / simulation (`/tmp/ar83s`, `CRR-001-module-graph*.cjs`) |
| AR-001..AR-016 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 10 → 10
- Recommended recipient: implementation engineer, with Local Fixes CR-001, CR-003, CR-004 (keep `openTurnFailureId`), CR-005; Solution Designer informed
- Remaining risks or uncertainty: the report's Residual Risks (cycle membership via base edges → FU-005)

### ARCH-REV-010 — Review of SR-013 (answer to code review CRR-003 CR-007)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 10; SR-013 (commit `29149ba145`), Design Impact from the failure-origin review CRR-003 CR-007 (API-REV-001 F-2: a stopped Org's rows never read Error)
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-013.md`; Code Reviewer `code-review-report.md` CR-007 (and CR-006, Local Fix, carried along)
- Relevant solution revision IDs: SR-013
- Prior authoritative decision: Pass (ARCH-REV-009)
- Current authoritative decision: Pass
- What changed in the review result:
  - The feed's offline enumeration of an Org now comes from `RunOwnAgentsReader.orgUnitAgentsOf`. It reads the same `containerTreeOf` parts as the rows.
  - Memory folders come from `listRootAgentMemoryDirs` per unit root.
  - Delegation's `partsOf` is unchanged.
  - No new import.
  - Verified in code: the unit runs' storage, the feed's `startLocal`/`allOffline`, and the live statuses. CR-006 is confirmed as a container-owned unit-root restore.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CRR-003 CR-007 | Open (Design Impact, from code review) | Resolved in design | SR-013 | `run-own-agents-reader.ts:82-85,98-117`; `collaboration-composition.ts:327-341`; `agent-memory-location-service.ts:69-75`; `agent-org-unit-runs.ts:38-61`; `run-status-service.ts:227-269` |
| AR-001..AR-016, CRR-001 CR-002 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 10 → 10
- Recommended recipient: implementation engineer, with Local Fix CR-006; Solution Designer informed
- Remaining risks or uncertainty: the report's Residual Risks (a unit added while the feed entry is held; two derivations of Org agent memory placement)

### ARCH-REV-011 — Review of SR-014 (answer to code review CRR-004 CR-008)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 11; SR-014 (commits `6c37b403b7`, `df346b0706`), Design Impact from CRR-004 CR-008
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-014.md`; Code Reviewer `code-review-report.md` CR-008 (CR-001 and CR-006 traced to it)
- Relevant solution revision IDs: SR-014
- Prior authoritative decision: Pass (ARCH-REV-010)
- Current authoritative decision: Fail
- What changed in the review result:
  - The cause and the rule (restore on the message path's owner, deliver through the restored root, `LiveAgentRoots` kept for Model Routing) are accepted.
  - The Team `admitForInput`, the Org `unitRootOf` and FU-008 are verified.
  - Two Medium Design Impacts remain:
    - AR-017: the `agent` binding has no memory directory for an agent that has not started, so a stopped Org agent unit gets `not_continuable` again. Also, `resolveRootAndEnsureAgent` is not the message path and returns no root.
    - AR-018: the handlers' reach to `agentInputTargetOf` in `compositions` is unnamed, and an import would add a new two-way pair, `services/agent-streaming ↔ compositions`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CRR-004 CR-008 | Open (Design Impact, from code review) | Cause and rule accepted; resolution pending AR-017, AR-018 | SR-014 | handler and container code at `859062b7a7` (report Round 11 evidence) |
| AR-001..AR-016, CRR-001 CR-002, CRR-003 CR-007 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: AR-017 (Medium, cat 11), AR-018 (Medium, cat 6)
- Material classification changes: none (`Large` / `High`)
- Score change: 10 → 9.6
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: the report's Residual Risks (`NoticePostOutcome`'s home, `admitForInput` called twice, the kind tag of `unitRootOf`)

### ARCH-REV-012 — Re-review of SR-014 as amended (answers to ARCH-REV-011)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 12; the SR-014 amendment (commits `2f2abb80cd`, `9b8014300f`)
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-014.md` (unchanged), design-spec.md "SR-014 answers to ARCH-REV-011"; AR-017, AR-018
- Relevant solution revision IDs: SR-014
- Prior authoritative decision: Fail (ARCH-REV-011, 9.6)
- Current authoritative decision: Pass
- What changed in the review result:
  - The `agent` binder takes the stored folder, `metadata.memoryDir`, the folder the run is activated with.
  - The agent stream's Continue uses `inputRefusal` → `resolveRoot`, as a message does, and the readying, launch and switch reasons were verified in code.
  - The binders are injected by the composition.
  - The one new depth-2 edge, a type import, lies within an existing component, so no pair is added.
  - The three residuals are taken.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-017 | Open (Medium, cat 11) | Resolved | SR-014 amendment | `agent-run-metadata-types.ts:11`; `standalone-agent-run-lifecycle-service.ts:513`; `agent-memory-location-service.ts:47-53`; manager `:173-187,369`; root `:193-217` |
| AR-018 | Open (Medium, cat 6) | Resolved | SR-014 amendment | depth-2 AST graph (114 pairs); reachability: `services/agent-streaming` and `agent-org-execution/container` already share one strongly connected component |
| CRR-004 CR-008 | Cause and rule accepted, resolution pending | Resolved in design | SR-014 | as above |
| AR-001..AR-016, CRR-001 CR-002, CRR-003 CR-007 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 9.6 → 10
- Recommended recipient: implementation engineer; Solution Designer informed
- Remaining risks or uncertainty: the report's Residual Risks (the `OrgUnitRoot` home, a suggestion; the implementer's graph comparison)

### ARCH-REV-013 — Review of SR-015 (answer to CRR-007; DEC-021)

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Review round and trigger: round 13; SR-015 (commits `b4067f9c55`, `afc5a3a450`), Design Impact from CRR-007 CR-010; CR-011 Local Fix; DEC-021 (B)
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review-sr-015.md`; Code Reviewer `code-review-report.md` CRR-007 (CR-010, CR-011)
- Relevant solution revision IDs: SR-015
- Prior authoritative decision: Pass (ARCH-REV-012)
- Current authoritative decision: Pass
- What changed in the review result:
  - `standingOf` makes "exists, not archived" one answer, with a contained unit taking its Org's row. `plan()` and the commit use it.
  - Model Routing on Org agent units falls within 646 DEC-003 (a), "every run".
  - The contained-unit source table checked out.
  - CR-011 and the DEC-021 Org row were verified against the web code. No new module edge.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CRR-007 CR-010 | Open (Design Impact, from code review) | Resolved in design | SR-015 | `standalone-in-place-runtime-switch.ts:85-102`; `agent-run-history-catalog-service.ts:155-162,201-219`; `agent-run-runtime-switch-commit.ts`; `run-events-composition.ts:128-145`; 646 DEC-003 |
| AR-001..AR-018, CRR-001 CR-002, CRR-003 CR-007, CRR-004 CR-008 | Resolved | Resolved | — | unchanged |

- New or remaining finding IDs: none
- Material classification changes: none (`Large` / `High`)
- Score change: 10 → 10
- Recommended recipient: implementation engineer, with CR-011 and the DEC-021 Org row; Solution Designer informed
- Remaining risks or uncertainty: the report's Residual Risks (construction order of the Org catalog, `standingOf` inside the commit's queue, the Org row and background tasks)
