# Work-in-progress implementation evidence (paused ticket)

Date: 2026-11-30. Commit: the commit that adds this folder (see `implementation-handoff.md`, Checks Run). Environment: Linux arm64 container, Node 22.23, real Codex with the user's ChatGPT login, `autobyteus-server-ts` built from this worktree.

| File | What it is | How it was made |
| --- | --- | --- |
| `IMP-03-isolated-server-cal-com.json` | The stored result of one real search, target `cal.com`: search row, 8 leads, 5 drafts | Isolated server `127.0.0.1:18731`, data dir `/tmp/lr-iso/data`; started with the `startSearch` command over REST; read from the app's `app.sqlite` |
| `IMP-03-standalone-ui-cal-com-scheduling.json` | The stored result of one real search, target `Cal.com scheduling` (a product name), started from the page: 16 leads, 5 drafts, 3 min 04 s | `autobyteus-app start` (standalone host), page driven in a browser; read from the app's `app.sqlite` |
| `IMP-05-ui-running-before-false-text-fix.png` | The page while a search runs. It shows a stray text "false" between the progress card and the profile card: a defect found here and fixed in the source afterwards (not re-rendered yet) | Browser screenshot of the standalone host |

Quotes in the JSON files come from public Reddit posts as the agent's web search showed them; they are unverified (design DEC-005).
