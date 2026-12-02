# API/E2E Execution Coverage Report — autobyteus-705

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: round 1, IR-001 (`5f7b4203a9`), direct.
- **My slip and its correction:** I ran the whole server E2E before `test:integration:prepare` in my checkout, so four
  files that need the Brief Studio package failed at setup, and `test:integration` refused to start. After the prepare
  step I reran exactly those files and `test:integration`; all passed.
- **Validated tree:** my own checkout of `5f7b4203a9`, plus a checkout of the base `f63dbee98d`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/base-reds-705/tickets/in-progress/base-reds-705/evidence/api-e2e/`.
- Load: `uptime` before each run, one heavy run at a time, no wait loops. Runs started at loads of 18–47 (other work all
  evening); each start load is in the run's evidence.

## Routing Classification

- Medium / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `5f7b4203a9` (my checkout: frozen install with `CI=true`, `prepare:source`, server build, later `test:integration:prepare`) | macOS arm64, Node 22 | vitest; the built `dist/app.js` | `env -i`, a fresh HOME per run |
| ENV-2 | `f63dbee98d` (base, my checkout, the same setup) | the same | vitest | the same |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-002, AC-004 | unit | `vitest run tests/unit/config/environment-assignment-lines.test.ts`; again with the helper at `f63dbee98d` (restored); `vitest run tests/unit/config tests/unit/secret-management/legacy-source-non-authority.test.ts` | ENV-1 | Pass | `API-001-spec/*` | green `17 passed`; base helper `7 failed`; config `119 passed` | — |
| API-002 | REQ-002 (AC-002, AC-004 at the server) | the real server, GraphQL, the `.env` file | `node env-roundtrip.mjs <server dir> <out>`: four `.env` shapes; `updateServerSetting(API705_ROUNDTRIP_SETTING, v1)`, then `deleteServerSetting`; the file's bytes before and after. The same on a build with the base helper | ENV-1 | Pass | `API-002-env-roundtrip/fix.json`, `base-helper.json`, `env-roundtrip.mjs` | fix: `byteIdentical: true` in all four (133/133, 134/134, 139/139, 141/141 bytes); base helper: `false` for both no-final-newline shapes (133→134, 139→141), `true` for the other two | the set line: `…\nAPI705_ROUNDTRIP_SETTING=v1` without a final newline, `…=v1\n` with one (CRLF alike); the comment, `export`, quoted value and blank line unchanged |
| API-003 | AC-001 | probe | Reused: IMP-02/03 (red commits), IMP-04 (each case alone and the failing pair), IMP-05 (the whole probe) | — | Pass (Reused) | `evidence/implementation/IMP-04…`, `IMP-05-whole-probe.log` | `SIR-002 Pass`, `DLP-006 Pass`, `G5-001 Pass`; `Summary: {"pass": 32, "fail": 0}` | the probe diff changes setup only |
| API-004 | gates | typecheck, guards | `pnpm -C autobyteus-server-ts typecheck`; web guards and audit | ENV-1 | Pass | `API-005-suites/gates.txt` | `969 (baseline 969)`, `PASS`; three "Passed" | — |
| API-005 | whole suites | server | `pnpm test:e2e`; the unit suite; `pnpm test:integration`; the six setup-failed files rerun after `test:integration:prepare`; the two MCP files on ENV-2 | ENV-1, ENV-2 | Pass for 705; **base failures** | `API-005-suites/server-e2e.txt`, `server-e2e-rerun-six.txt`, `server-unit.txt`, `server-integration.txt`, `mcp-vault-base-failure.txt` | unit `9573 passed`; integration `550 passed`; E2E: after the prepare, the four Brief Studio files pass; failing: `episodic-catalog` EC-06 (696 FU-003) and the two MCP files with `SECRET_VAULT_UNAVAILABLE`, the same on the base (FU-002, urgent, sent at once) | the whole E2E's other files: 215 passed |

## Failures the change did not cause

- **FU-002 (new, urgent; sent to the Solution Designer when added):** `mcp-http-auth-agent-tool-call` and
  `mcp-runtime-tool-matrix` fail with `SECRET_VAULT_UNAVAILABLE`. They fail the same on the base `f63dbee98d`; they passed
  on 696's base `9a77fba5bc`.
- **696 FU-003 (known, urgent):** `episodic-catalog` EC-06 still fails.
- **The two MCP suites in my 705 validation (the PM's question):** both **failed** in every run of mine.
  - Runs: the whole server E2E on `5f7b4203a9`; the rerun of the six files on `5f7b4203a9` after `test:integration:prepare`;
    and the two files alone on the base `f63dbee98d`.
  - Each time: "Failed to configure MCP server: SecretVaultError: SECRET_VAULT_UNAVAILABLE".
  - Environment: `env -i` with PATH, a **new temporary HOME** (`mktemp`, never the real one), TMPDIR, USER,
    `RUN_AGY_FAILURE_E2E=1` and `ANTIGRAVITY_CLI_COMMAND`.
  - **No test vault** (`AUTOBYTEUS_TEST_VAULT` unset): the vault is the test's own in-process application vault on its test
    database ("Secret vault: application database" in the log).
  - 696's green run used the same environment and command. Between the two bases only 697's test-only merge landed.
  - FU-002 is placed in autobyteus-707.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-003 (Reused) | Proven | — |
| AC-002 | Yes | API-001, API-002 | Proven | — |
| AC-003 | Yes | every run under `env -i`; test data only; no Docker; the load notes | Proven | — |
| AC-004 | Yes | API-001, API-002 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 96% | 97% | API-001…003 | — | — |
| Changed-boundary execution directness | 95% | 97% | the real server's settings API writing the real file (API-002) | — | — |
| Cross-boundary integration realism and mock gap | 95% | 96% | GraphQL → the settings service → the `.env` file | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | own checkouts, `env -i`, four file shapes | my prepare slip (corrected by the reruns) | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 96% | the base-helper control on the real server; the spec's red | — | — |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | the reused probe runs | — | — |
| Durable regression coverage quality and relevance | 96% | 96% | the 17-case spec; the probe | — | — |

- Overall: 96% (a simple average). Every critical criterion proven: `Yes`. Any category below 90%: `No`. Target met: `Yes`.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, run (`Live API`: API-002 on the built server). It closed the gap between the helper's spec and the
  file the user's settings page writes.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| the base helper put back for the spec red and the control build | Yes | `git checkout`, rebuilt | restored and rebuilt |
| `env-roundtrip.mjs` servers and their data roots | Yes | killed and removed by the script | none left |
| `/tmp/api705` (two checkouts, logs) | Yes | kept until the ticket is Terminal | — |
| background runs | Yes | all ended | none running |

## Latest Authoritative Result

- Result: `Pass`. Not proven, user-only or accepted risk: `None`.
- Urgent follow-up added: FU-002 (sent). Known: 696 FU-003.
- Next recipient: `/delivery_engineer`.
