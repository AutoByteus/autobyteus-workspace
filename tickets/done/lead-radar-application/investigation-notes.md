# Investigation Notes — lead-radar-application

## Investigation Meta

- Package identifier: `lead-radar-application`
- Request / ticket: Project Task `autobyteus-36` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`, AutoByteus). It replaces `ai-builders-commit-hack-day-berlin-2026-7`, which is cancelled.
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-application`
- Repository mode: Git
- Task worktree / branch: the path above, branch `codex/lead-radar-application`
- Resolved base remote / branch / revision: `origin` (`https://github.com/AutoByteus/autobyteus-workspace.git`) / `personal` / `56fb340b4a` (fetched 2026-11-30). The main checkout `/home/autobyteus/workspace/autobyteus-workspace` is 414 commits behind and is not used.
- Finalization target: `origin/personal`, per `RELEASE.md` (`codex/<ticket>` branch, `--no-ff` merge, secret gate)
- Bootstrap result: worktree created; evidence from the cancelled Task copied to `evidence/predecessor-public-demo/` (key-leak count 0 for both of Ryan's keys); the old worktree `lead-radar-public-demo` and branch `ticket/public-demo` removed, as the Task requires.
- Bootstrap blocker: None
- Current solution revision ID: SR-004 (proposed; revising SR-001 on resume after `autobyteus-37`)
- Authorities read (requirements gate, 2026-11-30): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/handoff.md`; repository `docs/custom-application-development.md` (updated by `autobyteus-37`), `DESIGN.md` (in full), `RELEASE.md`
- Investigation status: requirements revision (SR-004) ready for user approval

## Initial Request And Clarifications

- Original request (Ryan, 2026-11-30, in this conversation): build Lead Radar as "one separate application in our own product". Users install it, configure their own keys or subscriptions on a configuration page before launch, then launch it. Use it to find out whether the application framework is good enough for customers' applications or needs refactoring, because no real application exists on it yet.
- Pause & resume (2026-11-30): Ryan asked to include custom configuration and secrets in the platform vault (`autobyteus-37`) and paused `autobyteus-36` until `autobyteus-37` landed. `autobyteus-37` merged on `origin/personal` at `393eb49593` (and was merged into `codex/lead-radar-application` at `a79068fdb9`), and `/project_task_manager` resumed `autobyteus-36` to adopt the configuration feature.
- Earlier statements (same conversation, 2026-11-22..30): hosted SaaS tools like this will die; users bring their own subscriptions (many already pay for ChatGPT); not responsible for anyone's keys; samples and feedback were wanted for the public version (now cancelled).
- Constraints (Task): no owner keys in the app, repo or logs; nothing hosted; the hack-day repo and the quick demo (Task `-8`) untouched; clean up.

## Source Log

| Date | Type | Exact Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30 | Doc | `docs/custom-application-development.md` | Framework contract | App = `application.json` (manifest v5) + frontend (iframe, `startApplication`) + backend (`defineApplication`, v7) + bundled agents/teams; devkit `create/pack/validate/dev/start`; import of prebuilt package only; app-owned agent tools (validated input schema, handler in the backend); `publish_artifacts`; per-app storage (sqlite) | Design |
| 2026-11-30 | Code | `applications/brief-studio/**` (README, `application.json`, `backend-src/index.ts`) | The only maintained sample of an agent-driven app | Pattern: an app-owned business record in `app.sqlite`; one execution-resource slot (a team) chosen in host launch setup; the app starts runs itself; the agents call app-owned tools and publish artifacts; backend event and artifact handlers project state; the UI refreshes. The team is pinned by default to `codex_app_server` / `gpt-5.6-luna` | Lead Radar can follow the same pattern |
| 2026-11-30 | Code | `git ls-tree origin/personal:applications` | Existing apps | Only `brief-studio` and `socratic-math-teacher`, both in-repo teaching samples. No customer-style app. **Confirms the Task's premise** | — |
| 2026-11-30 | Code | `autobyteus-application-sdk-contracts/src/execution-resources.ts`, grep `secret\|vault\|credential\|setting` over the contracts | What the setup page can configure | Launch setup configures **execution resources only**: agent/team, runtime kind, model, model config, workspace, per-member overrides. **No app-declared settings or secrets** (no field for, e.g., a search API key) | Framework finding FW-001 |
| 2026-11-30 | Code | `autobyteus-server-ts/src/secret-management/domain/secret-id.ts` | Where keys are stored | The server secret vault's consumers are `llm`, `llmMetadata`, `search`, `media`, `agentRuntime` (Claude), `providerRelay`, `mcpServer`, `integration` (github). **No `application` consumer**: an app cannot keep its own secret in the vault | FW-001 |
| 2026-11-30 | Code | `autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.ts:96` | Web search on Claude | AutoByteus enables Claude's built-in `WebSearch` and `WebFetch` for Claude runs | Users with a Claude subscription get web search without a key |
| 2026-11-30 | Code | `agent-execution/backends/codex/events/codex-web-search-item-event-projector.ts`; no web-search option set in `runtime-management/codex` | Web search on Codex | AutoByteus projects Codex `web_search` items; Codex's own default decides whether search is on | Measured below |
| 2026-11-30 | Code | `autobyteus-ts/src/tools/search-tool.ts`, `tools/search/providers.ts` | Web search on the AutoByteus-native runtime | `search_web` with Serper, SerpAPI or Vertex AI Search, key in the vault (`search` consumer). No Tavily | API-key users configure a search provider in AutoByteus settings |
| 2026-11-30 | Command | `npm view @autobyteus/application-devkit version` (and the 3 SDK packages) | Can an outside developer follow the docs? | **E404 for all four**: the packages the docs tell external developers to install are not published on npm | Framework finding FW-002 |
| 2026-11-30 | Doc | `tickets/done/application-bundle-import-ecosystem/requirements.md` (UC-001, REQ-002) | How users install an app | Import from a local path or a public GitHub repository; every application bundle in that repository is installed as one managed unit | Distribution: a repo containing only Lead Radar's package; the monorepo would install the samples too (FW-003) |
| 2026-11-30 | Doc | `tickets/done/application-launch-setup-immersive-flow/requirements.md` | Ryan's "configuration page" | Exists: setup-first screen before entry, saved values prefilled, entry gated until valid, setup reachable later from a side panel | Ryan's recollection is correct, but the screen configures runtime/model, not app keys |
| 2026-11-30 | Runtime | `codex exec --sandbox read-only --ephemeral "<find 5 public posts … with verbatim quote>"` (Codex CLI 0.171.0, Ryan's ChatGPT login) → `evidence/codex-web-search-probe-output.json` | Can a subscription runtime do Lead Radar's search with no Tavily key? | Yes: 5 Reddit posts with URLs and quotes, about 74K tokens, a few minutes | Feasibility for REQ-004 |
| 2026-11-30 | Runtime | Direct fetch (Python, `curl -A Mozilla/5.0`) of the 5 URLs and their `.json`; WebFetch; Tavily `/extract` (failed extractions are not charged) | Can the app check a quote independently? | Reddit returns **403 "Blocked"** to direct fetches from this machine; the WebFetch tool refuses reddit.com; Tavily extract failed for all 5 | Independent checking from app code does not work for Reddit |
| 2026-11-30 | Runtime | Tavily search (basic, `include_domains: reddit.com`) with each quote as the query (5 credits, Ryan's key used as a test tool only, never stored) | Are the agent's quotes real? | 1 of 5 confirmed verbatim in Tavily's index (the DST post); 4 not found in the index. Tavily missing a post does not prove the quote is invented | Quote trust must be labelled honestly (REQ-006) |
| 2026-11-30 (resume) | Code/Doc | `origin/personal` @ `393eb49593` (merged at `a79068fdb9`): `docs/custom-application-development.md`, `autobyteus-application-sdk-contracts/src/application-configuration.ts`, `manifests.ts`, `autobyteus-application-backend-sdk/src/index.ts`, `autobyteus-application-devkit/src/validation/application-root-validator.ts`, `autobyteus-web/components/applications/setup/ApplicationConfiguration*.vue`, `tickets/done/application-configuration-vault/*` | What `autobyteus-37` delivered for apps | Manifest v5 adds optional `configurationFields[]` (`text`, `number`, `boolean`, `choice`, `multiChoice`, `secret` with no default). Studio renders them on the pre-entry setup page and in-app Configure panel, blocking entry on missing required or invalid/unsaved fields. Secrets go to the platform vault (`applicationConfiguration`), removed on package removal. Backend receives `context.configuration.read()` (`{ values, secrets }`) and `resolveSecret(key)` (`ApplicationSecret` + `WorkerOutputRedactor`). Standalone has no setup page yet (sees defaults, secrets `NOT_SET`, `FU-002` in `autobyteus-37`). `multiChoice` validation allows `[]` (even if `required: true`, unless empty check is enforced by app). No `autobyteus-application-frontend-sdk` configuration API: app frontend reads non-secret active settings from app backend if displayed | Adopt in SR-004; validate empty `platforms` in app `startSearch` |
| 2026-11-30 (resume) | Evidence | `tickets/in-progress/lead-radar-application/evidence/step1-framework-probe/README.md`, `implementation-handoff.md` | What step-1 probe and WIP implementation found | Step 1 passed all 5 checks (AGENT slot, app tools, stream subscription, terminate, unrouted `search_web`/`read_url`). Probe run 2 skipped searching and submitted `[]`. WIP steps 2–3 exist at `80c1fa36f5` (to SR-003). New evaluation inputs: `FW-011` (SDK startup screen wipes `#app-root`), `FW-012` (devkit needs server built first and second `pnpm install`), `FW-013` (empty `multiChoice` allowed by `validateApplicationConfigurationValue` even when `required: true`) | Bring skipped-search rule to user (`DEC-008`); update design and evaluation after approval |
| 2026-12-02 | Code + Runtime | `autobyteus-ts/src/llm/providers.ts` (`OPENAI_COMPATIBLE`), `llm/api/openai-compatible-endpoint-llm.ts`, `autobyteus-server-ts/src/llm-management/llm-providers/{stores/custom-llm-provider-store.ts,services/llm-provider-service.ts}`, `application-platform/launch-configuration/application-provider-credential-readiness-adapter.ts:137`; live probe of `https://api.tokenfactory.nebius.com/v1` (Ryan's hack-day key from `lead-radar/.env`, used as a test tool only, never printed or stored; a few cents at most) | Can Lead Radar run on Nebius Token Factory (Ryan's question, 2026-12-02)? | AutoByteus has no built-in Nebius provider but supports user-added custom OpenAI-compatible providers (name + base URL + key in the vault, probed, models discovered from `/models`), and launch readiness handles `OPENAI_COMPATIBLE`. Nebius: `/models` lists 24 models for this key. Tool calling with a 1-tool schema: `openai/gpt-oss-120b` 0.7 s TOOL_CALL; `deepseek-ai/DeepSeek-V4.1-Flash-1017` 4.7 s TOOL_CALL; `zai-org/GLM-5.3` 2.6 s TOOL_CALL; `moonshotai/Kimi-K3` no tool call (600-token cap); some listed models return 403 for this key. The key from the hack day is still active (not yet revoked). Not yet proven: a full Lead Radar run on the native runtime with a Nebius model (app tools via the native runtime, multi-step quality, lead count) | Proposed DEC-009: Nebius as a documented, tested provider path, with no new platform code; web search on that path needs `tavilyApiKey` or a Settings search provider |
| 2026-12-02 | Code/Doc | `autobyteus-server-ts/application-packages/platform/applications/` (only `.gitkeep`), `package.json` `files` includes `application-packages`, `application-packages/services/built-in-application-package-materializer.ts`, `application-bundles/utils/bundled-application-resource-root.ts`, `docs/modules/applications.md:97-107,171`, `docs/modules/application_capability.md` (Initialization rules), `autobyteus-web/components/settings/ApplicationsFeatureToggleCard.vue`; hack-day `lead-radar/README.md` and `src/steps/companies.js`, `src/quote.js` | Ryan (2026-12-02): build the exact hack-day app; turning Applications on should show it | Built-ins ship from the server package and are copied into `<data>/application-packages/platform/applications/` at start; the set is empty today and docs require an explicit promotion decision. Built-ins show as Platform Applications and cannot be removed. Applications is a persisted server setting `ENABLE_APPLICATIONS`; when absent at first start it is set to true if any application is discoverable, so a built-in would turn Applications on for every new install (DEC-011). App tools reach AutoByteus-native runs as bound local projections (`applications.md`, Runtime Handoff), so the Nebius path can call them. Hack-day features missing from SR-004: target companies (buying signals), verified quotes, two-model comparison and cost | REQ-013..015; DEC-003 reopened, DEC-010..013 |
| 2026-12-02 | Code/Doc | `autobyteus-server-ts/docs/modules/extensions.md`, `src/extensions/catalog/{extension-catalog-source.ts,extension-catalog.ts}`, `autobyteus-web/components/settings/{ExtensionsManager.vue,ApplicationPackagesManager.vue}`, `src/application-packages/installers/github-application-package-installer.ts`; `npm view @autobyteus/application-devkit` (E404); `gh repo list AutoByteus` | Ryan's correction: not built in; a list of available apps to install, like Extensions; each app its own project | Extensions: a signed catalog JSON (release tag `catalog` of `AutoByteus/autobyteus-extensions`, Ed25519 key built in) listing each extension with `packageUrl` + `sha256`; Settings → Extensions shows available ones with Install / Update / Remove / On-Off. Applications today: Settings → Application Packages imports a local path or a GitHub link (whole repository archive, prebuilt files only); no list of available apps. SDKs still not on npm, so an app in its own repository cannot build without them (FW-002) | REQ-013 revised; DEC-002 revised; DEC-010 = Applications catalog framework Task; DEC-011 withdrawn |
| 2026-12-03 | Command | `npm view @autobyteus/application-{sdk-contracts,frontend-sdk,backend-sdk,devkit}` | Are the SDKs published (`autobyteus-45` done)? | All four at 0.1.1; the devkit no longer depends on the server; minimum AutoByteus 1.5.15-beta.8 | FW-002 resolved; own repository builds on npm |
| 2026-12-03 | Runtime | `/tmp/lr-devkit-probe/probe-app`: `autobyteus-app create` → `npm install --include=dev` → `pack` → `validate --target package` → `tar -C dist/importable-package -czf …` | Can an app build from an empty folder? | Package valid; tar lists exactly `./applications/probe-app/…`. With `NODE_ENV=production` (this container) a plain `npm install` skips devDependencies, so `autobyteus-app` is missing | Repository layout and release recipe (SR-005); `npm ci --include=dev` |
| 2026-12-03 | Code/Doc | `.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/design-spec.md` C-1, C-2 (read-only) | The listing's formats | Entry: id, name, description, publisher, version, icon, translations, requires, packageUrl, sha256; package file `<id>-<version>.tar.gz` holding exactly `applications/<id>/`; GitHub import removed | Release asset format (SR-005 DS-007) |
| 2026-12-03 | Code | `github-application-package-installer.ts`, `utils/application-package-root-summary.ts:29-53` | Can a source repository be installed by link? | Needs a prebuilt `applications/` at the root; the docs' canonical layout ignores `dist/` | FW-014 |
| 2026-12-03 | Runtime | `parseApplicationConfigurationFields`, `validateApplicationConfigurationValue` on `prototype/sr005/configuration-fields.json` | Do the 5 settings parse and validate? | Parse; refused: `maxLeads` 0 and 2.5, unknown platform, tone outside options, 121-character name; accepted: `platforms: []` | FW-013 confirmed; empty-list refusal in `startSearch` |
| 2026-12-03 | Runtime | `parseApplicationAgentToolDeclarations` on `prototype/sr005/agent-tools.json` | Do the 6 tool declarations parse? | First try refused `minLength`; strings allow only `type`, `description`, `enum`, `pattern`, arrays only `items`. After removal all 6 parse; a duplicate name is refused | FW-016; limits are handler refusals |
| 2026-12-03 | Runtime | Tavily `POST /search` (basic, 5 results, `include_domains` reddit/HN, `time_range` year; Ryan's key as a test tool only, never stored or printed), 1.3 s | Response shape for quote checks | `url`, `title`, `content` (110–145 characters at basic), `score`, `raw_content` | Store `content`; advanced depth for longer excerpts |
| 2026-12-03 | Doc | `docs/custom-application-development.md` (configuration section) on `origin/personal` @ `c91d5ce471` | Does the page learn about a settings save? | A save is seen on the backend's next call; the frontend SDK has no configuration API or event | FW-015; page re-reads `getSettings` |
| 2026-12-03 | Code/Doc + Message | `origin/personal` @ `4a8c53c0f4` (merge `80a7069dea`): `tickets/done/applications-catalog/applications-repository/README.md`, `docs/custom-application-development.md` ("Ask for a listing entry"); `gh release view listing -R AutoByteus/autobyteus-applications`; message from the `autobyteus-46` Solution Designer (run `solution_designer_e6adeb716ffe436b969d1b283a8d1c20`) | Is the listing ready, and how does an app get in? | `-46` merged; listing released, empty; the contract is frozen across AutoByteus versions. An entry is added by pull request (check downloads the file and verifies sha256, layout: one `applications/<id>/` folder, plain files allowed at the root, ≤ 100 MiB, and `requires` = what the package declares); after merge a maintainer runs "Release the listing" on Ryan's word. Icon: data URL ≤ 65,536 characters | DS-007 last steps (SR-006) |
| 2026-12-03 | Review | `design-review-report.md` ARCH-REV-003 (Fail, Design Impact) | Review of SR-005 | AR-007 (High): SR-005 cited SR-003 rules that the package no longer contained; AR-008..AR-012 (Low) | SR-006: self-contained spec; disclosure rule; Tavily default outcome; DESIGN.md terminology; lockfile; WIP decisions |
| 2026-12-04 | User | Ryan, in the Solution Designer's conversation: "so stragne. previously lead radar use the search from tavilly", "did you change the behavior or?", "yesss without it, becasue i think we are just converting, the behavior will not change", "but of course, we live within the application framework", "no runtime search fallback please" | Is the runtime search with an optional key what Ryan wants? | No: convert without changing the behavior; the Tavily key is required (setup page, vault); no runtime search fallback | Requirements SR-007 (DEC-001 revised, DEC-020); design SR-008 |
| 2026-12-04 | Code | Hack-day `lead-radar/src/tavily.js`, `steps/profile.js:9-16`, `steps/leads.js:51-54`, `steps/companies.js:15-17`, `steps/score.js`, `steps/draft.js`, `quote.js` (read only) | What exactly is the behavior being converted? | Tavily `extract` (basic, `raw_content`, first 7,000 characters) + site search (`include_domains` [domain], 5); posts: advanced, `time_range` year, discussion group 8 results, article group 4; own-domain and names-product candidates dropped; ≤ 20 candidates; kinds asking/complaining/discussing/article/competitor; 9–10 for exactly this problem; quote 5–25 words, checked against title + content; drafts top 5 with score ≥ 5; companies buyer side, signals hiring/adopting/struggling/funding, basic 8 results incl. `topic: news`, URL must be a result | DEC-020; SR-008 Tavily request table, lead refusals, `read_page` |
| 2026-12-04 | Probe | `prototype/sr008/configuration-fields.json`, `prototype/sr008/agent-tools.json` against `parseApplicationConfigurationFields` and `parseApplicationAgentToolDeclarations` (contracts 0.1.1) | Does a required secret parse; do the 7 tools parse? | "settings ok: disclosureName, draftTone*, platforms*, maxLeads*, tavilyApiKey*", 9 platforms; "tools ok: submit_profile, read_page, search_tavily, submit_leads, submit_companies, submit_drafts, report_search_failure" | SR-008 declarations |
| 2026-12-04 | Code | `autobyteus-lead-radar` @ `54c3ee1`: `grep -rln "search_mode\|searchMode\|no_web_search\|search_web\|read_url" src tests`; `tavily-client.ts`, `tavily-search-service.ts`, `platforms.ts`, `agent-config.json` | Where does the runtime mode live in the implemented app? | 16 source files and the tests on those paths; the client sends one advanced request with 8 results for every scope; 8 platforms; `toolNames` include `search_web`, `read_url`; a local Tavily stub exists for e2e | SR-008 Removal Plan and file mapping |
| 2026-12-04 | Probe + Code | Implementation engineer's standalone host start of `5af8891`; `autobyteus-server-ts/src/application-platform/runtime/application-definition-runtime-readiness.ts:47-55`; `agent-tools/browser/browser-tool-contract.ts:8`; `grep -rhoE 'TOOL_NAME[A-Z_]*\s*=\s*"[a-z_]+"' autobyteus-server-ts/src` (30 names) | Can the app's tool names be used? | `read_page` is the platform's browser tool; the platform refuses the app ("collides with a platform/static Agent Tools MCP adapter"). Not caught by the parser or `validate --target package`. `read_web_page` and the other 6 names are not among the 30 | SR-009 rename; FW-017 |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Trigger | Current Path | Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Install an app | Import a prebuilt package (local path or public GitHub repo) → it appears under Applications | Installed | import ecosystem ticket; custom-application doc | High (Read) |
| BEH-002 | User | Open an app | Setup-first screen: choose and save the execution resource and its runtime/model; Enter when valid; immersive app view | Configured and entered | launch-setup ticket | High (Read) |
| BEH-003 | System | App starts work | The app backend launches a run of its slot's agent/team with the saved launch profile; agents call app tools and publish artifacts; handlers update app state | Agent-driven app | Brief Studio | High (Read) |
| BEH-004 | User | Use Lead Radar | No current supported behavior inside AutoByteus. Today only the hack-day Node app (Tavily + Nebius keys in `.env`) | — | lead-radar repo | High |
| BEH-005 | Operational | Provider keys | AutoByteus Settings store provider/search keys in the server vault; Codex/Claude use the user's own login | Keys never in app packages | secret-id.ts | High (Read) |

## Relevant Codebase And Technical Facts

| Path / Contract | Responsibility | Requirement Implication | Design Question |
| --- | --- | --- | --- |
| `application.json` `executionResourceSlots` | What setup configures | The user's runtime/model choice is the "own subscription or key" | One team or one agent; default runtime |
| App-owned agent tools | Structured results from agents into the app backend, schema-validated | Leads and drafts arrive as validated data, not free text | Tool set and record shapes (data contract first) |
| `publish_artifacts` + artifact handlers | File-based results | Alternative to tools | Probably not needed |
| App sqlite + migrations | App state | Searches, leads and drafts persist on the user's machine | Schema |
| Lead Radar hack-day pipeline (`lead-radar/src/**`) | Prompts, scoring rubric, search query design, discussion-first sources | Reusable domain knowledge (prompts, rubric) | Port as agent instructions |

## Structural And Payload Surface Inventory

- Payload: a new application package `lead-radar` (manifest, UI, backend, bundled agent team); app sqlite records (search, profile, leads, drafts, decisions).
- Structural: no change required in the platform for the main journey, given FW-001 is avoided by using runtime web search. Framework changes found are recorded as findings and become their own Tasks.
- Deployment: none hosted. Lead Radar lives in its own repository `AutoByteus/autobyteus-lead-radar` and is distributed as a release file in the Applications listing's format (`autobyteus-46`), or imported by hand from that file.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| Codex CLI web-search probe | Subscription search | 5 posts with URLs and quotes, no keys | Measured (Codex CLI; in-app Codex run inferred from the projector, Read) | No Tavily key needed with Codex | `evidence/codex-web-search-probe-output.json` |
| Direct, WebFetch and Tavily-extract fetches of Reddit | Independent quote check | Blocked (403 / refused / failed) | Measured | App code cannot verify Reddit quotes | above |
| Tavily search by quote | Quote reality | 1/5 confirmed, 4 unknown | Measured | Label quotes honestly; the user opens the source | above |
| `npm view` | Published SDK | E404 ×4 (2026-11-30); 0.1.1 ×4 (2026-12-03) | Measured | FW-002 resolved by `autobyteus-45` | above |
| Devkit from an empty folder | Own repository build | create, pack, validate, tar all pass | Measured | Own repository on npm SDKs | `/tmp/lr-devkit-probe` (scratch) |
| Real parsers on the SR-005 settings and tools | Contract | Pass after removing unsupported schema keys | Measured | FW-013, FW-016 | `prototype/sr005/` |
| Tavily search | Response shape | `content` 110–145 characters at basic | Measured | Quote check on `content`; advanced depth | above |

- Temporary diagnostics: None. `/tmp/lr-probe` is a scratch folder outside the repo, holding no keys (keys were read from the env file into the process only).
- Reproduction for implementation: None.

## Stakeholder And User Evidence

| Source | Need | Strength | Implication |
| --- | --- | --- | --- |
| Ryan | Local app, own subscriptions/keys, setup before launch | Explicit | REQ-001..REQ-003 |
| Ryan | Evaluate the framework for customer apps | Explicit | REQ-009 |
| Ryan | Not responsible for users' keys | Explicit | No app-held keys (REQ-003) |
| Ryan (2026-12-04) | Convert the hack-day app without changing its behavior, within the application framework; Tavily key required; no runtime search fallback | Explicit | REQ-002..REQ-004, REQ-014, REQ-015; DEC-001, DEC-020 |

## External Contracts, Standards, And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Codex runtime (ChatGPT subscription) | Has web search; uses the user's quota | Probe | Quota per run (~74K tokens for 5 posts; a full run is more) |
| Claude runtime (Claude subscription) | WebSearch/WebFetch enabled by AutoByteus | Code | Not probed |
| AutoByteus native runtime + API key | `search_web` needs a Serper/SerpAPI/Vertex key in Settings | Code | Users without one get no search |
| Reddit | Blocks non-browser fetches | Probe | No independent quote check |

## Persisted Data And State Facts

- New app data only (the user's own searches, leads, drafts, decisions) in the app's sqlite on the user's machine. No migration of existing data. Lead Radar hack-day `runs/` files are not imported.

## Product Design Request Context

- Not stated. No Product Team request.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- |
| `evidence/codex-web-search-probe-output.json` | Solution Designer | Codex search feasibility | REQ-004, REQ-006 | Current | Evidence only |
| `evidence/predecessor-public-demo/*` | Solution Designer | Evidence from the cancelled Task (credit costs, provider limits, CORS probe, competitor scan in its notes) | Background | Historical | Evidence only |
| `prototype/sr005/` (configuration-fields.json, agent-tools.json) | Solution Designer | SR-005 settings and tool declarations, checked with the real parsers | REQ-002, REQ-004, REQ-014, REQ-015 | Current | Design evidence |
| `prototype/` (agent-prompt.md, tool-schemas.json, validate.py, codex-cal-com-output.json) | Solution Designer | Data-contract validation with real Codex (217 s, about 156K tokens, 0 schema errors, 8 leads, 5 drafts) | REQ-004..006 | Current | Evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution | Status |
| --- | --- | --- | --- | --- | --- |
| UNK-001 | Unknown | Codex web search inside an AutoByteus app run (not just the CLI) | Main journey | Design/validation: first in-app run | Open (design verifies) |
| UNK-002 | Unknown | Time and quota of a full run on a subscription runtime | User experience | Measure in validation; show progress | Open |
| RSK-001 | Risk | Agent-produced quotes may be inaccurate | Trust | REQ-006 honest labels; the source link is always shown | Accepted |
| RSK-002 | Risk | AGPL SDK licence if Lead Radar is sold separately | Business | Ryan owns AutoByteus's commercial option; follow-up | Recorded (FU) |

## Framework Findings So Far (input to the evaluation, REQ-009)

| ID | Finding | Evidence | Blocks Lead Radar? |
| --- | --- | --- | --- |
| FW-001 | **Resolved in `autobyteus-37`** (originally: apps could not declare settings or secrets; `origin/personal` @ `393eb49593` delivered `configurationFields[]`, setup/Configure UI, and `applicationConfiguration` vault consumer) | `application-configuration.ts`, `custom-application-development.md` | Resolved; adopted in SR-004 |
| FW-002 | **Resolved in `autobyteus-45`** (originally: the SDK and devkit packages the docs tell external developers to install were not on npm, E404); 0.1.1 on npm since 2026-12-03 | npm view | No |
| FW-003 | GitHub import installs every application in a repository, so an app kept in the monorepo cannot be shared by link without also installing the samples; it needs its own repo or a package export | import ecosystem REQ-002 | No for this ticket (local import); yes for sharing |
| FW-011 | The frontend SDK's startup screen replaces `#app-root` content, so an app must build its DOM in `onBootstrapped` (not static HTML inside `#app-root`); undocumented | `implementation-handoff.md` Assumption 10 | No |
| FW-012 | A fresh worktree must build `autobyteus-ts`, `autobyteus-server-ts`, and the four SDK/devkit packages, then re-run `pnpm install --frozen-lockfile --offline` before the `autobyteus-app` bin links exist | `implementation-handoff.md` Environment Notes | No |
| FW-013 | `validateApplicationConfigurationValue` allows `[]` for `multiChoice` even when `required: true`, so an app must guard against empty selection itself if ≥ 1 choice is required | `autobyteus-application-sdk-contracts/src/application-configuration.ts` | No (guarded in app) |
| FW-014 | The docs' canonical project ignores `dist/`, but GitHub-link import needs a prebuilt `applications/` at the repository root, so an app in its own source repository cannot be installed by link | installer, `application-package-root-summary.ts:29-53` | No (`autobyteus-46` replaces link import with the list and file install) |
| FW-015 | The app page is not told when its settings are saved; it must re-read them | docs configuration section | No |
| FW-016 | App tool input schemas cannot state string lengths or array sizes (`minLength`, `maxLength`, `maxItems` refused) | real parser on `prototype/sr005/agent-tools.json` | No (handler refusal) |

## Requirement Implications

- The user's "own keys or subscriptions" maps to the existing launch setup (runtime and model), plus provider keys in AutoByteus Settings. Lead Radar needs no key of its own, so no secret handling in the app.
- Search, scoring and drafting run as agent work on the user's runtime. The app backend owns the records and the human decisions.
- The hack-day "verified quote" guarantee cannot be kept for Reddit by independent checking: label quotes honestly.
- The two-model comparison and per-token cost were hack-day judging features and lose meaning on a subscription.

## Notes For Architecture Design

- Follow the Brief Studio pattern; decide one agent vs a small team.
- Data contract first: search request, profile, lead, draft, decision; agent tools that submit them with input schemas.
- Verify UNK-001 with the first in-app run.
- Reuse the hack-day prompts and rubric (`lead-radar/src/steps/*.js`) as agent instructions.
