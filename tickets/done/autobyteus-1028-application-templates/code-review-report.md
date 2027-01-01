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
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: CRR-002
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `53e433267d..d26e2121a7` changes one page condition, its spec and the texts CR-003 named; no store, interface, data shape, dependency or lockfile. Everything else is carried from CRR-001.
- Trigger: IR-002 handoff from the implementation engineer (Local Fix of CR-001, CR-002, CR-003)
- Prior Review Round Reviewed: 1 (CRR-001, `Fail`)
- Latest Authoritative Round: 2
- API/E2E, delivery and failing-case fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. Five packages, a new request on the node's local socket, catalog recovery and the release workflow change together.

## Review Scope

- Changed implementation and behavior reviewed: round 1, the whole diff `39abc5fc48..5e1e36200f` on `codex/autobyteus-1028-application-templates`; round 2, `53e433267d..d26e2121a7` and the updated Test Impact Plan (`c63b60e24d`).
- Files / areas reviewed: node (local install request, socket, package command and catalog transition services, lifecycle, both compositions, pairing); devkit (commands, questions, config, builders, type check, watch, sessions, template writer); React and Vue templates; create-app package; Applications page and store; release, licensing and module-cycle scripts and workflow; workspace graph and lockfile; documents; tests.
- Explicit exclusions: live journeys in an isolated AutoByteus or its desktop app, and a real model. They are API/E2E's (Residual Risks).

Checks this review ran (Node 22.23.1); the implementation's IMP-01 to IMP-14 were read and reused, not repeated. The rows are of round 1 unless they say otherwise; no change since reaches the code they exercise:

| Check | Result |
| --- | --- |
| Server: `tests/architecture`, `tests/unit/{computers,application-packages,node-access}`, catalog transition | 56 files, 504 tests passed |
| Runners moved to Vite 8 (CR-002): `autobyteus-ts` `tests/unit` | 342 files, 2,573 tests passed |
| Same: server `tests/unit/{api,projects,agent-packages}` (decorated GraphQL resolvers included) | 110 files, 737 tests passed |
| Same: backend SDK 14, brief-studio 1, computer-desk 3, socratic-math-teacher 28 | 46 tests passed |
| Component probe of the focus read with nothing installed (temporary spec, removed) | Failed as CR-001 described; the same case is now a permanent test and passes (IMP-12) |
| `check_secrets.sh origin/personal..HEAD`, licensing, artifact hygiene, test catalog | Passed |
| `git merge-tree` with `origin/personal` (34 commits ahead), repeated in round 2 | Merges without conflict |
| `check_secrets.sh origin/personal..HEAD`, repeated in round 2 (22 commits) | Passed |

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
| UC-017 | `Confirmed` | Window `focus` → `readInstalled()`, never the public list. Only a node's first read shows the spinner (`initialLoading`); another node resets `hasFetched` | |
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
| C-1 | (Round 1, resolved) The focus read replaces the page by a spinner when nothing is installed | S-1 | A new owner reads the Available list, switches to his browser or terminal and back. Needs no coincidence; it happens at each return | The whole content is removed and built again: list gone, scroll position lost; a first click into the page that also focuses the window can lose its target | Code trace; component probe | `Promote` | `This ticket` | CR-001: keep what is shown while it is read again |
| C-2 | (Round 1, resolved) Six other packages' tests now run on Vite 8 and the plan does not say so | S-2 | The implementer's own lockfile; no coincidence | The next stages reuse results and pick groups from a plan that says only Nuxt and Electron were affected | Lockfile comparison, resolved versions, plan text | `Promote` | `This ticket` | CR-002: record it, or keep those runners where they were |
| C-3 | (Round 1, resolved) "Starter" remains for the removed starter | S-3 | Anyone who reads these texts after the change | Texts name something that no longer exists | Six places | `Promote` | `This ticket` | CR-003: wording |
| C-4 | The install request refuses additional fields, while `DESIGN.md` rule 9 grows requests by optional fields | S-4 | A later devkit that sends a new field; none is planned | None today | AC-019: "an absolute folder and nothing else" | `Reject` | | The approved criterion asks for exactly this |

Round 2 raised no new candidate.

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass` | All paths above traced and right. Focus and Refresh with nothing installed keep the page; the first read of a node and a failed read behave as approved | |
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
| Scenarios and assertions clear and requirement-aligned | 11 | `Pass` | The new focus case holds the read open only to look at the page in between; it enters through the window's `focus` event | |
| Fixtures and helpers reusable | 11 | `Pass` | | |
| No stale or compatibility-only tests | 11 | `Pass` | Old HTTP client and basic-template tests replaced; `templates/basic` in three tests is an invented path | |
| Tests changed outside the picked groups | 11 | `Pass` | None | |
| Added tests in the right folder, name right | 11 | `Pass` | | |
| Catalog entries and check | 11 | `Pass` | create-app added; 3,834 files, 83 groups, check passes | |
| Group Evaluation | 11 | `Pass` | Every group with changed files has an answer; the runner change is in the plan with its groups, results and unrun folders (IMP-13) | |
| API/E2E readiness | 11 | `Pass` | | |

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
| web Applications page, page store | 247, 167 | 257, 186 | `Pass` | `Pass` | `Pass` | `Pass` |
| scripts: SDK release, packed verify, licensing, source index | 228, 367, 246, 156 | 241, 379, 247, 157 | `Pass` | `Pass` | `Pass` | `Pass` |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | A project without `frontend.builder` is preserved behavior (UC-011), not a compatibility path |
| No legacy old-behavior retention in changed scope | `Pass` | `--studio-url` and the HTTP client are gone |
| Dead code removed in the touched files and modules | `Pass` | CR-003's wording is gone |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: The user documents, rules and glossary were updated with the code and are right.
- Files or areas likely affected: none open.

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
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 10. Categories 1, 10 and 11 were scored again after their findings were resolved in the current code; the others are carried from CRR-001. Pass bar (`9.2` in every category): met.

## Findings

None open. CR-001, CR-002 and CR-003 are resolved; the evidence is in [code-review-revision-record.md](code-review-revision-record.md), CRR-002.

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A: the review passes.

## Recommended Recipient

- `/api_e2e_engineer` (rule: implementation review passes and the package is ready for executable coverage).

## Residual Risks

Not tested yet, for API/E2E. Each is what a developer or owner does in normal use, without a coincidence:

| What | Who does it, and why |
| --- | --- |
| AC-003 to AC-007, AC-009, AC-011, AC-012, AC-016 to AC-023 in an isolated AutoByteus, the desktop window's focus included | A developer creates, runs, installs and corrects his first application, and looks at it in AutoByteus |
| Interactive `npm create` and `pnpm create` from the packed packages, throwaway `HOME` | The documented first command |
| `dev:studio`: edit, break, repair | Daily development; a mistake in an edit is ordinary |
| AC-018 against a released AutoByteus that does not know the request | The SDK packages are published on their own; a developer may have an older AutoByteus |
| AC-015 with the three sample applications, and the engine-config suite | Existing projects are built with the new devkit |
| Web production build and Electron packaging from a frozen install | Every release; the Vite peer resolution changed |
| Server and `autobyteus-ts` tests not yet run on Vite 8 (IMP-13: 1,144 unit and 128 integration files of the server, 116 integration files of `autobyteus-ts`) | Every developer and the release run them. 3,860 tests passed without one failure, so the remaining risk is small; the API/E2E engineer decides how many to run |

For delivery, not a code finding: 21 commits of this branch, which is not pushed yet, carry an author address with this computer's name. The repository is public, and the team's rule is `<role>@localhost`. Rewrite them before the first push; the commit IDs in the ticket's documents change with them. New commits set the role address for the command.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Passed without an open finding.
