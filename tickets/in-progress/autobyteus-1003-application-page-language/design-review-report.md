# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`, `probes/`, `evidence/`
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1. Trigger: initial package, commit `7e58f6dff1`
- Prior Review Round Reviewed: none. Latest Authoritative Round: 1
- Current-State Evidence Basis: the worktree's code, and the package's prototype run on `origin/personal` `4e280e8809` (with SDK 0.10.0) in a throwaway clone: `evidence/architecture-review-round-1.txt`

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: a new message in the public contract between AutoByteus and separately built pages
- Independent Architecture Review required: `Yes`. Design approval by the user: `Not required`
- Correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved intent: a page knows AutoByteus's language before its first own screen and hears each switch without a reload; standalone gives the browser's language; pages of earlier SDKs are unchanged.
- Scope guardrail confirmed: yes. The SDK's ready-made parts (FU-001), translating applications, the backend and any release are outside.
- Findings traceable to approved IDs: `Yes`
- Remaining material ambiguity: none. Use cases missing from the design: none. I looked for Reload page, Retry, a page kept hidden, a switch while loading, "System", the phone, and a page left before it started.
- Statements opened in the code:
  - Exact keys of the start message: `application-iframe-contract.ts:182`, `:429`.
  - Pages ignore unknown events: `studio-iframe-bootstrap-provider.ts:78`. The check came with the first provider for contract 4 (`247795f5f4`), so it holds for pages of every SDK, not only 0.9.1.
  - The start message is posted once per launch: `ApplicationIframeHost.vue:82-102`.
  - A kept page stays mounted: `fullMode/ApplicationKeptPage.vue`, held by `layouts/default.vue:49`, also while Settings is shown.
  - Phone and desktop use the same component: `MobileApplicationHost.vue`.
  - The interface waits until the language is known: `AppLocalizationGate.vue`.

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass (DS-002) | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass (DS-001, DS-002) | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass (DS-001) | Confirmed | None |
| UC-005 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Browser probe and its evidence | Pass | Pass | Pass | Pass | Pass | None |
| Host probe | Pass | Pass | Pass | Pass | Pass | None |
| Prototype diff | Pass | Pass | Pass | Pass: applies cleanly to today's `origin/personal` | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Feature | None |
| Root cause explicit | Pass | `No Design Issue Found`: one owner of the frame's messages, three earlier events added the same way | None |
| Refactor decision explicit | Pass | `No` | None |
| Decision supported | Pass | The change extends existing owners | None |

## Data Contract Verdict

| Message | Fields: Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Example | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus.application.host.language` | Pass | Pass | Pass | Pass: published SDK 0.9.1, two browser engines | Pass | Pass |

## Persisted-Data Transition Verdict

`N/A`: nothing is stored.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node, Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass: the page listens before it says it is ready | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationIframeHost` | Pass | Pass | Pass: `ApplicationSurface` may not send it | Pass | One sender |
| `context.language` | Pass | Pass: `dispose` is not in the public type | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Messages to the page | Pass | Pass | N/A | Pass | Extended |
| Language in the SDK | Pass | Pass | Pass | Pass | My search found no owner either. The extension page's `setLanguage` is Voice Input's own setting, another subject |
| AutoByteus's language | Pass | Pass | N/A | Pass | `resolvedLocale` |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| The language now | `localizationRuntime.ts`; the page's source | One owner; the page holds what it was told | Pass | None |
| "Is this message for this page" | `application-voice-input.ts`, `host-computer-viewer.ts`, new file | Separate, each reads its own event | Pass: the shared rule is `doesApplicationHostOriginMatch` | None |
| The system language | `systemLocaleResolver.ts`; `navigator.language` in the page | Separate | Pass: the web maps to its own two languages, a page may have others. A new AutoByteus language changes only the first | None |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs` and a TypeScript import parser, base `4e280e8809` with the prototype. No new reciprocal folder pair. `application-language.ts` imports only the contracts package and is on no file cycle.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends It? | Evidence | Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | Checker exit 0 | — | Pass |
| Edge back against a spine | No | — | — | Pass |
| Shared module depending on a feature | No | — | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | `useLocalization` is already used in this component; the gate mounts it only when the language is known | — | Pass |
| Unused or missing edge | No | — | — | Pass |

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ApplicationLanguage` | Pass | Pass | N/A | Low | Pass |
| `ApplicationBootstrapProvider.createLanguage` | Pass | Pass | N/A | Low | Pass |
| The envelope's maker and check | Pass | Pass | Pass: application and launch | Low | Pass |

Empty indirection check: `Pass`. Two implementations with a real difference; the one inside AutoByteus holds state and listeners.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Contracts, frontend SDK, web applications | Pass | Pass | Pass | Pass | All extended |

## Reusable Owned Structures Verdict

| Repeated Logic | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Listen, check, tell listeners | Pass | N/A | N/A | Pass | See Ownership Overlap |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | No Overlap | Variants | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Language payload | Pass | Pass | Pass | N/A | Pass | |
| Start context | Pass | Pass | Pass | N/A | Pass | In the repository only the coordinator builds it |

Derived consumers: `Pass`. Vocabulary: `Pass`; the term goes into `GLOSSARY.md`.

## File Responsibility Mapping And Placement Verdict

| File | Singular | Right Owner | Placement Clear | Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `src/application-language.ts` | Pass | Pass | Pass: beside `application-voice-input.ts` | Low | Pass | |
| Startup files, contract file, `ApplicationIframeHost.vue` | Pass | Pass | Pass | Low | Pass | |
| Documents | Pass | Pass | Pass | Low | Pass | |

## Removal / Decommission And Legacy Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Dead code in touched files | Pass | N/A | Pass | Pass | I saw none in the files I read |
| Compatibility paths | Pass | N/A | Pass | Pass | `navigator.language` is the value of a page nobody told anything; standalone needs it |

## Change / Refactor Safety And Example Adequacy Verdict

| Area | Result | Notes |
| --- | --- | --- |
| Sequence | Pass | `origin/personal` first; SDK 0.10.0 has landed there and the prototype applies on top |
| Examples | Pass | Message, application code and three avoided shapes |

## Design Walk Verdict

`Pass`. I repeated each walk on the code and ran the ones that depend on order:

- Started in Chinese, then switched: `zh-CN`, then `en`.
- Switched before `onBootstrapped` ran: `current()` is already the new language.
- Switch and start in the same tick: the page gets the old language, the start, then the new language, and ends right.
- Another launch, origin or window: ignored. After `dispose()`: no call, no listener left.
- "System" with the same result: no message.
- The web typecheck, which the package had not run, passes with the prototype: 0 production errors, test-file errors at the baseline, 91 seconds, no memory abort.

## Material Premise Validation

None: no finding and no mechanism rests on an assumed scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — One test needs its expectation changed, not only its double

- Type: `Design Impact` (writing). Severity: `Low`. Category 11
- Protects: AC-002 (order of the messages). Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: the investigation notes and the handoff say the two failures in `ApplicationIframeHost.spec.ts` come only from the `useLocalization` double without `resolvedLocale`, and the file mapping lists only that. With the double fixed, "posts bootstrap only when instructed" still fails.
- Evidence: line 165 expects one `postMessage` call; there are now two, the language and the start message.
- Required update: implementation changes that test to expect the language first, then the start message once. No new design round.
- Recommended recipient: implementation engineer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 9.5 | AR-001 |

Overall: 10.0 (9.95 before rounding). Lowest: 9.5.

## Residual Risks And Suggestions (Not Findings)

- **Browser tags in the guide.** A standalone page can get `en-US`, `zh` or `zh-TW`, and the example matches tags exactly. For an application whose own default is Chinese, `en-US` would then show Chinese. One sentence helps: compare the part before the hyphen when the full tag has no texts.
- **The message cannot grow.** Its reader accepts exactly these keys, like the other events, so a page built with this SDK would ignore the whole message if a key were added later. A later need gets its own message.
- **`applications.md`, "Application Surface Ownership"** says `ApplicationIframeHost.vue` only posts the start message. Mention the language there too when the planned lines are added.
- Not run by anyone yet: a built node, the desktop app and a phone. That is API/E2E's work (AC-001 to AC-003, AC-005).
