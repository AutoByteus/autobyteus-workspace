# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md`
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2. Trigger: SR-002, commit `f5ecf29a01`, answering AR-001 to AR-003
- Prior Review Round Reviewed: 1. Latest Authoritative Round: 2
- Current-State Evidence Basis: all files the design touches, read in full; the SDK's import graph; the chat of this commit run in Chrome: `evidence/architecture-review-round-1.txt` ("Evidence 1.n") and `architecture-review-round-2.txt` ("Evidence 2.n"). The base code is unchanged since round 1

Paths without a package are in `autobyteus-application-frontend-sdk/src/`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Classification rationale reviewed: new public members of the published SDK; the chat's model keeps facts in place of words
- Independent Architecture Review required: `Yes`. Design approval by the user: `Not required`
- Correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved intent: the chat, the viewer and the startup screen are in the page's language, English or Simplified Chinese, and change with it in place. An application can give another language and change its own chat texts.
- Scope guardrail confirmed: yes. Texts the node, a runtime, a model or the agent sends stay as sent; the node's sentence under "Agent runtime changed" is FU-001; no release.
- Findings traceable to approved IDs: `Yes`
- Remaining material ambiguity: none. Use cases missing from the design: none.

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass: the SDK's own failures are marked where they are made and worded by the chat | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass: the viewer shows end reasons as codes, never an error's text | Confirmed | None |
| UC-003 | New | Pass | Pass | Pass | Confirmed | None |
| UC-004 | New | Pass | Pass | Pass: the first visible entry is held | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass | Confirmed | None |
| UC-006 | New | Pass | Pass | Pass | Confirmed | None |
| UC-007 | New | Pass | Pass | Pass | Confirmed | None |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

`N/A`: the package has no supplements.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Feature | None |
| Root cause explicit | Pass | The chat stores finished words. Confirmed in `agent-chat-model.ts`, `agent-chat-switch.ts`, `model-picker.ts` | None |
| Refactor decision explicit | Pass | `Yes`, facts in place of words | None |
| Decision supported | Pass | It is the right correction, now with `loadError` and `PickerState.error` | None |

## Data Contract Verdict

| Contract | Meaning, Writer, Reader | Lifecycle | Flows Walked, Example | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- |
| `language` option | Pass | Pass: the part stops only its own listening | Pass | Pass | Pass |
| `setTexts`, `AgentChatTexts` | Pass: not given, `undefined` and given are told apart, and stated | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

`N/A`: nothing is stored.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Naming | One Owner Per Node, Call Order | Off-Spine Off Main Line | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass: the failure is drawn before the language is dropped | Pass | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Chat and viewer handles | Pass | Pass: tables and `languageFor` are not exported | Pass | Pass | |
| The client's language | Pass | Pass: `WeakMap`, as `offerVoiceInput` | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Language beside the client | Pass | Pass | N/A | Pass | |
| Tag rule | Pass | Pass | Pass | Pass | The published SDK cannot import the web |
| Chinese words | Pass | Pass | Pass | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| The page's language now | Language source; parts | One owner | Pass | None |
| Tag to `en` / `zh-CN` | Web; SDK | Separate | Pass: a language added to one does not add it to the other | None |
| The application's own texts | Options; view | One owner after mount | Pass | None |
| The failed-turn card's words | Web; SDK | Separate | Pass: shipped separately | None |
| Who wrote an error's sentence | `sdk-failure.ts` | One owner | Pass: the maker marks it. The code is no sign: the server sends `INPUT_REJECTED` with its own reason (`application-agent-communication-session.ts:297`) | None |
| The outcomes of Continue and Switch | `conversation-actions.ts` | One owner | Pass: the table has to cover the list | None |

## Dependency Graph Verdict

Module graph: TypeScript parser over `src`, type imports included, 46 files. No cycle today, and none with SR-002's planned imports (Evidence 2.1). The move of `Outcome` is needed for that: with today's edge `conversation-actions.ts → agent-chat-switch.ts` left in, six pairs would form a cycle through the texts file. The design removes that edge.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends It? | Evidence | Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | Evidence 2.1 | — | Pass |
| Edge back against a spine | No | — | — | Pass |
| Shared module depending on a feature | No | `shown-language.ts` and `sdk-failure.ts` import nothing | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | The current table is an argument | — | Pass |
| Unused or missing edge | No | — | — | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Generic Risk | Verdict |
| --- | --- | --- | --- | --- |
| `language` on both parts | Pass | Pass | Low: startup's own shape | Pass |
| `setTexts` | Pass | Pass | Low | Pass |
| `offerLanguage`, `languageFor` | Pass | Pass | Low | Pass |
| `shownLanguageOf`, `dateLocaleOf` | Pass | Pass | Low | Pass |
| `sdkFailure`, `sdkFailureOf`, `chatReasonOf` | Pass | Pass | Low: the errors' public shape stays | Pass |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

`Pass`: frontend SDK only.

## Reusable Owned Structures And Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `ShownLanguage` and its two functions | Pass | Pass | Pass | |
| Items, step, refusal as facts | Pass | Pass | Pass | Every stored word of the model, the card and the header picker is covered |
| `ChatReason` | Pass: sent text, or one of the SDK's failures | Pass | Pass | One shape in all four places |

Vocabulary: `Pass`; the term goes into `GLOSSARY.md`.

## File Responsibility Mapping And Placement Verdict

`Pass`: one texts file beside each part, the tag rule in its own file, the SDK's failures in theirs, no over-splitting.

## Removal / Decommission And Legacy Verdict

`Pass`: `T`, the dictation tables, `defaultErrorDescription`, `ENDS`' texts and `readCopy`'s copy are named with their replacement, and so are the failure sentences in the three client files. No compatibility path.

## Change / Refactor Safety And Example Adequacy Verdict

| Area | Result | Notes |
| --- | --- | --- |
| Sequence | Pass | Facts first with English only, so today's tests guard the step |
| Examples | Pass | Table, application code, three avoided shapes |

## Design Walk Verdict

`Pass`. Repeated for the changed parts:

- Node not reachable: load, picker, send, stop, switch with and without Continue. Each error keeps its identity up to the chat, so the mark is found; each has Chinese words.
- The node refuses a message with its own reason: not marked, shown as sent.
- SDK errors left unmarked: `CONNECTION_ABORTED` never shows. "The application transport does not support agent conversations." needs a transport that no part of the product makes.
- A switch while scrolled up with five step lists open above: with the planned holding patched into today's view the first visible entry moves 0 px, there and back, at 1280 and 320 px; with the same `scrollTop` it moves 280 px (Evidence 2.2).
- Valid from round 1: startup, own language, `setTexts` with each key, another conversation, dispose, viewer in control and ended.

## Material Premise Validation

| Finding | Premise | Trigger And Path | Result |
| --- | --- | --- | --- |
| AR-001 | The node cannot be reached while a chat is shown | The chat has a state and a "Try again" for it; AC-001 lists "not loaded" and "both error kinds". `request` → `unavailable()` → `loadError` | Reachable; run in Chrome (round 1) |
| AR-002 | The user reads higher up with a step list open, and switches in Settings | A supported button opens the list; AC-004 has the switch while scrolled up; hidden pages keep their layout | Reachable; run in Chrome |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. No open finding.

## Findings

None open.

| Finding | Round 1 | Now | Verified in |
| --- | --- | --- | --- |
| AR-001: some of the reasons shown in the chat are the SDK's own English sentences | Medium | Resolved | Design spec: "The SDK's own failures", `ChatReason`, the four Chinese sentences, `describeError`'s `message`, the test with the real clients; AC-001. I compared the table with every place the three client files make an error |
| AR-002: the same scroll offset is not the same reading position | Medium | Resolved | DS-002, `drawTexts` in the Guidance, the browser check with wrapping words; AC-004; Evidence 2.2 |
| AR-003: two dependencies are not written down | Low | Resolved | Dependency Rules; `Refusal` and `Outcome` in `conversation-actions.ts`; Evidence 2.1 |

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
| 11 | `Design Walk` | 10 | — |

Overall: 10.0. Lowest: 10. Categories 1, 6 and 11 scored again; 5, 7, 8, 9 and 10 checked for the changed parts; 2, 3 and 4 carried from ARCH-REV-001.

## Classification

None: no open finding. AC-001 and AC-004 say more exactly what they meant; no approved behavior changed.

## Recommended Recipient

`/implementation_engineer`

## Residual Risks And Suggestions (Not Findings)

- **The node sends some of the same fixed sentences** (`application-agent-communication-models.ts`), for example when its own stream fails. Those stay English in a Chinese chat, as sent text. The scope guardrail says so; a tester who sees one should first look who wrote it.
- **`Outcome` moves in the same step as the texts file is added**, or the build has a cycle for that moment.
- `Refusal` does not hold `switch_refused`, so in the table that sentence stands beside `refusal`, not in it as in the short example.
- Not run by anyone yet: a built node, the desktop app and a phone. That is API/E2E's work.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0; no category below 10
- Notes: ready for implementation; no condition
