# Implementation Handoff · autobyteus-161 (Round 37) · dead-exports-sweep-6

## Upstream Artifact Package

- Review applicability: Small / Low matches the direct route; the user's standing rule for these rounds requires architecture review and then an independent code review.
- Requirements doc: `requirements-doc.md` (SR-001, Approved)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-002)
- Supplements: `evidence/SD-01-trial.diff`, `SD-02` to `SD-05`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md` (Pass, 9.9)
- Architecture review revision record: `architecture-review-revision-record.md` (ARCH-REV-001)
- Triggering rework: code review CRR-001, `Local Fix` (`code-review-report.md`, `code-review-revision-record.md`): CR-001, CR-002

## Current Implementation Summary

- Cycle: `Local Fix`. Revision record: `implementation-revision-record.md`, current `IR-002`.
- Related: SR-001, SR-002; ARCH-REV-001; CRR-001. API/E2E, delivery: N/A. Triggering findings: CR-001, CR-002.
- `fe833be520`: the two sentences ARCH-REV-001 asked to correct (AR-001 in `follow-ups.md` FU-003 and the design's overlap check; AR-002 in the overlap check), and FU-007 added for the second kind list. No code.
- `b5aeda62b1`: `SD-01-trial.diff` unchanged, 74 files, +384/−673. The server tree equals the designer's `trial-r37-local`.
- `66f697117b`: **added by me, not in SD-01.** Six of the edited test files held items my scan and Core Principle 17 count as dead: a returned `reject`, two harness setters nobody calls (`setPackages` in one file, `setSkills` in another), and five parameters no call passes (four time-outs, one `token`). Values and assertions are unchanged.
- `4ab3ead70d` (IR-002): CR-001, the four `return` lines of the command service's `applyBeforeStage` callbacks are gone; CR-002, `ApplicationPackage`, `ApplicationPackageDetails` and `ImportApplicationPackageInput` are no longer exported. **Also, beyond the two findings:** one line in `update-check-request-budget.test.ts`, whose fake of `assertNoIncomingSkillNameConflicts` answered `{ conflicts, notices }` for a method that returns `void` (the class of CR-001, in a test this ticket edits).

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification: `Confirmed`
- Rationale: removals in place; the emitted JavaScript differs only by the removals SD-02 section 7 lists; no stored data, contract or build input changes.
- Selected route: `Code Review` (standing user rule)
- Lightweight self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Interfaces show only what is used | The 34 source files of SD-01 | 1579 flags (AC-001 says 1582, measured on the trial; CR-002 removed three more); only the ten kept TEST-ONLY names in the three folders; no unused name in a touched file |
| UC-002 | Applications: install, update, list, remove unchanged | GraphQL → listing or command service → installer → catalog transition; registry snapshot is `{ packages }` | Unchanged calls in the same order; its readers use `packages` only |
| UC-003 | Update checks unchanged | `UpdateCheckScheduler` → `UpdatePass` → `UpdateNotificationService`, with the real clock, `Math.random` and `setTimeout` (still `unref`ed) | Kind order is `UPDATE_NOTIFICATION_KINDS`, equal to the removed copy |
| UC-004 | One notice; record retried after 1, 5, 15, 60 s | `ToolListUpdateService`, `SeenToolNamesStore` | The delays are now a private constant; a new case checks them |
| UC-005 | Package update, skills, MCP servers, media unchanged | `package-edit-capture.ts`, `SkillService`, `McpConfigService`, `MediaStorageService` | Checked by hand: the media file name is the same with one sanitize pass (a sanitized stem has no dot), and the five folders created are the five created before |

- Changes stayed within the Scope Guardrail: `Yes`

## Key Files Or Areas

- `S/src/application-packages/` (registry service and store, command service, listing, materializer, types)
- `S/src/update-notifications/services/`, `S/src/tool-list-updates/`
- `S/src/services/media-storage-service.ts`, `S/src/skills/services/`, `S/src/mcp-server-management/services/mcp-config-service.ts`
- `S/tests/helpers/forget-process-instance.ts` (new)

## Important Assumptions

- None beyond the design's.

## Known Risks

- Two edited suites run no case here, so only the typecheck covers their edits: `mcp-config-service.integration.test.ts` (needs external SQLite and Google MCP servers) and `agent-runtime-graphql.e2e.test.ts` (live Claude, Codex or LM Studio).
- Nothing ran on Windows or macOS.
- Old test gaps: FU-004.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: removal of unused code; no behaviour change.
- Reviewed root-cause classification: code that production does not use.
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- Routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` since IR-002. IR-001 said so too early: it left CR-001, which none of its scans could see (no scan looked for unread returns), and CR-002, which a scan reported and I wrongly put under E8's framework members. The export hits now left are the ten names of DEC-002 and `KEPT_BACKUPS` (imported by its unit test, kept by Round 36); the member and option hits fall under E8.
- Dead code found elsewhere: FU-007 and FU-009 added (FU-001, FU-002, FU-005 already held; FU-008 is the code reviewer's)
- Shared structures remain tight: `Yes`
- Design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes`; no changed source file is above 500 non-empty lines and none grew

## Persisted Data Transition Check

- Approved decision: `Not Affected` (`design-spec.md`, "Data Contract")
- Implementation follows it: `Yes`

## Environment Or Dependency Notes

- Checks ran under `env -i` with an empty `HOME`; pnpm through `corepack`. The server was built before the suites.
- The local branch `trial-r37-local` is deleted, as the design's guidance says (was `0652ca0344`; outside `tickets` it equalled `b5aeda62b1`).
- Untracked `dist/` folders are build output and are not committed.

## Test Impact Plan

S = `autobyteus-server-ts`. The design's list of groups is taken over, plus `agent-runs`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | Application package registry, store, command service, listing; the snapshot loses `diagnostics` and `refreshedAt`; `config` and `definitionChanges` become required | 1, 3 |
| `app-runtime` | The standalone host's fixed registry snapshot; its tests build package owners | 1 |
| `updates` | Update pass, scheduler, notification, settings and capability services | 1 (clock and random options gone) |
| `runtime-installs` | The update pass and settings service drive runtime updates; one edited test | — |
| `agent-packages` | `package-edit-capture.ts` uses the original kind list | — |
| `skills` | `SkillService` and `SkillSourceService` lose `resetInstance` and options | 1 |
| `mcp-and-tool-lists` | `McpConfigService` loses `resetInstance`; tool list updates | — |
| `running-agent-updates` | Tool list update service and store; `shouldContinue` required | 1 |
| `user-files` | `MediaStorageService` | — |
| `agent-definitions` | `AgentDefinitionService.getInstance` and `createAgentDefinition` | — |
| `team-org-definitions` | One admission test is edited | — |
| `agent-runs` | Name search: `agent-runtime-graphql.e2e.test.ts` calls `SkillService.resetInstance`; not in the design's list | 7 (the new helper) |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked, under one reason.

- No removed or renamed name and no changed required input reaches their tests (name search below): `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-availability`, `agent-runtimes-page`, `runtime-accounts`, `runtime-switch`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `memory`, `memory-sync`, `work-journal`, `teams`, `orgs`, `collaboration`, `run-history`, `run-list`, `restart-resume`, `context-files`, `media-tools`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `projects`, `app-config`, `app-pages`, `app-sdks`, `computers`, `node-access`, `secrets`, `remote-access`, `nodes`, `remote-collaboration`, `extensions`, `integrations`, `github-connection`, `llm-providers`, `model-routing`, `embeddings`, `settings`, `person-profile`, `migrations`, `server-lifecycle`, `phone`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `message-gateway`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts`, `build-release`.

Search: every name the change removes or renames, and every owner it changes, over all tests (`git grep` on `*.test.ts`, `*.test.mjs`, `*.spec.ts`, `S/tests`, `test-support`).

| Name Or Owner | Tests Found |
| --- | --- |
| `diagnostics`, `refreshedAt` of the registry snapshot; `createDiagnostic`, `ApplicationPackageRegistryDiagnostic` | None. Other `diagnostics` / `refreshedAt` hits are the application catalog's snapshot, which stays |
| `*_SOURCE_KIND`, `APPLICATION_PACKAGE_*SOURCE_KINDS`, `ApplicationPackageImportSourceKind`, input `sourceKind` | `application-listing-lifecycle.e2e.test.ts` reads the GraphQL enum of that name, which stays; the edited command-service tests |
| `resetInstance` (eight services), `getInstance(options)` | The 15 suites SD-01 moves to `forgetProcessInstance` |
| `ingestLocalFileForContext`, `storeMediaAndGetPath`, `getBaseUrl` of the media service | The edited media tests |
| `isRunnableHere`, `readApplicationListingSource(env)` | The edited listing test |
| `now`, `random`, `timers`, runtime-policy options | The edited update tests |
| `seenToolNamesRetryDelaysMs`, `tool_list_update_notice` | The edited tool list tests |
| `ApplicationPackageRootSettingsStore` (`getAppRootDir` required) | `application-package-root-settings-store.test.ts`: all four fakes already give it |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| The 37 test files SD-01 edits | the groups above | Needs Update | REQ-003, AC-004 | They used a removed member |
| New case: retry of the tool list record (`tool-list-update-service.integration.test.ts`) | `running-agent-updates` | Add | AC-004 (T01–T03) | No test checked the retry times |
| `S/tests/helpers/forget-process-instance.ts` | helper | Add | DEC-007 | Replaces `resetInstance` in tests |
| All other tests of the picked groups and the search's hits | the groups above | Still Valid | REQ-002 | Behaviour is unchanged |

- Selected to run: SD-03 (IMP-11); the rest of the picked groups' server files (IMP-12; of `agent-runs` only the file the search found, which is in SD-03); the `others` files of the other packages (IMP-13 to IMP-17). Web specs of the picked groups are not selected: no web file, GraphQL document or schema changes.
- Grown while implementing: the unused-member scan found the items of `66f697117b` (IMP-18 to IMP-20); the skipped suites that need only scripted fixtures, and the cases that skip for root, were run too (IMP-21, IMP-22, IMP-24).

### Group Evaluation

No test file is added, moved or renamed, so each group keeps its file count. One case is added to an existing file; `forget-process-instance.ts` is a helper, not a test.

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `app-catalog` | 19 → 19 | Still one feature | Edits only drop removed members |
| `app-runtime` | 119 → 119 | Still one feature | Same |
| `updates` | 42 → 42 | Still one feature | Same; clocks and randomness are faked instead of injected |
| `runtime-installs` | 10 → 10 | Still one feature | Same |
| `agent-packages` | 29 → 29 | Still one feature | Same |
| `skills` | 41 → 41 | Still one feature | Same |
| `mcp-and-tool-lists` | 45 → 45 | Still one feature | Same |
| `running-agent-updates` | 14 → 14 | Still one feature | The new case proves the retry of the tool list record, this group's feature |
| `user-files` | 35 → 35 | Still one feature | Same |
| `agent-definitions` | 53 → 53 | Still one feature | Same |
| `team-org-definitions` | 42 → 42 | Still one feature | Same |
| `agent-runs` | 123 → 123 | Still one feature | Same |

## Checks Run

2026-12-30, uid 0, `env -i`, empty `HOME`; one compiling or testing step at a time, `--maxWorkers=2`. After `b5aeda62b1` only `4ab3ead70d` changes source (two files); IMP-25 to IMP-29 rerun what it reaches, and IMP-01 to IMP-24 stay valid for the rest. The flag count of IMP-03 is replaced by IMP-26.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | test catalog, licensing, artifact hygiene, secret scan, web-boundary and localization guards | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | repository | — | Pass | `IMP-01-*.log` | `secret gate: PASS`; `3783 test files in 80 groups` |
| IMP-02 | `pnpm check:module-cycles --ticket` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | module graph | REQ-004, AC-003 | Pass | [IMP-02](evidence/IMP-02-cycles.log) | `depth 1 75; depth 2 217; depth 3 248`, 0 new, `review: no finding` |
| IMP-03 | flag tool (`rank-dead.py`) | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | `S/src` exports | AC-001 | Pass | [IMP-03](evidence/IMP-03-flags.log) | `flags in src: 1582`; ten TEST-ONLY |
| IMP-04 | `tsc --noUnusedLocals --noUnusedParameters`, both configs | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | touched files | AC-001 | Pass | [IMP-04](evidence/IMP-04-unused-names.log) | nothing before `(end)` |
| IMP-05 | the six scans over 40 files | `66f697117b` | Linux aarch64, Node v22.23.5 | touched files and the three folders | AC-001 | Pass | [IMP-05](evidence/IMP-05-scans.log) | hits equal SD-02 section 6, hit for hit |
| IMP-06 | emitted JavaScript, before against after | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | the 34 source files | AC-002 | Pass | [IMP-06](evidence/IMP-06-emitted-js.log) | `emitted-JS diff equals SD-02 section 7` |
| IMP-07 | my unread-member and unpassed-parameter scan | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | the changed TS files | AC-001 | Pass | [src](evidence/IMP-07-unused-scan-src.log), [tests](evidence/IMP-07-unused-scan-tests.log) | no `key` or `param` lead in source; 3 and 5 in tests, removed in `66f697117b` |
| IMP-08 | `pnpm -C S typecheck` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | S src and tests | AC-003 | Pass | [IMP-08](evidence/IMP-08-server-typecheck.log) | production 0; `711 in 242 files (baseline 711 in 242 files)` |
| IMP-09 | `pnpm -C S build` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | server build | — | Pass | [IMP-09](evidence/IMP-09-server-build.log) | `# exit 0` |
| IMP-10 | `pnpm -C autobyteus-web typecheck` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | web, which compiles server source | — | Pass | [IMP-10](evidence/IMP-10-web-typecheck.log) | `84 in 34 files (baseline 84 in 34 files)` |
| IMP-11 | the 240 suites of SD-03, server built | `b5aeda62b1` (see note) | Linux aarch64, Node v22.23.5 | the changed modules and their users | REQ-002, AC-003 | Pass (1 known failure) | [IMP-11](evidence/IMP-11-suites-sd03.log) | `1 failed \| 214 passed \| 25 skipped (240)`; `1857 passed \| 179 skipped` |
| IMP-12 | 240 more server files: the rest of the picked groups | `b5aeda62b1` (see note) | Linux aarch64, Node v22.23.5 | picked groups | REQ-002 | Pass | [IMP-12](evidence/IMP-12-suites-rest-of-picked.log) | `226 passed \| 14 skipped (240)`; `1725 passed \| 77 skipped` |
| IMP-13 | `pnpm test:conversation-order` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | run stream | — | Pass | [IMP-13](evidence/IMP-13-conversation-order.log) | `85 passed` |
| IMP-14 | `pnpm test:native-input-history` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | every ticket | — | Pass | [IMP-14](evidence/IMP-14-native-input-history.log) | `2 passed` |
| IMP-15 | the 6 web specs of `others` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | web guards | — | Pass | [IMP-15](evidence/IMP-15-web-others.log) | `18 passed` |
| IMP-16 | `node --test` on the `scripts/` files of `others` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | repository scripts | — | Pass | [IMP-16](evidence/IMP-16-scripts.log) | `# pass 116`, `# fail 0` |
| IMP-17 | the `autobyteus-ts` files of `others` | `b5aeda62b1` | Linux aarch64, Node v22.23.5 | core setup | — | Pass | [IMP-17](evidence/IMP-17-ts-others.log) | `4 passed` |
| IMP-18 | IMP-08 again | `66f697117b` | Linux aarch64, Node v22.23.5 | S tests | AC-003 | Pass | [IMP-18](evidence/IMP-18-cleanup-typecheck.log) | `711 in 242 files`, `PASS` |
| IMP-19 | the six test files of `66f697117b` | `66f697117b` | Linux aarch64, Node v22.23.5 | those suites | REQ-003 | Pass | [IMP-19](evidence/IMP-19-cleanup-suites.log) | `5 passed \| 1 skipped (6)`; `58 passed \| 21 skipped` |
| IMP-20 | IMP-04, and IMP-07 on the tests, again | `66f697117b` | Linux aarch64, Node v22.23.5 | touched files | AC-001 | Pass | [names](evidence/IMP-20-cleanup-unused-names.log), [scan](evidence/IMP-20-cleanup-unused-scan-tests.log) | no unused name; no `key` or `param` lead |
| IMP-21 | the 15 skipped suites gated on the scripted AGY CLI (`RUN_AGY_FAILURE_E2E=1`) | `66f697117b` | Linux aarch64, Node v22.23.5 | definition editing in runs, MCP runtime tools, member files | REQ-002 | Pass | [IMP-21](evidence/IMP-21-agy-scripted-suites.log) | `12 passed \| 3 skipped (15)`; `54 passed \| 31 skipped` |
| IMP-22 | the five suites with a case that skips for root, run without that permission | `66f697117b` | Linux aarch64, Node v22.23.5 | read-only folder cases | REQ-002 | Pass | [IMP-22](evidence/IMP-22-readonly-cases-as-nonroot.log) | `60 passed (60)` |
| IMP-23 | test catalog, cycles, secret scan again | `66f697117b` | Linux aarch64, Node v22.23.5 | repository | AC-003 | Pass | `IMP-23-*.log` | `OK`; `75`/`217`/`248`; `secret gate: PASS` |
| IMP-24 | `usage-limit-switch-built-server.e2e.test.ts` (`RUN_USAGE_LIMIT_SWITCH_E2E=1`; scripted Codex, LM Studio and AGY) | `66f697117b` | Linux aarch64, Node v22.23.5 | built server: runs, delegation, application runs | REQ-002 | Pass | [IMP-24](evidence/IMP-24-usage-limit-switch.log) | `38 tests \| 5 skipped` |
| IMP-25 | `pnpm -C S typecheck` | `4ab3ead70d` | Linux aarch64, Node v22.23.5 | S src and tests | AC-003 | Pass | [IMP-25](evidence/IMP-25-server-typecheck.log) | production 0; `711 in 242 files (baseline 711 in 242 files)` |
| IMP-26 | flag tool (`rank-dead.py`) | `4ab3ead70d` | Linux aarch64, Node v22.23.5 | `S/src` exports | AC-001 | Pass | [IMP-26](evidence/IMP-26-flags.log) | `flags in src: 1579`; the same ten TEST-ONLY |
| IMP-27 | emitted JavaScript of the two source files | `4ab3ead70d` | Linux aarch64, Node v22.23.5 | command service, GraphQL types | AC-002 | Pass | [fix only](evidence/IMP-27-emitted-js-fix-only.log), [from base](evidence/IMP-27-emitted-js-from-base.log) | only four `return` and three `export { … };` lines beyond SD-02 section 7 |
| IMP-28 | command-service suites, application-packages resolver, request-budget suite | `4ab3ead70d` | Linux aarch64, Node v22.23.5 | the changed lines | REQ-002, REQ-003 | Pass | [IMP-28](evidence/IMP-28-vitest-command-service-resolver.log) | `4 passed (4)`; `30 passed (30)` |
| IMP-29 | my scan with its new unread-return leads, on the 40 source and 39 test files | `4ab3ead70d` | Linux aarch64, Node v22.23.5 | touched files and the three folders | AC-001 | Pass | [src](evidence/IMP-29-returns-src.log), [tests](evidence/IMP-29-returns-tests.log) | no `applyBeforeStage` lead; the rest are read, as below |

- IMP-29, the leads that stay. Source: the resolvers map the packages that `reportingRefusals` hands back; `McpConfigService` reads `saved`, `success`, the registered tools and every field of the move's outcome; the `serialize` calls of `SkillSourceService` return the operation result; `recordOf` stores both settings. Tests: the two command-service fakes pass `value` on because the transition's port does (FU-008); `settle` and `setAutomatic` are expression-bodied helpers with no line to remove.
- Note on IMP-11 and IMP-12: the test edits of `66f697117b` went into the working tree while IMP-11 was running, so those six files may have been loaded in either form. They were run again on the commit (IMP-19); the other files did not change.
- The one failure of IMP-11 is `extension-agent-kit-application-runs.e2e.test.ts`: the Computer Engine reports `notAvailableHere` in this container. SD-04 records the same failure on the base `952947ea34` (FU-006); reused, not rerun.
- Reused, not rerun: SD-05 (AC-004: no fault that the base's tests catch gets past the new tests; T01 to T03 are caught). It ran on the trial, whose server tree equals `b5aeda62b1`; `66f697117b` changes no assertion or value.
- Base merged this round: `No` (`origin/personal` was still `952947ea34` at the start).
- Not run, and why:
  - A real model or runtime CLI is needed (it would use real credentials): the live tool-list, skill-definition, skill-notice and workspace-skill-link suites, `agent-runtime-graphql`, the Claude prompt-cache and application background-task suites, the Codex thread, probe, bootstrapper and application-failure suites, native AGY images, the DeepSeek harness, long-command time limits, and 3 live Model Router cases of IMP-24.
  - The other 2 skipped cases of IMP-24: the long routing-window cases behind `RUN_ROUTING_WINDOW_E2E`, which this change does not reach.
  - Real GitHub: the credential-proxy and remote MCP suites; the public agent-package import (the import path does not change).
  - Docker or a Computer Engine: the container node-install suite and computers for applications.
  - A released build to upgrade from: the three application upgrade suites (skipped in IMP-21) and `application-memory-folders-files`.
  - External SQLite and Google MCP servers: `mcp-config-service.integration.test.ts`.
  - Web specs and browser probes of the picked groups other than `others`: no web file, GraphQL document or schema changes.
  - Windows and macOS.

## Frontend Rendered-Result Check

Not Applicable: no web file, GraphQL document or schema changes.

## Downstream Coverage Hints / Suggested Scenarios

- On a built server, install an application from a file, replace it and remove it: the command service lost a check, a return value and an optional argument on that path.
- Start a server with the default composition and let one update pass run: the pass and scheduler now use the real clock and random source with nothing injected.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. These checks are implementation-scoped and are not API/E2E sign-off.
