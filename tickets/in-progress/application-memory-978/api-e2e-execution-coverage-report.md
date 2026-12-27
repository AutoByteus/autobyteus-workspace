# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 2; code review round 4 passed (CRR-004), after SR-009 (DEC-005) narrowed REQ-003 and AC-003 and eight documents were corrected
- Prior round reviewed: 1 (`Fail`, 84%: API-07 and API-13)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: see "Deviations" below
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/application-memory-978/tickets/in-progress/application-memory-978/evidence`

### Deviations

Round 2:

- Round 1 results on the product source are reused: no product source changed since `2a1320d736` (`git diff --name-only 2a1320d736 HEAD -- . ':(exclude)tickets' ':(exclude)*.md' ':(exclude)*/tests/*'` is empty), and the five runtime programs have the versions round 1 used.
- API-17 is a case added in round 2 (the lifecycle gap round 1 left). Its first run failed on a mistake in the probe (it waited for the reply to the restore message, not to its own), the second sent `SIGTERM`, which never left the move partway, and the third used `SIGKILL` and is the result.
- API-15 ran three times. Runs 1 and 2 reported 185,000 input tokens, which is below the point where Claude Code compacts for the model the turns used (`claude-haiku-5-5`), so nothing was compacted and nothing was proven. Run 3 reported 985,000. A setup mistake in my probe, not a product result.

Round 1 (how the reused cases ran):

- The planned optional port argument of `tests/e2e/helpers/built-studio-roots.ts` was needed (two paired nodes need fixed addresses).
- API-09 downloads the default embedding model (54 MB) and starts the index, as a user does once; without both the product answers by words only and past work is not indexed.
- API-07 was followed by two diagnosis runs of the same case (the CLI's arguments and input logged; the Claude Agent SDK alone), and API-08 by one run of the same resume on the v1.5.21 source.
- API-11 also turned on "Show application runs" and started one team run from the Agent Teams page: a run an application started offers no permanent delete (autobyteus-732), so a user's team delete needs his own team run. Its controls were clicked from the page's DOM, because the driver's pointer clicks miss in this window (device scale 2). No `Started` row was written for it in the progress log.

### Errors in my own tests, found and fixed before any result was recorded

- The folder pattern of the model stand-in and the two-node suite stopped at `#`, so a scripted write went to a folder the product never made. It looked like the migration had not moved the semantic folders. It had.
- Three assertions of the files suite were wrong: a restored run records its current instructions (a new entry, not a change of words); a published artifact's source path and ID are kept by design (data contract 9.1, design spec line 190) and a change entry's stored `id` is derived anew on every read; the Memory page takes a new run up 5 to 30 seconds after its journal changes.
- The two-node sync case counted what the restored run rewrites as the update's work.
- The DeepSeek probe ran without the real application folders and capability; the search probe counted a word listed as not found as a hit and searched only the asker's current conversation, which is never searched.

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Requested`: the five test files round 1 added or changed (not reviewed then, the result was `Fail`). The implementation's new test was reviewed in code review round 4

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `53f1f35398` (product source = reviewed `2a1320d736`) | macOS, Darwin 25.6.0, arm64, Node 22.23.1 | Built server and standalone host from the worktree; released build v1.5.21 (`d6fab8c979`) from `git archive` | `env -i`, empty `HOME`, test-owned data roots, made-up data, models scripted by local stand-ins |
| ENV-2 | `53f1f35398` | ENV-1 | Real `claude` 2.1.358, `codex` 0.180.0, `grok` 2.0.25, `agy` 1.6.4, `dsh` 0.3.0-rc.5 | Throwaway CLI homes; no real provider call |
| ENV-3 | `53f1f35398` | macOS host; Linux 6.12 aarch64 container, Node 22.24.0 | Fresh clone: desktop mac build; Linux arm64 builder stage in Docker Desktop; test run in that image | Anonymous Docker configuration; `--network none` for the test run |
| ENV-4 | `53f1f35398` | macOS, arm64 | Isolated desktop instance (`pnpm isolated-app`) of the fresh clone's build | Own data root, filled beforehand by a built v1.5.21 server; models scripted by a local stand-in |
| ENV-5 | `7cb5ac6dd1` (product source = reviewed `2a1320d736`) | macOS, Darwin 25.6.0, arm64, Node 22.23.1 | Built server from the worktree; released build v1.5.21 rebuilt from `git archive`; real `claude` 2.1.358 (API-15), `@anthropic-ai/claude-agent-sdk` 0.3.280 | `env -i`, empty `HOME`, test-owned data roots, made-up data, models scripted by local stand-ins |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | All; build health | Repository checks | Server build; test catalog, licensing, artifact hygiene, module cycles; the same checks and a test typecheck again with this round's test files | ENV-1 | Pass | `API-01-head-build.txt`, `API-01-repository-checks.txt`, `API-01-module-cycles.txt`, `API-01-checks-with-new-tests.txt` | `new reciprocal folder pairs: 0`; `type errors in the five changed files: 0` | The 3 module-cycle findings are the ones the handoff already disposes. The test project has 712 type errors in files this round did not touch |
| API-02 | AC-001 to AC-012 | Reused IMP-06, 07, 11, 15, 18 to 22; round 2 adds IMP-24, IMP-25 | Reused | - | Pass | `API-02-reused-checks.txt`, `IMP-24-moved-claude-run-resume.txt`, `IMP-25-typecheck-catalog-searches.txt` | `production errors: 0`; `3738 test files in 66 groups, 720 folder lines; OK` | No product source changed since `2a1320d736`; the one new test file is in IMP-25's typecheck and catalog check |
| API-03 | UC-006, UC-007, UC-008, UC-001; AC-008, AC-011; REQ-003, 005, 007 | Upgrade from v1.5.21 data through GraphQL, REST and the application backend | `vitest run tests/e2e/app-data-migrations/application-memory-folders-files.e2e.test.ts` with `APPLICATION_MEMORY_UPGRADE_BASE_APP` | ENV-1 | Pass | `API-03-upgrade-files-suite.txt` | `7` ✓ lines; `migrated 6; skipped 0; failed 0.` | Changed, published and referenced files open from the application's folder |
| API-04 | UC-013, UC-006; AC-008, AC-002 | Two paired nodes, one updated | `vitest run tests/e2e/app-data-migrations/application-memory-folders-two-nodes.e2e.test.ts` | ENV-1 | Pass | `API-04-05-06-two-nodes-suite.txt` | `reference files after the update: applications/...` | A file received before the update opens; a new one lands in the application's run folder |
| API-05 | UC-009; AC-010; REQ-006 | Memory Sync across the update | Same suite | ENV-1 | Pass | same | `"failedFiles":0`; `changedFiles":5` | Same hub paths; of the run only the corrected message file and the two the restored run rewrites are uploaded again (accepted limit) |
| API-06 | UC-010; AC-010; REQ-006 | Phone pairing and node files | Same suite | ENV-1 | Pass | same | `4 files of the application's own refused` | Moved files open; `db/`, `logs/`, `runtime/`, global `db` answer 403 |
| API-07 | UC-006, UC-001; AC-003; REQ-003 | Real CLIs across the update: which knowledge folders each is told | Round 1 results reused and decided again against SR-009: `evidence/probes/cli-upgrade.e2e.test.ts.txt` (begun on v1.5.21, continued on this build, plus a new application run, per runtime) and the Claude Agent SDK alone (`probes/claude-resume-probe.mjs.txt`) | ENV-2 | **Pass** (round 1: Fail) | `API-07-real-clis-across-update.txt`, `API-07-claude-resume-prompt.txt`, `probes/` | `process 66751: resume=True; folders in arguments=['application']`; `resumed with PROMPT-B: the model received ["PROMPT-A"]` | New runs: all five told the application's folders. Resumed: Codex and native are told them; AutoByteus passes them to Claude on `--resume`. What the model still reads on resumed Claude, Grok Build and Antigravity runs is under the requirements' "Accepted". The `×` for claude in the evidence is round 1's assertion on what the model receives, which SR-009 moved there |
| API-08 | UC-006, UC-001; AC-003; REQ-003 | Real `dsh` | Round 1 result reused: `tests/tmp-am978/deepseek.e2e.test.ts` (copy in `evidence/probes/`), the resume case also on v1.5.21 source | ENV-2 | Pass | `API-08-deepseek-resume.txt` | `"runFolderInApplication": true`; `"oldInstructionsStillThere": true` | Current instructions reach a resumed run, after the creation-time copy. SR-009 lists this under "Accepted" |
| API-09 | UC-004, UC-005; AC-005, AC-006; REQ-004 | `search_memory` with the real default embedding model | Temporary probe `tests/tmp-am978/search-separation.e2e.test.ts` | ENV-1 | Pass | `API-09-search-separation.txt` | 18 `asks about` lines; each `shows [<asker>]` | By word and by meaning, both groups |
| API-10 | UC-012; AC-001 | Standalone application host | `vitest run tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` | ENV-1 | Pass | `API-10-standalone-host.txt` | 1 ✓ line | New assertions: run and knowledge folders in the application's home, nothing in the platform's |
| API-11 | UC-006, UC-007, UC-002; AC-008, AC-009, AC-013 | Isolated desktop instance on data v1.5.21 wrote | First start; Memory page Browse, Index, Search; open and resume an old run; its changed file; delete it; show application runs, open the application's team run; start a team run and delete it | ENV-4 | Pass | `API-11-isolated-desktop.txt`, `API-11-01` to `API-11-06` (`.png`) | `Scanned 10; migrated 10; skipped 0; failed 0.`; `probe_solo_2c054315*: 0`; `probe_team_c1c2e4f3*: 0` | All views read the application's folder; a shared agent shows its runs from both homes |
| API-12 | UC-007; AC-011, AC-012 | Linux file system | `docker run --rm --network none am978-linux:run ./node_modules/.bin/vitest run` on the two migration unit files and the three upgrade suites | ENV-3 | Pass | `API-12-linux.txt` | `Tests  1 failed | 52 passed (53)`, then `Tests  31 passed (31)` | The one failure is the test that makes a folder read-only, which the container's root user can still write; its file passes with `--cap-drop DAC_OVERRIDE` |
| API-13 | UC-004, UC-006; AC-013; REQ-008 | Product texts and documents | Reading check, again after the correction | ENV-5 | **Pass** (round 1: Fail) | `API-13-texts-corrected.txt`, `API-13-texts.txt` | `which searches the semantic memory and past work of the asking run's` | Each remaining match is scoped to a home or an application, or is wording the requirements keep (GLOSSARY line 388 is scoped by its next sentences; the platform prompt is byte-identical by AC-004) |
| API-14 | Release build | Fresh clone: frozen install, desktop build, server image builder stage | `TESTING.md` Fresh-start build commands | ENV-3 | Pass | `API-14-fresh-start-desktop.txt`, `API-14-fresh-start-container-builder.txt` | `naming to docker.io/library/am978-builder:53f1f353 done` | Image runtime stage and linux/amd64 not built |
| API-15 | UC-006; AC-003; REQ-003; DEC-005 | Real `claude` through built servers: how long a resumed conversation keeps the old folders | Temporary probe `evidence/probes/claude-compaction.e2e.test.ts.txt`: two turns on v1.5.21, update, resume; one reply reports a nearly full window; read every model request before and after Claude Code's own compaction and after a server restart | ENV-5 | Pass | `API-15-claude-compaction.txt` | `resumed, before compaction: SCRIPT-claude-3 -> instructions name platform folders`; `after compaction: SCRIPT-claude-4 -> instructions name application folders`; `requests in order: turn(1), turn(2), turn(3), compaction, turn(4), turn(5), turn(6)` | The stated end of the accepted limit holds with the real program. No `/compact` was typed |
| API-16 | UC-006; AC-003 | Moved Claude run: what AutoByteus passes to the SDK | `pnpm exec vitest run tests/integration/agent-execution/claude-runtime/claude-moved-application-run-resume.integration.test.ts` (the implementation's test) | ENV-5 | Pass | `API-16-moved-claude-run-resume.txt` | `Tests  1 passed (1)` | Asserts `resume`, the system prompt's semantic sections and `additionalDirectories` of the application. IMP-24 shows it fails without the migration |
| API-17 | UC-007; AC-011; REQ-007 | A real server stopped while it moves application memory, reopened, started again | Temporary probe `evidence/probes/interrupted-move.e2e.test.ts.txt`: 40 application runs and a semantic folder from v1.5.21; this build stopped when the first run folder moved (`SIGTERM`, then `SIGKILL`); reopened at once; started again after the 15 minutes | ENV-5 | Pass (with follow-up FU-009) | `API-17-interrupted-move.txt`, `API-17-ordinary-quit.txt` | `stopped with 1 of 40 runs in the application's memory and 39 still in the platform's`; `Scanned 42; migrated 42; skipped 0; failed 0.`; `runs in the application's memory: 41 of 41; in the platform's: 0` | `SIGTERM`: the move finished before the server exited, 5 of 5. `SIGKILL`: the immediate reopen did not retry (record left `RUNNING`, treated as running for 15 minutes), every run stayed listed and usable; a start 927 s later finished the move. The design's "the next start" holds only from 15 minutes on |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-02 (IMP-19), API-03, API-07, API-10, API-11 | Proven | - |
| AC-002 | Yes | API-02, API-04, API-11 | Proven | - |
| AC-003 | Yes | API-07, API-08, API-15, API-16, API-02 | Proven (as narrowed by SR-009) | New runs on six runtimes are told the application's folders. For a run begun before the update, AutoByteus passes the current ones on Claude Code (API-07, API-16), Codex, native (API-07) and DeepSeek (API-08); for Grok Build by the code (`acp-session-launcher.ts` sends the composed prompt on load and resume) and the unit tests, not read on the wire across the update. Antigravity composes nothing at resume: a restore keeps the text stored at creation (unchanged by this ticket), so that runtime rests on "Accepted" alone |
| AC-004 | Yes | API-02 (unit, byte equality) | Proven | - |
| AC-005 | Yes | API-09, API-02 | Proven | - |
| AC-006 | Yes | API-09, API-02 | Proven | - |
| AC-007 | Yes | API-02 (IMP-18) | Proven | - |
| AC-008 | Yes | API-03, API-04, API-11, API-02 | Proven | - |
| AC-009 | Yes | API-11, API-02 | Proven | - |
| AC-010 | Yes | API-05, API-06 | Proven | - |
| AC-011 | Yes | API-02, API-03, API-11, API-12, API-17 | Proven | - |
| AC-012 | Yes | API-02 (IMP-18), API-12 | Proven | - |
| AC-013 | No (REQ-008, Should) | API-13 | Proven | - |

## Validation Confidence Scorecard (Mandatory)

Round 2. Post-repository: after API-01 to API-06, API-10 and API-16 (round 1 results reused, plus the new test). Final:
after all cases.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | API-02 to API-17 | AC-003 for a resumed Antigravity run rests on "Accepted" alone; for a resumed Grok Build run the passing of the current prompt is read from the code and unit tests | - |
| Changed-boundary execution directness | 90% | 95% | Moves, file opening, Sync, phone, CLIs, embedding model, desktop, Linux, interrupted start, all on the real code | The image's runtime stage and linux/amd64 not built | Delivery's release pipeline |
| Cross-boundary integration realism and mock gap | 80% | 95% | Real released build, real CLI programs, real pairing, Claude Code's own compaction | Models are stand-ins; no real model's own choice of where to write | - |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | Data written by v1.5.21 through public APIs; installed CLIs; packaged desktop build | Made-up data, one machine for both paired nodes, no Windows PC | A run on Windows |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-02, API-03, API-12, API-15, API-17 (quit and force-kill mid-move, reopen, later start) | The retry waits 15 minutes after a force-stop (FU-009); a force-stop during step 7 itself is covered by the migration's tests only | - |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-11 | The phone app's screens (its server routes are covered, API-06) | - |
| Durable regression coverage quality and relevance | 90% | 90% | Two gated upgrade suites, one extended test, the implementation's moved-run test, its migration unit tests | The upgrade suites run only when a built released app is given | - |

- Overall post-repository confidence: 86%
- Overall final confidence: 94% (round 1: 84%)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`, by one point. The gap is that the upgrade suites need a built released app, as this project's other upgrade suites do; running something more does not change that. The behavior they cover ran in this ticket (API-03 to API-06).
- Confidence-limiting residual risks: no run on a Windows PC and no linux/amd64 build; what Claude Code does with instructions on a resumed conversation is the vendor's behavior and was proven for 2.1.358 only; after a force-stop the move waits for a start 15 minutes later (FU-009).

### Observations That Are Not Failures

- **Force-stop during the first start (API-17, FU-009):** nothing is lost and the node works. The design spec's "the next start runs step 7 again" holds only for a start 15 minutes or more after the stopped attempt.
- **Not run, read from the above:** a Claude Code, Grok Build or Antigravity conversation begun while the move is pending (after a force-stop, or after a failed attempt) would be told the platform's folders and keep them after the move, as one begun before the update does. "Accepted" names only the latter. In FU-009.
- **The accepted Claude Code limit (API-15):** it ends at Claude Code's own compaction, which depends on how large the conversation has grown: in the probe there was none at 185,000 reported tokens and one at 985,000 (model `claude-haiku-5-5`; no size between was tried). A short conversation is not compacted by itself; a new conversation is the sure way, as the design's release note says.
- **AC-003's wording and Antigravity:** "the prompt AutoByteus composes and passes when it resumes" does not fit a restore that composes none and keeps the creation text. The outcome is under "Accepted"; only the sentence is inexact.
- **DeepSeek Harness (API-08) and a shared agent's earlier knowledge (API-11):** both raised in round 1, both now under "Accepted" (SR-009).

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode (`Browser`/`Live API`/`Project Desktop Validation`/`CLI`/`Lifecycle`/`Worker or Distributed`/`Other`/`None`): Project Desktop Validation, CLI, Lifecycle, Worker or Distributed
- Confidence gap or residual risk it addresses, and the expected gain: what a user sees in the desktop app after the update; the real runtime programs; a Linux file system.
- Browser validation needed, and why or why not: the Memory page and run history are web-equivalent; they are checked in the isolated desktop instance (API-11).
- Outcome: executed. Round 1 (API-07 to API-09, API-11 to API-14) found the two failures. Round 2 added CLI (API-15, the end of the accepted limit) and Lifecycle (API-17, a stopped first start).

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: packaged build from the fresh clone, run as an isolated instance on data a built v1.5.21 server had written; extra steps as in Deviations.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: API-11 (Memory page, history, file view, resume, delete); API-11 also shows the bundled server migrating at its first start. No shell code changed.
- Effect on any already-running desktop application: `None` (own ports and data root; only that instance was stopped).
- Behavior not directly proven and its confidence consequence: none material. The app stops its server with `SIGTERM` and force-stops it after 20 s (150 s on Windows; `baseServerManager.ts`, `windowsServerManager.ts`, read in round 2); on `SIGTERM` the server finished the move before exiting (API-17).

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Migration Required`.
- Representative existing data used: application agent and team runs written by v1.5.21, with changed knowledge and workspace files, a published artifact, reference files between members, a file from a paired node, attached pictures, and platform runs beside them.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the migration outcome: API-02, API-03, API-04, API-05, API-11, API-12, API-17.
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: no run on a Windows PC. The shipped Windows app runs the server only inside its own Linux (WSL), at `/home/autobyteus/data`, and leaves an older native Windows server's data unused (`autobyteus-web/README.md` 92-96), so the move meets Linux paths there (API-12, arm64); linux/amd64 not built.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No` (round 2). The table lists round 1's changes, committed in `935bf81a3f` and unchanged since; they are the ones for test-code review.

All under `autobyteus-server-ts/`.

| Path / Test | Change | Case IDs | Removal Rationale |
| --- | --- | --- | --- |
| `tests/e2e/app-data-migrations/application-memory-folders-files.e2e.test.ts` (7 tests, gated by `APPLICATION_MEMORY_UPGRADE_BASE_APP`) | Added | API-03 | - |
| `tests/e2e/app-data-migrations/application-memory-folders-two-nodes.e2e.test.ts` (6 tests, same gate) | Added | API-04, API-05, API-06 | - |
| `tests/e2e/helpers/tool-calling-model-stand-in.ts` | Added | API-03 to API-06 | - |
| `tests/e2e/helpers/built-studio-roots.ts` (optional port) | Updated | API-04 | - |
| `tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` (asserts the application's folders) | Updated | API-10 | - |

- Added or updated paths attached for proportional test-code review: the five above.
- Diff or repository evidence supplied for removed paths: none removed.
- Round 1's waiting case (a resumed Claude Code conversation across the update) is now `tests/integration/agent-execution/claude-runtime/claude-moved-application-run-resume.integration.test.ts`, added by the implementation and run here (API-16).

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers | Local stand-ins (LM Studio form for the native runtime, scripted endpoints for the CLIs) | The changed behavior is what the model is told and where files land, both recorded exactly; no key is needed | No real model's own choice of where to write was observed |
| Second node, Memory Sync hub | Real built servers on the same machine, loopback | No second machine needed for the protocol | No real network between them |
| Paired phone | The test's HTTP client with a real pairing credential | The changed code is the server's access rule | The phone app's screens not run |
| Claude Code's model (API-15) | A local Anthropic Messages stand-in that reports 985,000 input tokens on one reply | A real conversation that long needs a paid account | When Claude Code compacts is its own rule; only that it was reached by the reported count |
| Linux | Docker Desktop's Linux VM, arm64 | No Linux host | linux/amd64 not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Four temporary probes in `tests/tmp-am978/` | Yes | Copied to `evidence/probes/`, then removed | Removed |
| Released v1.5.21 build, test data roots, CLI homes, embedding model, fresh clones (temporary folder) | Yes | Removed after the evidence was committed | See the revision record |
| Isolated desktop instance `iso-51090-ce39` and its model stand-in | Yes | `pnpm isolated-app stop`; stand-in ended | `isolated-app list` shows none; no process left |
| Docker images `am978-*` | Yes | Removed; containers and volumes are as before | The public base image `node:22-bookworm` and build cache remain |
| `dist/` of the two application SDK packages in the worktree | Build output | Left, not committed | Untracked |
| Round 2: two temporary probes in `tests/tmp-am978/` | Yes | Copied to `evidence/probes/`, then removed | Removed |
| Round 2: rebuilt v1.5.21, probe data folders, run scripts | Yes | Probe data removed by each probe; the build and scripts removed after the evidence was committed | See the revision record |

## Preliminary Classification (On `Fail`)

Not applicable: the result is `Pass`. Round 1's two classifications (API-07 `Design Impact`, API-13 `Local Fix`) and how
each was resolved are in the revision record.

## Latest Authoritative Result

- Result: `Pass`
- Final confidence: 94%
- Criteria not proven: none
- Evidence decisions requested: `None`
- Follow-up added: FU-009 (not urgent)
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional review of the durable test changes)
- Notes: for delivery, `origin/personal` (`6711554fb0`) is not merged into the branch, and several commits, `935bf81a3f` among them, carry an author address with a computer name.
