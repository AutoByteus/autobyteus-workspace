# API/E2E Revision Record

The latest coverage investigation and execution coverage report remain authoritative. This record holds the baseline and the delta of each completed validation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` (CRR-001 `Pass`), round 1 | `IR-001` (implementation), `CRR-001` (code review), `SR-004` (solution), `ARCH-REV-002` (design review), `DEC-005`, `DEC-007` | N/A | `Pass` / 95% |

## Revision Entries

### API-REV-001 — Baseline: pinned media and prefix-bound reasoning recovery proven on the built server, a live API and a copy of the founder's run

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/anthropic-thinking-prefix-binding/code-review-report.md` (`CRR-001` `Pass`, 9.95/10, Medium + High, `Code Review` route), round 1.
- Triggering finding or case IDs: the review's "still yours" list: AC-003 live on a built server, AC-004 on a copy of the founder's run (`DEC-005`), one live non-Anthropic image request, and the server e2e/integration groups of the handoff. `CR-001` (Low, docs only: a `LlmPhase.reasoningRefused` trace is written even when nothing was removed) is expected behavior and needed no case.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-004`, `ARCH-REV-002`, `IR-001`, `CRR-001`; evidence decisions `DEC-005` (the founder's-run copy) and `DEC-007` (the non-Anthropic emulation, real-provider acceptance accepted as unverified risk). `SR-004`'s `REQ-009`/`AC-010` (a beta release) is delivery's after the merge and needed no API/E2E check.
- Why this baseline or coverage/execution revision was recorded: first API/E2E validation of this ticket.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts` (PM102-E2E-001 without key or gate; -002 and -003 gated by `RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1` and the vault). No existing test updated or removed (the stale-name search, `API-00`, found none).
- Cases added, changed, removed, or rechecked: added API-00..API-09; reused IMP-01..IMP-12 (code unchanged since `4f386fb71d`). API-02 runs on `claude-haiku-5-5` instead of the planned `claude-sonnet-5-5` (Sonnet kept no thinking on the synthetic workload; Opus also run). API-05 extended with three same-group neighbours; API-06 rerun for 7 files with their documented gates; API-09 added.
- Commands, environment, fixture, or broader-validation delta: built server from `pnpm -C autobyteus-server-ts build`; every run under `env -i` with `NODE_ENV=development`; the live cases with the test vault (Anthropic key only); a scripted OpenAI-compatible endpoint for the emulation; a scratch node with a copy of the founder's operator run for API-04; a base-source comparison for three failing neighbour cases. Broader validation was `Required` and executed (live API, lifecycle).

#### Prior Failure Resolution

None. (Within the round: a leak of the live describe's first server was found by API-04's housekeeping and fixed in the test; my own script defects in API-01 and API-04 are recorded in the progress log and the report. The neighbour failures `FU-002`, `FU-003` and `FU-004` fail identically on the base and are follow-ups, not failures of this ticket.)

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (model deviation, API-04 specifics, API-09, leak fix), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md`, `follow-ups.md` (`FU-002`, `FU-003`, urgent), `evidence/API-*`.
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95% (post-repository 88%).
- New or remaining failure IDs: none in scope. Out of scope and urgent (fail on the base commit): `FU-002` (`autobyteus-claude-5-5-live` C55-E2E-002 and C55-E2E-006), `FU-003` (`autobyteus-native-output-limit-live` file fails in its cleanup with ENOTEMPTY), `FU-004` (`autobyteus-native-output-limit-recovery-live` case OLR-E2E-008 hangs).
- Recommended owner: `/code_reviewer` for the proportional review of the new test file; the Solution Designer sends the follow-ups.
- Remaining risks, blocked evidence, or untested scope: the real non-Anthropic provider's acceptance of a pinned-image request (`Accepted Unverified Risk (DEC-007)`); compaction pruning over pinned media is proven in-process only; AC-010 is delivery's; whole server suites, `history-list-read-timing`, `open-task-tree-upgrade-startup`, the Docker/Codex/AGY-live files and the LM Studio, embedding and Codex integration files were not run (no stated reason to expand, or no such runtime here).
