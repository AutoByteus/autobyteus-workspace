# API/E2E test progress
See api-e2e-execution-coverage-report.md, api-e2e-coverage-investigation.md.
|UTC|ID|Event|Result|Note|
|---|---|---|---|---|
|2027-01-01T14:46:59Z|R1|Started|-|IR-001 evidence verification|
|2027-01-01T14:46:59Z|R1|Completed|Pass|Header, excerpts and diffs|
|2027-01-01T14:46:59Z|R2|Started|-|IR-001 evidence verification|
|2027-01-01T14:46:59Z|R2|Completed|Pass|Header, excerpts and diffs|
|2027-01-01T14:46:59Z|OTH|Started|-|catalog others|
|2027-01-01T14:48:07Z|OTH|Checkpoint|-|core, prepare, integration and native history green|
|2027-01-01T14:51:07Z|OTH|Completed|Pass|all layers; fixture started/stopped|
|2027-01-01T14:51:07Z|BUILD|Started|-|fresh production /mobile|
|2027-01-01T14:51:35Z|BUILD|Completed|Pass|production|
|2027-01-01T14:51:41Z|MSP-836|Checkpoint|-|A isolated setup|
|2027-01-01T14:52:16.140736Z|MSP-836-1|Started|-|A|
|2027-01-01T14:52:22.285837Z|MSP-836-1|Completed|Pass|A|
|2027-01-01T14:52:22.286486Z|MSP-836-2|Started|-|A|
|2027-01-01T14:52:25.207751Z|MSP-836-2|Completed|Pass|A|
|2027-01-01T14:52:25.208260Z|MSP-836-3|Started|-|A|
|2027-01-01T14:52:28.695374Z|MSP-836-3|Completed|Pass|A|
|2027-01-01T14:52:28.696276Z|MSP-836-4|Started|-|A|
|2027-01-01T14:52:32.470100Z|MSP-836-4|Completed|Pass|A|
|2027-01-01T14:52:32.471340Z|MSP-836-5|Started|-|A|
|2027-01-01T14:53:06.650931Z|MSP-836-5|Completed|Fail|A|
|2027-01-01T14:53:27Z|MSP-836|Checkpoint|-|B isolated setup|
|2027-01-01T14:54:02.479171Z|MSP-836-5|Started|-|B|
|2027-01-01T14:54:07.510832Z|MSP-836-5|Completed|Pass|B|
|2027-01-01T14:54:15Z|GATE|Started|-|IDs, catalog, licensing, hygiene, cycles and typechecks|
|2027-01-01T14:55:17Z|GATE|Checkpoint|-|IDs, catalog, licensing, hygiene and ticket cycles passed, types in progress|
|2027-01-01T14:56:26Z|GATE|Checkpoint|-|web type baseline passed, server typecheck in progress|
|2027-01-01T14:57:19Z|GATE|Completed|Pass|both types green at baselines; secret scan on evidence commit at handoff|
