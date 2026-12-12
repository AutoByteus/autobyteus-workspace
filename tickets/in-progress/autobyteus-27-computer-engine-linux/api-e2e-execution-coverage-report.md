# API/E2E Execution Coverage Report — autobyteus-27 Computer Engine on Linux hosts

**HOLD — 2026-12-12.** The cases, proof and scores below describe the old contract only. They are not approval or a confidence score for the 808-based Linux build. No API/E2E result has been forwarded.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record: not created yet. It is created at the first completed result, and this round is `Blocked` (below).
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, after code review CRR-001 passed (Medium / High).
- Prior round reviewed: N/A
- Base merged since the prior round: No. The rebase onto autobyteus-808 has not happened: 808 has not merged, and `origin/personal` is still `a8d348cd22`, checked 2026-12-12 07:41.
- Deviations from the investigation's plan:
  - AC-006 live is proven without a root change on the host. The plan's namespace emulation (`probes/api-e2e/host-state-ns.sh`) replaces the handoff's hint (`sudo setfacl -x`). So the Solution Designer needs no evidence decision for AC-006.
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review` (a pass would go to proportional test-code review; no durable test code changed in round 1)
- Proportional test-code review decision: `Not Applicable` in round 1 (no durable coverage changed)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | core `4be598cbff` (code `44e7c5be51`), ext `4230519` | Ubuntu 26.04, kernel 7.0.0-44, x86_64, 8 cores, 30 GiB | Node 22.23.2; server built at `4be598cbff` (`pnpm -C autobyteus-server-ts build`, 34 s) | Run under `env -i` with a temporary HOME. Test runtimes under the worktree's `autobyteus-server-ts/tests/.tmp` (HDD). Scripted AGY evaluator; test-signed catalog |
| ENV-2 | as ENV-1 | as ENV-1, inside `probes/api-e2e/host-state-ns.sh <facts>`: an unprivileged user+mount namespace, the command mapped back to uid 1000 | as ENV-1 | Only the named files differ, and only inside the namespace. Each run's `ns-facts:` line records what the command saw |
| ENV-3 | ext `4230519` | as ENV-1; real QEMU 10.2.1 with KVM (seat ACL for `ryan-ai`) | the real part (default export) | pinned files from `/home/ryan-ai/hdd_drive/ab27/downloads`; data under `/home/ryan-ai/hdd_drive/ab27/api-06` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…003, UC-006; REQ-002, REQ-003, REQ-006; AC-006 (unit), AC-009 | package part, scripted host and `limactl` | Reused IMP-02 (`node --test "tests/*.test.mjs"`, extensions) | — | Pass | (IMP-02) | (IMP-02) | Ext tree unchanged since `4230519` (`git status` clean, HEAD `4230519`). |
| API-02 | UC-001, UC-003, UC-005; REQ-001, REQ-004 (VM side); DEC-009 | real part on real QEMU/KVM | Reused IMP-05 | — | Pass | (IMP-05) | (IMP-05) | Same ext commit. Its evidence quotes each check line. |
| API-03 | — | typecheck, suite collection | Reused IMP-03, IMP-04, IMP-06 | — | Pass | (IMP-03/04/06) | (IMP-03/04/06) | Core commits after `44e7c5be51` change only ticket documents and the IMP-05 probe's comment. |
| API-04 | UC-006; AC-006 (core's refusals); 770 C-3 | built node, stand-in packages from a test-signed catalog, scripted AGY tool calls | `env -i PATH=… HOME=<temp> TMPDIR=/tmp USER LOGNAME RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=<evidence>/API-04 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts --no-watch` (no package, so CEL-02…13 skip) | ENV-1 | Pass | `API-04/API-04-cel01.log`, `API-04/CEL-01.json`, `API-04/cel01-node-output-1.log` | `✓ CEL-01 (AC-006, AC-005 Off, AC-008; C-3)`; `Tests  1 passed \| 12 skipped (13)`; in the JSON: `"platform": "linux-x64"`, seven steps, `"message": "Computers are not available on this computer: the Computer Engine has no build for linux-x64."`, `"hostDockerCalls": []` | First run of CEL-01 on Linux x86_64. |
| API-07 | AC-009; REQ-007; REQ-001 (pins) | the package as `scripts/pack.mjs` packs it | `packExtension('computer-engine')`, `tar -tzvf`; `extension.json` platforms; the licence lines of `ui/index.html`; `BUILDS` pins; `sha256sum` of the HDD files | ENV-1 | Pass | `API-07/API-07-package-listing.log` | The tar holds 3 files: `extension.json`, `server/index.mjs`, `ui/index.html`. `['darwin-arm64', 'linux-x64'] 1.0.0 3`. Four licence lines (Lima, Ubuntu, Docker Engine, Docker CLI). The linux-x64 SHA-256 values equal `sha256sum` of the three files | All pins are https with SHA-256. On Linux, `engine` and `cli` are one file. Download size 963.7 MB (≈ 0.90 GiB). |
| API-05 | UC-002; REQ-002, REQ-006; AC-006 (Install refused before any download with the step on the card; `create_computer` refuses) | card's Install route (GraphQL `installExtension`) → core → the real package from a test-signed catalog → the real host probe (`realHost`); `create_computer` through a scripted AGY tool call | `probes/api-e2e/run-API-05.sh <core> <ext> <evidence>/API-05`: one vitest run of `probes/api-e2e/API-05-host-check-journey.e2e.test.ts` per state, each in `host-state-ns.sh <facts>` and under `env -i`. The nine states and texts are in `probes/api-e2e/API-05-states.json`: design examples 1–6, KVM denied alone, KVM absent alone, QEMU 6.1.0. Each run: Install, Install again, then `create_computer` | ENV-2 | Pass (9/9) | `API-05/API-05-summary.md`; per state `API-05-<state>.json`, `.log`, `-node-output.log`; `API-05/API-05-runner.out`; `API-05/first-attempt/` | In the summary, per state: the `ns-facts:` line; `failureMessage == design text: True`; `create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: <the step> Install it again in Settings → Extensions.`; `extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []` | The card's reason equals the design's exact text in all nine states, on both Install and Install again. Each settles in about 0.55 s. Nothing is downloaded or unpacked, and no machine folder is created. First attempt: ex4 (Fedora) and ex5 (openSUSE) failed `TEST_SERVER_START_FAILED` before any test step. Cause: Prisma 5 also reads the namespaced `/etc/os-release` and looked for `rhel`/SUSE engines that this host does not have. Fix in the probe: the node gets this host's engine pair through `PRISMA_QUERY_ENGINE_LIBRARY`/`PRISMA_SCHEMA_ENGINE_BINARY`, which the server already supports (`src/startup/migrations.ts:176`). Rerun: both pass. The cause is in the harness, not the product (the first-attempt logs are kept). |
| API-06 | UC-003; REQ-003; AC-006 (access lost after Install; never a boot without KVM); R-L1 | the real part (default export) with the real host probe; a real VM | `node probes/api-e2e/API-06-access-lost-after-install.mjs <ext>/computer-engine /home/ryan-ai/hdd_drive/ab27/api-06 /home/ryan-ai/hdd_drive/ab27/downloads`. The D steps run in `host-state-ns.sh kvm-denied`. Order: A install → A status → D status → D start → A start → D status (running) → D start (running) → A stop → delete | ENV-3 (A), ENV-2 (D) | Pass (12/12) | `API-06/API-06-access-lost.log` | `PASS D-status-stopped: {"ready":false,"message":"The Computer Engine needs access to /dev/kvm. Run: sudo usermod -aG kvm $USER, then log out and back in, and Install again."}`; `PASS D-start-refused: … (42 ms)`; `PASS D-no-boot: qemu 0, limactl start 0, lima Stopped`; `PASS A-start-boots: endpoint in 17.9 s; accel=kvm`; `PASS D-status-running: {"ready":true,"message":"Running"}`; `PASS D-start-running: …`; `PASS cleaned: … QEMU of this machine left: 0`; `12/12 PASS` | Part level. Core's mapping of a start failure to `COMPUTER_START_FAILED` is 770's code, unchanged here; the node-level form is planned for Phase 2. Install took 180.7 s from the local files (QR-003 ≤ 5 min). Observation: the cleanup step `A-stop` returned in ≈ 0.1 s with no forced-stop log line. IMP-05 measured 4.7 s, so stop timing is checked in Phase 2 (CEL-04, 05, 12 record it). No claim is made from that step. |
| API-08 | UC-001, UC-003, UC-005; AC-001, AC-002 (engine path), AC-004, AC-005; QR-001…003 | built node + real package + real VM | CEL-02, 04…13 with the package and downloads | — | Next Round | — | — | Waits for (1) the rebase onto 808, which changes `vmYaml`'s mount line and every computer's bind path, and (2) a clone whose data root is ≤ 69 bytes, i.e. a clone path ≤ 26 bytes: a location outside `ab27/`, for the Solution Designer to decide. Also checks stop timing (API-06 observation). |
| API-09 | AC-002 (plain), AC-004 | test engine (real part on Linux) | PLC, DSK-01…05, CFA, RDC, SMG | — | Next Round | — | — | Waits for the rebase: 808 changes `test-engine-host.mjs` and core's bind translation. |
| API-10 | AC-002 (with AutoByteus: pairing, relay, package import) | test engine, node image, test vault | CMP-01…08, DSK-06, DSK-07 | — | Not Tested | — | — | Missing dependency: no test vault on this machine (`~/.autobyteus-test/vault` absent). DEC-010: the vault is requested of the founder through the PTM; if it arrives before Phase 2 ends, these run as written. Otherwise they stay Not Tested, and API-13 proves the Linux-specific part. |
| API-13 | UC-003; AC-002 (pairing, relay, amd64 node image); DEC-010 (b) | computer node in the QEMU VM; the host's relay; a scripted provider | keyless gated case, planned in the investigation | — | Next Round | — | — | Required by DEC-010. Waits for the rebase: the node image is built from the rebased worktree. Feasibility checked: the relay seam `createProviderRelayTable(originMap)` and a synthetic key in the server's own vault, as `deepseek-harness-scripted-provider.e2e.test.ts` does. |
| API-11 | UC-004; REQ-005; AC-003, AC-007 | 808's folders on Linux | CEL-03 and 808's folder checks | — | Next Round | — | — | Waits for the rebase onto 808. |
| API-12 | — | the rebase onto 808 | rerun plan per `reusing-test-results.md` § After a merge or rebase | — | Next Round | — | — | Made when the rebased commits arrive. |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 Install on Linux x86_64 (progress, On/Ready, ≈ 0.9 GB SHA-checked) | Yes | API-02 (part); API-06 (part install 180.7 s); API-07 (pins, 963.7 MB); API-08 (node, Next Round) | Not Proven (round 1): part-level only, the node/card path waits for API-08 | — |
| AC-002 computers on Linux (plain and with AutoByteus) | Yes | API-08, API-09, API-13 (DEC-010); API-10 if the vault arrives | Not Proven: Next Round | — |
| AC-003 isolation (mounts in container and VM, read-only, ownership) | Yes | API-02 (VM side, pre-808); API-11 | Not Proven: waits for 808 | — |
| AC-004 VM stops; no QEMU/limactl left | Yes | API-02, API-06 (part); API-08 | Not Proven: node level waits for API-08 | — |
| AC-005 Off / Update / Remove | Yes | API-08 | Not Proven: Next Round | — |
| AC-006 host lacks KVM/QEMU/ssh | Yes | API-01 (unit), API-04 (core refusals), API-05 (live, nine states), API-06 (access lost after Install) | Proven. Node-level `COMPUTER_START_FAILED` after access is lost is planned in Phase 2 (core's mapping is 770's, unchanged) | — |
| AC-007 808's folders on Linux | Yes | API-11 | Not Proven: waits for 808 | — |
| AC-008 linux-arm64 | — | — | Out of this validation (DEC-006 open) | — |
| AC-009 package content | Yes | API-01, API-07 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

Round 1 is not a final round: Phase 2 has not run. The scores show where the evidence stands now.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 50% | AC-006 and AC-009 proven (API-01, 04, 05, 06, 07) | AC-001…005 and AC-007 not yet proven at node level | Phase 2 after the rebase |
| Changed-boundary execution directness | 75% | 75% | the host check through the real card route and the real probe (API-05); the real part on a real VM (API-02, 06) | the engine path through core on Linux (create, lifecycle) not run | API-08, API-09 |
| Cross-boundary integration realism and mock gap | 70% | 70% | real node, real package, signed catalog, real kernel answers (API-05); real QEMU/KVM (API-06) | the host states are emulated by a namespace; computers through core not run | Phase 2 |
| Environment, configuration, identity, and fixture fidelity | 85% | 85% | the founder's machine itself; the HDD data; the node as uid 1000 | the Fedora/openSUSE/Arch os-release files are text only, not those systems (R-L4); no vault | a vault; real hosts of those families (out of scope) |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 75% | every host-check fact live; access lost and back (API-06) | Off/Update/Remove/crash on QEMU not run | API-08 |
| User-surface, browser, and desktop-shell confidence | 90% | 90% | the card's `failureMessage` through GraphQL equals the exact text (API-05) | the rendered card not looked at (it shows the message as it comes; no UI change) | — |
| Durable regression coverage quality and relevance | 90% | 90% | package suite (64), CEL-01 on Linux; live suites gated for Linux | API-05/06 stay probes (namespaces) | — |

- Overall post-repository confidence: 76% (simple average)
- Overall final confidence: 76% for round 1. This is not a final value: the round is `Blocked`.
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven: `No` (Phase 2 pending)
- Any final applicable category below 90%: `Yes`: requirement proof, directness, realism, fidelity, failure/lifecycle
- Default final confidence target of 95% met: `No`
- Confidence-limiting residual risks: the Phase 2 live suites (after the 808 rebase); CMP without a vault.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (Phase 2 live suites, design step 5). Part of it is `Blocked` on an evidence decision (API-10).
- Execution mode: `Lifecycle` and `Live API`, with the real VM on this machine.
- Confidence gap or residual risk it addresses, and the expected gain: core's engine path on Linux (create, lifecycle, Off/Update/Remove), folders (AC-003, AC-007), computers with AutoByteus.
- Browser validation needed: No. The card shows the part's message as it comes, with no UI change; API-05 asserts the message on the card's own route.
- If `Blocked`: the test vault for API-10 (`~/.autobyteus-test/vault` absent); the clone location for API-08 (founder's location rule).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`. The probe file runs as a temporary copy in `tests/e2e/computers/` and the runner removes it; `git status` shows no test change.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| a host without `/dev/kvm` access, without `/dev/kvm`, without QEMU, with QEMU 4.2.1/6.1.0, without ssh, other distributions | `host-state-ns.sh`: user+mount namespace bind mounts; the command runs as uid 1000; the kernel answers `open()` and `access()` | it would need a root change on the founder's machine, or other machines | The old QEMU is a script printing the version line. The distributions are `os-release` files only: the part reads nothing else to pick the family. |
| Prisma engine choice inside a namespaced os-release | `PRISMA_QUERY_ENGINE_LIBRARY` / `PRISMA_SCHEMA_ENGINE_BINARY` set to this host's engines | the emulated os-release would otherwise switch Prisma to engines that are absent here | none for the part; the node runs on the same engines as it does here |
| the agent | scripted AGY evaluator (`CALL_TOOL:`) | no model needed for a tool call | none for the tool's result |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| built test nodes (CEL-01, nine API-05 nodes, one diagnostic node) | Yes | SIGTERM, `removeOwnedTestRuntime` | `tests/.tmp` holds only `server-data`, which was there before this run |
| `tests/e2e/computers/ab27-api05-probe.e2e.test.ts` | Yes | removed by the runner's trap | absent |
| API-06 VM and `/home/ryan-ai/hdd_drive/ab27/api-06` | Yes | `actions.stop`, lifecycle `stop`, `limactl delete --force c`, the folder removed | `cleaned: data root removed; QEMU of this machine left: 0` |
| namespace temp folders `/tmp/ab27-ns-*` | Yes | the wrapper removes them; early test leftovers removed by hand | none left |
| `/home/ryan-ai/hdd_drive/ab27/api-e2e` (build log, runner output) | Yes | copied into `evidence/API/`, folder removed | removed |
| `/home/ryan-ai/hdd_drive/ab27/downloads` | No (implementation's; reused) | kept for Phase 2 | — |

A note on the run itself: a diagnostic node (08:00–08:02) overlapped API-05's ex5 run, which broke the one-node-at-a-time rule. Both failures had the os-release cause above. Both states were rerun alone.

## Latest Authoritative Result

- Result: on hold by PTM via Solution Designer (autobyteus-27 / Mac -800). No old-contract builds or tests, including probes, keyless checks or queued reruns.
  - Both decisions arrived (SR-011, commit `f506298446`):
    - DEC-010: API-13 is required; the vault is requested of the founder.
    - DEC-011: the clone at `/home/ryan-ai/hdd_drive/w`.
  - The remaining cases (API-08, 09, 11, 12, 13, and API-10 if the vault arrives) are `Next Round`. They wait for the rebase onto autobyteus-808, which reaches API/E2E through implementation and code review.
  - The round's result is sent once, after Phase 2.
- Criteria not proven: AC-001…AC-005, AC-007 (Phase 2). AC-008 is out of scope (DEC-006).
- Evidence decisions requested:
  - API-10/API-13 (no test vault): sent 2026-12-12, decided as DEC-010.
  - The Phase 2 clone location: decided as DEC-011.
- Next recipient from `get_handoff_rules`: none until Phase 2 ends.
- Notes:
  - AC-006 needs no evidence decision: API-05 and API-06 prove it without a root change.
  - "Install again" said twice: recorded by the Solution Designer as follow-up FU-27-01 (low; core's 770 composition), not this ticket.
  - Restart only on a renewed Linux review handoff after autobyteus-808 lands in **both** core and extensions and both Linux branches have been rebased. Reassess coverage against the resulting commits, not the pre-808 plan. Keep HDD-only storage, test isolation and vault rules. No merge or release without founder, 808 and Mac checks.
  - Authority for the 808 contract: Mac `linux-handoff-note.md` and accompanying 808 design (SR-018, ARCH-REV-002, plus CR-6; extensions `d2bf61e`). Linux AC-012 is a separate gate. A QEMU refusal of `/host/r` or `/host/w` or a different in-place Docker swap (DS-015) goes immediately to the Solution Designer as Design Impact for PTM. No such check has run against the new contract.
