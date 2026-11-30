# Delivery evidence — autobyteus-669 (agent-avatars-669), rounds DR-002 (blocked) and DR-003 (delivered)

Checks the Delivery Engineer ran on the ticket branch at `72caadebba` (`origin/personal` `ea787a37b1` had not moved: no merge), 2026-11-28.
macOS, Node v22.23.1, headless Chrome. API/E2E's evidence is in `../api-e2e/` (rounds 1 and 2, and the DR-001 request, `API-023-fresh-start/`),
the implementation's in `../implementation/`.

| File / folder | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-01-server-typecheck.log`, `DEL-01-web-typecheck.log` | both typechecks | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | at baseline (972 in 299 files; 85 in 35 files), 0 production errors, `PASS` |
| `DEL-02-check-contract-dist.log` | the contract packages' tracked `dist/` | `pnpm check:contract-dist` | `PASS`; no change in the tree after it |
| `DEL-02-contract-package-tests-*.log` | the three contract packages' own suites (the ticket changes two of them) | `pnpm -C <package> test` | `# pass 24 / # fail 0`, `# pass 40 / # fail 0`, `# pass 14 / # fail 0` |
| `DEL-03-demo-coverage-one-base-failure.log` | the demo's operation coverage on the source (TESTING.md: the ticket changes `graphql/**` and `demo/graphql/**`) | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/mobileBuildChecks.spec.ts` | `Tests 1 failed \| 7 passed`: `unanswered: ["SetUsageLimitSwitchEnabled"]`, `stale: []`, `unexplained: []`. The operation is autobyteus-646's (`graphql/mutations/modelRoutingMutations.ts`, commit `ffa2041c20`), on the base, in a file this ticket does not touch: FU-001. Every operation this ticket added is answered |
| `DEL-04-server-unit-whole.log` | the whole server unit suite | `pnpm -C autobyteus-server-ts test:unit` | `Test Files 1117 passed \| 5 skipped (1122)`, `Tests 9309 passed \| 9 skipped (9318)` (API/E2E's API-022: the same) |
| `DEL-04-web-whole-suite-summary.log` | the whole web suite | `NUXT_TEST=true pnpm -C autobyteus-web test:nuxt --run` | `Test Files 2 failed \| 819 passed`, `Tests 2 failed \| 6399 passed`: the two base failures API/E2E recorded (the demo coverage above; the fixed-px font audit naming `NodeRow.vue:39`, autobyteus-541's FU-001). The full log is not kept |
| **`DEL-BLOCK-server-integration-org-container-stored.log`** | **the whole server integration suite: one failure, caused by this ticket** | `pnpm -C autobyteus-server-ts test:integration:prepare`; `test:integration` | `Test Files 1 failed \| 92 passed \| 21 skipped (114)`, `Tests 1 failed \| 533 passed`. `tests/integration/agent-org-execution/org-container-stored.integration.test.ts` "F-1: a Team unit's member leaving its Team is its row, tagged leaving…" expects each member of `ownTreeOf`'s parts to be exactly `{ address, agentRunId[, leaving] }`; the member entries now also carry `definitionId` (design S-4: `run-own-agents-reader.ts`). The test is untouched by the ticket and was never run on the change (implementation's IMP-002 and API/E2E's cases run the unit and e2e suites, not `test:integration`) |
| `DEL-05-server-e2e-agent-definitions.log` | the server e2e `agent-definitions` folder (the ticket's new GitHub import and update spec among them) | `vitest run tests/e2e/agent-definitions` | `Test Files 8 passed \| 1 skipped (9)`, `Tests 37 passed \| 14 skipped` |
| `DEL-05-server-build.log`, `DEL-05-mobile-web-build.log` | rebuilds | `pnpm -C autobyteus-server-ts build`; `pnpm -C autobyteus-web build:mobile-web` | `exit 0` each |
| `DEL-06-avatars-probe/` | the ticket's own rendered probe on the worktree's build (desktop `nuxt dev` 1440×900, phone 390×844) | `node autobyteus-web/tests/e2e/definition-avatars-probe.mjs --output-dir <dir>` | `10 passed, 0 failed`: A-001 to A-003, D-001 to D-003, P-001 to P-003 and R-001 (the same-size, same-time replace shows the new picture) |
| `DEL-07-phone-probe/` | the phone's peer-row case | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-121` | `"result": "Pass"`, a peer's run row shows the fallback on phone and desktop |

The fresh-start build and the installed-window case E-001 on the final head are API/E2E's (`../api-e2e/API-023-fresh-start/`): `build:electron:mac -- --arm64` from a fresh clone exit 0 with typecheck, guards and the literal audit passing, the Prisma and terminal-runtime verify steps exit 0, and E-001 with 26 pictures all from `http://127.0.0.1:<port>/rest/definition-avatars/…`.

## Round DR-003 (after IR-003, `893fd31d9c`: the Local Fix, a test-only change)

Delivery reran what the change can affect, on the ticket branch at `2c0d8d5364` (`origin/personal` still `ea787a37b1`; the product code is unchanged since `da2500e220`).

| File / folder | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-09-server-typecheck-dr003.log` | the server typecheck (it covers test files) | `pnpm -C autobyteus-server-ts typecheck` | `production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)`, `PASS` |
| `DEL-09-server-integration-whole-dr003.log` | the whole server integration suite, after IR-003 rewrote `org-container-stored.integration.test.ts` F-1 to S-4's member shape | `pnpm -C autobyteus-server-ts test:integration:prepare`; `test:integration` | `Test Files 93 passed \| 21 skipped (114)`, `Tests 534 passed \| 71 skipped (605)` (DR-002: 1 failed, 533 passed) |
| `DEL-08-demo-build-fails-on-base-operation.log` | the demo build, which TESTING.md names the authority for changed GraphQL operations and `demo/**` | `pnpm -C autobyteus-web build:mobile-web --demo` | exit 1: `The demo build's operations are not all answered: compiled but neither answered nor listed as unreachable: SetUsageLimitSwitchEnabled`. The operation is autobyteus-646's (`ffa2041c20`, not in `v1.5.15-beta.3`), in files this ticket does not touch; this ticket's demo edits only replaced `avatarUrl: null` placeholders and added its operations, which are answered. `release-ios.yml` runs this build twice, so the next iOS release or build-only run from this base fails there: FU-001, now marked urgent |

Not rerun, with the reason: everything else of DR-002's table (the contract suites, the whole server unit suite, the web suite, the e2e `agent-definitions` folder, the rebuilds, the ticket's probe, MSP-121): the change is a test-only edit to one integration test, and the product code is unchanged. The generated `dist-mobile-demo/` of the demo build was removed.
