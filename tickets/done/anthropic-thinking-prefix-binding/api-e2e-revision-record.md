# API/E2E Revision Record

The latest coverage investigation and execution coverage report remain authoritative. This record holds the baseline and the delta of each completed validation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` (CRR-001 `Pass`), round 1 | `IR-001` (implementation), `CRR-001` (code review), `SR-004` (solution), `ARCH-REV-002` (design review), `DEC-005`, `DEC-007` | N/A | `Pass` / 95% |
| API-REV-002 | `/code_reviewer`, `api-e2e-test-review-report.md` (CRR-002 `Fail`, finding `TR-001`), round 2 | `CRR-002`, `CRR-001`, `API-REV-001` | `Pass` / 95.2% | `Pass` / 95.2% (acceptance results unchanged) |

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

### API-REV-002 — Round 2: the live cases skip with a reason when the vault has no Anthropic key (`TR-001`); PM102-E2E-003 no longer depends on how many steps the model takes

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/anthropic-thinking-prefix-binding/api-e2e-test-review-report.md` (`CRR-002` `Fail`, one finding), round 2.
- Triggering finding or case IDs: `TR-001` (Local Fix, owner API/E2E): in PM102-E2E-002 and -003 nothing checked `provider.anthropic.api-key`, so with the gate set and a vault without the key the cases failed at the "no error" assertion (a red suite that looks like a product failure, no missing-capability reason, `AUTOBYTEUS_LIVE_STRICT` without effect). TESTING.md, Test vault: "A missing key is never a pass. It is reported as a skip with its reason".
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `CRR-002` (test review), `CRR-001`, `IR-001`; no design change.
- Why this coverage/execution revision was recorded: the reviewer's required action.
- Coverage decisions or durable test paths changed: `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts` (Updated): (1) the live describe opens the test vault in `beforeAll` (`initializeLiveServerVault`), calls `requireLiveCapability(context, "provider.anthropic.api-key")` in `beforeEach` and closes the vault in `afterAll`; the header names the skip reason and the strict mode; (2) PM102-E2E-003's model-dependent counts ("exactly one refused request", "only the new image is pinned", "one recovery trace") are replaced by per-refusal assertions (the refusal is the provider's binding refusal and carried kept thinking; the old path's image holds other bytes than in the request before; the next request carries 0 thinking blocks and returns 200; traces equal refusals; the pinned files equal the images taken in after the upgrade and include panel 2). Reason for (2): my reruns after (1) showed 003 failing in 2 of 7 live runs because the model sometimes takes extra steps (3 to 6 requests per run, a third image read, probably a second overwrite of the old path in the two-refusal run); the report's Round 2 deviation 2 has the cause and the evidence.
- Cases added, changed, removed, or rechecked: added API-10a (key-less vault: skip), API-10b (strict mode: failure), API-10c (key-present run and the 12 reruns of 003), API-10d (hardened 003 live 6 of 6 alone and 3 of 3 in the whole file; control M3 on the hardened case), API-10e (typecheck, catalog, licensing, hygiene). PM102-E2E-001 reran in each whole-file run (passed). The acceptance cases API-01..API-09 were not rerun; their results stand (they ran with the key present and the assertions that proved them are unchanged, apart from 003's counts, which only widened).
- Commands, environment, fixture, or broader-validation delta: a throwaway test vault without the Anthropic key (synthetic `provider.openai.api-key` only, built with `scripts/make-keyless-vault.mjs`, the layout of the tests-only `createSyntheticTestVault`); the same `env -i` runs as round 1; live runs on the real vault with `PM102_E2E_EVIDENCE_DIR` for receipts. Broader validation unchanged: `Required`, executed in round 1.

#### Prior Failure Resolution

| Prior Finding / Failure | Resolution | Evidence |
| --- | --- | --- |
| `TR-001` | Resolved: a missing key skips both live cases with `missing capability provider.anthropic.api-key (test vault <dir>)`; strict mode fails them with `LIVE_PROVIDER_UNAVAILABLE`; the key-present path still passes | `API-10-tr001-keyless-vault-skip.log`, `API-10-tr001-keyless-vault-strict.log`, `API-10-tr001-hardened-full-file-green.log` |
| New in this round: 003 failed in 2 of 7 live runs (two refusals; a third image read) | Resolved: cause found (the model's step count), assertions made count-free with a "real change before each refusal" rule, 6 of 6 and the whole file green, control M3 red for the right reason | `API-10-tr001-full-file-first-live-run-FAIL.log`, `API-10-tr001-003-probe4-FAIL.log`, `API-10-003-probes-summary.json`, `API-10-control-M3-hardened.log` |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (round, API-10, Durable Coverage To Update, notes), `api-e2e-execution-coverage-report.md` (Round 2 deviations, API-10a..e, durable coverage, durable-quality score text, cleanup, latest result), `api-e2e-test-progress.md`.
- Prior result and confidence: `Pass`, 95.2%.
- Current result and confidence: `Pass`, 95.2% (the acceptance proof is unchanged; the durable-coverage score keeps 95% with its residual uncertainty restated).
- New or remaining failure IDs: none in scope. `FU-002`, `FU-003`, `FU-004` (urgent, fail identically on the base commit) remain with the Solution Designer.
- Recommended owner: `/code_reviewer` for the proportional re-review of the updated test file.
- Remaining risks, blocked evidence, or untested scope: as in `API-REV-001`; additionally no live run met a second binding refusal in 003, so the rule "each further refusal follows a real change and is recovered" is proven only for the first refusal (control M3) and by reading the code.
