# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Upstream (all in this folder): `requirements-doc.md` (Approved), `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (Ready), `design-review-report.md`, `architecture-review-revision-record.md`, `implementation-handoff.md`, `implementation-revision-record.md`, `follow-ups.md`, `evidence/IMP-01`–`IMP-14`
- Relevant revisions: `SR-001`, `ARCH-REV-001`, `IR-001`. API/E2E and delivery revisions: `N/A`
- Code Review Revision Record: `code-review-revision-record.md`. Current revision: `CRR-001`
- Current Review Round: 1. Review Scope: `Full Review`. Trigger: `IR-001` ready for source review
- Prior Review Round: none. Latest Authoritative Round: 1
- Reviewed commit: `bda45c84a8` (source, tests and docs in `84216a852a`; later commits change ticket files only, checked with `git diff --name-only`). Base `4e280e8809`, still the head of `origin/personal` at review. Worktree clean.
- Failure-origin fields: `N/A`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`: agreed. A new message in the public contract with separately built pages, and a new member of the SDK's start context; nothing stored, no server code.
- Selected route: `Implementation Review`. Independent source review required: `Yes`. Correction required: none.

## Review Scope

- Reviewed: the whole diff outside `tickets/` (19 files): contracts, frontend SDK, `ApplicationIframeHost.vue`, their tests and five documents.
- Read as context, unchanged: `ApplicationSurface.vue`, `ApplicationKeptPage.vue`, `localizationRuntime.ts`, `systemLocaleResolver.ts`, `useLocalization.ts`, `application-voice-input.ts`.
- Exclusions: none. I ran no test again: no source changed after the recorded checks, and each result is clear.

## Use Cases And Behavior Basis

- Approved intent: a page knows AutoByteus's language before its first own screen, hears each switch without a reload, gets the browser's language when nobody tells it, and pages of earlier SDKs are unchanged.
- Behavior-basis status: `Confirmed`. Changed or newly discovered behavior: none. Remaining ambiguity: none.

| UC ID | Status | Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `startApplicationWithDependencies` calls `provider.createLanguage()` before `provider.acquire()`, synchronously, so the page listens before it posts ready. `ApplicationSurface.handleReady` sets the start message; `postBootstrapEnvelope` posts the language, then the start message, to the same window, once per launch (`deliveredBootstrapKey`). `current()` is therefore right when `onBootstrapped` runs. Phone and desktop mount the same component. |
| UC-002 | Confirmed | `watch(resolvedLocale)` in `ApplicationIframeHost.vue` posts only after the start message was delivered. A kept page stays mounted, so it hears the switch. The source stores the tag before it calls its listeners. Neither `src` nor `iframeMountKey` depends on the language: no reload. |
| UC-003 | Confirmed | `context.language` has only `current` and `onChange`; a type test refuses `dispose`. |
| UC-004 | Confirmed | `StandaloneSameOriginBootstrapProvider.createLanguage` takes `navigator.language` once; no message listener. |
| UC-005 | Confirmed | Start message and contract version unchanged. An earlier SDK returns on any event other than the start message, before it looks at the version. IMP-08 ran the published 0.9.1. |
| UC-006 | Confirmed | `handleReady` unchanged: `name: currentApplication.manifestName`. |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Use Case | Kind | Actor And Goal | Entry | Shape | Path And Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 | User | Opens an application in his language | Applications, desktop or phone | Normal | As UC-001 | Requirements; IMP-04, 05, 08 | Supported Normal Scenario | Use |
| S-2 | UC-002 | User | Switches the language in Settings and comes back to the kept page | Settings → Language | Normal | As UC-002 | Requirements; IMP-05, 08 | Supported Normal Scenario | Use |
| S-3 | UC-004 | User | Runs the page standalone | `autobyteus-app dev`, `start` | Normal | As UC-004 | Requirements; IMP-04 | Supported Normal Scenario | Use |
| S-4 | UC-005 | User | Uses an application installed earlier | Applications | Normal | Unchanged | IMP-08 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Reality Check | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 | `ApplicationIframeHost.vue` no longer checks the channel itself | Engineering contract: page messages are checked | Structural | `isApplicationIframeEnvelope` requires the channel (`application-iframe-contract.ts:253`) and runs first | Reject | The removed line could never run; right to remove (Principle 17) |
| C-2 | New private `createIframeEnvelope` was not in the design | Principle 8, empty indirection | Structural | It writes the shared channel and version for eight makers; IMP-11 compares the seven existing ones with the base | Reject | Not a forwarding layer; keeps one owner of the envelope and the file under 500 lines. Recorded in the handoff |
| C-3 | A failed startup disposes the language source but not the links, dictation and viewer sources | UC-003 | A page whose `onBootstrapped` throws | `application-startup-coordinator.ts`, `catch` | Reject | The new source is right. The other three behave as before the change, and a failed page shows only the error screen; no consequence found |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Table above |
| Behavior-defining supplements | 1 | N/A | None |
| Data contract followed | 2 | Pass | Exactly `applicationId`, `iframeLaunchId`, `language`; event name, version and lifecycle as designed |
| Persisted-data decision | 2 | N/A | Nothing stored |
| Reusable owned structures | 2 | Pass | One envelope maker; `doesApplicationHostOriginMatch` reused |
| Shared-structure tightness | 2 | Pass | `ApplicationLanguageSource` = public type plus `dispose` |
| Spines preserved | 3 | Pass | DS-001 and DS-002 run through the designed owners in the designed order |
| Off-spine concerns | 3 | Pass | None added |
| Design health assessment | 4 | Pass | `No Design Issue Found` holds: one sender extended |
| Ownership boundaries | 4 | Pass | `localizationRuntime` owns the language, `ApplicationIframeHost` its sending, the page's source what it was told |
| Existing capability reuse | 4 | Pass | `useLocalization().resolvedLocale`, existing contract and startup owners |
| Repeated coordination | 4 | Pass | None |
| Duplication | 4 | Pass | The message check has the shape of `application-voice-input.ts`; separate events, as the architecture review ruled |
| Empty indirection | 4 | Pass | C-2; two real sources behind `createLanguage` |
| Authoritative Boundary Rule | 4 | Pass | `ApplicationSurface.vue` does not touch the language |
| Dependency graph | 5 | Pass | IMP-13 (repository checker, both modes): 0 new reciprocal pairs, SDK 4/4/1 before and after. Importers of `application-language.ts` are `application-startup/*` and `index.ts` (type); it imports only the contracts package |
| Visible dependencies | 5 | Pass | Windows and hints are passed in; no new lookup |
| Interface clarity | 6 | Pass | One subject; the message is identified by application and launch |
| Separation of concerns | 7 | Pass | |
| File placement | 7 | Pass | Beside the SDK's other page services |
| Layout | 7 | Pass | One new file |
| Naming | 8 | Pass | `language` throughout; `GLOSSARY.md` has the term |
| Patch-on-patch | 9 | Pass | None |
| Test scenarios and assertions | 11 | Pass | Whole ordered call list; ready answered at once, so a late listener would fail; origin, window, launch and shape refusals; stop and dispose; switch before the start |
| Fixtures and structure | 11 | Pass | One `testProvider` and one `buildBootstrap` replace repeated literals |
| Stale tests | 11 | Pass | The localization double is gone. AR-001 resolved: language then start message, once each, and the clone error is thrown by the second post |
| Tests outside the picked groups | 11 | Pass | None |
| Test folder and name | 11 | Pass | `autobyteus-application-frontend-sdk/tests/application-language.test.mjs`: folder and name right, listed in the package's `test` script |
| Catalog entries and check | 11 | Pass | No entry needed; IMP-01 OK, 80 groups |
| Group Evaluation | 11 | Pass | `app-sdks` and `app-pages` answered; I compared the first with its file list and the second with its catalog entry; both hold |
| API/E2E readiness | 11 | Pass | Handoff names the cases, fixtures and layers not covered |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement |
| --- | --- | --- | --- | --- | --- | --- |
| `sdk-contracts/src/application-iframe-contract.ts` | 485 | 488 | Pass | Pass (90) | Pass | Pass |
| `ApplicationIframeHost.vue` | 229 | 241 | Pass | Pass | Pass | Pass |
| `frontend-sdk/src/application-language.ts` | 0 | 59 | Pass | Pass | Pass | Pass |
| `application-startup-coordinator.ts` | 116 | 123 | Pass | Pass | Pass | Pass |
| `studio-iframe-bootstrap-provider.ts` | 136 | 140 | Pass | Pass | Pass | Pass |
| `standalone-same-origin-bootstrap-provider.ts` | 84 | 88 | Pass | Pass | Pass | Pass |
| `application-bootstrap-provider.ts`, `application-startup-types.ts`, `index.ts` | 43, 29, 80 | 47, 32, 81 | Pass | Pass | Pass | Pass |

Preliminary classification and required action: none.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No version check or negotiation. `navigator.language` is the approved value of a page nobody told anything (DEC-002) |
| No legacy retention | Pass | |
| Dead code removed in touched files | Pass | The unreachable channel check was removed (C-1); no other found |

Dead, obsolete or legacy items requiring removal: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change: developer guide, SDK README, `GLOSSARY.md`, web `applications.md` and the iframe contract page. Checked against AC-008: how to read the language, the values, standalone, older versions, what is not translated. The two suggestions of the architecture review are in.
- For delivery's documentation sync: `autobyteus-application-sdk-contracts/README.md:80-97` lists only the ready and start events and calls `iframeLaunchId` a "bootstrap correlation id only". The change corrected that wording in the two web documents. The list was already incomplete (links, dictation, viewer), so this is no finding.

## Additional Material Premise Validation

None. The design review recorded none, and no conclusion here rests on a further premise.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 10.0.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-001 (Solution Designer) stands.

## Classification

`N/A`: the review passes.

## Recommended Recipient

- API/E2E engineer (`get_handoff_rules`), then an informational notice to the implementation engineer.

## Residual Risks

- Not run by anyone yet, all planned for API/E2E: AC-001, AC-002, AC-005 and AC-007 on a built node with AutoByteus's own sender; AC-003 on a paired phone. IMP-08 used a simulated host.
- The SDK's fresh packaging and dry-run checks are open, as the handoff says.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`. Material-Premise Gate: `Pass`
- Score: 10.0; no category below 10
- Recommended Recipient: API/E2E engineer
- Notes: no `Low` findings passed with.
