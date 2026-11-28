# Implementation Handoff — release-hold-fixes-670 (autobyteus-670)

## Upstream Package

Paths are relative to the ticket folder `<worktree>/tickets/in-progress/release-hold-fixes-670`.

- Requirements: `requirements-doc.md`, approved, SR-001 (REQ-001, REQ-002, AC-001…003).
- Investigation: `investigation-notes.md`. Design: `design-spec.md` (D-1, D-2). History: `solution-revision-record.md`.
- Worktree `<worktree>`, branch `codex/release-hold-fixes-670`, base `origin/personal` @ `730ccd18bb`, design commit
  `735e66c83d`.

## Summary

**Implementation Complete, IR-001.** Ready for API/E2E (the direct route). This is not delivery or a release.

- `e4b7fba56b` makes three changes:
  - D-1: `autobyteus-web/demo/graphql/unreachable-operations.json` gains `"SetUsageLimitSwitchEnabled": "settings"`,
    after `SetUpdateChecksEnabled`;
  - D-2: `autobyteus-web/components/settings/nodes/NodeRow.vue` changes the sandbox label's `text-[11px]` to
    `text-[0.6875rem]`;
  - the `NodeRow.spec.ts` sandbox-label case also pins the rem class and the absence of a px class.
- The docs commit after it holds this handoff, the record and the evidence.

## Routing

- `task_size`: Small; `architectural_risk`: Low, unchanged.
- Next: `/api_e2e_engineer`.
- No Design Impact. The escalation trigger did not fire: the demo build's own check names no other operation, and the
  font audit names no other file.

## Validation (`evidence/implementation/IMP-001-checks.md`)

- **Red on the base:** the coverage spec and the font audit fail (2 of 10) and pass after the fix. The `NodeRow` class
  assertion fails with the base's `NodeRow.vue`.
- **AC-001:** `prepare-demo-web.sh --build` from a fresh `--no-local` clone with only `pnpm install --frozen-lockfile`
  ran to the end: "The demo answers all 265 compiled operations".
- **AC-002:** the font audit passes, and the label is `0.6875rem` = 11 px at the default Text size (root 100%).
- **AC-003:**
  - the web typecheck has 0 production errors and tests at baseline;
  - `test:nuxt --run`: 6399 passed;
  - `test:electron --run`: 543 passed, run with a 1-minute load average of 39–45;
  - both guards, the literal audit and `check:contract-dist` pass.

## Self-Review

- **Diff:** 6 lines added and 1 removed, in 3 files. No behavior change, and no check is loosened.
- **D-1:** the list stays alphabetical and is valid JSON. The reason key `settings` is the one its siblings use.
- **D-2:** only the size class changes, and the look is identical at the default Text size.
