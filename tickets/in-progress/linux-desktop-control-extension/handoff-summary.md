# Handoff Summary: Desktop Control (autobyteus-60)

State on 2026-12-25 (`DR-002`): **integrated, rerun, documented; waiting for the user's desktop check.** Nothing is
pushed, released or deployed. Task size `Large`, architectural risk `High`, reviewed route.

## What is delivered

The `desktop-control` extension (contract version 6) and six opt-in agent tools in AutoByteus: an allowed agent sees and
operates the desktop of the user signed in on the computer. The Computer Use Operator gets the tools.

## Integrated state

| Repository | Branch head | Base merged in |
| --- | --- | --- |
| core | `4b5efb5136` plus the delivery commit | `origin/personal` `250b265b04` (autobyteus-687, beta.6, 834 records) |
| extensions | `b5d0e8cbb4` | `origin/main` `e971730062` (Shared File System 1.0.0 released and listed) |
| agents | `f0de009` | `3342df0` (unchanged) |

Both merges had no conflict. Rerun after the merge: all cheap gates, the two desktop-control test files (8 of 8),
the extensions tests (223 of 223) and packs. All pass. Details: `evidence/delivery/DR-002-rerun-after-refresh.log`.
Docs: `docs-sync-report.md`.

## Proven, and not yet proven

- AC-001 to AC-006, AC-008, AC-009: proven (execution report, rounds 1 to 4). API/E2E final confidence 95%.
- **AC-007, AC-010 and the last part of AC-002: the user, at his desktop.** Tried everywhere else: a real lock, restarts,
  reboot, a real update and the Operator's task, on a virtual Ubuntu desktop.
- AC-011: after the releases. Its older-node half is already seen on the released beta.5.

## The user's desktop check

A separate copy of AutoByteus built from the merged code, with its own data, a test catalog holding the exact package
(`3e6a5b3f…`), in his browser. His installed AutoByteus is not changed or restarted. Only he presses in GNOME's window.

1. Settings → Extensions → Desktop Control: Install, Allow control, turn on "Allow Remote Interaction", Share.
2. Send the Computer Use Operator a prepared message: type a line in a test window and press its button (AC-010).
3. Send one with pauses between presses, lock the screen (Super+L) while it works, unlock: it reports the lock. Send
   again: it acts with no prompt (AC-007).
4. Delivery restarts the copy; one more message: it acts with no prompt (AC-002).
5. Press Remove. The permission and the extension's files are gone.

## Order after the check

Tell the Project Task Manager; check contract number 6 on a fresh `origin/personal` (autobyteus-945 also uses 6; if it
lands first, Desktop Control takes 7); merge; AutoByteus beta; extension package; catalog entry; agents commit; AC-011.

## Known limits

Physical screens and GPU are untested until the check. FU-011 (a look without a picture, cause unknown) has not been
reproduced. Remove of an Off Shared File System connected to another computer was read, not run. Follow-ups FU-001 to
FU-012 are in `follow-ups.md`.
