# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved | UC-001–UC-010, REQ-001–REQ-009, AC-001–AC-011, DEC-001–DEC-006 | Requirements approved within the direction |
| SR-002 | Design | Approved requirements SR-001 | N/A | N/A | Ready | same | Medium, High risk: architecture review |
| SR-003 | Design | Architecture review ARCH-REV-001 round 1, Fail | AR-001 to AR-006 | Ready | Ready | UC-002, UC-004, UC-005, UC-010; REQ-004 to REQ-007 | all six accepted and resolved; round 2 |
| SR-004 | Requirements, Design | The user's word of 2026-12-29 | N/A | Approved; Ready | Approved; Ready | REQ-005, AC-005, DEC-004, DEC-005; UC-004 | a good answer is kept for a day, and a turn that says "not signed in" ends it |
| SR-005 | Requirements, Design | The user's two messages of 2026-12-29 (no check at all) | AR-007, AR-008 | Approved; Ready (review round 2: Fail) | Approved; Ready | all; UC-010 dropped | no runtime is asked; the agent reports; the kept answers are dropped |

## Revision Entries

### SR-001 — Opening never waits for a runtime; its answers are kept

- Phase and classification: Initial Baseline
- Triggering evidence: the Task with the user's words of 2026-12-28 and 2026-12-29; the baseline measurement
- Prior status: N/A; current: requirements Approved, design N/A
- IDs affected: all
- Why recorded: basis for the design
- Sections: `requirements-doc.md`, `investigation-notes.md`
- Supplements: two probes, `evidence/baseline-server.json`
- Product design: none
- Intended behavior changed: Yes (first baseline)
- Approval: Solution Designer within the direction; the user informed in the Solution Designer's conversation, 2026-12-29. No `Needs user` decision
- Classification: N/A
- Remaining gaps: U-1 to U-3 in the investigation notes
- Next action: design

### SR-002 — Saved setup and runtime answers are two things

- Phase and classification: Design
- Prior status: design N/A; current: design Ready, requirements unchanged
- Sections: `design-spec.md`; investigation notes, Architecture Investigation Findings; `docs/design-cases.md` Case 92
- Intended behavior changed: No
- Approval impact: none; SR-001 stays the basis
- Classification: Medium, High (shared contract changes meaning; kept state with invalidation and concurrency; the start's refusal rule)
- Handoff outcome: `Architecture Design Complete` → architecture reviewer (`handoff-solution-design.md`)
- Remaining gaps: none that block
- Next action: independent architecture review

### SR-003 — Every question ends, and only an opening begins one

- Phase and classification: Design; `Design Impact`
- Trigger: `design-review-report.md`, ARCH-REV-001 round 1 (Fail), AR-001 to AR-006
- Reality check: all six pass. Each is an ordinary case of the Task (a runtime that does not answer, two runtimes with a problem, a first opening with a key missing, a team's first input), and two were measured by the reviewer
- Prior status: design Ready (SR-002); current: Ready
- Resolution:

| Finding | Decision | Where in `design-spec.md` |
| --- | --- | --- |
| AR-001 | the reader owns the end of every question: a runtime's own limit, or its 120 s for Claude's list and an AutoByteus model on demand; a total record per runtime kind | DS-005 "Every question ends"; Ownership; walk UC-004 |
| AR-002 | a read says whether it opens, follows (`runtimes=follow`) or asks again; a following read begins a question only where nothing is kept. The 10-second rule is gone. An unreadable account file has its own identity, so its answer is kept | Data Contract; DS-003; DS-005; walk UC-002, UC-010 |
| AR-003 | `savedSetupAllowsEntry` in the gate's file is the one owner; its result goes to the notice as `canBeEntered`; unsaved changes do not change the text | "Notice and gate, without a loop" |
| AR-004 | the mark is set by the Application profile's backend factories, where every start of an application's agent passes, with its runtime kind. Neither the launch service nor the host service is touched for it. The proposed place (the input's result) would miss a member started by a teammate | DS-005 "Failed start"; walk UC-004 |
| AR-005 | "Checking…" lasts until `DONE`, the notice stays meanwhile, also after its own sign-in; what ends it otherwise, and three failed reads | DS-003 "What the person sees" |
| AR-006 | hold, list and sign-in in the home folder | Ownership, reader |

- Sections: `design-spec.md` as above, File Mapping, Dependency Rules, Risks, Tradeoffs, Guidance; `investigation-notes.md`, findings 9 to 15; `docs/design-cases.md` Case 93
- Supplements: `probes/silent-claude-with-end.mjs`, `probes/reading-rules.mjs`, `evidence/design-revision-checks.txt`
- Intended behavior changed: No. Approval impact: none; SR-001 stays the basis
- Classification: unchanged, Medium and High
- Remaining gaps: none that block
- Next action: architecture review round 2

### SR-004 — A sign-in lasts for weeks: a good answer is kept for a day

- Phase and classification: Requirements and Design, user change
- Trigger: the user, 2026-12-29, on the explanation of SR-003: "once the user is logged in, normally it's not knocked out for a very long time, for example for one month or even more than two months"
- Prior status: requirements Approved (SR-001), design Ready (SR-003); current: the same, on SR-004
- Changed: REQ-005 and DEC-004 (once a day instead of every 5 minutes), DEC-005 (until an agent says so, instead of up to 5 minutes), AC-005's time
- Design: the age in "Who begins a question"; new: `RUNTIME_NOT_SIGNED_IN` in a turn marks the answer, heard by the Application profile's lifecycle observer. Without it, a Codex or Claude signed out in a terminal could have been missing from the notice for a day
- Evidence: `codex-sign-in-failure.ts:94-106`, `claude-session-output-events.ts:116-118` and `:127-138` (the code is set by both backends); `agent-run-lifecycle-observer.ts`, `agent-run.ts:226` (every published run, its events)
- Intended behavior changed: Yes, in the direction the user set. Approval: the user's word for the long time; the exact value and the signal by the Solution Designer, who told the user in the conversation
- Classification: unchanged, Medium and High
- Next action: part of architecture review round 2

### SR-005 — No check at all: the agent says what is wrong

- Phase and classification: Requirements and Design, user change
- Trigger: the user, 2026-12-29: "what I can accept is that we don't even need to check it to be honest and let the system handle it", and "as long as the agent shows error … the user will just go to the settings and log in their provider … Then I don't have to check it at all to be honest"
- His open question, whether the platform shows such an error: yes. Run on the built server with the check taken out, Codex and Claude signed out: the application's conversation gets "{runtime} isn't signed in on the node this agent runs on. Sign in to {runtime} in Settings → Agent Runtimes for that node." 3 to 5 s after the start, for an agent and for a team member, and the run's own record, which the agents area draws, has it too (`evidence/start-without-check.json`)
- Prior status: requirements Approved (SR-004), design Ready, review round 2 Fail; current: Approved, Ready
- Changed: requirements and design written anew. The kept answers, their renewal, the runtime part of the notice, "Check again" and the phone's mark for a runtime are dropped. UC-010 dropped. REQ and AC numbers name new content from SR-005 on
- New: REQ-005 and REQ-006 (Codex not installed: a plain sentence; a `codex` that ends at once must not end the server, reproduced)
- Findings: AR-007 (a local model server is not asked again) and AR-008 (a type import of the execution profile) concern the dropped mechanism and no longer apply. AR-001 to AR-006 likewise
- Removed: `probes/silent-claude-with-end.mjs`, `probes/reading-rules.mjs`, `evidence/design-revision-checks.txt`, `docs/design-cases.md` Case 93; Case 92 has the new fix
- Intended behavior changed: Yes. Approval: the user, both messages above. Solution details by the Solution Designer (DEC-003, DEC-005 to DEC-007), told to the user
- Classification: Medium, High (the promise of `requireRunnable` and a shared contract field)
- Next action: architecture review round 3, on this package only

### SR-006 — A model that is no longer offered: the runtime says it, as for every run

- Phase and classification: Requirements and Design, a correction within the user's direction
- Trigger: architecture review round 3 (ARCH-REV-003, Fail): AR-009 (High), AR-010 (Low)
- Reality check: both pass. AR-009 is a case AC-007 names, and the reviewer ran it. AR-010 is a missing sentence about a moment the reviewer hit in a prototype
- Prior status: requirements Approved (SR-005), design Ready; current: Approved, Ready (SR-006)
- AR-009: the reviewer is right that a single agent's first start has no model check and that three statements were false. The proposed check is not added. It would read the runtime's model list at the first start, up to 8 s when the runtime is silent, for every single agent; that is the check the user asked to leave out. The report's other way is taken: the runtime says it, and AC-007 says so. Evidence: real Codex and Claude programs were run, the other four read; each names the model, none takes another (finding 21, `evidence/model-not-offered.json`)
- AR-010: the order is written: the remembered error first, then the process
- Changed: `requirements-doc.md` AC-007, DEC-003; `design-spec.md` evidence rows, "Deliberately left alone", "Codex that is not installed", walk UC-004, Guidance; `investigation-notes.md` finding 12 corrected, finding 21 new; the probe has two new cases
- Intended behavior changed: Yes, AC-007 for a single agent's first start: the failure comes from the runtime instead of from the check. Approval: the Solution Designer within "let the system handle it" (the user, 2026-12-29); the user was told in the conversation
- Classification: unchanged, Medium and High
- Remaining gaps: Grok, DeepSeek Harness and Antigravity were not run in this ticket
- Next action: architecture review round 4, on the changed parts
