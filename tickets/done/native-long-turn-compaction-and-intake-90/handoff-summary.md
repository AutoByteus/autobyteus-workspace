# Handoff Summary

## Ticket

- Ticket: `native-long-turn-compaction-and-intake-90` (Project Task `autobyteus-90`, from the user's reports of 2026-12-10)
- Route: `Large` / `High`, reviewed route (architecture review ARCH-REV-003/004, code review CRR-003, API/E2E, test-code review CRR-005)
- Solution revisions: SR-001..SR-007 (requirements at SR-007); implementation `IR-004`; code review `CRR-007`; API/E2E `API-REV-003`; delivery `DR-001` (Blocked, ESC-001), `DR-002`

## What Changed (final integrated state)

On the native AutoByteus runtime (`autobyteus-ts`) and its server backend:

- **Compaction inside a long turn.** Compaction runs at the request boundary, before every model request of a turn (the first and every tool continuation), not only at the next turn's start. Before each request the runtime projects the request and compacts first when it would exceed the input budget, even without a requested compaction. The current tool call and its results stay in a form the provider accepts (live on Anthropic: API-02).
- **Planning that can succeed.** The planner and the summary-fit check use an estimate calibrated to the provider's last observed count, so removable content is no longer counted as fixed overhead (the designer's failing shape now plans: AC-004). When the normal plan cannot reach the target, a no-recent-messages plan is tried; when even that cannot fit, the turn ends with a "cannot fit" message (`cannot_fit`).
- **A failed compaction stops nothing that can go on.** Before a request that still fits, and after a final answer, a failure is a diagnostic; the next automatic attempt waits for growth and uses fresh numbers. Only a request that cannot be sent without compaction holds its turn (block field `heldTurnId`, renamed from `position`, no alias); the user's message runs a new plan, never the failed one's frozen numbers. The next-turn block is removed.
- **Provider size refusal.** A classified "prompt too long" refusal (Anthropic, Gemini, OpenAI, OpenAI-compatible, the `context_window_exceeded` finish) is compacted and sent again once; otherwise the turn ends with `LLM_CONTEXT_WINDOW_EXCEEDED` and a plain message.
- **In-turn intake.** The native backend now declares `activeTurnAppend: "supported"`: a message from another agent or the user, accepted while a native turn runs, is offered to the turn's `TurnInputIntake` and taken at its next model request (after any compaction there), once, in order. A message that arrives too late (final answer, Stop, error) starts the next turn. The server's input admission handles an input returned undelivered.
- **Unique raw-trace IDs** (IR-004, from delivery's ESC-001): `createRawTraceId()` (`rt_<ms>_<uuid>`) is the one builder for time-based trace IDs in `autobyteus-ts`, so several inputs recorded in one millisecond no longer share an ID and break later compactions. IDs already stored stay valid; no code parses the shape.
- **Inputs kept on failure.** The text of the turn's input and of taken messages stays in the context when a request fails; their media stays only for a size refusal's resend.
- Code: 47 source files (38 `autobyteus-ts`, 8 `autobyteus-server-ts`, 1 presentation contract) plus the three contract packages' tracked `dist/`; 71 test files. The largest changed files all shrank (`memory-manager.ts` 560 → 546, `agent-run.ts` 551 → 522, `agent-run-input-admission-state.ts` 545 → 540 lines); the code review's size table (effective non-empty lines) passes them, and FU-001 records the first two as still long.

## Integration And Checks

- Base: the branch was 17 commits behind `origin/personal` (autobyteus-88, JSON text for list/object tool arguments). Delivery committed a checkpoint (`8fbf75e9b1`, the FU-006 receipt row) and merged `origin/personal` `526161cb80` (merge `479c19d9c0`, no conflict, no file changed on both sides).
- Rerun plan (where the two sides meet: autobyteus-88 changed `tool-phase.ts`, `base-tool.ts`, the parameter schema and the `send_message_to`/project-task/computer parsers, which the ticket's loop, intake and live Team tests drive): both typechecks, `check:contract-dist`, the three contract suites, the server's own and incoming tests (105/105), the architecture folder (86/86), the live LT90 suite (3/3), the two incoming built-node E2E files (4/4 each) and `scripts/tests` (one known root-only failure) pass. The ticket's own `autobyteus-ts` tests found a defect (ESC-001: two native user traces ingested at one boundary in the same millisecond shared a raw-trace ID, after which every later compaction failed and the turn was held). DR-001 was blocked; IR-004 fixed it, and it was reviewed (CRR-006, CRR-007) and revalidated (API-REV-003). In DR-002 the base had not moved; delivery reran the architecture folder (86/86) and the gates. Details and commands: `release-deployment-report.md` (Initial Delivery Integration Refresh, Escalation), logs `evidence/DEL-*`.
- Validated state: API/E2E round 3 `Pass` (API-REV-003), overall confidence 95.5 %, every critical criterion directly proven; CRR-007 test-code review `Pass`.
- Delivery verified from the evidence (receipts and logs opened per criterion; see the release/deployment report's Verification table).

## Docs Synced

Upstream: `autobyteus-ts/docs/agent_memory_design.md`, server `agent_execution.md`, `agent_memory.md`, `skill_update_notices.md`, `TESTING.md` (dependent contract suites). Delivery: `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md` (in-turn intake, failure policy, `size_refused`, request-boundary compaction) and `autobyteus-web/docs/agent_execution_architecture.md` (no next-turn block). `DESIGN.md`, `RELEASE.md`: no change. Details: `docs-sync-report.md`.

## Release

No release: the user did not ask for one and `RELEASE.md` makes none the default. The change ships with the next release; `release-notes.md` is written for it.

## Residual Risks And What Was Not Tested

- **Accepted unverified risk DEC-009:** no live mid-turn check on providers other than Anthropic (no keys in the test vault); deterministic converter tests cover each native provider's shape.
- The `model_context_window_exceeded` stop was produced by rewriting a real Anthropic response (API-05), not by a real 1M-token conversation.
- A stored (reloaded) native compaction card is absent, as before this ticket (FU-005); the live card in the running turn is proven.
- QR-001's one-at-a-time offers can move a later input to the next request or the next turn (approved, DEC-011; LT90-E2E-004 shows it live).
- FU-004 (the Anthropic renderer repeats the assistant's pre-tool text in the tool-result turn) is pre-existing and untouched.
- Desktop packaging was not run (no packaging input changed).
- The machine is a root Linux container: base-red tests (FU-002) and three E2E files red for machine causes (FU-006, added to Task autobyteus-16) do not reach the changed code.

## Where Things Are

- Ticket folder (archived): `tickets/done/native-long-turn-compaction-and-intake-90/`; raw dumps kept out of git: `/home/autobyteus/workspace/.codex/delivery-packages/native-long-turn-compaction-and-intake-90-raw-evidence/`
- Execution report: `api-e2e-execution-coverage-report.md`; evidence: `evidence/` (IMP-*, API-*, DEL-*)
- Follow-ups: `follow-ups.md` FU-001..FU-008 (FU-002 and FU-006 sent; the Solution Designer sends the rest)
