# API/E2E Execution Coverage Report — test-maintenance-546, Round B

## Round

- Coverage investigation: `tickets/in-progress/test-maintenance-546-round-b/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/test-maintenance-546-round-b/api-e2e-revision-record.md`, `API-REV-B01`
- Test progress log: `tickets/in-progress/test-maintenance-546-round-b/api-e2e-test-progress.md`
- Round and trigger: round 1 of Round B; implementation handoff IR-001 (direct route, Medium/Low)
- Prior round reviewed: None (Round A's ticket is archived; its FU-003 is the origin of FU-B04)
- Deviations from the plan: four.
  - The DeepSeek scripted suite refuses a test vault, so it was rerun without one (B05b).
  - RC-57 was rerun alone (B07b), but it depends on earlier cases.
  - The tree probe was run 5 times, not 2, to try to reach BR-015's second restart.
  - A stale frame reading in claude-agent-effort-only-live was fixed so that Round B's change to that file could be proven live (see Durable Coverage).
- Evidence folder: `tickets/in-progress/test-maintenance-546-round-b/evidence/API-B-runs/`. `summary.log` has one line per run; `B05`/`B06` are gzipped; `*-out/` holds the probe evidence JSON. IMP-B* files come from the implementation.

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`. API/E2E changed one durable test by two lines: an import of the shared `agentStreamFramesOf` and the line that uses it.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime / Build | Settings |
| --- | --- | --- | --- | --- |
| ENV-B | `495990a2ee` (+ API/E2E's two-line test fix for B08b only) | macOS 26.5.2 arm64, Node 22.23.1, load 43–160 | server `dist` rebuilt by `codegen:check` at 14:51 from this source; packaged app built at 14:02 (no product source newer; `--skip-build`); Nuxt dev for the tree/PLN probes; Google Chrome | `env -i PATH HOME=<fresh mktemp> LANG TMPDIR` + each suite's gates (`RUN_AGY_FAILURE_E2E=1` + `ANTIGRAVITY_CLI_COMMAND=<fixture>`, `RUN_RESTART_REMINDER_E2E=1`, `RUN_LARGE_RUN_ACTIVATION_TIMING=1`, `RUN_DEEPSEEK_HARNESS_SCRIPTED_E2E=1`); live: `AUTOBYTEUS_TEST_VAULT` + `RUN_CLAUDE_E2E=1` (api-key mode, private CLI config) / `RUN_ANTHROPIC_STORED_CONFIG_LIVE=1` / `RUN_DEEPSEEK_HARNESS_E2E=1` with dsh 0.2.2-rc.5 |

## Cases

| Case ID | Criteria | Command / Steps | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- |
| API-B00 | REQ-009 (removal) | `git grep -w` for both fields, both types and the service across the repository; `pnpm -C autobyteus-web codegen:check`; resolver unit `tests/unit/api/graphql/types/agent-run.test.ts` | Pass | `B00-codegen-check.log`, `B01-resolver-unit.log`; grep in the investigation | Only the service-level `RestoreAgentRunResult` and FU-B01's mock remain; `generated/graphql.ts is current`; `Tests 2 passed (2)` |
| API-B02 | REQ-009 (built, restore by message) | stopped-run-model-config, removed-remote-provider, append-only-message-logs-startup, task-agent-own-run-startup | Pass | `B02-built-restore-by-message.log` | `Test Files 4 passed (4)`, `Tests 12 passed (12)` |
| API-B03 | REQ-009 (`built-studio-roots` agent root by message) | closed-run-attachments, open-task-tree-upgrade-startup, delegated-copy-project-folder | Pass | `B03-built-studio-roots.log` | `3 passed (3)`, `12 passed (12)`: the extra "Continue." turn changes no later assertion |
| API-B04 | REQ-009 (restores by the case's own message) | restart-reminder-built-server, `RUN_RESTART_REMINDER_E2E=1` | Pass | `B04-restart-reminder.log` | `8 passed \| 4 skipped (12)`, the same skips as before (RR-11 needs a pre-526 build; live ones gated) |
| API-B05 | REQ-009 (in-process helper) | 11 files: delegation-forest-restore, AGY ×3, mcp cleanup, work-journal, package live refresh, own-stream, large-run timing, native tool search, DeepSeek scripted (B05b without the vault) | Pass | `B05-in-process.log.gz`, `B05b-deepseek-scripted.log` | 10 files `53 passed \| 1 skipped`; B05b `6 passed (6)` with the `KEY_MISSING_TEXT` refusal and restore after the key |
| API-B06 | REQ-009 (reads by own run) | the 10 projects suites | Pass with pre-existing failures | `B06-projects-reads.log.gz` | `40 passed \| 4 skipped`. The 2 failures are the base's: ad-hoc Org "Timed out waiting for own ad-hoc Tasks deleted" (FU-B02) and EXC-E2E-003 (FU-B03), with the same messages as IMP-B4's base runs |
| API-B07 | REQ-009 (peer reads via `/ws/peer-run`; RC-37) | remote-delegation-two-server | Pass with an unrelated failure | `B07-remote-two-server.log`, `B07b-*` | `61 passed`, including RC-31, RC-37 and A16 (all three moved reads). RC-57 failed with `write ECONNRESET` on its 8 MiB+1 KiB `tooBig` PUT, a timing race in a case Round B does not touch (FU-B07). IMP-B5 passed 62/62 on the same code |
| API-B08 | REQ-009 (helper on real providers) | Anthropic stored-config live; DeepSeek harness live | Pass (restore paths) | `B08-anthropic-stored-config-live.log`, `B08-deepseek-harness-live.log` | Anthropic `4 passed (4)` (Agent, Team and Org restore against the real API). DeepSeek: the restore case `✓ … stop, reopen and restore` passed. AC-015 failed on dsh rc.5's home composition, which is not Round B (FU-B08) |
| API-B08b | REQ-009 (claude-effort: the restore moved into the resumed turn) | `RUN_CLAUDE_E2E=1` live, after the stale-frame fix | Pass | `B08-claude-effort-live.log` (before: 0/2), `B08b-claude-effort-live-fixed.log` | Before: the first turn timed out although `TURN_COMPLETED` arrived, because content comes as `SEGMENT_CONTENT_BATCH` since autobyteus-461. After: `✓ path-claude` (2.1.332) and `✓ sdk-bundled-claude` (2.1.280), each with exactly one session start and `--effort xhigh` on the resumed turn |
| API-B09 | REQ-015 | `event-monitor-file-preview-probe.mjs --skip-build`, 2 runs | Pass | `B09-file-preview-{1,2}.log`, `-out/evidence.json` | N-001..N-009 all `Pass` both runs; `pageErrors []`; `dataRootRemoved: true`, ports released, `fixtureRemoved: true` |
| API-B10 | REQ-009 (probes restore by message) | projects-left-navigation (full); task-closure-tree `--cases BR-012..BR-016` ×2, `BR-012..BR-015` ×3 | Pass with pre-existing failures | `B10-pln.log`, `B10-tree-{1..5}*` | PLN-01..11 Pass. BR-012/013/014 Pass ×5, and BR-016 (which restores an agent root by message) Pass ×2. BR-015 Fail ×5 at the stale `workspace-team-transient-execution-row` wait, as on base (FU-B04) |
| API-B11 | build health after the test edit | `pnpm -C autobyteus-server-ts typecheck` | Pass | `B11-server-typecheck.log` | `production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)` |
| API-R1 | REQ-009 (reused) | IMP-B8 web typecheck and server unit/integration; IMP-B6 mobile-shell | Reused | (handoff) | web 85 in 35 (baseline); unit 9303 passed; integration 200 passed; MSP-03/06/07/33/124 Pass |

## Review Notes (moved assertions)

The assertions that moved are the same strength or stricter. Details are in the investigation's "Review Findings".
- stopped-run-model-config keeps `isActive` and the editability checks.
- removed-remote-provider keeps the refusal texts, now read from the rejected ack.
- DeepSeek scripted keeps `KEY_MISSING_TEXT`.
- RC-37 now requires an `ERROR` frame and no snapshot within 25 s, where before it accepted an error or `null`.
- The file-preview probe keeps every assertion. N-006's target is now the copy's other member (`agent-task-worker`), which keeps the case's meaning: normal member navigation must not reveal held metadata.
- All 21 in-process helper users build the app in the test's process.

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result | Unverified Part |
| --- | --- | --- | --- | --- |
| REQ-009: fields, types, service, wiring removed; docs | Yes | API-B00 (+ docs diff) | Proven | — |
| REQ-009: callers on product paths or the shared helper, purposes kept | Yes | API-B02..B08b, B10, B11 | Proven | Not run: Grok ×2, agent-runtime-graphql, semantic-memory-live, search-memory, skill-links, agy-compaction-live. Each changes only through the same helper call, which runs in 11 in-process files and 2 live providers |
| REQ-015: N-001..N-009 pass on a packaged build | Yes | API-B09 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Category | Post-Repository | Final | Supports | Residual | Could Improve |
| --- | --- | --- | --- | --- | --- |
| Requirement and AC proof | 93% | 95% | every REQ reran independently | live suites not run (above) | Grok/Codex live runs |
| Changed-boundary directness | 92% | 95% | every moved caller class ran: in-process, built, peer stream, probes, live | — | — |
| Integration realism and mock gap | 90% | 94% | real servers, two-server, packaged app, real Anthropic/DeepSeek/Claude CLI | the file-preview probe answers the copy's reads by design | — |
| Environment and fixture fidelity | 92% | 94% | `env -i`, fresh HOME, gates, isolated data | load up to 160 | — |
| Failure, edge, lifecycle | 90% | 93% | refusal paths (DeepSeek no key, removed provider, RC-37 beta down), restarts (RR, BR-016) | BR-015's second-restart path not reached (stale earlier wait, FU-B04) | FU-B04 fixed |
| User-surface / desktop | 92% | 94% | file-preview on the packaged app; PLN; tree BR-012..016 | — | — |
| Durable regression quality | 92% | 95% | no loosened assertion; stale Claude frame read fixed with the shared helper | FU-B07 (RC-57 race) | FU-B07 |

- Overall post-repository confidence: 91.6%
- Overall final confidence: 94.3%
- Calculation method: simple average of the seven final scores.
- Every critical criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final category below `90%`: `No`
- Default 95% target met: `No` (94.3%). Three things hold it down, and none of them is a gap in Round B's own changes:
  - the live suites that could not run here (the Grok login; an expired Codex key);
  - BR-015's later path, which a stale earlier wait hides (FU-B04);
  - the RC-57 race (FU-B07).

## Broader Validation Decision (Mandatory)

- Decision: `Not Required` beyond the suites above. The change removes test-only schema and moves test callers; every caller class ran at its real boundary.

## Compatibility / Legacy Scope Check

- Backward compatibility introduced or tolerated: `No`. This is a clean schema cut (DESIGN rule 9). Compatibility-only coverage: `No`.

## Durable Coverage Changed In The Codebase

- Changed by API/E2E: `Yes`, one file.
  - `autobyteus-server-ts/tests/e2e/runtime/claude-agent-effort-only-live.e2e.test.ts`: `turn()` reads frames through the shared `agentStreamFramesOf`, so a `SEGMENT_CONTENT_BATCH` counts as its items.
  - Why: since autobyteus-461 the suite could never settle a turn. Round B changed this file, and its own verification requires that changed files pass.
  - No assertion changed. Proof: B08 fails 0/2 before the fix, and B08b passes 2/2 after it.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| AGY CLI | `tests/fixtures/agy-failure-cli.mjs` (the suites' own scripted CLI) | the suites' design | none for restore and read paths |
| Saved Team copy (file-preview) | the probe answers its GraphQL reads from the shared fixture | the probe's design (REQ-015) | the product's read side is exercised; the copy's records are fixture data |
| DeepSeek (scripted suite) | the suite's scripted upstream | the suite's design | the live suite covers the real API |

## Temporary Methods And Cleanup

| Item | Cleanup | Result |
| --- | --- | --- |
| temp HOMEs, probe output dirs, data roots | removed by the runners (`rm -rf`) and by each probe's own teardown | no `/tmp/api546b-*` output or HOME left; the probes report `dataRootRemoved: true` |
| packaged isolated instances | the probe's `stopOwnedInstances` | stopped (`wasRunning: true, forced: true`, ports released); the older `iso-62641-58dd` is not ours (noted by the implementation too) |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven or accepted as unverified risk: none critical. The live suites not run are listed above.
- Evidence decisions requested: None
- Follow-ups added by API/E2E:
  - FU-B07: RC-57's oversize PUT races the 413 under load.
  - FU-B08: DeepSeek live AC-015 fails on dsh 0.2.2-rc.5's home composition.
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes:
  - The implementation's IMP-B6 run 2 saw "BR-015: agent: browser errors after the second restart" once. I could not reach that point in 5 runs: each failed earlier, at the stale rows wait, as base does. It stays unexplained. If FU-B04 is fixed, rerun BR-012..BR-015 to see it.
  - Release only on the founder's word.
