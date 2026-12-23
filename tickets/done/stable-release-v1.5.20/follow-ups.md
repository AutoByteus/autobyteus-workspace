# Follow-ups

## FU-928-1: a model host that never answers can hold up server startup

- Seen: 2026-12-23, packaged candidate on macOS. A reopened server with a saved LM Studio host that accepted
  connections and never replied did not start listening within 120 seconds (the test driver's own blocked
  server, see `extra-checks-report.md`).
- Known: `autobyteus-ts/src/llm/lmstudio-provider.ts` calls `fetch` for model discovery with no time limit of
  its own; the file is unchanged since v1.5.19. Which startup step waits on it was not traced.
- Not known: whether v1.5.19 behaves the same, and whether it needs an application that uses that model.
- Scope: not part of this release. Not urgent: it needs a host that accepts and never answers.
