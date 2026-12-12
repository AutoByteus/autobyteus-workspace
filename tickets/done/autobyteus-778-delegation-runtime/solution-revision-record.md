# Solution revision record — autobyteus-778

| Revision | Phase | Trigger | Prior | Current | Coverage | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline, Task 778 with comments | N/A | Ready for Approval | UC-001..012, REQ-001..009, AC-001..010 | Founder decisions pending |
| SR-002 | Requirements | Founder clarification on routing skill | Ready for Approval | Ready for Approval | UC-013, REQ-001/008–010, AC-011 | Skill-directed choices included |
| SR-003 | Requirements | Founder: the caller is one agent | Ready for Approval | Approved | UC-001..013, REQ-001..010, AC-001..009 | Approved within the direction |
| SR-004 | Design | Approved requirements SR-003 | N/A (no design) | Design Ready; Large / High | UC-001..013, REQ-001..010, AC-001..009 | To architecture review |
| SR-005 | Requirements + Design | ARCH-REV-001 Fail (AR-001..009) and the founder's change (no swap rule, `runtime_model`) | Approved (SR-003); Design Ready (SR-004), review Fail | Approved by the founder; Design Ready; Large / High | UC-005..008 changed, UC-006 removed; REQ-002..004/006/010; AC-004/005/009; DEC-005 superseded, DEC-009 | To architecture review (ARCH-REV-002) |
| SR-006 | Design | ARCH-REV-002 Fail (AR-010, AR-011) | Design Ready (SR-005), review Fail | Design Ready; Large / High | UC-004/005/007/008 (no requirement change) | To architecture review (ARCH-REV-003) |
| SR-007 | Requirements + Design | Founder: Model Routing off when `runtime_model` is passed (DEC-010) | Approved (SR-005); Design Ready (SR-006), ARCH-REV-003 Pass | Approved by the founder; Design Ready; Large / High | REQ-003/004/007, AC-004; DS-002/003 | To architecture review (ARCH-REV-004); implementation of affected steps on hold |
| SR-008 | Requirements | Founder: release this ticket | Approved (SR-007) | Approved by the founder | REQ-011, AC-010, DEC-012; Scope guardrail | Delivery releases a beta after the merge; no design change |

## SR-001 — Explicit local launch requests and transparent receipts (2026-12-12)
- Initial baseline, new intended behavior proposed. Request from /project_task_manager, founder 10–12 Dec. Task re-read after handover and before approval request. No prior authoritative solution, finding, review or approval.
- Requirements doc all sections and investigation E1–10/P1–2. Preserved selection, assignment and post-start policy distinguished from new user overrides, discovery and visibility; PM account observation not proof of same credentials. Evidence-only probe and output, FU-001 for 314; no normative supplement or Product package.
- DEC-005/006 decided within direction. DEC-001..004 require founder: access/approval, runtime without named model, scope and unknown quota. ASM-001 guidance vs enforcement. No requirements approval recorded yet. No design, risk classification, routing or implementation authorized. Next: ask founder in conversation, incorporate response before architecture gate.

## SR-002 — PM can act on its configured skill (2026-12-12)
- Requirements refinement triggered by founder in this conversation after SR-001, no downstream findings. Prior Ready for Approval → Ready for Approval, no design. Saved Task re-read; direct clarification supersedes per-task-only trigger.
- Changed intended behavior: UC-013, UC-001/003, REQ-001/008–010, AC-011, DEC-002/006/007; revised problem, scope and readiness. Skill-derived selection is a valid caller decision and is not the built-in router or a claim that the user chose that model. E11 added. No skill implementation or learning criterion, no new Product evidence or supplements.
- DEC-007 direction from founder, not package approval. Pending DEC-001..004; no technical approval, classification, review or route. Next: confirm revised baseline before architecture.

## SR-003 — one agent calls the tool; decisions taken; requirements approved (2026-12-12)
- Trigger: founder in this conversation ("the project task manager is one agent"), plus his confusion at SR-001's four questions. Runtime handover to the Claude Agent SDK; Task re-read, unchanged.
- Changed intended behavior: the chooser is always "the delegating agent" (DEC-008, REQ-008); model required (DEC-002); any agent may pass a choice, runtime list stays opt-in (DEC-001); local new copies only, peers and existing copies refused (DEC-003, FU-002); unknown usage allowed with a note (DEC-004). Requirements rewritten in plain language with the same UC IDs; REQ-001..010 and AC-001..009 renumbered and simplified (SR-002's REQ/AC IDs are superseded; no downstream role used them). Dropped: refusing a switch to Antigravity for its forced auto-approve (existing behavior for any AGY launch), focused reads beyond one runtime, distinguishing user from agent choices.
- Approval: Solution Designer within the direction, founder informed in this conversation; no `Needs user` left. Baseline SR-003. No supplements.
- Next: architecture design (step 3).

## SR-004 — architecture design (2026-12-12)
- **Trigger:** requirements approved at SR-003. There were no downstream findings. The Task was re-read before the design and before the handoff, and is unchanged.
- **Design:** see [design-spec.md](design-spec.md). In short:
  - one optional `runtime_choice` input;
  - matched to agents (member > swap on the configured runtime > whole) and checked as one batch by a new `RuntimeChoiceCheck` on top of `LaunchUsabilityCheck`, with facts always read for the chosen runtimes and strict settings;
  - applied as the top launch layer, refusing instead of falling back, in both the catalog path (resolver) and the in-run snapshot path;
  - a new stored source variant `delegator` with `chooser`;
  - a `launches` list in every successful result, shown on the conversation card;
  - `runtime` for the runtime list and `team` for the agent list.
- **Data contract:** validated with `evidence/contract-prototype.mjs` (A16). The validation added three things:
  - a strict settings key comparison;
  - the allowed values in refusals;
  - a direct refusal of `swaps`/`members` for an agent target.
  Persisted data is directly usable; no migration.
- **Refactor:** `task-delegation.ts` (516 lines) is split; work preparation moves to `new-run-work.ts`.
- **Requirements:** unchanged. No new use case was found; the design walk fixed four design points (UC-002, 005, 007, 008).
- **Classification:** task_size Large, architectural_risk High.
- **Next:** architecture review. A review Pass counts as the founder's design approval (his standing rule).

## SR-005 — no swap rule, `runtime_model`, review findings resolved (2026-12-12)
- **Triggers:**
  - ARCH-REV-001 returned Fail with Design Impact (AR-001..009); see [design-review-report.md](design-review-report.md).
  - In this conversation the founder found the swap rule hard to understand and removed it. He named the input `runtime_model`. A member entry wins, otherwise the team-level value applies, and with no parameter today's behavior stays. A passed value wins over the configured defaults.
- **Requirements change** (a user change to intended behavior):
  - UC-005 no longer mentions swaps; UC-006 is removed; UC-007 and UC-008 adjusted.
  - REQ-002/003/004/006/010 and AC-004/005/009 revised; DEC-005 superseded; DEC-009 added.
  - **Approval:** by the founder, in his own words in this conversation (quoted in the requirements' Document status). Approval covers requirements-doc.md at SR-005.
- **Evidence:** A17–A22 added to the investigation notes; the contract prototype was rerun without swaps (19 cases, all as intended).
- **Design revised** ([design-spec.md](design-spec.md), "Review Findings Resolution"):
  - AR-001: the runtime facts are looked up at call time; a choice is refused loudly where no runtime report exists.
  - AR-002: `RuntimeChoiceCheck` owns "offered for new runs" from the facts.
  - AR-003: the choice is a required input of the placement; applied after `placementInFolder`; one check call per distinct context.
  - AR-004: the team read uses the same in-run lookup and target functions as delegation.
  - AR-005: glossary entries; `ChosenLaunchRequest`; no "copy" in texts.
  - AR-006: statistics, Overview and colors include `delegator`.
  - AR-007: the no-migration reason corrected.
  - AR-008: one name, `chooseOnSnapshot`.
  - AR-009: the tracked dist files are listed; the transport check is step 0.
  - The reviewer's suggestion: `ownLaunch` counts `delegator`.
- **Classification:** task_size Large, architectural_risk High (unchanged).
- **Review impact:** the ARCH-REV-001 result covered SR-004 only. ARCH-REV-002 reviews SR-005.
- **Next:** architecture review. A Pass counts as the founder's design approval.

## SR-006 — one routing reading for a choice on both paths (2026-12-12)
- **Trigger:** ARCH-REV-002 returned Fail with Design Impact; see [design-review-report.md](design-review-report.md).
  - AR-010 (Medium): the in-run path had no source for the routing state or the exhaustion port, and null facts were not specified.
  - AR-011 (Low): the supervisor's lookup is a new module edge.
- **Evidence:** A23–A24 in the investigation notes, checked in code.
- **Design revised** ([design-spec.md](design-spec.md), "Review Findings Resolution (ARCH-REV-002)"):
  - `ModelRouterPort.openDelegation()` stays the one reading per delegation. The resolver opens it on the catalog path; `chooseOnSnapshot` opens it on the in-run path, after matching.
  - `RuntimeChoiceCheck` takes the reading, holds `PROCESS_RUNTIME_EXHAUSTION`, and never reads the switch.
  - Facts: the reading's when present, else `readOne`; a failed read is a refusal.
  - Routing decisions are unchanged: the in-run path records none, as today.
  - The dependency record names two new module edges.
  - The walk and step 4's tests cover both paths, routing on and off, and null facts.
- **Requirements:** unchanged (SR-005, approved by the founder). No new use case.
- **Classification:** task_size Large, architectural_risk High (unchanged).
- **Review impact:** ARCH-REV-002 covered SR-005; ARCH-REV-003 reviews SR-006.
- **Next:** architecture review. A Pass counts as the founder's design approval.
- **Review result (2026-12-12):** ARCH-REV-003 passed SR-006 at 10/10 with no open findings ([design-review-report.md](design-review-report.md)). Under the founder's standing rule this Pass is his design approval. The reviewer sent the package to `/implementation_engineer`; there is no Solution Designer handoff.

## SR-007 — Model Routing is off for a delegation with `runtime_model` (2026-12-12)
- **Trigger:** after ARCH-REV-003 passed SR-006, the founder said in this conversation: "when this option is sent the model routing is not considered … it seems like it's turned off". He confirmed for unnamed members: "if I pass the parameters … of course I will not use the model routing", and "otherwise there's a conflict".
- **Requirements change** (a user change to intended behavior):
  - DEC-010 added.
  - REQ-003, REQ-004 and REQ-007, AC-004 and the Preserved line revised: with `runtime_model`, no router request for any member, no remembered exhaustion, no routing decision recorded; unnamed members start as with routing off today.
  - **Approval:** by the founder, in his own words (quoted in the requirements' Document status). Requirements at SR-007.
- **Implementation impact:** the implementation engineer was told at once to hold steps 4–6 and every Model Routing file change in step 2; steps 0, 1, 3 and the launch-source part of step 2 continue.
- **Design revised** ([design-spec.md](design-spec.md), "Requirement Change Impact (SR-007)"):
  - The resolver skips `openDelegation()` when a choice is given.
  - The checker no longer takes a routing reading or holds the exhaustion port; `chooseOnSnapshot` never opens routing; the admission holds no router port.
  - The Model Routing vocabulary, records, statistics and web pages are no longer changed (the AR-006 changes are withdrawn).
  - Tests: with routing on and a choice, no router call and no decision on either path; without a choice, today's routing tests unchanged.
- **Classification:** task_size Large (fewer files than SR-006), architectural_risk High (unchanged: the launch order, a stored union and a wire DTO still change).
- **Review impact:** ARCH-REV-003 covered SR-006; ARCH-REV-004 reviews SR-007.
- **Next:** architecture review, then the implementation engineer resumes from the revised design.
- **Review result (2026-12-12):** ARCH-REV-004 passed SR-007 (with the 9880a14cfa `decisionSourceOf` invariant, which resolved AR-012) at 10/10 with no open findings. Under the founder's standing rule this Pass is his design approval. The reviewer told `/implementation_engineer` to resume steps 4–6; there is no Solution Designer handoff.
- **Clarifications during implementation (2026-12-12, Solution Designer, no behavior change; asked by the implementation engineer):**
  - A delegation to an existing run keeps today's result exactly, with no `launches` and no new field; REQ-008's wording is aligned with UC-011.
  - The team read omits a not-set `runtime`/`model` (the tools' compact-result rule drops nulls) instead of sending `null`; the docs say "omitted = not set".
  - Two existing callback forwarding files are added to the mapping for `describeTeam`.

## Evidence decision DEC-011 (2026-12-12)
- **Request:** `/api_e2e_engineer` (run api_e2e_engineer_1f7ef61eac6c44858b8683ba0a6e9e5b). Host load above TESTING.md's limit blocks the heavy checks: server build/typechecks/whole suites, the two-node RC-26 run (AC-007), packaged desktop and phone live/reopen (AC-008), and the fresh-start package.
- **Decision (Solution Designer, within the direction):** the environment is this host, used when the Machine load rule allows. The checks run one at a time in a fixed order: build and typechecks, then suites, then two nodes, then packaged UI. Nothing is accepted as unverified. Checked: `uptime` 114/68/48 at 17:08, with the load from other tickets' runs.
- **Requirements/design impact:** none. Recorded as DEC-011 in the requirements' Decisions.
- **DEC-011 amended (2026-12-12):** asked by the implementation engineer for CRR-005 / API-F02. When a role has no other work left, it runs its next heavy run anyway, one at a time with capped workers, and records the load. Basis: the founder's word on autobyteus-808 the same day, whose reason is general. Load at 17:41: 22/32/36.

## SR-008 — release required (2026-12-12)
- **Trigger:** the founder in this conversation: "Release needs to be done for this ticket", then "please write release as requirement".
- **Requirements change:**
  - REQ-011 and AC-010 added: a beta release after the merge into personal, following RELEASE.md.
  - DEC-012: the kind is beta, on the Solution Designer's recommendation; a stable release stays the founder's call.
  - The out-of-scope "release" is removed; the Success line is extended.
  - **Approval:** the founder's own words (quoted in Document status).
- **Design impact:** none. The release is delivery-owned per RELEASE.md, and the design's Change Scope is unchanged.
- **Next:** the package reaches `/delivery_engineer` through the normal route, with the requirements at SR-008.
