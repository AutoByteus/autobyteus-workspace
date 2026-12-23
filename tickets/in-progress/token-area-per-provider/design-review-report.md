# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-019)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `data-contract.md`, `audit-report.md`, `follow-ups.md`; UI design `tickets/done/token-area-687/{ui-ux-spec,ui-copy}.md` and its components in `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal`, commit `6d1adf32`. `spend-limits/` is out of scope and was not reviewed
- Relevant Solution Revision IDs: `SR-022`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: `/solution_designer`, handoff of round 3: corrections of AR-006, AR-008 and AR-009
- Prior Review Round Reviewed: 2
- Latest Authoritative Round: 3
- Current-State Evidence Basis: branch `codex/token-area-per-provider`, commit `f017982dca`, 0 commits behind `origin/personal`. Since round 1 (`3cc98a570a`) only ticket documents changed, no source. Server paths are relative to `autobyteus-server-ts/src/`

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: Yes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. The design is `Ready`; the user's approval of it is `Not required`

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. Usage per runtime model, with who paid; sums made only on the server; a period means usage in it
- Relevant existing behavior and evidence confirmed: Yes
- Scope guardrail confirmed: Yes
- Approved change, preserved behavior, and outside scope understood: Yes
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: None
- Use cases missing from the design: None
- Statements about existing code, opened at their lines: they hold. The false one of round 1 (`runOfAgent`) is corrected

| UC ID | UC Status | Design Alignment | Trigger And Evidence | Spines And Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | Refactored | Pass | Pass | Pass | Confirmed | - |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-009 | Changed | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `data-contract.md` | Pass | Pass | Pass | Pass | Pass | - |
| UI design | Pass | Pass | Pass | Pass | Pass | - |
| `audit-report.md`, `probes/` | Pass | Pass | Pass | Pass | Pass | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the current posture | Pass | Larger Requirement | - |
| Root cause explicit and backed | Pass | One total for unlike things; totals added up on the page | - |
| Refactor decision explicit | Pass | Refactor now; FU-004 deferred | - |
| Decision supported by the design | Pass | One figures builder, page sums removed | - |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader? | Identities And Lifecycle? | Flows Walked? | Checked Against Existing Data? | Layers Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 rows, C-2 record | Pass | Pass | Pass | Pass | Pass | Pass |
| C-3 daily rows, C-3a run days | Pass | Pass | Pass | Pass | Pass | Pass |
| C-3b `billing_recorded_from` | Pass | Pass | Pass | Pass | Pass | Pass |
| C-4 observation | Pass | Pass | Pass | Pass | Pass | Pass |
| C-5 summary | Pass | Pass | Pass | N/A | Pass | Pass |
| C-5a notice | Pass | Pass | Pass | N/A | Pass | Pass |
| C-5b sums | Pass | Pass | Pass | N/A | Pass | Pass |
| C-6 Statistics | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient? | Proportionate? | Safety Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Run records → rows and run days | `Migration Required` | Pass | Pass | Pass | Pass | Additive SQL is right: released migrations still use the table. Restores and historical reads wait for `token_usage_history`, so no old run can get rows first. `agent-org-flat-team-families-v1`, if retried late, changes only the root attribution and accepts new records |
| Coverage record | Column set in the SQL step, or by the app-data migration | Pass | Pass | Pass | Pass | `initializeCoverage()` runs before the app-data migrations (`server-runtime.ts` l.158, l.186), so the date exists. Without a coverage record the step changes nothing (shape 14) |

## Spine Inventory Verdict

| Spine | Readable? | Narrative? | Facade Vs Owner? | Naming? | One Owner Per Node? | Off-Spine Kept Off? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `TokenUsageRunStore` | Pass | Pass | Pass | Pass | - |
| `ProviderRelayAccess` | Pass | Pass | Pass | Pass | Billing asks it and reads no settings |
| `RunKeys`, `NodeKeyrings` | Pass | Pass | Pass | Pass | Give out an ID and labels, never a key |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Tell views about usage | Pass | Pass | Pass | Pass | `RunUsageFeed` has another source than `ChildRowsFeed`; the finding is what it asks, not that it exists |
| Who paid | Pass | Pass | Pass | Pass | No existing holder found in the code |
| Key names | Pass | Pass | N/A | Pass | `NodeKeyrings.view` is cached for 60 s |
| Prices of models not offered | Pass | Pass | Pass | Pass | - |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Team total | Page store, server aggregate | One owner: server | Pass | - |
| Sums and price status | Four places | One owner: `usage-figures.ts` | Pass | - |
| Usage in a period | Two providers | One owner: Analytics | Pass | - |
| "Usage changed", "tree changed" | `RunUsageFeed`, `ChildRowsFeed` | Separate owners | Pass | A change to the Task rows touches only the second |
| Row identity | Fold, daily projection | One owner: `runtimeModelKey()` | Pass | - |

## Dependency Graph Verdict

Carried from round 1: no source changed, and round 2 planned no import that was not checked then. Round 3 plans one: `compositions/collaboration-composition.ts` to `AgentOrgRunManager`. It was checked alone in a throwaway clone at `f017982dca` with `check.mjs --base`: exit 0, 0 new pairs. `compositions` already imports a type from the same file, and nothing in `agent-org-execution` imports `compositions`.

Module graph: `scripts/module-cycles/check.mjs`, base `3cc98a570a`, type-only imports included, run in a throwaway clone with a stub for each planned import. Reciprocal folder pairs in `autobyteus-server-ts/src` at depths 1 / 2 / 3: 62 / 108 / 128 before, the same after. **New pairs: 0.** Every new edge lies inside the existing large cyclic group. The one file new to that group is `usage-billing-resolver.ts`, through type imports; it closes no folder pair.

The clone also held a type import of `ActiveCollaborationRootDirectory` in `run-usage-feed.ts` (now part of the design). It adds no pair either. The web side adds no edge to stores, by the design's own rule; it was not stubbed.

The planned graph is explicit: `Pass`. The use of `Billing` by `agent-execution/domain/agent-run-token-usage.ts` and by the Codex adapter is not in the table; both were checked here and are clean.

| Common Dependency Break | Added Or Extended? | Evidence | Cause | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | The run above | - | Pass |
| An edge back against a spine | No | - | - | Pass |
| A lower module on a feature | No | - | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No | `getSecretVaultRuntime`, `getProcessProviderRelayAccess` exist and are read at call time | - | Pass |
| An unused or missing edge | No | - | - | Pass |

Each claim in the design about imports: `Pass`

## Interface Boundary Verdict

| Interface | Subject? | Singular? | Identity? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `UsageBillingResolver.resolve` | Pass | Pass | Pass | Low | Pass |
| `RunKeys.heldKeyIdOf`, `NodeKeyrings.keyNames` | Pass | Pass | Pass | Low | Pass |
| `ActiveCollaborationRootDirectory.rootOwning` | Pass | Pass | Pass | Low | Pass |
| `DelegatedRunAgentsReader.ownAgentRunIds` | Pass | Pass | Pass | Low | Pass: one rule for a Team and an Org |
| `agentRunIdsDelegatedBy`, `subtreeOfAgent` | Pass | Pass | Pass | Low | Pass |
| The GraphQL queries | Pass | Pass | Pass | Low | Pass |
| `tokenUsageMeterStore.keep`, `read` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear? | Decision Sound? | Right Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the design's table | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Structure | Evaluated? | File Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Figures (server, GraphQL, web) | Pass | Pass | Pass | Pass | - |

## Shared Structure Tightness Verdict

| Structure | One Meaning? | Redundant Removed? | Overlap Controlled? | Core Vs Variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Row, usage event | Pass | Pass | Pass | N/A | Pass | - |
| Summary | Pass | Pass | Pass | N/A | Pass | The three unread fields are gone |

Derived consumers listed with a decision for each: `Pass`. One name per concept: `Pass`

## File Responsibility Mapping Verdict

| File | Singular? | Right Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Target Mapping, all groups | Pass | Pass | Pass | Pass | - |

## Subsystem / Folder / File Placement Verdict

| Path | Clear? | Folder Matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files of the Target Mapping | Pass | Pass | Low | Pass | - |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Page sums, `mixed`, old queries, R-1 to R-5 | Pass | Pass | Pass | Pass | - |
| Module docs that name removed queries | Pass | Pass | Pass | Pass | - |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path? | Clean-Cut Removal? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Unread usage columns | No | Pass | Pass — deviation recorded, reason holds | Design spec, Task Design Health Assessment; FU-004 |

## Change / Refactor Safety Verdict

| Area | Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Six steps; steps 1 and 2 are one release | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Clear? | Avoided Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Team total, who paid, price step | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. UC-002 and UC-003 were walked again with the code:

- A Team or Org member without a usage record whose delegated run has usage: the member comes from `agentsOf`, so it is listed with that usage and the total has it.
- A member that joins or leaves while the Team works: `team-membership-committer.ts` l.65 and l.91 drop what `agentsOf` keeps.
- A unit removed from the Org: `storedUnitRuns` reads current and former units from the file.
- A relayed node with a login token, a key, or Ollama, and DeepSeek Harness on a node with its own keys: each reaches the step that C-4 asks for.
- A vault that never answers: one wait, then the held list with `complete: false`.

## Material Premise Validation

| Premise | Supported Trigger | Path | Consequence | Verdict |
| --- | --- | --- | --- | --- |
| A Team member has delegated but has no usage record (AR-008) | UC-002 with a member on Grok 2.x, a supported runtime named by REQ-030 and AC-028. It delegates a Task in its first turn | Grok 2.x "can report only a total at `turn_completed`" (`docs/modules/token_usage.md` l.414). Until then the member has no record, while the delegated run saves its calls | Handled since SR-022: the member is taken from the Team's file | Reachable |
| The vault has been unreachable since the start (AR-009) | REQ-031, AC-029: "the vault node is not reachable" | `SharedVaultClient` starts as `NOT_REACHABLE` and holds no list | Handled since SR-022: only the first attempt is waited for | Reachable |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None open. AR-006, AR-008 and AR-009 are resolved and verified in this round. The revision record holds the check of each finding.

## Review Scorecard

| # | Category | Score | Open finding IDs | Basis |
| --- | --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - | carried from ARCH-REV-001 |
| 2 | `Data Contract And Persisted Data` | 10 | - | carried from ARCH-REV-002 |
| 3 | `Data-Flow Spines` | 10 | - | was 9.5; AR-006 resolved |
| 4 | `Boundary Encapsulation` | 10 | - | carried from ARCH-REV-001 |
| 5 | `Ownership Overlap And Reuse` | 10 | - | carried from ARCH-REV-001 |
| 6 | `Dependency Graph` | 10 | - | carried from ARCH-REV-001; the one new import checked |
| 7 | `Interface Boundaries` | 10 | - | was 8; AR-008 resolved |
| 8 | `Shared Structures` | 10 | - | carried from ARCH-REV-001 |
| 9 | `Owner-To-File Mapping` | 10 | - | carried from ARCH-REV-001 |
| 10 | `Removal And Legacy` | 10 | - | carried from ARCH-REV-002 |
| 11 | `Design Walk` | 10 | - | was 9.5; AR-009 resolved |

- Overall: `10 / 10`. No category is below the pass bar

## Classification

`N/A` (no open finding)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

Suggestions for implementation, not findings:

- `ownAgentRunIds` should call `DelegationIndex.agentsOf`. `DelegatedRunAgentsReader` has a private `agentsOf` that leaves out agents without an address. For an agent unit of an Org, the unit's run ID is the agent's run ID, so its file need not be read.
- `collaboration-composition.ts` already receives the run services of the process (`runs`). Passing `unitRunsOf` in through them avoids one more use of `AgentOrgRunManager.getInstance()`, which the design's list of process-wide bindings does not name. If `getInstance()` is used, call it when a sum is asked for, not while the composition is built.

Limits of this review: the web side was checked by reading, with no test or running page; the prices were not checked against the providers' pages.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10 / 10`; no category below 10
- Notes: all nine findings of three rounds are resolved.
