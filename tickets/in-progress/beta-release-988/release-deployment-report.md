# Release report: beta v1.5.22-beta.1 (autobyteus-988)

**Status: Blocked before the tag.** The release smoke check failed on Codex (usage limit). Nothing was tagged,
pushed or published.

## Release / Publication / Deployment Scope

`Release Requested`: publish the next beta from `personal` with autobyteus-979 and autobyteus-204. No software
change. Docs sync, handoff summary and verification from a validated package do not apply; the release guide's
checks are the verification.

## Project Release Guide

- Guide: `RELEASE.md`, last changed in `31fc108e61`.
- Deviations: none.
- Proposed guide fixes: none.

## Pre-Tag Checks

Full results: `evidence/pretag-checks.md`. All passed except one:

- **Release smoke check: exit 1.** All three Codex rows stopped with Codex's "You've hit your usage limit ...
  try again at Jan 2nd, 2027 11:33 PM". Claude, Grok, Antigravity and AutoByteus rows passed (12 of 15).
- Classification: the provider account's quota, not our code. The guide ("Release smoke check"): a quota refusal
  is handled like a runtime that cannot run, so wait for the reset, or the user waives that runtime for this
  release and the waiver is recorded. The standing Grok waiver does not cover Codex. No waiver was given.

Facts for that decision:

- Since `v1.5.21`, no file of the Codex backend and no skill code changed. Under `agent-execution` the only
  changed file is the AutoByteus backend's tool resolver.
- The Codex rows passed in the `v1.5.21` pre-tag smoke earlier on 2026-12-27.
- The smoke's Codex rows run skills. They do not test account switching. autobyteus-979's evidence covers its
  Codex side with the real Codex program on a scripted model and with real accounts read only; no vendor saw a
  real switch.
- Waived, what stays unchecked for this build: a real signed-in Codex turn (new run and restore, new team
  member, same-named skill).

Not done, because they are the user's to decide: switching or signing in another Codex account, buying credits.

## Provider Terms (QR-003)

Read by the Solution Designer on 2026-12-27 (`evidence/terms-before-release.md`): nothing changed, and no page
forbids by name what autobyteus-979 does, so the terms do not hold back the tag. No page approves a switch at a
usage limit by name either; OpenAI's and xAI's sentences on circumventing rate limits could be read against it.

## Release Decision

- Decision: `Beta`, decided by the user on 2026-12-27 (`release-request-handoff.md`). Not yet carried out.
- Task read again by the Solution Designer during the checks: no new comment; version, scope and limits
  unchanged.

## Version / Tag / Release Commit

- Next version: `1.5.22-beta.1` (`release_versions.py next-beta`, taken again at 12:16). No release commit, no tag.

## Repository Finalization

- Checked state: `b1339d12ed`; `origin/personal` still there at 12:16. Local branch
  `finalize/beta-release-988` points at it.
- Request and report documents: local branch `release/autobyteus-988-beta`, not pushed.
- The user's checkout: not touched; nothing was pushed.
- Repository finalization status: `Blocked`.

## Release / Publication / Deployment

- Applicable: `Yes`. Result: `Blocked`. No pipeline was triggered.
- Release notes are prepared in `release-notes.md`. With a waiver they also list it as a known gap.

## To Resume

1. Waiver: the user waives the Codex rows for this release in his own words (recorded here verbatim). Then, if
   `origin/personal` is still `b1339d12ed`, the other results stand and the release can be cut.
2. Or quota: after the reset, or once the Codex login on this computer has quota again (the user's action), run
   the release smoke again and continue.
3. If `personal` has moved, run the pre-tag checks again on the new state.

## Post-Finalization Cleanup

Not yet. The release worktree (with installed dependencies and build output), the two local branches and this
run's temporary folders are kept for the resume.

## Final Status

- Verification complete: `No`.
- Release and rollout complete: `No`.
- Unresolved blocker: Codex usage limit; waiver or quota needed.
