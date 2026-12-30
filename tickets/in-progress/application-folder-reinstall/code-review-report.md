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
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: /home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/code-review-revision-record.md
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: Implementation Engineer, IR-001 (Ryan's standing rule: every change gets an independent code review)
- Prior Review Round Reviewed: None
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `No`; required by the user's standing rule
- Classification evidence or correction required: none. No stored shape, no new contract field, the same owners.

## Review Scope

- Changed implementation and behavior reviewed: base `9e355bd872` to head `64234e761d`: 10 server source files, 6 web files, 15 test files and one test preload, 7 docs.
  - `1a57177326`: its added and removed lines equal `evidence/SD-01-trial.diff`.
  - Not in the design, reviewed on their own: `b55fc6459c` and `c9f1a8447d` (dead code) and `7dc482e741` (one class on the card).
- Files / areas reviewed: the whole diff; the command service and the transition service around the changes; the bundle service, registry, storage and settings owners they ask; every caller of a changed signature.
- Explicit exclusions: the files under `evidence/` as code.

## Use Cases And Behavior Basis

- Approved requirements basis understood: installing an installed folder asks and then replaces; a reload whose folder cannot be read changes nothing; Remove works without the folder.
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-002, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `installFolder` asks the registry whose folder it is. Without `replace` it throws before any transition; with it, it runs the same `reload` as the Reload button, under the package's own ID. The dialog's stop sentence covers every application of the package. | — |
| UC-002 | Confirmed | `validatePackageRoot` runs before busy and before the question, so a broken folder changes nothing. | — |
| UC-003 | Confirmed | `requirePackageFolder` is the first step of a `reload` transition, before the live snapshot, the stop and the preparation. The built-in package passes, because the registry snapshot restores its folder first. | — |
| UC-004 | Confirmed | `reloadAndReenter` checks before it prepares anything; its one caller, the REST route, turns the refusal into 409. An application the catalog does not list skips the check and is answered as before. | — |
| UC-005 | Confirmed | A removal does not check the folder. It adds the stored applications of that package only, by the package ID inside the application ID; the clean-up still runs only after a commit. | — |
| UC-006 | Confirmed | The rule for a gone application is unchanged. | — |
| UC-007 | Confirmed | Same order for a first install. Its rollback now undoes only what this install added. A list or file install does not pass the new code. | — |
| UC-008 | Confirmed | The preload hides `/.dockerenv` from this suite's server only; no production code. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-001, UC-002, UC-007 | `User` | Owner | Install what his folder holds now | "Install from file or folder" | `Normal` | dialog → command service → transition | asked, then replaced; or refused | requirements | `Supported Normal Scenario` | `Use` |
| S-02 | UC-003, UC-004 | `User` | Owner | Reload after the folder was moved | card, documented route | `Explicit Edge` | transition → folder check | refused, nothing changed | requirements | `Supported Explicit Edge Scenario` | `Use` |
| S-03 | UC-005 | `User` | Owner | Remove an application whose folder is gone | card | `Explicit Edge` | transition `remove` | removed with its keys | requirements | `Supported Explicit Edge Scenario` | `Use` |
| S-04 | Contract | `Contract` | — | No dead code; `generated/graphql.ts` equals what codegen prints | `web-generated-graphql-current.test.ts`, `codegen:check` | `Normal` | — | — | Principle 17; TESTING.md "Cheap gates"; web README | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `b55fc6459c` takes two fields out of the web's query fragment; `autobyteus-web/generated/graphql.ts` still has them | S-04 | N/A (contract) | A repository test fails on this branch and would fail on `personal` | My run on `64234e761d`: 1 failed | `Promote` | `This ticket` | CR-001 |
| C-02 | The server still offers `applicationCount` and `isPlatformOwned`, which the web no longer asks for | S-04 | N/A (structure) | — | The registry service reads both itself (`application-package-registry-service.ts:75`); tests and probes ask for `applicationCount` | `Reject` | — | The requirements keep the GraphQL shape. |
| C-03 | If a Replace fails after it began, the owner reads "transition and rollback failed" | S-01 | The folder passes validation and then fails at readiness | Same path as Reload today; nothing is removed | `reload`'s `rollbackSource` | `Reject` | — | Known and recorded as FU-001. |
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
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-005 in the code's order | None |
| Off-spine concern clarity | 3 | `Pass` | Unchanged | None |
| Task design health assessment present and preserved | 4 | `Pass` | No restructuring needed, none done | None |
| Ownership boundaries: no second owner | 4 | `Pass` | Registry: whose folder. Import path: can it be read. Storage: which applications are known | None |
| Existing capability reuse | 4 | `Pass` | The question, `reload` and the path check are reused | None |
| Repeated coordination ownership | 4 | `Pass` | The check sits where both reloads pass | None |
| No unjustified duplication | 4 | `Pass` | None added | None |
| Empty indirection | 4 | `Pass` | One forwarding method of the bundle service is gone | None |
| Authoritative Boundary Rule | 4 | `Pass` | The transition asks the bundle service, not the registry behind it | None |
| Dependency graph | 5 | `Pass — deviation recorded, reason holds` | IMP-27: 75/217/248 pairs, 0 new. One new edge inside an existing group, accepted in design-spec "Dependencies": the target file has no imports | None |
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
| Test plan: catalog entries and check | 11 | `Pass` | IMP-27 | None |
| Test plan: Group Evaluation | 11 | `Pass` | All five groups with changed tests are answered "Still one feature" | None |
| API/E2E readiness | 11 | `Pass` | Complete apart from CR-001, which is counted in category 10 | None |

## Source File Size And Structure Audit (If Applicable)

No file is over 500 lines and no file grows by more than 25 lines. The largest:

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `application-bundles/services/application-bundle-service.ts` | 374 | 368 | `Pass` | Pass | Pass | Pass | — | None |
| `application-packages/services/application-package-command-service.ts` | 316 | 341 | `Pass` | Pass | Pass | Pass | — | None |
| web `components/applications/ApplicationCard.vue` | 273 | 273 | `Pass` | Pass | Pass | Pass | — | None |
| `application-orchestration/services/application-catalog-transition-service.ts` | 245 | 257 | `Pass` | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | None added |
| No legacy old-behavior retention in changed scope | `Pass` | None |
| Dead code removed in the touched files and modules (Core Principle 17) | `Fail` | CR-001. In the touched server files my scans find no unused export and no returned value that every caller ignores |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-web/generated/graphql.ts`: `applicationCount` and `isPlatformOwned` in the application package list fragment and the five types made from it | `DeadCode` | The source fragment no longer has them; the generator prints them no more | The removal of `b55fc6459c` is half done, and the check of this file fails | Regenerate the file |

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change (`1be30567c7`); the texts match the code.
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
| 10 | `Cleanup Completeness` | 8 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

- Overall: 9.8/10. Category 10 is under the pass bar (9.2) and the user's bar (9.4).

## Findings

### CR-001 · Medium · category 10 · the generated GraphQL file was not regenerated

- Protects: the contract that `autobyteus-web/generated/graphql.ts` equals what codegen prints (TESTING.md, "Cheap gates"; web README, "GraphQL Codegen"), and Principle 17. Candidate C-01.
- Problem: `b55fc6459c` removes `applicationCount` and `isPlatformOwned` from the fragment in `autobyteus-web/graphql/applicationPackages.ts`. The committed `autobyteus-web/generated/graphql.ts` still has them (lines 5047, 5052, 5059, 5066, 5073, 7008, 7009). So `autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts` fails on the head: "generated/graphql.ts is out of date with the server schema". It passed in IMP-07, which ran before `b55fc6459c`, and it was not among the suites rerun after it. TESTING.md asks for `codegen:check` when a GraphQL operation changed; the handoff does not list it.
- Required action: `pnpm -C autobyteus-web codegen:local`, commit the file, then run `pnpm -C autobyteus-web codegen:check` or that test. I generated the file into a scratch folder: exactly these seven lines differ, five changed and two removed.
- Proportionate: one command; no behavior changes.
- Classification and owner: `Local Fix`, Implementation Engineer.

Checks to rerun after the fix: the test above and the web typecheck. The other recorded results stay valid.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`, owned by implementation (CR-001).

## Recommended Recipient

- `/implementation_engineer`. The fix comes back here, then goes to API/E2E.

## Residual Risks

- What I ran myself: the comparison with SD-01, caller searches, the file-size count, the unused-export and unread-return scans of the server (with a production compile, 0 errors), the generated-file test, and codegen into a scratch folder. The other results are the implementer's (IMP-01 to IMP-27), the designer's (SD-03 to SD-05) and the architecture reviewer's.
- `origin/personal` has moved to `e34ade4fb5`. A trial merge has no conflict; I did not build or test the merged tree.
- Seen once by the architecture reviewer and not again: a conversation marked `ORPHANED` after a restart (FU-003). This change does not touch that path.
- Nobody ran Windows, macOS, the real Claude and Codex suites, computers on Docker, or the released-build upgrade suites. The unreadable folder was checked only at unit level, as a user who is not root.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.8/10; category 10: 8 (CR-001)
- Failure Origin: `N/A`
- Recommended Recipient: `/implementation_engineer`
- Notes: behavior is right in every use case. `c9f1a8447d` and `7dc482e741` are approved, and `b55fc6459c` apart from CR-001.
