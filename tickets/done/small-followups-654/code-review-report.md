# Code Review Report — autobyteus-654 Small follow-ups

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (Approved, SR-001)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) (SR-001…SR-003)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (Ready, SR-003; per-item design, R-1…R-10)
- Supplemental Task Artifacts Reviewed As Context: [follow-ups.md](follow-ups.md) (FU-001…FU-005); `evidence/IMP-01…IMP-23`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003 Pass; the reviewer's uncommitted edits, not committed by me)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (same)
- Relevant Architecture Review Revision IDs: ARCH-REV-001…ARCH-REV-003
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-005` (round 3: item P after DEC-002; CRR-003/CRR-004 are the test reviews)
- Current Review Round: 3
- Review Scope: `Targeted Delta Review` of `cbd19d0ad2..06e8f976c1` (CR-654-01…04), with a re-audit of each file the fixes touch
- Review Scope Evidence (round 2): 28 changed files read in full (the Claude backend removal, the localized note, the comment, NP-03); a search for every removed name (`getSessionMessages`, `ClaudeSessionMessageCache`, `normalizeSessionMessages`, `nowTimestampSeconds`, `getAssistantOutput`): none left in `src`, tests or docs. `describeClaudeUserMessageText` keeps two callers in its own module
- Trigger: round 1 `/implementation_engineer`, IR-001; round 2 IR-002 (the four Local Fixes), `Large`/`High`
- Prior Review Round Reviewed: 1 (CRR-001, Fail, Local Fix)
- Latest Authoritative Round: 3
- Failure-origin / delivery fields: N/A

Reviewed: the commits `f0144263f9..750b0ed876` (one per item; 267 files, about 1,850 source lines changed outside the evidence). I read them with `git show`/`git diff` on the commits. The working tree holds only the architecture reviewer's two uncommitted files.

## Routing Classification Review

- Task size: `Large`; architectural risk: `High`, for three items:
  - I1 changes stored traces and how they read back;
  - K1 changes a core tool's refusals;
  - H2–H4 change the Team stream recovery state machine.
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None

## Review Scope

- **Read in full:**
  - K1: `read-file.ts` and the new `read-file-text.ts`;
  - I1: the preface tag, native ingest, `combinePreface`, the hand-over notice service, the replay rule;
  - H2: `runHistorySelectionActions.ts`, `workspaceNavigationService.ts`;
  - H3: `TeamStreamingService.handleMessage`;
  - H4: `LiveStreamReconnectScheduler.waitAndAttemptAgain`, `teamStreamAutoRecovery`;
  - J1: `user-file-reply.ts` and its route callers;
  - I3: the `settled()` queues and `node-access` close;
  - L2: `agentRuntimeStatusState`, the panel view;
  - L1 and L7: `ToolCallIndicator`, `toolActivityPresentation`, `ToolActivityItem`, `MobileActivityDetail`;
  - L9: `AgentOrgContainers.storedSnapshot`;
  - K3; the L6 removal and what it left behind.
- **Sampled:**
  - A, B, E, K2 (catalogs and `settingDescription`);
  - L3, L8, L10;
  - C (the voice split; behavior proven by 675 passing specs);
  - M (class swaps, px/16);
  - Q (comment lines only, grep evidence IMP-16);
  - P (`NodeRow.vue`, `nodeRowLayout.ts`).
- **Follow-ups:** each checked with the three questions (introduced by this change? in its functionality or texts? in a file it edits, where the fix is small?).
- **Explicit exclusions:** F and G (DO NOT START), the founder's choice for P (DEC-002), and the live-gated probe cases.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: one REQ per item (A…Q); outcomes as stated; no behavior change in C and Q.
- Design-spec behavior map verified against the implementation: yes, per item. Two points are met by their intent rather than their letter (both are recorded in the handoff, and I agree):
  - **K1's split regex.** The cited `/.*(?:\n|$)/g` loses the text of every CRLF line: in JavaScript `.` does not match `\r` (nor U+2028/U+2029), so `"a\r\nb\r\n"` gives `["\n","\n",""]`. `/[^\n]*(?:\n|$)/g` is what R-2 intends ("`\r\n` stays `\r\n`"). Line numbering is unchanged (both paths skip the trailing empty match). This also fixes a real pre-existing data loss in `read_file`.
  - **H2's mounted Team.** An execution link to a member of a mounted Team whose stream needs recovery went to the plain inspection. It now opens through the same path as the tree's selection, which owns the one retry. This is required for REQ-H2 to hold from an in-app link.
- Behavior-basis status: `Confirmed`
- Remaining material ambiguity: none. P waits for DEC-002 by design.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / New Evidence |
| --- | --- | --- | --- |
| REQ-K1 | Confirmed | `fs.stat` first; > 2 MiB: binary rule on a 64 KiB prefix with the cut-character exclusion, then a refusal (no range) or `readLineRangeStreamed`. The streamed path uses `StringDecoder`, the same split, a 2 MiB cap on returned bytes (prefixes included), a continuation note, and refuses a first selected line longer than the cap (R-7). ≤ 2 MiB: the whole-file path. Media is handled before any of this (its own limits) | — |
| REQ-I1 | Confirmed | `recordAsNotice: false` set only by the hand-over notice service. Native ingest skips the preface trace and links the input trace only. The replay drops stored `system_task_notification` + `system.runtime_handover` + `NATIVE_INPUT_TRACE_SOURCE_EVENT`; the marker (`runtime_switch`) stays. A notice-only input can't carry another preface (`canCarryPreface`), so an empty trace list cannot occur for this preface | — |
| REQ-H2/H3/H4 | Confirmed | H2: one retry after `whenTeamRecoveryEnds` (ended / exhausted at once / 30 s), under the same intent; a superseded intent returns `superseded`. H3: a snapshot that fails to parse (raw type read with a guarded parse), a wrong phase, a base mismatch or a rejected apply → `enterReopenRequired(true)`; other messages are logged as before. H4: `waitAndAttemptAgain` (10 s, uncounted, waiting/held, no-op when waiting, held or disposed) | — |
| REQ-J1, I3, K3, L2, L9 | Confirmed | J1: `"size-mtimeMs-ctimeMs-ino"` on every route through `UserFileStat`. I3: `close()` awaits `settled()`; the queues never reject (`next.catch`). K3: `ENOSPC` named. L2: one helper, Offline paths per R-4/R-8. L9: stored snapshot without statuses (the view contract) | — |
| REQ-L7 | Confirmed with CR-654-01 | `interrupted` → a `note` section (neutral) on desktop and phone, live and read back | The note body is an unlocalized English constant |
| REQ-L6 | Confirmed with CR-654-02 | Provider, test, baseline entry, docs and two helpers removed | The removal leaves `getSessionMessages` (manager and SDK client) reachable from tests only |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-L7 | REQ-L7, REQ-B/K2's localization direction | User | A zh-CN person who stopped a tool call | Read the stopped call's detail | Activity card (desktop), detail screen (phone) | Normal | `toolActivityDetailSections` → `note` with `TOOL_INTERRUPTED_NOTE` | An English sentence under the localized "说明" title | `toolActivityPresentation.ts:41,69`; `ToolActivityItem.vue:99-101`; `MobileActivityDetail.vue:136` | Supported Normal Scenario | Use |
| S-L6 | REQ-L6, DESIGN rule 11, P7 | Contract | — | No production code that only tests reach | — | Normal | After L6, `ClaudeSessionManager.getSessionMessages` → `ClaudeSdkClient.getSessionMessages` (→ the session message cache's reads) has no production caller | Dead production code this change created | `git grep getSessionMessages -- src`: only the two definitions and the manager's call; 6 test files use it (FU-001's own evidence) | Supported (contract) | Use |
| S-L9 | REQ-L9 | Contract | — | Accurate doc comments | — | Normal | `storedSnapshot` | Two stacked doc comments; the old one-liner ("composed with its units' files (and any unit that is live)") now contradicts the new behavior | `agent-org-containers.ts:165-171` | Supported (contract) | Use |
| S-P4 | P, I-items' probe hygiene | Operational | The team | The Nodes probe this ticket edits passes | `remote-nodes-page-probe.mjs` | Normal | NP-03 expects 3 offered Agents, sees 4 | Red case in a file this ticket edits, cause not stated | FU-004; IMP-22 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | L7's note body is a hard-coded English web constant | S-L7 | zh-CN | English text in a localized surface | Above | Promote → CR-654-01 | This ticket (introduced by L7) | Localize it (en, zh-CN) |
| C-02 | FU-001: `getSessionMessages` made dead by L6 | S-L6 | — | Production code only tests read | FU-001's evidence | Promote → CR-654-02 | This ticket. The three questions: (1) yes, L6 created it; (3) the removal is this ticket's item. The lesson from autobyteus-581: a removal leaves the hooks only it fed dead | Remove it, and rework the tests |
| C-03 | Duplicate, stale doc comment on `storedSnapshot` | S-L9 | — | Misleading comment | Above | Promote → CR-654-03 | This ticket (L9's file and method) | Delete the old one-liner |
| C-04 | FU-004: NP-03's red case in the probe this ticket edits, cause not investigated | S-P4 | Probe run | Red case in this ticket's evidence | IMP-22 | Promote → CR-654-04 | This ticket (Q3: a file it edits; likely small) | State the cause. Fix the case here if it is stale; if the fourth offer is a product defect outside this ticket, keep FU-004 with the cause named |
| C-05 | FU-002, FU-003, FU-005 | — | — | — | Their rows | Reject as findings; follow-ups confirmed | Follow-up | FU-002: another case's error lifetime, cause unknown and not small. FU-003: the design allows it ("too large… becomes a follow-up, named"); red on the base; urgent is right. FU-005: `AddNodePanel` is not touched by this change (its `text-[0.8125rem]` predates M) |
| C-06 | D not reproduced; the instrumentation stays | REQ-D | — | Cause not found | IMP-12: 6/6 under a load average of 340–450 | Reject | — | Stated honestly; the probe now names the cause if it recurs |
| C-07 | L1 visible icon changes (failed x-circle, denied no-symbol, unfinished parse document-check) | REQ-L1 one owner | — | Intended | Handoff | Reject | — | The one-owner rule the requirement asks |
| C-08 | P ships a `localStorage` layout switch and two layouts until DEC-002 | REQ-P, Round 3 | — | Temporary decision code | `nodeRowLayout.ts` | Reject as a finding; delivery condition | — | By design. The chosen layout is kept and the switch and the other layout removed before delivery |
| C-09 | K2's en catalog repeats the server's 39 descriptions | REQ-K2 | Server rewording | Drift | Cross-package spec fails on drift | Reject | — | Designed; guarded |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | One owner per behavior (L1 presentation, L2 run end, L7 sections, H4 scheduler) | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | DEC-001 (typographer off), DEC-004 (2 MiB) | — |
| Data-flow spine inventory clarity and preservation under shared principles | Pass | Per item, in existing owners | — |
| Ownership boundary preservation and clarity | Pass | I1's tag is generic (no sender check in ingest); the replay owns the old-trace rule | — |
| Off-spine concern clarity | Pass | — | — |
| Existing capability/subsystem reuse check | Pass | `toolActivityStatusPresentation`, `endRunningTasksForRunEnd`, the existing scheduler and open path | — |
| Reusable owned structures check | Pass | `read-file-text.ts` shared by both read paths; `formatLine` one rule | — |
| Shared-structure/data-model tightness check | Pass | `UserFileStat` is a `Pick` of `fs.Stats`; `recordAsNotice` is one optional field | — |
| Repeated coordination ownership check | Pass | The panel's duplicate end call removed (L2) | — |
| Empty indirection check | Pass | — | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | Voice store split by concern (130 + 102 + 312 lines) | — |
| Ownership-driven dependency check | Pass | — | — |
| Visible dependencies check (P16) | Pass | `settled()` reached through the composition's close | — |
| Authoritative Boundary Rule check | Pass | — | — |
| File placement check | Pass | — | — |
| Flat-vs-over-split layout judgment | Pass | — | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `read_file` parameters unchanged (the escalation trigger was not hit) | — |
| Naming quality and naming-to-responsibility alignment (P15) | Pass | Q's wording; "delegated run" | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass | K2's catalog duplication is designed and guarded | — |
| Patch-on-patch complexity control | Pass | — | — |
| Dead code removed in the touched files and modules (P7) | Fail (CR-654-02, CR-654-03) | `getSessionMessages` left without a production caller by L6; a stale duplicate comment | Local Fix |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Each item with a control that fails without the fix (IMP-02, -05, -10, -11, -13, -18, …) | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | — | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Fail (CR-654-04, minor) | NP-03 red in the probe this ticket edits, cause not stated | Local Fix |
| API/E2E readiness for the next workflow stage | Pass after the fixes | The full suites (IMP-23); the phone probe red only on FU-003's pair | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` Check | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/stores/voiceInputStore.ts` | 496 | 130 | Pass | −366 (split) | Pass | Pass | — | — |
| `autobyteus-web/stores/voiceInput/voiceRecording.ts` (new) | 0 | 312 | Pass | +312, a moved concern | Pass | Pass | — | — |
| `autobyteus-web/stores/voiceInput/localVoiceInput.ts` (new) | 0 | 102 | Pass | +102 | Pass | Pass | — | — |
| `autobyteus-web/services/agentStreaming/TeamStreamingService.ts` | — | 456 | Pass | small | Pass | Pass | — | — |
| `autobyteus-web/components/settings/nodes/NodeRow.vue` | — | 307 | Pass | +23 (two layouts until DEC-002) | Pass | Pass | — | Shrinks after DEC-002 |
| `autobyteus-ts/src/tools/file/read-file-text.ts` (new) | 0 | ~150 | Pass | — | Pass | Pass | — | — |

No changed source file is over 500 non-empty lines.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | I1's read rule is the approved `Directly Usable — No Migration` reader for stored runs |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules (P7) | Fail | CR-654-02, CR-654-03 |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | No stored file rewritten |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `ClaudeSessionManager.getSessionMessages` (`agent-execution/backends/claude/session/claude-session-manager.ts:137`) | UnusedHelper | No production caller after L6 (FU-001's own grep) | DESIGN rule 11 (no code only tests read); P7; this change created it | Remove (CR-654-02) |
| `ClaudeSdkClient.getSessionMessages` (`runtime-management/claude/client/claude-sdk-client.ts:222`, and its `resolveFunction` name in the SDK type list) | UnusedHelper | Its only production caller is the method above | Same | Remove (CR-654-02) |
| The session message cache's read side (`ClaudeSessionMessageCache.getCachedMessages`/`getMergedMessages`), and the cache itself if nothing else reads it | UnusedHelper (to confirm) | Read only by `getSessionMessages`; written by the session | Same, when confirmed | Remove what has no reader left (CR-654-02) |
| The one-line doc comment above `storedSnapshot` (`agent-org-containers.ts:165`) | DeadCode (stale comment) | Duplicates and contradicts the new comment | Misleads | Delete (CR-654-03) |

## Docs-Impact Verdict

- Docs impact: `Yes`, limited.
  - L6 removed its `run_history.md` mentions.
  - K1's tool description is updated in code (the tool's own text).
- No module doc names `getSessionMessages`, so CR-654-02 needs no doc change unless the Claude backend doc lists it. The implementer greps for it.

## Additional Material Premise Validation

None new or reclassified. The K1 regex premise is recorded under the basis confirmation: the cited regex itself loses CRLF text, so the implementation follows R-2's stated intent.

## Review Scorecard (Mandatory)

- Overall score: 9.3 / 10 (simple average; not the decision rule)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | Each item in its existing owner; the High items exactly as designed | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | One owner per behavior (L1, L2, L7, H4) | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.5 | `read_file`'s contract unchanged; refusals clear, with a continuation | — | — |
| 4 | Separation of Concerns and File Placement | 9.4 | Voice split; `read-file-text.ts` | — | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.4 | `UserFileStat`, `recordAsNotice` | — | — |
| 6 | Naming Quality and Local Readability | 9.0 | Q's wording | CR-654-01 (an English note in zh-CN); CR-654-03 (a stale comment) | Localize; delete the comment |
| 7 | API/E2E Readiness | 9.3 | Full suites, controls per item, probes | CR-654-04; FU-003's red pair (accepted) | State NP-03's cause |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | K1 (streaming, cap, long line, CRLF), I1 (writer and reader), H2–H4, J1, I3, L9 verified | — | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.5 | — | — | — |
| 10 | Cleanup Completeness | 8.8 | L6, L1, L2, A removals done | CR-654-02: dead `getSessionMessages` left by L6 | Remove it with its test rework |

## Findings

### CR-654-01 — L7's note body is an English constant in a localized surface (`Local Fix`)

- **Where:** `utils/activity/toolActivityPresentation.ts:41,69`: `TOOL_INTERRUPTED_NOTE = 'Tool execution interrupted.'` becomes the note section's text. It is shown under the localized title ("说明" in zh-CN) in `ToolActivityItem.vue:99-101` and `MobileActivityDetail.vue`.
- **Consequence:** before L7 the server's stored sentence was shown. Now it is the web's own text, so it must be localized like any other web text (REQ-B and REQ-K2's direction). A zh-CN person reads English. The literal audit doesn't scan `utils/` constants, so nothing flags it.
- **Required action:**
  - The note's text becomes a localization key (en: "Tool execution interrupted."; zh-CN its translation), resolved where the section is rendered. Alternatively, the section carries the key, so desktop and phone use the same one.
  - Update the specs and MSP-102/MSP-103's expected text if they compare it.

### CR-654-02 — L6 leaves `getSessionMessages` with no production caller (`Local Fix`; replaces FU-001)

- **Where:**
  - `ClaudeSessionManager.getSessionMessages` (`claude-session-manager.ts:137`);
  - `ClaudeSdkClient.getSessionMessages` (`claude-sdk-client.ts:222`, plus `"getSessionMessages"` in its SDK function list);
  - the session message cache's reads, and the cache when nothing else reads it.
- **Why this ticket:** L6's removal of the provider made these dead. This change introduced it (question 1), and it is part of the removal item itself. DESIGN rule 11 rules out production code only tests read, and P7 asks for dead code to be removed.
- **Required action:** remove them. Rework the six test files that call them:
  - the unit tests of the manager and client go with the code;
  - the live-gated integration checks of what a Claude session holds read it from the SDK directly in a test helper, or drop that assertion when another assertion already proves it.

  Then run the Claude unit tests, and the gated integration files with the test vault, per TESTING.md. Remove FU-001 from `follow-ups.md`.

### CR-654-03 — `storedSnapshot` has a stale duplicate doc comment (`Local Fix`)

- **Where:** `agent-org-execution/container/agent-org-containers.ts:165`. The old one-liner ("its stored file composed with its units' files (and any unit that is live)") still sits above the new comment and contradicts it: the method now returns no statuses.
- **Required action:** delete the old line.

### CR-654-04 — NP-03 is red in the Nodes probe this ticket edits, and its cause is not stated (`Local Fix`, small)

- **Where:** `tests/e2e/remote-nodes-page-probe.mjs` NP-03 (`betaSummary` expects "3 Agents", gets 4). P added NP-P to this file, and IMP-22 reports NP-03 failing (FU-004).
- **Why this ticket:** the probe is a file this ticket edits (question 3). The likely causes, a stale expected count or a newly shared built-in, are a small check.
- **Required action:** list beta's offered Agents in the probe's failure message, and state the cause.
  - A stale case (the fourth is a built-in that is now rightly offered): fix the expectation here and drop FU-004.
  - A product defect in the offer (outside this ticket's items): keep FU-004 with the cause named.

## Follow-ups

- Follow-ups this review added: None.
- FU-001 becomes CR-654-02 (this ticket) and FU-004 depends on CR-654-04.
- FU-002, FU-003 (urgent) and FU-005 are confirmed as follow-ups; the reasons are in candidate C-05.

## Classification

- `Local Fix` (CR-654-01…CR-654-04), owned by implementation.

## Recommended Recipient

- `/implementation_engineer`. After the fixes I do a targeted recheck of these four, plus a re-audit of the files they touch.

## Residual Risks

- **P:** the decision switch and both layouts stay until the founder chooses (DEC-002). They must be resolved before delivery.
- **FU-003 (urgent):** an Org started from its own view shows nothing live until reopened; MSP-82 and MSP-87 stay red.
- **D:** not reproduced. The instrumentation now names the cause if it recurs.
- **K1:**
  - a range over a file just above 2 MiB can end with a continuation note (the cap counts line-number prefixes);
  - CRLF files ≤ 2 MiB now return their text (a fix of a pre-existing loss).
- **The whole phone probe** has not been re-run end to end on the final head; the affected cases were re-run alone.
- **Q:** about 30 reworded comment lines are now longer than 120 characters (no project rule).

## Round 2 — Recheck of the Local Fixes (IR-002)

| Finding | Status | Verification |
| --- | --- | --- |
| CR-654-01 | Resolved (`e78367852e`) | Key `workspace.components.progress.ToolActivityItem.interrupted_note` (en "Tool execution interrupted.", zh-CN "工具执行已中断。"). `toolActivityDetailSections(activity, t)` takes each surface's `t`; both callers (`ToolActivityItem.vue`, `MobileActivityDetail.vue`) pass it. The zh-CN spec renders the Chinese note. MSP-102/103 pass again (IMP-20 run-5) |
| CR-654-02 | Resolved (`4bbbcc27cd`) | Removed: the manager's and the SDK client's `getSessionMessages`, the SDK function name, `ClaudeSessionMessageCache` with its two writes and its dependency field, `normalizeSessionMessages`, `nowTimestampSeconds` and the projector's `getAssistantOutput`. The projector's `assistantOutput` field stays: the delta logic in `claude-session-output-events.ts` reads it. The tests' session reads go through the SDK (`tests/helpers/claude-session-messages.ts`). Typecheck at baseline; 373 Claude unit tests pass; no removed name left (IMP-24) |
| CR-654-03 | Resolved (`a79aee3bf4`) | The stale one-liner is gone; one doc comment remains |
| CR-654-04 | Resolved (`b5083fd639`) | NP-03 names beta's offer. The cause is a stale case: the built-in Daily Assistant has been an ordinary collaborator offered to peers since autobyteus-455. The expectation is the exact set of four names. The whole Nodes probe passes 14/14 (IMP-25); FU-004 dropped |

New follow-up **FU-006**, checked with the three questions and accepted:

- **The gap:** the three gated live Claude integration suites can't run on the test vault. They never initialize it, relying on the host's Claude login, which TESTING.md forbids. The backend-factory suite also fails in setup on a stale builder (`nativeCommandProcessScope`).
- **Why a follow-up:**
  - This change didn't cause it (question 1): both problems predate it.
  - It isn't in the functionality this ticket changes (question 2): only the suites' session reads changed.
  - Making in-process live Claude suites run on the vault is test infrastructure (api-key mode reaching the CLI child, a throwaway HOME and `CLAUDE_CONFIG_DIR`, as autobyteus-638's external-runtime E2E does), not a small fix (question 3).
- **Residual:** the reworked session reads in those three suites are type-checked but not run live.

Round 2 scorecard changes: Naming 9.0 → 9.4; Cleanup Completeness 8.8 → 9.4; API/E2E Readiness 9.3 → 9.4. Every category is now ≥ 9.2 (overall 9.5).

## Round 3 — Item P after DEC-002 (IR-003, SR-004)

- **Scope:** `48e92a5677`, the one commit that changes code since CRR-002 (`503cb7bd3c` and `741c0aa6d6` are documents).
- **The change:**
  - `NodeRow.vue` keeps the compact row the founder chose. From 48rem of the Nodes card, the grid is `'name name collab actions' 'server offer offer offer'`; below that it stacks as before.
  - Removed: the `columns` rules, the `data-layout` binding and `rowLayout`, `nodeRowLayout.ts` and its spec.
  - A search finds no `nodeRowLayout`, `nr-columns`, `autobyteus.nodes.rowLayout` or a node row `data-layout`; the remaining `data-layout` uses belong to other components.
  - The style comment describes the one layout. The unscoped `.nr-collab`/`.nr-offer` rules in the container query come after the base rules at the same specificity, so they apply as the compact ones did.
- **Size:** `NodeRow.vue` has 297 non-empty lines (300 at the base `f0144263f9`, 308 with both layouts).
- **Probe:** NP-P checks the one layout with no comparison: 800 and 2560 px windows (2560 reaches the md grid), three Display sizes, en and zh-CN, no sideways scroll, at least 5 rows.
- **Evidence (IMP-26):** the whole Nodes probe passes 14/14; the web typecheck passes; the `components/settings/nodes` specs pass (69).
- **Behavior:** no change apart from the chosen layout.
- **Result:** Pass. The delivery condition from CRR-002 (remove the switch and the layout not chosen) is met.

## Latest Authoritative Result

- Review Decision: `Pass` (round 3: item P finished after DEC-002)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.5 / 10; every category ≥ 9.2
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`, with an informational notice to `/implementation_engineer`
- Notes:
  - CR-654-01…04 are resolved.
  - P's delivery condition is met (round 3).
  - FU-003 (urgent) leaves MSP-82 and MSP-87 red.
  - FU-006 means the live Claude integration suites are not run.
