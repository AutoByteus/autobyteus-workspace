# API/E2E execution coverage — autobyteus-880
Round 1 · SR-007 / IR-003 · Medium / Low · direct route.
## Tested builds and environments
E1: fff11fbfbf (same code as 4c7f044695), assigned worktree root on Darwin arm64, Node 22.23.1 / pnpm 10.28.2. E0: retained checks, same host, commits below. No provider keys or live gates. Commands from root, receipt headers give full arguments. Files relative to evidence/.
## Cases
|ID|Criteria and boundary|Command / steps|Environment|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|---|
|API-01|001–005 native loop, executor, log, card, scope|Reused commands per implementation-handoff §Checks Run and corresponding receipt headers. CRR-001 A: core vitest run tests/unit/{memory,agent} tests/integration/{agent,memory}.|E0|Pass|IMP-01-probes-before.txt → IMP-06-probes-after.txt native 30281 rows (16a4ea661c → 5921a2f815); IMP-02-native.txt (d042e86f25, 117 tests, history replaced by IMP-14-long-history.txt, 391f5440c9, 7 tests); CRR-001-checks.txt A (851c7582d7, 1123 pass, 26 skips not counted); IMP-11-preview.txt failure row only (391f5440c9); IMP-19…27 txt (4c7f044695) retained path identity, typechecks 0 prod, IMP-23-failure-card.txt 5 passed, all project gates.|Compared 391f5440c9 native src/tests with HEAD, no delta; d042e86f25 differs only in superseded history test; 4c7f044695→HEAD ticket only. No credit for superseded work.|
