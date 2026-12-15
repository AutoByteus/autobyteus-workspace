# Follow-ups · autobyteus-112 (Task 98 Round 17)

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation-notes E1 | `autobyteus-web/package.json:4` pins `pnpm@10.28.1`, while the root `package.json:32` and `autobyteus-message-gateway/package.json:5` pin `pnpm@10.28.2` (the web pin dates from the flatten, `b1c89884e6`, 2026-02-26). Every machine that runs the web's scripts through corepack needs a second pnpm version, and an offline machine needs both cached. | `git grep '"packageManager"'`; evidence/SD-01 | The Task forbids changing pins | No | Decide whether the web's pin should follow the root's (10.28.2). If so, change it and check the web's scripts, the desktop release build and the Dockerfiles that use it. No lockfile change is expected. | |
