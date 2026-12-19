# Follow-Ups

| ID | Found By / When | What Is Wrong And Where | Evidence | Why Outside This Ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-001 | Solution Designer, 2026-12-19 | Redacting a long unbroken run of letters takes time that grows with the square of its length (`autobyteus-ts/src/memory/presentation/readable-value-renderer.ts`, `redactVisibleText`). Compaction runs it over every tool result it summarizes | 16,000 characters took 445 ms, 8,000 took 119 ms; 60,000-character results stalled a probe for minutes. Prose and base64 stay linear (`investigation-notes.md`) | Not the cause of either reported problem, and the reported run was not slowed by it | Make the redaction expressions linear for long unbroken text (for example hex or minified output) without redacting less, with a timing test | No | |
