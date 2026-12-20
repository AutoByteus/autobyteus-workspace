# Code Review Report — autobyteus-882

Round 1 covers **part one**, the merged Switch/channel change. [Part two](#part-two-preliminary-observations) has no production code yet; what is said about it is preliminary and carries no score or pass.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: part one SR-005 (`d82f742a4e:tickets/done/grok-update-channels-882/requirements-doc.md`); current [SR-010](requirements-doc.md)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md), as cited by the design
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: part one SR-004 (same commit, `design-spec.md`); current [SR-011](design-spec.md)
- Supplemental Task Artifacts Reviewed As Context: UI table in the requirements; [release-deployment-report.md](release-deployment-report.md)
- Relevant Solution Revision IDs: SR-001 to SR-005 (part one), SR-006 to SR-011 (part two)
- Design Review Report Reviewed As Context: N/A for part one (direct route); [ARCH-REV-003](design-review-report.md) for part two
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: N/A for part one; ARCH-REV-001 to 003 for part two
- Implementation Handoff Reviewed As Context: part one at `d82f742a4e`; the uncommitted IR-003 draft, preliminary only
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: the user's explicit request for an independent review, relayed by the Implementation Engineer
- Prior Review Round Reviewed: None. Part one went by the direct route, so no earlier review exists
- Latest Authoritative Round: 1
- Failure-origin fields (coverage reports, failing cases, commands, evidence): N/A
- Delivery Revision Record Reviewed: [delivery-revision-record.md](delivery-revision-record.md), for the smoke failure
- Relevant Delivery Revision IDs: DR-001, DR-002

## Routing Classification Review

- Task size: `Medium`; architectural risk: `Low` (part one). Part two: `Medium` / `High`
- Selected route: `Implementation Review`, after the merge, at the user's request
- Independent source review required by the classification: `No` for part one; `Yes` for part two
- Classification evidence or correction required: none. Part one changes no run path, no stored data and no permission. Part two is already `High`

## Review Scope

- Changed implementation and behavior reviewed: `git diff 346594bde1^1 346594bde1 -- . ':!tickets'` (42 files, +1017/−136). `HEAD` `e686876e43` has the same server and web code
- Files / areas reviewed: status service, installer port and both installers, all strategies, GraphQL types, web query/mutation, composable, presentation, row, manager, texts, documents and every changed test. Also the path from a completed switch to an agent run: `grok-build-capability.ts`, `acp-session-launcher.ts`, `acp-agent-session.ts`, the Grok profile, readiness, launch and usage files
- Explicit exclusions: part two as implementation; real Grok, accounts and live data. I ran no tests: the recorded results cover this code, and no finding needed a new one

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes, part one UC-001 to UC-012
- Design spec's use cases and production paths verified against the implementation: yes, UC-001 to UC-011. UC-012 is delivery work
- Design review report and round confirmed: N/A (direct route)
- Behavior-basis status: `Confirmed` for what part one approved, with one gap: UC-013/UC-014
- Changed or newly discovered behavior, if any: an agent run after the switch. Already approved upstream as SR-006 to SR-010
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, 002 | Confirmed | Check → `checkNewest` → `UserInstalls.readNewestVersion` → Grok strategy. Unified is compared with the channel's own latest; Update stays tied to the own channel | |
| UC-003, 004 | Confirmed | Without a named channel nothing is fetched and the text is plain | |
| UC-005 | Confirmed | `newerUnified` turns every failure into "no offer". A failed own check clears version, channel and offer together | |
| UC-006, 007 | Confirmed | `updateArgv` is unchanged; `listUpdateStates` does not read the newer channel, so no notification or automatic update follows it | |
| UC-008, 009 | Confirmed | Node installs and the other strategies return null for both facts | |
| UC-010 | Confirmed | A remote window shows the command and no button | |
| UC-011 | Confirmed | Click → `startSwitchChannel` (`agent-runtime-status-service.ts:194`) → refusals in the designed order → the server's own argument list → exit 0 and a newer version → result and new check. The client sends only the runtime kind | |
| UC-013, 014 (part two) | Newly Discovered, approved upstream | Switched Grok → availability says yes → run start waits 15 s → fails | [CR-001](#findings) |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Coherent Goal | Supported Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-011 | User | Desktop user with Grok 1.x | Move to the newer Grok in one click | Settings → Agent Runtimes → Switch | Normal | UC-011 above | Grok 2.x installed, row current | User's request, DEC-003 | Supported Normal Scenario | Use |
| S-2 | UC-013, 014 | User | The same user | Use the Grok just installed | Start or restore a Grok agent | Normal | Availability → factory → launcher → readiness | The agent starts with its tools | SR-006; release smoke on the user's Grok 2.0.25 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | After Switch no Grok agent starts | S-1 then S-2 | The user presses Switch, then starts an agent | 2.x never sends the awaited message; the start fails after 15 s | Code path in CR-001; three failed smoke rows and one repeat (DR-002) | Promote | Requirement Gap, already accepted as part two | CR-001 |
| C-2 | No real 2.x agent run was tested in part one | S-2 | As C-1 | The failure was seen only after the merge | Part one scope and FU-002 | Promote, inside CR-001 | As C-1 | Same cause; not scored twice. AC-003 proves what it claims |
| C-3 | A second refusal is not announced to screen readers when the page never saw the operation running | S-1 | Retry after a refusal | `announcementsBetween` skips equal failed readings. The page reads right after the mutation, while the vendor process has only just started | `useAgentRuntimes.ts`; the visible message is shown in any case | Reject | | No evidence that a real refusal ends before that first read |
| C-4 | The remote command is not quoted | UC-010 | A `GROK_BUILD_COMMAND` path with a space | The pasted command would break | Design: the resolver joins with spaces; default is `grok` | Reject | | No evidence that such a path is used; a suggestion only |
| C-5 | Any version-like text in a 200 answer counts as the unified version | UC-005 | The vendor answers with a page | A false offer | The Claude reader works the same way; the vendor's file is plain text | Reject | | No evidence of such an answer |
| C-6 | The server's busy text says "Update unavailable" for a switch | UC-011 | Agents running | Only the refusal code matters; the page shows its own "Switch unavailable" text | Page test, blocked cases | Reject | | Not visible to the user |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | UC-001 to UC-011 trace correctly; the next supported step, a run, fails | CR-001 |
| Approved behavior-defining artifacts | 1 | Pass | UI table: English and Chinese texts match; asserted in the page tests | None |
| Data contract followed | 2 | Pass | One `NewestVersionReading`; `checkNewest` sets and clears its facts together; `switchArgv` stays on the server | None |
| Persisted-data decision followed | 2 | Pass | In memory only | None |
| Reusable owned structures | 2 | Pass | One reading type for all strategies and both installers | None |
| Shared-structure tightness | 2 | Pass | `channel` and `newerChannel` are separate facts, both nullable | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-003 as designed | None |
| Off-spine concern clarity | 3 | Pass | Unified lookup sits in the Grok strategy and cannot fail the main check | None |
| Task design health assessment preserved | 4 | Pass | The two comparison blocks became one, as designed | None |
| Ownership boundaries | 4 | Pass | Strategy: which channel. Service: whether allowed. Installer: run and verify | None |
| Existing capability reuse | 4 | Pass | `runVendorCommand`, `runChange` | None |
| Repeated coordination ownership | 4 | Pass | Refusal rules in the service only; the page mirrors state | None |
| No unjustified duplication | 4 | Pass | Update and Switch share one runner and one success rule | None |
| Empty indirection | 4 | Pass | None added | None |
| Authoritative Boundary Rule | 4 | Pass | The resolver and page use the service only | None |
| Dependency graph | 5 | Pass | IMP-25: 0 new reciprocal folder pairs, no finding | None |
| Visible dependencies | 5 | Pass | No new lookup | None |
| API boundary clarity | 6 | Pass | `switchAgentRuntimeChannel(runtimeKind)`; no command, version or channel from the client | None |
| Separation of concerns | 7 | Pass | Files keep their owners | None |
| File placement | 7 | Pass | No new source file | None |
| Layout judgment | 7 | Pass | Unchanged | None |
| Naming | 8 | Pass | "Update channel (agent runtime)" in the glossary; used consistently | None |
| Patch-on-patch control | 9 | Pass | IR-002 replaced IR-001's link and manual-only text | None |
| Test scenarios and assertions | 11 | Pass | Own check, failures, recovery, refusal, retry, guards, automation, both languages | None |
| Fixtures and structure | 11 | Pass | `newest`, `withNewerChannel`, the scripted CLI | None |
| No stale or compatibility tests | 11 | Pass | None found | None |
| Plan: tests outside picked groups | 11 | Pass | None | None |
| Plan: added, moved or renamed tests | 11 | Pass | No new test file; cases added to existing ones | None |
| Plan: catalog | 11 | Pass | No entry needed; IMP-24 check passed, 3,660 files | None |
| API/E2E readiness | 11 | Pass | API-03, 05, 06, 07 recorded for part one's criteria. The missing run test belongs to CR-001 | None |

Checks read, not rerun: IMP-15 130, IMP-16 42, IMP-17 1, IMP-19 8 and IMP-27 11 passed; IMP-22 and IMP-26 have 0 production type errors; API-03 54 passed.

## Source File Size And Structure Audit

No file passes a limit. The largest production change is 74 changed lines. Files above 250 lines or with the largest changes:

| Source File | After (non-empty) | Change | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-runtime-status-service.ts` | 477 | +49/−25 | Pass | Pass | Pass | Pass | None | None; little room is left |
| `agent-runtime-node-installs.ts` | 402 | +8/−3 | Pass | Pass | Pass | Pass | None | None |
| `AgentRuntimeRow.vue` | 271 | +44/−8 | Pass | Pass | Pass | Pass | None | None |
| `agent-runtimes.ts` (GraphQL) | 219 | +29/−2 | Pass | Pass | Pass | Pass | None | None |
| `useAgentRuntimes.ts` | 183 | +16/−5 | Pass | Pass | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | All callers moved to the new reading |
| No legacy old-behavior retention in changed scope | Pass | `infoUrl` and the vendor link are gone |
| Dead code removed in the touched files and modules | Pass | Unused `AgentRuntimesState` removed |

Dead / Obsolete / Legacy Items Requiring Removal: None.

## Docs-Impact Verdict

- Docs impact: `Yes`, with CR-001
- Why: `grok_build_runtime.md` calls every version from 1.0.41 supported, and `autobyteus-web/docs/settings.md` and the unpublished release notes invite users to switch. None says that 2.x agents don't start
- Files or areas likely affected: those three. Part two's file mapping already has the runtime document; once 2.x runs, the other two are true as written

## Additional Material Premise Validation

Upstream design-review premises: N/A (direct route). New premises beyond the gate above: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Pass bar 9.2 in every category. Overall 9.7.

## Findings

### CR-001 — `High`, category 1: Switch installs a Grok that can't run an AutoByteus agent

- Protects: UC-011's purpose, UC-013/UC-014, REQ-002 ("a supported newer channel"). Candidates C-1 and C-2
- Problem: after **Switch to 2.0.25** succeeds, every new or restored Grok agent on that computer fails after 15 seconds with `ACP_MCP_SERVER_NOT_READY`. AutoByteus shows Grok as available, and the switch as a success. The user has to find `grok update --legacy-stable` in the documents to get back
- Evidence in the code (`autobyteus-server-ts/src/`):
  - `runtime-management/agent-runtimes/strategies/grok-agent-runtime-strategy.ts:26` offers any newer unified version
  - `runtime-management/grok/grok-build-capability.ts:93-95` accepts every version from 1.0.41 whose help text has four words, so 2.0.25 passes
  - `agent-execution/backends/acp/session/acp-session-launcher.ts:166-167` always waits for Grok's readiness
  - `agent-execution/backends/grok/grok-build-mcp-readiness.ts` takes it only from `_x.ai/mcp/server_status`, which 2.x never sends
  - `agent-execution/backends/acp/session/acp-agent-session.ts:172-174` then ends the start
- Evidence from real runs: all three Grok rows of the release smoke check at `346594bde1`, and one repeat (DR-002)
- Cause: the readiness fault is older than part one and also hits users who switched by themselves. Part one added the button that leads users there. Its requirements left "live agent runs on Grok 2.x" out of scope and recorded them as FU-002, not urgent, so nobody checked that the version offered can run
- Required action:
  1. Finish part two as approved (SR-010, SR-011). No separate fix and no version limit is needed
  2. Publish no build that contains the Switch button before part two has passed. `personal` already contains it, so this holds for any release from `personal`, not only this ticket's beta. Today the hold is written only in this ticket; the failing Grok rows of the smoke check also stop a release made where Grok 2.x is installed
- Classification and owner: `Requirement Gap`, Solution Designer. Already accepted as SR-006 to SR-010, so no new requirement is needed, only confirmation of point 2
- Closes when: AC-017 and the other part-two criteria pass on real 1.x and 2.x, and the part-two source review passes

## Part Two: Preliminary Observations

No production code exists, so these are not findings. I read the design, its review, the uncommitted first E2E case and its stand-in model.

- The design goes to the cause of CR-001: our own tool server says when Grok has read its tools, with no version check. It fits the code: the launcher has the run's tool session before it starts Grok, and model and effort already have a step after the open.
- **P-1, make the clean environment a check, not a comment.** `grok-build-real-versions.e2e.test.ts` asks for `env -i` only in its header. The Grok it starts inherits the test's environment (`grok-build-launch-profile.ts:106`), and this machine's shell has a real `GROK_API_KEY`. The suite should refuse to start when it finds real xAI credentials.
- **P-2, the before-the-fix proof is not there yet.** AC-028 (API-08) is marked as started, with no result. Record 1.x passing and 2.x failing before the production change goes in.
- **P-3, keep build output out of the commit.** `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked and not ignored.
- The full review will look first at: a tool read that comes before the session answer, reopen with an older wait pending, DeepSeek Harness unchanged, no turn counted twice or not at all, and the instructions still present after a restore across versions.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Requirement Gap`, already accepted upstream as part two.

## Recommended Recipient

`/solution_designer` (handoff rule for a Requirement Gap). The Implementation Engineer, who asked for the review, gets the result as the answer.

## Residual Risks

- A successful switch with a real signed-in account was never run by us (FU-002).
- A signed-in 2.x has not been seen taking an agent's instructions or reporting tokens (DEC-013, with the user).

## Latest Authoritative Result

- Review Decision: `Fail`, part one, because of CR-001 only. The Switch change itself does what was approved
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.7`; category 1 `7` (CR-001), all others `10`
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes: This does not authorize a release, a merge or final validation. Part two still needs its full independent source review when it is implemented
