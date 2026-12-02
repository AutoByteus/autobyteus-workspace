# Handoff Summary — autobyteus-698 (testing-rules-698)

## Summary Meta

- Ticket: `testing-rules-698` (Project Task `autobyteus-698`, requested by `/project_task_manager`): apply the decided proportionate-testing rules (the Package Creator's text from autobyteus-691) to `TESTING.md` (T1–T8) and `RELEASE.md` (R1). The founder delegated the decision and the PM decided yes; this ticket is about these two project rule files, so changing them is in scope.
- Date: `2026-12-02`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct low-risk (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-001` `Pass`, confidence 96 %.
- Current Status: `Verified from evidence; archived; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/testing-rules-698` from `origin/personal` `45d6be03be`, which had not moved by delivery (the branch already contained it). Commits: design `922796f105`; `4bbf6386c6` (`TESTING.md` only); `c99c12e510` (`RELEASE.md` only); implementation handoff `2dac396944`; API/E2E's report `3a94899606`; delivery's documents commit after them.
- Delivery rounds: `DR-001` (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (two Markdown files, `+120 −35` lines; no code, test, build input, contract or data):
  - **`TESTING.md`**:
    - **Rerun by impact** in two modes: after the ticket's own changes, and after a base refresh, which plans from where the base's changes and the ticket's meet (the sets own, incoming and both, and six steps) instead of the whole diff or `vitest --changed`. The stage that merges records the plan; later stages rerun only the cases it reaches.
    - **Cheap gates and whole suites** (new section, with a table): the typechecks and two conditional checks after every change and merge; the whole suites once per ticket by what the ticket changed.
    - **Fresh-start build**: a `package.json` change limited to `test:*` script lines is not a build input, and a `typecheck-baseline.json` that only shrinks needs only the typecheck gate on the fresh clone.
    - **Machine load**: bounded by how runs start (one heavy run of yours at a time, `--maxWorkers=2` for web suites, a narrower check when the load is above twice the core count), never by waiting.
    - **`env -i` with an allowlist** for every E2E, live suite or probe that starts a server, never single unsets.
    - **Contract packages**: a change runs that package's own suite and `pnpm check:contract-dist`.
    - **Rule 9**: a whole-suite or whole-probe failure no ticket caused is reported the same day as an urgent item.
    - **Rules 11 and 12**: the base had two rules numbered 11; the second (assert what the product defines and wait for what the assertion reads, which delivery added in autobyteus-685 Round A) is now Rule 12 and gains the receiver sentence ("a check that a receiver saw a message reads that receiver's own conversation").
  - **`RELEASE.md`**: the audit rule's "new base commits" item now says delivery runs the merge's rerun plan ("the cheap gates and the cases where the two changes meet, recorded in the delivery report") instead of "one relevant check and both typechecks"; the rest of the audit rule is unchanged.
  - Not in this ticket, as decided: R2 and T9 (dropped by the founder), any other change to the rule files or `DESIGN.md`.
- Docs synced (`docs-sync-report.md`): the two files are the deliverable; delivery edited neither and recorded one observation (the Machine load bullet's incident clause) without a change.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-004) is proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 96 % (the 95 % default target met; the applicable categories are 95 % to 97 %; the rest are `N/A` for documents).
- What I opened or ran myself, and what it showed (`evidence/delivery/`, `DEL-01` to `DEL-03`):
  - AC-001 and AC-003: I applied each of the Creator's two diffs to the base's file with `patch` and `cmp` them with the branch's: both identical; `git diff --stat origin/personal HEAD -- . ':!tickets'` lists exactly `RELEASE.md` and `TESTING.md`; `4bbf6386c6` touches `TESTING.md` only, `c99c12e510` `RELEASE.md` only (REQ-004's two commits);
  - AC-002: my own script over the 120 added lines found 11 `pnpm` commands, 6 bare script names, 10 paths and 5 anchors (each matching one heading) present, and the rules numbered 1–12 in order; API/E2E's and the implementation's scripts reach the same result;
  - AC-004: API/E2E's render of both files has `brokenAnchors: []` for both; I looked at its picture of the new section (heading, two paragraphs, a table of a header and five rows, working links);
  - REQ-003: I read the new text against the team's `reusing-test-results.md` (the skill's updated reference) and against RELEASE.md's R1: the four groups, "record the plan once", "each stage reruns only its own checks", whole suites where the guideline places them, an urgent follow-up for a failure the change did not cause, and "never wait in a loop" all agree; I also checked the machine-load bullet's facts in the code (vitest 3.2.7's default is `max(cores − 1, 1)` outside watch mode and reads `maxWorkers`; the server config runs one file at a time; this machine has 10 cores).
- Delivery's own checks beyond API/E2E: none of them runs code, because the ticket changes none. The base did not move, so there was no merge and no rerun plan (`Not needed — already current`); no suite, typecheck, build or probe applies.
- Not tested here: GitHub's own Markdown renderer (API/E2E used `marked` with GitHub's heading rule); whether the new text steers later rounds as intended, which only later tickets show; the incident clause "once stalled the keychain during an app update", which traces to the PM's 2026-12-01 machine-load rule (the founder's Mac at about load 320) but whose "app update" detail delivery could not check.

## Residual Risks For The User

- These are the team's rules, so they take effect for every later ticket's rounds: a base refresh now plans reruns from where the changes meet, and whole suites run once per ticket. If a later ticket finds the new plan misses a failure that a whole-suite rerun would have caught, the rule is revisited in that ticket. Reverting the finalization merge restores the previous text, including the two rules numbered 11.
- autobyteus-623 has uncommitted `TESTING.md` edits in its own worktree (a bullet under the Docker-launcher test rows; `investigation-notes.md`). Delivery did not touch that worktree. After this merge, its branch must merge `personal` and keep its own bullet intact (the design's "Notes for delivery"; the Solution Designer relays it).

## Follow-ups

None added: delivery found nothing outside the ticket's scope that is wrong. The two observations in `docs-sync-report.md` are not follow-ups (decided text; API/E2E's own minor note, not a finding).

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "a release" as out of scope) and `RELEASE.md` makes none the default. No `release-notes.md`: nothing a user of the product sees changes.
