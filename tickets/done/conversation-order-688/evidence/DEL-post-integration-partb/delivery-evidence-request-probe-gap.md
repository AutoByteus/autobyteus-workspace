# autobyteus-688 Part B — delivery's evidence request to API/E2E: base-written browser probes on the merged tree

Delivery, 2026-12-02. Code under test: the Part B code as merged with `origin/personal` `f50a80e57e`: your worktree at `649ed9c482` (every later commit of the ticket is
documents; my delivery branch `delivery/conversation-order-688-part-b` adds docs only).

## Why this is a gap, and not a redo

The merge's rerun plan (reusing-test-results, group 4: "the incoming tests that exercise code this ticket changed") was computed in IMP-25 and IMP-28 from imports.
A browser probe imports no source, so the computation cannot see it. I listed the browser probes the base wrote or changed since `fd23fe4326` that the ticket's net diff
does not touch (`git diff --name-only --diff-filter=AM fd23fe4326 f50a80e57e -- autobyteus-web/tests/e2e`, minus `git diff --name-only f50a80e57e HEAD -- autobyteus-web/tests/e2e`): 41 files.
Most are settings, nodes, extensions, integrations or application pages, which Part B does not reach. Six exercise surfaces Part B rewrote (the agent and Team streams, the
member open, the member file-change read, the runtime-switch view), and none of them is named in the execution report, the implementation handoff or any evidence log
(searched by file name). A seventh, `stopped-delegator-views` (the ticket changed it), was last run before autobyteus-696 landed on the base. The server side I checked the same way: 77 of the 91 incoming server e2e and integration files are named in IMP-25 or your logs; the other 14 are helpers
and unrelated suites (private network, pairing, applications). That side is fine.

## The probes to run on the merged tree (your worktree, `env -i`, one at a time, under the load rule)

| Probe | Why Part B reaches it |
| --- | --- |
| `stop-generation-probe.mjs` (autobyteus-533; wire fixture `fixtures/stop-generation-wire.mjs`; its spec `__tests__/stop-generation-wire.spec.ts`) | It drives Stop and the next send on `/ws/agent/…` and `/ws/agent-team/…`, the two streams Part B changed, and the composer's pending tray |
| `runtime-switch-probe.mjs`, `runtime-switch-members-probe.mjs` | A stopped run's, a Team member's and an Org member's runtime switch in the real app; Part B changed how a member's view and the switch marker reach the page (F-API-2, C-6) |
| `team-status-live-probe.mjs` | Team statuses live in the tree: the root stream still carries them, but its frames and numbering changed (C-6, IR-012) |
| `blocked-team-root-reason-probe.mjs` | The Team view's own stream at the connect: the admission's code and text, then the close (its header says how to keep the data root) |
| `owner-scoped-file-reads-probe.mjs` | Every file-change read names its owner; Part B moved the member read to the snapshot application (F-API-7) |
| `stopped-delegator-views-probe.mjs`, all cases including **SDV-06** | autobyteus-696 landed on the base (`e17fe407b7`, server only: an Org-delegated Task's worker opens from its card). SDV-06 was red on the base when you saw it (FU-003); it should now pass on this tree. The probe opens a worker through the member path Part B rewrote. If it passes, FU-003 can be closed by the Solution Designer; if not, it is a collision of 696 with Part B |

Not asked: the other base probes (settings, nodes, extensions, integrations, applications, model lists, memory search, provider keys, etc.), the live probes outside DEC-017,
`native-video-node`.

## What I need back

One result, when your runs are done: each probe, its cases, `Pass` or the failure with its evidence; the load at each start. A failure goes to the code reviewer for the
failure-origin review as before. No test change is expected.
