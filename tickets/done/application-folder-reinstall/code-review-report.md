# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/requirements-doc.md
- Investigation Notes Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/investigation-notes.md
- Solution Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/solution-revision-record.md (not opened; the current documents were read)
- Design Spec Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/design-spec.md
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `evidence/` SD-01, SD-03 to SD-05, and the IMP logs and two screenshots in excerpt
- Relevant Solution Revision IDs: SR-001 to SR-003
- Design Review Report Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/design-review-report.md
- Architecture Review Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/architecture-review-revision-record.md (not opened)
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/implementation-handoff.md
- Implementation Revision Record Reviewed As Context: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/implementation-revision-record.md
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003
- Code Review Revision Record: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/code-review-revision-record.md
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Targeted Delta Review` of what the base merge changed. Evidence: compared line by line, the ticket's diff against its base is the same before the merge (`9e355bd872`..`df63240059`) and after it (`02fd3a1d79`..HEAD), except the lines of `2a28f4c8a8` and `a3a70e7606`. Those change no interface, data shape or step of DS-001 to DS-005. What they do not reach is carried from CRR-002; both merged source files were read whole.
- Trigger: Implementation Engineer, IR-003 (`Local Fix` for delivery DR-001); independent review by Ryan's standing rule
- Prior Review Round Reviewed: 2 (CRR-002, Pass)
- Latest Authoritative Round: 3
- Failure-origin fields: `N/A`. Delivery evidence: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/release-deployment-report.md, /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/delivery-revision-record.md (DR-001)
- API/E2E evidence: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/api-e2e-revision-record.md (API-REV-001, Pass on `df63240059`, before the merge)

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `No`; required by the user's standing rule
- Classification evidence or correction required: none. No stored shape, no new contract field, the same owners.

## Review Scope

- Changed implementation and behavior reviewed in this round: `2a28f4c8a8` (merge of `origin/personal` `02fd3a1d79`, read with `--remerge-diff`) and `a3a70e7606` (three unit cases, one integration step, two doc sentences). HEAD `ed630a7ae0`; the commits after `a3a70e7606` are documents and evidence.
  - The one conflict: the `commitAndRecover` call in `application-catalog-transition-service.ts`.
  - The one adaptation: `installOrReloadFolder` in `application-package-command-service.ts`.
- Also read: autobyteus-1028's requirements for the terminal install (REQ-011, UC-014, UC-018, DEC-013, AC-018, AC-023); the registry lookup, `requirePackageFolder`, `recoverParticipants`, `LocalApplicationInstall` and the tool's refusal text; what the base changed in `application-*`, in the Applications page and in the tests that reach this ticket's code; the docs of both install paths.
- Files both sides changed: nine. One had the conflict; git merged the other eight. In the four docs among them I read the passages on installing and reloading: no contradiction.
- Explicit exclusions: the base's own code, and the files under `evidence/` as code.

## Use Cases And Behavior Basis

- Approved requirements basis understood: installing an installed folder asks and then replaces; a reload whose folder cannot be read changes nothing; Remove works without the folder.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-002, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | Since the merge Replace also brings a blocked application back, because it shares `reload` with the Reload button. That is autobyteus-1028 DEC-013 ("every reload brings a corrected application back") and this ticket's DEC-003 (Replace is a reload). `installFolder` asks the registry whose folder it is. Without `replace` it throws before any transition; with it, it runs the same `reload` as the Reload button, under the package's own ID. The dialog's stop sentence covers every application of the package. | — |
| UC-002 | Confirmed | `validatePackageRoot` runs before busy and before the question, so a broken folder changes nothing. | — |
| UC-003 | Confirmed | `requirePackageFolder` is the first step of a `reload` transition, before the live snapshot, the stop and the preparation. The built-in package passes, because the registry snapshot restores its folder first. | — |
| UC-004 | Confirmed | `reloadAndReenter` checks before it prepares anything; its one caller, the REST route, turns the refusal into 409. An application the catalog does not list skips the check and is answered as before. | — |
| UC-005 | Confirmed | A removal does not check the folder. It adds the stored applications of that package only, by the package ID inside the application ID; the clean-up still runs only after a commit. | — |
| UC-006 | Confirmed | The rule for a gone application is unchanged. | — |
| UC-007 | Confirmed | Same order for a first install. Its rollback now undoes only what this install added. A list or file install does not pass the new code. | — |
| autobyteus-1028 UC-014, UC-018 (preserved) | Confirmed | Socket → `LocalApplicationInstall` → `installOrReloadFolder` → registry by folder. Installed: `reloadApplicationPackage` under the package's own ID, no question, no validation first, then `packageProblem`. Not installed: `installFolder(path, false)`, which validates first, so a refused first install leaves nothing. AutoByteus's own folder still ends in `installFolder`'s refusal. | — |
| UC-003 on the terminal path | Confirmed | The same `reload` transition asks `requirePackageFolder` first, so a build without `applications/` is refused by name. The base answered `reloaded` and forgot the applications; REQ-004 refuses it. | — |
| UC-008 | Confirmed | The preload hides `/.dockerenv` from this suite's server only; no production code. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-001, UC-002, UC-007 | `User` | Owner | Install what his folder holds now | "Install from file or folder" | `Normal` | dialog → command service → transition | asked, then replaced; or refused | requirements | `Supported Normal Scenario` | `Use` |
| S-02 | UC-003, UC-004 | `User` | Owner | Reload after the folder was moved | card, documented route | `Explicit Edge` | transition → folder check | refused, nothing changed | requirements | `Supported Explicit Edge Scenario` | `Use` |
| S-03 | UC-005 | `User` | Owner | Remove an application whose folder is gone | card | `Explicit Edge` | transition `remove` | removed with its keys | requirements | `Supported Explicit Edge Scenario` | `Use` |
| S-05 | autobyteus-1028 UC-014, UC-018 | `User` | Developer | Put his new build into AutoByteus, and correct one it cannot use | `autobyteus-app install`, `dev --host studio` | `Normal` | socket → command service → transition | installed or reloaded, with the reason when unusable; data kept | autobyteus-1028 requirements | `Supported Normal Scenario` | `Use` |
| S-04 | Contract | `Contract` | — | No dead code; `generated/graphql.ts` equals what codegen prints | `web-generated-graphql-current.test.ts`, `codegen:check` | `Normal` | — | — | Principle 17; TESTING.md "Cheap gates"; web README | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `b55fc6459c` takes two fields out of the web's query fragment; `autobyteus-web/generated/graphql.ts` still has them | S-04 | N/A (contract) | A repository test fails on this branch and would fail on `personal` | My run on `64234e761d`: 1 failed | `Promote` | `This ticket` | CR-001, resolved |
| C-02 | The server still offers `applicationCount` and `isPlatformOwned`, which the web no longer asks for | S-04 | N/A (structure) | — | The registry service reads both itself (`application-package-registry-service.ts:75`); tests and probes ask for `applicationCount` | `Reject` | — | The requirements keep the GraphQL shape. |
| C-03 | If a Replace fails after it began, the owner reads "transition and rollback failed" | S-01 | The folder passes validation and then fails at readiness | Same path as Reload today; nothing is removed | `reload`'s `rollbackSource` | `Reject` | — | Known and recorded as FU-001. |
| C-05 | The tool, pointed at a folder that a list or file install keeps, now reloads that package | S-05 | Nobody: these folders lie in AutoByteus's own data, and the tool sends the project's build folder | Reload of that package, as its own Reload button does; nothing is lost | `application-package-command-service.ts:82` | `Reject` | — | No machinery was added for it: it follows from using the registry's existing question, and it fits REQ-011. Asking by the path-built ID would be a second answer to "whose folder is this?" |
| C-06 | A build without `applications/` is now refused on the terminal path; the base reloaded it | S-05 | One failed or interrupted build | Refused before the stop; the tool prints the reason | the new integration step; `runPackageTransitionExclusive`, first step | `Reject` | — | This is REQ-004, and it agrees with autobyteus-1028 ("its data kept") |
| C-07 | The new integration step checks a note file, which would stay even if the application were forgotten | S-05 | N/A (test) | The step still fails on the base's behavior: the answer would be `reloaded`, and afterwards the folder is `reloaded`, not `installed` | `local-application-install.integration.test.ts:86-94` | `Reject` | — | Keys kept on a refused reload are proven by `ALL-162-02` (vault entry) and by the order case of the transition unit test; same code path |
| C-08 | The rollback commit does not pass `recoverPreviouslyInactive` | S-01 | N/A (structure) | As on the base; a folder reload has no source to put back and does not reach it | `application-catalog-transition-service.ts`, rollback | `Reject` | — | Unchanged by the merge |
| C-04 | The folder is checked twice during an install | S-01 | N/A (structure) | Two cheap file calls | `application-package-command-service.ts:59,300` | `Reject` | — | The first call only tells a folder from a file. |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | Use-case table above | None |
| Matches approved behavior-defining supplemental artifacts | 1 | `Pass` | `1a57177326` equals SD-01 | None |
| Data contract followed | 2 | `Pass` | The existing code and fields; the example of the design is what ALL-162-01 receives | None |
| Persisted-data transition decision followed | 2 | `Pass` | `Not Affected` | None |
| Reusable owned structures | 2 | `Pass` | One folder check for install and both reloads | None |
| Shared-structure tightness | 2 | `Pass` | The transition plan loses two unread fields | None |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-005 in the code's order; the terminal install enters DS-003 or DS-002 | None |
| Off-spine concern clarity | 3 | `Pass` | Unchanged | None |
| Task design health assessment present and preserved | 4 | `Pass` | No restructuring needed, none done | None |
| Ownership boundaries: no second owner | 4 | `Pass` | Registry: whose folder, now for the terminal install too (the base asked by a path-built ID). Import path: can it be read. Storage: which applications are known | None |
| Existing capability reuse | 4 | `Pass` | The question, `reload` and the path check are reused | None |
| Repeated coordination ownership | 4 | `Pass` | The check sits where both reloads pass | None |
| No unjustified duplication | 4 | `Pass` | None added | None |
| Empty indirection | 4 | `Pass` | One forwarding method of the bundle service is gone | None |
| Authoritative Boundary Rule | 4 | `Pass` | The transition asks the bundle service, not the registry behind it | None |
| Dependency graph | 5 | `Pass — deviation recorded, reason holds` | IMP-40 on the merged tree: 75/217/248 pairs, 0 new. One new edge inside an existing group, accepted in design-spec "Dependencies": the target file has no imports | None |
| Visible dependencies | 5 | `Pass` | `listApplicationIds` comes with the storage owner already passed in | None |
| Interface clarity | 6 | `Pass` | `requirePackageFolder(packageId)` and `findRegistryEntryByRootPath(rootPath)` each have one subject | None |
| Separation of concerns | 7 | `Pass` | No file gained a second responsibility | None |
| File placement | 7 | `Pass` | The preload is with the test fixtures | None |
| Flat-vs-over-split layout | 7 | `Pass` | Unchanged | None |
| Naming | 8 | `Pass` | `oldUnlistedApplicationIds` says what the list now holds | None |
| Patch-on-patch complexity | 9 | `Pass` | The import path was reshaped, not wrapped | None |
| Test scenarios and assertions clear | 11 | `Pass` | The two built-server cases fail on the old source (SD-03); 13 injected faults are all caught (SD-05) | None |
| Fixtures and helpers reusable | 11 | `Pass` | `installedFolder` serves both cases | None |
| No stale or compatibility-only tests | 11 | `Pass` | API-31's last part follows DEC-005 | None |
| Test plan: tests outside the picked groups | 11 | `Pass` | `None` | None |
| Test plan: folder and name of added, moved or renamed tests | 11 | `Pass` | No test file added, moved or renamed | None |
| Test plan: catalog entries and check | 11 | `Pass` | IMP-40, IMP-46 | None |
| Test plan: Group Evaluation | 11 | `Pass` | All five groups with changed tests are answered "Still one feature" | None |
| Rerun plan covers the four places the sides meet | 11 | `Pass` | All four groups ran on `a3a70e7606`. I compared it with the base-changed tests that reach this ticket's code: those left out changed for other reasons (a model name, a route list, an agent-package summary, a tool exposure) | None |
| Merge decisions held by tests | 11 | `Pass` | Asking by the path-built ID fails a case; dropping the exclusion of AutoByteus's own folder fails a case (my runs) | None |
| API/E2E readiness | 11 | `Pass` | Evidence complete; gaps named under Residual Risks | None |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines, before = the merged base `02fd3a1d79`. No file is over 500. The merge changed only the two files it names below; the others are carried from CRR-002.

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `application-bundles/services/application-bundle-service.ts` | 374 | 368 | `Pass` | Pass | Pass | Pass | — | None |
| `application-packages/services/application-package-command-service.ts` | 327 | 358 | `Pass` | Pass | Pass | Pass | — | None |
| web `components/applications/ApplicationCard.vue` | 273 | 273 | `Pass` | Pass | Pass | Pass | — | None |
| `application-orchestration/services/application-catalog-transition-service.ts` | 261 | 273 | `Pass` | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | None added |
| No legacy old-behavior retention in changed scope | `Pass` | None |
| Dead code removed in the touched files and modules (Core Principle 17) | `Pass` | CR-001 is fixed. In the touched server files my scans find no unused export and no returned value that every caller ignores |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done (`1be30567c7`; the terminal path in `a3a70e7606`). In the four docs both tickets touch, the passages on installing and reloading do not contradict each other.
- Files or areas likely affected: none further.

## Additional Material Premise Validation (When Required)

None. The architecture review's two premises are confirmed.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | None |
| 2 | `Data Contract And Data-Model Tightness` | 10 | None |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | None |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | None |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 10 | None |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 10 | None |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

- Overall: 10/10. The user's bar of 9.4 in every category is met. Categories 1, 3, 4, 5, 10 and 11 are scored again on the merged code; the others are carried from CRR-002.

## Findings

None. CR-001 stays resolved: `codegen:check` passes on the merged tree (IMP-36).

## Follow-ups

- Follow-ups this review added: None
- FU-005: in the code, the merged package Reload now passes `recoverPreviouslyInactive`, which is the missing option it names. Its own way in (a failed transition) has not been reproduced on the merged tree, so the row stays. FU-004 stands: the base only renamed a field there.

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; an informational note to `/implementation_engineer`.

## Residual Risks

- What I ran myself, on HEAD: the two command-service unit files, the transition-service unit file and the local-install integration test (4 files, 72 passed), and the two command-service files with each of two merge decisions taken out (each fails a case; source restored). The third, `recoverPreviouslyInactive`, I checked by reading. The other results are the implementer's (IMP-35 to IMP-46).
- `origin/personal` is at `1f362658e1`, 20 commits past the merged base. A trial merge is clean and no file is shared with this ticket; nobody built that tree.
- Nobody ran on the merged tree: real Claude and Codex, computers on Docker, the released-build upgrade suites, the listing and name-language browser probes (they passed before the merge), Windows, macOS.
- Carried: FU-003 (a conversation once marked `ORPHANED` after a restart) was seen once; this change does not touch that path.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: both merge decisions are approved: the registry is asked by folder, and Replace recovers a blocked application.
