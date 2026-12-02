# Code Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: round 3 (`CRR-003`), the **API/E2E failure-origin review** of API-REV-001. The last implementation-review result (`CRR-002`, Pass, full scorecard) is the report at commit `e994f45b01`. Its structural checks and scorecard stand, except where this round says otherwise. As this entry point requires, this round repeats neither the source audit nor the scorecard.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-001, REQ-010; AC-001, AC-010; BEH-002 preserved "Starter layout and files")
- Investigation Notes / Solution Revision Record: unchanged since CRR-002 (SR-006)
- Design Spec Reviewed As Context: `design-spec.md` SR-006 (Ownership Map: packed-package check "installs them in an empty temp folder, creates a starter"; file mapping for `templates/basic`, docs)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-002; IMP-05/IMP-15 ran `verify-packed` with the repository's pnpm 10.28.2)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: `3`
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E result `API-REV-001` (Fail), commit `00891adc10` (code `9214f64a94`)
- Prior Review Round Reviewed: round 2, `CRR-002` (Pass)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`; `TESTING.md` at `dad90d19e6` (rule 12: outside-repository install paths are proven with the package managers users have, pnpm 11+ included)
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: `API-REV-001`
- Failing Scenario IDs: API-10 (AC-001), API-20 (AC-010)
- Exact Failing Commands / Execution Mode: in an empty folder, `autobyteus-app create my-app --id my-app --name "My App"` with the packed devkit, or `pnpm dlx --package @autobyteus/application-devkit autobyteus-app create …` as the devkit README and the docs write it; then `pnpm install` on pnpm 11.29.0 and 12.25.1 (12.25.1 is corepack's default today)
- Failure Evidence Paths: `evidence/API-10-starter-from-packed-packages-npm-and-pnpm.log`, `evidence/API-10b-pnpm-install-version-matrix.log`, `evidence/API-20-docs-walkthrough.log`

## Routing Classification Review

- Task size `Large`, architectural risk `High` (unchanged); selected route `API/E2E Failure-Origin Review`; classification confirmed.

## Review Scope

- Failure-origin scope: the starter that `create` writes from the **packed** devkit, and its first install, as AC-001 and AC-010 run it. Read: `templates/basic/*`, `src/template/template-materializer.ts`, `scripts/application-sdk/verify-packed-packages.mjs`, the devkit `package.json` (esbuild dependency), the docs install lines, and the API-10, API-10b and API-20 evidence.
- Explicit exclusions: every passed case (API-01..API-22, other than API-10/API-20) stands. No general test-suite review.

## Upstream Behavior And Production-Path Basis Confirmation

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| BEH-001, BEH-002 (AC-001, AC-010) | `Contradicted` for pnpm 11+ | `create` copies `templates/basic` from the installed devkit. The starter's dev dependency `@autobyteus/application-devkit` depends on `esbuild` (`^0.27.3`), which has an install script. pnpm 10 skips unapproved build scripts with a warning (exit 0); pnpm 11 and 12 fail the install (`ERR_PNPM_IGNORED_BUILDS`, exit 1) | API-10b matrix: no setting gives 10.28.2 exit 0, 11.29.0 exit 1, 12.25.1 exit 1. A `pnpm.onlyBuiltDependencies` field gives exit 1 on 11 and 12 ("The pnpm field in package.json is no longer read"). A starter `pnpm-workspace.yaml` with `allowBuilds` for esbuild gives exit 0 on 10.28.2, 11.29.0 and 12.25.1, and `pnpm build` passes |
| BEH-002 preserved "Starter layout and files" | `Contradicted` (found in this review) | The template's `.gitignore` (`node_modules/`, `dist/`, `.autobyteus/`) is in `templates/basic` and the materializer handles it (`template-materializer.ts` l.38-39), but packing drops it | `npm pack --dry-run` and `pnpm pack` of the devkit at `9214f64a94` list every `templates/basic` file except `.gitignore`. npm and pnpm never include a file named `.gitignore` in a package. A starter created from the published devkit has no `.gitignore` |

The failing scenarios represent approved behavior: AC-001 names `pnpm install`, and AC-010 follows the docs, which say `pnpm install`. Package-manager majors that users have today are a supported condition (TESTING.md rule 12; corepack picks pnpm 12 by default).

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal | Entry | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001a | REQ-001, AC-001, AC-010 | User | Application developer | Start a project outside the repository with pnpm | `pnpm dlx … autobyteus-app create`, then `pnpm install` with the pnpm their machine resolves (11/12 by default today) | Normal | create → starter `package.json` → pnpm resolves devkit → esbuild install script unapproved → pnpm 11+ fails | install fails with exit 1 | API-10, API-10b, API-20 | Supported Normal Scenario | Use |
| SCN-001b | REQ-001, BEH-002 | User | Application developer | Commit the new project | `create` from the published devkit, then `git init && git add .` | Normal | no `.gitignore` → `node_modules/`, `dist/` and `.autobyteus/` (standalone data: database, vault, logs) are staged | build output, dependencies and local application data end up in the developer's repository | pack listings above; template `.gitignore` content | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-20 | The starter has no pnpm build approval for esbuild, so `pnpm install` fails on pnpm 11+ | SCN-001a | `pnpm install` | install exit 1 | API-10b | Promote | This ticket (the outside-repository install path is new in this ticket) | CR-005 |
| C-21 | `verify-packed` and the workflow prove the pnpm leg only with the repository's pnpm 10.28.2 | SCN-001a | — | the regression passes CI | `verify-packed-packages.mjs` l.241-243 runs `pnpm` from PATH; workflow `pnpm/action-setup` 10.28.2; API-19 log "pnpm 10.28.2 (12.25.1 is available)" | Promote | This ticket | Part of CR-005 (the check is implementation's script, design Ownership Map) |
| C-22 | The packed devkit drops `templates/basic/.gitignore` | SCN-001b | `create` from the published devkit | no `.gitignore` in the starter | pack listings | Promote | This ticket (BEH-002 preserved; the published-devkit path is new here) | CR-006 |
| C-23 | Literal `pnpm dev` without a controllable Chrome/Edge ends with exit 1 after the host is ready; the message names `--no-open`, the docs do not | AC-010 (not failed by it) | `pnpm dev` on a machine without such a browser | exit 1 after ready (the existing browser-session behavior) | API-20 literal-dev log | Promote (docs only) | This ticket (REQ-010 docs written here) | Fold into the CR-005 round: the docs say when to use `--no-open` |
| C-24 | The CI recipe's `gh release download` needs `GH_TOKEN` in GitHub Actions, and the docs do not say so | AC-010 (not failed by it) | following the CI recipe in Actions | `gh` refuses without a token | API-20 observation | Promote (docs only) | This ticket | Fold into the same round |
| C-25 | `dev --host studio` → HTTP 401 without the node's credential | AC-006 | — | same at the base | API-17, FU-004 | Reject (for this ticket) | Follow-up (FU-004, already recorded by API/E2E) | Pre-existing, unrelated to this change |

## Findings

### CR-005 — A starter created outside the repository does not install with pnpm 11 or 12 (Local Fix, implementation)

- Approved behavior: AC-001 ("`npm install` and `pnpm install` succeed"), AC-010 (the docs' `pnpm install`), REQ-001.
- Where: `autobyteus-application-devkit/templates/basic/` (no pnpm build approval for `esbuild`, the devkit's dependency with an install script); `scripts/application-sdk/verify-packed-packages.mjs` (its pnpm leg uses whatever pnpm is on PATH: 10.28.2 locally and in the workflow).
- Failure origin: `Implementation defect` (packaging of the outside-repository starter), together with a check that missed it because it covers only the repository's pnpm major. This was not reasonably detectable in source review: pnpm 11 turned a warning into an install failure, and the recorded checks (IMP-05, IMP-15) ran pnpm 10.28.2, where it is a warning. A review round could have asked which package-manager majors the install path must work with. TESTING.md rule 12 now says it.
- Required action (the remedy is the owner's choice; API-10b measured one that works on 10, 11 and 12):
  1. Give the starter a build approval for `esbuild` that pnpm 10, 11 and 12 all read. API-10b measured a starter `pnpm-workspace.yaml` with `allowBuilds` for esbuild as working on all three. `pnpm.onlyBuiltDependencies` in `package.json` does not work on 11+.
  2. Make `verify-packed-packages.mjs` install the starter with the current pnpm major(s) as well as the repository's (for example through `corepack pnpm@<major>`, or `npx pnpm@<major>`), so the workflow's `verify` job proves it.
  3. Docs (C-23, C-24): in `docs/custom-application-development.md` and the devkit README, say when to use `dev --no-open` (no Chrome or Edge to drive), and say that the CI recipe's `gh release download` needs `GH_TOKEN` in GitHub Actions.
- After the fix: source review of the delta, then API/E2E reruns API-10, API-10b and API-20.

### CR-006 — The published devkit's starter has no `.gitignore` (Local Fix, implementation; earlier review gap)

- Approved behavior: BEH-002 preserved column "Starter layout and files"; REQ-001 (the starter from the published devkit).
- Where: `autobyteus-application-devkit/templates/basic/.gitignore` (`node_modules/`, `dist/`, `.autobyteus/`). npm and pnpm never pack a file named `.gitignore`. Evidence: `npm pack --dry-run` and `pnpm pack` at `9214f64a94` list the other 13 template files and not this one.
- Consequence: a developer who creates a project with the published devkit and commits it stages `node_modules/`, `dist/` and `.autobyteus/`. The last holds the standalone data: database, vault and logs.
- Failure origin: `Earlier review gap` (CRR-001/CRR-002). Packing drops `.gitignore`, which is well known and visible from the template folder and the packed-file check. I did not check what `create` writes from the *packed* devkit. API-10 did not catch it because it lists files without dotfiles.
- Required action: ship the ignore rules in a form that survives packing. The common pattern is to store it as `gitignore` and have the materializer write `.gitignore`. Then assert in `verify-packed-packages.mjs` that the starter created from the tarball contains `.gitignore` with these three entries.

## Follow-ups

- Follow-ups this review added: None. FU-004 (Studio 401 without the node credential, pre-existing) was added by API/E2E; I agree it is out of this ticket.

## Classification

- CR-005: `Local Fix`, owner implementation (implementation defect: starter packaging and its packed-package check).
- CR-006: `Local Fix`, owner implementation (packaging defect; earlier review gap).
- No `Design Impact` or `Requirement Gap`. The design already requires the packed-package check to install with pnpm and to create a starter; these fixes make that hold for the pnpm users have, and for the files `create` writes.

## Recommended Recipient

- `/implementation_engineer` (rule: failure-origin review confirms an implementation defect). After the fix: targeted source review, then API/E2E reruns API-10, API-10b and API-20, and adds its durable check.

## Residual Risks

- Every other AC passed in API-REV-001 against the released v1.5.15-beta.7 and v1.5.14 engines.
- Still open as before: API-23 (terminal close with a live Codex run), macOS and Windows (DEC-006), the publish job and AC-011 (after the first publish).

## Latest Authoritative Result

- Review Decision: `Fail` (failure origin confirmed)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: N/A (failure-origin round; CRR-002 scorecard stands. CR-006 is a review gap in Runtime Correctness / Cleanup that the fix closes)
- Failure Origin: CR-005 implementation defect (not reasonably detectable in source review); CR-006 earlier review gap
- Recommended Recipient: `/implementation_engineer`
- Notes: one fix round in the starter template, `verify-packed-packages.mjs` and the docs covers CR-005 and CR-006.
