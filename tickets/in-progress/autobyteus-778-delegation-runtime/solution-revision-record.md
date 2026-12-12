# Solution revision record — autobyteus-778

| Revision | Phase | Trigger | Prior | Current | Coverage | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline, Task 778 with comments | N/A | Ready for Approval | UC-001..012, REQ-001..009, AC-001..010 | Founder decisions pending |
| SR-002 | Requirements | Founder clarification on routing skill | Ready for Approval | Ready for Approval | UC-013, REQ-001/008–010, AC-011 | Skill-directed choices included |
| SR-003 | Requirements | Founder: the caller is one agent | Ready for Approval | Approved | UC-001..013, REQ-001..010, AC-001..009 | Approved within the direction |
| SR-004 | Design | Approved requirements SR-003 | N/A (no design) | Design Ready; Large / High | UC-001..013, REQ-001..010, AC-001..009 | To architecture review |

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
