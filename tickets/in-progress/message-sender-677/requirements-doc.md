# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-003 (DEC-002 decided by the founder, 2026-11-30: a one-time migration, its backups removed automatically after success)
- Requested by: `/project_task_manager` (merges 674 FU-001 and FU-002; a precondition for a beta that carries 674)
- Approved by: REQ-001…003 and REQ-005 by the Solution Designer within the direction, user informed. **REQ-004 and DEC-002 by the founder** in this conversation (2026-11-30): he asked whether the backups are removed after the migration, then said "if the migration after migration is successful done we should remove the backup automatically by The Script itself", after the one-time migration (option 1) was laid out.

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
| REQ-004 | Runs stored before this change read back the same way: their delegation packets as notices, their peer-owner messages as that owner. **A one-time registered migration** rewrites only stored `user` traces matching the generated headers' full shape. It backs up each file first, checks the rewritten file, then **removes the backup automatically**. A failure restores the file from its backup, and the migration retries at the next start. After it, the runtime has no old-shape rule | Founder (SR-003); DEC-002 |
| REQ-005 | 674's privacy properties and its architecture test stay | Task |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 002 | A real built node, a delegation from a standalone agent and from a Team member (synthetic, scripted runtime): the delegated run's first message is a "New task" notice live, and again after a reload. The model's input is unchanged (fake provider payload). Desktop 1440×900 and phone 390×844 screenshots, with a synthetic person picture set: no picture and no "You" on that row | Built-server E2E; probe |
| AC-002 | 001 | In the same runs, the person's own message shows the picture and "You" | Probe |
| AC-003 | 003 | Two paired nodes: a peer owner's message into a run here shows "Owner of node <name>" and the default icon, live and read back | Built-server E2E (two nodes); probe |
| AC-004 | 004 | A data root with runs stored in the old shapes (fixtures built from the real header builders): after the migration they read back as notices and as a peer owner; other `user` traces are byte-identical; no backup folder remains; a run whose rewrite fails (an injected write error) is restored byte-identical and retried at the next start. The runtime replay has no header recognizer | Migration specs; a startup E2E on a copied fixture data root |
| AC-005 | 005 | 674's PA-E2E-002 and the architecture test pass | Suites |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | How the delegation packet is marked | autobyteus-646 already built the generic "present as notice" (model reads it; memory records a notice from a sender; the producer publishes the notice once it is forwarded). The delegation's own key is read only by the live member adapter, which misses stored runs and standalone streams. **The packet uses `present_as_notice` with a sender `system.task_delegation`**, and the delegation-specific key and its adapter branch go (one mechanism) | Solution Designer | Decided |
| DEC-002 | Runs stored before (AR-001) | Options were laid out to the founder: (a) a one-time registered migration, (b) a recorded exception with a permanent read-time rule, (c) old runs unchanged. **The founder chose (a), with the backups removed automatically by the migration itself after success** (not kept, unlike autobyteus-500). Each file goes: backup → rewrite → verify → delete backup; a failure restores it and retries next start | **The founder** | Decided 2026-11-30 |
| DEC-003 | The peer owner's identity | It is a person, not a notice. **A structured sender on the input and its trace**, `peerOwner: { nodeName }`, carried to the row | Solution Designer | Decided |
