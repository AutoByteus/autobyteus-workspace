# IMP-02 — Red on base

## How it was run

- The 84 changed source files (server, `autobyteus-ts`, web, contracts with their dist; not specs, fixtures or docs) were put back to the design commit `bea44edeca` in this worktree. The new source files were removed.
- The new and changed specs were then run, and the sources restored from HEAD; `git diff HEAD` is empty afterwards.
- Date: 2026-11-30, darwin-arm64.
- Logs: `IMP-02/red-server.log`, `red-autobyteus-ts.log`, `red-web.log`.

## Results

| Suite | On base | Why |
| --- | --- | --- |
| Server: `message-sender-runtime-marks`, the migration spec | fail to load | `post-as-notice.js` and the migration module do not exist |
| Server: `message-sender-recording` | 2 of 3 fail | S-3: the packet is recorded as a `user` trace (`expected [ { …(7) } ] to deeply equal []`); S-5: no `peer_owner_node`. The person's-own case passes (unchanged behavior) |
| `autobyteus-ts`: `present-as-notice-memory` | fails to load | `peer-owner-metadata.js` does not exist |
| Web: `messageSenderMarks`, `AgentEventMonitor.messageSender`, `SystemTaskNotificationSegment`, `demoWorld` | 9 of 36 fail | Every new case: no `peerOwnerNode` on any path; "Platform notice", not "New task"; the demo's delegated runs open with a user row. The 27 existing cases pass |

Green on HEAD: IMP-01, IMP-03.
