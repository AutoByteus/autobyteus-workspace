# API/E2E Coverage Investigation: autobyteus-961 (the Computer Engine brings its own agent tools and skill)

`<T>` is this ticket folder. Paths starting `tests/` are under `autobyteus-server-ts/`. "E" is the
autobyteus-extensions worktree.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-006; DEC-009 by SR-008, replaced by DEC-010 in SR-009)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-006 to SR-009)
- Design Spec: `design-spec.md` (SR-007)
- Supplemental Task Artifacts: `contract-prototype/`, `follow-ups.md`, `linux-check-request.md`, `release-request.md`
- Design Review Report: `design-review-report.md` (Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (Pass, 10/10)
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 2 (see "Round 2" at the end)
- Trigger: Code Reviewer's Pass, 2026-12-26; then the Solution Designer's instruction to merge E's `origin/main`
  before live checks, his evidence decision DEC-009, and DEC-010, which replaces it
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The five computer tools and the skill `autobyteus-computers` leave AutoByteus and come with the Computer Engine
extension 2.0.0 (extension contract 10, `ctx.computers`). One tick gives an agent all six. Results, limits and refusal
codes stay. An application's agent gets this extension's kit and no other's. Managing computers stays in AutoByteus.
The computers people already have, with files and logins, survive the update of the app and then of the extension.
SR-007: the native runtime hands a model a JSON answer once, for every extension.

Trees under validation:

| Repository | Commit | Note |
| --- | --- | --- |
| autobyteus-workspace-superrepo | `3b1ad430c5` (source `a59c485884`) | documents only after the source commit |
| autobyteus-extensions | `1d26e8f76f` | `fa44233` + `origin/main` `86347b6` (autobyteus-935), merged by API/E2E as the Solution Designer asked; no conflict |
| autobyteus-agents | `650d4a4` | unchanged |

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-010.
- Real-use scenarios added: none beyond them; UPG-03 to UPG-05 join UC-005 and UC-007 in the order AC-007 names.
- Scenarios that fit no listed use case: None.
- Rejected by the designer and not tested: an agent's own tool named `create_computer`; an engine update in the middle
  of an agent's command; UC-011 (withdrawn).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | AC-001, AC-002 | Tick and untick, live on the app |
| UC-002 | Refactored | AC-003, AC-004 | Same results and refusals as the released tools, on a native and an external runtime |
| UC-003 | Changed | AC-005 | The sample application, live |
| UC-004 | Passing through | AC-006 | Recorded end-to-end run |
| UC-005 | New | AC-008 | New app with engine 1.0.0, live |
| UC-006 | Passing through | AC-009 | Released stable app with a catalog listing 2.0.0 |
| UC-007 | Passing through | AC-007 | Update with a kept computer, file and login |
| UC-008 | Passing through | AC-008 | Settings and the Computers tab |
| UC-009 | Passing through | AC-011 | Earlier and new conversations |
| UC-010 | Changed | AC-012 | Old names give nothing; the tick gives them |
| Native answer form (SR-007), every extension | Changed | design SR-007, code review C-01 | Desktop Control's answers read once |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Kits by run kind, `ctx.computers`, gateway | Unit, E2E with a test extension | The real extension package in a real node | Live nodes and app |
| API / transport / contract | Yes | Contract 10; tools over Agent Tools MCP and natively | Contract tests, E2E | Real model calls with the real package | Live native and Codex turns |
| Frontend component / state | No | Comments and specs only (`autobyteus-web/utils`) | Web specs | A card fed by an extension's answer | One live look |
| Browser integration / user journey | Yes | Agent page tick, extension card, Computers tab | None live | All of it | Isolated desktop app |
| Authentication / session / permissions | Yes | Application rule; integration access for own skills | Unit, E2E | None material | None |
| Desktop renderer / web-equivalent UI | Yes | As above | Web specs | As above | Isolated desktop app |
| Desktop shell / Electron-specific | No | - | - | - | - |
| Process / lifecycle | Yes | Composition; engine start, stop, update with the merged command runner | Unit; engine suite on `fa44233` | The merged package on a real engine | Live engine suites |
| Persisted-data transition | Yes (directly usable) | Computers' records and the machine keep their form | IMP-20 on `fa44233` | From the released app to this one | Released-app update journey |
| Worker / queue / distributed coordination | No | - | - | - | - |
| External integration | Yes | Lima, Docker images, model providers | IMP live runs | Linux | Arranged Linux node (DEC-009) |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-961-computer-engine-agent-kit`
- Stack: pnpm workspace; Fastify/GraphQL server, Nuxt web, Electron; extensions are dependency-free Node packages
- Testing guidelines: `TESTING.md` and `TEST-CATALOG.md` (superrepo); `TESTING.md` and `README.md` §Tests (E)
- Conflicting or unclear instructions: none found
- Changed build-input paths: server repository, none (`applications/computer-desk` JSON and README, `docs/`,
  `GLOSSARY.md`, `autobyteus-*/src` and tests are not in the list), so no fresh-start build there. E: a package and its
  tests changed, so a fresh-start build (EXT-01)
- Required secrets available: Yes (test vault through the sharing node; values never printed)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Layers, live gates, isolation | `env -i` with an allow list; never the user's node or data; one heavy run at a time; capped workers; keys only from the vault |
| `TEST-CATALOG.md` | Groups | See the group pick |
| E `TESTING.md`, `.github/workflows/release-extension.yml` | Release proof | `npm test` then `pack.mjs <id> --expect-version`, on the Node 22 the runner may hold |
| `tests/e2e/computers/helpers/test-engine-host.mjs` | A test engine | Own data and short folder; `--remove`; stop by SIGTERM |
| Head comments of `tests/e2e/computers/*.e2e.test.ts` | Live gates | `RUN_COMPUTER_ENGINE_LIVE_E2E=1`, `COMPUTER_ENGINE_LIVE_E2E_PACKAGE`; a node data folder path of at most 65 bytes on a Mac, so run from a clone at a short path |
| `extensions/catalog/extension-catalog-source.ts` | Test catalog | `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` and `…_PUBLIC_KEY`, in the released app too |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Engine suites | APFS clone under `/private/tmp/aq961` | `vitest run tests/e2e/computers/<suite>` under `env -i` | Real VM, ~1 GB downloads | Suite output | Suite cleans its node; check no lima process |
| Released app `v1.5.20` | Own folder under `/private/tmp/aq961` | `pnpm isolated-app start --app … --data-root …` | Never `/Applications` or `~/.autobyteus` | `isolated-app list` | `isolated-app stop` |
| New desktop app | The server worktree | `pnpm --silent isolated-app start --build --data-root …` | Same data folder as the released app for the update | Same | Same |
| Test catalog server | `/private/tmp/aq961` | A small static server on `127.0.0.1`, own signing key | Serves 1.0.0 and 2.0.0 | `curl` | Kill by PID |
| Test vault sharing node | - | `~/.autobyteus-test/start-sharing-node.sh` | `127.0.0.1:29780` | Health | Kill by the PID it printed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A browser login | A local test login page that sets a persistent cookie and shows who is signed in | Made-up user, no real account | Deleted with the engine |
| Agent packages | autobyteus-agents at `650d4a4`; `applications/computer-desk` | Copies in my folder | Deleted |
| Model keys | Test vault, into each test node by GraphQL | Never printed or written to a file of mine | Deleted with the node's data |

## Persisted Data Transition Coverage Basis

- Approved decision: Directly Usable — No Migration (records, Shared folders list and machine keep their form)
- References: `design-spec.md`, data contract and persisted data; `implementation-handoff.md`, Persisted Data check
- Representative existing data: a computer that stays, with a file, a login and a shared folder, made by the released
  app `v1.5.20` with the released engine 1.0.0
- Evidence planned: UPG-01 to UPG-05 on a Mac. Linux is not tested in this ticket (DEC-010)
- Migration-specific scenarios: N/A
- Upstream ambiguity: none

## Independent Group Pick

Written from the requirements (SR-006), design (SR-007), `TEST-CATALOG.md` and the diff's file list, before the
implementation handoff was opened.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | Contract 10, `ctx.computers`, agent kits, tool gateway, server-part host | — |
| `computers` | The tools leave computer code; refusal texts, composition, process binding, live suites | — |
| `agent-tools` | The server's computer tool family is removed | 2 |
| `mcp-and-tool-lists` | MCP adapter removed; the catalog asks the kits for application runs; JSON text arguments | 2 |
| `skills` | `SkillService` takes the run's kind; applications' agents get the extension's skill | 1 |
| `app-runtime` | Applications' agents get this kit; definition validator; native composer | 2, 9 |
| `app-sdks` | The Computer Desk sample now names the extension | — |
| `agent-runs` | `profileKindOf` moved; run supervisor and manager; every factory passes the run's kind | 1 |
| `collaboration` | Application team members; running agents import; who gets the tools | 2 |
| `autobyteus-runtime` | `extension-agent-tool` hands a JSON answer to the model once, for every extension | 2 |
| `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Backends pass the run's kind; the tools a run gets changed | 2 |
| `agent-definitions` | An application's agent definition now carries `extensionIds` | — |
| `agent-packages` | Agent Package Creator's definition gets the tick; packaged skills | — |
| `work-journal` | UC-009: journal lines for the five names | — |
| `conversation-view` | UC-009: the computer card reads an extension's answer | — |
| `server-lifecycle` | Server composition and the tool loader | 9 |
| `node-access` | `integration-access-rule` asks for the agent's own skills | 1 |
| `others` | Always | — |

Not picked, with the reason: `migrations`, `projects`, `remote-collaboration` (kind 9 names them, but the composition
change only hands one function to the extension host: no start order, migration or node link changes);
`streaming`, `run-history`, `phone` (no run status, stored row or client route changes); `user-files` (one import line
moved in the artifact publication service; the typecheck covers it).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| The groups in my table above | Both | Reuse the recorded repository runs (REU rows); add the live cases |
| `teams` | Implementation only | A teammate test builds a changed owner: a fair hit that my pick missed. Reuse IMP-03, IMP-27 |
| `app-catalog` | Implementation only | **My pick missed it**: the application-owned agent reader now reads `extensionIds`. Covered live by DESK-01 and by IMP-05 |
| `app-pages` | Implementation only | **My pick missed it**: the required-extension E2E reads contract versions. Reuse IMP-25 |
| `memory` | Implementation only | A fake of a changed lookup, no change. Reuse |
| `remote-collaboration`, `migrations`, `projects` | Implementation only | Named by the catalog for a composition change. Every built-server suite boots this composition; reuse IMP-24, IMP-27 |
| `user-files` | Implementation only | One import; reuse IMP-01, IMP-03 |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| E `tests/computer-engine.test.mjs` | Engine lifecycle and the five tools against a scripted `ctx.computers`; declared texts equal the released ones | AC-003 | Still Valid | Updated by implementation and autobyteus-935 | EXT-01 |
| `tests/unit/extensions/{extension-tool-gateway, extension-agent-kits, extension-contract-10, extension-parts}.test.ts`, `tests/unit/computers/computer-context.test.ts`, `extension-agent-tool.test.ts` | Gateway, kits, contract, refusals, answer form | AC-003, AC-004, AC-006, SR-007 | Still Valid | Code review | REU rows |
| `tests/e2e/extensions/extension-agent-kit-{built-server,application-runs,live}.e2e.test.ts` | Kit on a real node with a test extension | AC-001, AC-006 | Still Valid | IMP-04, IMP-05, IMP-28 | REU rows |
| `tests/e2e/tool-management/tool-catalog-cleanup.e2e.test.ts` | The editor's tool list has no computer tool | AC-002 | Still Valid | IMP-07 | REU-01 |
| `tests/e2e/agent-collaboration/agent-tools-mcp-json-text-lists.e2e.test.ts` | JSON text lists and objects over MCP | AC-004 | Still Valid | IMP-06 | REU-02 |
| `tests/e2e/computers/computer-engine-live.e2e.test.ts` | Install, Off, Remove, Update, cancel on a real engine | UC-007, UC-008 | Still Valid; must run on the merged package | SR/code review | ENG-01 |
| `tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts` (MKC-01..06) | Computers that stay, across a node restart | REQ-005 | Still Valid; must run on the merged package | IMP-18 | ENG-02 |
| `tests/e2e/computers/{computer-live, computer-desktop-live, plain-computer-live}`, `tests/e2e/applications/computers/application-computers-live` | Computers on an already running engine | REQ-002, REQ-004 | Still Valid | IMP-19, 21, 22, 23 | REU-07 |
| `computer-live` CMP-05 | A refused relayed call's text holds `RELAY_PEER_UNAVAILABLE` | - | Still Valid with its default model | The OpenAI SDK keeps only `error.message`; the relay and model clients are unchanged by this ticket | No action |
| Web specs for the computer card; journal converter tests | UC-009 | AC-011 | Still Valid | IMP-12, IMP-03 | REU-06 |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-001; AC-002 | No user sequence | Tool list of the editor | Reused | IMP-07, IMP-03 | Server source unchanged since they ran |
| REU-02 | UC-002; AC-004 | No user sequence | Gateway, Agent Tools MCP | Reused | IMP-06, IMP-03 | Same |
| REU-03 | UC-004; AC-006 | No user sequence | Application runs | Reused | IMP-05, IMP-04, IMP-03 | Same |
| REU-04 | UC-002; AC-003, SR-007 | No user sequence | Kit on native and MCP with a test extension | Reused | IMP-04, IMP-28, IMP-03 | Same |
| REU-05 | Union groups | No user sequence | Typecheck, unit, integration, E2E groups, module cycles, catalog check | Reused | IMP-01, 02, 03, 11, 14, 24, 25, 27 | Server source unchanged; type-only edit after them |
| REU-06 | UC-009; AC-011 | No user sequence | Web card, journal | Reused | IMP-12, IMP-03 | Same |
| REU-07 | UC-002, UC-003; AC-003, AC-005 | No user sequence | Computers on a running engine, incl. computers with AutoByteus | Reused | IMP-19, 21, 22, 23 | Ran on `fa44233`; none starts, stops or updates the engine in its own steps, and the merged change runs only when an engine command is cancelled or timed out |
| REU-08 | UC-001; REQ-006 | No user sequence | Skill commands in a real computer | Reused | IMP-16 | Skill file unchanged |
| REU-09 | UC-005; AC-008 | UC-005, as written | Engine 1.0.0 on the new node: routes behind Settings and Computers | Reused | IMP-20 `UPD-01` | Server source changed by one type-only edit since; added at the end of the round |
| EXT-01 | REQ-002, release proof | No user sequence | E fresh clone of `1d26e8f`, Node 22.24.0 | Existing Test | `npm test`; `node scripts/pack.mjs computer-engine --expect-version 2.0.0` | - |
| DC-01 | SR-007 | Passed | Real Desktop Control server part, real gateway and native adapter; scripted session program | Temporary Probe | Call each of its tools; compare what the model reads with the gateway's answer | The extension cannot be installed on a Mac (`linux-x64` only) |
| ENG-01 | UC-007, UC-008 | No user sequence | Real engine, merged package | Existing Test | `computer-engine-live` CEL-01..13, QR-001 | - |
| ENG-02 | UC-007, UC-008; REQ-005 | No user sequence | Same | Existing Test | `computer-engine-shared-kept-live` MKC-01..06 | - |
| ENG-03 | UC-007; AC-007 | UC-007, as written | Engine 1.0.0 to 2.0.0 on a node | Superseded (not run) | - | UPG-03 and UPG-04 ran the same update on the released app's own data with the merged package (sha256 `6f8f874f…`), and APP-01 the untick; a test-node repeat adds nothing |
| UPG-01 | UC-006, UC-007; AC-007 before-state, AC-011, AC-012 stable | Passed | Released app `v1.5.20` with released engine 1.0.0 | Journey | Install the engine; an agent makes a kept computer with a shared folder; write a file, sign in; call each tool once and keep the answers; load Agent Package Creator | Needs released binaries |
| UPG-02 | UC-006; AC-009 | UC-006, as written | Released app, test catalog listing 2.0.0 | Journey | Installed 1.0.0 still works; a fresh data folder shows Install refused | Same |
| UPG-03 | UC-005, UC-008, UC-010; AC-008 | Passed | New app on the same data folder, engine still 1.0.0 | Journey | Settings and Computers tab; screen of the kept computer; ticked agent has no computer tool; old-name agent has none; card offers Update | Same |
| UPG-04 | UC-007; AC-007 | Passed | Same, after Update to 2.0.0 | Journey | Same name and folders; start; file and login there | Same |
| UPG-05 | UC-009; AC-011 | UC-009, as written | Same | Journey | Old conversation: "Open computer", tab refresh, journal lines; then a new one | Same |
| APP-01 | UC-001; AC-001, AC-002 | UC-001, as written | New desktop app | Journey | Tick: agent page shows 5 tools and 1 skill; agent creates a computer; untick: next turn none; engine Off and On with the tick kept | - |
| APP-02 | UC-010; AC-012 new version | UC-010, as written | Same | Journey | Load Agent Package Creator: its tools come from the tick | - |
| APP-03 | UC-008; AC-008 | UC-008, as written | Settings computer list, new app, engine 2.0.0 | Journey | The owner reads the list, which holds the computers agents made, and deletes one from its menu | Settings manages computers through the same extension; added during the run |
| LIVE-01 | UC-001, UC-002; AC-010, AC-003 | UC-001, as written | Native runtime, real model, only the tick | Temporary Probe | A plain task: open a page, take a screenshot, keep a computer for later, finish | Model behavior is not a durable test |
| LIVE-02 | Same | UC-001, as written | Codex runtime | Temporary Probe | The same task | Same |
| LIVE-03 | UC-002; AC-003, AC-004 | UC-002, as written | Each tool and refusal on both runtimes | Temporary Probe | Create temporary, named, with a shared folder; run, list, stop, destroy; refusals; compare with UPG-01's answers | Same |
| DESK-01 | UC-003; AC-005 | UC-003, as written | Computer Desk, live | Journey | Its agent creates and uses a temporary computer shown in the page; asked for a named one and for a computer of the user's | Sample application |
| LNX-01 | UC-007, UC-002; AC-007 on Linux | UC-007, as written | Linux x86_64 node with KVM | Not run (DEC-010) | The Linux side checks the released beta (`linux-check-request.md`) | No such machine here |

- Test progress log needed: Yes

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| DC-01 | An agent on a Linux node with Desktop Control ticked, on the native runtime, looks at the desktop and clicks | Any user of that extension, in ordinary use | None | The desktop behind the extension is scripted | Passed | |
| UPG-01 | A user of the stable app installs the engine, lets an agent keep a computer, signs in there, puts a file in it | Every user who keeps a computer | None | The login page is a local test page; the computer is used through the product's own tools | Passed | |
| UPG-03 | The app updates itself; the user has not yet updated the engine and opens Settings, the Computers tab and an agent | Every user, on the first start after the update (UC-005) | None | The update is done by starting the new build on the same data folder | Passed | |
| UPG-04 | Following the release notes, he updates the Computer Engine, then opens his computer | The same user (AC-007) | None | The catalog is a test catalog listing the new package | Passed | |

## Durable Coverage To Add

None planned. The live cases need released binaries, about 1 GB downloads or a real model.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Framework: Electron with a bundled server
- Instructions used: `TESTING.md`, isolated instance
- Web-equivalent behavior: agent page, Extensions page, Computers tab, conversation
- Shell-specific behavior: none changed
- Approach: the released app, then this build, each on a data folder of my own, driven by Playwright over the app's own
  renderer
- Not disturbing the user's app: own data folder, own port, own engine folder (`<data folder>/vm/…`); the installed
  `/Applications/AutoByteus.app` and `~/.autobyteus` are not opened or read

## Live Environment And Fixture Plan

- Order: repository cases, DC-01, engine suites, released-app journey, app cases, live model cases, Computer Desk
- One heavy run at a time; `uptime` recorded before each
- Evidence: suite output, JSON of each tool answer, transcripts, screenshots, node logs (no tokens)
- Owned state to clean up: `/private/tmp/aq961`, its app data folders and engines, the catalog server, the sharing node

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-007 on Linux | No x86_64 machine with KVM; the Windows test PC is off the network | Kept computers or tools fail on Linux | No | DEC-010: the Linux side checks the released beta |
| The step from the released app, on Linux | DEC-010 moves every Linux check after the release | Low: the same records and machine as on a Mac | No | Same |
| A real Claude turn | The vault's Anthropic key is used up until 2027-01-01 | Low: the tools reach Claude over the same MCP route as Codex | No | None |
| Antigravity, ACP, Grok, DeepSeek live with the engine's tools | AC-003 asks one native and one external runtime | Low: same MCP route | No | None |
| AC-013 release notes | Delivery writes them | - | No | Delivery |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: No (none planned)
- Reroute Required Before Validation Execution: No
- Recommended Owner If Reroute Required: N/A
- Notes: DEC-009 arranged a Linux node; DEC-010 replaced it before anything ran there

## Round 2: The Merged State (IR-002, CRR-003)

Trigger: Code Reviewer's Pass on the merge of `personal` (CRR-003), 2026-12-26. Trees under validation: server
`673be21656` (source `bef6cb0365`), E `27a54b9`, autobyteus-agents `211cbe3`. Requirements and design are unchanged.

### Round 2 Independent Group Pick

Written from the requirements, design, `TEST-CATALOG.md` and the diff of the base that was merged
(`a7fef927d4..3fb004b0a4`: autobyteus-965, 959, 935, 94, 97), before the implementation handoff was opened in this round.
Only the places where that base meets this ticket count.

| Meeting Point | Groups |
| --- | --- |
| The tools a run gets: exposure is awaited in every runtime, and Team tools are given to members (965) | every `*-runtime`, `agent-tools`, `mcp-and-tool-lists`, `collaboration`, `teams`, `app-runtime`, `agent-definitions` |
| Extension description, availability, manager and composition (94) | `extensions`, `computers`, `server-lifecycle` |
| Application definition validator (965, 97) | `app-runtime`, `app-catalog` |
| Server composition (959, 94) | `server-lifecycle`, `migrations`, `projects`, `remote-collaboration` |
| Always | `others` |

Not reached: `skills` and `work-journal` (the base changed neither owner), `conversation-view` (the computer card's
files are unchanged; the one changed segment is the task-notification row).

### Round 2 Plan, After Reading The Handoff And Reviews

The recorded plans (`implementation-handoff.md` "Base merge (IR-002)", `release-deployment-report.md` "Rerun plan")
cover the repository level on `bef6cb0365`. What no record covers: the merged server with a real engine, and the
desktop app and released-app upgrade on the merged build. Both picks' groups ran at repository level (IMP-31 to IMP-36);
nothing in them contradicts my pick.

My earlier results, decided by what the merge reached:

| Earlier Case | Decision | Reason |
| --- | --- | --- |
| EXT-01 | Reused as REU-11 | Delivery ran `npm test` (267) and the pack on a fresh clone of E `27a54b9` with the release job's Node |
| DC-01 | Stands | Desktop Control 2.0.1 adds only `requires` to its manifest; its server part, the gateway and the native adapter are unchanged |
| ENG-01 | Rerun | The merged extension manager and composition have not run a real engine |
| ENG-02 | Stands | No computer source changed by either merge |
| UPG-01, UPG-03, UPG-04 | Rerun | The merged manager reads the installed state the released app wrote, and the Extensions card changed |
| UPG-02 | Stands | The released app and the Computer Engine's catalog entry are unchanged |
| UPG-05 | Stands | The computer card and journal lines are unchanged |
| APP-01, APP-02, APP-03 | Rerun | The agent editor and the Extensions page changed; tool exposure is now awaited |
| LIVE-01, LIVE-02, DESK-01 | Rerun | Tool exposure is now awaited in every runtime; the application definition validator changed |
| LIVE-03 | Stands | The gateway, declarations, refusal texts and computer code are unchanged |

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-10 | UC-001 to UC-010 | No user sequence | Repository checks on `bef6cb0365` | Reused | IMP-29 to IMP-37 | Only ticket files changed since |
| REU-11 | REQ-002; release proof | No user sequence | E package and tests on `27a54b9` | Reused | DR-001 | As above |
| ENG-01 | UC-007, UC-008 | No user sequence | Real engine, merged server | Existing Test | `computer-engine-live` | - |
| CLA-01 | UC-001, UC-002; AC-006 unchanged for a user's run | Passed | Real Claude program, merged built server, a ticked test extension, scripted model | Temporary Probe | The program is offered the extension's tool and skill, calls the tool, gets its answer | The Claude bootstrapper was resolved by hand; no live Claude turn is possible |
| UPG-01 | UC-007; before-state | Passed | Released app `v1.5.20`, engine 1.0.0 | Journey | A kept computer with a shared folder, a file and a sign-in | Deleted after round 1 |
| UPG-03 | UC-005, UC-008; AC-008 | Passed | Merged build, engine 1.0.0 | Journey | Card offers the update; `Show settings` list; no computer tool | - |
| UPG-04 | UC-007; AC-007 | Passed | Same, after the update | Journey | Same computer, file and sign-in | - |
| APP-01 | UC-001; AC-001 | UC-001, as written | Merged build | Journey | Tick in the editor, use, untick | - |
| APP-02 | UC-010; AC-012 | UC-010, as written | Same | Journey | Agent Package Creator has the tools by its tick | - |
| APP-03 | UC-008 | UC-008, as written | Same | Journey | Settings list and delete | - |
| LIVE-01 | UC-001, UC-002; AC-003, AC-010 | UC-001, as written | Native, real model | Temporary Probe | A plain task on a computer | - |
| LIVE-02 | Same | UC-001, as written | Codex, real model | Temporary Probe | The same task | - |
| TEAM-01 | UC-001, UC-002 | Passed | A Team with a Team tool whose member ticks the engine | Journey | The member gets the five tools, the skill and the Team's tool, and uses a computer | Team tools (965) are a new way a member gets tools |
| DESK-01 | UC-003; AC-005 | UC-003, as written | Computer Desk, merged build | Journey | A temporary computer; a named one refused | - |

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| CLA-01 | A user runs a Claude agent that has an extension ticked, and asks for something its tool does | Any Claude user of an extension | None | The model is scripted; the extension is a test one | Passed | |
| TEAM-01 | A user sets a tool on a Team, one of whose agents ticks Computer Engine, and gives the Team a task | A user sharing tools across a Team (965) | None | None | Passed | |
| UPG-01 | A user of the released app keeps a computer, saves a file and signs in there | As in round 1 | None | The login page is a local test page | Passed | |
| UPG-03 | The app updates itself; the user has not updated the engine | Every user after the update | None | The update is done by starting the new build on the same data | Passed | |
| UPG-04 | He updates the engine, then opens his computer | The same user | None | A test catalog lists the new package | Passed | |

### Round 2 Scope Change (Solution Designer's Instruction, 2026-12-26, During The Run)

The beta has become urgent: the autobyteus-97 fix in it is needed by the user. The instruction: finish the upgrade
journey, close the round with no further cases unless a result gives a reason, reuse the round 1 results for anything
the merges did not touch and say so. A defect still stops the release and is reported at once.

When the instruction arrived, `ENG-01` and `CLA-01` had completed and `UPG-01` was running. The journey `UPG-01`,
`UPG-03`, `UPG-04` is finished. `APP-01`, `APP-02`, `APP-03`, `LIVE-01`, `LIVE-02`, `TEAM-01` and `DESK-01` are not
run on the merged state. The merges did reach some of what they exercise, so their round 1 results are not claimed for
the merged state as a whole; the execution report says for each what did run there.
