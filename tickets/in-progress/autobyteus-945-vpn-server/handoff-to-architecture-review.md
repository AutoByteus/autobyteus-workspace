# Handoff: architecture review, round 7 — autobyteus-945, SR-014

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. Answers the failure-origin review CRR-006 on API/E2E round 1. The changes: the commit "firewall sentence, last answered address" on the branch.

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`. Extensions: `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-945-vpn-server`. Program: `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server`.

| Case | Decision | Where |
| --- | --- | --- |
| CR-945-09: macOS asks at the first connection whether the program may accept it; nothing says so | The port note on a Mac says it, the help says where to allow it. No signing in this version (needs a secret in another repository; FU-014) | DEC-013, REQ-018, AC-015; D-14; C8 `onMac`, "On a Mac" |
| RG-1: a wrong server name cuts connected computers off for good | A joined computer keeps `lastAnswered` and tries it last | DEC-014, REQ-015, AC-016; D-15; C1 |
| FU-011, only for the `vpn` command: phones and members see a container ID as the server's name | `--hostname` with the server computer's name, on containers with a VPN port | DEC-015, REQ-013, AC-017; D-16 |

CR-945-07 and CR-945-08 are plain bugs, already with the implementation engineer.

**Approval:** by the Solution Designer within the user's direction; the user is told.

**Look hardest at:**
1. `lastAnswered` in every order: a new port, a new name that works, a wrong one, a restart in between; and that it does not slow the return after a server restart (REQ-007, 30 s).
2. `--hostname`: does anything in the container read the host name and mind a stable one?

**Proven and not:** the two problems are measured (`evidence/API-24-macos-firewall.txt`, `API-32-unresolvable-name.txt`). The answers are not built. "Deny", a signed program and the question after an update were not tried.

**After a Pass:** the implementation engineer builds this with the two bugs, then one code review round, then API/E2E again.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository.
