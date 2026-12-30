# Code Review Report — autobyteus-1016

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md` (through the design's citations)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: UI specification `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/request-user-action-1016/ui-ux-spec.md`; `evidence/tool-use-measurement.md`
- Relevant Solution Revision IDs: SR-013
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-002 (after IR-001)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-002
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `4295d2fe09..b8f63b02dc` stays in the files and behavior of CR-001 to CR-004. The one extra change, two lines of `restoreAnchor` in the feed CR-002 names, came from its new test. No interface, data shape or spine changed. Unaffected checks are carried from CRR-001.
- Trigger: re-review requested by the implementation engineer for IR-002, the fix of CRR-001
- Prior Review Round Reviewed: round 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Coverage, execution, API/E2E, delivery and failing-case fields: N/A (implementation review)

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. All runtime tool lists, a new stored file, live input, four senders, a new WebSocket, desktop and phone. No correction.

## Review Scope

- Changed implementation and behavior reviewed: round 2 `4295d2fe09..b8f63b02dc` (code in `e597300efe`); round 1 `fedacb1883..268d5fa91b`, both on `codex/autobyteus-1016-request-user-action`.
- Files / areas reviewed: contracts parser; server `user-action-requests`, `agent-tools/user-action`, MCP catalog, registry and host, exposure, Antigravity, native factory, run history, delegated status, work journal, composition, phone permission; web stores, senders, stream admissions, feed, card, marks, lists, layouts, phone; tests; docs.
- Explicit exclusions: live providers, real devices, two nodes, packaging. They belong to API/E2E.

Commands I ran in round 2:

| Command | Result |
| --- | --- |
| `pnpm check:test-catalog` | Pass, 3800 files in 82 groups |
| `pnpm --silent test-catalog:files web-shell` | Lists the new `LeftSidebarStrip.waiting.spec.ts` |
| `git merge-tree --write-tree HEAD origin/personal` | One conflict, `docs/design-cases.md`, as in round 1 |

I did not rerun the recorded checks. I read the code, the new tests and the evidence of IMP-15 to IMP-18; IMP-19 to IMP-21 are taken from the handoff.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: round 2, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 013 | Confirmed | Parser → `requestUserAction` → `UserActionRequests.ask` → feed → card → `activeContextStore.sendAnswer` → the run's sender | |
| UC-003 | Confirmed | `activeContextStore.send` adds the filled-in answers after his own words; the draft holds only his words | |
| UC-004 | Confirmed | `ask` replaces the agent's request in one serialized change; a failed write keeps the old one | |
| UC-005 | Confirmed | Hands on rows are right. The strip leaves out the selected agent only while `isWorkspacesActive` says a run is on the screen | |
| UC-006, 010 | Confirmed | Atomic file, load that skips invalid entries, `runDeleted`, `runReleased`; the feed leaves out a closed Task and a removed member | |
| UC-007 | Confirmed | Refusals come before `ask`; the open request stays | |
| UC-008, 009 | Confirmed | `requestUserActionEnabled` drives the MCP adapter, the native list, the instructions and Antigravity's eager list at start and restore | |
| UC-011, 012 | Confirmed | Application routes win for the same name; the native question gates are untouched | |
| UC-014 | Confirmed | `requestOpenInChat` decides from the loaded chat and its pending tray; local lists never retire a peer's draft | |
| UC-015 | Confirmed | `DelegatedAgentStatus.withStatusDetails` asks `openRequestOf`, not the feed's `has` | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-005, REQ-010, D-8 | User | The user | He gives an agent work, goes to another page with the list closed, and the agent asks him | Any page with the closed list's strip, for example Projects | Normal | Open chat → selection set → navigate; the selection stays → feed → `LeftSidebarStrip` | The strip has the badge | REQ-010; UC-005 names "another chat, page or app section" | Supported Normal Scenario | Use |
| S-2 | D-9, D-14, design's Tests table | Contract | The design | Planned proof for the senders and the chat's position | Unit tests | Normal | Tests table, "Web unit" row | The named cases exist | `design-spec.md:766` | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The strip excludes the last selected agent, not the agent on screen | S-1 | Anyone who starts an agent and moves to another page while it works. No coincidence needed | The selection survives navigation, so the agent he just left never lights the badge, the only sign there | `LeftSidebarStrip.vue:162`; temporary spec | Promote | This ticket | CR-001, resolved |
| C-2 | Planned web cases are missing and not declared | S-2 | Contract | The riskiest new paths have no proof before API/E2E | See CR-002 | Promote | This ticket | CR-002, resolved |
| C-3 | A doc comment stands above the wrong function; another is no longer true | Readability | Contract | A reader is told the wrong thing | See CR-003 | Promote | This ticket | CR-003, resolved |
| C-4 | Two server documents describe the old tool set and collision rule | Docs follow the code | Contract | Stale reference documents | See CR-004 | Promote | This ticket | CR-004, resolved |
| C-5 | A message already handed to the runtime could close a newer request | D-7 | Would need a row published long after the handover | A message appended to a running turn publishes its row at the handover; one that starts a turn, at the turn's start. Waiting and claimed ones count as `queued` | `agent-run-input-row-ledger.ts`, `agent-run-input-entry.ts:46` | Reject | | Not reachable |
| C-6 | An agent run's row could be folded over a waiting agent without a hand | AC-008 | | The run's delegated rows are always shown under it; each folded one has its own rule | `RunDefinitionGroups.vue`, `AgentRunTaskRows.vue` | Reject | | No such fold |
| C-7 | The server's cyclic file group grows from 451 to 454 | Principle 11 | | Three Antigravity readers join it because they now ask the one predicate the design asks for (D-5). The projector's own edge is older | IMP-10 | Reject | | Reason recorded in the handoff and it holds |
| C-8 | A peer box message now sets `submissionPending` while it is sent | D-9 | | It blocks a second send and is cleared in `finally` | `delegatedRunsStore.ts` | Reject | | Causes no problem |
| C-9 | A request that arrives in an open chat he has not scrolled moves the chat to the card | D-14 step 3 | | The design allows it once, before he scrolls or sends | `useRequestInFeed.ts` | Reject | | As designed |
| C-10 | With a request open, `restoreAnchor` measures the rows again instead of using the position from the start of the read | D-14 step 2, "keeps the place he sees" | He scrolls while the app reads an older page by itself. Normal, no coincidence | `applyEarlierHistoryPage` and `state = 'idle'` run in the same tick, and the watcher runs before the feed renders, so the old rows are measured. After an error nothing moves. Without a request nothing changes | `earlierHistory.ts` (`loadEarlier`), `AgentConversationFeed.vue` (`restoreAnchor`), IMP-17, IMP-18 | Reject | | A right correction, no finding |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-001 resolved; the anchor correction traced (C-10) | |
| Matches behavior-defining supplements | 1 | Pass | Card behavior against the UI specification's transitions | |
| Data contract followed | 2 | Pass | Stored, feed and tool shapes as designed; one shared parser | |
| Persisted-data decision followed | 2 | Pass | New file only; no version or migration | |
| Reusable owned structures | 2 | Pass | `OutgoingUserMessage` in its own types file | |
| Shared-structure tightness | 2 | Pass | Union by `action`; `draft` or `null` | |
| Data-flow spine preserved | 3 | Pass | Ask, list, answer and status run through the planned owners | |
| Off-spine concern clarity | 3 | Pass | Journal, title and polling stay off the main line | |
| Task design health assessment preserved | 4 | Pass | The four named refactors are done | |
| Ownership boundaries | 4 | Pass | One owner of open requests; the window's retirement rule is in one store | |
| Existing capability reuse | 4 | Pass | `NodeChangeFeed`, atomic writer, run-lifecycle slot | |
| Repeated coordination ownership | 4 | Pass | Draft return moved into `failLocalSubmission` | |
| No unjustified duplication | 4 | Pass | `isAgyMcpToolCall` replaces six comparisons | |
| Empty indirection | 4 | Pass | None added | |
| Authoritative Boundary Rule | 4 | Pass | The card uses `activeContextStore`, never a run store | |
| Dependency graph | 5 | Pass — deviation recorded, reason holds | IMP-10: no new folder pair at any depth. Imports match Dependency Rules. Larger groups explained in the handoff (C-7) | |
| Visible dependencies | 5 | Pass | The binding is set in the composition and fails loudly when missing | |
| Interface clarity | 6 | Pass | `send(message)` has two outcomes and rejects as D-9 says | |
| Separation of concerns | 7 | Pass | Card control, drafts, protocol and position are separate files | |
| File placement | 7 | Pass | As planned | |
| Layout judgment | 7 | Pass | | |
| Naming and readability | 8 | Pass | CR-003 resolved | |
| Patch-on-patch control | 9 | Pass | | |
| Relevant scenarios and assertions | 11 | Pass | CR-002 resolved: 16 sender cases, four feed cases, the mounted strip | |
| Fixtures and helpers reusable | 11 | Pass | `test-support/outgoingMessage.ts` | |
| No stale tests | 11 | Pass | | |
| Tests outside the picked groups | 11 | Pass | None | |
| Folder and name of each new test | 11 | Pass | Six new test files in the new group, one in `stream-contracts`, one in `web-shell` | |
| Catalog entries and check | 11 | Pass | New group with two folder lines; check OK | |
| Group Evaluation | 11 | Pass | Round 1: 23 touched groups. Round 2: the 7 touched groups have an answer; only `web-shell` grew, 62 to 63 | |
| API/E2E readiness | 11 | Pass | | |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines, base `fedacb1883` against HEAD. No changed source file is over 500. The files nearest the limit, and those with more than 220 changed lines:

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 500 | 499 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/components/workspace/agent/AgentConversationFeed.vue` | 484 | 500 | Pass, at the limit | Pass | Pass, the seeking is in `useRequestInFeed` | Pass | None | None |
| `autobyteus-server-ts/src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.ts` | 493 | 492 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/stores/agentTeamRunStore.ts` | 498 | 488 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/stores/agentOrgContextsStore.ts` | 487 | 488 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/stores/activeContextStore.ts` | 320 | 362 | Pass | Pass | Pass | Pass | None | None |
| `autobyteus-web/composables/userActionRequests/useUserActionCard.ts` | 0 | 210 | Pass | 221 lines added: one responsibility, the card's control | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | |
| No legacy old-behavior retention in changed scope | Pass | |
| Dead code removed in the touched files and modules | Pass | No leftover user of `staticAdapterToolNames` or `AGY_MCP_CALL_TOOL_NAME`; moved exports have only their new home; no unused text key |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new tool, WebSocket, stored file and card. The documents are updated and right.
- Files or areas likely affected: none open

## Additional Material Premise Validation

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-1, the node refuses an answer | Confirmed | |
| MP-2, the card is older than the loaded part of the chat | Confirmed | |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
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

Overall: 10/10 (average, for the summary only). Pass bar 9.2 in every category: met. Categories 1, 8, 10 and 11 are scored again in round 2; the others are carried from CRR-001.

## Findings

None. CR-001 to CR-004 are resolved; the evidence is in `code-review-revision-record.md`, CRR-002.

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A, the review passes.

## Recommended Recipient

- `/api_e2e_engineer`, then a short note to `/implementation_engineer`.

## Residual Risks

- Live tool use on Codex, Claude and Gemini, two nodes, a paired phone, a restart and the real viewers are not proved yet; API/E2E owns them.
- `AgentConversationFeed.vue` is at 500 non-empty lines. The next change that adds to it needs to move something out.
- Delivery: `docs/design-cases.md` conflicts with `origin/personal`. Both sides now have a Case 98, so this ticket's cases need new numbers, and references to them must follow.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: Implementation Review, round 2 (CRR-002)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: no open finding.
