# Code Review Report

`LC/` = `autobyteus-server-ts/src/application-platform/launch-configuration/`; `T/` = this folder. Other server paths are under `autobyteus-server-ts/src/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc: `T/requirements-doc.md` (SR-006). Investigation Notes: `T/investigation-notes.md`. Solution Revision Record: `T/solution-revision-record.md`
- Design Spec: `T/design-spec.md` (SR-006). Supplemental: `T/probes/`, `T/evidence/`
- Relevant Solution Revision IDs: SR-006
- Design Review Report: `T/design-review-report.md`; record `T/architecture-review-revision-record.md`; ARCH-REV-004
- Implementation Handoff: `T/implementation-handoff.md`; record `T/implementation-revision-record.md`; IR-001
- Code Review Revision Record: `T/code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1. Review Scope: `Full Review`
- Trigger: implementation handoff IR-001. Prior Review Round Reviewed: none. Latest Authoritative Round: 1
- API/E2E, delivery and failure-origin fields: N/A

## Routing Classification Review

- Task size: Medium. Architectural risk: High. Selected route: `Implementation Review`
- Independent source review required by the classification: Yes
- Classification evidence or correction required: none. The promise of `requireRunnable` changes and an optional field leaves a shared contract.

## Review Scope

- Changed implementation reviewed: `947848aa33..12271650dc` on base `aae0b37b50`: 20 source files, read in full diff; the Codex client, its manager, the launch-configuration service and the readiness class read whole
- Also reviewed: the changed tests, the two scripted-runtime states, documents, `TEST-CATALOG.md`, the check evidence IMP-01 to IMP-19
- Explicit exclusions: real runtimes, Windows, timing (AC-001, AC-002, AC-009)

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Design paths verified against the code: yes. Design review ARCH-REV-004 confirmed
- Behavior-basis status: `Confirmed`. Newly discovered behavior: none. Remaining ambiguity: none

| UC ID | Status | Current Implementation Path And Evidence |
| --- | --- | --- |
| UC-001, UC-003 | Confirmed | Phone opening and list → GET setup → `getApplicationLaunchConfigurationView` (`LC/application-launch-configuration-service.ts:79-132`): bundle, override store, definitions. No validator, catalog or sign-in reader is reachable from it any more |
| UC-002 | Confirmed | Same view → `buildLaunchReadinessNotice` returns `null` for `RUNNABLE` → gate ready |
| UC-004 | Confirmed | `requireRunnableConfiguration` (disk) → existing start. Codex: `codex-app-server-client.ts:126-157, 327-335`; the walk is below the table |
| UC-005 | Confirmed | Nothing is kept. An ended Codex client retires its generation (`codex-app-server-client-manager.ts`, `handleClientClose`), so the next message spawns a new process |
| UC-006 | Confirmed | `upsertOverride` keeps the AutoByteus model check before the write; its answer and Reset's answer are the disk view |
| UC-007 | Confirmed | `application-definition-runtime-readiness.ts:55, 87, 108`: no validator call and no host issues without a selection |
| UC-008 | Confirmed | Same file, selected mode: `validate()` for each slot with a configuration and no issue. Same message form and the same order as before (saved-choice issues, then runtime issues). An invalid package leaves every configuration empty, so nothing is asked, as before |
| UC-009 | Confirmed | Untouched |

Codex end states, traced in the code:

- `error` first: the error is remembered, pending requests fail, `closed` is set. A request between `error` and `close` fails at once through `endedWith`. `close` then adds no second error.
- `close` first (exit 127, no answer yet): the plain sentence, remembered; with another code or after an answer, today's text.
- First request before the end: its write may raise `EPIPE`, which is heard and logged; `close` rejects the request.
- Our own `close()`: `closed` is set first, so no end is remembered.

## Supported Product Scenario And Reachability Gate

| Scenario | Basis | Actor, Goal, Entry | Validity | Use |
| --- | --- | --- | --- | --- |
| S-1 | UC-001 to UC-003, UC-006 | a person opens or sets up an application whose runtime is slow, silent or signed out | Supported Normal | Use |
| S-2 | UC-004, REQ-005, REQ-006 | an application starts its agent on a node without Codex: no program, or AutoByteus's own placeholder that ends with 127 (`runtime-shim.ts:17`) | Supported Normal | Use |
| S-3 | UC-008 | the standalone host starts | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Reality Check | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Three texts still describe the check, or the button, that this change took away | contract: no text describes removed code; REQ-001, REQ-007 | not needed (text) | see CR-001 | Promote | This ticket | CR-001, Low |
| C-2 | When the server has no file descriptors left, a Codex spawn ends the server: Node returns a child without pipes, `child.stdin.on` throws before the `error` listener is attached, and the `error` event is then unheard | operational: the client itself reports descriptor pressure (`EMFILE`, `ENFILE`) | a node that ran out of descriptors starts a Codex agent; one coincidence. How often it happens is not known | reproduced with Node 22 and `ulimit -n 40`; the base throws at `child.stdout.on` with the same result | Promote | Follow-up | Not a program that ends at once (REQ-006), and unchanged by this ticket: FU-001 |
| C-3 | The general notice line says "can't use its current runtime" for a package problem | REQ-002 | — | `applicationLaunchReadinessNotice.ts:53-58` | Reject | — | REQ-002 keeps today's texts, and the line is unchanged |
| C-4 | "Fix it in one of these ways:" above one fix; the phone shows no fix line | REQ-007, AC-010 | — | handoff, Known Risks | Reject | — | Unchanged for a saved choice; UC-002 is the desktop. On the phone a new choice can be saved |
| C-5 | Exit 127 for another reason reads "isn't installed" | design risk | — | design spec, Risks | Reject | — | Accepted by the design |

The new mechanisms (stdin listener, remembered end) rest on S-2.

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | the traces above |
| Behavior-defining supplements | 1 | N/A | none |
| Data contract followed | 2 | Pass | `cause` and its type are gone with their only reader; no other use in the repository, samples and SDK packages included. `readiness` has the one meaning the design gives it |
| Persisted-data decision | 2 | Pass | nothing stored changes |
| Reusable owned structures; tightness | 2 | Pass | `hostCapabilityIssue` stays the one builder; the credential answer lost `missing` |
| Spines preserved | 3 | Pass | DS-001 to DS-004 run through the design's owners |
| Off-spine concerns | 3 | Pass | the failure words sit beside the client |
| Design health assessment | 4 | Pass | removal is the repair; no flag was added |
| Ownership: no second owner | 4 | Pass | "can this runtime run it now" has the start as its one owner, and the standalone start on purpose (DEC-006) |
| Reuse; coordination; duplication | 4 | Pass | the validator is reused as it is; the stdin guard has the ACP process's shape |
| Empty indirection | 4 | Pass | none added |
| Authoritative Boundary Rule | 4 | Pass | the readiness class asks the validator, not the validator's readers |
| Dependency graph | 5 | Pass | `check.mjs --ticket`, run on this HEAD: "new reciprocal folder pairs: 0", "no finding". New edges are the two the design plans; the edge from the configuration service to the validator is gone |
| Visible dependencies | 5 | Pass | the validator is a required constructor argument, built in the composition |
| Interface clarity | 6 | Pass | the JSDoc of `requireRunnable` says what it promises and what it does not |
| Separation, placement, layout | 7 | Pass | one new file, one concern, in the client's folder |
| Naming | 8 | Pass | `endedWith`, `answered`, `codexAppServerExitError` say what they are |
| Patch-on-patch | 9 | Pass | none |
| Test scenarios and assertions | 11 | Pass | real processes for the Codex ends, at the timings that differ, and seen failing on the base client; AC-007 checks the sent model, not only the text |
| Fixtures and helpers | 11 | Pass | two opt-in states, off by default |
| No stale tests | 11 | Pass | the two removed specs proved removed behavior |
| Tests outside the plan's groups | 11 | Pass | None |
| Placement of added tests | 11 | Pass | `app-runtime/application-model-no-longer-offered-built-server`, `codex/client/codex-app-server-client-absent-program`: folder and name right |
| Catalog entries and check | 11 | Pass | no new group or folder needed; one rule's wording updated; check OK (IMP-17) |
| Group Evaluation | 11 | Pass | an answer for each of the seven groups with changed tests; the diff bears them out |
| API/E2E readiness | 11 | Pass | what is not proven is named in the handoff |

## Source File Size And Structure Audit

Non-empty lines, base → now. All pass the `>500` check; no file has a delta over 220; concern and placement pass for each.

| Source File | Before | After |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/execution-resources.ts` | 205 | 193 |
| `autobyteus-application-sdk-contracts/src/index.ts` | 442 | 446 |
| `LC/application-current-model-selection-guard.ts` | 52 | 51 |
| `LC/application-launch-configuration-service.ts` | 369 | 359 |
| `LC/application-launch-host-capability-validator.ts` | 209 | 196 |
| `LC/application-provider-credential-readiness-adapter.ts` | 200 | 171 |
| `application-platform/runtime/application-definition-runtime-readiness.ts` | 126 | 131 |
| `application-platform/runtime/create-application-orchestration-services.ts` | 377 | 377 |
| `runtime-management/codex/client/codex-app-server-client.ts` | 441 | 408 |
| `runtime-management/codex/client/codex-app-server-process-failure.ts` | — | 73 |
| web `components/applications/ApplicationLaunchSetupPanel.vue` | 196 | 195 |
| web `components/applications/setup/ApplicationLaunchReadinessNotice.vue` | 66 | 29 |
| web `components/applications/setup/ApplicationRuntimeSignInFix.vue` | 108 | removed |
| web `components/mobile/applications/MobileApplicationConfigure.vue` | 244 | 241 |
| web `composables/settings/useAgentRuntimes.ts` | 210 | 205 |
| web `composables/useApplicationLaunchSetup.ts` | 232 | 208 |
| web `localization/messages/{en,zh-CN}/applications.ts` | 207 | 177 |
| web `utils/application/applicationLaunchProfile.ts` | 206 | 176 |
| web `utils/application/applicationLaunchReadinessNotice.ts` | 153 | 61 |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | no switch, no empty `cause` |
| No legacy old behavior retained | Pass | |
| Dead code removed in touched files | Pass | removing `signIn` / `cancelSignIn` from `useAgentRuntimes` is right: no caller is left. The three `check…` texts stay for the extensions notice |

Dead or obsolete items requiring removal: none in code; stale texts are CR-001.

## Docs-Impact Verdict

- Docs impact: Yes. The planned documents are updated and match the code, except the sentences in CR-001.

## Additional Material Premise Validation

None. The architecture review recorded no material premise.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | none |
| 2 | `Data Contract And Data-Model Tightness` | 10 | none |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | none |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | none |
| 5 | `Dependency Graph And Direction` | 10 | none |
| 6 | `API / Interface / Query / Command Clarity` | 10 | none |
| 7 | `Separation Of Concerns And File Placement` | 10 | none |
| 8 | `Naming Quality And Local Readability` | 10 | none |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | none |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | none |

Overall: 10.0 (9.95).

## Findings

### CR-001 — Three texts still describe the removed check

- Severity Low; category 10; protects REQ-001 and REQ-007; candidate C-1; this ticket
- Problem: a reader learns the opposite of what the code does now.
  1. `autobyteus-server-ts/docs/modules/application_orchestration.md:238-240`: "Host validation re-resolves current definitions and credentials before accepting an override or declaring a launch runnable." No credential is read for either now. The same file says the opposite about 40 lines below.
  2. `autobyteus-web/docs/applications.md:347-349`: "Server readiness resolves that exact effective ID separately from offered membership, so … remains `VALID` and `RUNNABLE`". Readiness resolves no model ID now; the result is right, the reason is not.
  3. `autobyteus-web/components/applications/setup/ApplicationRequiredExtensionsNotice.vue:37`: "The words of "Check again", as the readiness notice says them." The readiness notice has no "Check again" any more.
- Required action: correct the three sentences with the next change or at delivery's documentation sync. It does not hold up API/E2E.
- Classification and owner: `Local Fix`. The two documents fit delivery's documentation sync; the comment belongs to implementation, whenever the file or branch is next changed.

## Follow-ups

- Added by this review: FU-001 (`T/follow-ups.md`), not urgent.

## Classification

N/A (Pass).

## Recommended Recipient

API/E2E Engineer; informational notice to the Implementation Engineer.

## Residual Risks

- Not proven yet, each a normal scenario of the requirements: the opening times with a runtime that answers, is slow or never answers (AC-001, AC-002, AC-009); the same conversation answering after a sign-in (AC-003); no runtime program started across start, import, reload, Save and Reset with two applications (AC-005); the server going on after 20 starts (AC-006); the phone's row for a signed-out runtime (AC-011).
- The end-to-end evidence IMP-07 to IMP-10, IMP-12, IMP-15 and IMP-16 is from the tree of `eca3f6b7fe`. `1c83ab3471` changed one expression with the same value, so it still holds.
- `origin/personal` is 10 commits ahead; I compared the file lists and no file is changed on both sides.

## Latest Authoritative Result

- Review Decision: Pass
- Review Entry Point: Implementation Review
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: overall 10.0/10 (9.95); Cleanup Completeness 9.5 (CR-001)
- Recommended Recipient: API/E2E Engineer
