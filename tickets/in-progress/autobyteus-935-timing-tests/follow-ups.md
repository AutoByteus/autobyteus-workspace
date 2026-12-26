# Follow-ups — autobyteus-935

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, investigation-notes | `autobyteus-extensions`, `voice-input/server/index.mjs` `killTree`: like the Computer Engine it ends a program's group with one signal. On macOS a program the launcher is making at that moment can miss it, so a cancelled "prepare" could go on | Read only; the macOS behavior is measured in `evidence/SD-01-group-kill-escape-macos.txt`. Never seen in Voice Input | Another package's functionality; no test or report shows it | No | Voice Input: end the preparation's process group as the Computer Engine does since autobyteus-935 (signal again until the group is empty), if a check shows that its launcher can lose a child | — |
