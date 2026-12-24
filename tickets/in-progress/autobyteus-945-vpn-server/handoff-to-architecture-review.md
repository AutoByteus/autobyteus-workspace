# Handoff: architecture review — autobyteus-945, SR-004

**Outcome:** Architecture Design Complete. `task_size=Large`, `architectural_risk=High`. First review of this ticket.

**What it is:** a network provider extension that runs our own WireGuard VPN server. Install, Start; other computers join with a code, a phone with one scan and one tap.

**Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-945-vpn-server`, branch `codex/autobyteus-945-vpn-server`, not pushed. Finalization target: `personal`. Ticket folder: `tickets/in-progress/autobyteus-945-vpn-server/`.

**Read:** `design-spec.md`, `data-contract.md`, `requirements-doc.md`; then `investigation-notes.md`, `solution-revision-record.md`. Screens (approved, binding): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md`.

**Approval:** requirements approved by the Solution Designer within the user's direction, 2026-12-24. The architecture review's Pass is the design approval.

**Look hardest at:**
1. The two routes without a credential (C6, security rule 4): is the caller's identity enough?
2. Contract version 6 on the unmerged autobyteus-834 branch (`f4e92880db`): anything that assumes too much of it.
3. `ownerRun` driving three behaviors (D-5), and visibility on by default.
4. The program in the Tailscale program's repository (D-1).
5. The one-time ip range and what a code can reach (security rule 2).

**Proven and not:** `evidence/01` to `05`, one Mac, loopback only. Not proven: real phone, internet path, Docker, Windows, our build on Linux, a domain update. The design makes these the first checks.

**Limits that hold for every role:** nothing on the user's computers, router, DNS or phone changes without his yes; the VPN on the friend's computer keeps working; none of his domains, addresses or accounts in the repository; no release without his word.
