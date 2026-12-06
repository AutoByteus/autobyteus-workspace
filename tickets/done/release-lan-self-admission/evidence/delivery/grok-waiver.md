# Grok release-smoke waiver — v1.5.15-beta.11 only

- Authority: the user, relayed by `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`) to the Solution Designer, which recorded it in `handoff.md` ("Decisions resolved by the user", item 1).
- Recorded word for word (the PTM's relay of the user's decision):

  > **Grok CLI smoke check:** not installed on this Mac. User has approved waiving the Grok smoke-check for this beta release — note this explicitly in the release notes/record as a known gap, don't block the release on it.

- Applied narrowly (RELEASE.md, Release smoke check: "the user explicitly waiving a named runtime at the release decision"):
  - Only the three `grok` scenarios of `scripts/release_smoke.py`. Claude, Codex, Antigravity and AutoByteus must still pass, and did (10 of 10).
  - This beta, `v1.5.15-beta.11`, only. It is not a standing waiver and does not cover any later beta or a stable release.
  - The reason shown by the smoke is `not available: grok not on PATH` for all three Grok rows; no Grok scenario ran and none failed for another reason.
- Listed as a known gap in the release notes (`release-notes.md`).
