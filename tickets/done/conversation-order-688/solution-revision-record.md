# Solution Revision Record — autobyteus-688

## Revision Index

| SR | Date | Kind | Summary |
| --- | --- | --- | --- |
| SR-001 | 2026-12-01 | Evidence | (1) answered COVERED with a reproduction; (2) `assessment.md` with options A, B, C |
| SR-002 | 2026-12-01 | Requirements + design (A complete, B contract) | The founder chose A and B; requirements approved within his direction; Part A designed and routed; B's contract put to him |
| SR-003 | 2026-12-01 | Design (B complete) | The founder approved the direction ("automatically approved ... the ownership is extremely important"); B's full design with an ownership map; DEC-004 decided without his data; DEC-005 (A-2); DEC-006 |

## Revision Entries

### SR-001 — Question (1) and the assessment

- Trigger: Task autobyteus-688 (the founder's screenshots; "could it be that we over-complicated things?").
- Result:
  - (1) COVERED by autobyteus-681. `handOverReadingMemberLoad.spec.ts` fails on `v1.5.15-beta.5` and passes on personal.
  - (2) `assessment.md`.
- Approval impact: none (evidence). Routing: answered to the PM and the founder.

### SR-002 — A and B

- Trigger: the founder's decision (via the PM; the Task's comment of 2026-12-01). His words in this conversation: "the UI highly reflects what the data is" and "Go for with a much cleaner design and much simpler design."
- Prior status: SR-001 (assessment). Current status: requirements Approved (Solution Designer, within the direction; the founder told in the conversation 2026-12-01). Part A design complete. Part B contract awaiting the founder.
- Affected: UC-1 to UC-6; REQ-A1 to A4; REQ-B1 to B3; DEC-001 to DEC-004 (DEC-004 `Needs user`).
- Evidence corrections:
  - The stored Activity shares the stored conversation's window. The differing window is the browser's own Activity list; `assessment.md` row S3 was corrected.
  - Earlier pages are a third builder.
  - A user's own message has no event.
- Design impact: Part A routed to implementation (Medium, Low). Part B: data contract C-1 to C-7 sent to the founder; the rest of B's design follows his answer.
- Remaining gaps: U-1 (turn sizes; DEC-004), U-2 (root views' needs), U-3 (replay prototype).

### SR-003 — Part B design complete

- Trigger: the founder, 2026-12-01: "as long as you are following the design principle and make our architecture better, then it's automatically approved, right? that the ownership is extremely important".
- Changes:
  - design-spec.md Part B is complete: ownership map; contract C-1 to C-7, refined (member identity by root; no commands on a member's stream; the root streams drop members' conversation frames; the recorder unchanged); walks; spines; removal plan; four steps with sizes and risks; what stays unsolved.
  - requirements-doc.md: DEC-004 decided (no reading of his data); DEC-005 (A-2, asked by implementation); DEC-006 (earlier history in the one conversation).
- Validation deviation: the prototype is Step 1's gate, because of machine load (the PM's request, 2026-12-01).
- Classification: B Large, High; after the founder's approval, independent architecture review.
- Status: B awaiting the founder's approval of the completed design. A in implementation.

- 2026-12-01, within SR-003: DEC-007, an evidence decision for MSP-688-1 (no runtime switch on the phone case; the switch proven at the integration layer). No requirement or design change.
- 2026-12-01, SR-004 (requirements, within the direction): A-1 found F-1, F-2 and F-3. F-1 is added to A as REQ-A5 and AC-A5 (a one-word writer fix; the founder's one-ticket rule). F-2 and F-3 are recorded as B evidence. DEC-008: `it.fails` for B-owned defects. A stays Medium, Low.
- 2026-12-01, SR-005 (design refinement of B, before the founder's approval): A-1 F-4. Every input entering a turn is one event with its turn (`INTER_AGENT_MESSAGE` gains `turn_id`, published at `forwarded`). Every turn-scoped row frame carries its turn. B Step 1 widened accordingly.
- 2026-12-01, SR-006: the founder approved Part B (his standing approval of a principled design, and "Did you do refactoring or no" on the completed design). B is classified Architecture Design Complete, Large, High, and routed to architecture review. Handoff: `handoff-part-b.md`.
- 2026-12-01, SR-007 (contract validation, executed):
  - The founder stopped the implementation engineer and the architecture review, and asked for validation by use case and spine. A prototype was run (design-spec.md "Data Contract Validation"; `evidence/contract-prototype/`): 21 checks over 5 synthesized histories, all equal except F-5.
  - Contract refined: V-1 (history makes run events; one mapper), V-2 (an agent's message in its turn), V-3 (one envelope reader on the node).
  - Gap V-4/F-5: a denied tool reads back as an error, today too.
  - Open: native writer, system instructions, media, a stopped awaiting-approval call, the real `USER_MESSAGE`, C-5.
  - Status: B awaiting the founder after validation; review and implementation stopped.
- 2026-12-01, SR-008 (contract validation, second round):
  - Checked equal: the native writer through `MemoryManager`; the C-5 whole-turn window on the long histories; H-edge with an undecided call.
  - V-6 accepted: a call with no stored result exists only after a crash; it is shown as stored, as today.
  - Follow-up FU-001: the `test:native-input-history` layer has been broken since autobyteus-461.
  - Route: Part B to architecture review (`handoff-part-b.md`, refreshed).
- 2026-12-01, SR-009 (design revision for ARCH-REV-001, Fail, Design Impact). Requirements are unchanged apart from two decisions within the direction (DEC-006 amended; DEC-009 added).
  - AR-001: C-3 is rewritten. The input row is published by a pipeline step at the claimed input's canonical `TURN_STARTED` (append: at the claim). The preface moves after it. An input with no turn has no row. The recorder writes the user trace from the row event. Per-runtime walks, plus an order gate in Step 1. investigation-notes.md corrected.
  - AR-002: one pure fold (`foldAgentFrames`) for snapshots and pages; live-only effects in `applyLiveAgentFrame` on numbered frames only; the harness uses the real run-list store.
  - AR-003: the C-6 per-frame reader table; new C-8, a node-owned `last_activity_at` on `/ws/run-status`; `MEMBER_INPUT_MESSAGE` kept for send settlement only; DEC-009.
  - AR-004: the trim and in-band-snapshot rules, with three specs.
  - AR-005: `memberLoader` removed entirely; the file-change read at the member's open.
  - S-1: the location by `findAgent`.
  - Route: back to architecture review.
- 2026-12-01, SR-010 (design revision for ARCH-REV-002, Fail, Design Impact; requirements unchanged):
  - AR-006: C-3 gets an input-kind table (person, person with preface, notice-only, present-as-notice, an agent's message). The two facts of `INTER_AGENT_MESSAGE` are split: delivery becomes `AGENT_MESSAGE_DELIVERED` (router and standalone root delivery switch; the native converter's mapping stops), and `TEAM_COMMUNICATION_MESSAGE` is derived from it at delivery. The row is the step's `INTER_AGENT_MESSAGE`. The order gate covers every kind.
  - AR-007: every handler is assigned to fold or live-only.
  - Route: back to architecture review.
- 2026-12-01, ARCH-REV-003: **Pass** (about 9). N-1 (the native `team_run_id` case is empty; dead path FU-002) and N-2 (an Org or collaboration case in the order gate) are folded into design-spec.md C-3. The reviewer sent the implementation handoff to the implementation engineer, which is paused until the founder's go.
- 2026-12-01, SR-011: the founder lifted the stop ("Of course it should be implemented"). The implementation engineer goes on with Part A first, then Part B steps 1 to 4. No release (the PM releases beta.7 without A).
- 2026-12-01, within SR-011: DEC-010 amends DEC-007 (MSP-688-1 uses `AGENT_TOOL_STEPS`). No requirement or design change.
- 2026-12-01, SR-012: Part A Delivery Completed and verified by the Solution Designer. `4b36098b6c` is a `--no-ff` merge of `a337db18e7` and the verified tip `6b78e20574`, with no content difference. `fd23fe4326` (the record) is the tip of `origin/personal`; the regression spec and the invariant test are on `personal`; `release-deployment-report.md` and `handoff-summary.md` are present. The ticket continues with Part B; nothing more goes into `personal` until the PM says beta.7 is out.
- 2026-12-01, SR-013: Step 1's writer gate is clarified as each runtime's real converter through the default pipeline into its writer, for every runtime with a recorded fixture, plus native. Runtimes without one are named as not covered. Asked by implementation.
- 2026-12-01, SR-014: Step 1's writer gate stopped on Claude's tool card kind (live `tool_call`, history `terminal_command`; Codex equal). DEC-011: the card kind has one owner, the web's rule from the tool's name and arguments, which also applies to a runtime's generic `tool_call` segment. C-2 is noted. The gate resumes.
- 2026-12-01, SR-015: Step 1's order gate stopped on AR-006a's premise. The message lists come from `RunMessagesFeed` at commit, and the processor and run event `TEAM_COMMUNICATION_MESSAGE` are dead (verified at HEAD). DEC-012: no delivery run event; the dead processor and run event removed; C-3 and the gate item revised. Also accepted: `recorded_content` on the internal run event, and `AGENT_STATUS` between `TURN_STARTED` and the row. Step 1 status: writer gate 11/11 equal (DeepSeek not covered: no tool fixture); 32 contract checks equal on production `historyFrames`; V-4/F-5 fixed; DEC-011 done.
- 2026-12-01, SR-016: Step 1's order gate found that a peer-node agent's row showed its envelope (the reader did not know CM-11's node form). DEC-013: the envelope's reader moves next to its writer, learns every form, and gets a round-trip spec; the journal's rendering of peer-node messages is corrected as a result. Gate otherwise green: every C-3 kind under three turn-start timings (IMP-07); the harness 69/69 (IMP-08).
- 2026-12-02, SR-017: Step 4 asked about the projection queries' e2e readers (about 90 files). DEC-014: remove the queries as designed; `agentRunHistoryPage` with optional `before` is the one read; implementation rewrites the shared helpers and its own tests; API/E2E rewrites the suite files within this ticket. Steps 1 to 3 are committed (3c = `809acffadb`).
- 2026-12-02, SR-018: DEC-015. C-4 reads before a named turn, so there is no gap after a live trim. DEC-014 (asked again) stands.
- 2026-12-02, SR-019: API/E2E round 1 asked two things. DEC-016: a member open fails as a selection before its first snapshot, and reconnects after it. DEC-017 (evidence decision): one live suite per runtime family after the F-API fixes.
- 2026-12-02, SR-020: code review CRR-003 F-API-5 (Design Impact). DEC-018: a member's failed-start card is relayed by its own stream while no `AgentRun` is bound, live only; the C-6 table and the unsolved list are corrected. A narrow revision of a Large/High package, so it goes to the architecture reviewer for a check. F-API-2 to -4 are implementation Local Fixes (code reviewer to implementation).
- 2026-12-02, ARCH-REV-004: Pass (narrow). N-3 (relay exactly the `readiness_failure` `ERROR`, unnumbered; specs per root kind) and N-4 (a later successful start's snapshot drops the card; added to the unsolved list) folded in.
- 2026-12-02, CRR-005: DEC-016 is added to design-spec.md "A member's open", so the design and the requirements agree (F-API-6). F-API-6 and -7 are implementation Local Fixes.
- 2026-12-02, DEC-019: the PM, with the founder's delegated decision, holds Part B's merge until the stable v1.5.15 is out (about Dec 7). Build and test go on. FU-003 is autobyteus-696.
- 2026-12-02, DEC-017 corrected: the live AGY proof is `agy-background-task-live`; the delegated gate cannot pass (FU-004, autobyteus-701). The delegated copy's live case is not covered. FU-004 was sent at once.
- 2026-12-02, DEC-020 (evidence decision): DEC-009 is proven by its spec; the rendered or real browser-bridge check is accepted as untested.
- 2026-12-03, delivery reports Part B verified and ready, held by DEC-019 (delivery worktree `conversation-order-688-delivery`, `05e5595ff0`). DEC-021 accepts `native-video-node` as untested. AC-B3: the audit went to the PM in the SD's status message of 2026-12-01. Follow-ups: FU-003 closed by autobyteus-696; FU-004 passes in 701's gate; FU-005 passes after 707; FU-006 is autobyteus-711, open.
- 2026-12-03, DEC-022: the founder lifts the hold ("Continue we have already published the beta finish the ticket"). Delivery merges Part B now. No release.
