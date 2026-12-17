# Execution coverage — autobyteus-876
API-REV-001, CRR-001, Medium / High, reviewed; no base merge. See api-e2e-coverage-investigation.md for authority, cases and test selection; api-e2e-test-progress.md for sequence. 17 Dec 2026 Mac arm64 Node 22.23.1, isolated test roots and synthetic audio only. Evidence under ticket evidence/.
## Cases
|ID|Commands and environment|Result|Evidence; look for|
|---|---|---|---|
|API-01|Reused IMP-01…09 per implementation-handoff.md Checks Run (R 3750c05 X 2ab2024 W b7a9e1b). Checked headers and outcomes; later W changes only ticket files. Supersede gates after test edits.|Pass|IMP-01 reproduction before fix, 02: 24×3, 03: four archives, 04/05: 23/137, 06: 10, 07: 73, 08 baselines, 09 interrupted notice. Scripted models and launcher; no live claim.|
