# API/E2E Execution Coverage Report — autobyteus-27 Computer Engine on Linux hosts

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
