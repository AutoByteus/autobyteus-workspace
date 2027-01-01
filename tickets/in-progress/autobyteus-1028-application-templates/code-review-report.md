# Code Review Report — autobyteus-1028 Application templates

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (SR-007, approved)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (SR-008)
- Supplemental Task Artifacts Reviewed As Context: the prototype and supplements the design spec lists; `DESIGN.md`, `TESTING.md`, `RELEASE.md`
- Relevant Solution Revision IDs: SR-007, SR-008
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-003 (`Pass`)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: IR-001 handoff from the implementation engineer
- Prior Review Round Reviewed: None
- Latest Authoritative Round: 1
- API/E2E, delivery and failing-case fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. Five packages, a new request on the node's local socket, catalog recovery and the release workflow change together.

## Review Scope

- Changed implementation and behavior reviewed: `211ef65204..7282b0a9ce` on `codex/autobyteus-1028-application-templates`, whole diff.
- Files / areas reviewed: node (local install request, socket, package command and catalog transition services, lifecycle, both compositions, pairing); devkit (commands, questions, config, builders, type check, watch, sessions, template writer); React and Vue templates; create-app package; Applications page and store; release, licensing and module-cycle scripts and workflow; workspace graph and lockfile; documents; tests.
- Explicit exclusions: live journeys in an isolated AutoByteus or its desktop app, and a real model. They are API/E2E's (Residual Risks).

Checks this review ran (Node 22.23.1); the implementation's IMP-01 to IMP-11 were read and reused, not repeated:

| Check | Result |
| --- | --- |
| Server: `tests/architecture`, `tests/unit/{computers,application-packages,node-access}`, catalog transition | 56 files, 504 tests passed |
| Runners moved to Vite 8 (CR-002): `autobyteus-ts` `tests/unit` | 342 files, 2,573 tests passed |
| Same: server `tests/unit/{api,projects,agent-packages}` (decorated GraphQL resolvers included) | 110 files, 737 tests passed |
| Same: backend SDK 14, brief-studio 1, computer-desk 3, socratic-math-teacher 28 | 46 tests passed |
| Component probe of the focus read with nothing installed (temporary spec, removed) | Failed as CR-001 describes |
| `check_secrets.sh origin/personal..HEAD`, licensing, artifact hygiene, test catalog | Passed |
| `git merge-tree` with `origin/personal` (34 commits ahead) | Merges without conflict |

## Use Cases And Behavior Basis

- Approved requirements basis understood: from nothing to an application the developer sees in his AutoByteus, from a terminal: choose React or Vue, get a complete small Brief Studio, build with the project's own tools, install or reload it locally.
- Design spec's use cases and production paths verified against the implementation: yes, each row traced in the code.
- Design review report and round confirmed: ARCH-REV-003, `Pass`.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-004 | `Confirmed` | create-app → devkit `create` → questions only in a terminal without the options → template writer → package install → optional local install; scripted form asks, installs and sends nothing | |
| UC-005, UC-006 | `Confirmed` | The project's own `vue-tsc` or `tsc`; `frontend.builder` selects esbuild or the project's own Vite; refusals as in the design's table | |
| UC-007 | `Confirmed` | `dev` watches source and Vite config, keeps the last good application when a build fails, type check beside it | |
| UC-008 | `Confirmed` | Template backend, agent tool, `briefs.changed` and bound chat; delete also works when the chat is already gone | |
| UC-014, UC-015 | `Confirmed` | `application-install` with one absolute folder over the local socket → same package command service as the page; `dev --host studio` repeats it after each good build | |
| UC-018 | `Confirmed` | A package diagnostic is reported first, then the first application that is not active; a correction recovers on reload only | |
| UC-017 | `Confirmed` | Window `focus` → `readInstalled()`, never the public list. The approved outcome is reached; the way there has a defect (CR-001) | |
| UC-009, UC-011, UC-016 | `Confirmed` | Page installs, projects without `frontend.builder`, access code and VPN requests keep their paths and answers | |
| UC-010, UC-013 | `Confirmed` | README, guide and devkit README | |
| UC-012 | `Confirmed` | Five packages in the release script, `verify` job creates and builds both templates from the packed packages | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-017, REQ-014, AC-022 | `User` | Owner of an AutoByteus with nothing installed yet | Looks at the Available applications, goes to another window, comes back | Applications page, window focus | `Normal` | `focus` → `onFocus` → `readInstalled` → `fetchApplications(true)` | The page he left is still there; an application installed meanwhile joins it | AC-022; the built-in set of applications is empty, so this is every new owner | `Supported Normal Scenario` | `Use` |
| S-2 | `TESTING.md`, "Tests whose execution environment changed": `pnpm-lock.yaml` or a dependency version | `Contract` | Developer, later stages | Know which suites a change can affect | The handoff's Test Impact Plan | `Normal` | Lockfile → each package's vitest → Vite | Groups with a changed runner are named and judged | `TESTING.md` | `Supported Normal Scenario` | `Use` |
| S-3 | Principle 17; `GLOSSARY.md` "Application template" | `Contract` | Developer reading docs or code | One name for the thing `create` uses | Docs and comments | `Normal` | N/A | Texts describe what exists | The ticket's own glossary entry | `Supported Normal Scenario` | `Use` |
| S-4 | UC-014, AC-019 | `Contract` | Devkit of another version | Local install request | Local socket | `Normal` | `LocalApplicationInstall` | The request takes an absolute folder and nothing else | AC-019 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The focus read replaces the page by a spinner when nothing is installed | S-1 | A new owner reads the Available list, switches to his browser or terminal and back. Needs no coincidence; it happens at each return | The whole content is removed and built again: list gone, scroll position lost; a first click into the page that also focuses the window can lose its target | Code trace; component probe | `Promote` | `This ticket` | CR-001: keep what is shown while it is read again |
| C-2 | Six other packages' tests now run on Vite 8 and the plan does not say so | S-2 | The implementer's own lockfile; no coincidence | The next stages reuse results and pick groups from a plan that says only Nuxt and Electron were affected | Lockfile comparison, resolved versions, plan text | `Promote` | `This ticket` | CR-002: record it, or keep those runners where they were |
| C-3 | "Starter" remains for the removed starter | S-3 | Anyone who reads these texts after the change | Texts name something that no longer exists | Six places | `Promote` | `This ticket` | CR-003: wording |
| C-4 | The install request refuses additional fields, while `DESIGN.md` rule 9 grows requests by optional fields | S-4 | A later devkit that sends a new field; none is planned | None today | AC-019: "an absolute folder and nothing else" | `Reject` | | The approved criterion asks for exactly this |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Fail` | All paths above traced and right, except the focus read with nothing installed | CR-001 |
| Matches approved behavior-defining supplements | 1 | `Pass` | Command texts, refusals and sample follow the design's tables and prototype | |
| Data contract followed | 2 | `Pass` | Request and answer, `frontend.builder`, package problem: written and read as designed; one contract file | |
| Persisted-data transition decision followed | 2 | `Pass` | No stored shape changes | |
| Reusable owned structures | 2 | `Pass — deviation recorded, reason holds` | The templates repeat common files because each project must be complete alone; a test compares them byte for byte | |
| Shared structure tightness | 2 | `Pass` | No overlapping shapes | |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-008 run through the designed owners | |
| Off-spine concern clarity | 3 | `Pass` | Type check, watch and recovery stay beside the main line | |
| Task design health assessment preserved | 4 | `Pass` | Old Studio HTTP client removed, build strategies split as designed | |
| Ownership boundary preservation | 4 | `Pass` | One package command service for page and terminal; the lifecycle owns readiness, the transition service owns recovery | |
| Existing capability reuse | 4 | `Pass` | Existing socket, command service and atomic pack extended | |
| Repeated coordination ownership | 4 | `Pass` | `install` and `dev --host studio` share one client and one pack | |
| No unjustified duplication | 4 | `Pass` | | |
| Empty indirection | 4 | `Pass` | | |
| Authoritative Boundary Rule | 4 | `Pass` | The socket calls `LocalApplicationInstall`, not its internals | |
| Dependency graph | 5 | `Pass` | IMP-09 module-cycle comparison: 0 new pairs, devkit 0. Real devkit folder edges match the Dependency Rules; no Vite, React or Vue import in devkit source | |
| Visible dependencies | 5 | `Pass` | `startNodeAccess` now starts after the application services it receives; nothing between uses it | |
| Interface boundary clarity | 6 | `Pass` | One request, one subject | |
| Separation of concerns | 7 | `Pass` | | |
| File placement | 7 | `Pass` | As the design's mapping | |
| Flat-vs-over-split layout | 7 | `Pass` | | |
| Naming quality | 8 | `Pass` | | |
| Patch-on-patch complexity | 9 | `Pass` | | |
| Scenarios and assertions clear and requirement-aligned | 11 | `Pass` | The missing component case belongs to CR-001's fix | |
| Fixtures and helpers reusable | 11 | `Pass` | | |
| No stale or compatibility-only tests | 11 | `Pass` | Old HTTP client and basic-template tests replaced; `templates/basic` in three tests is an invented path | |
| Tests changed outside the picked groups | 11 | `Pass` | None | |
| Added tests in the right folder, name right | 11 | `Pass` | | |
| Catalog entries and check | 11 | `Pass` | create-app added; 3,834 files, 83 groups, check passes | |
| Group Evaluation | 11 | `Fail` | Every group with changed files has an answer; the groups whose runner changed are not in the plan | CR-002 |
| API/E2E readiness | 11 | `Pass` | After this round's fixes | |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines. No file is over 500, no file grows by more than 220, and every file has one owner in its designed place. Classification and required action: none for all rows.

| Source File | Before | After | `>500` | `>220` | SoC / Ownership | Placement |
| --- | --- | --- | --- | --- | --- | --- |
| devkit `cli`, `commands/{create,install,dev,pack}` | 89, 30, 0, 39, 17 | 98, 61, 19, 44, 17 | `Pass` | `Pass` | `Pass` | `Pass` |
| devkit config loader, create questions, project package install | 164, 0, 0 | 180, 20, 23 | `Pass` | `Pass` | `Pass` | `Pass` |
| devkit project watch, atomic pack, standalone session, studio session | 111, 39, 106, 54 | 113, 44, 106, 47 | `Pass` | `Pass` | `Pass` | `Pass` |
| devkit local client (new), studio HTTP client (removed), index | 0, 99, 28 | 65, 0, 32 | `Pass` | `Pass` | `Pass` | `Pass` |
| devkit frontend builder, esbuild builder, Vite builder, package assembler | 77, 0, 0, 97 | 15, 78, 24, 97 | `Pass` | `Pass` | `Pass` | `Pass` |
| devkit project paths, project tool, template list, template writer | 175, 0, 0, 123 | 167, 35, 13, 107 | `Pass` | `Pass` | `Pass` | `Pass` |
| devkit type check, type-check watch | 43, 44 | 37, 43 | `Pass` | `Pass` | `Pass` | `Pass` |
| contracts index, contract file; create-app index | 447, 0, 0 | 448, 8, 8 | `Pass` | `Pass` | `Pass` | `Pass` |
| server catalog transition, package command, lifecycle | 245, 316, 214 | 261, 327, 226 | `Pass` | `Pass` | `Pass` | `Pass` |
| server local install, control socket | 0, 153 | 33, 171 | `Pass` | `Pass` | `Pass` | `Pass` |
| `build-studio-server`, node access composition, computer pairing | 500, 206, 202 | 500, 207, 203 | `Pass` (at the limit, not grown) | `Pass` | `Pass` | `Pass` |
| web Applications page, page store | 247, 167 | 255, 186 | `Pass` | `Pass` | `Pass` | `Pass` |
| scripts: SDK release, packed verify, licensing, source index | 228, 367, 246, 156 | 241, 379, 247, 157 | `Pass` | `Pass` | `Pass` | `Pass` |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | A project without `frontend.builder` is preserved behavior (UC-011), not a compatibility path |
| No legacy old-behavior retention in changed scope | `Pass` | `--studio-url` and the HTTP client are gone |
| Dead code removed in the touched files and modules | `Fail` | No dead code; leftover wording only (CR-003, `Low`) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| "starter" wording | outdated text | CR-003 | Names the removed starter | Reword |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: The user documents, rules and glossary were updated with the code and are right, apart from CR-003.
- Files or areas likely affected: CR-003's files.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | `Confirmed` | |
| MP-002 | `Confirmed` | |

New or reclassified: None

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-003 |
| 11 | `Tests And API/E2E Readiness` | 8 | CR-002 |

Overall: 9.5. Pass bar (`9.2` in every category): not met in 1 and 11.

## Findings

### CR-001 — Returning to the window empties the Applications page when nothing is installed

- Severity and category: `High`, category 1. It is a visible defect on a supported path that the change introduces. Its effect is short and nothing is stored wrongly, but it meets every owner who has not installed an application yet, each time he returns.
- Protects: UC-017, REQ-014, AC-022. Candidate C-1.
- Problem: `onFocus` (`autobyteus-web/pages/applications/index.vue:264`) calls `readInstalled()`, which calls `fetchApplications(true)`; that sets `loading` (`autobyteus-web/stores/applicationStore.ts`, `fetchApplications`). With no installed application, `index.vue:53` shows the spinner and `index.vue:63` (`installed.length || (!loading && !error)`) removes the whole content, the Available list included, until the read ends. Before this change that happened only when the page opened or the user pressed Refresh. Probe: before focus "Available … Todo … Install"; after focus, with the read pending, only "Loading applications". The scroll position is lost, and in a browser a click into the page that also focuses the window can lose its target. The longer the node takes to answer, the longer the page is empty.
- Required action: a focus read keeps what the page shows. Use the spinner only before the node's first read has finished (the application store already knows `hasFetched`), not for each later read. Keep the approved error behavior of DS-008. Add a component test: nothing installed, Available list shown, focus with the read pending → the list stays; the read brings an application → its card appears. Proportionate: one condition and one test.
- Classification and owner: `Local Fix`, implementation engineer.

### CR-002 — Six other packages' tests moved to Vite 8 and the Test Impact Plan does not say so

- Severity and category: `Medium`, category 11 (groups the change touches that the plan left out).
- Protects: `TESTING.md`, tests whose execution environment changed. Candidate C-2.
- Problem: with the devkit's Vite 8 in the workspace, pnpm now resolves the Vite peer of vitest 4.1.12 to 8.4.6 instead of 7.3.7 for `autobyteus-server-ts`, `autobyteus-ts`, `autobyteus-application-backend-sdk`, `applications/brief-studio`, `applications/computer-desk` and `applications/socratic-math-teacher`. So the same implicit hoisting that 9bd1e82a4f repairs for Nuxt and Electron also changed the major version, and the transformer, of these runners. `implementation-handoff.md`, Test Impact Plan, says that only build-release and desktop-shell were affected and that no other cross-cutting rule matched.
- What this review already settled: 3,860 tests of these six packages pass on Vite 8.4.6 (table in Review Scope). No defect was found.
- Required action, one of:
  - keep these runners on the Vite they had, as was done for Nuxt and Electron; or
  - accept Vite 8 for them: say so in the Test Impact Plan, name the groups and give this review's results as their evidence. Do not rerun them. Not run on Vite 8 by this review: the other server unit folders and the integration folders that IMP-01 does not hold; judge those.
- Proportionate: one decision and a few lines, no product code.
- Classification and owner: `Local Fix`, implementation engineer.

### CR-003 — "Starter" still names the removed starter

- Severity and category: `Low`, category 10.
- Protects: Principle 17 and the glossary entry "Application template" this ticket adds. Candidate C-3.
- Problem: `TESTING.md:1026` and `:1031`; `autobyteus-application-backend-sdk/README.md:16`; `autobyteus-application-devkit/src/template/template-materializer.ts:23-24`; `autobyteus-application-devkit/src/config/load-application-devkit-config.ts:74`; `applications/computer-desk/README.md:33`.
- Required action: say "application template" or "new project". Keep the "0.2.0 starter" comments (history) and the Docker starter.
- Classification and owner: `Local Fix`, implementation engineer.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`, owned by implementation. Requirements and design stay as approved.

## Recommended Recipient

- `/implementation_engineer` (rule: source review identifies an implementation-owned Local Fix). The fix returns through source review, then API/E2E.

## Residual Risks

Not tested yet, for API/E2E after a pass:

- Live journeys of AC-003 to AC-007, AC-009, AC-011, AC-012 and AC-016 to AC-023 in an isolated AutoByteus, including the desktop window's focus.
- Real interactive `npm create` and `pnpm create` from the packed packages, with a throwaway `HOME`.
- `dev:studio`: edit, break and repair against an isolated node.
- AC-018 against a released AutoByteus that does not know the request.
- AC-015 with the three sample applications, and the engine-config suite.
- Web production build and Electron packaging from a frozen install with the new peer resolution.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; category 1: 7 (CR-001); category 10: 9.5 (CR-003); category 11: 8 (CR-002)
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: The node, devkit, templates, packages and release work are sound. Three bounded corrections remain.
