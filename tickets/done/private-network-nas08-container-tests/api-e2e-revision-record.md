# API/E2E Revision Record · private-network-nas08-container-tests

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative. This record keeps the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer handoff (direct route, Small / Low), Round 1 | SR-001, SR-002 (solution), ARCH-REV-001 (architecture review), IR-001 (implementation), CRR-001 (code review) | N/A | Pass / 95.5% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the NAS-08 container stand-in (the two resolver tests stop reading the machine)

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, Round 1 (Task autobyteus-107 / Task 98 Round 12, urgent), with the user's standing rule DEC-004; code review CRR-001 (Pass 10/10 in all 11 categories, no findings, review commit `070d4f121e`) arrived during setup
- Triggering finding or case IDs: none (first round)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002; ARCH-REV-001; IR-001; CRR-001; delivery `N/A`
- Why this baseline was recorded: first completed validation result of the ticket
- Coverage decisions or durable test paths changed: none by me. The implementer's one test path (`autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts`, +5 −0) judged `Still Valid`: the six cases go from 2 failed / 4 passed to 6 passed in a container (API-06), pass with the marker really absent (API-08a/b), and my mutants M1..M4 of the stand-in fail exactly the two NAS-08 cases (API-07). The container state keeps its own test (`private-network-role.test.ts:95`, API-09a, source mutants S1/S2). The one gap (no test pins the composition's wiring of the real detection, S3) is recorded as FU-002 (not urgent) rather than a new test, because a new test after an independent code review would reopen it (DEC-004).
- Cases added, changed, removed, or rechecked: API-01 to API-17 (see the report's Cases table); no implementer result was reused: every implementer claim was rerun first hand at the validated commit (the file at the base and at HEAD, the mutations, the marker-absent run, the role test, the folder, the unit suite by case, the cycle and typecheck results); added by me: the inventory and scope oracle with the isolation settings (API-03), 10 own mutants of the stand-in and the source (API-07, API-07b), two methods for the marker-absent run (API-08a mount namespace, API-08b preload), a leak probe of the REAL module with the consumers' tests and a `--no-isolate` control (API-10), the whole unit suite at HEAD with the failing files compared with the base and the ETag flake characterized at both commits (API-11a/b/c), the `remote-collaboration` server-unit layer (API-09c), the two-server e2e on a built server (API-12), the mDNS attempt, its control and its relevance (API-13), the rest of the `others` group (API-14), the strict cycle check on HEAD (API-15a)
- Commands, environment, fixture, or broader-validation delta: a fresh clone of `070d4f121e` (product tree `0529a7fe98`) in a loopback-only, unprivileged, capability-free sandbox (`/tmp/api107r12`, removed); frozen install; cycle check first, then catalog, licensing, hygiene; both typechecks; the changed file at the base (detached) and at HEAD in the container (`/.dockerenv` present); marker absent through a private mount namespace and a preload; one invocation of the changed file with ten consumers and a probe of the real module; the whole `pnpm test:unit` (800 s) and its five failing files at the base; server build and the two-server e2e; the always-run `others` group.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all sections); `api-e2e-execution-coverage-report.md` (all sections); `api-e2e-test-progress.md`; `follow-ups.md` (FU-001 evidence appended, FU-002 added); `evidence/API-*.log` and `evidence/API-scripts/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.5% overall (97 / 97 / 93 / 95 / 96 / N/A / 95); no applicable category below 90%
- New or remaining failure IDs: none (`Fail`: none). Non-green cases, each closed with a cause: the 21 failures of the whole unit suite (five files, all known on the base: FU-001, the ETag flake autobyteus-55 FU-009, the corepack-offline codegen test API-14d); `native-input-history` (known red since round 6; module deleted by `c17a11f2ef`; API-14e; Task autobyteus-827 confirmed open 2026-12-14); API-13a (`Not Tested`, no multicast, and the test does not reach this change)
- Recommended owner: `/delivery_engineer` (Pass on the direct Small / Low route; no test-code review required)
- Remaining risks, blocked evidence, or untested scope: no test pins the composition's wiring of the real container detection (FU-002, unchanged by this ticket); the two NAS-08 cases pass only because vitest isolates each file (`--no-isolate` brings them back red in a container; the project's configuration does not disable isolation); the gated mDNS test, `peer-background-task-status`, `peer-host-refused` and `native-video-node.mjs` not run; Linux aarch64 and Node v22.23.5 only, no second non-container machine; the strict module-cycle run on delivery's own merge is delivery's (the strict check on HEAD passes with `origin/personal` `81bc988980` as an ancestor)
