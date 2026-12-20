# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-882 | N/A | N/A | Approved | UC-001 to 010, REQ-001 to 006, AC-001 to 010 | Requirements baseline |
| SR-002 | Design | SR-001 approved | N/A | N/A | Ready | The same | Design complete, Medium / Low |
| SR-003 | Requirements | User's answer, 2026-12-20 | N/A | Approved | Approved | UC-001, 002, 010, 011; REQ-002, 004, 007; AC-001, 002, 009 to 014; DEC-003, 005 to 007 | A button switches the channel |
| SR-004 | Design | SR-003 approved; Implementation Engineer's routing question | N/A | Ready | Ready | The same | The switch reuses the update path, Medium / Low |
| SR-005 | Requirements | User, 2026-12-20 | N/A | Approved | Approved | UC-012, REQ-008, AC-015, AC-016, DEC-008 | Release a new beta and check it |
| SR-006 | Requirements | Release smoke check; user, 2026-12-20 | release smoke, Grok rows | Approved | Approved | UC-013 to 024, REQ-008 to 017, AC-017 to 031, DEC-009 to 013 | Grok 2.x agent runs in this ticket, and real-Grok tests before the merge |
| SR-007 | Design | SR-006 approved | N/A | Ready (SR-004, built) | Ready | The same | Second part's design, Medium / High |
| SR-008 | Requirements | User's question about the official SDK; ARCH-REV-001 | AR-001 to 005 | Approved | Approved | UC-022; REQ-010, 013, 017; AC-021, 024, 031; DEC-013 to 015 | Stay on ACP; model change on stopped runs; oldest Grok 1.0.48 |
| SR-009 | Design | SR-008, ARCH-REV-001 | AR-001 to 005 | Ready (SR-007, failed review) | Ready | UC-015 to 019, 022 | All five findings resolved, Medium / High |
| SR-010 | Requirements | ARCH-REV-002; user confirms ACP | AR-006 | Approved | Approved | REQ-017, AC-031, DEC-014 | The effort of a run that names none |
| SR-011 | Design | SR-010, ARCH-REV-002 | AR-006, 007 | Ready (SR-009, failed review) | Ready | UC-013 to 016 | One effort rule, Medium / High |
| SR-012 | Evidence | CRR-001 | CR-001 | Approved, Ready | Approved, Ready | REQ-008 | The release hold covers every release from `personal` |
| SR-013 | Evidence decision | API/E2E request after CRR-003 | - | Approved, Ready | Approved, Ready | AC-025, AC-030 | DEC-016: signed-in proof at the release check; plan limits unverified. DEC-017: how long 1.x is supported |
| SR-014 | Design | User's yes to DEC-013 | - | Approved, Ready | Approved, Ready | REQ-014, AC-025 | The plan's usage limits on Grok 2.x, from a real answer |
| SR-015 | Design | CRR-004, APIF-001 | CR-004 | Approved, Ready | Approved, Ready | UC-018, AC-022 | Turns Grok starts itself on 2.x: one name per prompt, the note, Stop |
| SR-016 | Design | ARCH-REV-005 | AR-009 | Ready (SR-015, failed review) | Ready | UC-018 | The same for every kind of such turn, goals included; what a note shows |
| SR-017 | Requirements, Design | ARCH-REV-006; user's hint at Claude | AR-010 | Ready (SR-016, failed review) | Approved, Ready | UC-018, AC-022, DEC-018 | A message joins the turn Grok started itself |
| SR-018 | Evidence decision | CRR-007 | APIF-002, CR-006 | Approved, Ready | Approved, Ready | AC-017, AC-024; U-4, U-6 | Correct the signed-in check, then one more turn, allowed by the user |
| SR-019 | Evidence decision | Delivery's question after CRR-008 | - | Approved, Ready | Approved, Ready | AC-030; U-3, U-4, U-6 | The signed-in check runs once more at the release; all three unknowns are closed |
| SR-020 | Evidence decision | DR-003 | - | Approved, Ready | Approved, Ready | AC-030 | Repeat the release check after a network outage |

## Revision Entries

### SR-001 — Name the channel, show the newer one

- Classification: `Initial Baseline`
- Trigger: Task autobyteus-882 and the investigation of 2026-12-20
- Prior status: N/A; current: requirements `Approved`, design not started
- Why: the status was right per channel but did not say so
- Canonical sections changed: all of `requirements-doc.md` and `investigation-notes.md`
- Intended behavior changed: `Yes`
- Approval: the Solution Designer within the direction; the Task was read again first; the user was informed on 2026-12-20
- Remaining gaps: none that block; FU-001, FU-002 recorded
- Next action: design

### SR-002 — One answer carries version, channel and newer channel

- Classification: `Refinement` (design)
- Trigger: SR-001 approved
- Prior status: design N/A; current: design `Ready`
- Canonical sections changed: `design-spec.md`; architecture findings added to the notes
- Intended behavior changed: `No`
- Task size / risk: `Medium` / `Low`
- Handoff: see `handoff.md`
- Remaining gaps: live runs on Grok 2.x stay untested (FU-002)
- Next action: implementation

### SR-003 — One click instead of the terminal

- Classification: `Requirement Gap` (user change to intended behavior)
- Trigger: the user's conversation, 2026-12-20, while SR-002 was built and API/E2E had started
- Prior status: requirements `Approved` (SR-001); current: `Approved` (SR-003)
- Canonical sections changed: use cases, scope, REQ-002, REQ-004, REQ-007 (new), AC-011 to 014 (new), texts, decisions
- Intended behavior changed: `Yes`: AutoByteus runs the vendor's switch command when the user presses the button. Before,
  it only showed the command
- Approval: the user, quoted in the requirements' Document Status
- Affected basis: design SR-002 and API/E2E's unfinished run on it. The channel reading and the status text stay valid
- Next action: design

### SR-004 — The switch reuses the update path

- Classification: `Refinement` (design)
- Trigger: SR-003
- Prior status: design `Ready` (SR-002); current: `Ready`
- Canonical sections changed: `design-spec.md`, with the delta from SR-002
- Intended behavior changed: `No`
- Task size / risk: `Medium` / `Low`, re-judged because SR-002 named a switching command as an escalation trigger
- Evidence decision: API/E2E asked for substitutes because the machine was overloaded. None accepted: the heavy checks run
  once, on this revision, when the load allows
- Remaining gaps: a successful switch with a real account stays untested (FU-002)
- Next action: implementation

### SR-005 — Release a new beta and check it

- Classification: `Requirement Gap` (user addition)
- Trigger: the user, 2026-12-20: "please write in the requirements that we need to release a new beta for this and check it."
- Prior and current status: requirements `Approved`; design `Ready`, unchanged
- Intended behavior changed: `No` for the software. The Task's "no release" is replaced by one approved beta
- Approval: the user, quoted in the requirements' Document Status
- Downstream impact: delivery only. Implementation and API/E2E go on with SR-004

### SR-006 — Grok 2.x agents must run, and testing must prove it

- Classification: `Requirement Gap` (scope increase by the user)
- Trigger: the release smoke check of the merged first part: all three Grok rows failed on the founder's Grok 2.0.25 with
  `ACP_MCP_SERVER_NOT_READY`. The delivery engineer held the beta
- Prior and current status: requirements `Approved`
- Canonical sections changed: second part added to problem, use cases, scope, requirements, criteria, contracts, decisions; notes
- Intended behavior changed: `Yes`
- Approval: the user, 2026-12-20, quoted in the requirements' Document Status. The Task was read again: same direction
- My mistake, corrected: live runs on 2.x were out of scope (FU-002) although the button moves users to 2.x. REQ-015 and the rule in
  `TESTING.md` prevent a repeat; `docs/design-cases.md` Case 61
- Downstream impact: the beta waits (REQ-008). The first part stays as merged
- Open: DEC-013, the user's word for one signed-in check. Nothing else waits for it

### SR-007 — Ready when our own tool server was asked

- Classification: `Refinement` (design)
- Trigger: SR-006
- Prior status: design `Ready` (SR-004, first part, built and merged); current: `Ready` for the second part
- Canonical sections changed: `design-spec.md`, rewritten for the second part; the first part's text stays in git at `d82f742a4e`
- Intended behavior changed: `No`
- Task size / risk: `Medium` / `High`; independent review applies
- Remaining gaps: the signed-in plan answer for usage limits (U-3)
- Next action: architecture review

### SR-008 — The official SDK tried: stay on ACP

- Classification: `Refinement` (requirements), from a user question and an architecture review
- Trigger: the user, 2026-12-20: "do the experiments now and then just check whether it's much easier to integrate. If it's much easier to
  integrate, we do refactoring in these tickets"; and ARCH-REV-001
- Prior and current status: requirements `Approved`
- Canonical sections changed: REQ-010, REQ-017, UC-022, AC-021, AC-024, AC-031, DEC-013 (what the signed-in check proves), DEC-014 and
  DEC-015 (new), FU-005; notes "The Official SDK"
- Intended behavior changed: `Yes`, small: a stopped run continues with the model the user chose for it; a model Grok does not offer fails
  with Grok's message; Grok 1.0.41 to 1.0.47 count as too old
- Approval: the Solution Designer, within the direction; user informed in the conversation on 2026-12-20
- Corrected: my first answer to the user said the SDK can't ask for approvals. The public docs say so; the package can
- Open: DEC-013, the user's word for one signed-in check

### SR-009 — Design after ARCH-REV-001

- Classification: `Design Impact`
- Trigger: `design-review-report.md`, round 1, Fail
- Prior status: design `Ready` (SR-007); current: `Ready`
- Intended behavior changed: `No` beyond SR-008
- Task size / risk: `Medium` / `High`, unchanged; four app files joined

| Finding | Resolution | Where in `design-spec.md` |
| --- | --- | --- |
| AR-001 | A decision per reader; one predicate for a turn whose calls are not counted; the page uses the server's `NO_USAGE` | Data Contract, "What the readers do with a turn record" |
| AR-002 | Model and effort both by session option, at every open; `--model` goes. The proposed fix alone would have lost the instructions on 1.0.41 and 1.0.44 (found while checking it), so the minimum is 1.0.48 | Data Contract, "Model and effort"; Removal Plan |
| AR-003 | Option (b): the claim is corrected, the first signed-in run compares, a difference returns to design | Data Contract rules; Testing |
| AR-004 | Both arguments leave the help check, the fakes and the documented launch line | Removal Plan, File Mapping |
| AR-005 | An early end keeps its own text; REQ-010 says so | DS-001; REQ-010 |
| Residual: when the 15 s start; 2.x's background service | Worded exactly; AC-021 looks for the service too | Data Contract; AC-021 |

- Next action: architecture review, round 2

### SR-010 — A run without an effort uses its model's default

- Classification: `Refinement` (requirements)
- Trigger: ARCH-REV-002 AR-006; the user, 2026-12-20: "let's keep the ACP solution right?"
- Prior and current status: requirements `Approved`
- Canonical sections changed: REQ-017, AC-031, DEC-014 (confirmed by the user)
- Intended behavior changed: `No`: the app already shows this default; now it is also what Grok uses
- Approval: the Solution Designer, within the direction

### SR-011 — Design after ARCH-REV-002

- Classification: `Design Impact`
- Trigger: `design-review-report.md`, round 2, Fail
- Prior status: design `Ready` (SR-009); current: `Ready`
- Task size / risk: `Medium` / `High`, unchanged

| Finding | Resolution | Where in `design-spec.md` |
| --- | --- | --- |
| AR-006 | One rule for new and restored runs: the named effort if the model offers it, otherwise the model's default, always sent. The profile gets the open's whole answer, where Grok names the defaults. `onlyIfOffered` and carrying options from set to set are gone, so the shared session changes less than in SR-009 | Data Contract, "Model and effort" |
| AR-007 | The two E2E tests and the replaying fake are named, with what they read instead | Change Scope; Testing, "The fakes" |

- A new session without an effort is not left alone: one rule is simpler, and the app shows that default for it too
- Next action: architecture review, round 3

### SR-012 — The hold covers every release from `personal`

- Classification: evidence-only clarification
- Trigger: `code-review-report.md`, CRR-001 CR-001 (part one lets a user switch to a Grok no agent can start on), which asks to confirm it
- Confirmed: REQ-008 already says "nothing is released from `personal`" until both parts are merged and validated. That means every beta
  and stable release, of any ticket, because the Switch button is on `personal` since `346594bde1`. Source: the founder's decision in the Task
- Checked on 2026-12-20: no tag contains `346594bde1`; the newest release, `v1.5.20-beta.3`, is older. The Project Task Manager was asked
  to hold other Tasks' releases too
- Intended behavior, requirements and design changed: `No`. CR-001 closes with the second part
- Next action: none; implementation goes on with SR-011

### SR-013 — What proves the signed-in behavior of Grok 2.x

- Classification: `Evidence Decision`
- Trigger: API/E2E's request after CRR-003 (AC-025, U-4, U-6); the user has not answered DEC-013, and no answer is no permission
- Decided (DEC-016): the instructions, the tool call and the token total are proven by the signed-in turn of the release smoke check,
  before any tag. The plan's limits stay unverified and are reported so. Validation and merge do not wait
- Also recorded: DEC-017, the user's answer on how long Grok 1.x is supported
- Intended behavior, requirements and design changed: `No`. Review not repeated
- Open for the user: permission to read the plan's limits once, or the beta without them
- Next action: API/E2E finishes its checks; Delivery runs the signed-in turn before the tag

### SR-014 — The plan's usage limits on Grok 2.x

- Classification: design completed with evidence. Intended behavior unchanged: REQ-014 and AC-025 already ask for it. Size and risk unchanged
- Trigger: the user, 2026-12-20: "Of course, go ahead. […] You don't even have to ask me." (DEC-013)
- Evidence: two reads from the signed-in 2.0.25, 0 tokens, nothing changed; `usage-limits-signed-in-2x.txt`
- Design changed, only the reading of `planUsage`: the name follows the period ("Weekly" or "Monthly"; the reviewed design said "Billing period"),
  the reset time is in milliseconds, an incomplete answer is unreadable, and a used-up plan counts as exhausted also with pay-as-you-go
- Requirements: DEC-013 answered, DEC-016 replaced. FU-006 withdrawn
- Open: that `usedPercent` runs to 100 (U-3); U-4 and U-6 with the signed-in turn
- Review impact: this difference only. Next action: architecture review, then implementation of the parser; API/E2E runs the signed-in turn

### SR-015 — Turns Grok starts itself, on Grok 2.x

- Classification: `Design Impact`, accepted. The design called the prompt signals "proven on 2.x". They were not: my recording had replaced every ID by `<id>`
- Trigger: `code-review-report.md`, CRR-004, CR-004 (High); API/E2E APIF-001
- Evidence: eleven cases on the real 2.0.25 and eight on 1.0.116, no account: `self-started-turns-1x.txt`, `self-started-turns-2x.txt`

| Question of CR-004 | Decision |
| --- | --- |
| How the two names match | The Grok profile gives a prompt one identity, the shared uuid. The session's equality check stays |
| How the note reaches the turn | The frame carries the prompt's own name (`_meta.promptId`). A profile hook turns only frames of Grok's own prompts into the new effect `prompt_notice` |
| A command that ends during the user's turn | On 2.x nothing comes before that turn's response; Grok's turn opens 35-55 ms later, so nothing is held back |
| Two commands that end close together | Two prompts, one after the other, each with its own uuid |

- Found with it: a message that waits is sent into that gap, so its turn also holds Grok's reaction, and Stop ended only the reaction. Solved here, because on 2.x
  this happens regularly
- Design sections: Change Scope, Data Contract, its validation, DS-005, Interface Boundaries, Target File Mapping, Testing, Design Walk, Guidance
- Requirements: intended behavior unchanged (REQ-012). AC-022 names the note, the end and the waiting message. Approved by the Solution Designer within the direction
- Size and risk unchanged: `Medium` / `High`. Architecture review again, for this difference
- Lesson recorded: `docs/design-cases.md`, Case 21

### SR-016 — Every turn Grok starts itself, not only those after a background command

- Classification: `Design Impact`, accepted. SR-015 listed the name forms I had seen, all from background commands
- Trigger: `design-review-report.md`, ARCH-REV-005, AR-009 (High)
- Evidence: six more cases on 2.0.25, three on 1.0.116, no account: the same two files

| Question of AR-009 | Decision |
| --- | --- |
| A rule without a list | Identity: the uuid the name ends with, otherwise the whole name. Grok's own: the name is not exactly a bare uuid. Holds for every name in our and the reviewer's recordings, on both versions |
| A goal in the walk, the tests and the real-Grok suite | Added: note, end, next message, Stop, Stop with a waiting message, an empty turn |
| What a goal's note shows | `Continuing the goal: <objective>`. Grok's text is 4 kB of instructions to its model |
| `/loop` on 2.x | A background command whose output is watched. Its names fit. Its note shows the title, as Grok itself does |

- One difference to the proposed rule: "something stands before the uuid" is now "not exactly a bare uuid". The same for every recorded name, but a future name without any uuid then still counts as Grok's own and not as the client's
- Unchanged from SR-015: the two effects, the hook, which prompt an input turn follows, the repeated `session/cancel`. Goals need all of them
- Design sections: Data Contract, Target File Mapping, Testing, Design Walk, Guidance
- Requirements unchanged: REQ-012 already says "turns Grok starts itself". No approval needed
- Size and risk unchanged: `Medium` / `High`. Architecture review again, for this difference
- Lesson recorded: `docs/design-cases.md`, Case 21

### SR-017 — A message joins the turn Grok started itself

- Classification: `Design Impact`, accepted, with a small change of intended behavior (DEC-018). My probe sent its message directly to Grok; AutoByteus holds it first
- Trigger: `design-review-report.md`, ARCH-REV-006, AR-010 (High). The user pointed at Claude's self-started turns the same day; the solution is Claude's rule
- Evidence: a prototype through the real server, real 1.0.116 and 2.0.25, no account: `evidence/grok-2-agent-runs/join-own-turn.txt`

| Question of AR-010 | Decision |
| --- | --- |
| How a message surely gets in | It is sent during Grok's own turn; Grok queues it and runs it next. 0 of 36 overtaken, before 10 of 17 |
| Who decides | The ACP backend says it takes a message while the agent's own turn runs; `AgentRun` claims it by the existing `append_to_active_turn`, unchanged; the session sends it |
| How one turn ends and the other opens | There is no second turn: the message joins the running one, which ends when every message is answered and no prompt of Grok's runs in it |
| Stop | Ends the whole turn with its messages, as with Claude and Codex; `session/cancel` repeated for each prompt |
| DeepSeek Harness | Unchanged: it has no turns of its own |

- Why not a hand-over into a turn for the message, as suggested: it needs a new kind of dispatch and turn change in `AgentRun`. Joining exists, is what three other runtimes do, and one rule replaces two
- Requirements: AC-022 and DEC-018. Approved by the Solution Designer within REQ-012, user informed. It replaces autobyteus-695's rule for Grok that such a message waits
- Design sections: Intended Change, Data Contract with its validation, DS-006, Ownership, Reuse, Overlap, Interfaces, File Mapping, Removal, Testing, Design Walk, Guidance
- Also corrected: the misplaced evidence cell in the investigation notes
- Size and risk unchanged: `Medium` / `High`. Architecture review again, for this difference

### SR-018 — The signed-in check on Grok 2.x has to say what failed

- Classification: `Evidence Decision` (DEC-019). Requirements' behavior and design unchanged
- Trigger: `code-review-report.md`, CRR-007: APIF-002 (cause unclear), CR-006 (Medium)
- Decided now: the corrected check, proven without an account. One more signed-in turn: the user's yes came on 2026-12-20 ("Don't ask me anymore you can run")
- Correction: DEC-013 recorded the user's yes as covering a signed-in turn. He had been asked only about reading the limits. The turn of API-15c ran on that wrong record; told to the user
- Still open after it: U-3, the scale of `usedPercent`, after the release smoke check and before the tag (DEC-016). Delivery requires marker, tool and token total at every release (REQ-016)

### SR-019 — The signed-in check at the release

- Classification: `Evidence Decision` (DEC-020). Requirements' behavior and design unchanged
- Trigger: Delivery asks whether DEC-019 covers AC-030 and how the plan's headroom is checked
- API-15e proved on the signed-in 2.0.25: the instructions arrive (U-6), the recorded total is right (U-4), `usedPercent` runs from 0 to 100 (U-3). CRR-008 passed
- Decision: one run on the commit to tag, with the limits read before and after. The project has no command for that; the ticket's probe `usage-limits-signed-in.mjs` is it

### SR-020 — Repeat the release check after a network outage

- Classification: `Evidence Decision` (DEC-021). Requirements' behavior and design unchanged; no product failure
- Trigger: `release-deployment-report.md`, DR-003. The installers, GitHub and npm answered again when this was decided
