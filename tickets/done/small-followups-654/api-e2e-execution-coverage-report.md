# API/E2E Execution Coverage Report — small-followups-654 (autobyteus-654)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision record: `api-e2e-revision-record.md` (`API-REV-001`). Progress log: `api-e2e-test-progress.md`.
- Round 1. Trigger: the code reviewer's CRR-002 Pass (code `06e8f976c1`).
- Round 4 (API-REV-004): on the merged branch (delivery's base refresh `e751b8b6bc`), H4's phone case is now **MSP-654-1** (formerly MSP-124, which the base's autobyteus-674 uses). It passes with MSP-119/120, and H4's specs pass (60). CR-654-T03: the case is listed in `mobile-shell-probe.mjs` (`3621336e81`). Evidence: `API-15-*`.
- Round 3 (API-REV-003): item P after DEC-002, the compact node row (`48e92a5677`). Only P's files changed. The whole Nodes probe ran 14/14 after a probe race in NP-02's line read was fixed (`1f643962da`). Node specs, guards, the literal audit and the web typecheck pass. API-13 and API-14 are below.
- Round 2 (API-REV-002): CRR-003's two test-code Local Fixes (`a8c3a42abb`). RF-01 now checks the exact 2 MiB cap and was re-run (`API-01-read-file-rf-01-crr003.log`, `Tests 1 passed`). MSP-124's temp prefix is `msp124-` (syntax check).
- Deviations from the plan:
  - **A stale server E2E on J1's surface.** `tests/e2e/node-files/node-files.e2e.test.ts` still expected the pre-654 ETag form `"8-<mtime>"`, and the whole suite failed on it. I rewrote it to the new behavior, made exact rather than looser:
    - it checks the version from the file's own `stat` (`"size-mtimeMs-ctimeMs-ino"`);
    - it adds J1 at the phone's file route: a same-size rewrite with the old mtime gets 200, the new bytes and a new ETag;
    - a control with the base's form fails (304).
  - **RSW-02's check was strengthened.** Its first run proved one marker row and no preface row, but not that the hand-over preface was sent at all. The LM Studio stand-in now records each request's user input. The case asserts that the native model received "[System: runtime hand-over]".
  - **MSP-121 was taken** (the definition-avatar case), so H4's phone case was MSP-124. At delivery's base refresh it collided with autobyteus-674's MSP-124 and was renamed **MSP-654-1** (TESTING.md's per-ticket form; IR-004, implementation evidence IMP-27). The evidence files below keep their old names.
  - **Two failures from my environment or the machine, not this branch:**
    - the terminal PTY test (my `HOME` was under the `/tmp` symlink);
    - `languageDetector.spec.ts` (Monaco's import against a 10 s hook timeout at load ~100; FU-008).

  Both are explained below.
- Evidence folder: `tickets/in-progress/small-followups-654/evidence/API/`. Test nodes' IDs are shortened (`srv_abcd…`).

## Routing Classification

- As carried: the reviewed route (Large/High; code review selected). Test-code review: `Required`.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform | Runtime / Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | code `06e8f976c1`; tests `d7bd55d7af`, `41baa7e362` | macOS 26 (Darwin 25.5.0), arm64; shared machine, load 55–110 | Node 22; this worktree's `dist` (built at `db8ed93151`, code identical to `06e8f976c1`); the phone bundle (`build:mobile-web`) | `env -i`, test-owned data roots and HOMEs. Runtimes are scripted: the AGY CLI and an LM Studio stand-in. No real provider; the user's AutoByteus and data untouched |
| ENV-2 | `41baa7e362` | fresh `git clone --no-local` | `pnpm install --frozen-lockfile`, then the desktop job's `build:electron:mac -- --arm64` | TESTING.md § Fresh-start build |

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | REQ-K1 | built server; native runtime; real `read_file` in an agent turn | `env -i … RUN_READ_FILE_E2E=1 READ_FILE_E2E_EVIDENCE_DIR=<dir> pnpm exec vitest run tests/e2e/tools/read-file-large-built-server.e2e.test.ts` | ENV-1 | Pass | `API-01-read-file-rf-01.log`, `API-01-RF-01.json` | `Tests 1 passed`. Whole read: "… is 5.2 MiB (5460000 bytes), too large to read whole. Read it in parts with start_line and end_line …". Parts: 2097147, 2097179 and 1674722 bytes. Part 1 ends "[read_file stopped after line 21512 at 2 MiB; continue with start_line=21513]". Lines 1…60000 come back once, in order. CRLF: `"1: first\r\n2: second\r\n"` | New durable suite (RF-01). R-7's single over-long line is unit-proven (IMP-11) |
| API-02 | REQ-I1 | desktop browser; built server; AGY → native | `pnpm -C autobyteus-web test:e2e:runtime-switch --output-dir <dir>` | ENV-1 | Pass | `API-02-runtime-switch.log`, `API-02-runtime-switch/` (evidence JSON, RSW-02 screenshots) | `RSW-01 Pass`, `RSW-02 Pass`. `nativeInput.prefaceSent: true` (starts "[System: runtime hand-over]"). `liveMarkerCount 1, livePrefaceRows 0, markerCount 1, prefaceRows 0` after the reload | New RSW-02. The pending switch is recorded `{runtimeKind: autobyteus, pendingFrom: antigravity_cli}` |
| API-03 | REQ-J1 | desktop viewer and phone, live | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-39,MSP-124 --output-dir <dir>` | ENV-1 | Pass | `API-03-04-msp-39-124.log`, `API-03-04-msp-39-124/` | `inPlaceSameSizeSameSecond: shownMs {desktop: 558, phone-live: 557}, version A-VERSION-5` | Same size; mtime set back to the version just read |
| API-03b | REQ-J1 | server file route (phone credential) | `env -i … vitest run tests/e2e/node-files/node-files.e2e.test.ts`; control with the base's `versionOf` | ENV-1 | Pass; control Fail as intended | `API-07-node-files.log`, `API-07-node-files-control.log` | `Tests 6 passed`. Control: `expected 304 to be 200` | Stale assertion rewritten (above) |
| API-04 | REQ-H4 | phone; built server; a real Team turn held open | same command (MSP-124, now `--cases=MSP-654-1`) | ENV-1 | Pass | as API-03; `MSP-124-team-long-turn-*.png`; after the rename: IMP-27 (`MSP-654-1-team-long-turn-*.png`) | `holdMs 40000, readsDuringTurn 5, failuresDuringTurn 0, noticeDuringTurn 0, replacedDuringTurn false`. Then `replacedAfterEndMs 9881, failedAttempts 0`; the reply shown; the member Idle | New MSP-124 (now MSP-654-1). The turn is a scripted `get_handoff_rules` call that waits for a file the case creates |
| API-05 | REQ-L9 (and the L3, L4, L7, L10 cases) | the whole phone probe | `pnpm -C autobyteus-web build:mobile-web`; `test:e2e:mobile-shell --output-dir <dir>` | ENV-1 | 116/119 Pass. MSP-82, MSP-87 Fail (FU-003, known). MSP-105 Fail once (FU-007, base race) | `API-05-whole-phone-probe.log`, `API-05-whole-phone-probe/`, `API-05-msp-105-alone.log` | MSP-17, -58, -65 (stopped Org), -61, -44, -92, -119, -120, -124, -39 `Pass`. MSP-105: "Team context '…' became mounted while it was loading." from `openTeamMemberRun` ← `onSelectTeamMember`; alone: `Pass` | MSP-105's cause: the history sync's own mount of the live Team (`runHistoryLoadActions.ts:379`) commits during the tap's open; neither file changed on this branch |
| API-06 | REQ-L9 on the desktop | desktop browser; a stopped Org opened from the run list | `pnpm -C autobyteus-web test:e2e:stopped-delegator-views --cases SDV-03 --output-dir <dir>` | ENV-1 | Pass | `API-06-sdv-03.log`, `API-06-sdv-03/` | `Stopped delegator views probe: Pass`; the root stays shown stopped; the worker answers live; the Org restores on its member's message | The desktop's open reads the same inspection (`agentOrgContextsStore.ts:246-252`) that failed before L9 |
| API-07 | all server items | whole ungated server E2E | `env -i … pnpm test:e2e` (root); the failed files alone | ENV-1 | Pass after the J1 test rewrite; terminal is environment | `API-07-server-e2e-summary.log`, `API-07-server-e2e-full.log.gz`, `API-07-terminal*.log` | `Test Files 2 failed \| 127 passed \| 179 skipped (308)`, `Tests 2 failed \| 576 passed`. Node-files: rewritten, `6 passed`. Terminal "server home": with `HOME=/tmp/…` the shell printed `__AB_TERMINAL_HOME_OK__:/private/tmp/api654/home-e2e`; with HOME on its real path, `4 passed` | RF-01 is gated, so it is run in API-01 |
| API-08 | changes after IMP-23 (Claude backend, `agent-org-containers.ts`, L7 web) | server unit; web specs, guards, audit, icons | `env -i … pnpm test:unit`; `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `icons:check`, `test:nuxt` | ENV-1 | Pass, except FU-008 (load) | `API-08-*.log` | server `Tests 9299 passed \| 9 skipped`. Guards `Passed`; audit "zero unresolved findings"; icons "the bundle is current". Web `Tests 6386 passed \| 40 skipped`; 1 file failed in its hook ("Hook timed out in 10000ms", Monaco import). Alone: same. With `--hookTimeout=120000`: `38 passed` | The Claude integration suites are gated live and can't run on the vault (FU-006) |
| API-09 | build inputs (`nuxt.config.ts`, `tsconfig.cross-package-tests.json`) | fresh clone; desktop job's build | TESTING.md § Fresh-start build: clone `41baa7e362`, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64` with the job's environment, then the job's Prisma and terminal-runtime verify steps | ENV-2 | Pass | `API-09-fresh-start.log` | `install exit 0`, `build exit 0`. Guards `Passed`; typecheck `cross-package tests (tsconfig.cross-package-tests.json): 0 errors`, `test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS`. `AutoByteus_personal_macos-arm64-1.5.15-beta.4.dmg` and `.zip`. Verify: `[terminal-runtime] ok: node-pty spawn probe`, exit 0 | Signing, notarization and the other operating systems need the runner: Not Tested |
| API-10 | — | artifact hygiene (tracked imports, path length); server typecheck with the new tests | `python3 scripts/check_repository_artifact_hygiene.py`; `node ./scripts/typecheck.mjs` | ENV-1 | Pass | `API-10-imports-typecheck.log` | "Repository artifact hygiene check passed."; `971 in 298 files (baseline 971 in 298 files)`, PASS | — |
| API-13 | REQ-P (DEC-002 (b)) | desktop browser; Nodes page; invented nodes on built servers | `env -i HOME=<real path> node tests/e2e/remote-nodes-page-probe.mjs --output-dir=<dir>` (from `autobyteus-web`) | ENV-1 | Pass (run 2; run 1 hit a probe race, fixed) | `API-13-nodes-probe-run-*.log`, `API-13-nodes-probe/` | `remote-nodes-page probe: Pass`, NP-01 … NP-13 `Pass`. NP-P at 800: `"name actions" "server server" "offer offer" "collab collab"`; at 2560: `"name name collab actions" "server offer offer offer"`; 12 × `sideways: false, ok: true` | Run 1: NP-02 `locator.innerText: Timeout 30000ms` on beta's line, removed after its count (fixed in `1f643962da`) |
| API-14 | REQ-P | node specs; web guards, literal audit, typecheck; removed names | `pnpm exec vitest run components/settings/nodes`; `guard:*`; `audit:localization-literals`; `typecheck`; `git grep` | ENV-1 | Pass | `API-14-p-specs-guards-typecheck.log` | `Tests 69 passed (69)`; `Passed`; zero unresolved; typecheck `PASS` (85 at baseline); no `nodeRowLayout`, `data-layout` or `localStorage` left in `components/settings/nodes` | — |
| API-11 | REQ-H2, REQ-H3 end to end | — | — | — | Not Tested | — | — | H2: the commit lasts milliseconds; a click can't be placed inside it without a product hook. H3: the server never sends an invalid snapshot. IMP-10's specs prove both (controls fail) |
| API-12 | REQ-D; the live-gated cases (P: API-13 since round 3) | — | — | — | Not run | — | — | P was decided in round 3 (DEC-002 (b)) and is proven in API-13/14. D was not reproduced (IMP-12). FU-006: live Claude suites. MSP-98, -106, -107, RRB-3 need real models, untouched by this ticket |
| Reused | REQ-A, B, C, E, I2, I3, K2, K3, L1, L2, L5, L6, L8, L11, M, Q | unit, specs, probes | IMP-01 … IMP-25 | — | Pass | (handoff) | — | Code unchanged since, or rerun above (API-08) |

## Acceptance-Criteria Proof

| Requirement | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| REQ-K1 | Yes (High) | IMP-11 (tool tests, control), API-01 | Proven | through a real agent turn on the built server |
| REQ-I1 | Yes (High) | IMP-13 (ingest, projection, gated E2E), API-02 | Proven | live and after a reload, the preface sent |
| REQ-H4 | Yes (High) | IMP-10 (long-turn spec), API-04 | Proven | against a real server |
| REQ-H2, REQ-H3 | Yes (High) | IMP-10 specs (controls fail) | Proven by its stated method (spec) | not end to end (API-11) |
| REQ-J1 | No | IMP-02, API-03, API-03b | Proven | route and live viewer |
| REQ-L9 | No | API-05, API-06 | Partly | stopped Org proven on both surfaces. The whole probe isn't green: MSP-82/87 (FU-003) and a base race (FU-007) |
| Others | No | the implementation's evidence; API-08 for those changed after IMP-23 | Proven | — |

## Observations For Review

- **FU-007 (new, not urgent):** a tap on a live Team's member right after a page loads can do nothing under load. The history sync's own mount wins, and the tap's open throws. This is a race at the base; no item of this Task touches it.
- **FU-008 (new, not urgent):** a spec's Monaco import against the default 10 s hook timeout.
- My environment: a HOME under macOS's `/tmp` symlink fails the terminal "server home" check. Real-path HOMEs are used from now on.

## Validation Confidence Scorecard (Mandatory)

| Category | Post-Repository | Final | Supports | Residual |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 93% | API-01 … API-06 | H2/H3 spec-only; L9 not fully green (FU-003, FU-007) |
| Changed-boundary execution directness | 80% | 94% | K1, I1, H4, J1 at their real boundaries | H2, H3 |
| Cross-boundary integration realism and mock gap | 80% | 92% | built servers, real browser, real file system and PTY | runtimes scripted |
| Environment, configuration, identity, fixture fidelity | 85% | 94% | `env -i`, owned roots, fresh clone | — |
| Failure, edge-case, lifecycle, recovery | 80% | 93% | long turn, reload, same-second rewrite, stopped Org, control runs | H2's commit window |
| User-surface / browser | 85% | 92% | the whole phone probe, desktop RSW-02 and SDV-03 | MSP-82/87, MSP-105 |
| Durable regression coverage | 80% | 95% | RF-01, RSW-02, MSP-39, MSP-654-1 (was MSP-124), node-files J1 | — |

- Overall final confidence: 93%. Every High item is proven by its stated method, and K1, I1 and H4 at their real boundary too. The 95% target is not met for two reasons:
  - H2 and H3 can't be driven end to end without a product hook;
  - the whole phone probe keeps two known red cases (FU-003) and one base race (FU-007).
- Residual risks:
  - FU-003 (urgent): an Org started from its own view shows nothing live.
  - FU-007: a first tap on a live Team member under load.
  - H2's real commit window.

## Broader Validation Decision (Mandatory)

- Decision: `Required`. Executed: built servers, the whole phone probe, desktop probes and a fresh-clone desktop build. Blocked: none. Not run: the live-gated cases, which this Task's changes don't need.

## Persisted-Data Transition Checks

- I1: existing stored runs with a preface notice read back with one row. The projection rule is unit-proven (IMP-13). New runs store none (API-02, after a reload). No file is rewritten.
- J1: the ETag is opaque; clients only compare it. No stored data.

## Compatibility / Legacy Scope Check

- None introduced. The stale ETag assertion was rewritten to the new form, not kept alongside it.

## Durable Coverage Changed In The Codebase

| Path | Change | Case IDs |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/tools/read-file-large-built-server.e2e.test.ts` | New: RF-01 (gated `RUN_READ_FILE_E2E=1`); each part ≤ 2 MiB without the note (CR-654-T01) | API-01 |
| `autobyteus-web/tests/e2e/runtime-switch-probe.mjs` | New RSW-02; the LM Studio stand-in records each request's user input | API-02 |
| `autobyteus-web/tests/e2e/mobile-live-file-refresh-cases.mjs` | MSP-39: a same-size, same-second rewrite | API-03 |
| `autobyteus-web/tests/e2e/mobile-team-stream-recovery-cases.mjs` | New MSP-654-1 (was MSP-124) | API-04 |
| `autobyteus-server-ts/tests/e2e/node-files/node-files.e2e.test.ts` | Stale ETag assertion rewritten (exact); J1 at the phone's file route | API-03b, API-07 |
| `autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` | `text()` does not wait 30 s for an element removed after its count (round 3) | API-13 |

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| Model inference | LM Studio stand-ins (scripted) | deterministic; no credits spent | no real model reads the preface or the continuation notes |
| Antigravity | the scripted AGY CLI | deterministic | — |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup | Result |
| --- | --- | --- | --- |
| Data roots, HOMEs, `/tmp/api654*`, the fresh clone | Yes | removed by the suites and probes; the rest by hand after the handoff | removed |
| RF-01 diagnostic; the J1 control patch | Yes | removed / restored before the commit (`git status` clean for `src`) | done |

## Latest Authoritative Result

- Result: `Pass`. K1, I1, J1 and H4 are proven at their real boundaries, and L9's stopped Org on both surfaces. MSP-82/87 stay red (FU-003, known). New follow-ups: FU-007 and FU-008.
- Evidence decisions requested: `None`.
- Next recipient from `get_handoff_rules`: `/code_reviewer` (test-code review).
