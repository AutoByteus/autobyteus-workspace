# Handoff — autobyteus-789 to architecture review

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-12
- Classification: **Architecture Design Complete**, task_size `Large`, architectural_risk `High` (rationale: `design-spec.md` "Task Size And Architectural Risk")
- Your Pass counts as the founder's design approval (his standing rule).

## Where things are

- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/`
- AutoByteus worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar`, branch `codex/autobyteus-789-lead-radar-chat-order-phone`, base `origin/personal` `a8d348cd22`. Nothing is committed; the tree holds only the ticket folder. Dependencies are installed and the build output was removed.
- Lead Radar clone: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app`, branch `codex/autobyteus-789-chat-order-phone` from `main` `bbf2ced` (v1.1.0), unchanged.
- Approved UI specs (normative):
  - Lead Radar: `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md`;
  - AutoByteus phone Configure: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md`.

## Documents attached

- `requirements-doc.md`: Approved at SR-003 (DEC-012 revised: no "New"/"Rewritten" marks).
- `investigation-notes.md`.
- `solution-revision-record.md`: SR-001..SR-004.
- `design-spec.md`: this round's subject.
- `mock-consistency-check.md`: the founder's delegated mock approval, item 4 revised.
- `evidence/prototype/result.md`: the rule-13 prototype, which passed and changed one contract detail.
- `follow-ups.md`: FU-001..FU-003.

## What to review

1. **Framework contract (design-spec "Data Contract" A–D):**
   - tool activity events;
   - the page conversation read;
   - explicit `reopen` / `release` / page `interrupt`;
   - the per-binding queue;
   - the `agent-chat` panel entry;
   - frontend SDK contract 6 → 7 (clean cut, rule 9).
2. **The binding lifecycle extension.** TERMINATED → ATTACHED via the existing observer path, with no new status. Release ends only an idle run.
3. **Lead Radar contract (E–G):**
   - migration 002 (`target` → `request`, `chat_work_since`);
   - the `canWork` gate;
   - `submit_leads` add semantics plus `rank_leads` and `rewrite_drafts`;
   - order by the agent's position;
   - Tavily dates and time window;
   - release at turn end (fixes the queued-message case, UC-008).
4. **Phone Configure:** component mapping per the approved spec.
5. **Release order (R-001):** Lead Radar's merge waits for published SDK packages. Every publication or release waits for the founder's word.

## Constraints that bind every later stage

- DESIGN.md and TESTING.md apply:
  - isolated nodes and test data only;
  - keys only from the test vault, never from files or the environment, and nothing printed.
- Machine load: one heavy run at a time, none above load 20, no wait loops.
- Do not touch the founder's running node or installed copy.
- No release or publication without the founder's word.
- One ticket, one team: follow-ups go in `follow-ups.md`; create no tickets.
