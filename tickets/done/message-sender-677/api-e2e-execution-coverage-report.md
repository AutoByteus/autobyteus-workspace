# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/message-sender-677/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/message-sender-677/api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `tickets/in-progress/message-sender-677/api-e2e-test-progress.md`
- Round and trigger: **round 2**; IR-002 (the CR-001 fix `ff9d725104`), delta review CRR-003 Pass (`42dcff37e1`). Round 1: IR-001 at `4e8f1d9fbf` (API-REV-001, Fail on F-1).
- Round 2 scope: the fix touches only autobyteus-ts's native ingest (the key absent, not null, for this node's person) and its unit spec. Rerun: the whole autobyteus-ts suite in a clean environment, and, on a rebuilt server, the upgrade E2E, MS-E2E-001…004 and 674's person-profile E2E (API-006). Round 1's probe, server unit and web suites, gates and fresh-start build stand: no web, server or contract source changed.
- Prior round reviewed: round 1.
- Deviations from the plan:
  - The upgrade E2E's first versions failed in my harness:
    - a released `app.js` starts only when its real path is the one given to node (`/tmp` is `/private/tmp`);
    - a copied data root reads standalone runs from the original root, because `run_metadata.json` keeps an absolute
      `memoryDir`. The upgrade therefore runs in place, with pristine copies for the comparison;
    - my comparison first counted the notice shape's dropped empty `media` as a change.
  - The probe's Org send first matched the message against a JSON text of the conversation, which escapes its quotes.
  - Each of these was fixed and rerun; the evidence is the final run.
- Evidence folder: `tickets/in-progress/message-sender-677/evidence/api-e2e/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review` (proportional test-code review); round 1's failure route took F-1 to CRR-002
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `7d3ee046d5` (code `4e8f1d9fbf`), plus my test edits (committed `f05efb973a`) | macOS arm64, Node 22 | server `prebuild` and `build` (14:14); built-server E2E | `env -i`, HOME a fresh real path |
| ENV-2 | released base `a6fbab07eb` (fresh `--no-local` clone `/tmp/api677/base`, frozen install, server build) and ENV-1's build | macOS arm64 | the upgrade E2E: the released `dist/app.js` writes the runs; this build's starts on them | native runtime with a scripted LM Studio stand-in |
| ENV-3 | ENV-1 | macOS arm64, headless Chrome | `message-sender-probe.mjs`: two built nodes (beta the window's, alpha its peer), `nuxt dev`, the phone bundle (`build:mobile-web`, 14:25) | desktop 1440×900, phone 390×844, synthetic person picture |
| ENV-4 | ENV-1 | macOS arm64, Node 22 | suites, typechecks, `check:contract-dist`, guards | load 50–75 |
| ENV-5 | `f05efb973a`, fresh `git clone --no-local` | macOS arm64, Node v22.23.1, pnpm 10.28.2 | `pnpm install --frozen-lockfile`, the release job's macOS ARM64 build | unsigned, `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace` |

## Cases

| Case ID | Criteria | Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-004, REQ-004 | an upgrade of data a released build wrote | new `message-sender-upgrade.e2e.test.ts` with `MESSAGE_SENDER_UPGRADE_BASE_APP=/tmp/api677/base/autobyteus-server-ts/dist/app.js` (UP-001, UP-002) | ENV-2 | Pass | `API-001-upgrade/message-sender-upgrade.json`, `upgrade-e2e.txt` | released: 5 packets and 2 headings as `user` traces. UP-001: `"packets": 5, "headings": 2, "identical": 29`, `problems: []`, only empty `media` dropped; beta `SUCCEEDED_WITH_WARNINGS` (the planted unparseable file, named in the log), alpha `SUCCEEDED` and byte-identical; no backup folder; read back: a `system_task_notification` from `system.task_delegation` for the agent, Team coordinator, Org task agent, remote agent and remote member; `peerOwnerNode: "alpha"` on both headings; a second start changes nothing. UP-002: `FAILED`, the file byte-identical, its copy kept, health 200, the other 4 converted; retry `SUCCEEDED` (attempts 2), no backup; third start unchanged | the injected failure (a read-only run folder) fails the rewrite and the restore alike (one atomic writer), so this exercises "copy kept, retried"; "restored from the copy" is spec-proven |
| API-002 | AC-001, AC-002, AC-003 | desktop and phone | `message-sender-probe.mjs --output-dir <dir>` (with my O-001, O-002, D-004 and the Org and pending rows on the phone) | ENV-3 | Pass | `API-002-probe/message-sender-probe.json`, 15 screenshots | `7 passed, 0 failed`. D-001…D-003 (agent, Team coordinator, peer run; live and reloaded). **O-001**: the Org task agent `[('system','New task'), ('agent',…)]`, reloaded the same; **O-002**: the Org manager's person row "You", picture, 36×36. **D-004**: pending `"label": "Owner of node alpha", "avatar": "fallback", "status": "Queued", "peerOwnerNode": "alpha"`, beta's person's held row "You" with the picture, forwarded still "Owner of node alpha". P-001: agent, Team coordinator, peer run (alpha's owner, the person, alpha's owner) and the Org task agent at 22×22 | phone console: 14 × 401 on `/favicon.ico` only (backend log) |
| API-003 | AC-001, AC-003, AC-004, AC-005 | server specs and E2E | `vitest run tests/architecture/person-profile-boundaries.test.ts tests/app-data-migrations/message-sender-marks`; `vitest run tests/e2e/person-profile tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` | ENV-1 | Pass | `API-003-specs-e2e/*` | specs `9 passed`; E2E `6 passed` (MS-E2E-001…004: the model's input equals the packet, the heading reaches the model; PA-E2E-001, PA-E2E-002) | |
| API-004 | AC-005, preserved | suites and gates | `test:unit`; `pnpm -C autobyteus-ts test`; `test:nuxt --run`; typechecks; `check:contract-dist`; guards; audit | ENV-4 | **Fail** (F-1) | `API-004-suites/*` | server unit `9323 passed`; web `6409 passed`; typechecks production 0, tests at baseline; contract dist PASS; guards and audit pass; **autobyteus-ts `12 failed`**: `tests/integration/agent/agent-loop-event-sequence.test.ts`, every golden snapshot (`memory.ingestUserMessage` options `{}` → `{ "peerOwnerNode": null }`); the same file on the base: `12 passed` | F-1 |
| API-005 | Build (TESTING.md "Fresh-start build": contract packages' `src/` and tracked `dist/` changed) | release build | fresh clone of `f05efb973a`; frozen install; the job's macOS ARM64 build; both verify steps | ENV-5 | Pass | `API-005-fresh-start/*` | `install 0`, `build 0`, `verify-prisma 0`, `verify-terminal 0`; guards, audit, typecheck at baseline; no tracked file changed | not tested: signing, notarization, macOS x64, Windows, Linux, Docker |
| API-006 | F-1, AC-001, AC-003, AC-004, AC-005 | autobyteus-ts suite; built server | `env -i … pnpm -C autobyteus-ts test` (whole, `tests/integration` included); server rebuilt; `vitest run` the upgrade E2E (released base), `message-sender-built-server`, `tests/e2e/person-profile` | ENV-1, ENV-2 (round 2: `42dcff37e1`, code `ff9d725104`) | Pass | `API-006-round2/autobyteus-ts-summary.txt`, `server-e2e-summary.txt`, `message-sender-upgrade.json` | autobyteus-ts `403 passed`, `28 skipped` (live provider files), `2511 passed`; `agent-loop-event-sequence.test.ts (12 tests)` ✓; `memory-ingest-input-processor.test.ts (5 tests)` ✓; server E2E `8 passed` (UP-001, UP-002, MS-E2E-001…004, PA-E2E-001, 002) | F-1 resolved |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-002 (D-001, D-002, O-001, P-001), API-003 (MS-E2E-001, 002) | Proven | agent, Team and Org; live and reloaded; desktop and phone; the model's input unchanged |
| AC-002 | Yes | API-002 (D-001, D-002, O-002, D-004, P-001) | Proven | |
| AC-003 | Yes | API-002 (D-003, D-004, P-001), API-003 (MS-E2E-003) | Proven | live, pending, after a reload |
| AC-004 | Yes | API-001, API-003 (specs, MS-E2E-004) | Proven | on data a released build wrote, in place |
| AC-005 | Yes | API-003 | Proven | |
| Repository suites | — | API-004, API-006 | Proven (round 2) | F-1 resolved: autobyteus-ts whole suite green |

## Failure F-1 (round 1; resolved in round 2)

- **Resolution:** `ff9d725104` (CR-001): the ingest passes `peerOwnerNode` only when set (`?? undefined`); the golden snapshots unchanged; API-006.

- **What:** autobyteus-ts `tests/integration/agent/agent-loop-event-sequence.test.ts` fails all 12 golden event-sequence
  snapshots on this branch and passes them on the base. Each mismatch is the options of `memory.ingestUserMessage`
  for an ordinary user message: `{}` before, `{ "peerOwnerNode": null }` now.
- **Where:** `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts` passes
  `peerOwnerNode: readPeerOwnerNode(original.metadata)` (null when not set).
- **Effect:** not user-visible. The stored trace writes `peer_owner_node` only when set, so a person's message is stored
  as before (API-001's byte-identical lines, MS-E2E-001). But a repository suite is red, and the release gates run it.
- **Why every earlier check passed:** the implementation ran autobyteus-ts `tests/unit` only (IMP-03: 319 files), and the
  review re-ran 32 tests. The failing file is under `tests/integration`, which `pnpm -C autobyteus-ts test` (`vitest
  run`) includes.
- **Preliminary classification:** `Local Fix`. Either pass the key only when set, keeping the event sequence, or update
  the golden snapshots as an intended change. The choice is the origin review's.
- Evidence: `API-004-suites/F-1-snapshot-one-tool-cycle.txt`, `F-1-base-same-file.txt`, `autobyteus-ts-summary.txt`.

## Test-Code Changes For Review

| File | Change |
| --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` (new) | UP-001, UP-002 (gated on a released build's `dist/app.js`) |
| `autobyteus-web/tests/e2e/message-sender-probe.mjs` | the `HOLD-TURN` stand-in, an Org (manager delegates to worker), O-001, O-002, D-004, the Org and pending rows on the phone; a `raw` send; the Org send's stored check |

## Confidence

- Result: **Pass** (round 2). Confidence: **96%**.
- F-1 is resolved: the whole autobyteus-ts suite is green, golden snapshots unchanged, and the server E2E (upgrade, MS,
  674) pass on the rebuilt server.
- Every acceptance criterion is proven: an upgrade of data a released build wrote, the Org and pending rows rendered, the
  model's input unchanged, 674's privacy, a fresh-start build.
- What lowers confidence:
  - the "restored from the copy" path is spec-proven;
  - the round-1 probe, unit and web suites were not rerun (no web, server or contract source changed).
- Round 1 (IR-001): Fail on F-1, 95%.
