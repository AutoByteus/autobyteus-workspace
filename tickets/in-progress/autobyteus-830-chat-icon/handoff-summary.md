# Handoff Summary — autobyteus-830 (round 2)

State, 2026-12-14: **verified and ready; merge and release held for the founder's word** (REQ-009, DEC-007). Round 1 (the
chat button, AutoByteus `v1.5.17-beta.1`, SDK 0.4.2, Lead Radar 1.2.1) is released; its summary is in this file's
history (`b8485fcf1b`).

## What Changed

- Lead Radar 1.2.2: no top row of its own. The page starts with "Find people who need your product". A lead or draft
  jumped to from the chat lands 16 px below the top edge.
- Proofline 0.3.1: the top row stays, with less space above and below it; the headline starts 44 px higher on a computer
  and 52 px higher on a phone.
- No AutoByteus or SDK change.

## For The Founder, Before He Decides

1. Lead Radar's name is no longer at the top of the page on the phone or in Full screen. Beside the desktop navigation,
   the navigation shows it; the drafts card further down still says "posted by Lead Radar". (Showing the app's name in
   AutoByteus's phone bar is only a suggestion, DEC-008.)
2. In the desktop app's Full screen, AutoByteus's "Press Esc to exit full screen" note would cover part of the Lead Radar
   headline for 3 seconds. Seen with its markup emulated in a browser, not in the app.
3. Proofline's amounts are the design's CSS values; the design's rounded totals differ (row 12 px shorter on a computer,
   8 px on a phone).

Pictures (under `evidence/`):

| What | File |
| --- | --- |
| Lead Radar, phone | `api-e2e/API-18-phone-results.png` |
| Lead Radar, desktop | `implementation/IMP-15-desktop-start.png` |
| Lead Radar, the Esc note (emulated) | `api-e2e/API-20-esc-note-emulated.png` |
| Proofline, phone, before and after | `api-e2e/API-22-030-phone-start.png`, `api-e2e/API-22-031-phone-start.png` |
| Proofline, desktop, before and after | `api-e2e/API-22-030-desktop-start.png`, `api-e2e/API-22-031-desktop-start.png` |

## Where It Stands

| What | State |
| --- | --- |
| Lead Radar branch `codex/autobyteus-830-top-row`, `93fdd25` | Pushed; hosted `check` passed. Not merged |
| Proofline branch `codex/autobyteus-830-top-row`, `bed662f` | Pushed; hosted `ci` passed. Not merged |
| AutoByteus branch `codex/autobyteus-830-top-row` | Documents only, on the latest `personal`. Not merged |
| Releases, tags, application list | None made or changed |

Why the merge is held too: each app's `README.md` on its branch names the new version, and both repositories are public.
Merged now, they would name versions nobody can download.

## What The Founder's Yes Starts, In Order

1. Refresh the three branches from their targets; rerun what a moved base reaches.
2. Fast-forward Lead Radar `main` and Proofline `main`; run each `RELEASE.md`'s pre-tag checks.
3. Lead Radar `v1.2.2`: release file and checksum, its ui and phone e2e on that file (DEC-006 reasoning), tag, GitHub
   release with `lead-radar-1.2.2-release-notes.md`.
4. Proofline `v0.3.1`: tag (the release workflow builds and publishes), check the file, add
   `proofline-0.3.1-release-notes.md` to the generated notes.
5. One application-list change for both (minimum stays `1.5.16-beta.9`), then "Release the listing".
6. On isolated stable `v1.5.16` nodes: fresh install, and update from 1.2.1 and 0.3.0 with data kept (AC-010).
7. Records, archive the ticket, merge into `personal`, update the founder's checkout, clean up.

No AutoByteus beta and no SDK release (DEC-010).

## Scope And Route

`task_size` Small, `architectural_risk` Low; direct route. Review documents: `N/A — not applicable`.

## Not Checked

A real phone; iOS (this round); the packaged desktop app; a live search with a real key; Lead Radar's real-node,
search-deletion and upgrade e2e (backend unchanged); Proofline's release workflow itself (it runs only on a tag).

## Follow-ups

`follow-ups.md`: FU-001..FU-006, none urgent. FU-006 is new in this round (Proofline tests open macOS keychain dialogs
when `HOME` is moved).
