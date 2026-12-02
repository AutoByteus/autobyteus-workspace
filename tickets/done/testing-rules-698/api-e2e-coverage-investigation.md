# API/E2E Coverage Investigation — autobyteus-698 (testing-rules-698)

- Package: requirements-doc.md (REQ-001…004, AC-001…004), design-spec.md (SR-001), implementation-handoff.md (IR-001,
  head `2dac396944`, base `origin/personal` `45d6be03be`), the Creator's diffs in `source/`.
- Classification: Small / Low, direct route, documents only (TESTING.md, RELEASE.md).
- Testing guideline: `TESTING.md` itself (the subject). I own it (design, Owners), so the text review is mine.
- Shared reference the text must agree with (REQ-003): the team's `shared/reusing-test-results.md`.

## What must be proven and how

| Case | Proves | How (independent of the implementer's IMP-01) |
| --- | --- | --- |
| API-001 | AC-001, AC-003, REQ-004 | apply `source/TESTING.proposed.diff` and `source/RELEASE.proposed.diff` with `patch` to the base's files and `cmp` with HEAD; the diff outside `tickets/`; each commit's files |
| API-002 | AC-002, REQ-003 | my own script over the added lines: every `pnpm` command and script (root, `-C <package>`, the three contract packages for `<package>`), every backticked path, every `](#anchor)` against GitHub slugs of the headings, the rule numbering, and the Rule references. Then the text's factual claims (root `test:e2e`, server file parallelism, vitest's default workers, the core count, the case-ID spec), repository references to removed text, and a read of the text against `shared/reusing-test-results.md` |
| API-003 | AC-004 | render both files with `marked` (GFM) and GitHub heading IDs; check every in-page link and the new table; look at the rendered new section and "Rerun by impact" in a browser at 1440 wide |

No code, build input or suite is touched: no repository suite or fresh-start build applies (TESTING.md § Fresh-start build:
documents are not build inputs). Existing tests: none cover these files.
