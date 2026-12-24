# Handoff: architecture review, round 2 — autobyteus-945, SR-005

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. Answers ARCH-REV-001 (Fail, Design Impact): all nine findings accepted. Requirements and their approval are unchanged (SR-004).

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`, not pushed. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`. What changed: `git diff 23c8cce933 HEAD`.

**Read:** `data-contract.md` (C8 is new; C1, C2, C4 to C7 changed), `design-spec.md`, `solution-revision-record.md` (SR-005). Screens (approved, binding): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`.

| Finding | Answer | Where |
| --- | --- | --- |
| AR-001 | The pairing exchange is the one writer of `privateNetworkDevice`, for the tap and for the usual code | C6; DS-4; Ownership Map |
| AR-002 | The page's answer, every action with its refusals, one table of conditions for page, card, role and switch; the machine list's fields; the port in `server` | C8, C4, C5, C6 |
| AR-003 | `NodeVisibility` alone owns the defaults; a switch resets the shared setting only | DS-9; Ownership Map |
| AR-004 | `--address` through command, C7 and `start` | C7; launcher |
| AR-005 | Not waited for only while it needs setup; otherwise today's rule | D-5; C5; DS-9 |
| AR-006 | The apps look only with an own address in `10.94.0.0/24` | D-11; sequence step 2 |
| AR-007 | The socket declares the one method it asks; the composition passes the owner | Dependency Rules |
| AR-008 | Way to connect `vpn`; `GLOSSARY.md` with its entries | D-12; file mapping |
| AR-009 | The 404 that `/rest/remote/info` gives when the node is not visible | C6; security rule 4 |

**Look hardest at:**
1. The conditions table in C8: a server whose public address is missing or wrong is still `joined`, because the node is on its own network.
2. C6: a phone's access is linked only when it pairs over this VPN. Access it got earlier over Wi-Fi is not cut by Remove.
3. Changed from SR-004, not asked for by a finding: removing the extension no longer revokes phones (the approved dialog does not say it would), and a computer that joins the same server again keeps its key.

**Moved since round 1:** autobyteus-834 is at `b5fd55170b`, documents only since `f4e92880db`. `personal` has one version bump.

**Proven and not:** unchanged, `evidence/01` to `05`, one Mac, loopback only. C5 to C8 were read against code and screens, not run. Not proven: real phone, internet path, Docker, Windows, our build on Linux, a domain update, whether both apps see the VPN's address.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository; no release without his word.
