# The failure in the built app, before the fix (2027-01-02)

App: published 1.5.24-beta.7 (Linux AppImage, extracted) as an isolated instance with its own data. Between that tag and the
ticket's base 6db0e7a26c nothing differs in `agent-execution/backends/shared`, `agent-packages`, `skills`, `workspaces` or `file-shares`.
Driven through the app's window. Runtime Claude Agent SDK (real), model claude-haiku-5-5, Temp workspace, agent Content Reviewer.

| Step | Result |
| --- | --- |
| 1. Settings → Agent Packages: add a local clone of `autobyteus-agents` | Added |
| 2. Run Content Reviewer, send a message | Answers. `.claude/skills/content-review` leads into the local clone |
| 3. Remove the package, run left open | Removed. The link stays |
| 4. Add `https://github.com/AutoByteus/autobyteus-agents` | Added |
| 5. Run Content Reviewer again | **Refused**: "Workspace skill path collision … is being materialized from <old> instead of <new>" |
| 6. End the whole instance with SIGKILL, start it again with the same data | The link is still there; no agent runs |
| 7. Run Content Reviewer | **Refused**: "… already points to live target <old> instead of <new>" |
| 8. Continue the conversation of step 2 | **Refused** with the same text |
| 9. Delete only that link, send again in the same conversation | Answers. The link now leads to the GitHub copy |
| 10. Quit normally | The app removes its link |

So the old link is the cause, and a normal quit leaves none. With the fix, steps 3, 5, 7 and 8 are the ones that must change.
Not covered: Codex, Grok, a Team.
