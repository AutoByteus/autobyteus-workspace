# Implementation Revision Record — codex-client-cleanup-lock (autobyteus-43)

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` ARCH-REV-003 (Pass), round 3 | N-1 (recommendation, applied) | `Initial Baseline` | SR-003, ARCH-REV-003 | Implemented; ready for code review |
| IR-002 | Code reviewer, `code-review-report.md` CRR-001 (Fail), round 1 | CR-001 | `Local Fix` | SR-003, ARCH-REV-003, CRR-001 | Two dead guards removed at `d42eee50cb`; back to code review |

## Revision Entries

### IR-001 — Slot/retiring split, remembered-group stop with latched `isGone`, run cleanup on process exit

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md` (ARCH-REV-003 Pass on SR-003), round 3.
- Triggering finding IDs: N/A. N-1 (non-blocking recommendation: close a not-gone generation right away in `onClose`) is applied.
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented at `6956d5f114` (plus the evidence/document commit that contains the handoff).
- Related solution revision IDs: SR-003. Architecture review: ARCH-REV-003. Code review / API/E2E / delivery: N/A.
- Why recorded: initial implementation handoff baseline.
- Approved behavior or requirement IDs affected: REQ-001..REQ-006 (BEH-001..BEH-005); BEH-006 unchanged.
- Implementation delta: see the handoff's Key Files and Reviewed Behavior Implementation Trace.
- Changed files or areas: `codex-app-server-client.ts`, `codex-app-server-client-manager.ts`, `codex-thread-release-scope.ts`, `codex-thread-manager.ts`, the `holdClient` files; tests in `tests/unit/runtime-management/codex/client/`, `tests/unit/agent-execution/backends/codex/thread/` (new file), `tests/unit/available-agent-runtimes/`, `tests/integration/runtime-management/codex/client/`.
- Local validation and result: IMP-01..IMP-09 in the handoff.
- Next recipient or routing: Code Reviewer (task_size Medium, architectural_risk High).
- Remaining limitations or risks: see the handoff's Known Risks.

### IR-002 — CR-001: two guards that can never take their other path

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-001, Fail with one Low Local Fix), round 1.
- Triggering finding IDs: CR-001 (Principle 7, dead code in touched files).
- Classification: `Local Fix`
- Prior authoritative result: IR-001 (`6956d5f114` … `42dc8a4c11`), CRR-001 Fail.
- Current authoritative result: fixed at `d42eee50cb`.
- Related solution revision IDs: SR-003. Architecture review: ARCH-REV-003. Code review: CRR-001. API/E2E, delivery: N/A.
- Why recorded: implementation-owned local fix.
- Approved behavior or requirement IDs affected: none (no reachable behavior changes).
- Implementation delta:
  - `codex-app-server-client.ts`, the child's `close` handler: `if (this.process !== child) return;` deleted. `process` is assigned only at spawn (once per client) and cleared only in that handler, which fires once.
  - `codex-app-server-client-manager.ts` `retire()`: `this.slots.delete(generation.key)` is now unconditional. A generation is set into its slot only when the slot is empty, and leaves it only in its one `retire`.
- Changed files or areas: the two source files above.
- Local validation and result: IMP-10. The client and manager unit files pass (26/26), the client integration file passes with the live gate (6/6: AC-006 a–d and the live close event), and the server typecheck passes.
- Next recipient or routing: Code Reviewer (task_size Medium, architectural_risk High), for the delta review of CR-001.
- Remaining limitations or risks: unchanged from IR-001.
