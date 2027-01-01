# API/E2E coverage investigation — autobyteus-1028

API-REV-001, round 1 after CRR-002. Large / High, reviewed. No prior execution or delivery.
Basis in this folder: requirements-doc.md SR-007 (approved), design-spec.md SR-008, investigation-notes.md
(prototype evidence only), solution-revision-record.md, handoff.md, follow-ups.md, design-review-report.md
and architecture-review-revision-record.md ARCH-REV-003, implementation-handoff.md and implementation-revision-record.md
IR-002, code-review-report.md and code-review-revision-record.md CRR-002. See api-e2e-revision-record.md for history.

## Independent group pick

Before reading the implementation plan, from TEST-CATALOG.md and e2b11d6e4c...77c93d4be8:
app-sdks (create, build, watch, install, samples), app-pages (focus and display), app-catalog
(import, reload, recovery), app-runtime (transition and running tools), app-config (launch and engine config),
node-access (socket), computers (pairing constant), build-release (five packages, workflow, licensing,
module cycles), others (whole-tree); catalog rule 9 adds server-lifecycle, migrations, projects, nodes,
remote-collaboration and app-runtime for startNodeAccess ordering. Desktop-shell for packaged validation.
Rules 1/3: search socket/owner constructions and removed studio-url/template paths across groups.
No shared runtime prompt, available models, exposed platform tools, run status, storage format, schema,
other clients or test bootstrap change. Bound runner resolution separately.

## Selection, discovery and coverage decisions

Independent product groups match IR-002; union includes all six Vitest importers (IMP-13-runners.txt
group inventory). TESTING.md, AGENTS.md (root, web, server), TEST-CATALOG.md, SDK workflow,
release-desktop.yml prepare/build-macos-arm64, package scripts, docs/isolated-app-instances.md and
docs/custom-application-development.md govern. Run selected cases on Darwin arm64 Node 22,
one heavy run, clean env, private HOME/CODEX_HOME, short isolated data roots; don't touch user
settings, desktop or data. No secrets in evidence; only invented material. Use actual Codex through
test-only config for the live briefs. Stop instance with its id, quit dev, remove scratch after proof.

Still Valid: implementation's replacement tests (application-create, application-templates, vite-frontend-builder,
local-application-install, plain-project, config, release), server lifecycle/socket/transition plus real install integration,
web applications-recovery and applicationsPageStore, version, workflow, source-index and boundary tests.
Old HTTP and basic assertions correctly replaced; search of tests including gated for studio-url, removed
client, template path, checker, resolved paths and socket owners finds no stale use (generic license/catalog
fixtures don't use the product). No version branch, no persisted-data transition; check retained notes, approval
and conversations through readers. No new durable duplicate: live model, OS focus and unshipped registry
are temporary executable probes; deterministic seams have permanent checks. Reassess on a failure.
No phone route, schema, native, other runtime, unrelated server or stream change. Sample remaining
transformer integrations, not provider suites: C1/C2 plus all core units already exercise transformations;
target application and startup imports and MCP; no reason to repeat 3860 reviewed passes.

## Planned cases (initially open; decisions below before execution)

| ID | Links | Kind and proof | Reality |
|---|---|---|---|
| R | DS-001..008, all UC except withdrawn 003 | Reused IMP-01..14 per handoff Checks Run and CRR-001 runner checks. fbd152f339..HEAD docs only; since 7282b0a9ce page fix covered by IMP-12/14, SDK comments only. Retain AC-001,002,006,008,010,013–015,018–023 lower-layer proofs; previews don't prove real model or focus | No user sequence |
| API-01 | UC-012 AC-001/013 | Fresh SDK verify through dry runs, keep tarballs, npm both lines | No user sequence |
| API-02 | build inputs, UC-017 | separate clean frozen desktop packaging + Prisma and PTY; cycles ticket mode and catalog separately | No user sequence |
| API-03 | UC-011 AC-015 | engine-config with fixture agy, samples typecheck/build/validate; tests R | No user sequence |
| API-04 | UC-009,016,018 AC-019/023 | scoped Vitest server/core integration and startup/import E2E; remaining others by catalog | No user sequence |
| API-05 | UC-014 AC-018 | released extracted AutoByteus, isolated; install refused with update advice | UC-014 as written |
| API-06 | UC-001,002,008,013,014,017 AC-003,004,007,011,016,021,022 | PTYs npm React and pnpm Vue packed create yes; real desktop focus and brief journeys, screenshots | Passed |
| API-07 | UC-005..008,010 AC-005,007,009,012 | standalone both dev sessions, real runtime, edit errors and fixes, restart; signed-out and alternate settings | Passed |
| API-08 | UC-009,014,015,018 AC-017..020,023 | real install again and dev:studio; broken Vite, wrong tool, invalid JSON, page reload and corrections; data and control list | Passed |

## Reality checks

| ID | Who and why | Timing/coincidences |
|---|---|---|
| 06 | New developer follows guide, switches to already open window to see installation, tries two topics to learn approval, reopen and deletion | 0; script answers, wait for real commands, model and UI; no delay injected |
| 07 | Developer tries template in browser, signs in or changes model per README, edits page and config, repairs errors and resumes work | 0; wait for output before each edit, no timing dependency |
| 08 | Developer iterates on page, backend and agent per README, notices build or node refusal and corrects it, including via existing Reload | 0; separate saves after observed outcome, no race |

## Decision

Proceed. No ambiguity or unsupported probes. No Windows host, signing or external publication;
CI branch verification belongs to delivery. Group evaluation after runs.

### API-03 discovery / replacement (before edit)
The config-command case at line 272 in the fixture changed by IR-001 is stale for an independent
reason. It calls a removed setup CLI and expects application writes refused when a provider-key
vault is selected. Base e2b11d6e4c already includes 942a2393e1 (removed CLI), devkit README
(config: application secrets stay local), secret-vault-source.ts and secret-vault-runtime.ts
(test address selects keyrings, same local application database). No vault setup CLI can
prove this. TESTING.md rule 9 mandates a separate baseline test fix: keep API-03 and replace
only that case with an unreachable synthetic HTTPS selector, local set via stdin, no disclosure
and re-read without selector. No provider, network or product change. Reproduce isolated failure
and rerun the file. Other fixture paths and app-sdks group still appropriate.

### Group evaluation
Catalog lists inspected as a whole (pnpm --silent test-catalog:files). Keep app-sdks
(56; one developer toolchain from its entrypoint to real example packages, including the
config-command test), app-catalog (23; one install/list feature), app-runtime (119;
execution incl. transition), app-pages (88; user surfaces incl. recovery), node-access
(29; one control/identity boundary), build-release (88; release assembly and guards),
others (59; explicitly whole-tree rules + fixture). No split, move or new group; no
new test file. Other features unaffected per IR-002 Test Impact Plan; no independent
deltas except the baseline replacement above. Correct Rule 14 count to match actual
five manifests in API-01.

### Additional coverage API-09, UC-008 / AC-006
R IMP-08 proven page refusal with deterministic client; add a scratch Vitest test in
API-05's external packed project for its real backend and migration. A developer
submits an ordinary topic; agent cannot start (script the runtime rejection only,
no delay or overlap, 0 coincidences; AC-006 as written). Assert reason unchanged,
and empty SQLite through real brief reader. Identical template backend by IMP-02.
Temporary rather than adding failures to the teaching example or shipping a fixture.

### Additional coverage API-10, UC-014 / AC-018
Before final proof, found Windows executable coverage was only of manager command
construction. Add a durable app-sdks test (local-application-install.test.mjs)
for the early platform refusal and alternative action. No user sequence (unit test).
Temporarily select win32 like the core PTY test, restore in finally; the socket
transport and CLI exit paths are covered separately on POSIX. Native Windows
execution remains deferred (FU-004). No application or release code changes.

API-07 also checks the related README engine commands (Rule 13): developer runs
validate and starts the built React project with separate standalone data; ordinary
start and navigation to the printed address, no timing dependency.
