# IMP-03: a Team member is handed the work over again after a restart (pre-existing, FU-002)

- Command: `vitest run tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts -t "TM-01" --no-watch` (built server), with a temporary step at the start of TM-01b, not committed: stop the Team as idle, reopen, send one message, print whether the model request carries the hand-over
- Commit: server source `91d6daa465`
- Environment: Linux 7.0.0-48, Node 22.23.2, clean environment, scripted Codex app server and scripted AutoByteus models
- Date: 2026-12-26

No runtime or model was picked between TM-01 (switch, then "Switch and continue") and the restart:

```
TMP98 control {"handOver":true,"rows":1}
✓ TM-01: the member switches without a notice while the Team runs on, then continues; its events still arrive  11252ms
✓ TM-01b: a member's pick waits for its next message: taken back before it, it leaves no trace  6748ms
Tests  2 passed | 10 skipped (12)
```

The team member switch, the hand-over notice and its reader are not changed by `91d6daa465`.
