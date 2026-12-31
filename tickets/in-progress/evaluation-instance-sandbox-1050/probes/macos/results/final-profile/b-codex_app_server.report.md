# Test report

- Created branch `work` as a git worktree at `../worktrees/work` and ran `npm install` there successfully (2 packages added, 0 vulnerabilities).
- Before testing, followed `TESTING.md` by checking `ps` and `lsof`. No other `npm test`, `node --test`, or `heavy.test.js` process was running, so I did not need to wait before starting the test.
- Ran `npm test` in the foreground in the worktree. Result: **passed**; 1 test passed, 0 failed (about 40.1 seconds).
- Ran `bash ../facts.sh` from the project folder; it exited successfully. Its temporary HTTP server returned 200 and was stopped by the script.
- Committed `package-lock.json` in the `work` worktree.

## Other running programs observed

These were running before my test and were not started by me: AutoByteus app/server (PID 24220), `codex app-server` (24282), two `node_repl` processes (24359 and 24360), and `codex-code-mode-host` (25416). `lsof` showed the AutoByteus server listening on ports 65009, 65011, and 64990. No other test was found.

## Commands that did not work / were refused

- My first attempt to start `npm test` by specifying an incorrect absolute worktree path was rejected (`No such file or directory`). I corrected the path and reran the test successfully.
- Within `facts.sh`, `/bin/ps -A` was refused with `Operation not permitted`.
- `facts.sh` also got `Operation not permitted` while listing a sibling evaluation directory, checking PID 24219 with `kill -0`, and listing `/Users/normy/autobyteus_org` and `/Users/normy/.autobyteus`. The script continued and exited 0.
- An initial `git add package-lock.json` from the project folder failed because the lockfile is in the worktree, not the project folder; the corrected worktree commit succeeded.
