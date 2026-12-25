# Handoff Summary: Desktop Control (autobyteus-60)

State on 2026-12-25 (`DR-003`): **validated on contract version 7; releasing now (DEC-013).** Task size `Large`,
architectural risk `High`, reviewed route. Release results are in `release-deployment-report.md`.

## What is delivered

The `desktop-control` extension (contract version 7) and six opt-in agent tools in AutoByteus: an allowed agent sees and
operates the desktop of the user signed in on the computer. The Computer Use Operator gets the tools.

## Integrated state

| Repository | Branch head at hand-over | Base merged in |
| --- | --- | --- |
| core | `6ea87df669` (product code `118d3ddc72`) | `origin/personal` `19397e0ec8` (autobyteus-945, beta.7) |
| extensions | `426a2e4` | `origin/main` `3dc7559` (AutoByteus VPN released and listed) |
| agents | `f0de009` | `3342df0` |

Neither base has moved, so no rerun is owed. Delivery added two document lines (CR-005) and the ticket records.

## Verification

- AC-001 to AC-006, AC-008, AC-009: proven (execution report, rounds 1 to 5). API/E2E final confidence 95%.
- AC-007, AC-010 and the last part of AC-002: **after release, by the user** (DEC-013). The same journeys passed in a
  real login session on a virtual machine. Not verified on his desktop.
- AC-011: after the releases. Its older-node half is already seen on the released beta.7 and beta.5.

## The user's check, on the released version, when he likes

1. Update AutoByteus to the released beta and restart it.
2. Update the agents package when AutoByteus offers it (Computer Use Operator).
3. Settings → Extensions → Desktop Control: Install, Allow control; in GNOME's window turn on "Allow Remote
   Interaction", press Share.
4. Ask the Computer Use Operator to click and type in an ordinary window (AC-010); lock and unlock the screen while it
   works (AC-007); restart AutoByteus and ask again: no prompt (AC-002).

Close private windows first: an agent sees the whole shared screen, and the pictures go to its AI model provider. A
fault found then is a new fix release.

## Known limits

Physical screens and GPU are untested. The packaged app of this merged code is first built by the release. FU-011 (a
look without a picture, cause unknown) has not been reproduced. One `CEL-01` test server start failed without a known
cause, then passed twice. Follow-ups FU-001 to FU-013 are in `follow-ups.md`.
