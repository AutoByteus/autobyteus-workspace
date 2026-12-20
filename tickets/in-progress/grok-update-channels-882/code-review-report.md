# Code Review Report — autobyteus-882

Round 2 covers **part two**, agent runs on Grok 2.x (IR-003). Round 1 covered part one, the merged Switch change; its result is in [CRR-001](code-review-revision-record.md).

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), SR-010
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md), as cited by the design
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), SR-011
- Supplemental Task Artifacts Reviewed As Context: `evidence/grok-2-agent-runs/` (turn totals, stop, background command, session options); [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: SR-006 to SR-012
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-003
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md), IR-003
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-003
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Full Review` of part two, with a recheck of CR-001
- Review Scope Evidence (round >1): part two is new code across the run path, the usage record and the web. Round 1 saw none of it
- Trigger: the Implementation Engineer's request, for the user
- Prior Review Round Reviewed: CRR-001
- Latest Authoritative Round: 2
- Failure-origin fields: N/A
- Delivery Revision Record Reviewed: [delivery-revision-record.md](delivery-revision-record.md), DR-001 and DR-002, for the release hold

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches the start of every Grok run and the shared ACP layer

## Review Scope

- Changed implementation and behavior reviewed: `git diff d82f742a4e 947fc06afa -- . ':!tickets'` (91 files, +1167/−426), read in full
- Files / areas reviewed: tool-list reads, session authority and dispatcher; ACP launcher, session and profiles; Grok profile, usage, launch, capability and limits; DeepSeek profile; usage record; web meter and settings; smoke script; documents; every changed test and fixture
- Explicit exclusions: real Grok, accounts and live data. The Switch code is unchanged since round 1
- Checks I ran: one temporary unit probe of an early end, run twice with the scripted agent in an empty home (CR-002). The probe file is removed and the worktree is clean. All other results below are recorded ones that I read

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes, UC-013 to UC-024, REQ-009 to REQ-017
- Design spec's use cases and production paths verified against the implementation: yes; UC-017 differs in one case (CR-002)
- Design review report and round confirmed: ARCH-REV-003, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none for this review. The plan answer of `_x.ai/account/usage` stays open upstream (DEC-013, U-3)

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-013, 014 | Confirmed | Launcher takes the read → spawn → open with `rules` → model, then effort → wait for the run's own `tools/list` → ready. No version check | |
| UC-015, 016 | Confirmed | The same steps for load and resume; instructions are sent again as session `_meta`. A reopen ends the old process first and takes a new read | |
| UC-017 | Confirmed, one case wrong | Not read: 15 s, then the new message. Ended while waiting: at once, "stopped unexpectedly". Ended earlier in the start: at once, but with the wrong text | [CR-002](#findings) |
| UC-018 | Confirmed | Unchanged conversion; the recorded 2.x frames arrive inside the turn | |
| UC-019 | Confirmed | Zero reports are ignored; `turn_completed` adds the total before the turn ends, unless this session already reported a call. Record, meter and settings show it without a call count | |
| UC-020 | Confirmed | `_x.ai/billing`, then `_x.ai/account/usage` on "method not found" only, over the same connection | |
| UC-021 | Confirmed | Relay launch is unchanged apart from the removed model and effort arguments | |
| UC-022, 023 | Confirmed | DeepSeek Harness: no wait, no `_meta`, same option selection | |
| UC-024 | Confirmed for this stage | Baseline (API-08), smoke rows and fakes are in place. The rest of the real suite belongs to API/E2E | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Coherent Goal | Supported Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-013 to 016 | User | Grok user | Start or continue an agent | New agent, restore, changed tools | Normal | As above | The agent has its tools and instructions | REQ-009, REQ-011 | Supported Normal Scenario | Use |
| S-2 | UC-017 | System | Grok process | Grok ends while starting | Any agent start | Edge | Process ends → pending request or wait fails → start fails | Fails at once and says that Grok stopped | REQ-010, AC-021 | Supported Explicit Edge Scenario | Use |
| S-3 | UC-019 | User | Grok 2.x user | See the tokens of a run | Token Meter, Settings | Normal | `turn_completed` → usage record → page | Right totals, nothing counted twice | REQ-013; real 2.0.25 frames | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | An early end outside the wait reports "ACP connection closed" | S-2 | Grok ends during its start | The user does not learn that Grok stopped | Probe, below | Promote | This ticket | CR-002 |
| C-2 | Two comments still describe replaced behavior | Engineering contract: cleanup | | Misleads the next reader | Code | Promote | This ticket | CR-003 |
| C-3 | `awaitToolListRead` gives another text if Grok is already gone when it starts | S-2 | As C-1 | Only between the last option answer and the next line of code | Code | Reject as its own finding | | CR-002's fix covers it |
| C-4 | A total that arrives after the turn would be lost | S-3 | Frame order | None: `turn_completed` always comes before the prompt's answer, also for stopped and self-started turns | `turn-totals-2x`, `turn-totals-tool-2x`, `stop-2x`, `background-command-2x` | Reject | | Not reachable |
| C-5 | A reused read could be answered by an old Grok | S-1 | Reopen after a failed one | The old process has ended before the new read is taken; its 2.x service ends with it | `AcpSessionLauncher.end`; ARCH-REV-003 | Reject | | AC-021 still checks the service on real Grok |
| C-6 | The price step is chosen from a whole turn's input | S-3 | A long turn | The estimate can be too high | Code | Already recorded | Follow-up | FU-004 |
| C-7 | Settings could say "no usage" for a 2.x-only period | S-3 | Only 2.x used | None: the server's rule needs zero reports and zero tokens | `token-usage-analytics-aggregation-policy.ts:21` | Reject | | Correct |
| C-8 | A failed Grok suite could be overwritten by a later result in the smoke script | UC-024 | The suite fails | None: an error is only replaced by another error | `release_smoke.py`, `main()` | Reject | | Correct |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | All paths trace correctly except one case of UC-017 | CR-002 |
| Approved behavior-defining artifacts | 1 | Pass | The 15 s message matches the design; no new UI | None |
| Data contract followed | 2 | Pass | `grok_acp_turn`: `per_turn`, gross input, no call, no prompt size. Matches the real 2.x numbers | None |
| Persisted-data decision followed | 2 | Pass | No migration, as decided | None |
| Reusable owned structures | 2 | Pass | One effort rule (`grokBuildModelEfforts`) for the model list and the run | None |
| Shared-structure tightness | 2 | Pass | One predicate, `isUncountedCallsTurn`; a Claude total keeps its old meaning, with a test | None |
| Data-flow spine preserved | 3 | Pass | DS-001 and DS-002 as designed | None |
| Off-spine concern clarity | 3 | Pass | The read tracker only records; it decides nothing | None |
| Task design health assessment preserved | 4 | Pass | The readiness messages, their types and the waiter list are gone | None |
| Ownership boundaries | 4 | Pass | The tool server owns the read, the session the wait and its timer, the profile the limit | None |
| Existing capability reuse | 4 | Pass | Uses the existing option step and run-session authority | None |
| Repeated coordination ownership | 4 | Pass | One place waits, for new, restore and reopen | None |
| No unjustified duplication | 4 | Pass | None found | None |
| Empty indirection | 4 | Pass | None found | None |
| Authoritative Boundary Rule | 4 | Pass | The launcher uses the run-scoped port, not the host's tracker | None |
| Dependency graph | 5 | Pass | IMP-36: 0 new reciprocal pairs; the file group shrinks from 410 to 409 | None; see the note below |
| Visible dependencies | 5 | Pass | The tracker is passed in at the host | None |
| API boundary clarity | 6 | Pass | `nextToolListRead(runId)`; ordered limit methods | None |
| Separation of concerns | 7 | Pass | Each file keeps one owner | None |
| File placement | 7 | Pass | One new source file, beside the dispatcher | None |
| Layout judgment | 7 | Pass | Unchanged | None |
| Naming | 8 | Pass | `sessionMeta`, `toolListReadTimeoutMs`, `grok-build-usage.ts` say what they are | None |
| Patch-on-patch control | 9 | Pass | The old wait was replaced, not wrapped | None |
| Test scenarios and assertions | 11 | Pass | Early, late and missing reads, scope, reopen, mixed usage, Claude and DeepSeek controls. The missing early-end case is part of CR-002 | None |
| Fixtures and structure | 11 | Pass | Both fakes read the real tool list; the 2.x turn is cut from a real one | None |
| No stale or compatibility tests | 11 | Pass | `FAKE_ACP_REPORT_MCP_READY` is gone from all code | None |
| Plan: tests outside picked groups | 11 | Pass | None found | None |
| Plan: added, moved or renamed tests | 11 | Pass | One new test file, in the `grok-runtime` folder | None |
| Plan: catalog | 11 | Pass | IMP-35: 3,661 files, OK. `TESTING.md` and catalog text belong to API/E2E (AC-029) | None |
| API/E2E readiness | 11 | Pass | Safe to run: the suite refuses inherited `GROK_*` and `XAI_*` settings | None |

**IMP-36, the four new edges.** Accepted: launcher → session authority is a type, in the same direction as the factory. Grok profile → launch profile carries the one effort rule (AR-008). The other two come from renaming the usage file.

**Open points of round 1.** P-1 (clean environment is checked), P-2 (before the fix, 1.0.116 passes and 2.0.25 fails) and P-3 (no build output in the commit) are done.

**Recorded checks read:** 240 server, 56 web and 27 smoke-script tests passed; 0 production type errors; test-type baseline 848 → 846.

## Source File Size And Structure Audit

No changed source file is over 500 non-empty lines, and no change is over 220 lines. The largest:

| Source File | After (non-empty) | Change | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `tokenUsageMeterStore.ts` | 460 | +5/−4 | Pass | Pass | Pass | Pass | None | None |
| `TokenUsageMeterPanel.vue` | 457 | +4/−2 | Pass | Pass | Pass | Pass | None | None |
| `acp-agent-session.ts` | 439 | +26/−38 | Pass | Pass | Pass | Pass | None | None |
| `agent-run-token-usage.ts` | 391 | +5/−0 | Pass | Pass | Pass | Pass | None | None |
| `release_smoke.py` | 353 | +65/−6 | Pass | Pass | Pass | Pass | None | None |
| `acp-session-launcher.ts` | 224 | +19/−16 | Pass | Pass | Pass | Pass | None | None |
| `grok-build-usage.ts` (new name) | 76 | +82/−0 | Pass | Pass | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Both Grok lines use one path |
| No legacy old-behavior retention in changed scope | Pass | `_x.ai/billing` first is the approved 1.x method, not a leftover |
| Dead code removed in the touched files and modules | Pass | `grok-build-mcp-readiness.ts` and its types are deleted |

Dead / Obsolete / Legacy Items Requiring Removal: the two comments in CR-003.

## Docs-Impact Verdict

- Docs impact: `Yes`, done for the server documents
- Why: start, usage and limits changed. `grok_build_runtime.md`, `agent_tools_mcp_server.md`, `token_usage.md` and `agent_runtimes.md` match the code
- Files or areas likely affected: `TESTING.md` and the catalog (API/E2E), `RELEASE.md` (Delivery)

## Additional Material Premise Validation

None beyond the gate above. The design's premises were checked in ARCH-REV-003.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-002 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-003 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Pass bar 9.2 in every category. Overall 9.7.

## Findings

### CR-002 — `High`, category 1: when Grok ends early in its start, the message doesn't say that Grok stopped

- Protects: UC-017 ("ends while starting … says why"), REQ-010 and AC-021 ("fails at once and says that Grok stopped"). Candidate C-1
- Problem: the right message appears only when Grok ends during the wait for its tools. When it ends earlier, the user gets `Error: ACP connection closed`. The start does fail at once, and no agent runs without its tools; only the text is wrong
- Evidence, scripted agent through the real backend factory:

  | Grok ends at | Message now |
  | --- | --- |
  | `initialize` | `ACP connection closed` |
  | `session/new` | `ACP connection closed` |
  | `session/set_config_option` | `ACP connection closed` |
  | The wait for its tools | `ACP_TRANSPORT_CLOSED: Fake Agent stopped unexpectedly.` |

- Cause: the pending request fails with the SDK's own error. `acp-session-launcher.ts:184` finds no safe text for it (`acp-error-message.ts:4,25`) and throws it unchanged; `createAgentRun` returns it as the message (`agent-run.ts:194`). A reopen shows it too. The first two rows are older than this change. The third is new for Grok: model and effort are now requests between the open and the wait
- Why `High`: it breaks an approved "must" on an approved edge case, and the severity table has no lower level for that. The fix is small
- Required action: when Grok stopped by itself during `open`, report that it stopped, in one place for all steps. A start that we end ourselves keeps its own reason. Add a unit case for an end during `session/new` or restore, and one during the option step
- Classification and owner: `Local Fix`, Implementation Engineer. The design already wants this text for an early end

### CR-003 — `Low`, category 10: two comments describe what the change replaced

- Protects: cleanup in touched files. Candidate C-2
- `token-usage-run-record-state.ts:127-129` says that the latest model comes only from a model call and the latest reading only from an observation that has one. An uncounted turn now sets both
- `tests/e2e/skills/github-skill-runtime-harness.ts:46` still says "the fake agent reports it ready as Grok does", above a line that was removed
- Required action: correct the first, remove the second
- Classification and owner: `Local Fix`, Implementation Engineer. It would not fail the review alone

### CR-001 — fixed in the code, not closed

The code no longer needs the message that 2.x never sends, and nothing in the start asks for a version. It closes when part two passes source review and AC-017 and the other part-two criteria pass on real 1.x and 2.x. It does not lower this round's score.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`, owned by implementation.

## Recommended Recipient

`/implementation_engineer` (handoff rule for an implementation-owned Local Fix). The fix returns here for a short recheck of CR-002 and CR-003, then goes to API/E2E.

## Residual Risks

- No real Grok has run on the new code yet. API/E2E owns that proof, including that no 2.x service stays behind.
- A signed-in 2.x was never seen taking instructions or reporting tokens, and the plan answer for limits is unknown (DEC-013, with the user).

## Latest Authoritative Result

- Review Decision: `Fail`, because of CR-002 only
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.7`; category 1 `7` (CR-002), category 10 `9.5` (CR-003), all others `10`
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: the hold on every release from `personal` (SR-012) stays. This review authorizes no merge, release or deployment
