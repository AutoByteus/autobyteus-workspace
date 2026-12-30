# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Upstream documents reviewed: [requirements-doc.md](requirements-doc.md) (SR-004), [investigation-notes.md](investigation-notes.md), [solution-revision-record.md](solution-revision-record.md), [design-spec.md](design-spec.md) (SR-003), [design-review-report.md](design-review-report.md) and [architecture-review-revision-record.md](architecture-review-revision-record.md), [implementation-handoff.md](implementation-handoff.md), [implementation-revision-record.md](implementation-revision-record.md), [follow-ups.md](follow-ups.md)
- Supplements: `evidence/IMP-*.txt`, both IMP-06 screenshots, the prototype script
- Project rules: `DESIGN.md` (rule 9, contracts C1 to C4), `TESTING.md`, `RELEASE.md`
- Relevant revision IDs: SR-001 to SR-004; ARCH-REV-001, ARCH-REV-002; IR-001; API-REV and DR: `N/A`
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md), current `CRR-001`
- Current Review Round: 1; prior round: none; latest authoritative round: 1
- Review Scope: `Full Review`
- Trigger: IR-001, handoff of the Implementation Engineer
- Reviewed state: `a329ea20b0`; base `e34ade4fb5`, equal to `origin/personal` after a fetch on 2026-12-30, so there is nothing to merge

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `Implementation Review`: confirmed. It changes which nodes accept a release, and the release workflow
- Independent source review required: `Yes`. Correction required: none

## Review Scope

- Changed: the two levels in `system-level.json`; `describe-server-package.mjs`, `check-system-level.mjs`, the new `check-package-on-needed-level.mjs`; the package job of `release-server-docker.yml`; `windowsServerManager.ts`, `serverStatus.ts`, `WindowsSetup.vue`, two message catalogs; four test files; five documents
- Also read on the path: `Dockerfile.monorepo:62-69,168-173`, the starter (`system-facts`, `package-verifier`, `update-status`, `cli`), `nodeUpdateClient.ts`, `serverStatusManager.ts`, `serverStore.ts`, the Desktop Release's wait for the packages
- Excluded: UC-008 (delivery), and everything that needs a built image or Windows

## Use Cases And Behavior Basis

- Behavior-basis status: `Confirmed`. The design's use cases and paths match the code; ARCH-REV-002 is confirmed. No new behavior, no ambiguity.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001, UC-004 | Confirmed | `Dockerfile.monorepo:65-69` calls `describe-server-package.mjs package-json`, which now writes `serverPackage.needsLevel` (3) as `systemLevel`; the description is copied from that file, then signed. An installed starter's `misfitReason` compares 3 <= 3. The starter is unchanged (empty diff) |
| UC-002 | Confirmed | No change to data, migrations or agent runtime code |
| UC-003 | Confirmed | Refused at once: `response.code`; refused later: `update.code`. Both go through `updateFailed` -> `ServerStatusManager` (sent with `ready`) -> `serverStore.updateFailure` -> `updateReason`, which is the text and the details. The starter's message goes to the log only |
| UC-005 | Confirmed | `check-system-level.mjs` before the build; then extract -> run on 1.5.16 -> archive, describe, sign. The step has no `if`, so a build-only run has it too. A failure ends the job before the step that holds the signing key |
| UC-006 | Confirmed | `/opt/autobyteus/system-level` still comes from `level` (4); 3 <= 4. The hash and the base digests are unchanged |
| UC-007 | Confirmed | Another code, or none, shows `update.message` as before |
| UC-008 | Confirmed as scope | Delivery's work after validation and merge; no code |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Trigger -> Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, UC-004 | System | App start or a node's update -> the package fits a level 3 node | P-01, P-02, IMP-01, IMP-03 | Supported Normal Scenario | Use |
| S-2 | UC-005 | Operational | A release tag or a build-only run -> the package is run before it is signed | Workflow job, AC-008 | Supported Normal Scenario | Use |
| S-3 | UC-003 | User | A refused update on Windows -> plain words, Continue | REQ-004 | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Reality Check | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 | Republishing an older tag from `personal` (`RELEASE.md`, Recovery) checks out that tag's scripts, which lack the new one; the job would fail in the new step | S-2 | Somebody would have to republish a finished release from before this change. All its packages are there already; nobody has a reason | `release-server-docker.yml`, `ref: release_ref` | `Reject` | Fails loudly, before anything is signed. ARCH-REV-002 already ruled on it, and nothing new speaks against that ruling |
| C-2 | The package job now downloads a second image of about 2.3 GB | S-2 | Every release | The 30 GB rule of the job; both images share the base layers | `Reject` | No sign of a shortage. The branch run shows the figure |
| C-3 | `TESTING.md:686-693,729-733` still describes the helper that overrides the level | Contract | A tester on a level 3 image does not need it any more | FU-002 | `Reject` | Its condition ("requires a higher level than the base provides") stays true, and it does no harm. Already FU-002 |
| C-4 | The other starter message with a Docker command, `NO_PACKAGES_VOLUME`, has no Windows text | S-3 | Can't occur on Windows: the start script mounts that folder | ARCH-REV-002, walk of UC-003 | `Reject` | Not reachable |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each changed path | 1 | Pass | Table above |
| Approved supplements | 1 | N/A | None; both sentences equal the requirements' text |
| Data contract followed | 2 | Pass | `needsLevel`, `checkedOn`, `code?`: writer and readers as designed. A missing `serverPackage` is an error, never a fallback to `level`. C3 keeps name and meaning |
| Persisted-data decision | 2 | Pass | `Not Affected`; nothing stored changes |
| Reusable structures; tightness | 2 | Pass | One field became two facts, each with one meaning |
| Spines preserved | 3 | Pass | DS-001 to DS-003 in the design's order |
| Off-spine concerns | 3 | Pass | Log and container clean-up stay off the main line |
| Design health assessment | 4 | Pass | `Shared Structure Looseness`, kept by the code |
| Ownership; no second owner | 4 | Pass | The run check asks the image's own starter whether the package fits; it only compares the declared level with the file. The Windows maximum is one constant |
| Reuse, coordination, duplication, empty indirection | 4 | Pass | No wrapper added; no existing script starts a package on an older image |
| Authoritative Boundary Rule | 4 | Pass | The check uses C2 (`cli.mjs status`) and `/rest/health`, no starter module. Electron gives the code, the window the words |
| Dependency graph | 5 | Pass | IMP-09 `check:module-cycles --ticket`: same edges, 0 new pairs. The new script imports Node built-ins only |
| Visible dependencies | 5 | Pass | No lookup, no fallback |
| Interface clarity | 6 | Pass | `--package-dir`, optional `--system-level`; `code?` is absent when the starter gave none |
| Separation, placement, layout | 7 | Pass | One check needs no Docker, the other does; both in `scripts/server-package/` |
| Naming | 8 | Pass | `needsLevel` / `level`; GLOSSARY says the same |
| Patch on patch | 9 | Pass | None |
| Test scenarios and assertions | 11 | Pass | The real workflow step runs with a fake `docker`: healthy, wrong level, refused, wrong version, failed download, never healthy, new PID, lost health, mislabelled package, clean-up. Both refusal times on Windows; both languages |
| Fixtures; stale tests | 11 | Pass | A moved clock instead of shorter limits in the script |
| Test plan: tests outside the picked groups | 11 | Pass | None; the four changed files are in `build-release` and `desktop-shell` |
| Folder and name of new tests | 11 | Pass | No new file |
| Catalog check | 11 | Pass | IMP-07: 3792 files, 81 groups, OK |
| Group Evaluation | 11 | Pass | Both changed groups answered; membership is the same |
| API/E2E readiness | 11 | Pass | Below |

**Run check, read line by line.** Level mismatch is refused before Docker. The container has its own random name, no port, no volume and a read-only package. The image must provide exactly 3. `needsNewImage` and a wrong version end the check at once. The second probe must give the same PID and health. Every end of the script removes the container with its anonymous volumes. IMP-03 shows the same on a real arm64 1.5.16 with the unchanged level.

**Checked by me:** `check-system-level.mjs` (provides 4, needs 3, hash unchanged); the 40 tests of `test_server_package_release` in one run at the current HEAD, which the handoff had only as two partial runs: 40 passed. Docker Hub gives the pinned digest for the tag 1.5.16, with amd64 and arm64, and `v1.5.16` has level 3 with the same base images. Other recorded checks were not run again.

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | Ownership, Placement | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `release-server-docker.yml` | 572 | 571 | Already over, not grown (FU-003) | Pass | Pass | - |
| `check-package-on-needed-level.mjs` | - | 92 | Pass | Pass | Pass | - |
| `check-system-level.mjs` | 51 | 68 | Pass | Pass | Pass | - |
| `describe-server-package.mjs` | 129 | 131 | Pass | Pass | Pass | - |
| `windowsServerManager.ts` | 240 | 244 | Pass | Pass | Pass | - |
| `WindowsSetup.vue` | 98 | 101 | Pass | Pass | Pass | - |
| `serverStatus.ts`, two message catalogs | one line each | | Pass | Pass | Pass | - |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No fallback to `level`, no special case for published level 4 packages |
| No old behavior retained | Pass | The writer no longer reads `level` |
| Dead code removed in the touched files | Pass | None found |

Items requiring removal: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change: Docker README (three sections), GLOSSARY, RELEASE, Windows packaging, design case 98. All say the same, and AR-004 is resolved: RELEASE.md separates a package that did not run from an image that could not be downloaded, and names the other architecture. No text is left that says a level 3 node must be recreated for the server.
- For delivery: case 98 is the next free number today; check it again at the merge.

## Additional Material Premise Validation

- MP-001 (arm64 package on an x64 runner): `No Longer Relevant`. The matrix gives each leg its own architecture (`ubuntu-latest`, `ubuntu-24.04-arm`), as the `build` job does.
- New or reclassified premises: None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 10 | - |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: 10. Pass bar 9.2 in every category: met. The score covers the source; what was not run yet is under Residual Risks.

## Findings

None

## Follow-ups

- Follow-ups this review added: None. FU-001 to FU-003 stand.

## Classification

`N/A`, passed

## Recommended Recipient

`/api_e2e_engineer`; then a short notice to `/implementation_engineer`

## Residual Risks

- **x64 has not run yet.** Only arm64 was started on 1.5.16, with a published package and not one from this branch. The branch's build-only run is the first proof of both (AC-001, AC-008). Look there also at the free disk space line of the package job.
- **No signed update has run with this branch's package** (AC-002 to AC-004).
- **A tool that the server calls only later** is not seen by a start check. The design accepts it and the README has the rule.
- **The images are tagged before the package is checked**, as for every failure of this job. RELEASE.md says so.
- The implementation commits carry the computer's own address as author. Delivery has to look at that before the push.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`, round 1
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Recommended Recipient: `/api_e2e_engineer`
- Notes: SR-004 (UC-008, REQ-009, REQ-010, AC-010, AC-011) goes on to API/E2E and delivery unchanged. Until the beta is out, the user's own `AutoByteus` Linux and `D:\AutoByteus` are not touched.
