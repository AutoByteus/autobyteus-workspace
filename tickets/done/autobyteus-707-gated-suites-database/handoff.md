# Handoff — autobyteus-707 → implementation (direct route, Small / Low)

- Task autobyteus-707; worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-707-gated-suites-database`, branch `codex/autobyteus-707-gated-suites-database`, base `origin/personal` @ `f63dbee98d`. Finalization `personal`, no release.
- Priority: autobyteus-219 first; 707 must not delay 219 (PM).
- Goal: gated suites read the database the server really opens (one exported naming rule); audit every gated, live or probe suite for 623's changed behaviors (classes a–f); fix test-side; report hidden regressions; stop on a product defect.
- Evidence: `IMP-25-merge-personal-9a77fba5bc.log` (688, run 3).
- Rules: env -i allowlist; test data only; one heavy run at a time, no wait loops; no Docker against the real daemon; one result per round.
- Route: 2026-12-02 → `/implementation_engineer` (rule: Medium-or-smaller, Low risk).
