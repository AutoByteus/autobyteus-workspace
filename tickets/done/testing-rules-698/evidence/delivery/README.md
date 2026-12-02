# Delivery evidence — autobyteus-698 (testing-rules-698), DR-001

Checks the Delivery Engineer ran on the branch tip `3a94899606` (design `922796f105`, `4bbf6386c6` TESTING.md, `c99c12e510` RELEASE.md, implementation handoff `2dac396944`, API/E2E's report `3a94899606`), base `origin/personal` `45d6be03be` (unmoved, contained in the branch). Documents only: no suite, build or probe applies, so none was run. macOS arm64; the commands are shell, `patch`, `cmp` and Python 3. API/E2E's evidence is in `../api-e2e/` (API-001 to API-003), the implementation's in `../implementation/` (IMP-01).

| File | Check | What it shows |
| --- | --- | --- |
| `DEL-01-ac001-ac003.txt` | each file equals the base plus the Creator's diff (`patch` on the base's file, `cmp` with the branch's); the branch's diff outside `tickets/`; which commit touches which file | `TESTING.md` and `RELEASE.md` both `identical`; the diff outside `tickets/` is exactly those two files, `+120 −35`; `4bbf6386c6` touches `TESTING.md` only and `c99c12e510` `RELEASE.md` only; RELEASE.md has one hunk |
| `DEL-02-ac002-references.txt` | every `pnpm` command, bare script name, path and anchor in the 120 added lines exists (a script of mine, not API/E2E's or the implementation's); TESTING.md's rule numbers | 11 commands (2 placeholders skipped), 6 bare script names, 10 paths, 5 anchors (each one heading): all `ok`; rules `[1 … 12]` |
| `DEL-03-machine-load-claims.txt` | the Machine load bullet's factual claims | vitest 3.2.7 (web) uses `max(cores − 1, 1)` outside watch mode and reads `maxWorkers`; the server config has `pool: "forks"` and `fileParallelism: false`; this machine has 10 cores (twice is 20); root `test:e2e` runs the server's `tests/e2e`; the case-ID guard and its spec exist. The server's vitest 4.1.12 default is API/E2E's reading (`API-002-claims.txt`), not repeated |

What delivery opened itself (not only the report's summary):

- **The whole diff** of both files against the base (`git diff origin/personal HEAD`): `RELEASE.md`'s one hunk replaces "one relevant check on the merged state, and both typechecks … step 5" with the merge's rerun plan and leaves the rest of the audit rule as it was; `TESTING.md`'s seven hunks are the ones the proposal names (T1 to T8, T3 and T6 small).
- **The old and new text against the team's `reusing-test-results.md`** (the skill's updated reference): TESTING.md's base-refresh step 1 is the reference's group 1 (cheap whole-tree checks), steps 2 and the "both" set its group 2 (files resolved by hand and changed by both), step 3 its group 3, step 4 its group 4; "record the plan once", "each stage reruns only its own checks", whole suites where the guideline places them, a failure the change did not cause reported as an urgent item, and "never wait in a loop" all appear. TESTING.md adds two things the reference leaves to the guideline: step 5 (which changes rerun a layer's own tests) and step 6 (the lists both sides add to).
- **API/E2E's picture** `../api-e2e/API-003-cheap-gates-section.png`: "Cheap gates and whole suites" renders with its heading, two paragraphs, a table of a header and five rows of two cells, the "Choosing the path" and "Machine load" links, and the next heading, "Fresh-start build"; `API-003-render-check.txt` has `brokenAnchors: []` for both files.
- **Nothing else in the repository points at what was removed or renumbered**: no file outside the ticket cites the old six steps, a "validation ledger" or "Rule 11"; the anchors other files link to still match one heading.

Not run, with the reason:

- **No suite, typecheck, build, fresh-start build or probe**: the branch changes two Markdown files and no code, build input, test, contract or data (`git diff --name-only origin/personal HEAD -- . ':!tickets'` lists only them); `TESTING.md`'s own rule for a merge (cheap gates, the cases where the two changes meet) has nothing to run when no code changed and no base commit came in.
- **GitHub's own Markdown renderer**: nobody used it; API/E2E rendered both files with `marked` (GFM, GitHub's heading rule).
