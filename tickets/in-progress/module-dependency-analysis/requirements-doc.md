# Module dependency analysis — autobyteus-98
## Document status
Current SR-003 design. Approved SR-002 (requirements only, extends SR-001), module-dependency-analysis, requested by /project_task_manager; Solution Designer, 2026-12-12. I approved this exact SR-002 analysis-only baseline within the direction; see my conversation message "I’ve added the architecture follow-ups" after reading Task comment 3. No behavior-defining supplements. Does NOT approve installing a gate, rule edits or breaking cycles.
## Problem and desired outcome
Contributors cannot tell which existing module cycles a proposed change affects, or where to start removing them. The founder wants systematic evidence, an ownership proposal and ranked work; reviewers need a repeatable comparison. Build on tickets 80/752/83 rather than replacing local checks.
## Use cases
All Supported Normal Scenarios under Task 98's done criteria (including the operational refusal to change checks without consent). New means no current supported workspace-wide behavior.
| ID | Actor, kind and trigger | Steps and desired outcome | Failure | Status and current evidence |
|---|---|---|---|---|
| UC-001 | Operational, contributor audits a revision | measure each package at three depths and inspect counts including zeros | disclose holes; no clean claim for incomplete inputs | New; 83 IMP-46 only server |
| UC-002 | Operational, maintainer triages cycles | inspect both directions, classify each pair and prioritize by ownership | distinguish uncertainty and aggregation from proven runtime defects | New; 80 FU-006/752 FU-752-09 partial |
| UC-003 | Operational, founder assesses prevention | compare example changes, decide whether to adopt a check | refusal or deferral leaves checks unchanged | New proposal only; 83 FU-005 |
| UC-004 | Contract, existing contributors build and test | Same as current | existing targeted refusals remain | Passing through: TESTING.md, tests/architecture |
| UC-005 | Operational, maintainer consolidates older structure findings | remeasure, verify, map to pair or non-cycle causes, rank once | retire stale claims and separate non-architecture findings | New; Task comment 3 groups A/B/C |
### Rejected or unclear
A folder pair is not proof of runtime recursion. Inferring all implicit framework links or rewriting code automatically from counts: unsupported, no such Task authority.
## Scope Guardrail
### In scope
UC-001–003 and UC-005 (including named test and build files for structural review, not graph inputs). Repository evidence and reproducible analysis of explicit JS/TS and Vue script dependencies in application packages; prevention and ownership proposals only.
### Out of scope
Production refactors, gate installation/integration, project rule edits (including DESIGN/TESTING/AGENTS), dependencies upgrades, native wrappers and infrastructure outside JS package source. No release. New decisions require user's yes.
### Non-goals
No guarantee of acyclic runtime behavior, bundle loading or proof of root cause by topology alone. Not a vulnerability audit.
### Preserved behavior boundary
UC-004. No change to behavior, existing rules, build, data or services. Never access running nodes (including 8001) or user data.
### Prerequisites
None.
### Review authority
Blocking corrections cite approved UC/REQ/AC IDs. New policy, scope, contract, behavior or migration is a Requirement Gap requiring explicit user approval and updated basis, not a reviewer amendment. Log adjacent problems as follow-ups unless prerequisites.
## Requirements and traceability
All required by Task 98 (source and prior art in investigation notes).
| Requirement | UC | Acceptance | Outcome and rationale |
|---|---|---|---|
| REQ-001 | 001 | AC-001 | One repeatable measurement across every package, pinned source, uniform depths 1/2/3, explain differences from 83. Distinguish direct pairs, longer cyclic groups, type and value dependencies. |
| REQ-002 | 002 | AC-002 | A supported primary cause per pair per depth with counts and evidence both ways. Qualify semantic judgments; reviewer must be able to check each. |
| REQ-003 | 002 | AC-003 | Propose ownership directions for agent execution, collaboration, history and memory, plus ranked stages with affected dependencies, expected value, risk and proof. Link earlier findings, record follow-ups; each stage separately authorized. |
| REQ-004 | 003,004 | AC-004 | Propose no-new-pair check with adoption decision recorded before closing the Task; distinguish what it cannot detect. No change to rules or gate without consent. |
| REQ-005 | 005 | AC-005 | Reconcile all of Task comment 3 groups A, B and C to current source; deduplicate across size, duplication and cycle concerns. |
## Acceptance criteria
| ID (links above) | Trigger and observable outcome incl. alternate | Verification intent |
|---|---|---|
| AC-001 | Repeat at same revision: identical per-package counts for modules/edges/pairs/cyclic sets, package inventory incl. empty results, explicit exclusions and unresolved input report. Different grouping clearly labelled. | Compare reruns, manifest inventory, small hand-counted examples, old script. |
| AC-002 | Each reciprocal pair appears once per package/depth; classifications total exactly to it, both directions traceable to real source. Mixed cases not called type-only. | Independently reconcile pair keys, inspect witnesses and competing causes. |
| AC-003 | Starting at a hub, reader can identify current loop, proposed owner/direction and a ranked separately verifiable task; not all type imports assumed cheap. | Walk against source and historical follow-ups. |
| AC-004 | Proposal states what happens to unchanged, removed, new, exchanged and longer cycles, invalid inputs and refreshes. User decision recorded; refusal leaves no standing gate. | Exercise examples and inspect diff, decision record. |
| AC-005 | Every merged row accounted for once with disposition and evidence, counts distinguish raw vs nonempty, risk and order linked to AC-003. | Recount source, compare actual owners and cross-reference earlier rows. |
## Quality, contracts, data and UI
QR-001 (REQ-001/004): repeat offline on same tracked inputs without running product code; verify by replay and diff. No affected user or external state; zero loss acceptable. Only repository analysis artifacts regenerable. No UI, Product request or normative supplements. External authority: Task constraints and current project rules. Feasibility: 83 script replay and parser availability in investigation notes; classifications are evidenced engineering assessments, not automated semantic certainty.
## Decisions and assumptions
- DEC-001 (Solution Designer, decided): use the JS/TS package perimeter including workspace apps, contracts, SDKs and standalone gateway, plus Vue scripts, not just the old server sample. Inventory nested manifests and exclusions. Explicit source dependencies are comparable; report implicit limitations.
- DEC-002 (Solution Designer, decided): same depths for comparison; preserve 83 measurements separately because its first level is asymmetric.
- DEC-003 (Solution Designer, decided): analyze and propose only, keeping 80/752 local work. User's adoption decision on the finished proposal is a later scope boundary, not permission implied by dispatch. No standing policy now.
- DEC-004 (Solution Designer, decided within direct user direction relayed verbatim, Task comment 3): assess structure without presuming a defect. Count named files by path and distinguish source thresholds from test maintainability.
## Architecture phase input and readiness
UC-001–005 as above. Verify resolution, depth sensitivity, semantic classification, ownership and check feasibility. Scope, evidence, traceability, safe local verification, assumptions and approval complete for analysis; Product N/A; no unresolved requirement for that analysis. Future adoption and refactoring remain unapproved.
