# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-1065 part 2; the user's direction and answers, 2027-01-01 | N/A | N/A | Approved | REQ-001 to REQ-010 | Baseline |
| SR-002 | Design | SR-001 approved | N/A | No design | Ready | All | Design complete, Medium / Low |
| SR-003 | Design | Implementation engineer's message, 2027-01-01 | Skill text against DEC-004 | Ready | Ready | REQ-010, DEC-004 | Skill text corrected |
| SR-004 | Mixed | The user, 2027-01-01 | N/A | Ready | Approved, Ready | REQ-011, AC-012 | Work Journals and workspace are printed |
| SR-005 | Design | Implementation engineer's message, 2027-01-01 | Skill text, step 5 | Ready | Ready | REQ-008, REQ-010 | Scan text fits more tests than a node holds |
| SR-006 | Requirements | `/code_reviewer`, CRR-001, 2027-01-01; the user's decision | CR-001 | Approved | Approved | AC-008, AC-010, DEC-007 | Grok is not required; no change of the software |
| SR-007 | Evidence | The user's question, relayed by `/code_reviewer`, 2027-01-01 | CR-001 | Approved | Approved | DEC-007, FU-004 | The cause on Grok is settled; no change of the software |
| SR-008 | Mixed | The user, 2027-01-01 | CR-001, FU-004 | Approved, Ready | Approved, Ready | UC-012, REQ-012, AC-013, DEC-008 | A call on Grok is recorded when it starts |
| SR-009 | Requirements | The user, 2027-01-01 | N/A | Approved | Approved | Release, DEC-009 | One beta after the merge |

## Revision Entries

### SR-001 — Requirements baseline

- Classification: `Initial Baseline`.
- Trigger: the user's word to do the three Tasks in one ticket; the report of part 1.
- Decisions: DEC-002 by the user (packages with Agent Orgs); DEC-001 and DEC-003 to DEC-006 by the Solution Designer within the direction, user informed in the conversation.
- DEC-001 differs from Task B's words ("creating a run checks the model"): the same outcome for the evaluator, without a second's wait in every new chat. The user was asked about the place; his answer settled who starts runs and how (the team, through the API), not the place.
- Intended behavior changed: `Yes`, against today. Approval: requirements doc, Document Status.
- Remaining gaps: none.

### SR-002 — Design

- Classification: `Initial Baseline` of the design.
- Requirements sections changed: none.
- Size and risk: Medium / Low, see the design spec.
- Downstream: direct implementation.
- Next action: `/implementation_engineer`.

### SR-003 — The skill text works with today's app

- Classification: `Design Impact`, found by the implementation engineer: the design took the empty `agents/` folder out of the skill, while DEC-004 wants the skill to work with the app the user has, which still refuses a package with only Agent Orgs.
- Reality check: an evaluator tests an Org with the updated skill before the next app release. Ordinary use; accepted.
- Changed: the design's `K/SKILL.md` row and removal policy; DEC-004's wording. Two half sentences stay in the skill. The one for Orgs hangs on the start's refusal, because a refused start gives no answer to look into.
- Intended behavior changed: `No`; approval of SR-001 stands. Size and risk unchanged.
- Next action: implementation goes on.

### SR-004 — The script prints the Work Journals and the workspace

- Classification: `Refinement`. Trigger: the user looked at the start's answer and asked that the evaluator can inspect the tested agents' Work Journals and workspace. Implementation was paused for it.
- Name: what is printed for a run is called its "run details" (the user, 2027-01-01).
- Added: REQ-011, AC-012, E-21; the field `workspace` of `test-run.json`; what `run`, `say` and `wait` print; the skill's words on it. The start's answer stays as it is: no run exists yet when it is given.
- Intended behavior changed: `Yes`; approved by the user on 2027-01-01. Size and risk unchanged: only the agents repository's script and text.
- Next action: implementation goes on.

### SR-005 — The scan with more tests than a node holds

- Classification: `Design Impact`, found by the implementation engineer: "before the first of them is stopped" can't be met for five or twelve runs per text, with at most 6 instances on a node.
- Reality check: the skill itself asks for that many runs. Accepted.
- Changed: the words for step 5. The scan's behavior was designed for it already: a stopped instance's saved answer gives its markers.
- Intended behavior changed: `No`; approvals stand. Size and risk unchanged.

### SR-006 — Claude proves the ticket, Grok is not required

- Classification: `Requirement Gap`, settled by the user. CR-001 came as a `Design Impact`: the premise E-14 does not hold on Grok.
- Trigger: API-REV-001 (Fail, RT-03) and CRR-001. The user decided on 2027-01-01 that evaluations run on Claude, Codex and Gemini and that a proof on Claude fulfils the ticket; to API/E2E he named Opus 5.6 with high effort (DEC-007).
- Changed: AC-008's runtimes, AC-010's model, the Non-Goals, E-14, FU-004. Design: none beyond its revision number.
- Not changed: the software. The script stays at `cb108ce`, the app at `a0a21bff85`.
- Evidence on the way not taken: a new connection's snapshot names the open call of a real Grok agent and of a Team member, also of the member through `root_kind`/`root_run_id` (own probe, 2027-01-01, removed). Kept here for FU-004's Task.
- Intended behavior changed: `Yes`, narrowed; approved by the user. CR-001 is closed by it.
- Next action: API/E2E finishes the evaluation on Opus 5.6 and its round.

### SR-007 — Why Grok's calls are recorded late

- Classification: evidence-only clarification.
- Trigger: the user asked whether it is Grok's bug or our integration (relayed by `/code_reviewer`).
- Result (`evidence/solution-design/SD-01-grok-start-signal.md`): Grok never reports that a command has started; its `in_progress` carries output. Our shared converter follows the protocol and works with DeepSeek. Our Grok profile can make up for it with a small change, proven with a stand-in.
- Corrected: DeepSeek is not affected; SR-006 and the first FU-004 said it was.
- Changed: DEC-007's sentence on DeepSeek, FU-004. Requirements, design and software unchanged.
- Next action: the fix is its own Task (FU-004); this ticket goes on.

### SR-008 — A call on Grok is recorded when it starts

- Classification: user change to intended behavior.
- Trigger: the user's answer to SR-007, 2027-01-01: "if we can just make up for it, then let's include that in this ticket. How about that? I think it's better, right?"
- Changed: requirements UC-012, REQ-012, AC-013, DEC-008, Non-Goals; design "The Start Of A Call On Grok" with its rows; FU-004 taken in.
- Not changed: REQ-001 to REQ-011, both scripts, the skill (`cb108ce`), the agents repository. Their evidence stays valid; DEC-007 stays: evaluations don't need Grok.
- Approval: the user, for taking it in. The limit to runs without approval by the Solution Designer, user informed.
- Size and risk: Medium / Low, as before.
- Delivery was asked to hold and confirmed: nothing merged or pushed.
- Next action: `/implementation_engineer`.

### SR-009 — One release after the merge

- Classification: the user's release decision, 2027-01-01: "we need to do a new release for this one."
- Changed: requirements "Release" and DEC-009 (a beta), the design's sequence, the handoff. Behavior and software unchanged.
- Next action: `/delivery_engineer` releases after the merge, by `RELEASE.md`.
