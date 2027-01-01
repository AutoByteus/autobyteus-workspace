# Implementation handoff — autobyteus-1028 • IR-002

**Local Fix complete → Code Review. Large / High confirmed.** Before starting, re-read your skill and its references (possibly updated), and pass this request to the next recipient.

## Upstream artifact package

- In this folder: [requirements](requirements-doc.md) approved SR-007, [investigation](investigation-notes.md), [design](design-spec.md) SR-008 and [history](solution-revision-record.md); [handoff](handoff.md), [prototypes](evidence/design-prototype/) and [follow-ups](follow-ups.md). The prototypes provided structure, not the sample's behavior. No separate product design.
- Independent architecture review required and passed ARCH-REV-003, no open finding ([report](design-review-report.md), [record](architecture-review-revision-record.md)). Reviewer’s round-3 changes to both files and handoff.md remain in the shared worktree, not mine to edit.
- Rework: [implementation-revision-record.md](implementation-revision-record.md) IR-002. Code Reviewer [report](code-review-report.md) and [record](code-review-revision-record.md), CRR-001 round 1 at 97a417c9df: Fail, Local Fix CR-001–003. API-REV and DR: N/A. No change of intent.

## Current implementation summary and routing

Ticket branch `codex/autobyteus-1028-application-templates`. Review delta: `97a417c9df..fbd152f339` (IR-002), plus the plan below. Full implementation: `211ef65204..fbd152f339`. No base merge (origin/personal at e2b11d6e4c when branched). No push, tag, publication, version change, or release.

- **Large / High**, design-spec §Task Size And Architectural Risk: still spans independently shipped SDKs and node, an owner-local control protocol, package lifecycle, developer tools, and UI. No new design impact. Direct-route lightweight review: N/A.
- Application packages keep their current format and rights. A terminal install links a built directory on the same computer, not a file, registry URL, or remote request. Creation with questions optionally installs; explicit framework selection only writes files. Existing application sources stay untouched.
- Scope Guardrail respected: yes. No live credentials or user's node. No API/E2E or delivery sign-off here.

## Reviewed behavior implementation trace / key files

Paths relative to the owning package. D = autobyteus-application-devkit, S = autobyteus-server-ts, W = autobyteus-web, C = autobyteus-application-sdk-contracts.

| UC | Implementation and preserved boundary | Implementation result |
|---|---|---|
| UC-001, UC-002, UC-004 | autobyteus-create-app/src/index.ts and D/src/cli.ts → commands/create.ts → create/{create-questions,project-package-install}, template/{application-templates,template-materializer}, declarations writer. Validate target, escape names, select framework, use invoking manager, recover after failures. | IMP-02,05; real manager questions with a running desktop still downstream |
| UC-005, UC-006 | D/src/config, paths, project-tools/project-tool.ts, type-check/project-type-check{,-watch}.ts, package/{frontend-builder,esbuild-frontend-builder,vite-frontend-builder,package-assembler}.ts. One project-owned builder and checker; no framework import in devkit code. | IMP-02,03,05 |
| UC-007, UC-015 | D/src/development/{application-project-watch,atomic-application-pack,standalone-development-session,studio-development-session}.ts and commands/dev.ts. Vite config watched, checker beside reload; no install on a broken build. Studio uses the same local request as install; no URL. | IMP-02,03; actual Studio edit loop downstream |
| UC-008, UC-010 | D/templates/{react,vue}/src: App.tsx or App.vue, SDK chat, backend index + brief-store, 001_create_briefs.sql and brief-writer. Store only after successful start; tools address caller's binding, draft notifications, approval and delete with chat. Same engine refusal path and documented profile. | IMP-04,05,08; provider interactions and actual signed-out run pending |
| UC-009, UC-014 | D/src/commands/install.ts → type check + atomic pack → local-autobyteus/local-application-install.ts → C contract → S/src/node-access socket → application-packages/services/{local-application-install,application-package-command-service}.ts. Same import or reload as Applications page. | IMP-01,02,04; no extra owner credential |
| UC-011, UC-016 | Default esbuild preserved, 0.2.0 without tsconfig still packs. S/src/compositions + lifecycle.readiness; shared socket path in computers and node-access. First line ≤8 KiB; five seconds to read, not to complete; closing releases clients. Existing access code and VPN answers. | IMP-01,03; all existing application builds downstream |
| UC-012, UC-013 | scripts/application-sdk/*, workflow, licensing, workspace, module-cycles and docs including custom-application-development, package guides and project rules. Create-app built, packed, checked, and in publish order. | IMP-05,06,09,10; no release. complete reader run pending |
| UC-017 | W/pages/applications/index.vue and stores/applicationsPageStore.ts: focus listener while mounted, join pending per-store reads by node revision, no listing download, error above retained cards. Use the store’s `hasFetched` to distinguish an empty catalog from a first load. | IMP-07 store, IMP-12 page including focus before the first installation and navigation during failure |
| UC-018 | S/src/application-orchestration/services/application-catalog-transition-service.ts: catalog diagnostics before listed applications' availability. Only the package reload mutation requests inactive recovery (including page Reload). No rollback/import/update/remove change. | IMP-01: integration reproduces working → invalid JSON and blocked tool → invalid JSON separately, reason text, corrective re-entry, retained note |

## Design health, removal and state checks

- Feature; No Design Issue Found for feature, minor File Placement Or Responsibility Drift for tool launch and frontend build. **Refactor Needed Now**, implemented as reviewed. No escalation. No unapproved compatibility branches or parallel clients. HTTP Studio client, URL support (explicit refusal remains), basic public template and obsolete paths removed. New code uses the config union, a shared socket vocabulary and command service; no alternate route around catalog or access control.
- Dead code removed in scope, none found elsewhere. Shared principles reapplied; no new deviations. Approved Principle 14 exception: each project independently complete, common files compared byte-for-byte in tests. No changed source over 500 effective lines (composition 500); no source delta above 220. Fixture and lockfile are not shipping source.
- **Not Affected** (design §Persisted Data / State Transition Decision); no version-specific reader, migration or rebuild. Same package record, application-owned SQL initializes only fresh application storage. No deviation. IMP-01 checks data stays across repair.
- Workspace resolution: a second Vue runtime broke Nuxt rendering. The devkit tests use the web workspace's Vue 3.5.44 in template range. Nuxt schema and Electron plugins implicitly imported the newly hoisted test Vite 8; workspace packageExtensions explicitly give them the consuming web app's Vite peer (7), not the devkit's. No web source workaround or baseline adjustment. See IMP-07 and the independent Vitest peer decision below (IMP-13).

## Test Impact Plan

IR-002 pre-edit (CRR-001): searched `applications/index.vue`, `useApplicationsPageStore`, `loadingApplications`, `hasFetched` and listed all 83 groups for the runner comparison. CR-001: **Needs Update** in app-pages applications-recovery.spec.ts, AC-022. Hold the read pending after an empty result, keep the same Install button and Available section, then show the returning application. applications-language, applicationsPageStore and applicationStore specs: **Still Valid**. CR-003: wording only (IMP-14); no behavior or catalog change.

**CR-002 — runner selection.** Accept Vite 8.4.6 in place of 7.3.7 for these six Vitest 4.1.12 runners. Vitest declares support for Vite 8; Nuxt and Electron still resolve web’s Vite 7. No new pin or lockfile change in IR-002. Keep the tests (**Still Valid**); reuse **3,860 passes** from [CRR-001, Review Scope](code-review-report.md#review-scope) at 97a417c9df. [IMP-13](evidence/IMP-13-runners.txt) is part of this plan: it names each server group by layer, counts covered files and lists unrun folders.

| Affected runner / groups | Review evidence and remaining selection |
|---|---|
| autobyteus-server-ts — all server-unit (66 groups), server-integration (36) and server-e2e (63) in IMP-13 | 504 architecture and unit tests + 737 api, projects and agent-packages tests. IMP-01 also covers platform lifecycle and the local install integration; six of its files overlap review. Keep the **remaining 1,144 unit and 128 integration files** selected for API/E2E: the shared transformer reaches each file, including mocks, dynamic imports and inlined Prisma dependencies that the reviewed GraphQL paths cannot cover. E2E by journey, respecting live and release gates, not an instruction to run unrelated live providers. |
| autobyteus-ts — ts-llm, ts-agent, ts-tools, ts-memory, ts-other, others | 2,573 unit tests. Same transformer risk for 116 unrun integration files; keep selected under their own prerequisites. |
| app-sdks — autobyteus-application-backend-sdk, applications/{brief-studio,computer-desk,socratic-math-teacher} | 14 + 1 + 3 + 28 tests. The backend type tests use tsc, not this transformer. |

**Product and build coverage.** Initial selection at 211ef65204 via TEST-CATALOG.md, TESTING.md, `pnpm test-catalog:files` and repo-wide test searches. Expanded for Nuxt/Electron peer resolution and the runners above.

| Groups | Reason / cross-cutting kind |
|---|---|
| app-sdks | Creation, config, builds, engine and sample coverage (3) |
| app-catalog, app-runtime, app-config | command input, transition, startup and preserved configuration (1/3/9) |
| node-access, computers | local control, code and pairing paths (1/3) |
| app-pages | focus, refresh, cards and recovery (3) |
| build-release, others | releases, licensing, dependency boundaries, mandatory whole-tree guards (3) |
| server-lifecycle, migrations, projects, nodes, remote-collaboration | composition/startup (9) |
| desktop-shell | Vite peer resolution, desktop launch and packaging (build-release overlap); no shell source change |

Outside these selections: android-app, ios-app, phone (no native/mobile path); composer, conversation-view, run-list, web-shell (no shared web shell, conversation or run-list changes); stream-contracts, message-gateway (no shared stream or messaging protocol change). None uses a changed Vitest runner. A server test selection does not change the product scope of that group.

Search: `git grep -nE '<names>' -- '*test*' '*spec*'`, including pre-edit callers and post-edit stale-name checks. Cases not called out below in the groups and search hits are **Still Valid**, including the other SDKs, applications, surrounding dialogs, config secrets, archive mutations, pairing, launch and startup. Paths under each group are from `pnpm test-catalog:files`.

| Names / owners searched | Found tests and decision | AC / why |
|---|---|---|
| templates/basic, materializeApplicationTemplate, create, resolveProjectTypeScript, ResolvedApplicationProjectPaths, entryPoint, buildFrontendAssets, project typecheck/watch | D application-devkit, application-typecheck, application-release, autobyteus-cli-engine and application-config-{command,engine,lock-wait,terminal}: Needs Update to copy plain-project fixture. Replace public basic test with both template backend tests. Add application-create, application-templates, vite-frontend-builder. | 001,002,008–011,014,015,021; separate esbuild and two project workflows |
| StudioApplicationClient, --studio-url, packApplicationProjectAtomically | Replace D HTTP cases with local-application-install | 018,020; distinct local replies, watch survives bad build |
| LocalControlSocket, localControlSocketPath, startNodeAccess, ApplicationPackageCommandService, runPackageTransition, ApplicationPlatformLifecycle | S node-access/access-code and local-control-socket, application-package-command-service, application-catalog-transition-service, application-platform-lifecycle: Needs Update. Add local-application-install unit and integration. | 017–020,023; new input, same service, actual diagnostic precedence and reload |
| applicationsPageStore, fetchApplications, page open/refresh | W applicationsPageStore.spec and applications-recovery.spec: Needs Update. applications-language: Still Valid | 022: overlap and real component focus with mocked queries |
| SDK_PACKAGES, release SDK workflow, template paths, source-index | scripts application-sdk-release, test_application_sdk_release_workflow, source-index, S application-framework-boundaries: Needs Update. Licensing and catalog artificial basic paths: Still Valid as generic fixture names (not real source paths). | 001,013,014; all template directories, fifth package, both revisions |

### Group evaluation

| Changed group | Files before → after | Assessment |
|---|---|---|
| app-sdks | 50 → 56 | Still one feature: SDKs and samples (includes two template and plain fixture backends; create-app covered via these and build-release) |
| app-catalog | 21 → 23 | Still one feature: package installs, listing and recovery |
| app-runtime | 119 → 119 | Still one feature: engine lifecycle and hosts |
| node-access | 29 → 29 | Still one feature: node access, including local control |
| app-pages | 88 → 88 | Still one feature: application pages/windows; IR-002 keeps the new focus case in the existing recovery spec |
| build-release | 88 → 88 | Still one feature: build and release checks |
| others | 59 → 59 | Still one shared check layer as catalogued: repo-wide boundaries and tooling, including source-index |

## Checks run

Implementation checks only. All 2027-01-01 on macOS arm64, Node 22.23.1, pnpm 10.28.2, npm 10.9.8. Exact commands/steps, commit basis and output excerpts under [evidence](evidence/); full scratch logs in `/tmp/ab1028i.3Qcm` while available. No base merged. With machine load above 20, used narrow specs, static layout replay and serialized low-priority type gates. IR-002 reran the two page specs reached by the guard and then just recovery after installing its test router. Store and other unaffected IR-001 checks stand: IR-002 changed no store, runner, SDK logic, template, node or release input other than comments/documentation. IMP-12 supersedes the page portion of IMP-07; IMP-14 updates the project gates.

| ID / evidence | Command or steps | Revision | Code / criteria | Result / look for |
|---|---|---|---|---|
| [IMP-01](evidence/IMP-01-server.txt) | S test:integration:prepare, scoped Vitest list in file | 8df151b76d + 8844896262 changes; boundary as 9d4a349a66 | S build, 8 suites incl real socket and node lifecycle; 018,019,023 | Pass: 95/95, “own invalid JSON after working and blocked builds” |
| [IMP-02](evidence/IMP-02-templates.txt) | D node --test serial, four new files | 7282b0a9ce | questions, PTY, CLI, Vite, Vue template expression rejection, pack/validate, watch and refusals; 002,008–010,014,018,020,021 | Pass: 11/11 |
| [IMP-03](evidence/IMP-03-devkit.txt) | D remaining ten test entries serial; plain fixture test | 7282b0a9ce | esbuild, CLI, checker, prior starter, watch, simulated engine and release; 009,015 | Pass: 125 + 2; 0 skipped |
| [IMP-04](evidence/IMP-04-local-node.txt) | Generated projects, CLI install twice each via isolated node, inspect catalog | a48d2629e3 | D+C+S, no model; 003,004,017 (install slice) | Pass: Installed and Reloaded for both frameworks |
| [IMP-05](evidence/IMP-05-packed.txt) | node scripts/application-sdk/verify-packed-packages.mjs | 7282b0a9ce | 5 real tarballs; both templates × npm 10 and pnpm 10.28.2, 11.29.2, 12.31.0, outside checkout; 001,008 | Pass: eight local project releases and “create every template” |
| [IMP-06](evidence/IMP-06-tools.txt) | Node scripts tests + Python workflow/licensing tests | 9d4a349a66 code | version propagation, source policy, staged publishing logic; 001,013 | Pass: 29 + 25 |
| [IMP-07](evidence/IMP-07-web.txt) | W typecheck and three test:nuxt specs --maxWorkers=1 | 9bd1e82a4f, 7282b0a9ce | W + workspace dependency resolution, focus; 022 | Pass: 0 production errors; existing 84/84 test baseline, 22 tests. Cards images below |
| [IMP-08](evidence/IMP-08-preview.txt) | Vite + headless Chrome 159 + Playwright, test client | 44af924266 | Both UIs and real SDK chat, simulated backend; 006,007 | Pass: refusal retains topic, switch and delete; images below |
| [IMP-09](evidence/IMP-09-cycles.txt) | pnpm check:module-cycles --ticket | 7282b0a9ce | committed source graph | Pass: no new pair. Target c73c82f468, base e2b11d6e4c; all 13 warnings expected: two new template and one create scope replace basic, four SDK directions plus creator → devkit replace two basic directions; two local CSS references |
| [IMP-10](evidence/IMP-10-gates.txt) | SDK verify, web boundary/localization guards, contract-dist, test-catalog, licensing, hygiene | a48d2629e3; latter three repeated at 7282b0a9ce | build and project gates; 001,013 | Pass: three tracked contract outputs match, 3,834 tests in 83 groups, no unresolved literals |
| [IMP-11](evidence/IMP-11-server-types.txt) | pnpm -C autobyteus-server-ts typecheck | 7282b0a9ce | server source + test gates | Pass: 0 production errors; existing 711/711 test baseline |
| [IMP-12](evidence/IMP-12-focus.txt) | W test:nuxt recovery + language, --maxWorkers=1, Chrome layout replay | 97a417c9df + test → 6be15c1d20; router fixture fbd152f339 | CR-001, focus pending → first installed card, error and navigation; 022 | Red: “Loading applications”; green: 8/8; final recovery fixture 7/7. Images below |
| [IMP-13](evidence/IMP-13-runners.txt) | Compare lock importers, resolve from Vitest, map test-catalog:files to CRR-001 and IMP-01 | 97a417c9df → fbd152f339 | CR-002 runner coverage | Six peers confirmed 8.4.6; 3,860 passes reused, not rerun. Unrun by group above |
| [IMP-14](evidence/IMP-14-gates.txt) | W and S typecheck, licensing, hygiene, catalog, ticket cycles, diff and terminology search | 6be15c1d20, fbd152f339 | project gates and CR-003 | Pass; 0 production errors; unchanged test baselines. Same 13 expected warnings as IMP-09. Docker and historical 0.2.0 references kept |

**Environment and reruns.** A workspace install with lifecycle scripts disabled needs integration preparation (Prisma) and Nuxt prepare. First trials needed these prerequisites; reruns above supersede them. Adjusted 512-byte VPN test to exceed the new 8 KiB limit, gave the pseudo-terminal an actual size, corrected five-package checks and addressed Vue/Vite peer resolution. A test tried the "just installed here" button; the retained runnable card uses its normal whole-card button. The plain fixture originally had no Vitest on its PATH when invoked alone; its catalog command now uses the devkit runner. Existing Nuxt auto-import, route injection (test harness) and expected console error on simulated node failure are not unexplained product failures. Untracked dist folders (five SDK packages and prerequisite-built sample) are local build outputs, not changes to publish.

## Frontend rendered-result check

Design DS-005/DS-008, REQ-003/014, AC-006/007/022, prototype and SDK agent-chat layout; adjacent Applications page, card, recovery and localization tests and existing alert styling. TESTING.md Nuxt component layer and local Vite preview; not an isolated desktop or real provider proof.

- IMP-08: interacted with both template Apps in fresh pages. Checked empty, focus, disabled submit, keyboard submission, rejected topic retained, retry, draft notification, approval, second brief, selection and bound chat change, delete/cancel/confirm. Checked hierarchy, action spacing and SDK side dock vs bottom sheet. Included the project icon for the page and limited extra narrow scroll space to an open dock; reinspected after SDK animation settled. [Empty, 1180×670](evidence/IMP-08-react-empty.png), [wide draft](evidence/IMP-08-react-draft.png), [narrow draft 390×790](evidence/IMP-08-vue-narrow.png). Vite harness mounts the template component in place of production bootstrap, real SDK chat but test client, not real generation.
- IMP-12: the regression test mounted the page with an empty installed list, focused Install and verified the very same button remained focused through a pending window-focus read. On response the installed card appeared. Inspected both captured states with project Tailwind CSS in Chrome: [pending, 1030×545](evidence/IMP-12-pending.png), [first install, 390×790](evidence/IMP-12-after.png). Visible focus ring, no horizontal overflow, Installed above Available after response. Layout replay with fixture labels and stub icons; not a desktop test.
- IMP-07: Nuxt mount with mocked Apollo, dispatch focus, click retained card and assert navigation, successful read replaces list, unmount stops reads; tested joining including binding change. Also reviewed HTML from that error-state mount (temporary capture at a48d2629e3 with the c0361e5667 fixture data) with project Tailwind CSS in headless Chrome: alert above both cards and visible keyboard focus; [1030×545](evidence/IMP-07-cards.png), [390×790](evidence/IMP-07-cards-narrow.png). Layout replay uses test strings/icon stubs, not full desktop navigation.

## Risks, downstream coverage and executable work still required

- R-1 reduced: an actual isolated server received both generated projects from the local CLI twice. **Not run**: independently packed interactive create through real npm/pnpm in a terminal with isolated desktop, live agent and chat edits, persisted approval/deletion and recovery across restart in installed and standalone modes, signed-out/fallback model and end-to-end `dev:studio` edit/break/repair. API/E2E owns those journeys (AC-003–007,009,011,012,016–023), follow-the-guide, real desktop focus and proof of no extra public fetch. Exercise the wrong tool and both invalid-JSON sequences through normal controls; the node integration proves reasons but not desktop experience.
- R-2: floating dependencies. API/E2E/Delivery to cover remaining release checks, unrun transformer coverage in IMP-13, engine-config, AC-018 against an extracted released AutoByteus, three untouched samples and broad catalog/fresh-start/OS checks, including Nuxt/Electron packaging on a frozen install. No new GraphQL operation or generated file; codegen check not applicable here. No push by implementation: Delivery owns Secret Gate and branch SDK verify before merge. No release in this ticket. Windows terminal path deferred (FU-004); remaining existing follow-ups unchanged.
- Safety applies to everyone: isolated instance, throwaway CODEX_HOME, never user CLI/settings, data or running AutoByteus. Explicit --autobyteus-data <isolated-dir> on every install and Studio dev. Throwaway HOME pointing at the isolated instance for interactive create (has no override). Use only invented data; no private application names. No merge/deletion of codex/vertical-ai-application-sdk-experience.
