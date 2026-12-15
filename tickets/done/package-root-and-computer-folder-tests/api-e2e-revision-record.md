# API/E2E Revision Record · package-root-and-computer-folder-tests

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative. This record keeps the baseline and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer handoff (direct route, Small / Low), Round 1 | SR-001, SR-002, SR-003 (solution), ARCH-REV-001, ARCH-REV-002 (architecture review), IR-001, IR-002 (implementation), CRR-001 (code review) | N/A | Pass / 95.2% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the root-aware stand-in in `unreadable-package-root.test.ts` (the unreadable-folder cases pass as root and as an ordinary user)

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, Round 1 (Task autobyteus-109 / Task 98 Round 14, urgent), with the user's standing rule DEC-004; code review CRR-001 (Pass 10/10 in all 11 categories, no findings, review commit `cfc8651b40`, documents only on top of `a4656d09bd`) arrived during setup
- Triggering finding or case IDs: none (first round)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, SR-003; ARCH-REV-001, ARCH-REV-002; IR-001, IR-002; CRR-001; delivery `N/A`
- Why this baseline was recorded: first completed validation result of the ticket
- Coverage decisions or durable test paths changed: none by me. The implementer's one test path (`autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts`, +46 −2) judged `Still Valid`: as real root and as a non-root uid that ignores permissions the tip's file fails both cases (`expected [ 'alpha', 'ext' ] to deeply equal [ 'alpha' ]`, `expected null to match object`) and HEAD passes 2/2 (API-06a, API-06b); as an ordinary user both pass and the stand-in is inactive (API-06c, API-08a); removing or inverting the probe or the stand-in fails both again as root (API-07a M1, M9, M10) and passes unchanged for an ordinary user (API-07b). `computer-folder-refusals.test.ts` is the tip's file, unchanged (API-01), passing 10/10 as root and as an ordinary user (API-09). One gap outside the ticket: `FU-001`
- Cases added, changed, removed, or rechecked: API-01 to API-16 (see the report's Cases table); no implementer result was reused: every implementer claim was rerun first hand at the validated commit (the file at the tip and HEAD, the mutations, the activation, the folders, the unit suite by case, the cycle and typecheck results); added by me: the inventory and scope oracle (API-03), 16 own mutants of the stand-in (API-07: 9 killed, 7 survivors explained: only the `readdir` refusal is load-bearing for the two cases), an activation and leak recording (API-08a/b), a fidelity table of the stand-in against the kernel (API-08c: 19 wired calls equal, 10 unwired calls differ and are not reached), three permission regimes (real root, a non-root uid with `CAP_DAC_OVERRIDE`, an ordinary user; API-06, API-07, API-08, API-09), two root runners (without and with loopback), the causes of every other red (API-09d, API-10c, API-11b, API-11d to API-11g, API-13d)
- Commands, environment, fixture, or broader-validation delta: a fresh clone of `cfc8651b40` (product tree `837f5d521d`) in an unprivileged, capability-free (and, per case, capability-keeping or real-root) loopback-only sandbox (`/tmp/api109r14`, removed); frozen install; cycle check first, then catalog, licensing, hygiene; both typechecks; the file at the tip (detached) and at HEAD in each environment; both folders and both catalog groups; the whole `pnpm test:unit` as root with loopback (834 s) and as an ordinary user (956 s) with every failing file at the tip; the always-run `others` group; strict cycles; secret scans.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all sections); `api-e2e-execution-coverage-report.md` (all sections); `api-e2e-test-progress.md`; `follow-ups.md` (FU-001 added); `evidence/API-*.log` and `evidence/API-scripts/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.2% overall (97 / 97 / 93 / 94 / 96 / N/A / 94); no applicable category below 90%
- New or remaining failure IDs: none (`Fail`: none). Non-green cases, each closed with a cause: the 5 red cases of the whole unit suite as root (four files) and as an ordinary user (three files), all failing at the tip in the same runner (corepack offline, the image marker `/opt/autobyteus/system-level`, a read-only file that root can write, the ETag flake autobyteus-55 FU-009); `native-input-history` (known red; module deleted by `c17a11f2ef`; API-13d; Task autobyteus-827); the watcher case for a non-root uid with `CAP_DAC_OVERRIDE` (`FU-001`); API-12a (`Not Tested`: no `linux-x64`, QEMU, downloads or network; no criterion depends on it)
- Recommended owner: `/delivery_engineer` (Pass on the direct Small / Low route; no test-code review required)
- Remaining risks, blocked evidence, or untested scope: macOS and Windows did not run; the gated live e2e of the computers (unchanged) did not run; `web-probe` not run; Linux aarch64 and Node v22.23.5 only; the strict module-cycle run on delivery's own merge is delivery's (the strict check on HEAD passes with `origin/personal` `21ca4244b7` as an ancestor; the tip is now `86a04b4aec`, two doc-only commits later)
