# Docs Sync Report — application-sdk-npm-publishing (autobyteus-45)

## Scope

- Ticket: Project Task `autobyteus-45`, package `application-sdk-npm-publishing`; `task_size` `Large`, `architectural_risk` `High`, route `Reviewed` (architecture review, code review, API/E2E, test-code review).
- Trigger: code reviewer's handoff after the test-code review `CRR-005` (API/E2E `API-REV-002` Pass, 93%); delivery round `DR-001`.
- Bootstrap base reference: `origin/personal` at `5dd41fbd33`.
- Integrated base reference used for docs sync: `origin/personal` at `f63dbee98d` (58 commits ahead of the bootstrap), merged into the ticket branch as `c7b26a0069`.
- Post-integration verification reference: the rerun plan in the release/deployment report (`release-deployment-report.md`, "Initial Delivery Integration Refresh"); evidence files `evidence/DEL-01-…` to `DEL-13-…`.

## Why Docs Were Updated

- Summary: the ticket makes an application buildable outside the repository: the four SDK packages are packed for npm, the devkit runs the installed AutoByteus engine in a separate process, and a workflow publishes on an `application-sdk-v*` tag. Delivery brought the long-lived docs in line with the final, integrated state and promoted the one piece of durable runtime knowledge the ticket's design spec held only in the ticket: that the server's two exports are an engine entry a published devkit relies on.
- Why this should live in long-lived project docs: the next person who edits `autobyteus-server-ts/src/index.ts` or the standalone host must find that the two exports are a frozen contract (DESIGN.md rule 9, third exception) where they work, not only in an archived ticket. The root README must tell a newcomer that an application no longer needs a checkout of this repository.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | project design rules; the ticket added the rule 9 third exception (the devkit's engine entry) and the design case "A stop rule built from the signals the code handles" | No change | Read against the final code: the entry's file (`dist/index.js` of `resources/server`), the two exports, Node mode (`ELECTRON_RUN_AS_NODE=1`) and the `app.asar/package.json` version are what `autobyteus-engine-runner.ts` and `autobyteus-installation.ts` use. The base did not touch `DESIGN.md`; rule numbers do not collide |
| `TESTING.md` | testing guideline; the ticket added the SDK/devkit layer row, the SDK bullet in Fresh-start build and a rule; the base (autobyteus-698 and autobyteus-697) rewrote "Rerun by impact" and added rules 11 and 12 | Updated | **Collision found by the merge:** the ticket's new rule and the base's new rule were both numbered `12`. The base's merged rule keeps `12` (other files cite it: the Machine load bullet of `TESTING.md`, `autobyteus-web/tests/e2e/agent-runtimes-settings-probe.mjs`); the ticket's rule is now `13`, and the layer row's link reads `[Rule 13](#rules)`. Ticket-internal history (execution report, handoff) keeps "rule 12" as it was written then. The layer row's commands (`pnpm -C autobyteus-application-devkit test`, `pnpm application-sdk:verify`, `pnpm application-sdk:verify-packed`) were run on the merged state and pass (`DEL-05`, `DEL-13`) |
| `RELEASE.md` | release guide; the ticket added "Application SDK packages (npm)", the workflow reference line and the Finalization target text; the base changed the audit bullet about a base refresh | No change | The merge took the base's audit bullet and the ticket's section without conflict. The section matches the workflow file and scripts as implemented: `application-sdk-v*` tag, `verify` then `publish`, the credential read by one step of `publish` in environment `npm-publish`, `--provenance`, a rerun skips published versions; `verify-packed` runs npm and pnpm 10, 11 and the latest. Delivery followed it for this round (finalization only) |
| `GLOSSARY.md` | the ticket added the devkit terms (AutoByteus installation, Engine, Engine entry, Engine process, Engine controller, Runner, Minimum AutoByteus version) | No change | Terms match the code names |
| `README.md` (root) | "Custom application development" still described the in-repository path only | Updated | Names the four npm packages and says an application lives in a repository of its own and needs no checkout of this one; the devkit runs the engine of the installed AutoByteus |
| `docs/custom-application-development.md` | the ticket's main guide change (prerequisites, versions and compatibility, installation choice, CI recipe, import) | No change | Every command in it was run literally from an empty folder in API-20 and API-20e with the default pnpm of today; the Minimum-AutoByteus cell of the `0.1.0` row is the intended placeholder until the first publication (RELEASE.md: "every release adds its row") |
| `autobyteus-application-devkit/README.md`, `autobyteus-application-devkit/templates/basic/README.md` | ticket-edited package and starter READMEs | No change | Covered by the same walkthrough |
| `autobyteus-application-sdk-contracts/README.md`, `-frontend-sdk/README.md`, `-backend-sdk/README.md` | they point external developers to the devkit and the guide | No change | Still true: "For new external applications, use `@autobyteus/application-devkit` and the guide"; the ticket's `package.json` edits add `repository` (with `directory`), `homepage` and `publishConfig` for the published pages; whether npm's page rewrites the relative guide link is seen at AC-011, after the first publication |
| `LICENSING.md` | lists the four packages as Apache-2.0 | No change | The published devkit contains no server code (the packed-tarball check rejects a server dependency or `workspace:` range), so the Apache/AGPL boundary of the list holds; `check_licensing.py` passes (`DEL-13`) |
| `autobyteus-server-ts/docs/modules/applications.md` | module doc of the application platform; its "External Authoring Flow" names the devkit | Updated | New subsection "The devkit runs this server as its engine" (see below) |
| `autobyteus-server-ts/docs/modules/application_engine.md`, `application_orchestration.md`, `application_communication_model.md`, `application_storage.md`, `application_backend_api_gateway.md`; `autobyteus-web/docs/applications.md`, `application-bundle-iframe-contract.md`, `electron_packaging.md` | they mention the SDK packages or the standalone host | No change | None describes the devkit's in-process host, the package set's publication or the starter; the application package format and the server's standalone host are unchanged |
| `AGENTS.md` (root) | points to DESIGN.md, TESTING.md and RELEASE.md | No change | The three documents exist and are named |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Correction after the merge | The ticket's rule renumbered `12` → `13`; the layer row's link `[Rule 12](#rules)` → `[Rule 13](#rules)` | The base's rule 12 ("Assert what the product defines, and wait for what the assertion reads") was merged first and is cited elsewhere; two rules with one number make every citation ambiguous |
| `README.md` | Pointer | One sentence in "Custom application development": the four packages are on npm, an application lives in its own repository, the devkit runs the installed AutoByteus's engine | The first page a newcomer reads still implied the monorepo path |
| `autobyteus-server-ts/docs/modules/applications.md` | New subsection | "The devkit runs this server as its engine": how the devkit starts the installation in Node mode, loads `resources/server/dist/index.js` and calls `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost`; that these two exports, their inputs and results, the `resources/server` location and the `app.asar/package.json` version are kept stable across versions, grow only by optional fields, and break only through a new major devkit version with a raised minimum AutoByteus version; links to DESIGN.md rule 9 and the guide; the package format is not part of the exception | Durable runtime knowledge the design spec held only in the ticket (R2, REQ-013) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The engine entry is a frozen boundary | A published devkit runs whatever AutoByteus the developer has; changing the two exports or the installation's layout silently breaks developers' tooling | `design-spec.md` (R2), `requirements-doc.md` (REQ-013, DEC-007) | `DESIGN.md` rule 9 (written by the ticket), `GLOSSARY.md` (ticket), `autobyteus-server-ts/docs/modules/applications.md` (delivery) |
| Stop triggers derive from the requirement | A stop rule must cover terminal close (SIGHUP) and survive a failed terminal write | `code-review-report.md` (CR-003), `solution-revision-record.md` (SR-006) | `DESIGN.md` design case (written by the ticket) |
| An outside-the-repository path is proven from an empty folder with the tools users have | pnpm 11 and later fail an install with ignored build scripts; `verify-packed-packages.mjs` runs the starter on pnpm 10, 11 and the latest; hand proofs use an empty `COREPACK_HOME` | `api-e2e-execution-coverage-report.md` (API-10, API-M1), `code-review-report.md` (CR-005, CR-006) | `TESTING.md` rule 13 (written by the ticket, renumbered by delivery) |
| How the SDK packages are versioned and published | One shared version, the minimum AutoByteus version computed from `v*` release tags, tag `application-sdk-v*`, credential only in the `npm-publish` environment | `design-spec.md`, `implementation-handoff.md` | `RELEASE.md` "Application SDK packages (npm)" (written by the ticket) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The devkit's in-process import of `autobyteus-server-ts` for `validate`, `dev` and `start` (and the server as a devkit dependency) | The devkit's engine controller and runner: the installation's engine in a separate process | `docs/custom-application-development.md` ("Choose the AutoByteus installation"), `autobyteus-server-ts/docs/modules/applications.md` |
| The server check inside `pack` (`package-assembler.ts`) | `validate` runs the engine's standalone check; `pack` and `validate --target package` need no installation | `docs/custom-application-development.md` |
| The sentence "Publishing/release automation for those packages may still be handled separately" | The npm publication process and the installation paths | `docs/custom-application-development.md`, `RELEASE.md` |
| The starter template file `.gitignore` | `gitignore` in the template, written as `.gitignore` by `create` (npm never packs a `.gitignore`) | `docs/custom-application-development.md`, devkit README |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: three documents were updated.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification judgement, ticket documents, commit, push, finalization
- Notes: docs were edited only after the base was integrated and the rerun plan passed. No problem outside this ticket was found in the long-lived docs, so delivery adds no row to `follow-ups.md`; `FU-001` to `FU-005` stand as the ticket's earlier roles recorded them (all `Urgent: No`, none sent yet).

## Blocked Or Escalated Follow-Up (Use Only If Docs Sync Cannot Complete)

Not applicable.

## DR-003 note

No long-lived document changed in `DR-003`. The release preparation of `DR-002` (the compatibility row `0.1.0` in `docs/custom-application-development.md`, one sentence of `RELEASE.md`) is merged. Because the first tag's publish failed, the row will be replaced by the row of the next version (`0.1.1`) when it is released; `RELEASE.md` ("Application SDK packages (npm)") stays correct as written. The check that catches the failure's class goes into the stage that can reproduce it, as the guide's triage rule says; `API/E2E` decides where.

## DR-004 note

- `docs/custom-application-development.md`: the compatibility row is `0.1.1` (it replaced `0.1.0`, which was never released); one sentence in "Create a starter" says that pnpm 11 and later hold back a version younger than a day (`minimumReleaseAge`) and add the four SDK versions to `minimumReleaseAgeExclude` in the starter's `pnpm-workspace.yaml` on the first install (observed on pnpm 11.29.0 and 12.26.0, not on 10.28.2).
- `RELEASE.md`, "Application SDK packages (npm)", step 5: the registry can lag behind the `publish` job (up to six minutes for one package at the first publish); npm puts a `0.0.0-stage` placeholder into each new package; compare the registry's `dist.integrity` with the `verify` job's uploaded tarballs. Rules, not the story of the release.
- `TESTING.md` rule 14 (run a release step with the tool it calls) came from API/E2E's fix of `DR-003`'s failure; delivery read it, and its numbering (1 to 14) stays unique after the base merges.
- `DESIGN.md`, `GLOSSARY.md`, `README.md`: no change in this round.
