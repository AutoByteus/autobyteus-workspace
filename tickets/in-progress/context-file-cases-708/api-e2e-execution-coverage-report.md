# API/E2E Execution Coverage Report — autobyteus-708 Round 1

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: Round 1, IR-001 (`91019ace0d`), direct. Deviations: none.
- **Validated tree:** my own checkout of `91019ace0d` (`/tmp/api708/clone`): frozen install, server build, `test:integration:prepare`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/evidence/api-e2e/`.
- Load: `uptime` before each run, one heavy run at a time, no wait loops. The narrow runs started at loads of 39–50.

## Routing Classification

- Small–Medium / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-002 (case 1); AC-001's state (case 2) | server E2E, built server | `RUN_CONTEXT_FILE_PROCESS_E2E=1 vitest run tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`, `env -i` | own checkout | Pass (case 1); case 2 red as accepted | `API-001-context-file-gated-file.txt` | `✓ converts a copied retained duplicate-address package …`; `Tests 1 failed \| 5 passed`; case 2 at `:235`: expected `…/agent-runs/<worker>/context-files/…`, received `…/members/%2Fworker/context-files/…` | case 2's own `rejects.toThrow("SIGKILL")` passed before the failure, so the injected crash fired. Case 1's diff keeps every conversion and serving check; the resumed run's `system_instruction` row and the retained task's own-run route reflect decided behavior (461, 469) |
| API-002 | AC-003 | server E2E | `vitest run tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts` | own checkout | Pass | `API-002-token-usage.txt` | `Tests 3 passed (3)`; the `.env` it writes holds only `AUTOBYTEUS_SERVER_HOST` and `APP_ENV` | the one remaining `DATABASE_URL` is in-process Prisma on the test setup's own database; no path is needed, so no `serverDatabasePath` (design FU-707-03) |
| API-003 | gates | typecheck, guards | `pnpm -C autobyteus-server-ts typecheck`; the web guards and audit | own checkout | Pass | `API-003-gates.txt` | `967 (baseline 967)`, `PASS`; three "Passed" | — |
| API-004 | AC-004 | bisect | Reused: IMP-02 (`p437` green, `m469a` red for case 1); IMP-04 (case 2's cause) | — | Pass (Reused) | `evidence/implementation/IMP-02-bisect/`, `IMP-04-…` | `p437`: case 1 ✓; `m469a`: case 1 × | — |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | — (case 2 red, the injected crash seen in API-001) | `Next Round` | waits for Round 2 (REQ-R2-1 runner, REQ-R2-2 repair); the designer accepted case 2 as a product defect, left red and unmarked |
| AC-002 | Yes | API-001 | Proven | — |
| AC-003 | Yes | API-002 | Proven | — |
| AC-004 | Yes | API-004 | Proven | — |
| AC-005 | Yes | every run under `env -i`; test data only; no Docker; load notes | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof (Round 1 scope) | 95% | 95% | API-001…004 | AC-001 is Round 2's | — |
| Changed-boundary execution directness | 96% | 96% | the gated file on a built server | — | — |
| Cross-boundary integration realism and mock gap | 95% | 95% | real server processes, restarts, HTTP serving | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | the released-shape staging | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | the real SIGKILL in case 2 | — | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no UI change | — | — |
| Durable regression coverage quality and relevance | 95% | 95% | case 1 kept; case 2 left red, unmarked, for Round 2 | — | — |

- Overall: 95%. Every critical Round 1 criterion proven (AC-001 `Next Round`): `Yes`. Any category below 90%: `No`.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`. The gated E2E is itself the realistic layer, with real server processes and real restarts.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/tmp/api708` (the checkout, homes, logs) | Yes | kept until the ticket is Terminal; removed by that exact path | — |
| background runs | Yes | none started | — |

## Latest Authoritative Result

- Result: `Pass` for Round 1. AC-001 is `Next Round` (Round 2). New follow-ups: none.
- Next recipient: `/delivery_engineer`.
