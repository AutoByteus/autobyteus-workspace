# Follow-ups — autobyteus-830

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | implementation engineer, implementation-handoff.md IMP-10 | `autobyteus-server-ts/src/app.ts:89-90` starts the server only when `import.meta.url` equals `pathToFileURL(process.argv[1])`. Node resolves symlinks for the first and not the second, so `node <symlinked folder>/dist/app.js …` exits 0, prints nothing and starts no server | `evidence/implementation/IMP-10-server-symlink-entry.log` | Server startup, not the chat button or the title bar. The ticket works without it; only my scratch setup under `/tmp` hit it | No | Server entry check: compare with the real path of `process.argv[1]`, so a start through a symlinked folder runs the server instead of exiting silently | |

Note on an earlier ticket: autobyteus-810 `follow-ups.md` FU-008 (the devkit watcher case timing out) is fixed here in
`59ebf48f17`. The longer wait it suggested would not have fixed it (IMP-09). A Task made for FU-008 can be closed.
