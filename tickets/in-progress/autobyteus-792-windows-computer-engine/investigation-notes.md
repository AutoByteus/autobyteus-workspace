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
