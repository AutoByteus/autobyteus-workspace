# Follow-ups — codex-client-cleanup-lock (autobyteus-43)

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, design-spec.md (Change Scope) | `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-thread.ts` is 561 lines, over the 500-line limit | `wc -l` at `b835c56f5c` | This ticket does not change the file | No | Split `codex-thread.ts` by concern (event handling, turn state, approvals/background tasks) under the 500-line limit, with no behavior change. | |
| FU-002 | Solution Designer, design-spec.md (Final File Responsibility Mapping) | `autobyteus-server-ts/tests/unit/agent-execution/backends/codex/thread/codex-thread-manager.test.ts` is 512 lines, over the 500-line limit | `wc -l` at `b835c56f5c` | This ticket adds its tests in a new file instead | No | Split `codex-thread-manager.test.ts` by scenario group under the 500-line limit. | |
