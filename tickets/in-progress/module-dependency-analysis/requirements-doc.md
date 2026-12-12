# Module dependency analysis — autobyteus-98
## Document status
Approved SR-004, 2026-12-12 by Solution Designer within user direction DEC-005 (conversation "I’ve approved the requirements for the mandatory check"). autobyteus-98 / module-dependency-analysis. Originally requested by /project_task_manager; user took direct direction for adoption and refactoring ("you can really do that in the ticket ... you don't have to send ... to a project ... manager anymore"). SR-002 approved analysis (00400f16e8), SR-003 proposal (f654e26357). No normative supplement.
## Problem and desired outcome
Contributors cannot tell which existing module cycles a proposed change affects, or where to start removing them. The founder wants systematic evidence, an ownership proposal and ranked work; reviewers need a repeatable comparison. Build on tickets 80/752/83 rather than replacing local checks. The user now wants a static command and structural improvement in this ticket. Make the prevention recommendation enforceable in ordinary review, preserving the existing checks.
## Use cases
Supported normal scenarios under Task 98 and the user’s adoption decision unless marked explicit edge. New means no current supported workspace-wide behavior.
| ID | Actor, kind and trigger | Steps and desired outcome | Failure | Status and current evidence |
|---|---|---|---|---|
| UC-001 | Operational, contributor audits a revision | measure each package at three depths and inspect counts including zeros | disclose holes; no clean claim for incomplete inputs | New; 83 IMP-46 only server |
| UC-002 | Operational, maintainer triages cycles | inspect both directions, classify each pair and prioritize by ownership | distinguish uncertainty and aggregation from proven runtime defects | New; 80 FU-006/752 FU-752-09 partial |
| UC-003 | Operational, founder assesses prevention | compare example changes, decide whether to adopt a check | refusal or deferral leaves checks unchanged | Proposal adopted in conversation; 83 FU-005 |
| UC-004 | Contract, existing contributors build and test | Same as current | existing targeted refusals remain | Passing through: TESTING.md, tests/architecture |
| UC-005 | Operational, maintainer consolidates older structure findings | remeasure, verify, map to pair or non-cycle causes, rank once | retire stale claims and separate non-architecture findings | New; Task comment 3 groups A/B/C |
| UC-006 | Operational, contributor submits an integrated change; reviewer verifies it | Run a single static command against the target, inspect the exact new and removed pairs and longer-cycle warnings, accept unchanged or reduced pairs | block new identities; fix and rerun | New, user accepted mandatory check; TESTING.md cheap gates lack it |
| UC-007 | Operational, reviewer encounters a missing base, changed package coverage, or incomplete scan | Identify what could not be compared; correct inputs or review scope change, repeat | never claim clean on incomplete comparison | New, supported explicit edge of UC-006, prevention recommendation; current probe assumes available files |
| UC-008 | Operational, reviewer sees changes that pair counts miss | inspect package, file and folder changes, longer loops, changed import kind and nonliteral sites; decide by ownership | no automatic rejection for a warning alone; not proof of runtime safety | New, Task and accepted proposal; history lookups and 781 witness |
### Rejected or unclear
A folder pair is not proof of runtime recursion. Inferring all implicit framework links or rewriting code automatically from counts: unsupported, no such Task authority.
## Scope Guardrail
### In scope
UC-001–003 and UC-005 (including named test and build files for structural review, not graph inputs). Repository evidence and reproducible analysis of explicit JS/TS and Vue script dependencies in application packages. UC-006–008 mandatory static check in existing review, command and minimum standing verification instruction; ownership directions remain proposals.
### Out of scope
Unapproved refactoring stages, unrelated rules or changes to DESIGN.md, AGENTS.md or skills, branch protection/hosted CI and deployment settings, dependency upgrades, native wrappers or infrastructure outside JS package source. No release. No change to a later stage without user direction.
### Non-goals
No guarantee of acyclic runtime behavior, bundle loading or proof of root cause by topology alone. Not a vulnerability audit.
### Preserved behavior boundary
UC-004. Preserve all existing guard outcomes, build and test commands, runtime behavior, application contracts, data and services. Never access running nodes (including 8001) or user data.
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
| REQ-006 | 006,004 | AC-006 | Require the offline command for change review including after integration. Compare like-for-like snapshots at depths 1, 2 and 3. No new reciprocal folder identity within a source root, including explicit type-only, re-export, require and literal dynamic imports. Preserve targeted checks. |
| REQ-007 | 007,006 | AC-007 | Fail visibly on missing/inappropriate revisions, unavailable dependencies, broken source, coverage gaps or unresolved local code literals. Same reviewed measurement for both sides, no candidate-editable allowance or count-based exemption. |
| REQ-008 | 008,006 | AC-008 | Surface structural regressions outside direct pairs as review warnings; distinguish from blocking findings and distinguish observed syntax from runtime behavior. |
## Acceptance criteria
| ID (links above) | Trigger and observable outcome incl. alternate | Verification intent |
|---|---|---|
| AC-001 | Repeat at same revision: identical per-package counts for modules/edges/pairs/cyclic sets, package inventory incl. empty results, explicit exclusions and unresolved input report. Different grouping clearly labelled. | Compare reruns, manifest inventory, small hand-counted examples, old script. |
| AC-002 | Each reciprocal pair appears once per package/depth; classifications total exactly to it, both directions traceable to real source. Mixed cases not called type-only. | Independently reconcile pair keys, inspect witnesses and competing causes. |
| AC-003 | Starting at a hub, reader can identify current loop, proposed owner/direction and a ranked separately verifiable task; not all type imports assumed cheap. | Walk against source and historical follow-ups. |
| AC-004 | Proposal states what happens to unchanged, removed, new, exchanged and longer cycles, invalid inputs and refreshes. User decision recorded; refusal leaves no standing gate. | Exercise examples and inspect diff, decision record. |
| AC-005 | Every merged row accounted for once with disposition and evidence, counts distinguish raw vs nonempty, risk and order linked to AC-003. | Recount source, compare actual owners and cross-reference earlier rows. |
| AC-006 | From a clean integrated candidate reviewer sees base and candidate revisions, counts per depth, exact added/removed identities and offending imports with source lines in both directions. Equal or subset passes. Adding even one new key fails, including an exchange, a previously removed pair returning, a rename creating a new identity, deeper-only change, type-only edge or endpoints in an existing cycle. No auto-allow on rename. | Fresh install, pinned workspace replay and temporary repositories exercising comparison, nonzero exit, removal and reintroduction. Check mandatory placement in ordinary review, not packaging. |
| AC-007 | Invalid/missing or divergent target, missing inputs, unsupported roots, malformed syntax, unresolvable local code or failed comparison give actionable non-success, not a smaller passing graph. Correct and repeat successfully. No application execution, no baseline writes. | Isolated negative cases plus clean recovery; change a candidate report and verify it cannot grant an allowance. |
| AC-008 | A new A→B→C→A without a pair, new or enlarged cyclic groups (membership, not count), an added internal cyclic edge, new value dependency inside an old pair, new computed sites and non-code imports are visible for review without by themselves returning a failing exit. Include package and file views. | Exercise graph changes including equal-size member swap and no new pair, existing asset/computed inventory, type-to-value, ordinary line movement. |
## Quality, contracts, data and UI
QR-001 (REQ-001/004): repeat offline on same tracked inputs without running product code; verify by replay and diff. No affected user or external state; zero loss acceptable. Only repository analysis artifacts regenerable. QR-002 (REQ-006–008): after normal frozen install, deterministic output for the same revisions and tools, no builds, keys, services, network or application module evaluation by the command. Verification via isolated Git repositories and repeated outputs, not a production pipeline. No UI, Product request or normative supplements. External authority: Task constraints and current project rules. Feasibility: 83 script replay and parser availability in investigation notes; classifications are evidenced engineering assessments, not automated semantic certainty.
## Decisions and assumptions
- DEC-001 (Solution Designer, decided): use the JS/TS package perimeter including workspace apps, contracts, SDKs and standalone gateway, plus Vue scripts, not just the old server sample. Inventory nested manifests and exclusions. Explicit source dependencies are comparable; report implicit limitations.
- DEC-002 (Solution Designer, decided): same depths for comparison; preserve 83 measurements separately because its first level is asymmetric.
- DEC-003 (Solution Designer, decided): analyze and propose only, keeping 80/752 local work. User's adoption decision on the finished proposal is a later scope boundary, not permission implied by dispatch. Superseded for adoption by DEC-005.
- DEC-004 (Solution Designer, decided within direct user direction relayed verbatim, Task comment 3): assess structure without presuming a defect. Count named files by path and distinguish source thresholds from test maintainability.
- DEC-005 (user, decided): "Yeah I think you can do that ... in the ticket ... some kind of static like a command" in direct response to the mandatory check recommendation. Adopt mandatory enforcement, not a report-only check. Only its documented place in existing checks is included; no new infrastructure, host settings or broad design policy approved.
- DEC-006 (Solution Designer): use the project's mandatory cheap gates in TESTING.md so the rule reaches local reviews, direct implementation paths and base refreshes, not only hosted pull requests. Compare integrated commits against the fetched target, not a frozen allowance, working-directory guesses or a historical common ancestor. A verified rename needs independent review before any policy change; never pass a changed key automatically.
## Architecture phase input and readiness
UC-001–005 as above, plus adoption UC-006–008. Approval covers this exact adoption baseline; no production refactor in SR-004. Stage question in conversation independent of gate design. Evidence, verdicts, non-goals and safe offline proof established, no missing decision for this scope. No Product surface.
