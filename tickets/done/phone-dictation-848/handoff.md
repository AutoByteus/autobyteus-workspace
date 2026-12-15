# Handoff — autobyteus-848: Architecture Design Complete (independent review)

- **Package:** autobyteus-848; SR-002.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848`, branch `codex/phone-dictation-848`, base `origin/personal` `fffc6a9fa7`. Finalization target `personal`; **no release**.
- **Classification:** Architecture Design Complete. `task_size` Large, `architectural_risk` High.
- **Approval:** requirements approved by the Solution Designer within the direction; the founder was informed.

## The request

Task autobyteus-848. The founder, 2026-12-15: "it's not so convenient currently". His Android screenshot shows a Team member's composer with no AutoByteus microphone.

**The direction:**
- enable dictation in the phone's agent and Team message inputs when the connected node has Voice Input ready;
- record on the phone, with its permission;
- transcribe on that computer;
- put editable text in the intended draft, without sending.

**Constraints:**
- use the authorized connected node only;
- keep audio and transcripts private, including across conversation and node switches;
- give clear failures;
- use isolated test data;
- keep the screenshot private.

**Done when:** real end-to-end dictation and its failure cases are verified on Android and iOS (Team member input included), with desktop regression coverage.

## What to review

`design-spec.md`:
- the contract N-1, N-2 (the dictation routes) and B-1 (the shell bridge), with the field review and the walks;
- the ownership map and the overlap check;
- the dependency rules;
- the file mapping;
- the removals;
- the sequence, with Step 1's gate (the voice runtime with a 16 kHz WAV).

## Documents

All in `tickets/in-progress/phone-dictation-848/`:
- `requirements-doc.md` (UC-001 to UC-008, DEC-001 to DEC-007)
- `investigation-notes.md`
- `design-spec.md`
- `solution-revision-record.md`

## Working rules

- **The screenshot is private:** it is not copied.
- **Data and servers:** synthesized data only; test servers under `env -i` with an allowlist.
- **The founder's app, phones and nodes:** never touched.
- **Machine load:** one heavy run at a time with capped workers; check `uptime` first, and never build a wait loop (lesson L8).
- **Rounds:** one result per round, then stop; finish or stop every background task before sending it (`handoff.md`).
- **Worktrees:** the ticket worktree is implementation's. Validation runs in its own worktree of a named commit.
