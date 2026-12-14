# Handoff Summary — autobyteus-830

Final state, 2026-12-14. Details: `release-deployment-report.md`.

## What Changed

- The application SDK's chat button is a round, icon-only button; its label is its name and tooltip. Working: white
  with a spinner. Unseen reply: a dot on its edge. The input hint stays on one line.
- Lead Radar 1.2.1: the grey title line is gone, the hint is "Ask about these leads".

## Scope And Route

- `task_size` Small, `architectural_risk` Low; direct route. Review documents: `N/A — not applicable`.
- Requirements SR-001..SR-003 and DEC-006. SR-002 (the founder, 2026-12-14: "This ticket should release thanks") put the
  four releases in scope; SR-003 kept the listing minimum at `1.5.16-beta.9` and added AC-007 (stable 1.5.16).

## Released

| What | Version | Where it stands |
| --- | --- | --- |
| AutoByteus beta | `v1.5.17-beta.1` | 27 assets, pre-release; Docker `:beta`; `v1.5.16` stays Latest and `:latest` |
| Application SDK (four npm packages) | `0.4.2` | `latest` on npm |
| Lead Radar | `v1.2.1` | GitHub release |
| Application list | `autobyteus/lead-radar` 1.2.1 | Published and verified |

No stable AutoByteus release was made.

## For Users

- Someone with Lead Radar 1.2.0 sees **Update 1.2.1** in Settings → Applications, on stable 1.5.16 and on the beta.
  Searches, drafts, settings and the saved key are kept. Do not remove the app first: removing it clears the saved key.
- Known gap of the beta: Codex run start was not exercised (founder's waiver).

## Verification

AC-001..AC-007 proven (table in `release-deployment-report.md`). AC-006 and AC-007 were run from the published listing on
the released `v1.5.17-beta.1` and `v1.5.16` servers with isolated data.

## Two Failures Found During The Releases, Both Fixed

- The SDK 0.4.2 dry run: two devkit tests depended on the version the release step rewrites (`TESTING.md` rule 15 now).
- The Lead Radar phone test: it assumed the unseen-reply dot would not appear; the product was right.

## Not Checked

A physical phone; the packaged desktop app's window; a real model provider or a real Tavily key (DEC-006); Codex.

## Follow-ups

`follow-ups.md`: FU-001..FU-005, none urgent.
