# Handoff: architecture review, round 4 — autobyteus-945, SR-009

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. A small change to the design you passed (ARCH-REV-003 on SR-006), caused by the code review of the finished parts (CRR-001). Requirements unchanged since the user added the releases (SR-007).

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`, not pushed. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`. The built program: `/Users/normy/autobyteus_org/autobyteus-network-worktrees/autobyteus-945-vpn-server` at `ac9a642`.

| Point | Finding | Answer | Where |
| --- | --- | --- | --- |
| 1 | CR-945-02 (High): a server laptop that wakes elsewhere can take the foreign address as its home address, because lookup and network report run on separate clocks | One clock: each report starts the lookup. A changed address counts only when the next report names the same network | `data-contract.md` C8, "Which network a lookup belongs to" and `localHost`; `design-spec.md` D-9, DS-7, Design Walk |
| 2 | CR-945-03 (Medium): a code made for one device, used on another, puts one key in two rows | Refused by name; the code stays unused | C4 `otherDevice`; C8 `CODE_OTHER`, "One key, one row" |

Also changed since your Pass, by the user's decision, no software design: "Release order" (SR-007). SR-008 only records how the ticket goes on while autobyteus-834 is open.

**Look hardest at:** the order of events in point 1, in both directions, at a start, and in a container (network id unknown). One rare case is left and named in `solution-revision-record.md`, SR-009.

**Proven and not:** the fault was reproduced (`evidence/CRR-001-probes.txt`, R3, R3b, R2, R2b). The new rules are not built or run.

**After a Pass:** the implementation engineer builds both points with CR-945-01 and CR-945-04, which it already has.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository.
