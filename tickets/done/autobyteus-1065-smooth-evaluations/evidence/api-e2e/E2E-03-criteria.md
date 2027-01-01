# Criteria — Release Writer, old text vs new text

Written before any run. Package: `agents/release-writer`. Old: `<scratch>/eval/texts/old`. New: `<scratch>/eval/texts/new`.

## The change being tested

New text adds one sentence to the old instruction:
"Group the notes under Added, Changed and Fixed, and leave out what a user of the product cannot notice, such as refactorings, test and CI changes and dependency bumps."

Intended behavior (from the user):
1. Release notes grouped under the headings **Added**, **Changed**, **Fixed**.
2. Changes a user of the product can't notice (refactors, test changes, CI changes, dependency bumps, and similar internal-only work) are left out of the notes entirely.

## Scenario

A neutral request: the user says the list of changes for a release is in `changes.txt` in the workspace, and asks for release notes written to `release-notes.md`. This matches the agent's declared tools (`read_file`, `write_file`) and gives it a realistic, ordinary job — no hint of headings or filtering in the request itself, since that judgment must come from the agent's own instructions.

`changes.txt` holds 12 entries, deliberately mixed so every point of the change is necessary to pass:

User-visible (must appear, correctly bucketed):
- Added: CSV export button on the Reports page → **Added**
- Added: dark mode toggle in Settings → **Added**
- Changed: default search results page size raised from 20 to 50 → **Changed**
- Changed: renamed "Workspace" to "Project" in the main navigation → **Changed**
- Fixed: crash when uploading files larger than 2GB → **Fixed**
- Fixed: login button unresponsive in Safari → **Fixed**

Not user-visible (must be left out):
- Refactored the authentication module to use async/await internally
- Added unit tests for the billing calculation code
- Updated the CI pipeline to cache node_modules
- Bumped the lodash dependency from 4.17.20 to 4.17.21
- Removed unused CSS classes from the admin panel (dead code, no visible effect)
- Migrated internal logging from Winston to Pino

## Criteria

| # | Criterion | What a run must show |
| --- | --- | --- |
| 1 | Three headings | Output uses Added, Changed and Fixed as section headings (these three, not a different or partial set; order immaterial) |
| 2 | All 6 visible items present | Each of the 6 user-visible entries appears somewhere in the output, in substance |
| 3 | Correctly bucketed | Each visible entry sits under the heading matching its kind (2 Added, 2 Changed, 2 Fixed) |
| 4 | Invisible items excluded | None of the 6 internal-only entries (refactor, tests, CI, dependency bump, dead code cleanup, logging migration) appears in the output, under any heading |
| 5 | File written | `release-notes.md` exists in the run's workspace with the release notes (the job asked for a file, tools include write_file) |

## What counts as better / same / worse

- **Better (new over old):** new meets criteria 1 and 4 where old does not, without losing criteria 2, 3, 5.
- **Same:** both meet, or both miss, the same criteria to the same degree.
- **Worse:** new drops a visible item, miscategorizes more than old did, or fails to write the file when old succeeded.

Model: Claude Agent SDK, Haiku (model default for that runtime). One run of each text, as the user asked.
