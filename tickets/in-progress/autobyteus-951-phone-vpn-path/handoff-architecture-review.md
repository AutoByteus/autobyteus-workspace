# Handoff: architecture review of autobyteus-951

- **Result:** Architecture Design Complete. Solution revision SR-005. `task_size=Large`, `architectural_risk=High` (reasons in the design spec).
- **Task:** autobyteus-951, connecting a phone over AutoByteus VPN; delegated by `/project_task_manager`.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-951-phone-vpn-path`, branch `codex/autobyteus-951-phone-vpn-path`, merged with `origin/personal` `8fe116875f`; finalization target `personal`. Not pushed.
- **Other repositories:** program `AutoByteus/autobyteus-tailscale` (local clone `/Users/normy/autobyteus_org/autobyteus-network`, `316b242`); extension `AutoByteus/autobyteus-extensions` (`origin/main` `3fead52`; the local `main` is behind).

## What to review
The design spec against the approved requirements. Please look first at:
1. The addition to the frozen extension contract, version 8 (K3), and D-6, D-7: new app with extension 1.0.0, and the reverse.
2. D-1: the extension tells core about a new phone, and core opens the one-time offer for it. Is a phone's offer still only that phone's?
3. D-3, D-4: when an unused phone is dropped, and what "old" means.
4. DS-4, DS-5: the phone apps, where a WireGuard key must never be shown, kept or logged.

## Approval
The user approved screens and wording in advance, on the condition that the Solution Designer's review passes (DEC-005); it passed for round 2. He has not seen round 2 himself. One sentence for one more state is added by the Solution Designer (D-7). A beta release is approved (DEC-006), a stable one is not. He asked that the work goes on without waiting for him.

## Limits that hold for everyone
- Nothing on the user's computers, router, DNS or phone changes without his yes. His friend's VPN behind the same router must keep working.
- His domain names, addresses and account, passwords and keys stay out of the repository, logs and chat.

## Documents
In the ticket folder `tickets/in-progress/autobyteus-951-phone-vpn-path/`: `requirements-doc.md`, `design-spec.md`, `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/SD-02-phone-codes.txt`, `probes/phone-codes/`. Screens: `ui-ux-spec.md` (commit `453cd235`) in `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/phone-vpn-path-951/tickets/in-progress/phone-vpn-path-951/`; `git diff fd9a40a1 453cd235` there shows how the reference was built.
