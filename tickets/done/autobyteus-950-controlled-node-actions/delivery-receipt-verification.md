# Delivery receipt verification — autobyteus-950

- Date: 2026-12-25. Verified by: Solution Designer. Result: **Terminal**.
- Receipt: Delivery Engineer, `Delivery Completed` (DR-002). Basis: requirements SR-005, `Approved`.

| Checked | What was seen |
| --- | --- |
| Merge | `62dad33f8e` (ticket tip `216afadcc4`) and record commit `7d6a1ada2b` are on `origin/personal`; the merge has the same files as the ticket tip |
| Commit rewrite (DEC-009) | All 25 commits have `delivery-engineer@localhost` as author and committer. Outside `tickets/`, the files equal the reviewed tip `2652f7940e`. No computer name in the added lines |
| Code | On `personal`, `NodeRow.vue` shows Open and Remove by control, not by the pair record; `markPeerNodeOwn` is there |
| Evidence | Every AC and QR is `Proven` in the execution report. Pictures J-01-c and J-02-c of the packaged app show Paired, Open and Remove. Tests were not run again |
| Release | None, as asked. No tag holds the merge; no workflow run started |
| Cleanup | Ticket worktree and branches are gone, local and remote; the user's checkout is at `7d6a1ada2b` |

- Age of the fault: older than autobyteus-944. The rule is in the app since v1.5.15; reproduced on v1.5.20.
- Not run: Windows, Mac Intel and Linux packaged apps; two physical computers; a real screen reader. Account names and pairs from before node keys: tests only.
- After Unpair, a node that is off keeps its own record until the two are paired again (DEC-008).
- Follow-ups: FU-001, 003, 005 to 008 sent with this result; FU-004 and FU-009 were sent before; FU-002 is done.
