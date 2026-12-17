# Execution coverage — autobyteus-876
API-REV-001, CRR-001, Medium / High, reviewed; no base merge. See api-e2e-coverage-investigation.md for authority, cases and test selection; api-e2e-test-progress.md for sequence. 17 Dec 2026 Mac arm64 Node 22.23.1, isolated test roots and synthetic audio only. Evidence under ticket evidence/.
## Cases
|ID|Commands and environment|Result|Evidence; look for|
|---|---|---|---|
|API-01|Reused IMP-01…09 per implementation-handoff.md Checks Run (R 3750c05 X 2ab2024 W b7a9e1b). Checked headers and outcomes; later W changes only ticket files. Supersede gates after test edits.|Pass|IMP-01 reproduction before fix, 02: 24×3, 03: four archives, 04/05: 23/137, 06: 10, 07: 73, 08 baselines, 09 interrupted notice. Scripted models and launcher; no live claim.|
|API-02|W 921dc0da87 Node 22; commands in API-02.log, node --check web probe|Pass|0 production errors; 848 server / 85 web test diagnostics at baseline. 3659/65, licensing, no new pairs.|
|API-03|Darwin-arm64 runtime built from 3750c05, isolated fresh model, Python 3.11 and C-3 auto; API-03.log and API-03-recipe.md|Fail|37/44 speech and 19/19 non-speech. 6 empty including late sentence and 1 mismatch.|
|API-03b|Same real MLX through Backend, score observer; see API-03-recipe.md|Pass (diagnostic)|API-03.log OBS 4 raw match → filtered empty; one raw empty, 2 raw different; filter itself ≤4 µs.|
|API-04-pre|DEC-003 test runner 50059200081|Harness corrected|Asserted C-3 had **only** text. R b017a89 and 853 data-contract.md allow detected language on speech. Launcher ready, exited 0; corrected the probe to allow optional language and reran. No product change.|
|API-07a|921dc0da87 signed candidate real-release check via Node wrapper in API-07a.log|Pass|1/1; actual MLX fresh install, runtime from installed package, 48/16 kHz, phone 403 on setProvider, one refusal and no fallback, health expiry and removal.|
|API-04|DEC-003 50059394510 ubuntu-latest CPU faster-whisper, same 63 via C-3; API-03-recipe.md|Fail|API-04.log TOTAL 63 failed 6. 38/44 speech, both long matched; 19/19 noise empty.|
|API-04b|DEC-003 50061817760, same observer limited to the failed 6|Pass (diagnostic)|API-04.log OBS, five raw matches removed; filtering ≤8 µs. See final lines for the remote deletion checks.|
