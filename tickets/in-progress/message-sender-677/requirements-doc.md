# Requirements Document

## Document Status

- Status: `Ready for Approval` (REQ-004 and DEC-002 wait for the founder; REQ-001…003 and REQ-005 remain approved within the direction)
- Current solution revision ID: SR-002 (DEC-002 is `Needs user`: how runs stored before read back, ARCH-REV-001 AR-001)
- Requested by: `/project_task_manager` (merges 674 FU-001 and FU-002; a precondition for a beta that carries 674)
- Approved by: Solution Designer within the direction (the Task fixes the outcome); user informed 2026-11-30.

## Scope Guardrail

- **In scope:** who a conversation row says wrote a message, and whose picture it shows, on desktop and phone, live and read back, in agent, Team and Org runs. This covers delegation notices and messages from another node's owner.
- **Out of scope:**
  - the delegation's text itself (the agent still reads the same packet);
  - any picture for another node's person (default icon);
  - any release.
- **Preserved:**
  - the agent receives the same input;
  - 674's privacy (the picture address is never in a request, frame, memory or journal);
  - existing platform notices;
  - stored data is unchanged (no migration).

## Requirements

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-001 | A message row shows the person's picture and "You" **only** for a message the person on this node wrote | Task |
| REQ-002 | A delegation's work packet ("You have a new task from the agent …") renders as a notice row, labelled "New task" (en, zh-CN) with the notice icon, never "You". It does so live and read back, in a standalone delegated run, a Team run and an Org run, on desktop and phone | Task |
| REQ-003 | A message another node's owner posts into a run here renders as that node's owner: the label "Owner of node <name>" (localized) with the default person icon, never this node's picture or "You". Live and read back | Task (674 FU-001) |
| REQ-004 | Runs stored before this change read back the same way: their delegation packets as notices, their peer-owner messages as that owner. No stored data changes | Task ("read back"); DEC-002 |
| REQ-005 | 674's privacy properties and its architecture test stay | Task |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 002 | A real built node, a delegation from a standalone agent and from a Team member (synthetic, scripted runtime): the delegated run's first message is a "New task" notice live, and again after a reload. The model's input is unchanged (fake provider payload). Desktop 1440×900 and phone 390×844 screenshots, with a synthetic person picture set: no picture and no "You" on that row | Built-server E2E; probe |
| AC-002 | 001 | In the same runs, the person's own message shows the picture and "You" | Probe |
| AC-003 | 003 | Two paired nodes: a peer owner's message into a run here shows "Owner of node <name>" and the default icon, live and read back | Built-server E2E (two nodes); probe |
| AC-004 | 004 | A run stored with the old shapes (a fixture of `user` traces carrying the task header and the peer heading) reads back as a notice and as a peer owner | Server spec |
| AC-005 | 005 | 674's PA-E2E-002 and the architecture test pass | Suites |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | How the delegation packet is marked | autobyteus-646 already built the generic "present as notice" (model reads it; memory records a notice from a sender; the producer publishes the notice once it is forwarded). The delegation's own key is read only by the live member adapter, which misses stored runs and standalone streams. **The packet uses `present_as_notice` with a sender `system.task_delegation`**, and the delegation-specific key and its adapter branch go (one mechanism) | Solution Designer | Decided |
| DEC-002 | Runs stored before (SR-002, AR-001) | The read-time rule of SR-001 is a permanent old-shape decoder, which the data migration guideline forbids (§3, §4). Options: (a) a registered, sealed migration per the guideline's checklist: it rewrites only stored `user` traces that match the generated headers' full shape (task packet → a `system_task_notification` trace from `system.task_delegation`; peer heading → the same trace plus `peerOwnerNode`), and after it the runtime has no rule; (b) a recorded exception that keeps a read-time rule; (c) narrow REQ-004 so old runs keep their rows as they are (with 674, the founder's picture on every old delegated run's first message). **Recommendation: (a)**, with a per-file backup of each rewritten trace file as in autobyteus-500 (the founder's rule there for rewriting run history) | **Needs user** | Asked 2026-11-30 |
| DEC-003 | The peer owner's identity | It is a person, not a notice. **A structured sender on the input and its trace**, `peerOwner: { nodeName }`, carried to the row | Solution Designer | Decided |
