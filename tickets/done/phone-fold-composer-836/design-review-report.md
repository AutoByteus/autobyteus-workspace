# Design Review Report — phone-fold-composer-836 (autobyteus-836): fold the phone's message box into a corner keyboard button

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836/tickets/in-progress/phone-fold-composer-836/requirements-doc.md` (Approved; UC-001…016, AC-001…010, DEC-001…006; UC-011…016 and DEC-006 added in SR-004)
- Upstream Investigation Notes: `…/tickets/in-progress/phone-fold-composer-836/investigation-notes.md` (S-01…08, A-01…09, U-002)
- Upstream Solution Revision Record: `…/tickets/in-progress/phone-fold-composer-836/solution-revision-record.md`
- Reviewed Design Spec: `…/tickets/in-progress/phone-fold-composer-836/design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed: the Product spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md` (TR-001…010, VIS-001…011; approved 315a48e2); the reference implementation in `autobyteus-web-design` (`usePhoneComposerFold.ts`, `AgentEventMonitor.vue`); `product-design-request.md`; `follow-ups.md` (FU-001); `handoff-architecture-review.md`
- Relevant Solution Revision IDs: SR-001…SR-004
- Architecture Review Revision Record: `…/tickets/in-progress/phone-fold-composer-836/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer SR-004, answering ARCH-REV-001 (AR-001…AR-003)
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail, 9.7)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree `codex/phone-fold-composer-836` @ `b8485fcf1b` (no source changes). Reviewed against the skill update of 2026-12-14: the design-path order, the scorecard, and the dependency checks.

## Routing Classification Review

- Task size: `Medium`: two new files and six modified, inside the composer and phone-UI owners.
- Architectural risk: `High`: the static `interactive-widget=resizes-content` changes how every `/mobile` screen meets the on-screen keyboard, in three engines, two of them unverified (U-002).
- Independent Architecture Review required: `Yes`. Design approval: `Not required`, with the founder's delegation recorded; not `Pending`.

## Review Order And Weight

As the template orders it. Most weight on ownership (the fold owner, the stop and waiting rules) and dependencies (a module graph built for this review), and on completeness of the passing-through screens, which is where the High item lives.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. SR-004 adds the keyboard-taking `/mobile` screens as `Passing through` use cases UC-011…016, each with its outcome, and decides the node desktop's refit (DEC-006).
- Approved intent:
  - a plain tap on the phone conversation folds the composer region into a 44 px corner button; the button unfolds it, focused in the same tap (iOS);
  - non-plain taps never fold;
  - Stop shows folded while the run works; a dot shows waiting input (text, files or skill tags);
  - setting-row labels stay whole;
  - the input form is untouched (DEC-004); desktop, iPad and box-less runs are unchanged;
  - with the keyboard up, **every `/mobile` screen keeps its header** (AC-007).
- Scope guardrail confirmed: the desktop composer, send/attach/stop behavior and releases are out of scope. Preserved: UC-007, UC-008, UC-009, and the draft rules.
- Use cases missing from the design, judged against the requirements:
  - Round 1 found the keyboard-taking `/mobile` screens missing (AR-001). Round 2: the pairing paste, New run with its choice and text sheets (also from run Settings and Switch model), application configure, Files search, node desktop Control and the clipboard paste are now UC-011…016, with outcomes, spines (DS-005, DS-007) and the walk 7b.
  - I searched `components/mobile` for `<textarea` and text `<input>` again; the list matches. None missing.
- Statements about existing code, opened at their cited lines:
  - `agentPrimaryAction.ts:23-58` (the Running branch `:29-31`; `hasSendableDraft` `:52-58`) matches.
  - `useComposerTarget.ts:60-79` (`interrupt` → `activeContextStore.interruptGeneration()`) matches. It is a function reading the active-context store, not an "injection" as the Dependency Rules say (AR-003).
  - `AgentEventMonitor.vue:42-53` (`!readOnly`, `owningApplication`, the `composer` slot) and `:117` (`phoneConversation`) match. No host overrides the `composer` slot, so the folded component and the form read the same target (`AgentUserInputForm.vue:40`).
  - `AgentContext.ts:26` (`interruptPending`) matches.
  - `nuxt.config.ts:12` matches.
  - Round 2: the Reuse Check row now names `MobileNodeDesktopClipboard.vue:84-95` and keeps it as a different rule (keep one row in view). That holds: it holds no baseline height and answers no "keyboard showing" question.
  - DEC-006 holds. Control keeps the picture fitted: `usePictureZoom.ts:31-32` ("While the layer is absent (Control) the picture stays fitted, so noVNC's coordinates stay correct"), and a resize resets to fit (`:86`). noVNC scales to its container: `useVncSession.ts:65` `scaleViewport = true`, `:67` `resizeSession = false`. So the refit keeps taps mapped; the walk's tap-point check proves it.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Has Its Spines; Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass (DS-001, DS-001L) | Confirmed | — |
| UC-002 | New | Pass | Pass | Pass (DS-002; synchronous focus) | Confirmed | AR-003 (the field getter, written down) |
| UC-003 | New (guard) | Pass | Pass | Pass (DS-001L, TR-002) | Confirmed | — |
| UC-004 | New | Pass | Pass | Pass (DS-003, DS-003R) | Confirmed | — |
| UC-005 | New | Pass | Pass | Pass (`hasUnsentInput`) | Confirmed | — |
| UC-006 | Changed | Pass | Pass | Pass (DS-004) | Confirmed | — |
| UC-007 | Preserved | Pass | Pass | Pass (Keep rows) | Confirmed | — |
| UC-008 / UC-009 | Preserved | Pass | Pass | Pass (`hasComposer` + availability gate) | Confirmed | — |
| UC-010 | Passing through | Pass | Pass | Pass (DS-004) | Confirmed | — |
| Keyboard, run / New run / Settings (AC-007) | Changed | Pass | Pass | Pass (DS-005) | Confirmed | — |
| UC-011…016: pairing paste, New run and its sheets, application configure, Files search, node desktop Control (DEC-006), clipboard paste | Passing through | Pass | Pass | Pass (DS-005; DS-007 refit return spine attached at DS-005) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product `ui-ux-spec.md` + VIS-001…011 | Pass | Pass | Pass | Pass | Pass (Approved, 315a48e2) | — |
| Reference sweep and emulator walk scripts | Pass | Pass | Pass | Pass | Pass (evidence, adapted in step 7) | — |
| `product-design-request.md`, `follow-ups.md` FU-001 | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | Feature, with a small behavior change; triggers listed | — |
| Root cause evidence-backed | Pass | `No Design Issue Found` in production. The reference's two second owners (O-1, O-2) and its module-level detector are not carried over | — |
| Refactor decision explicit | Pass | `No`, beyond extracting `resolveRunStopAction` | — |
| Supported by sections | Pass | Ownership map, overlap check, removal plan | — |

## Data Contract Verdict

`N/A`: the fold state is screen-local UI state; nothing is stored or exchanged. The viewport meta is page configuration.

## Persisted-Data Transition Verdict

`N/A` (`Not Affected`).

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming Clear? | One Owner Per Node, In Order? | Off-Spine Off Main Line? | Secondary Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 fold | Primary | Pass | Pass | N/A | Pass | Pass | Pass (phone-size rule, keyboard detector) | N/A | Pass |
| DS-001L tap rule | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-001 at `onConversationClick`) | Pass |
| DS-002 unfold | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-003 Stop folded | Primary | Pass | Pass | N/A | Pass | Pass (folded component → composer target → store) | Pass | N/A | Pass |
| DS-003R stop state | Return/Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-003 at `target.interrupt`) | Pass |
| DS-004 rows | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-005 keyboard | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass (UC-002, UC-011…016) |
| DS-007 node-desktop refit | Return/Event | Pass | Pass | N/A | Pass | Pass (`usePictureZoom` / noVNC, existing, unchanged) | Pass | Pass (DS-005 at the layout resize) | Pass |
| DS-006 resets | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-001 at `usePhoneComposerFold`) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `usePhoneComposerFold` | Pass | Pass | Pass | Pass | Only the host sets the fold through the returned handlers |
| Composer target (`interrupt`) | Pass | Pass | Pass | Pass | The folded Stop uses `target.interrupt()`; a direct store call is forbidden |
| `agentPrimaryAction` | Pass | Pass | Pass | Pass | One stop rule, one draft-check module |
| The composer form (DEC-004, untouched) | Pass | Pass — deviation recorded, reason holds | Pass | Pass | The unfold focus reaches the form's only `textarea` through the region. Recorded with its evidence (`AgentUserInputTextArea.vue:14` the only textarea; `ContextFilePathInputArea.vue:9` an input; no `composer` slot users; the phone passes no slots) and a guarding test |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stop rule | Pass | Pass (extract `resolveRunStopAction`) | N/A | Pass | — |
| Waiting input | Pass | Pass (`hasUnsentInput` beside `hasSendableDraft`) | Pass | Pass | — |
| Stop look | Pass | Pass (reuse `MessagePrimaryActionButton`) | N/A | Pass | — |
| Phone size | Pass | Pass | Pass | Pass | `useMobileSplitLayout` decides one pane vs two at 1024 px: a different decision |
| Keyboard showing | Pass | Pass | Pass | Pass | The clipboard's handler is found and kept as a different rule (SR-004) |
| Viewport | Pass | Pass (static mobile-build head) | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Stop state | `agentPrimaryAction.ts:29-31`; reference `PhoneFoldedComposer` | One owner (`resolveRunStopAction`) | Pass | — |
| Interrupt call | `AgentUserInputTextArea.vue:318-323`; folded Stop | One owner (composer target) | Pass (`useComposerTarget.ts:77`) | — |
| Input waiting vs sendable | `hasSendableDraft` (`:57-58`) | Separate, files differ | Pass: the cited lines show files excluded, and "let files alone be sent" touches one | — |
| Box exists | `AgentEventMonitor.vue:42-43` | One owner (`hasComposer`) | Pass | — |
| Keyboard showing | reference module-level detector | One owner (fold instance) | Pass. The clipboard's `visualViewport` handler is a different decision (keep a row in view), not a second owner | — |

## Dependency Graph Verdict

Module graph of the current code, type-only imports included:
- Tool: an import parser over `autobyteus-web` sources (1,465 files; `.ts` and the `<script>` blocks of `.vue`; `~/` and relative paths resolved; multi-line, `import type` and dynamic imports included), at `b8485fcf1b`. The project has no dependency checker (no dependency-cruiser, madge or knip).
- The area's existing modules form no cycle with each other: `AgentEventMonitor`, `AgentUserInputForm`, `AgentUserInputTextArea`, `useComposerTarget`, `activeContextStore`, `agentPrimaryAction`, `MobileRunTargetView` and `MobileSettingRowShell`.
- None of the planned targets (`useComposerTarget.ts`, `agentPrimaryAction.ts` (imports only `AgentStatus.ts`), `MessagePrimaryActionButton.vue`, `mobileRuntime.ts`, `useLocalization.ts`) reaches `AgentEventMonitor.vue`. The two new files are imported only by the monitor. No planned edge closes or extends a cycle.

The planned graph is explicit: `Pass`.
- The edges are named by path with the spine step that uses each, and forbidden shortcuts are listed.
- Round 2 (AR-002 resolved):
  - the monitor keeps its existing edge to `mobileRuntime` (`:117`) and passes `phoneRuntime` in;
  - `usePhoneComposerFold` → `mobileRuntime` is forbidden;
  - `PhoneFoldedComposer` → `useLocalization` and → `@iconify/vue`, and `usePhoneComposerFold` → `vue`, are listed. The two packages reach nothing in the app, so no cycle.
- There is no design pattern beyond Vue's own component events. Collaborators come in as call arguments or through the existing store-reading `useComposerTarget`; no new process-wide binding.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Parser: no target reaches the monitor | — | Pass |
| An edge back against a spine | No | All edges follow DS-001…003 | — | Pass |
| A shared or lower module depending on a feature | No | `agentPrimaryAction` → `AgentStatus` only; components and composables are forbidden for it | — | Pass |
| A boundary bypass | No | The folded Stop → target, not the store | — | Pass |
| A hidden dependency | No | `useComposerTarget` reads the active-context store, as the form already does | — | Pass |
| An unused or missing edge | No | Each edge is used by a spine step | — | Pass |

Each claim in the design about imports, checked with the parser: `Pass` (`agentPrimaryAction` imports no component or composable).

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `usePhoneComposerFold({ phoneRuntime, hasComposer, runId, notDelivered, region, field })`, fully typed | Pass | Pass | Pass (`field` = the region's only textarea; deviation recorded, reason DEC-004 holds) | Low | Pass — deviation recorded, reason holds (design-spec Task Design Health) |
| `PhoneFoldedComposer` prop `controls: string` (the region's `useId()` id, `aria-controls`), emits `unfold` | Pass | Pass | Pass. A stale duplicate row still says "Composer target (injected)" (`design-spec.md:347`; AR-003, Low) | Low | Pass (AR-003, Low) |
| `resolveRunStopAction(status, interruptPending)` | Pass | Pass | Pass | Low | Pass |
| `hasUnsentInput(draft)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. No interface, port, adapter or wrapper only forwards.

## Subsystem / Capability-Area Allocation Verdict

Pass. The fold owner and the folded buttons go in `composables/agentInput` and `components/agentInput`, beside the composer they serve. The rules go in `services/runSubmission`. The rows go in `components/mobile`, and the viewport in the build config.

## Reusable Owned Structures Verdict

Pass. One stop rule shared by two consumers.

## Shared Structure Tightness Verdict

`N/A`: no shared type beyond two functions. Derived consumers: `resolveAgentPrimaryAction`'s Running branch keeps its results, and the row's five users are listed (`Pass`). Vocabulary: "composer region", "fold" and "unfold" are UI words; no glossary entry is needed (`Pass`).

## File Responsibility Mapping Verdict

Pass. One concern per file. `AgentEventMonitor` grows from 143 to about 185 lines, still one host concern.

## Subsystem / Folder / File Placement Verdict

Pass.

## Removal / Decommission Completeness Verdict

Pass. The inline Running branch and the row's 55% cap are replaced; the reference's runtime viewport mutation is not adopted; no dead code in the touched files (export search).

## Legacy / Backward-Compatibility Verdict

Pass. No compatibility path.

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–7 | Pass | Pass | Pass | Pass. Walk 7b covers UC-002 and UC-011…016 in Chrome and the Android app, with a tap-point check; the escalation lists F-1…F-3, none coded speculatively |

## Example Adequacy Verdict

Pass. The folded Stop, the synchronous unfold (with the bad shape: `nextTick` focus) and the static viewport are shown.

## Design Walk Verdict

`Pass`. I repeated the design's walks with the code (round 2):
- UC-001…010, TR-001…010 (TR-005: a send is a tap inside the box, so it never folds), desktop, iPad and box-less runs: all carried by the target spines.
- UC-011…016 through DS-005. For UC-015, the Control keyboard opens in the tap (`MobileNodeDesktop.vue:223-226`), the `h-[100dvh]` screen shrinks, and the picture refits whole (`:261`; `usePictureZoom.ts:31-32,86`). noVNC rescales its coordinates (`useVncSession.ts:65`). The outcome is decided (DEC-006), and the tap-point check proves it.
- UC-016's own `visualViewport` scroll still fires on the resize.

## Material Premise Validation

### P-001 — Typing into the node desktop (Control) on Android Chrome after the viewport change

- Requirement: AC-007 ("every `/mobile` screen keeps its header"); the node desktop's existing Control keyboard (passing through).
- Basis: User. The phone's Computers view → Control → Keyboard (`MobileNodeDesktop.vue:54-57,100-101`).
- Path: `openKeyboard` focuses the hidden textarea inside the tap (`:223-226`); the soft keyboard opens. With `interactive-widget=resizes-content`, the layout viewport shrinks, so the `h-[100dvh]` screen shrinks (`:5-6`). The picture is `object-fit: contain` (`:261`), and `usePictureZoom` returns to fit on a resize (`usePictureZoom.ts:31,86`).
- Reachability: `Reachable` (a supported, shipped feature).
- Consequence: the remote desktop picture shrinks and refits while typing, a change on a preserved screen that the design does not decide. The paste row's own `visualViewport` scrolling (`MobileNodeDesktopClipboard.vue:84-95`) also meets a different viewport behavior.
- Review consequence: AR-001, resolved in SR-004. DEC-006 decides the outcome, the code confirms Control stays fitted with noVNC scaling to its container, and walk 7b checks the tap points.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| — | — | — | None open (AR-001 resolved in SR-004) |

## Review Decision

`Pass`

## Findings

AR-001 and AR-002 are resolved (ARCH-REV-002). One `Low` finding remains, which the review passes with.

### AR-003 — A stale interface row (Low, category 7)

- Type: Design Impact (writing). It changes nothing that is built.
- The problem:
  - The Interface Boundary Mapping still has the old row "`PhoneFoldedComposer` props `{ controls }`, emits `unfold` | … | Composer target (injected)" (`design-spec.md:347`), beside the corrected row above it (`:346`).
  - The Collaborators note (`:339`) correctly says `useComposerTarget` is a function that reads the stores, not an injection.
  - The rest of AR-003 is resolved: `controls` and `field` are defined, and the DOM coupling is recorded with its reason and test.
- Required update: delete the stale row. Implementation follows `:339` and `:346`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (AR-001 resolved) |
| 2 | Data Contract And Persisted Data | N/A (nothing stored or exchanged) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — (AR-002 resolved) |
| 7 | Interface Boundaries | 9.5 | AR-003 (Low) |
| 8 | Shared Structures | 10 (carried from ARCH-REV-001) | — |
| 9 | Owner-To-File Mapping | 10 (carried from ARCH-REV-001) | — |
| 10 | Removal And Legacy | 10 | — (FU-002, the dead `ToolCallRejectionModal.vue`, is outside the touched files: correctly a follow-up) |
| 11 | Design Walk | 10 | — |

- Overall: 9.95 / 10 (10 applicable categories).
- Pass bar: 9.5 in every applicable category, met. No `Medium` or `High` is open, and there is one `Low` (AR-003).

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (`/implementation_engineer`).

## Residual Risks

- U-002 (Android app WebView, iOS WKWebView) is verified only in step 7. WebKit does not implement `interactive-widget`, so on iOS the meta is expected to have no effect, and step 7c's header check is the real proof.
- The acts-on-tap list may miss a feed control; the sweep taps every control, as the design says.
- The real-iPhone keyboard check is the founder's (DEC-005).

## Latest Authoritative Result

- Review Decision: `Pass` (round 2, SR-004)
- Material-Premise Gate: `Pass` (P-001 Reachable; DEC-006 decides it, and the code confirms it)
- Score: overall 9.95/10. Below 10: category 7 at 9.5 (AR-003, Low: the stale row at `design-spec.md:347`).
- Notes:
  - Ready for implementation in the stated sequence.
  - The High item is proven in step 7, with the escalation fallbacks F-1…F-3 decided in the design.
  - No release; the founder checks on his phone first.
