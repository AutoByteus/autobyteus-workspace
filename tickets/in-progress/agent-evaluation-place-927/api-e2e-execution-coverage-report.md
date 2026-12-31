# API/E2E Execution Coverage Report

autobyteus-927. The current round is **round 4, part 3, the page Agent Builder**. Rounds 1 to 3 (part 1, the evaluation
instance tools) follow it under "Earlier rounds", as they stood.

## Round 5, paused (no result yet)

Stopped on the user's word so that the branch can first be based on the newest `origin/personal`. Results so far are on
`ba389c5d47`, before that merge. The full round 4 report follows and stays the latest result (`Fail`, `API-REV-004`); its F-1
is fixed in `27b9c9fb92`.

| Case ID | State on `ba389c5d47` | Evidence Files | Look For |
| --- | --- | --- | --- |
| R4-15 | Pass | `R4-15-round5-dev-server.log`, `R4-15-round5-chat-on-dev-server.png`, `R4-15-round5-agent-builder-on-dev-server.png` | `moduleErrors` `[]` on five routes; "SDD-10 Pass" |
| R4-06 | Pass, ABP-001 to ABP-008, on the committed code | `R4-06-round5-agent-builder-page-probe.log` | eight "Pass" lines |
| R4-05 | Not finished: scripted probes done (dock stale, FU-017; 4/4 with stand-ins), live draft-rows done, chat-entry stopped after C14, polish and menus not run | `R4-05-round5-browser-probes.log` | live reds are the known ones (FU-018) |
| R5-01 | Not started (Linux run of the builder's server tests) | — | — |

AC-006: decided during the round (DEC-066, SR-089). Proven by R4-09: verdict, model, report. `Accepted Unverified Risk`:
reaching each test's output from the answer, old next to new (FU-020). For delivery, as a known limit in the release notes: "The
answer names the report of a test. The outputs of the single test runs are kept as archives in the conversation's folder, which
the app can't open yet."

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`, section
  "Round 4"
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-004`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 4; `/code_reviewer`: source review of part 3 passes (CRR-006), ready for API/E2E
- Prior round reviewed: 3 (`API-REV-003`, `Pass`, 96%). It concerns part 1; none of its cases is rerun.
- Base merged since the prior round: `No`. `origin/personal` (`ccaac1c5e4`) is not merged into the branch yet; the code
  reviewer reports one conflict, in `AgentEventMonitor.vue`, where both sides' lines stay.
- Deviations from the investigation's plan, and why: R4-15 added (finding F-1). F-1 stops the development server, so
  R4-05 and R4-06 ran a second time in a disposable clone with the one parameter renamed. Those runs are diagnostic and
  are not sign-off.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927/tickets/in-progress/agent-evaluation-place-927/evidence/`
  (round 4 files start with `R4-`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Not Applicable` (the round fails; failure-origin review is requested)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `4d3e9e19fb` (source `311d46d559`), fresh clone outside `autobyteus_org` | macOS 25.6.0 arm64, Node 22.23.1 | server built from the clone; Nuxt development server; headless Google Chrome | `env -i` allowlist, own HOME, TMPDIR and data per run, loopback; scripted AGY agent and LM Studio stand-in |
| ENV-2 | ENV-1 with one parameter of `chatDraftModelControls.ts` renamed in the clone (diagnostic, not committed) | same | same | same; live composer probes use this Mac's Claude sign-in (haiku), no API key |
| ENV-3 | `4d3e9e19fb` unmodified | same | desktop app built from the clone, personal flavor, mac arm64, unsigned (version 1.5.22) | `isolated-app start`, own data folders, clean environment, this Mac's Claude sign-in (Claude Sonnet 5.6), no provider key; real `AutoByteus/autobyteus-agents` package from GitHub (`1a98f08`) |
| ENV-4 | ENV-3's build | same | ENV-3 started inside `sandbox-exec` with `--no-sandbox` | the app and everything it starts cannot read or run Git, `gh`, Node, npm, npx, pnpm, yarn, Docker, ripgrep, Homebrew; `python3` and Claude Code run |
| ENV-5 | released `1.5.23` (`/Applications/AutoByteus.app`, run with its own data folder) and ENV-3's build | same | both desktop apps on one test data folder | the user's running app and data are not used |

## Cases

`T` is the ticket folder. `<work>` in evidence files is the disposable folder of this round.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R4-01 | build inputs | release build | fresh clone; `pnpm install --frozen-lockfile`; hygiene, licensing, Prisma, terminal runtime; `pnpm -C autobyteus-web build:electron:mac` (personal, arm64) | ENV-1 | Pass | `R4-01-fresh-clone-build.log` | exit 0 lines | signing and notarizing not run (runner secrets); the build leaves untracked `dist` folders of the application SDK, as on base |
| R4-02 | gates | types, codegen, catalog, cycles | `check:module-cycles --ticket`, both `typecheck`, `codegen:check`, `check:test-catalog` | ENV-1 | Pass | `R4-02-gates.log` | "no new reciprocal folder pair"; "production errors: 0"; "3820 test files in 83 groups ... OK" | test-file type errors at baseline (711 server, 84 web) |
| R4-03 | UC-012, UC-004, UC-009 | server over HTTP | server E2E of the picked groups, 43 files, `env -i`; scripted-AGY files again with `ANTIGRAVITY_CLI_COMMAND` | ENV-1 | Pass | `R4-03-server-e2e-picked-groups.log` | "30 passed \| 1 skipped" for the AGY files; no failure left | first pass failed to load the scripted files (my environment); live-model and timing suites stay off |
| R4-04 | UC-002, 003, 004, 007, 009, 011, 012; AC-007, AC-008 | built server: GraphQL, history reads, store file | `vitest run tests/e2e/agent-builder --reporter=verbose` | ENV-1 | Pass | `R4-04-agent-builder-server-e2e.log` | "Tests  5 passed (5)" | new durable test, AB-E2E-001 to 005 |
| R4-05 | UC-012 | New chat and run list in a browser | `test:e2e` probes of `composer` and `run-list` | ENV-2 (diagnostic) | Next Round | `R4-05-existing-browser-probes.log` | scripted probes all Pass except `dock`; live reds are red on base too | rerun on the fixed commit. `dock` stale on base too (FU-017); live composer reds on base too (FU-018) |
| R4-06 | UC-001 to 004, 009, 011, 016; AC-001, 003, 008, 011, 015, 019, 021, 022 | page in a browser, real server, scripted model | `pnpm -C autobyteus-web test:e2e:agent-builder` | ENV-1: Fail; ENV-2: 8/8 (diagnostic) | Next Round | `R4-06-agent-builder-page-probe.log`, `R4-06-two-runtimes-reopened.png`, `R4-06-workspaces-and-builder-rows.png` | part 1 of the log: "does not provide an export named 'actions'"; part 5: ABP-001..008 Pass; part 4: the control mutation fails ABP-004..007 | new durable probe; waits for the F-1 fix |
| R4-07 | UC-016, UC-001; AC-015, AC-001, AC-011, AC-021, AC-022 | built app, real GitHub package | `page-1-no-package.mjs`, `page-2-field-and-list.mjs` on a fresh instance | ENV-3 | Pass | implementation probes' output, summarized in the progress log | "checks: 14 passed, 0 failed", "26 passed, 0 failed" | |
| R4-08 | UC-001; AC-001 | built app, no key | first send on a fresh node; same in New chat | ENV-3 | Pass | `R4-08-first-send-no-key.log`, `.png` | "No Anthropic key in use"; Continue, Switch model, Open Key Vault | same words as New chat |
| R4-09 | UC-002, UC-006; AC-003, AC-004, AC-005, AC-006 | built app, real model | own agent used once before; dragged in, sent with nothing typed; fingerprints before, at the question, after Yes; report and an archive opened | ENV-3 | Pass for AC-003, 004, 005; AC-006 partly | `R4-09-evaluate-own-agent.log`, `R4-09-*.png` | "identical (14 lines..."; after Yes only `agent.md` changes; "Preview not available for this file type." | the answer links the report, not the outputs (OB-3) |
| R4-10 | UC-009; AC-009 | built app, real model | user edits the agent, then "I changed it, test it again." | ENV-3 | Pass | `R4-10-test-again.log` | "Old: the previous version's runs (`../runs/`)"; "identical" | 14 instance starts, 14 stops, none left |
| R4-11 | UC-008; AC-010 | built app, real model | "Test it once with DeepSeek Harness too." (no DeepSeek key) | ENV-3 | Pass | `R4-11-missing-key.log`, `.png` | "there's no DeepSeek key in use"; "Settings → Key Vault" | agent not touched |
| R4-12 | UC-002, UC-003; AC-018, AC-002 | built app without developer tools | create an agent, chat with it, drag it in with a wish, keep the new version; audit of the commands | ENV-4 | Pass | `R4-12-no-developer-tools.log`, `R4-12-new-agent-answers.png`, `R4-12-keep-question.png` | "git: not found", "node: not found"; three "git: command not found"; after Yes only `agent.md` differs | the builder tried `git` three times while creating and went on without it; the Node it used is the app's own program; evaluation instances ran inside the same restriction |
| R4-13 | UC-001, UC-009; AC-019 | built app, two runtimes | Team builder, reviewer on another runtime, sent from the page, app restarted, reopened | ENV-3 | Pass | `R4-13-two-runtimes-restart.log`, `R4-13-members-chosen.png`, `R4-13-reviewer-settings-after-restart.png`, `R4-13-reviewer-answers-after-restart.png` | "Not all members use these settings"; "/agent_package_reviewer: codex_app_server gpt-6-luna"; after the restart "GPT-6-Luna Codex App Server" | after the restart the reviewer answered "ready" in its own conversation and did not send it back (the model's choice) |
| R4-14 | UC-009; design limit 2 | released 1.5.23 and this build on one data folder | old makes runs; new reads them and makes a builder conversation; old; new | ENV-5 | Pass | `R4-14-older-app-and-this-build.log`, `R4-14-1.5.23-lists-and-continues-builder-run.png`, `R4-14-this-build-again.png` | "builder true" again after the return; 1.5.23 lists the builder run under Workspaces | as design limit 2 says; no run lost in either direction |
| R4-15 | UC-012, UC-001 | web app on `pnpm dev` | open `/`, New chat, Agent Builder, Agents, Workspaces; counter-check with the parameter renamed; `test:e2e:send-delivery --cases SDD-10` on both | ENV-1, ENV-2 | **Fail** | `R4-15-dev-server-module-error.log`, `R4-15-new-chat-on-dev-server.png` | "Error 500 ... does not provide an export named 'actions'"; "SDD-10 Fail" as committed, "SDD-10 Pass" renamed | finding F-1 |
| R4-R1 | AC-007, AC-002, AC-005, AC-014, AC-016 | built app | Reused `IMP-52`, `IMP-55`, `IMP-58`, `IMP-62` | — | Pass | — | — | the later commits only moved two pieces and removed unused members |

### F-1: the app does not start on the development server

- Where: `autobyteus-web/components/chat/chatDraftModelControls.ts`, added in `f3652e391c`. The parameter is named
  `actions` and is used as `actions: Pick<RunDraftActions, 'setModel' | 'setModelConfig'>`. Nuxt's auto-import adds
  `import { actions } from "/_nuxt/stores/semanticMemoryFolderStore.ts"` to the module; that store has no export
  `actions`, so the browser refuses the module.
- Seen: `/`, `/chat` and `/agent-builder` show "Error 500"; starting a chat fails with "Failed to start a chat:
  SyntaxError ..." (existing probe `send-delivery`, case SDD-10).
- Not seen in the desktop app: the production build only warns (two `"actions" is not exported` lines) and the built
  app worked in R4-07 to R4-11. So a release would not show it, but no developer and no browser probe can use the
  development server.
- The base `92f0f92b86` file has no `actions`. Renaming only that parameter (to `draftActions`) removes the error.

### Observed on the way (true, but not cases)

- OB-1: a conversation of a single-agent builder shows no rows for runs it delegates
  (`components/builder/BuilderWorkRows.vue`). No builder that exists can delegate. Read in code, not run.
- OB-3 (AC-006, builder package, not app code): the builder's answer names the runs and links the report, but links no
  test output. The outputs are kept as `.tgz` archives, and the app cannot preview an archive. The builder's skill says
  "Give the user the paths of the outputs". The text of the builder lives in `AutoByteus/autobyteus-agents` (part 2,
  REQ-019), so no change of this repository fixes it.
- OB-4: a new node with only a Claude sign-in offers an AutoByteus model that needs a key, on the builder's page as on
  New chat. The error names the fix (R4-08).

## Acceptance-Criteria Proof

"On the development server" means the criterion is met in the built app but the same page cannot be opened on
`pnpm dev` (F-1).

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | R4-07, R4-08; R4-06 (diagnostic) | Proven (built app). Whether a first-time reader "can say at a glance" is a judgement; the page's two columns were read on screenshots | |
| AC-002 | Yes | R4-12, R4-R1 | Proven | |
| AC-003 | Yes | R4-07, R4-09 | Proven | |
| AC-004 | Yes | R4-09, R4-10 | Proven | |
| AC-005 | Yes | R4-09, R4-R1 | Proven | |
| AC-006 | Yes | R4-09 | **Not Proven** for "the user reaches every test run's output": the report and the model are reached, the outputs are not linked (OB-3) | |
| AC-007 | Yes | R4-R1 (two tests side by side), R4-04 (states and lists) | Proven | |
| AC-008 | Yes | R4-04, R4-13 | Proven | |
| AC-009 | Yes | R4-10 | Proven | |
| AC-010 | Yes | R4-11 | Proven (the runtime tried: DeepSeek Harness without a key) | |
| AC-011 | No | R4-07; R4-06 (diagnostic, second builder) | Proven | |
| AC-014 | Yes | R4-R1 | Proven (reused) | |
| AC-015 | Yes | R4-07, R4-08, R4-09 | Proven | |
| AC-016 | No | R4-R1 | Proven (reused) | |
| AC-018 | Yes | R4-12 | Proven, with the developer tools hidden by a restriction on this Mac (not a clean computer) | |
| AC-019 | Yes | R4-13; R4-06 (diagnostic) | Proven (built app: two runtimes; the single-agent line is the diagnostic browser probe) | |
| AC-021 | No | R4-07; R4-06 (diagnostic) | Proven | |
| AC-022 | No | R4-07; R4-06 (diagnostic) | Proven | |

AC-012, AC-013, AC-023 and AC-025 are part 1 (rounds 1 to 3). AC-020 and AC-024 are not in this ticket (DEC-048).

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 85% | R4-07 to R4-14 | AC-006: outputs are not linked; on `pnpm dev` the page does not open | F-1 fixed; a decision on OB-3 |
| Changed-boundary execution directness | 75% | 95% | R4-04, R4-07 to R4-14 | none material in the built app | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | real package, real builder, Claude and Codex | one builder package exists | — |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | R4-01, R4-12, R4-14 | Windows, Linux, a clean computer and a signed build not run | release pipeline and a clean machine |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | R4-04, R4-08, R4-11, R4-13, R4-14 | a full node from the page is checked after the 1050 merge | the meeting-point check |
| User-surface, browser, and desktop-shell confidence | 50% | 90% | R4-07 to R4-14; R4-06 diagnostic | the browser probes have no valid run on the committed code | rerun after the fix |
| Durable regression coverage quality and relevance | 75% | 85% | R4-04; R4-06 (8/8 patched, and its control fails) | the page probe cannot pass until F-1 is fixed | rerun after the fix |

- Overall post-repository confidence: 70%
- Overall final confidence: 91%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-006 in part)
- Any final applicable category below `90%`: `Yes` — requirement proof (F-1, AC-006), durable coverage (F-1)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F-1; OB-3; platforms other than this Mac

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run.
- Execution mode: built desktop app with a real model (R4-07 to R4-14), browser on a built server (R4-05, R4-06).
- Confidence gap it addresses: the page had no browser test, New chat's draft rules were taken apart, and several
  criteria had no run with a real builder.
- Browser validation needed, and why: yes; the page, the drag, the lists and the menu are the change.

## Desktop Application Validation (When Applicable)

- Approach executed: `isolated-app start` on builds from the fresh clone, one data folder per instance, driven over the
  loopback control port.
- Web-equivalent behavior: R4-07 to R4-12. Shell-specific or lifecycle behavior: R4-13 (restart), R4-14 (older and
  newer app on one data folder).
- Effect on any already-running desktop application: `None`.
- Behavior not directly proven: Windows and Linux; a computer that never had developer tools (ENV-4 hides them from the
  app, which is not the same as a clean machine); a signed and notarized build.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: no migration; a new file `agent-builder/agent_builder_runs.json`, and existing run
  data is read as it is.
- Representative existing data used: runs written by released 1.5.23 (R4-14).
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: R4-14, R4-04 (unreadable record is moved aside).
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: data of releases older than 1.5.23.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-builder/agent-builder-runs-built-server.e2e.test.ts` | Added | R4-04 | |
| `autobyteus-web/tests/e2e/agent-builder/agent-builder-page-probe.mjs` | Added | R4-06 | |
| `autobyteus-web/package.json` (script `test:e2e:agent-builder`) | Updated | R4-06 | |
| `TEST-CATALOG.md` (the two e2e folders in group `agent-builder`) | Updated | R4-02 | |

- Added, updated or moved paths attached for proportional test-code review: `Not Applicable` (failure-origin review
  first; they are review material after the fix). The page probe cannot pass on the committed code until F-1 is fixed.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| model in R4-04, R4-06 | scripted AGY agent, LM Studio stand-in | deterministic durable tests | real builders are covered by R4-07 to R4-14 |
| computer without developer tools | `sandbox-exec` profile | no clean Mac at hand | a clean Mac also lacks what the profile does not name; its `python3` is assumed (DEC-047) |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test instances of the built app and of 1.5.23 (own data folders and ports) | Yes | `isolated-app stop` | none running |
| Evaluation instances made by the test builders | Yes | the builders removed them; checked | no folder and no process left |
| Claude Code chats of the test runs (43 project folders, 47 temporary folders, 266 session entries) | Yes | removed; only folders named after this round's run folders | none left that match |
| Four Codex chats of the test runs | Yes | `codex delete` by ID | gone |
| Disposable clone, base clone, scripts and data in `<work>` | Yes | deleted after the evidence was committed | see the revision record |
| Diagnostic edits in the clone | Yes | reverted; no source file of the branch changed | — |
| The user's running app and its data; another ticket's test instance | No | not touched | — |

## Preliminary Classification (On `Fail`)

- What the failing case's test really held, delayed or scripted: R4-15 held nothing and scripted nothing: `pnpm dev`
  and a browser that opens the routes. The dev server pointed at a backend address with nothing behind it, which does
  not matter for loading a module.
- `Local Fix` (implementation): rename the parameter `actions` in `chatDraftModelControls.ts` (and keep the call site
  in step). Then R4-05, R4-06 and R4-15 run again on the fixed commit.
- AC-006 (OB-3) is a separate matter for the reviewer to place: it concerns the text of the builder in
  `autobyteus-agents`, which this round did not change.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-006 in part (OB-3).
  Not run: Windows and Linux.
- Evidence decisions requested: none.
- Preliminary classification and recommended owner: `Local Fix`, implementation engineer (F-1).
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review).
- Notes: the built app behaves as required in every journey that ran, apart from AC-006's output links; the failure is on
  the development server.
- For the merge (Solution Designer, SR-088, `design-spec-part-3.md` "Meeting autobyteus-1050 At The Merge"; for the
  delivery engineer): autobyteus-1050 (evaluation instances in a light sandbox) is in `origin/personal` (`e787c92280`)
  and this ticket merges second. Two files conflict and both keep both sides: `evaluation-instance-tool-contract.ts` and
  `AgentEventMonitor.vue`. Two lines of `release-notes.md` are out of date ("not a locked box", "not tried on Windows").
  To check after the merge, where the two meet: one real evaluation started from the page, in a sandboxed instance, and
  two at once with a full node (IMP-43). This round's real evaluations ran on the branch as it is, without 1050.

## Earlier rounds

Rounds 1 to 3, as they stood at `API-REV-003`.

autobyteus-927 part 1: the tools `start_evaluation_instance` and `stop_evaluation_instance`.

### Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`, with its
  sections "Round 2" and "Round 3"
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 3; the Solution Designer's evidence decisions DEC-038, DEC-044 and DEC-045: check the released
  build on Windows (`handoff-windows-pc-check.md`)
- Prior round reviewed: 2 (`API-REV-002`, `Pass`, 96%). Its cases are not rerun; their rows below stand as recorded.
- Round 3 tests the published release `v1.5.22-beta.9` (`9ed7d842ee`), not a local build. No source file is changed.
  Round 2 tested the source as `556e7b04d2`, before the merge and release.
- Deviations in round 3, and why: the check ran on a GitHub Windows machine, not the user's PC (DEC-045; DEC-046
  released the PC and was withdrawn, nothing was changed there). It took three runs: run 1 (`52734538760`) stopped at
  the app's first-start failure without reading why; run 2 (`52739765489`, `R3-run2-windows-36-of-38.log`) passed 36 of 38, one failure being my
  stand-in model, stopped by the app's quit because it ran as the node's user; run 3 (`52741954829`) passed 38 of 38.
  The workflow's log-masking step after the checks failed on a PowerShell error, so GitHub shows run 3 as failed and
  the uploaded logs were unmasked: they were searched for token shapes (none) and deleted.
- Deviations in round 2: API-26 (a control with no evaluation instance) added, through its
  reality check, when API-23 and API-25 found some of Codex's and Grok's own files gone or rewritten. The first desktop
  build came out as the "enterprise" flavor (guessed from branch names); it was packaged again as "personal", as in
  round 1, and only that build was tested.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927/tickets/in-progress/agent-evaluation-place-927/evidence/`
  (round 2 files start with `R2-`, round 3 files with `R3-`)

### Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

### Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `83aa105d87` (source as `556e7b04d2`) plus this round's test case and probes | macOS 25.6.0 arm64, Node 22.23.1 | built server, rebuilt this round | own data, HOME and TMPDIR per run, allowlisted environment, loopback, invented keys; load 25 to 45 on 10 cores |
| ENV-2 | same | same | same | the test node uses this computer's real `HOME`, `USER`, `LOGNAME` for the signed-in CLIs (claude 2.1.358, agy 1.6.6, grok 2.0.31); codex-cli 0.180.0 runs a scripted model in a test `CODEX_HOME` |
| ENV-3 | same | same | desktop app rebuilt from this source, personal flavor, unsigned local build (without the web type gate, FU-002) | `isolated-app start --from-worktree`: private data root and ports; real Claude sign-in |
| ENV-4 | same | Docker Desktop linux/arm64, Ubuntu 24.04, Node 22 | release image rebuilt from this source with `Dockerfile.monorepo`; runtimes from the node's own install | test-owned container and volumes, no published port, scripted model inside, invented keys |
| ENV-5 | `bc1bc37d51` (round 1) | same | the WSL image layer on round 1's image | reused result only |
| ENV-6 | published `v1.5.22-beta.9` (`9ed7d842ee`); test files `d6b26c3` on a throwaway branch | GitHub-hosted `windows-2025` (10.0.26100, x64 virtual machine), WSL 3.0.5.0, kernel 6.18.58.1 | the published installer (SHA256 `2ee5153a…`, installed `app.asar` `7abf4a1a…`); the app sets up its Linux from the release's WSL archive | fresh machine, administrator, WSL already on; the app's production profile; stand-in model as a custom provider; agent package from GitHub `AutoByteus/autobyteus-agents`; no key, no sign-in |

### Cases

`R1` is round 1 (source `6d5ade92b9`). A reused result is listed with why it still holds.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-009; AC-013 | server shutdown | Reused `IMP-01`, `IMP-02` | — | Pass | — | — | no shutdown source changed |
| API-02 | REQ-016 | unit and `others` layers of the picked groups | Reused `IMP-25`, `IMP-27` | — | Pass | — | — | run on `556e7b04d2`; 186 `others` tests |
| API-03 | AC-012, AC-013, AC-023, AC-025 | the feature's unit tests | Reused `IMP-25` (48 tests) | — | Pass | — | — | run on `556e7b04d2` |
| API-04 | — | typecheck, module cycles, catalog, architecture | `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:module-cycles --ticket`; `pnpm check:test-catalog`; `vitest run tests/architecture` | ENV-1 | Pass | `R2-API-04-static-checks.log` | "production errors: 0; test-file errors: 712 in 242 files (baseline 712 …)"; "Tests  91 passed (91)" | run after this round's test change |
| API-05 | UC-009, UC-011; AC-013, AC-023 | whole area on a built server | Reused `IMP-29`, `IMP-30` | — | Pass | — | — | Mac only on the new code; Linux is API-17 |
| API-06 | UC-012; REQ-016 | ungated server e2e of the picked groups | Reused R1 | ENV-1 (R1) | Pass | `API-06-server-e2e-picked-groups.log` | "Tests  183 passed \| 707 skipped (890)" | the diff removes one dependency from the composition and changes two texts; no other test names the tools |
| API-07 | UC-007; design limit 6 | six real instances; the seventh refused | `node probes/api-e2e/lifecycle.mjs` | ENV-1 | Pass | `R2-API-07-13-limit-team-delete.log` | "six instances run at once"; "of all the instances started, no process runs"; "all 13 checks passed" | |
| API-08 | UC-002, UC-014; AC-025; DEC-037 | copied keys reach stand-ins | Reused R1 | ENV-1 (R1) | Pass | `API-08-deepseek-and-native-stand-in.log` | "all 10 checks passed" | the instance's environment is built as before |
| API-09 | UC-008; AC-025 | a missing login or key is named | Reused R1 | ENV-1 (R1) | Pass | `API-09-missing-login-or-key-named.log` | "all 7 checks passed" | same |
| API-10 | UC-002; AC-025, AC-012 | the added account in use; its chats stay | `node probes/api-e2e/added-account.mjs` | ENV-2 | Pass | `R2-API-10-added-accounts.log` | "after the stop the chats are still in the added accounts' folders"; "all 17 checks passed" | |
| API-11 | UC-002, UC-006, UC-007; AC-025 | team on four vendor runtimes with tools and a delegation; old and new at once | Reused R1, start and run only | ENV-2 (R1) | Pass | `API-11-team-and-chats-removed.log` | "all 24 checks passed" | its chat-removal checks assert what DEC-040 dropped; API-23 replaces them; the probe is removed |
| API-12 | UC-014; AC-023 | the tools called by a builder on each runtime | Reused R1 | ENV-2 (R1) | Pass | `API-12-builder-on-each-runtime.log` | "all 5 checks passed" | only two texts changed; API-14 uses a real Claude builder on them |
| API-13 | UC-011; AC-023 | stopped team, deleted conversation | `node probes/api-e2e/lifecycle.mjs` | ENV-1 | Pass | `R2-API-07-13-limit-team-delete.log` | "the stopped team's instance is removed {\"seconds\":\"75.7\"}"; "the deleted conversation's instance is removed" | |
| API-14 | UC-014, UC-009; AC-012, AC-013 | built desktop app, real Claude builder, no key: test, then quit during a test | `node probes/api-e2e/journey.mjs` | ENV-3 | Pass | `R2-API-14-built-app-journey.log` | "none of the instance's processes runs"; "every tested chat is still in ~/.claude"; "the app's own data folder holds nothing"; "all 19 checks passed" | |
| API-15 | UC-009; AC-013, AC-023 | force quit of the built app during a test | `node probes/api-e2e/force-quit.mjs <app> instance` | ENV-3 | Pass, with AC-013's named limit | `R2-API-15-force-quit-during-a-test.log` | "the app's server IS STILL RUNNING"; "EADDRINUSE"; "after a start of the app that works, nothing of the instance is left" | the limit is DEC-039 / FU-004; the control without an instance is R1's |
| API-16 | UC-014; AC-023 | 60 minutes without a record change | Reused R1 | ENV-1 (R1) | Pass | `API-16-idle-60-minutes.log` | "all 10 checks passed" | the idle trigger is unchanged; the removal it calls is API-07 and API-13 |
| API-17 | UC-002; AC-025, AC-012, AC-013; DEC-038 | Linux release image: six runtimes answer in an instance; chats after the stop; the node's server killed with an instance running | `run-linux.sh`; `docker exec <container> node /probe/linux.mjs` | ENV-4 | Pass | `R2-API-17-linux-release-image.log` | "none of the instance's processes runs"; "the node's data folder holds nothing of the test run"; "after the server is killed: … {\"seconds\":0.519}"; "1 check(s) failed, 49 passed" | the one failing line is Codex deleting its own shell snapshot, shown in the same container with no AutoByteus |
| API-18 | UC-002; AC-025; DEC-038 | the WSL image layer's node | Reused R1 | ENV-5 | Pass | `API-18-wsl-image-layer.log` | "all 29 checks passed" | the layer differs in how programs launch, unchanged; the removed code was platform-independent |
| API-19 | UC-002; AC-025 | keys from a second node's shared Key Vault | DUR-01 (EVI-4) | ENV-1 | Pass | `R2-DUR-01-API-24-durable-e2e.log` | "EVI-4 …" | |
| API-20 | UC-002; AC-025 | Codex with the real default account | Reused `IMP-11` | — | Pass | — | — | start and run path unchanged |
| API-21 | UC-009; AC-023 | an instance whose server ends by itself | `node probes/api-e2e/instance-ends.mjs` | ENV-1 | Pass | `R2-API-21-instance-ends-by-itself.log` | "no folder, no process of either instance"; "all 6 checks passed" | |
| API-23 | UC-002, UC-014; **AC-012**, AC-023; DEC-040 | tested agents on Claude, Antigravity, Grok, Codex: chats and long outputs after the stop | `node probes/api-e2e/chats-stay.mjs` | ENV-2 | Pass | `R2-API-23-25-chats-stay-after-stop-and-kill.log`, `R2-API-26-control-without-instance.log` | "after the stop: none of the instance's processes runs"; "every file that held the tested agent's output still holds all of it" (four runtimes) | 10 processes before the stop, none after. One failing line is Codex removing its own shell snapshot: see below |
| API-24 | UC-007; REQ-013, CR-001 | the refusal on a relayed node | DUR-01 (EVI-5) | ENV-1 | Pass | `R2-DUR-01-API-24-durable-e2e.log` | "EVI-5 refuses an instance on a node that takes its models from another node's relay" | the node has the relay-peer setting and no paired peer: the refusal comes before anything would reach one |
| API-25 | UC-009; **AC-013**, AC-023 | the app's server killed while the four tested agents run a command | second half of `chats-stay.mjs` | ENV-2 | Pass | `R2-API-23-25-chats-stay-after-stop-and-kill.log`, `R2-API-26-control-without-instance.log` | "after the server is killed: none of the instance's processes runs {\"seconds\":2.277}"; "after the next start: the instance's folder is gone" | the other failing lines are Grok's and Codex's own files: see below |
| API-26 | UC-002; AC-012 | control: the same runs with no evaluation instance, ended by quit and by kill | `CONTROL=1 node probes/api-e2e/chats-stay.mjs grok_build,codex_app_server` | ENV-2 | Pass | `R2-API-26-control-without-instance.log` | the same files removed and rewritten, on the node itself | |
| DUR-01 | UC-014, UC-009; AC-012, AC-013, AC-023, AC-025 | built servers, scripted model | `env -i … vitest run tests/e2e/evaluation-instances --no-watch` | ENV-1 | Pass | `R2-DUR-01-API-24-durable-e2e.log` | "Tests  5 passed (5)" | |

| API-32 | precondition (DEC-045 step 1) | WSL 2 on the hosted Windows images | a workflow: import a small distribution with `--version 2` | `windows-2025`, `windows-2022` | Pass | `R3-API-32-wsl2-trial-on-runners.log` | `windows-2025` starts it as the image is; `windows-2022` after `wsl --update` | the app itself refuses Server 2022 (build below 22000) |
| API-27 | AC-025 (Windows) | published installer, first start, the app's Linux | silent install; start the app; wait for its server | ENV-6 | Pass, on the second try of the setup | `R3-run3-windows-38-of-38.log`, `R3-run3-first-start-failed.png`, `R3-run3-app-version-in-its-linux.png`, `R3-API-27-run1-first-start-failed.log` | "[API-27] … its server answers {\"seconds\":346"; "registered its distribution as WSL version 2" | the failed first try is FU-009 |
| API-28 | UC-002; AC-025, AC-012 | both tools from a real agent turn | the published `Agent Package Creator` starts an instance with one agent and one team, then stops it | ENV-6 | Pass | `R3-run3-windows-38-of-38.log` | "the answer has instanceId, address, … agents and teams"; "stop_evaluation_instance answers {\"stopped\":true}"; "process tree and folder are gone"; "holds nothing of the test outside the builder's own conversation and the logs" | |
| API-29 | UC-002; AC-025 | the merged skill's scripts run by `nodeJsProgram` | `instance.mjs run`, `say`, `wait`, then `scan-transcript.mjs <memoryFolder>` from the agent's terminal | ENV-6 | Pass | `R3-run3-windows-38-of-38.log` | "the scripts are the ones of autobyteus-agents 1a98f08"; "wait prints the tested agent's answer"; "3 records, 0 tool calls, 0 findings" | |
| API-30 | UC-007; REQ-013 | two instances of one node | two starts, one turn in each, two stops | ENV-6 | Pass | `R3-run3-windows-38-of-38.log` | "a second instance starts beside the first"; "both stop, and no process or folder of either is left" | |
| API-31 | UC-009; AC-013 | quit of the Windows app during a test, next start | start an instance, close the window, start the app, send a message | ENV-6 | Pass | `R3-run3-windows-38-of-38.log` | "no process of the instance is left after the quit"; "after the next start no instance folder"; "Running runs after the restart: 1 brought back" | quit by the window only; no force quit on Windows |

API-22 (round 1, `Fail`) is no longer a case: it expected nothing of a test to stay in the user's home, which DEC-040 and
the changed AC-012 dropped. API-23 takes its place with the opposite expectation.

#### Files the runtimes change themselves

API-23 and API-25 report 7 failing lines of 51. They name only these files, and API-26 shows the same ones change in the
same way when there is no evaluation instance at all:

| File | When | API-23/25 (instance) | API-26 (no instance) |
| --- | --- | --- | --- |
| Codex `shell_snapshots/<chat>.sh` | its program ends (stop, quit, kill) | removed | removed |
| Grok `agent-host/sessions/<chat>/grok-started-run` | killed during a turn | removed | removed |
| Grok `agent-transcripts/<chat>.jsonl`, `grok-last-active-at`, `meta.json`, `terminals/<n>.txt` | killed during a turn | rewritten | rewritten |

No source file of the app names any of them. The chats and outputs stay. So AC-012's "as after a normal chat" holds.

### Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-012 | Yes | API-14 (no key, no question, instance and app data clean), API-23, API-17, API-26, DUR-01 (EVI-1), API-28 | Proven | The limits AC-012 itself names stay: a program a tested agent detached goes on (E-45); the runtimes' chats stay. Windows (API-28): stop leaves no instance, and the app's data holds nothing of it; no subscription sign-in there. |
| AC-013 | Yes | API-14 (quit), API-15 (force quit), API-25 (server killed, real runtimes), API-17 (Linux, killed), DUR-01 (EVI-3), API-31 | Proven, with the limit AC-013 names | DEC-039, seen again in API-15: after a force quit of the desktop app the app's server goes on and the next start fails until it is ended; the instance goes with that server. Windows (API-31): quit of the app during a test; force quit not tried there. |
| AC-023 | Yes | API-07, API-13, API-16, API-21, API-23, DUR-01 (EVI-2, EVI-3) | Proven | |
| AC-025 | Yes | API-08, API-09, API-10, API-11, API-17, API-19, API-20, API-23, API-27 to API-30 | Proven, apart from the parts below | **Accepted:** a real provider accepting a copied key (DEC-037); on Windows, Windows 11 Home itself and a signed-in person's session (DEC-045); the vendor runtimes with a real sign-in were not part of the Windows check (DEC-038: start, one run and stop). Windows app, WSL kernel and x64 are now proven (API-27 to API-31). **Only the user can check:** a second, signed-in Grok account answering in an instance, and a signed-in added Claude account through the tools (the design's trial E-38 showed the variable works with the user's added Claude account). Tried: the added account folders are handed to the instance, and one without a sign-in is named as not signed in although the default one is signed in; a sign-in needs the user's own browser and a second subscription |

The reviewer's three untested points: (1) the changed code ran on the four vendor runtimes, the built desktop app and
Linux; after stop, quit and kill no instance process or folder is left (API-14, API-15, API-17, API-21, API-23, API-25).
(2) The probes expect the chats to stay, and they do. (3) The refusal on a relayed node names its reason (API-24).

### Validation Confidence Scorecard (Mandatory)

Post-repository: after API-01 to API-06, DUR-01 (with API-24) and the reused results.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80 | 97 | all four criteria, above | none within scope beyond the listed accepted and user-only parts | — |
| Changed-boundary execution directness | 90 | 98 | real server processes, tools, vendor programs, built app | none material | — |
| Cross-boundary integration realism and mock gap | 70 | 95 | API-10, API-14, API-17, API-23, API-25 | Codex as a tested agent ran a scripted model (real account: IMP-11); vendors' file layouts change with their versions | a real Codex turn once more |
| Environment, configuration, identity, and fixture fidelity | 75 | 95 | ENV-1 to ENV-4, ENV-6 | on macOS an unsigned local build; on Windows a Server 2025 virtual machine, fresh install, stand-in model | a run on a Windows 11 PC with a signed-in runtime |
| Failure, edge-case, lifecycle, and recovery evidence | 90 | 96 | API-07, API-13, API-15, API-17, API-21, API-23 to API-25, DUR-01 | the force-quit limit, pre-existing and named in AC-013 | FU-004 |
| User-surface, browser, and desktop-shell confidence | 60 | 96 | API-14, API-15, API-27, API-31 | the released build was run on Windows only | the released macOS build |
| Durable regression coverage quality and relevance | 92 | 95 | DUR-01 (5 tests), the unit tests of `IMP-25` | that the runtimes' chats stay has no durable case: it needs vendor programs and sign-ins (API-23 is the probe) | — |

- Overall post-repository confidence: 80%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Round 3 changes two category rows (environment: what supports it; desktop shell: 95 to 96); the average stays 96%.
- Confidence-limiting residual risks: Windows 11 Home, an upgraded installation and real sign-ins on Windows; vendors' file layouts changing; the app's force-quit limit (FU-004).

### Broader Validation Decision (Mandatory)

- Decision: `Required`, and run (API-07 to API-26; round 3: API-27 to API-32 on Windows, DEC-045).
- Execution mode: `Live API`, `Project Desktop Validation`, `Lifecycle`.
- Gap it addressed: repository tests replace the vendor programs, their sign-ins and their files, and run no desktop app.
  No vendor program and no built app had run on the changed removal.
- Browser validation needed: no; no web file changed.

### Desktop Application Validation

- Approach executed: the branch's desktop app, rebuilt from the new source, in an isolated instance (API-14, API-15).
- Web-equivalent behavior: none changed. Shell and lifecycle: stop, quit, force quit, next start.
- Effect on any already-running desktop application: `None`. Other isolated test apps from `/Users/Shared/qcapp` were
  running; they are not mine and no process of theirs was signalled.
- Not directly proven: the signed, packaged macOS release build.
- Round 3, Windows: the published app, installed by its installer (API-27 to API-31). The script drove the app window's
  own session over its debugging port, so the node's credential was never read; messages went over the chat's socket,
  not typed. The red box in `R3-run3-app-version-in-its-linux.png` is the Computer Engine extension, which needs
  `/dev/kvm`, not there in this virtual machine; unrelated to this ticket.

### Persisted-Data Transition Checks

Not applicable: only a new temporary folder; no stored format changed. `instance.json` now holds `{pid}`; an instance
folder lives only as long as its instance.

### Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the chat removal and its tests are gone)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: none
- Upstream recipient notified: none

### Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | Updated: EVI-5 added; `node()` takes extra server settings (round 2). The file is new in this ticket (round 1) and has not had a test-code review | DUR-01, API-19, API-24 | |
| `TEST-CATALOG.md` (group `evaluation-instances`: the e2e folder) | Updated (round 1) | DUR-01 | |

- Added, updated or moved paths attached for proportional test-code review: `Yes`

Probes (ticket evidence, not durable coverage): `long-output.mjs` is now `chats-stay.mjs`; `team-and-chats.mjs` removed
(last at `f737505770`); `added-account.mjs`, `journey.mjs`, `linux.mjs` expect the chats to stay; they, `lifecycle.mjs`
and `instance-ends.mjs` check the whole process tree; `codex-snapshot-control.mjs` added.

### Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers for AutoByteus and DeepSeek Harness, and vendor runtimes in the container | scripted model on loopback, invented keys | TESTING.md forbids real keys in test instances (DEC-037) | a real provider accepting the copied key |
| Codex's model | scripted model, real Codex program, test `CODEX_HOME` | keeps the test's Codex chats out of the user's home; the account was at its usage limit in round 1 | the real-account turn is IMP-11's |
| Relay node of a relayed node | the relay-peer setting only | the refusal comes before anything would reach a relay | none for the refusal |
| Windows, WSL (rounds 1 and 2) | the Linux image on arm64; round 1's WSL layer | no Windows PC (DEC-038) | closed by round 3 |
| The user's Windows 11 PC (round 3) | a GitHub-hosted `windows-2025` virtual machine | the PC is in use for an upgrade fault (DEC-045, SR-063) | Windows 11 Home, a signed-in session, an upgraded installation |
| Model provider on Windows | a stand-in model inside the app's Linux, added as a custom provider | no key or sign-in goes to the runner; the repository is public | a real runtime or provider on Windows |

### Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probes under `probes/api-e2e/` | Yes | kept as evidence | committed |
| Test nodes and instances | Yes | stopped by exact pid | no process of this run left; no instance folder left in the temporary folder |
| Isolated desktop app instance | Yes | `isolated-app stop` | data root removed |
| Container `autobyteus-927-api17`, its two volumes, image `autobyteus-927-release:arm64` | Yes | removed by exact name | containers and volumes as before the run; one image more, `nginx:alpine`, pulled by someone else meanwhile, left |
| Docker build cache of the image builds (12.4 GB after round 1, 19.9 GB now; none before round 1) | Yes | left: TESTING.md allows no prune command | `docker builder prune` reclaims it |
| Test chats in this computer's Claude, Antigravity and Grok homes (14) and the folders named after this run's folders | Yes | removed by exact ID with the removal code of `6d5ade92b9`, then the folders by exact name | no file is named after one. Vendors' own logs, indexes and `conversation_summaries.db` rows naming the test paths are left; vendor databases are not edited |
| 12 Claude Code temporary folders of round 1's runs in `/private/tmp/claude-501/` | Yes (round 1 did not remove them) | removed by exact name | gone |
| Run folders, copied Antigravity token, build output of the two SDK packages | Yes | removed | removed; the gitignored app build in `autobyteus-web/electron-dist/` is left with the worktree |
| User's running app, its data, node containers, CLI settings | No | not touched | CLI settings files unchanged (API-10) |
| Round 3: throwaway branch `e2e/927-windows-wsl2` and its runs' uploaded files | Yes | branch deleted; three artifacts deleted (the trial had none) | `git ls-remote` shows no such branch; each run lists 0 artifacts. The four runs' logs stay on GitHub: stand-in text and test paths only |
| Round 3: the user's Windows PC | No | nothing to clean | only read-only state queries and boot-time polls before and around its restart; nothing changed |
| Round 3: rehearsal of the script on this Mac (built app, own data root), downloaded installer, scratch folders, the two SDK packages' build output | Yes | removed | removed |

### Preliminary Classification

`N/A` — no failing case.

### Latest Authoritative Result

- Result: `Pass` (round 3, the check on Windows: 38 of 38 on the published `v1.5.22-beta.9`)
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-025 parts accepted (DEC-037;
  Windows 11 Home and a signed-in session, DEC-045) and one only the user can check (a second signed-in Grok or added
  Claude account). Not checked on Windows: the vendor runtimes with a real sign-in, an upgraded installation, the
  Windows permission prompts and restart of a first WSL setup, a force quit.
- Found outside this ticket: FU-009 (the app's first Windows setup try fails and is named as a failed download).
- Evidence decisions requested: none.
- Preliminary classification and recommended owner: none.
- Next recipient: `/solution_designer` (as its Windows-check handoff asks; no durable test changed in round 3, no
  delivery follows).
- Notes from round 2: nothing open from round 1 (API-22 fell away with DEC-040; CR-001 fixed and seen on a built server in API-24;
  CR-002 and CR-003 fixed in the documents, per CRR-003). Carried, by design: a Grok key written by hand into the node's `.env` is not passed to an
  instance. Shared keys a node already holds stay usable for up to 24 hours after the sharing node goes off. A computer
  asleep for more than 60 minutes loses its instance by the idle rule.
