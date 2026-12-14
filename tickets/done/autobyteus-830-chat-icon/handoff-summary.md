# Handoff Summary — autobyteus-830 (round 2)

Final state, 2026-12-14: **released**. Details: `release-deployment-report.md`. Round 1 (the chat button, AutoByteus
`v1.5.17-beta.1`, SDK 0.4.2, Lead Radar 1.2.1) is in this file's history (`b8485fcf1b`).

## What Changed

- Lead Radar 1.2.2: no top row of its own. The page starts with "Find people who need your product". A lead or draft
  jumped to from the chat lands 16 px below the top edge.
- Proofline 0.3.1: the top row stays, with less space above and below it; the headline starts 44 px higher on a computer
  and 52 px higher on a phone.
- No AutoByteus or SDK change.

## Released

| What | Version | Where it stands |
| --- | --- | --- |
| Lead Radar | `v1.2.2` | GitHub release; on `main` |
| Proofline | `v0.3.1` | GitHub release; on `main` |
| Application list | both entries | Published and verified (minimum stays `1.5.16-beta.9`) |

## For Users

Settings → Applications → **Update 1.2.2** (Lead Radar) and **Update 0.3.1** (Proofline). Data, settings and saved keys
are kept. Do not remove an app first: removing it clears its saved keys.

## Verification

AC-005, AC-008, AC-009 and AC-010 proven; AC-001..004 from round 1. AC-010 was run from the published list on a released
stable `v1.5.16` server with isolated data.

## Told To The Founder Before He Decided

1. Lead Radar's name is no longer at the top on the phone or in Full screen (DEC-008 stays a suggestion).
2. In the desktop app's Full screen, the 3-second Esc note would cover part of the Lead Radar headline (emulated only).
3. Neither app was tried on a real phone, iOS or the packaged desktop app, and no live search was run.

## Scope And Route

`task_size` Small, `architectural_risk` Low; direct route. Review documents: `N/A — not applicable`.

## Not Checked

A real phone; iOS (this round); the packaged desktop app; a live search or dossier with a real key; the update on
`v1.5.17-beta.2` (run on stable 1.5.16); Lead Radar's real-node, search-deletion and upgrade e2e.

## Follow-ups

`follow-ups.md`: FU-001..FU-006, none urgent.
