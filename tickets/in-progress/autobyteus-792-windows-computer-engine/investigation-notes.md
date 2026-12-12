# Investigation Notes — autobyteus-792

## Bootstrap

- 2026-12-12: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine`, branch `codex/autobyteus-792-windows-computer-engine`, base `origin/personal` @ `a8d348cd22` (contains the 790 fix `52c5b43c49` and 770's archive). Finalization target: `personal`.

## Facts received (PM, 2026-12-12; not yet re-checked)

- The Windows desktop app did not start since stable 1.5.9 (a 250 ms timer in ServerProcessShutdown); fixed in personal `52c5b43c49`, not released; found on GitHub Windows runners (run 48833898422); the published beta.5 installer check passed (run 48900150553).
- Linux (autobyteus-800): Phase 1 done on ryan-ai-linux: works with 770's design, no contract change; QEMU/KVM; 9p; one install step per distribution named on the card; DEC-008 "shared folder strictly inside a root" proposed (touches `computer-folders.ts`).
- The founder's Mac is an M1 Max: no nested virtualization; a Windows VM needs a licence.

## Sources To Read

- `tickets/done/autobyteus-770-computers-without-docker/` (contract, design, FU-770-05)
- `tickets/in-progress/autobyteus-790-windows-start-failure/` (Windows start failure, runner method, LIC-001)

## Supplements

| Supplement | Purpose | Owner | Related | Status | Approval applies |
| --- | --- | --- | --- | --- | --- |
| `product-design-brief.md` | Product Design request for the Windows first-run experience (founder's request 2026-12-12) | Solution Designer (brief); the design result is Product-owned | DEC-001, DEC-002 | Sent 2026-12-12 to `/product_team` (team run `product_team_c0acd21ce94f4b8b9281762e4a67ce59`, coordinator `product_ui_ux_designer_ba0a768f6ef549e2a44a1c8e4183bcc4`) | Yes, once the founder approves the design |

## Test environment (2026-12-12, sources)

- The founder's Mac (M1 Max) cannot run WSL2 inside a Windows VM: no nested virtualization; a Windows VM also needs a licence (PM, 790 LIC-001).
- GitHub's standard Windows runners: WSL 1 only by default; current WSL is a Store app that needs a logged-in user while runners run as a service (Ubuntu WSL docs, "Run your own WSL GitHub workflow for Ubuntu on Azure"); nested virtualization not enabled on standard Windows runners (runner-images discussion #7191); GitHub announced nested virtualization for larger runners (2023; current Windows support unconfirmed). So the WSL2 steps need a real Windows PC, a self-hosted Windows runner, or a cloud Windows VM with nested virtualization.
