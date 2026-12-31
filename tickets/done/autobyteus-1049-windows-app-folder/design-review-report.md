# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-004, `Approved`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed: `evidence/control/control.ps1`
- Relevant Solution Revision IDs: SR-001, SR-003, SR-004. SR-002 was withdrawn before a result.
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-004, which answers F-001 and F-002
- Prior Review Round Reviewed: 1 (ARCH-REV-001, `Fail`)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree at d47f67adc0 (base f942368f1d, no newer commit on `origin/personal`); the templates of `app-builder-lib` 25.1.8 in `templates/nsis` (short paths below are relative to it). Read, not run: nothing was built or run on Windows in this review.

## Result In Short

**Pass.** F-001 and F-002 are resolved. One `Low` finding is open (F-003): a stale reference in the documents.

**Can an old uninstaller still run over the data?** I found no way in the design. The template starts an old uninstaller in one place only (`uninstallOldVersion`), and returns when `UninstallString` is empty in both keys (`include/installUtil.nsh:142-157`). The entry section empties it in the right hive before that:

| Copy and run | Hives the template asks | Entry section | Old uninstaller |
| --- | --- | --- | --- |
| Per user; update, by hand, silent | HKCU | HKCU | Doesn't run |
| All users; update without administrator rights | none, it restarts itself elevated first | does nothing | Doesn't run |
| All users; the elevated run, or an updater that is already administrator | HKLM, then HKCU | HKLM, then HKCU | Doesn't run |
| All users; by hand | none, refused in `customInit` | not reached | Doesn't run |
| Run again after an interruption, any step | as above | the value is already gone | Doesn't run |
| The value can't be deleted | none | stops with code 2 | Doesn't run |

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: it decides whether an old uninstaller runs over the user's data
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: program in `App`, data beside it; an old copy in `X:\AutoByteus` is updated as for a new user; nothing is moved (DEC-006)
- Relevant existing behavior and evidence confirmed: `installer.nsh`, the touched app files and the templates opened at the cited lines; IN-1 to IN-5 agree with `evidence/control/`
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code the design relies on: IT-1 to IT-11 are true.

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines / Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002, UC-011 | Changed / passing | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-006, UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-008, UC-009, UC-013 | Passing | Pass | Pass | Pass | Confirmed | None |
| UC-010 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-012 | Changed | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/control/` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the task posture | Pass | Bug Fix | None |
| Root cause explicit and evidence-backed | Pass | `Missing Invariant`; reproduced | None |
| Refactor decision explicit | Pass | "No beyond this" | None |
| Decision supported by the design | Pass | Owners exist | None |

## Data Contract Verdict

| Record / Message | Field meaning, writer, reader | Identity and lifecycle | Flows walked, with examples | Checked against real data | Followed without mappings | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `InstallLocation` | Pass | Pass | Pass | Pass | Pass | Pass |
| `WindowsDrive.folder` | Pass | Pass | Pass | N/A | Pass | Pass |
| `distribution().folder` | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| WSL disk and registration | Directly usable | Pass | Pass | N/A | Pass | Not named by any step |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Owner | Naming | One Owner Per Node, In Call Order | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass: the install-mode page is now on the spine | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `WslHost.distribution()` | Pass | Pass | Pass | Pass | Sharing reads the folder there, not the registry |
| `windowsDistribution` | Pass | Pass | Pass | Pass | Path passed in by the composition |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Folder rule, path comparison, elevation | Pass | Pass | N/A | Pass | Existing owners extended; `windowsPaths.within`, `same` reused |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Data folder before setup | `windowsDistribution.ts:16`, `wslHost.ts:89` | One owner | Pass | - |
| Data folder after setup | `wslHost.ts:76`, `windowsSharedFolders.ts:16`, `installer.nsh:107` | One fact | Pass | - |
| The name `App` | installer, `windowsDistribution.ts` | One contract, tested | Pass | - |
| "In danger" test | `customInit`, entry section | One macro | Pass | - |
| Proposed drive | `installDrive`, `preselect` | Separate | Pass | "Prefer the biggest drive" changes only `preselect` |

## Dependency Graph Verdict

Module graph: TypeScript's own import scan (`preProcessFile`) over `electron/` and `shared/`, tests excluded, carried from ARCH-REV-001; the code didn't change. One existing cycle, `electron/browser/{browser-session-profile,browser-tab-types,browser-view-factory}.ts`, outside this area and untouched. The design adds no edge.

The planned graph is explicit: `Pass`

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | No new import | N/A | Pass |
| Edge back against a spine | No | - | N/A | Pass |
| Lower module depending on a feature | No | - | N/A | Pass |
| Boundary bypass | No | - | N/A | Pass |
| Hidden dependency | No | Program folder is a required argument | N/A | Pass |
| Unused or missing edge | No | `composeWindowsServices.ts` already gives `host` to sharing | N/A | Pass |

Claim "No new import between files", checked with the same scan: `Pass`

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `windowsDistribution(profile, programFolder)` | Pass | Pass | Pass | Low | Pass |
| `installDrive`, `directory(letter)` | Pass | Pass | Pass | Low | Pass |
| `distribution()` | Pass | Pass | Pass | Low | Pass |
| `refusal(…, dataFolder)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`, no wrapper added.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership | Reuse Decision | Right Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Installer script; launch profile; `electron/windows` | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "Drop `\App`", "old layout" | Pass | Pass | Pass | Pass | Macros in the one installer file |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Variant Decision | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `WindowsDrive` | Pass | Pass | Pass | N/A | Pass | - |

Derived consumers listed with a decision for each: `Pass`. One meaning per domain word: `Pass`.

## File Responsibility Mapping And Placement Verdict

| File | Singular | Right Owner | Placement | Mixed-Layer Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| All files in the design's mapping | Pass | Pass | Pass | Low | Pass | No new file |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Three fixed `X:\AutoByteus` patterns | Pass | Pass | Pass | Pass | - |
| `windowsFirstStart.waitsForSpace` | Pass | N/A | Pass | Pass | Only its two definitions exist |

## Legacy / Backward-Compatibility Verdict

| Area | Retention? | Clean-Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Entry section and deletion of old files | Yes, approved (DEC-006) | Pass | Pass | Old copies exist on users' PCs |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| App, installer, docs | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Folder layout, contract | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. Walked again for SR-004:

| Walk | Result |
| --- | --- |
| By hand: new folder, old copy, copy in `App`, a folder typed as `…\App`, refused folder and back | Pass: `<install folder>\App` each time |
| Silent; update per user; update for all users | Pass |
| Per user, ended before, during and after the copy, then run again as update or by hand | Pass: still the old layout, new shortcuts, old files deleted |
| All users, the same, run again as update | Pass: `…\App` without `UninstallString` counts as the old layout |
| All users, the same, run by hand | Pass: "update from the app"; the old app still opens |
| A finished copy in `X:\AutoByteus\App` | Pass: it has an `UninstallString`, so it isn't taken for an unfinished one |
| All-users copy elsewhere, per-user copy in `X:\AutoByteus`; from the app and by hand | Pass |
| Busy old file; permission refused; value can't be deleted | Pass |
| Uninstall with Keep, Remove, silent | Pass |
| First setup on the program's drive, another drive, a resumed one | Pass |
| Sharing: add and take away, around, inside and beside the data folder | Pass |

## Material Premise Validation

### MP-001 — the installer is run by hand over a copy that is already in `App`

- Related requirement: REQ-001; the design's DS-001 row "By hand" and its walk "A reinstall would have shown and used `App\App`"
- Use cases: UC-004, UC-001
- Initiating basis: `User`. Running a newer installer by hand is "how people update when the app's own update is slow" (requirements, UC-004). After this change every copy that was updated or newly installed is in `App`.
- Forward path: installer -> `.onInit` -> `customInit` -> install-mode page -> folder page -> `abtFolderCheck` -> section "install"
- Precondition and consequence: `InstallLocation` = `D:\AutoByteus\App`; the program ends up in `D:\AutoByteus\App\App`
- Reachability: `Reachable`
- Response: F-001, resolved

### MP-002 — the installer ends while it copies the new files, and the update is run again

- Related requirement: REQ-011, REQ-013, AC-015
- Use cases: UC-012 with UC-003 and UC-005
- Initiating basis: `System`. Approved use case: "the PC goes off"; AC-015 names the moment, "while it installs the new files"
- Forward path: old app -> updater -> installer -> entry section -> files copied into `App` -> ended -> old app opened again -> updater -> installer with `--updated`
- Precondition and consequence: `App\AutoByteus.exe` is already there, `resources` isn't yet; the shortcuts are kept pointing to the old program
- Reachability: `Reachable`
- Response: F-002, resolved; the added condition and the deleted value rest on this premise

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

F-001 and F-002 are resolved; see `ARCH-REV-002`.

### F-003 — The approved baseline still says SR-003

- Type: `Design Impact`, documentation only
- Severity and category: `Low`, category 1
- Protects: REQ-006
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- **Problem:** SR-004 extended REQ-006 to a per-user copy in `X:\AutoByteus` beside an all-users copy. The requirements ("Exact approved requirements baseline", line 13) and the design (line 6) still name SR-003, and SR-004 says "Intended behavior changed: `No`". A reader of the baseline could take the old REQ-006.
- Required update: name SR-004 as the baseline, approved within the direction, in those places
- Why proportionate: a few words. Nothing that is built changes; REQ-006 and DS-004 already agree.
- Recommended recipient: whoever next edits the documents; implementation doesn't wait for it

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | F-003 |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - (F-001 resolved) |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - (F-002 resolved) |

Categories 4 to 10 are carried from ARCH-REV-001. Overall: 10.0 (average 9.95). Lowest category: 9.5.

## Classification

N/A, the review passes.

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

1. **Only Windows can prove the installer.** This review read the templates. AC-001 to AC-005, AC-009 and AC-015 carry the proof, and AC-009's permission step needs an account without administrator rights.
2. **Both kinds of copy on one PC:** after the update, the desktop and start-menu shortcuts of the per-user copy can point to deleted files. The all-users ones work.
3. **An old version installed again on purpose** over a kept data folder isn't protected. The Solution Designer decided it isn't a supported scenario.
4. **A power cut in the second or so** between the template writing `KeepShortcuts` and making the shortcuts can leave old shortcuts. The data isn't involved; no machinery for it.
5. **Import into a path with Chinese characters** (U-1) is still open. Test it early.
