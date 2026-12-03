# Handoff — autobyteus-688 Part B: Architecture Design Complete (independent review)

- Package: autobyteus-688; SR-006.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688`, branch `codex/conversation-order-688`. Base: `origin/personal` `373d9e42cd` (the branch is rebased; beta.6 is out). Finalization target `personal`; **no release**.
- Classification: **Architecture Design Complete**, Part B. `task_size` **Large**, `architectural_risk` **High**: changed stream contracts, members' conversations moving from root streams to their own streams, and an access path for member streams.
- History: an earlier review request was stopped by the founder so the contract could be validated first. This is the new request.
- Approval: the founder, 2026-12-01 (design-spec.md Part B, Status). He said: "as long as you are following the design principle and make our architecture better, then it's automatically approved ... the ownership is extremely important", and later "Did you do refactoring or no".

## Original request and goals

- The founder asked why conversation order bugs keep coming back, and whether the model is too complicated (`assessment.md`).
- His direction: "the UI highly reflects what the data is"; "a much cleaner design and much simpler design".
- **The rule B implements:** a conversation is its run's own events, in the run's order, folded by one builder; one owner per fact (design-spec.md, "Ownership map").

## What to review

design-spec.md **Part B**:
- the ownership map;
- data contract C-1 to C-7 (refined: SR-003; F-4 in SR-005);
- the contract walks;
- the spines;
- the removal plan;
- steps 1 to 4 with sizes and risks;
- decisions (DEC-003, DEC-004, DEC-006);
- what stays unsolved;
- the **executed data contract validation** (design-spec.md "Data Contract Validation", two rounds, 32 checks; prototype and log in `evidence/contract-prototype/`; SR-007, SR-008): V-1 to V-6 and F-5.

## Evidence

- investigation-notes.md: the assembly paths, the audit, and A-1 findings F-1 to F-4. F-2, F-3 and F-4 are B's evidence and are written as named `it.fails` cases in `test-support/conversation-order/`.
- Part A, the invariant test, is B's acceptance test. Its implementation is **paused** at the founder's word (three commits on the branch; the harness `test-support/conversation-order/` is uncommitted in the worktree). Do not change it.

## Constraints

- **context-file-startup-recovery (FU-005, autobyteus-707, the 623 team).** 688 changes only two history reads in that suite, and they run after its failing line 34. Validate them on a base that contains 707's fix (bring it in with a merge of `personal`). If 707 has not landed by B's final validation, record the suite as not verifiable on this base, with its cause (707), and do not fix it in 688. Keep IMP-25 "run 3" until the PM closes 707.

- **Merge note for delivery (the PM, from autobyteus-701's Solution Designer, 2026-12-02).** API/E2E's branch `codex/conversation-order-688-api-e2e` edits `autobyteus-server-ts/tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts` (reads only; it still delegates to `/worker`). autobyteus-701 reworks that gate and `claude-delegated-background-task` on `origin/personal`. Whichever lands second resolves this test-only conflict by **taking 701's version of both gates**. Do not rework that gate in 688.

- **Working rules for every role (the founder's word, via the PM, 2026-12-02):**
  - The ticket worktree belongs to implementation alone. Validation and delivery work in their own detached worktree of the exact commit they name, with their own builds and temp data.
  - Each round runs on one committed tree. There are no interim reports.
  - Before routing, stop every background task you started (TaskStop). Start no run that outlives your round, and end your turn after routing.

- **Data and servers:** synthesized data only; test servers under `env -i` with an allowlist.
- **Machine load:** one heavy run at a time with capped workers; check `uptime` first and wait while the load is above 40 (the PM's rule, 2026-12-01).
- **Merging:** Part A is merged (`4b36098b6c`). **Part B's merge into `personal` is held until the PM says the stable v1.5.15 is released (DEC-019).** When B is verified and ready, delivery reports to the Solution Designer, which tells the PM; the merge waits for the PM's word.

## Documents

- `requirements-doc.md`
- `investigation-notes.md`
- `design-spec.md`
- `solution-revision-record.md`
- `assessment.md`
- `handoff-part-a.md`

All are in `tickets/in-progress/conversation-order-688/`.
