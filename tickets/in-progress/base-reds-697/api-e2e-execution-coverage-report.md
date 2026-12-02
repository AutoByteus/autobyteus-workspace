# API/E2E Execution Coverage Report — autobyteus-697

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision: `API-REV-001`. Progress log: `api-e2e-test-progress.md`.
- Round and trigger: round 1, IR-001 (`6e53f9df7b`), direct. Deviations from the plan: none.
- **Validated tree:** my own checkout of `6e53f9df7b`. The released build `v1.5.15-beta.4` (`4a9115cda3`) was built in its
  own clone.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/base-reds-697/tickets/in-progress/base-reds-697/evidence/api-e2e/`.
- Load:
  - `uptime` before each run, no wait loops, one heavy run at a time.
  - The narrow checks ran at loads of 26–55.
  - The builds and the released-build run started at 22, 18 and 18.

## Routing Classification

- Medium / Low, `Direct Low-Risk`, output `Delivery`. Test-code review: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `6e53f9df7b` (my checkout: frozen install with `CI=true`, `prepare:source`, server build) | macOS arm64, Node 22 | vitest; python3 unittest | `env -i`, fresh HOME per run |
| ENV-2 | `v1.5.15-beta.4` (`4a9115cda3`, its own clone, frozen install, `prepare:source`, build) | the same | the released `dist/app.js` | used only as `MESSAGE_SENDER_UPGRADE_BASE_APP` |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-003 | document | `git diff 9a77fba5bc 6e53f9df7b -- TESTING.md` | ENV-1 | Pass | (this row) | one bullet: "Give every container, volume and image the run creates a name of its own, and remove each by that name when the run ends", wrapped like its neighbours; nothing else | my review as TESTING.md's owner: the sentence fixes the old "Name every … after the run" order |
| API-002 | AC-002 | server E2E gate | `vitest run tests/unit/e2e-helpers/released-build-gate.test.ts`; `vitest run tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` unset, empty (`MESSAGE_SENDER_UPGRADE_BASE_APP=`), and set to ENV-2's `dist/app.js` with `MESSAGE_SENDER_E2E_EVIDENCE_DIR` | ENV-1, ENV-2 | Pass | `API-002-upgrade-gate-and-released-run.txt`, `API-002-upgrade-receipt.json` | spec `3 passed`; unset and empty `1 skipped`; released `2 passed`: UP-001 (the first start converts the released runs, keeps every other byte, no backup, a second start changes nothing) and UP-002 (a read-only folder fails the attempt, the next start converts it) | the run the implementer left for load |
| API-003 | AC-004 | launcher (fake Docker) | `python3 -m unittest scripts.tests.test_public_docker_launcher_shared_workspace -v`; then with `-e DB_TYPE=sqlite` added in `container-config.sh` (restored) | ENV-1 | Pass | `API-003-launcher.txt` | `Ran 42 tests … OK (skipped=2)`; mutation: 3 FAIL, `Lists differ: [] != ['DB_TYPE=sqlite']` | every case runs in `fake_docker_environment()`; the Windows smoke is Reused (IMP-I7-02: PASS, mutation FAIL) |
| API-004 | gates | typecheck, guards | `pnpm -C autobyteus-server-ts typecheck`; web `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-1 | Pass | `API-004-gates.txt` | `production errors: 0; test-file errors: 969 … (baseline 969)`, `PASS`; three "Passed" | the implementer ran only a narrow `tsc` |
| API-005 | AC-001 | probes | Reused: IMP-I1-02 (BTR-01), IMP-I2 (ARP-11), IMP-I3 (MRP), IMP-I5-02/03 (LRL-001) | — | Pass (Reused) | `evidence/implementation/…` | "Blocked team root reason probe: Pass"; "Pass ARP-11"; "Pass MRP-01…07"; forced LRL-001 "Fail", then "LRL-001 Pass" | they ran on this round's tree; edits after them were comments only; I read each diff: no assertion of product behavior was weakened |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-005 (Reused), with the implementer's trace notes and bisects | Proven | — |
| AC-002 | Yes | API-002 | Proven (with a released build) | — |
| AC-003 | Yes | API-001 | Proven | — |
| AC-004 | Yes | API-003 (and IMP-I7-02) | Proven | — |
| AC-005 | Yes | API-003 (fake Docker only); every run under `env -i`; the load notes above | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 96% | 96% | API-001…005 | the probes are reused, not rerun | — |
| Changed-boundary execution directness | 96% | 96% | the gate with a real released build; the launcher with its mutation | — | — |
| Cross-boundary integration realism and mock gap | 95% | 95% | two real nodes in UP-001/002 | the Docker launchers against a fake Docker, by rule | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | own checkouts, `env -i` | the Windows smoke ran on macOS pwsh (step 4 Windows-only) | the Windows runner |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | the reds: gate, mutation, the probes' head reds | — | — |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | the reused probe runs with screenshots | — | — |
| Durable regression coverage quality and relevance | 96% | 96% | a gate spec, launcher assertions, probes asserting decided behavior | — | — |

- Overall: 95% (a simple average). Every critical criterion proven: `Yes`. Any category below 90%: `No`. Target met: `Yes`.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required` beyond the cases. The changed boundaries (probes, gate, launcher) are exercised directly, and the
  probes' realistic runs are reused.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| the `-e DB_TYPE=sqlite` mutation | Yes | `git checkout` | restored |
| `/tmp/api697` (two checkouts, logs, the upgrade receipt) | Yes | kept until the ticket is Terminal | — |
| background runs | Yes | all ended | none running |

## Latest Authoritative Result

- Result: `Pass`. Not proven, user-only or accepted risk: `None`. New follow-ups: none.
- Next recipient: `/delivery_engineer`.
