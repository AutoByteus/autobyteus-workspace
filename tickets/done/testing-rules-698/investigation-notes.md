# Investigation Notes

## Meta

- Package: `testing-rules-698`. Task autobyteus-698 applies the decided proportionate-testing rules (autobyteus-691) to the project's TESTING.md and RELEASE.md.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/testing-rules-698`, branch `codex/testing-rules-698`, base `origin/personal` @ `45d6be03be`.
- Sources, copied into `source/`:
  - the Package Creator's `testing-md-proposal.md`, `TESTING.proposed.diff` and `RELEASE.proposed.diff`, from `/Users/normy/autobyteus_org/autobyteus-agents/tickets/in-progress/proportionate-testing/`, made against `9c8ed2856e`;
  - the team's `agent-teams/software-engineering-team/shared/reusing-test-results.md`, read on autobyteus-agents `origin/main`.

## Findings

- **Base movement.** TESTING.md and RELEASE.md are unchanged between `9c8ed2856e` and `45d6be03be` (`git log` and `git diff` are empty). Both diffs apply cleanly with `patch`, with no offset or fuzz. The founder's checkout has no uncommitted changes to either file.
- **Every command and path the new text names exists on `origin/personal`:**
  - commands: the web and server `typecheck`, `codegen:check`, `guard:web-boundary`, `guard:localization-boundary` and `audit:localization-literals`; `test:nuxt`, `test:electron` and `test:e2e:mobile-shell`; `autobyteus-ts test`; the server `test:unit` and `test:integration`; the root `check:contract-dist`, `test:e2e` and `test:conversation-order`; each of the three contract packages' own `test`;
  - paths: `autobyteus-web/tests/e2e/mobile-shell-case-ids.mjs`, `autobyteus-server-ts/tests/setup/`, `tests/e2e/helpers/`, `autobyteus-web/tests/e2e/fixtures/`, `released-migration-order.json`, `test-support/`, `pnpm-lock.yaml`;
  - anchors: `#choosing-the-path`, `#environments-credentials-and-data`, `#test-vault` and `#fresh-start-build` (the new `#cheap-gates-and-whole-suites` is created by T2).
- **Numbering.** TESTING.md has two rules numbered 11, at lines 568 (PowerShell launcher) and 574 (assert what the product defines). T8 makes them 11 and 12. No other file refers to TESTING.md's Rule 11 (line 99's "rule 11" is DESIGN.md's). RELEASE.md:108 refers to "Rerun by impact step 5", which R1 replaces; nothing else refers to that step number.
- **Agreement with the team's shared rule.** The project's base-refresh steps refine the shared file's four groups:
  - group 1 (cheap whole-tree checks) → steps 1 and 6;
  - group 2 (resolved files) → step 2 ("both", resolved files included);
  - group 3 (own tests the base changed) → step 3;
  - group 4 (incoming tests of own code) → step 4;
  - the shared file's "shared foundation" sentence → step 5.

  Both say to record the plan once, where the stage records its results, and that later stages reuse it. Both say whole suites run where the guideline places them (T2), never a wait loop (T4), and that a failure no ticket caused becomes an urgent item (T7, shared "A failure the change did not cause"). No contradiction was found.
- **autobyteus-623** has uncommitted TESTING.md edits in its own worktree (a Docker-launcher bullet). That worktree is not touched. Its Solution Designer is told when this merge lands.
