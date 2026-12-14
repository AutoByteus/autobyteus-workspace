# API/E2E Revision Record · module-dependency-r8-devkit-close-timeout

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative. This record keeps the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer handoff (direct route, Small / Low), Round 1 | SR-001, SR-002 (solution), ARCH-REV-001 (architecture review), IR-001 (implementation), CRR-001 (code review) | N/A | Pass / 95.2% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the devkit close-timeout move

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, Round 1 (Task autobyteus-101 / Task 98 Round 8), with the user's standing rule DEC-004; code review CRR-001 (Pass, no findings) arrived during setup
- Triggering finding or case IDs: none (first round)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002; ARCH-REV-001; IR-001; CRR-001; delivery `N/A`
- Why this baseline was recorded: first completed validation result of the ticket
- Coverage decisions or durable test paths changed: none by me. The four implementer cases in `autobyteus-application-devkit/tests/autobyteus-engine.test.mjs` judged `Still Valid`. One coverage gap found and recorded as follow-up FU-002 instead of added (the `Application process did not close within Nms.` branch of `waitForDevelopmentShutdown`: wiring mutations W1 and W4 survive every durable case; my probe sees both).
- Cases added, changed, removed, or rechecked: API-01 to API-14 (see the report's Cases table); the plan's conditional durable case did not become a test; added during execution: API-05h2, API-08a2, API-08d, API-09d0, API-09d1, API-09e, API-09f, API-10e, API-12
- Commands, environment, fixture, or broader-validation delta: a fresh clone of `62483d16e6` in a loopback-only, unprivileged sandbox; the SDK release workflow's `verify` job commands in the job's order (TESTING.md "Fresh-start build" applies; the implementer had judged it not triggered); base-vs-HEAD runs of the devkit `test` script (117 vs 121) in one clone; real-engine runs against the repository's built server (`test:engine-config`, the three sample applications' `validate`, `start` with three signals, and a real engine frozen with SIGSTOP and force-stopped at 15000 ms), HEAD and base identical

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Independent Group Pick, Union, basis, inventory, Planned Cases, cases added during execution, durable coverage decision, Not Tested, Ambiguities); `api-e2e-execution-coverage-report.md` (all sections); `api-e2e-test-progress.md`; `follow-ups.md` (FU-002, FU-003); `evidence/API-*.log` and `evidence/API-scripts/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.2% overall (98 / 98 / 95 / 93 / 95 / N/A / 92); no applicable category below 90%
- New or remaining failure IDs: none (`Fail`: none). Follow-ups: FU-002 (not urgent), FU-003 (known red already sent, Task autobyteus-827)
- Recommended owner: `/delivery_engineer` (Pass on the direct Small/Low route)
- Remaining risks, blocked evidence, or untested scope: the engine used is the repository's server, not an extracted released AutoByteus (TESTING.md Rule 13); `pnpm application-sdk:verify-packed` and the `npm@^11.5.1` leg of the publish-step unittest need the npm registry (tarball content, packed modules and packed CLI checked instead); the `web-probe` `native-video-node.mjs` file needs `ffmpeg` and a phone; Linux aarch64 only; the strict module-cycle run on the integrated merge is delivery's

Keep prior entries. Add a new entry for later rework instead of rewriting history, except to correct a factual error.
