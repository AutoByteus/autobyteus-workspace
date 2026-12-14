# Codex waiver — beta v1.5.17-beta.1 (autobyteus-830), 2026-12-14

- **Given by the founder, verbatim, to the delivery engineer on 2026-12-14:** "Waive codex please"
- **In answer to:** the delivery engineer's report that the release smoke check had failed on Codex only, on the
  account's usage limit, with three options; the first was "Waive Codex for this beta, for usage-limit failures only".
- **Scope as applied:** Codex for `v1.5.17-beta.1` only, and usage-limit failures only. Any other failure, on Codex or
  another runtime, still stops the release.
- **The condition was met.** The smoke on `49738e5299` exited 1 with 11 of 14 rows passed: Claude 3/3, Grok 3/3,
  Antigravity 2/2, AutoByteus 2/2. Codex 0/3, each with "You've hit your usage limit ... try again at Dec 19th, 2026
  11:26 AM" (`evidence/delivery/release-smoke-v1.5.17-beta.1-attempt-1.txt`).
- **What stays untested:** Codex run start on the state this beta is cut from. No Codex-named source file changed
  since `v1.5.16`. Codex last passed the release smoke for `v1.5.16-beta.11` (2026-12-13, `7b530f914f`,
  `tickets/done/autobyteus-820-settings-after-switch/`).
- **In the release notes:** the beta's GitHub release body names it as a known gap.
