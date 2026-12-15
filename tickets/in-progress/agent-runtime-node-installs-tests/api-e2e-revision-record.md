# API/E2E Revision Record · agent-runtime-node-installs-tests

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative. This record keeps the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer handoff (direct route, Small / Low), Round 1 | SR-001, SR-002 (solution), ARCH-REV-001 (architecture review), IR-001 (implementation), CRR-001 (code review) | N/A | Pass / 95.3% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the node-installs harness start PATH (the node-installs tests stop reading the machine's installed agent runtimes)

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, Round 1 (Task autobyteus-108 / Task 98 Round 13, urgent), with the user's standing rule DEC-004; code review CRR-001 (Pass 10/10 in all 11 categories, no findings, review commit `a59fca8395`) arrived during setup
- Triggering finding or case IDs: none (first round)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002; ARCH-REV-001; IR-001; CRR-001; delivery `N/A`
- Why this baseline was recorded: first completed validation result of the ticket
- Coverage decisions or durable test paths changed: none by me. The implementer's one test-support path (`autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts`, +4 −1) judged `Still Valid`: the target file goes from 14 failed / 12 passed to 26 passed in an image that holds the runtimes (API-06), passes with the runtimes really absent (API-09), every start PATH lists only test-created folders (API-08a), no program outside the temp root starts (API-08b), and my mutants of the PATH fail exactly the same 14 cases (API-07). The real lookup keeps its tests (`node-installs-files.test.ts`; S1, S2, S4 fail exactly its case). Two gaps outside the ticket are recorded as FU-002 (the policy test still starts the machine's runtimes) and FU-003 (the relative-folder guard of the lookup is unpinned, S3) rather than as new tests, because a new test after an independent code review would reopen it (DEC-004).
- Cases added, changed, removed, or rechecked: API-01 to API-16 (see the report's Cases table); no implementer result was reused: every implementer claim was rerun first hand at the validated commit (the files at the base and at HEAD, the mutations, the start-PATH probe, the runtime-less run, the folder, the unit suite by case, the cycle and typecheck results); added by me: the inventory and scope oracle (API-03), 14 own mutants of the harness PATH and the lookup (API-07), a start-PATH recording and a child-process recording (API-08a, API-08b: the base's 14 failing cases ran the machine's `claude`, `codex`, `grok` 62 times; HEAD runs 0 outside the temp root), a runtime-less `/usr/bin` view in a private mount namespace (API-09), the `runtime-management` server-unit layer and folder (API-10), the whole unit suite at HEAD with the failing files compared with the base and the ETag flake characterized at both commits (API-11a to API-11d), the check that the gated container e2e cannot run (API-12), the rest of the `others` group (API-13a to API-13f), the strict cycle check on HEAD (API-14a)
- Commands, environment, fixture, or broader-validation delta: a fresh clone of `a59fca8395` (product tree `a73084b7e9`) in a loopback-only, unprivileged, capability-free sandbox (`/tmp/api108r13`, removed); frozen install; cycle check first, then catalog, licensing, hygiene; both typechecks; the three files at the base (detached) and at HEAD in the image (runtimes in `/usr/bin`); the runtimes absent through a private mount namespace; the whole `pnpm test:unit` (802 s) and its four failing files at the base; the always-run `others` group.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all sections); `api-e2e-execution-coverage-report.md` (all sections); `api-e2e-test-progress.md`; `follow-ups.md` (FU-001 evidence appended, FU-002 and FU-003 added); `evidence/API-*.log` and `evidence/API-scripts/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.3% overall (97 / 97 / 93 / 95 / 96 / N/A / 94); no applicable category below 90%
- New or remaining failure IDs: none (`Fail`: none). Non-green cases, each closed with a cause: the 5 failures of the whole unit suite (four files, all known on the base: corepack offline, the image marker `/opt/autobyteus/system-level`, `/System` on Linux, the ETag flake autobyteus-55 FU-009); `native-input-history` (known red since round 6; module deleted by `c17a11f2ef`; API-13f; Task autobyteus-827); API-12 (`Not Tested`, no Docker and no network; no criterion depends on it)
- Recommended owner: `/delivery_engineer` (Pass on the direct Small / Low route; no test-code review required)
- Remaining risks, blocked evidence, or untested scope: the real image-copy lookup on a real image node (the gated container e2e, unchanged) did not run; the policy test still starts the machine's own runtimes (FU-002, unchanged by this ticket); the lookup's relative-folder guard is unpinned (FU-003); `web-probe` not run; Linux aarch64 and Node v22.23.5 only, no second non-image machine; the strict module-cycle run on delivery's own merge is delivery's (the strict check on HEAD passes with `origin/personal` `e6a31694c9` as an ancestor)
