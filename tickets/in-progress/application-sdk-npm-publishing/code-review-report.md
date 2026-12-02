# Code Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: round 4 (`CRR-004`), a targeted delta review of IR-003, which fixes CR-005 and CR-006 from the round-3 failure-origin review. Earlier reports are in git:
- round 1 (`CRR-001`, Fail): commit `feb098e3c2`;
- round 2 (`CRR-002`, Pass): commit `e994f45b01`;
- round 3 (`CRR-003`, failure origin confirmed): commit `f10291d2b6`.

Every section this delta does not touch carries the round-2 evidence forward unchanged.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-001, AC-002, AC-010 for this round)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (unchanged this round)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-006; no new revision: both findings are implementation-owned)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006 (starter template, `verify-packed-packages.mjs`, docs)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001..FU-004), `api-e2e-execution-coverage-report.md` (API-REV-001: API-10, API-10b, API-20)
- Relevant Solution Revision IDs: `SR-006`
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-004 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-004`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003, Checks Run IMP-26..IMP-31)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-003`
- Relevant API/E2E Revision IDs: `API-REV-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: `4`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence: the code delta is `git show 469f029b11`, nine files. `ddcae88267` holds only ticket documents and evidence.
  - Source: `template-materializer.ts` (+7/-3); `templates/basic/` (rename `.gitignore` → `gitignore`, new `pnpm-workspace.yaml`, two README lines).
  - Tests and scripts: `application-devkit.test.mjs` (two tests); `verify-packed-packages.mjs` (pnpm lines through corepack, starter file checks, tarball entries).
  - Docs: `RELEASE.md`, the devkit README, `docs/custom-application-development.md`.
  - Everything stays within CR-005/CR-006 and the docs observations that CRR-003 folded into CR-005. The engine and its stop rule are untouched. So are R1..R4, the release script and the workflow.
- Trigger: implementation rework IR-003 for CRR-003
- Prior Review Round Reviewed: round 3, `CRR-003` (commit `f10291d2b6`)
- Latest Authoritative Round: 4

## Routing Classification Review

- Task size: `Large`; Architectural risk: `High`; route `Implementation Review`; independent source review required: `Yes`. The delta changes neither.

## Review Scope

- Changed implementation and behavior reviewed:
  - CR-005: the starter's esbuild build approval; verify-packed's pnpm lines.
  - CR-006: the `.gitignore` survives packing.
  - The `--no-open` and `GH_TOKEN` docs.
- Files / areas reviewed: those in Review Scope Evidence, plus:
  - the workflow's `verify` job (Node 22 with corepack, `pnpm/action-setup`);
  - the repository `pnpm-workspace.yaml` (the template is not one of its packages);
  - the template `package.json` (no `packageManager` or `pnpm` field).
- Explicit exclusions: the engine, stop rule, release script and workflow are unchanged since round 2, and their evidence stands.
- Checks reused: IMP-26..IMP-31 all ran on `469f029b11`, and no code changed after them (`ddcae88267` is ticket files only). I reran nothing.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: `Yes`
- Design-spec behavior map verified against the implementation: `Yes` (`create` from the packed devkit → materializer → starter files → `pnpm install` / `build` / `validate`)
- Design review report and round confirmed: ARCH-REV-004 Pass on SR-006
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none. The fixes make the existing AC-001/AC-002 true on pnpm 11+. They also make the published starter carry the `.gitignore` the design already intended.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| BEH-001, BEH-002 (starter from the packed devkit) | Confirmed | `pnpm dlx … create` → the materializer copies `templates/basic` and renames `gitignore` → `.gitignore` (map `TEMPLATE_FILE_NAMES`, files only, directory path kept) → the starter has `.gitignore` and `pnpm-workspace.yaml` (`packages: ["."]`, `allowBuilds: esbuild: true`) → `pnpm install` passes on 10.28.2, 11.29.0 and 12.25.1 (IMP-27, IMP-31) | — |
| AC-010 (docs read literally) | Confirmed in source | The devkit README, the docs and the starter README state `pnpm dev --no-open` (npm: `npm run dev -- --no-open`) for a machine without Chrome or Edge. The CI recipe shows `env: GH_TOKEN: ${{ github.token }}` | Rerunning API-20 is API/E2E's |
| Other behaviors | Confirmed (round 2, unchanged code) | — | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

SCN-001a and SCN-001b (CRR-003) are the scenarios this round reviews.

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001a | AC-001, CR-005 | User | Developer on pnpm 11 or later | Create and install a starter from the published devkit | `pnpm dlx --package @autobyteus/application-devkit autobyteus-app create …`, then `pnpm install` | Normal | the starter's own `pnpm-workspace.yaml` approves esbuild; pnpm 11+ read only that file (not `package.json#pnpm`) | install, build and `pnpm add` pass on 10.28.2/11.29.0/12.25.1 | IMP-27, IMP-31; M1 (IMP-28) fails without `allowBuilds` | Supported Normal Scenario | Use |
| SCN-001b | AC-001, CR-006 | User | Developer | Commit a starter made from the published devkit | `create`, then `git add .` | Normal | the tarball carries `templates/basic/gitignore`; `create` writes `.gitignore` | `node_modules/`, `dist/`, `.autobyteus/` are ignored | IMP-26 test; IMP-27 tarball listing; M2/M3 (IMP-28) | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-20 | verify-packed puts `allowBuilds: esbuild: true` in its own tools folder, so it never checks whether `pnpm dlx create` passes on pnpm 11+ | SCN-001a | `pnpm dlx … create` on pnpm 11+ | if dlx refused esbuild, the user's first command would fail while verify passes | API-20 (API-REV-001) ran the literal `pnpm dlx … create` on the current pnpm: `create` succeeded and only `pnpm install` failed. The script comment records the reason | Reject | — | The real trigger, observed independently, does not fail. API/E2E's registry rerun (API-10) runs `dlx` literally again |
| C-21 | The `latest` pnpm leg tracks upstream, so a future pnpm can fail `verify` with no change here | AC-009, AC-001 | a new pnpm major | `verify` fails before publishing | handoff risk note; `--installed-pnpm-only` exists for runs without network | Reject | — | Intended: a starter that breaks on the newest pnpm should block a release. The failure is loud and names the pnpm version |
| C-22 | `addPnpmOverride` appends an `overrides:` block to the starter's `pnpm-workspace.yaml` with no merge for a duplicate key | verify-packed contract | — | only a starter that already has `overrides` would get a duplicate key | the template has none; this is verify-only scaffolding | Reject | — | Contrived for this template |
| C-23 | The nested `templates/basic/pnpm-workspace.yaml` could change how the repository workspace resolves | repository workspace | `pnpm install` at the root | the root `pnpm-workspace.yaml` does not list the template, and pnpm walks up from cwd, not down | root `pnpm-workspace.yaml`; IMP-29 20/20; IMP-26 72/72 in the repository | Reject | — | No path reaches it |
| C-24 | Corepack on the GitHub runner: `verify` now downloads pnpm 11 and the latest through corepack | AC-009 | the tag or PR `verify` run | Node 22 ships corepack. `COREPACK_ENABLE_DOWNLOAD_PROMPT=0` and `COREPACK_ENABLE_AUTO_PIN=0` are set. A missing corepack fails loudly with the `--installed-pnpm-only` hint | workflow l.47-54; script l.180-195 | Reject (residual) | — | Correct in source. The GitHub `verify` run that API/E2E plans confirms it on the real runner |
| C-25 | `isTextTemplateFile` treats the extensionless `gitignore` as text (token replacement) | materializer | `create` | its contents have no tokens and stay unchanged | the IMP-26 test reads the three entries | Reject | — | Harmless |
| C-26 | pnpm 9 (no `allowBuilds`) | AC-001 | `pnpm install` on pnpm 9 | the file has `packages`, so pnpm 9 accepts it; pnpm 9 does not fail on an unapproved build | IMP-31 (pnpm 9 rejects only a file without `packages`) | Reject | — | Handled by `packages: ["."]` |

## Structural / Design Checks

Rows the delta does not touch carry the round-2 result (`Pass`) forward.

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | The starter template stays owned by `templates/basic`. The materializer does the one rename that the packaging rule forces | — |
| Ownership boundary preservation and clarity | Pass | The approval lives in the user's project file, the only file pnpm 11+ read. The verify script checks it and does not supply it for the starter (the tools folder stands for `dlx`, C-20) | — |
| Existing capability/subsystem reuse check | Pass | The rename is added to the existing materializer walk through one map. No second copy step | — |
| Interface/API boundary clarity | Pass | `packageManager` is now one object (`name`, `label`, `command`, `prefix`, `version`) that every install step uses | — |
| Naming quality | Pass | `TEMPLATE_FILE_NAMES`, `NEWER_PNPM_SPECS`, `checkStarterFiles` and `resolvePnpmRuns` say what they do. Comments give the npm/pnpm packing reason | — |
| No unjustified duplication | Pass | The tarball entry list and the starter checks each live in one place | — |
| Patch-on-patch complexity control | Pass | The fixes are in the owning places. The old `.gitignore` branches, dead after the rename, are removed | — |
| Dead code removed in the touched files | Pass | — | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Two devkit tests: `.gitignore` with three entries and no stray `gitignore`; `pnpm-workspace.yaml` with `allowBuilds` and `packages`. verify-packed asserts the tarball entries and the starter files on npm and three pnpm lines. M1..M3 each fail their check, and M1c shows the IR-002 script missed CR-005 (IMP-28) | — |
| API/E2E readiness for the next workflow stage | Pass | The handoff lists the registry reruns of API-10/10b/20 and the GitHub `verify` run | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Before (raw) | After (raw) | `>500` | `>220` Delta Check | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `devkit/src/template/template-materializer.ts` | 133 | 137 | Pass | Pass | Pass | Pass | OK | — |
| `scripts/application-sdk/verify-packed-packages.mjs` (release tooling) | 263 | 343 | Pass | Assessed: one concern (prove the packed packages install and work). The growth is the pnpm-line matrix and the starter file checks | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path is added. The template file is renamed, not duplicated.

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this delta:
  - `--no-open` for a machine without Chrome or Edge, in the devkit README, the docs and the starter README;
  - `GH_TOKEN: ${{ github.token }}` in the CI recipe;
  - why the starter keeps `pnpm-workspace.yaml`;
  - the RELEASE.md check list, which now names the three pnpm lines and the starter file checks.
- The Minimum-AutoByteus table cell remains a placeholder by design until the release.

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| pnpm 11+ fail `pnpm install` on an unapproved build script and ignore `package.json#pnpm` | Confirmed; now handled | API-10b probe; IMP-31; M1a `ERR_PNPM_IGNORED_BUILDS` without `allowBuilds` |
| npm and pnpm never pack a `.gitignore` | Confirmed; now handled | M3: with the file named `.gitignore`, the tarball has no `templates/basic/gitignore` |

## Review Scorecard (Mandatory)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | The `create` → materializer → starter → install spine keeps its shape. The one rename sits where files are written | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | The build approval is the user project's file. The tooling checks it rather than providing it | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | The `packageManager` object makes the install steps uniform | `exited` never settles on a requested stop (documented, unchanged) | — |
| 4 | Separation of Concerns and File Placement | 9.4 | verify-packed is still one concern, at 343 lines | — | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.5 | R1..R4 untouched. One rename map | — | — |
| 6 | Naming Quality and Local Readability | 9.5 | Names and comments carry the packing and pnpm reasons | — | — |
| 7 | API/E2E Readiness | 9.4 | 72/72 devkit tests. verify-packed passes on npm and pnpm 10.28.2/11.29.0/12.25.1. A mutation proves each new check | The registry runs and the GitHub runner's corepack are still to run (API/E2E, planned) | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | The starter installs, builds and validates on npm and the three pnpm lines, with `.gitignore` present | FU-003 (unchanged) | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | Rename, no shim | — | — |
| 10 | Cleanup Completeness | 9.5 | Dead `.gitignore` branches removed. Mutations restored (the IMP-28 diff is empty) | — | — |

## Findings

None open:
- CR-005 is resolved. The starter's `pnpm-workspace.yaml` approves esbuild, and verify-packed covers pnpm 11 and the latest through corepack (IMP-27, IMP-31). M1 fails the current script on every line; M1c passes the IR-002 script, which was the gap.
- CR-006 is resolved. The template stores `gitignore`, `create` writes `.gitignore`, and both the tarball and the starter are asserted (IMP-26, IMP-27). M2 and M3 each fail a check.
- The docs observations (folded into CR-005) are resolved: `--no-open` and `GH_TOKEN` are documented.

## Follow-ups

- Follow-ups this review added: None. FU-003 and FU-004 stand as recorded.

## Classification

- N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then an informational note to `/implementation_engineer`.

## Residual Risks

- Still to run: the registry reruns of API-10, API-10b and API-20, and the AC-009 GitHub `verify` run, which also exercises the runner's corepack downloads (C-24).
- The `latest` pnpm leg can fail `verify` on a future pnpm (C-21; intended).
- pnpm 11+ add `minimumReleaseAgeExclude` entries to the starter's workspace file when installing newly published `@autobyteus` packages. This is harmless (handoff).
- Unchanged from round 2:
  - DEC-006;
  - FU-003;
  - the pseudo-terminal tests need python3/bash;
  - API-23 (live Codex on terminal close);
  - the publish job and AC-011.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.49 average; every category ≥ 9.4
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: CR-005 and CR-006 are resolved in the starter template and the materializer. verify-packed now catches both on every pnpm line it runs, and the mutations prove it.
