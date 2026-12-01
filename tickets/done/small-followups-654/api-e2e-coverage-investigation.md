# API/E2E Coverage Investigation — small-followups-654 (autobyteus-654)

## Investigation Meta

- Requirements: `requirements-doc.md` (SR-001). Design spec: `design-spec.md` (SR-003). The architecture reviewer's two edited files are present and uncommitted; they are not mine to commit.
- Implementation handoff: `implementation-handoff.md` (IR-002). Code review: `code-review-report.md` (CRR-002 Pass, round 2, 9.5/10).
- API/E2E revision record: `api-e2e-revision-record.md`. Current revision ID: `API-REV-001`.
- Round 1. Trigger: the CRR-002 Pass. Code `06e8f976c1`; documents up to `db8ed93151` (docs only since the code).
- Testing guideline: `TESTING.md` (root).
  - Built-server suites run in `env -i`.
  - Runtimes run without a real model (the scripted AGY CLI, a scripted LM Studio model).
  - Browser probes run on a Nuxt dev server with the built backend.
  - Rerun by impact.
  - Build inputs changed (`autobyteus-web/nuxt.config.ts`, `autobyteus-web/tsconfig.cross-package-tests.json`), so a fresh start is required.
- Release condition (not a validation item): P waits for the founder's choice (DEC-002). Both layouts are built and shown; the probe (IMP-22, IMP-25) covers both.

## Current Requirement And Design Basis

About 30 small items. Three are High risk:

- **I1:** the native runtime's stored hand-over preface; stored runs read back with one "Runtime changed" row.
- **K1:** `read_file` checks the size first. A file over 2 MiB is refused whole. A range stops at 2 MiB with a continuation note. Line terminators are kept.
- **H2–H4:** the Team stream recovery state machine:
  - H2: a member link clicked while a recovery commits retries once after the commit;
  - H3: an invalid in-band snapshot needs a reopen;
  - H4: a long turn is waited for every 10 s and not counted as a failure.

The rest are local fixes in existing owners. J1 (an ETag that changes for a same-size, same-second rewrite) and L9 (the whole phone probe; a stopped Org opens again) are the remaining items with a runtime boundary.

## Supported Scenarios And Real Usage

- **K1:** an agent asked to read a large log (a build or server log of several MiB). It reads the file whole first, then in parts by the notes. Windows-style CRLF files are read too.
- **I1:** a person switches a stopped run from an external runtime (Antigravity) to native AutoByteus in Settings, sends the next message, and later reloads the window.
- **H4:** a Team member busy on a long tool call (minutes) while the window's Team stream loses a frame. The window waits; it must not tell the person "could not recover".
- **H2:** a person clicks a member link in the conversation during the recovery's commit. This is a sub-second window.
- **J1:** a tool or editor rewrites a file in place, with the same size and within the same second, while the file is open in the desktop's viewer and on the phone.
- **L9:** a stopped Org opened from the desktop's run list and from the phone.

## Changed Surface And Boundary Classification

| Surface | Affected | Repository evidence | Not exercised by it | Broader mode |
| --- | --- | --- | --- | --- |
| `read_file` (autobyteus-ts) through an agent run | Yes | IMP-11 unit (parity, long line, binary, control) | a real agent turn on the built server following the notes to the end | new built-server case RF-01 |
| Native hand-over (I1): live and after a reload | Yes | IMP-13 ingest, projection, gated built-server E2E | the rendered conversation, live and after a reload, for a switch to native | new desktop probe case RSW-02 |
| Team stream recovery (H2–H4) | Yes | IMP-10 specs with fake timers (controls fail) | H4 against a real server whose checkpoint says "still working" | new phone case MSP-124 |
| User file ETag (J1) | Yes | IMP-02 route test | the live viewer, for a rewrite that keeps size and mtime | MSP-39 extended |
| Stopped Org view (L9) | Yes | unit through the real parse; MSP-17/58/65 alone (IMP-20 run-4) | the whole probe on the final head; the desktop's open from its run list | whole phone probe; SDV-03 |
| Web (L1, L2, L3, L7, L8, L10, A, B, C, E, K2, M, P) | Yes | specs, IMP-23 at `23a10a9f38` | the web changes after IMP-23 (`e78367852e` L7 localized) | `test:nuxt`, web typecheck, guards |
| Server (L6, K3, I3, L5, Q) | Yes | IMP-23 unit and integration | `4bbbcc27cd`, `a79aee3bf4` after IMP-23 | whole server unit, integration and ungated E2E |
| Build inputs (nuxt config, cross-package tsconfig) | Yes | — | a fresh clone | fresh start with the desktop job's build |

## Existing Durable Coverage Inventory

| Path / Test | Decision | Action |
| --- | --- | --- |
| `autobyteus-ts` read_file tests (IMP-11) | Still valid | none |
| `autobyteus-server-ts/tests/e2e/tools/` (no read_file case) | Gap | new `read-file-large-built-server.e2e.test.ts` (RF-01) |
| `autobyteus-web/tests/e2e/runtime-switch-probe.mjs` RSW-01 (native → AGY) | Still valid; the reverse direction is missing | new RSW-02 (AGY → native) |
| `autobyteus-web/tests/e2e/mobile-live-file-refresh-cases.mjs` MSP-39 (in place, atomic rewrites) | Still valid; each rewrite changes the size or the second | add `inPlaceSameSizeSameSecond` (same size, mtime set back) |
| `autobyteus-web/tests/e2e/mobile-team-stream-recovery-cases.mjs` MSP-119/120 | Still valid | new MSP-124 (H4) |
| `autobyteus-web/tests/e2e/stopped-delegator-views-probe.mjs` SDV-03 (a stopped Org opened from the desktop's run list) | Still valid; not run since L9's fix | rerun |
| The phone probe's other cases | Rerun (whole probe on the final head) | MSP-82/87 known red (FU-003) |

## Planned Cases

| Case ID | Criteria | Boundary | Kind | Command |
| --- | --- | --- | --- | --- |
| API-01 | REQ-K1 | built server, native runtime, scripted model, real `read_file` | Durable (new RF-01) | `env -i … RUN_READ_FILE_E2E=1 … vitest run tests/e2e/tools/read-file-large-built-server.e2e.test.ts` |
| API-02 | REQ-I1 | desktop browser, built server, AGY → native | Durable (new RSW-02) | `pnpm -C autobyteus-web test:e2e:runtime-switch --output-dir <dir>` |
| API-03 | REQ-J1 | desktop and phone live viewer | Durable (MSP-39 extended) | `test:e2e:mobile-shell --cases=MSP-39` |
| API-04 | REQ-H4 | phone, built server, a real long turn | Durable (new MSP-124) | `test:e2e:mobile-shell --cases=MSP-124` |
| API-05 | REQ-L9 (and L3, L4, L7, L10 cases) | the whole phone probe | Existing + the above | `pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir <dir>` |
| API-06 | REQ-L9 on the desktop | desktop browser, a stopped Org from the run list | Existing (SDV-03) | `test:e2e:stopped-delegator-views --cases SDV-03` |
| API-07 | all server items | whole ungated server E2E | Existing | `env -i … pnpm test:e2e` |
| API-08 | changes after IMP-23 | server unit and integration; web `test:nuxt`, typecheck, guards, audit | Existing | package scripts |
| API-09 | build inputs | fresh clone, frozen install, the desktop job's build | Existing | TESTING.md § Fresh-start build |
| API-10 | — | tracked imports; server typecheck after the tests | Existing | checker; typecheck |

## Not Tested / Infeasible / Deferred (planned)

| Behavior | Reason | Risk |
| --- | --- | --- |
| H2 end to end (a link clicked inside the recovery's commit) | The commit lasts milliseconds; a probe can't place a click inside it reliably, and a forced delay would need a product hook. IMP-10 proves the retry with fake timers (a control fails without it); MSP-119/120/124 prove the recovery around it | Timing between the real click and the commit |
| H3 end to end (an invalid in-band snapshot) | The server never sends an invalid snapshot; producing one needs a forged frame. IMP-10 covers it | — |
| P (the node row layout) | Waits for the founder (DEC-002) | — |
| D (PT-E2E-017) | Not reproduced by the implementation (IMP-12); nothing new to run | — |
| Live Claude integration suites (FU-006) | They can't run on the test vault as written | CR-654-02's session reads are type-checked only |
| The live-gated phone cases (MSP-98, MSP-106, MSP-107) and RRB-3 | Need real models; untouched by this ticket | — |

## Investigation Decision

- Proceed: `Yes`. Durable coverage added: `Yes`. Reroute: `No`.
