# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; code review round 2 passed (CRR-002)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: see "Deviations" below
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/application-memory-978/tickets/in-progress/application-memory-978/evidence`

### Deviations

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
- Proportional test-code review decision: `Not Applicable` this round (the result is `Fail`; failure-origin review is requested)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `53f1f35398` (product source = reviewed `2a1320d736`) | macOS, Darwin 25.6.0, arm64, Node 22.23.1 | Built server and standalone host from the worktree; released build v1.5.21 (`d6fab8c979`) from `git archive` | `env -i`, empty `HOME`, test-owned data roots, made-up data, models scripted by local stand-ins |
| ENV-2 | `53f1f35398` | ENV-1 | Real `claude` 2.1.358, `codex` 0.180.0, `grok` 2.0.25, `agy` 1.6.4, `dsh` 0.3.0-rc.5 | Throwaway CLI homes; no real provider call |
| ENV-3 | `53f1f35398` | macOS host; Linux 6.12 aarch64 container, Node 22.24.0 | Fresh clone: desktop mac build; Linux arm64 builder stage in Docker Desktop; test run in that image | Anonymous Docker configuration; `--network none` for the test run |
| ENV-4 | `53f1f35398` | macOS, arm64 | Isolated desktop instance (`pnpm isolated-app`) of the fresh clone's build | Own data root, filled beforehand by a built v1.5.21 server; models scripted by a local stand-in |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | All; build health | Repository checks | Server build; test catalog, licensing, artifact hygiene, module cycles; the same checks and a test typecheck again with this round's test files | ENV-1 | Pass | `API-01-head-build.txt`, `API-01-repository-checks.txt`, `API-01-module-cycles.txt`, `API-01-checks-with-new-tests.txt` | `new reciprocal folder pairs: 0`; `type errors in the five changed files: 0` | The 3 module-cycle findings are the ones the handoff already disposes. The test project has 712 type errors in files this round did not touch |
| API-02 | AC-001 to AC-012 | Reused IMP-06, 07, 11, 15, 18 to 22 | Reused | - | Pass | `API-02-reused-checks.txt` | `(no files)` since the reviewed source | Only ticket documents changed since `2a1320d736`; areas changed after IMP-15 were rerun by IMP-19, 21, 22 |
| API-03 | UC-006, UC-007, UC-008, UC-001; AC-008, AC-011; REQ-003, 005, 007 | Upgrade from v1.5.21 data through GraphQL, REST and the application backend | `vitest run tests/e2e/app-data-migrations/application-memory-folders-files.e2e.test.ts` with `APPLICATION_MEMORY_UPGRADE_BASE_APP` | ENV-1 | Pass | `API-03-upgrade-files-suite.txt` | `7` ✓ lines; `migrated 6; skipped 0; failed 0.` | Changed, published and referenced files open from the application's folder |
| API-04 | UC-013, UC-006; AC-008, AC-002 | Two paired nodes, one updated | `vitest run tests/e2e/app-data-migrations/application-memory-folders-two-nodes.e2e.test.ts` | ENV-1 | Pass | `API-04-05-06-two-nodes-suite.txt` | `reference files after the update: applications/...` | A file received before the update opens; a new one lands in the application's run folder |
| API-05 | UC-009; AC-010; REQ-006 | Memory Sync across the update | Same suite | ENV-1 | Pass | same | `"failedFiles":0`; `changedFiles":5` | Same hub paths; of the run only the corrected message file and the two the restored run rewrites are uploaded again (accepted limit) |
| API-06 | UC-010; AC-010; REQ-006 | Phone pairing and node files | Same suite | ENV-1 | Pass | same | `4 files of the application's own refused` | Moved files open; `db/`, `logs/`, `runtime/`, global `db` answer 403 |
| API-07 | UC-006, UC-001; AC-003; REQ-003 | Real CLIs across the update: which knowledge folders the model is told | Temporary probe `evidence/probes/cli-upgrade.e2e.test.ts.txt`: a conversation begun on v1.5.21, continued on this build, plus a new application run, per runtime; then the Claude Agent SDK alone (`probes/claude-resume-probe.mjs.txt`) | ENV-2 | **Fail** | `API-07-real-clis-across-update.txt`, `API-07-claude-resume-prompt.txt`, `probes/` | `AssertionError: resumed: expected '<data>/memory/semantic-global' to contain '<data>/applications/configuration-pro…'`; `resumed with PROMPT-B: the model received ["PROMPT-A"]` | New runs: all five right. Resumed: Codex and native right; Grok and Antigravity keep the old folders (accepted); **Claude keeps the old folders (not accepted)** |
| API-08 | UC-006, UC-001; AC-003; REQ-003 | Real `dsh` | Temporary probe `tests/tmp-am978/deepseek.e2e.test.ts`; the resume case also on v1.5.21 source | ENV-2 | Pass | `API-08-deepseek-resume.txt` | `"runFolderInApplication": true`; `"oldInstructionsStillThere": true` | Current instructions reach a resumed run. The creation-time copy, with the old folders, is sent too, first; v1.5.21 also sends both. Raised with the API-07 question |
| API-09 | UC-004, UC-005; AC-005, AC-006; REQ-004 | `search_memory` with the real default embedding model | Temporary probe `tests/tmp-am978/search-separation.e2e.test.ts` | ENV-1 | Pass | `API-09-search-separation.txt` | 18 `asks about` lines; each `shows [<asker>]` | By word and by meaning, both groups |
| API-10 | UC-012; AC-001 | Standalone application host | `vitest run tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` | ENV-1 | Pass | `API-10-standalone-host.txt` | 1 ✓ line | New assertions: run and knowledge folders in the application's home, nothing in the platform's |
| API-11 | UC-006, UC-007, UC-002; AC-008, AC-009, AC-013 | Isolated desktop instance on data v1.5.21 wrote | First start; Memory page Browse, Index, Search; open and resume an old run; its changed file; delete it; show application runs, open the application's team run; start a team run and delete it | ENV-4 | Pass | `API-11-isolated-desktop.txt`, `API-11-01` to `API-11-06` (`.png`) | `Scanned 10; migrated 10; skipped 0; failed 0.`; `probe_solo_2c054315*: 0`; `probe_team_c1c2e4f3*: 0` | All views read the application's folder; a shared agent shows its runs from both homes |
| API-12 | UC-007; AC-011, AC-012 | Linux file system | `docker run --rm --network none am978-linux:run ./node_modules/.bin/vitest run` on the two migration unit files and the three upgrade suites | ENV-3 | Pass | `API-12-linux.txt` | `Tests  1 failed | 52 passed (53)`, then `Tests  31 passed (31)` | The one failure is the test that makes a folder read-only, which the container's root user can still write; its file passes with `--cap-drop DAC_OVERRIDE` |
| API-13 | UC-004, UC-006; AC-013; REQ-008 | Product texts and documents | Reading check | ENV-1 | **Fail** (minor) | `API-13-texts.txt` | `which searches every agent's semantic memory` | `docs/modules/agent_tools.md` lines 115-118 is no longer true for application agents; the other texts are |
| API-14 | Release build | Fresh clone: frozen install, desktop build, server image builder stage | `TESTING.md` Fresh-start build commands | ENV-3 | Pass | `API-14-fresh-start-desktop.txt`, `API-14-fresh-start-container-builder.txt` | `naming to docker.io/library/am978-builder:53f1f353 done` | Image runtime stage and linux/amd64 not built |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-02 (IMP-19), API-03, API-07, API-10, API-11 | Proven | - |
| AC-002 | Yes | API-02, API-04, API-11 | Proven | - |
| AC-003 | Yes | API-07, API-08 | **Not Proven (fails)** for a resumed Claude Code conversation; proven for new runs on six runtimes | - |
| AC-004 | Yes | API-02 (unit, byte equality) | Proven | - |
| AC-005 | Yes | API-09, API-02 | Proven | - |
| AC-006 | Yes | API-09, API-02 | Proven | - |
| AC-007 | Yes | API-02 (IMP-18) | Proven | - |
| AC-008 | Yes | API-03, API-04, API-11, API-02 | Proven | - |
| AC-009 | Yes | API-11, API-02 | Proven | - |
| AC-010 | Yes | API-05, API-06 | Proven | - |
| AC-011 | Yes | API-02, API-03, API-11, API-12 | Proven | - |
| AC-012 | Yes | API-02 (IMP-18), API-12 | Proven | - |
| AC-013 | No (REQ-008, Should) | API-13 | **Not Proven (fails)**: one module document sentence | - |

## Validation Confidence Scorecard (Mandatory)

Post-repository: after API-01 to API-06 and API-10. Final: after API-07 to API-09 and API-11 to API-14.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 50% | API-02 to API-13 | AC-003 (critical) fails for a resumed Claude conversation; AC-013 fails | A decision on Claude resume and its fix; the document sentence |
| Changed-boundary execution directness | 90% | 95% | Moves, file opening, Sync, phone, CLIs, embedding model, desktop, Linux, all on the real code | The image's runtime stage and linux/amd64 not built | Delivery's release pipeline |
| Cross-boundary integration realism and mock gap | 80% | 75% | Real released build, real CLI programs, real pairing | The Claude Code boundary does not behave as the design assumed; models are stand-ins | The Claude fix, proven with the real CLI |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | Data written by v1.5.21 through public APIs; installed CLIs; packaged desktop build | Made-up data, one machine for both paired nodes | - |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 90% | API-02 and API-12 (unfinished attempts, unreadable records, prerequisites), second start (API-03), removed application | A node stopped in the middle of the move is covered by the migration's tests, not by stopping a real start | - |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-11 | The phone app's screens (its server routes are covered, API-06) | - |
| Durable regression coverage quality and relevance | 90% | 85% | Two new gated suites, one extended test, reused suites | No durable test of a resumed CLI conversation across a folder move; the upgrade suites run only with a built released app | A durable Claude resume case once the decision is made |

- Overall post-repository confidence: 86%
- Overall final confidence: 84%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `No` (AC-003)
- Any final applicable category below `90%`: `Yes` — requirement proof 50%, integration 75%, durable coverage 85%
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: resumed Claude Code conversations keep the old knowledge folders until Claude Code compacts them; application-bound runs that live long would go on writing knowledge into the platform's memory, its global folder included. This consequence follows from what the model is told (API-07); a write by a real Claude model was not observed, as the model is a stand-in.

### Observations That Are Not Failures

- **DeepSeek Harness (API-08):** a resumed run is sent the creation-time instructions (old folders) before the current ones. v1.5.21 also sends both; here they disagree. Decide it together with the Claude question.
- **A shared agent working for an application:** what it wrote into its own knowledge folder before the update stays in `<data>/memory/semantic/<agent>`; the same agent working for that application now starts with an empty folder in the application's memory (seen in API-11). This follows REQ-002; no upstream document states it. Worth a line in the release notes.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode (`Browser`/`Live API`/`Project Desktop Validation`/`CLI`/`Lifecycle`/`Worker or Distributed`/`Other`/`None`): Project Desktop Validation, CLI, Lifecycle, Worker or Distributed
- Confidence gap or residual risk it addresses, and the expected gain: what a user sees in the desktop app after the update; the real runtime programs; a Linux file system.
- Browser validation needed, and why or why not: the Memory page and run history are web-equivalent; they are checked in the isolated desktop instance (API-11).
- Outcome: executed (API-07 to API-09, API-11 to API-14). It found both failures.

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: packaged build from the fresh clone, run as an isolated instance on data a built v1.5.21 server had written; extra steps as in Deviations.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: API-11 (Memory page, history, file view, resume, delete); API-11 also shows the bundled server migrating at its first start. No shell code changed.
- Effect on any already-running desktop application: `None` (own ports and data root; only that instance was stopped).
- Behavior not directly proven and its confidence consequence: none material.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Migration Required`.
- Representative existing data used: application agent and team runs written by v1.5.21, with changed knowledge and workspace files, a published artifact, reference files between members, a file from a paired node, attached pictures, and platform runs beside them.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the migration outcome: API-02, API-03, API-04, API-05, API-11, API-12.
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: a Windows-native server (not a shipped configuration); its path form is unit-tested (API-12 output, "paths as Windows writes them").

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

All under `autobyteus-server-ts/`.

| Path / Test | Change | Case IDs | Removal Rationale |
| --- | --- | --- | --- |
| `tests/e2e/app-data-migrations/application-memory-folders-files.e2e.test.ts` (7 tests, gated by `APPLICATION_MEMORY_UPGRADE_BASE_APP`) | Added | API-03 | - |
| `tests/e2e/app-data-migrations/application-memory-folders-two-nodes.e2e.test.ts` (6 tests, same gate) | Added | API-04, API-05, API-06 | - |
| `tests/e2e/helpers/tool-calling-model-stand-in.ts` | Added | API-03 to API-06 | - |
| `tests/e2e/helpers/built-studio-roots.ts` (optional port) | Updated | API-04 | - |
| `tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` (asserts the application's folders) | Updated | API-10 | - |

- Added or updated paths attached for proportional test-code review: `Not Applicable` this round (`Fail`).
- Diff or repository evidence supplied for removed paths: none removed.
- Waiting for the fix (`Next Round`): a durable case for a resumed Claude Code conversation across the update, in the form the decision gives it.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers | Local stand-ins (LM Studio form for the native runtime, scripted endpoints for the CLIs) | The changed behavior is what the model is told and where files land, both recorded exactly; no key is needed | No real model's own choice of where to write was observed |
| Second node, Memory Sync hub | Real built servers on the same machine, loopback | No second machine needed for the protocol | No real network between them |
| Paired phone | The test's HTTP client with a real pairing credential | The changed code is the server's access rule | The phone app's screens not run |
| Linux | Docker Desktop's Linux VM, arm64 | No Linux host | linux/amd64 not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Four temporary probes in `tests/tmp-am978/` | Yes | Copied to `evidence/probes/`, then removed | Removed |
| Released v1.5.21 build, test data roots, CLI homes, embedding model, fresh clones (temporary folder) | Yes | Removed after the evidence was committed | See the revision record |
| Isolated desktop instance `iso-51090-ce39` and its model stand-in | Yes | `pnpm isolated-app stop`; stand-in ended | `isolated-app list` shows none; no process left |
| Docker images `am978-*` | Yes | Removed; containers and volumes are as before | The public base image `node:22-bookworm` and build cache remain |
| `dist/` of the two application SDK packages in the worktree | Build output | Left, not committed | Untracked |

## Preliminary Classification (On `Fail`)

- What each failing case's test really held, delayed or scripted: API-07: only the model's replies were scripted, by a local stand-in; nothing was held or delayed; the CLI programs, both server builds and the move were real. One diagnosis run logged the CLI's arguments and input through a wrapper that changed neither. API-13: a reading check.
- **API-07: `Design Impact`** (owner: Solution Designer). AutoByteus composes the right instructions and passes them on `--resume`; Claude Code (2.1.265 and later, by default) keeps the system prompt it recorded at the conversation's first request and shows the model that one until compaction. The design and its review take for granted that a resumed Claude run is told the current folders. The Claude Agent SDK documents an option, `systemPrompt: {type: 'custom', prompt, snapshot: false}` (SDK 0.3.257 or later; the repository pins 0.3.280), which the SDK-only probe shows working; it must be passed on every resume and gives up the prompt cache. The same page tells applications to keep recording on in production and to send changed instructions in the conversation instead (in the next user message, or as a `UserPromptSubmit` hook's `additionalContext`); that way was not tried here. The last way is to ask the user to accept this limit, as he did for Antigravity and Grok Build. Choosing among them is a design decision. Source: <https://code.claude.com/docs/en/agent-sdk/modifying-system-prompts>.
- **API-13: `Local Fix`** (owner: Implementation Engineer). `autobyteus-server-ts/docs/modules/agent_tools.md` lines 115-118 still says `search_memory` "searches every agent's semantic memory, the global one and the past work of every run".

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-003 (resumed Claude Code conversation), AC-013 (one document sentence)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: API-07 `Design Impact`, Solution Designer; API-13 `Local Fix`, Implementation Engineer
- Next recipient from `get_handoff_rules`: `/code_reviewer` (focused failure-origin review)
- Notes: everything else passed, including the received and changed files on data a released build wrote (API-03, API-04), which the code review asked about.
