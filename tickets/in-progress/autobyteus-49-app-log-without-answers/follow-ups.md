# Follow-ups: autobyteus-49

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Architecture reviewer, design-review-report.md (ARCH-REV-001) | Two pairs of server modules import each other: `application-agent-tools <-> application-engine` and `application-engine <-> application-orchestration` (`autobyteus-server-ts/src/`) | Module graph built with the TypeScript parser at e9a1c08a46, type-only imports included | The change adds no import between modules and works without this | No | Find the piece that sits in the wrong module in each pair and move it to its owner, so the imports go one way | |
