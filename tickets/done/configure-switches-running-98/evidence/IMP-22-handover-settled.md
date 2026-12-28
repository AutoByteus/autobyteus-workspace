Check: IMP-22
Command: switch e2e -t "TM-01" on a temporary copy, not committed: after TM-01 ("Switch and continue"), stop the Team as idle, reopen, send one message, print whether the model request carries the hand-over
Commit: 360ab04319 (server source dd13c17017, with autobyteus-959 in the base)
Environment: Linux 7.0, Node 22, `env -i` with a scratch HOME; scripted Codex app server and scripted AutoByteus models
Date: 2026-12-26

Before 959 (IMP-03) the same control printed:  TMP98 control {"handOver":true,"rows":1}
Now:

TMP98 control {"handOver":false,"rows":1}
       ✓ TM-01: the member switches without a notice while the Team runs on, then continues; its events still arrive  8333ms
       ✓ TM-01b: a member's pick waits for its next message: taken back before it, it leaves no trace  5903ms
      Tests  2 passed | 15 skipped (17)
