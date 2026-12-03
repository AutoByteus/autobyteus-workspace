# API/E2E Execution Coverage Report — autobyteus-704

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: round 1, IR-001 (`b30d982f43`), direct. Deviations: none.
- **Validated tree:** my own checkout of `b30d982f43` (`/tmp/api704/clone`).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/org-lookups-704/tickets/in-progress/org-lookups-704/evidence/api-e2e/`.
- Load: `uptime` before each run, one heavy run at a time, no wait loops. Runs started at loads of 19–37.
  - The suites were run in sequence in one background task.

## Routing Classification

- Medium / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `b30d982f43` (my checkout: frozen install with `CI=true`, server build, `build:mobile-web`) | macOS arm64, Node 22 | vitest; the phone probe (two nodes, the phone bundle, paired headless Chrome, scripted AGY) | `env -i`, HOME under `/tmp/api704/homes` |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | (which suites) | phone bundle | `pnpm -C autobyteus-web build:mobile-web`; search `dist-mobile/public/_nuxt/*.js` | ENV-1 | Pass | `API-001-bundle-check/phone-bundle-includes-org-tree.txt` | chunk `BISDBaLx.js` holds `toggleAgentOrgTaskTeam`, `AgentOrgRunMember` and `locate-task` | the implementer's "the phone bundle has no change … that touches its run list" holds for the run list; the bundle still carries the component, so the whole phone probe is due |
| API-002 | AC-001…003 (regression), whole suites | web, phone | `pnpm typecheck` (web, server); web guards and audit; `vitest run --maxWorkers=2` (NUXT_TEST); `node tests/e2e/mobile-shell-probe.mjs` (whole) | ENV-1 | Pass | `API-002-whole-suites/gates.txt`, `web-test-nuxt.txt`, `phone-probe.txt` | web `85 (baseline 85)` PASS; server `967 (baseline 967)` PASS; three "Passed"; `848 passed`, `6618 passed`; phone **126 Pass, 0 Fail**, including `MSP-704-1 Pass`; "mobile-shell probe: Pass" | the phone probe ran 00:39–01:39 |
| API-003 | AC-004 | docs | `git diff` of `projects.md` and `models.ts` against `project-tasks.ts`'s GraphQL type and `listedTopRunOf` | ENV-1 | Pass | (this row) | `displayName` nullable String; `openTarget {runKind, runId, agentRunId, nodeId?}` nullable; the `topRun` comment names the Org case | `TaskRootView.topRun`'s type still allows `null`, which the comment no longer mentions; harmless |
| API-004 | AC-001, AC-002, AC-003 | probes | Reused: IMP-01 (SDV-08 red on the base), IMP-02 (spec red/green), IMP-03 (MSP-704-1), IMP-04 (SDV-01…07), IMP-05 (SDV-08 green: L-1, L-2, L-3, browser) | — | Pass (Reused) | `evidence/implementation/IMP-00-summary.log` and folders | `L-3 Fail` on the base, `SDV-08 Pass` with `L-2 Pass`, `L-3 Pass`; MSP-704-1 `strays []` | why each still holds: the investigation |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-004 (SDV-08 L-2, MSP-704-1), API-002 (MSP-704-1 in the whole phone probe) | Proven (L-2 not reproduced on the base; kept proven) | — |
| AC-002 | Yes | API-004 (IMP-01 red, IMP-05 green, IMP-02 spec) | Proven | — |
| AC-003 | Yes | API-004 (SDV-08 L-1); FU-001 records that an Org was never startable under a Project | Proven | — |
| AC-004 | Yes | API-003 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | API-002…004 | L-2 was never reproduced (by design: kept proven) | — |
| Changed-boundary execution directness | 95% | 95% | SDV-08 L-3 through the real UI and Projects panel | reused, not rerun | — |
| Cross-boundary integration realism and mock gap | 95% | 95% | real servers, both surfaces | — | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | own checkout, `env -i` | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 94% | 94% | L-1 after stop and delete | — | — |
| User-surface, browser, and desktop-shell confidence | 96% | 96% | the whole phone probe 126/126; SDV pictures | desktop shell not run (renderer change) | — |
| Durable regression coverage quality and relevance | 95% | 95% | the spec; SDV-08; MSP-704-1 | — | — |

- Overall: 95%. Every critical criterion proven: `Yes`. Any category below 90%: `No`. Target met: `Yes`.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, run: the whole phone probe (the phone bundle carries the change); the desktop SDV runs reused.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/tmp/api704` (the checkout, homes, logs, phone output) | Yes | kept until the ticket is Terminal; removed by that exact path | — |
| background runs | Yes | ended | none running |

## Latest Authoritative Result

- Result: `Pass`. Not proven, user-only or accepted risk: `None`. New follow-ups: none.
- Next recipient: `/delivery_engineer`.
