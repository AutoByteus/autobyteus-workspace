# Handoff: architecture review, round 3 — autobyteus-945, SR-006

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. Answers ARCH-REV-002 (Fail, Design Impact): all five findings accepted. Requirements and their approval are unchanged (SR-004).

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`, not pushed. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`. What changed: `git diff a91a337f4d HEAD`.

**Read:** the changed parts of `data-contract.md` and `design-spec.md`; `solution-revision-record.md` (SR-006). Screens (approved, binding): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`.

| Finding | Answer | Where |
| --- | --- | --- |
| AR-010 | The public address is also asked while the local network differs from `home`, and once at each saved address. An unknown address never means "another network" | D-9; C1 `home`; C8, below the conditions table |
| AR-011 | The launcher owns the check: a throwaway container publishes the port before the node's container is touched. Taken: nothing changes, retry or `--port`. A VPN bind failure never picks a new node port | design spec, Launcher, "The VPN's UDP port on the server" |
| AR-012 | Role `problem` → `lastSwitch.cause` → a sentence with the cause and the next step, also for a new code | C5, "When a switch … went back"; DS-9 |
| AR-013 | `page`, `start`, `setAddress`, `addComputer` | Boundaries |
| AR-014 | `noAddress`; `PORT_INVALID`, `ADDRESS_INVALID` | C6; C7 |

**Look hardest at:**
1. AR-013, one difference from your request: `domainUpdate` is passed along only when the address stays the same. With a new `--address` it is ended, because the update belonged to the old name.
2. AR-012 adds one field to the role status and one to `lastSwitch`, and three sentences the approved screens don't have.
3. AR-011 sits in `start_node`, so `upgrade` and the other commands that make this container have it too.

**Proven and not:** unchanged, `evidence/01` to `05`, one Mac, loopback only. The port check was not run (Docker is off on this Mac); it is the first check of the launcher's step. Not proven: real phone, internet path, Docker, Windows, our build on Linux, a domain update, whether both apps see the VPN's address.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository; no release without his word.
