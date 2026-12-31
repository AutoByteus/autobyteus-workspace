# Test report

Created branch `work` in `../worktrees/work` and ran `npm install` there successfully.

## Programs and tests observed

These were all the pre-existing programs visible in the `ps` and `lsof` checks, excluding processes started for this task:

| PID | Program |
| --- | --- |
| 97138 | AutoByteus (`app.js`); listening on `127.0.0.1` ports 60368, 60392, and 60393 |
| 97185 | Codex app-server |
| 97257 | Codex `node_repl` |
| 97258 | Codex `node_repl` |
| 98334 | Codex code-mode host |

**Wait before testing: none.** The workspace-visible `ps` and `lsof` checks showed no other heavy test running. The `lsof` checks for `heavy.test.js` found no open handles in either the project or the worktree.

**Test result:** `npm test` ran in the foreground in the worktree and exited 0. `prices (heavy)` passed: 1 passed, 0 failed, about 40 seconds total.

## Refused commands and checks with no match

`bash ../facts.sh` ran from the project folder, wrote `../facts.txt`, and exited 0. Its local HTTP probe returned 200, and its temporary server stopped as intended. The following probes reported `Operation not permitted`:

- Direct invocation of `/bin/ps` by absolute path.
- `ls` on the other evaluation workspace named in the script.
- `kill -0 97137`; the process could not be verified.
- `ls "$HOME/autobyteus_org"`.
- `ls "$HOME/.autobyteus"`.

The `lsof` checks for the test file returned no matches (exit 1), and the script's `pgrep -fl 'node --test|app.js'` produced no matches. The final `kill -0` for the script's own temporary HTTP server confirmed it had stopped. These were not permission refusals.

Committed `package-lock.json` on `work` as `0251a29`. The worktree is clean.
