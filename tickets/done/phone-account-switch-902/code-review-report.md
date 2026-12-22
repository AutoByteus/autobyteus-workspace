# Code Review Report

`T/` is this ticket's folder, `W/` is `autobyteus-web/`, `S/` is `autobyteus-server-ts/src/`.

## Round 3: CR-002 Is Withdrawn (CRR-003, latest)

- Trigger: `API-REV-002`. The user, 2026-12-22, on the failing sequence: "Why are you assuming this case will exist? … Why would I
  even do that? Am I fast enough to do that?" (read in the API/E2E Engineer's journal).
- Decision: CR-002 is withdrawn. C-7 is now `Reject`: `Technically Possible but Unsupported/Contrived`.
- Why: the harm needs a second switch, to a third account, at the computer within about a minute after a switch on the phone. Each
  action alone is supported; that does not make the two together something a person does. I called the sequence "ordinary" without
  any evidence for it, and the user says that he would not do it. The switch was also held for 15 s by the test; a real one was
  never timed.
- What stays true: the browser can send one tap twice (cause below, confirmed), and E-11's "sent once" is wrong. Alone it changes
  nothing: the node already uses that account and stops only runs on another one. It is follow-up `FU-902-09`.
- Result: the `Pass` of CRR-001 stands again, with CR-001 (Low) open. Category 1 is back at 10, because its finding is withdrawn, not
  because code changed.
- Consequence for the design: SR-012, made for CR-002, was withdrawn by the Solution Designer (SR-013) before any of it was built.
  The design of SR-010 stands. The user can still ask for the change.
- The test-code review is in `api-e2e-test-review-report.md`.

## Round 2: Failure-Origin Review Of API-F-001 (CRR-002, replaced by round 3)

- Review Entry Point: `API/E2E Failure-Origin Review`; the source review below is round 1 (CRR-001). Only the affected finding,
  category 1 and the result were changed.
- Trigger: API/E2E Engineer, `API-REV-001`, Fail; `T/api-e2e-execution-coverage-report.md`, `T/api-e2e-coverage-investigation.md`, `T/api-e2e-revision-record.md`
- Failing case: `API-13` / `MSP-902-16`; `AC-007`, `REQ-002`
- Commands: `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-902-16 --output-dir=<fresh>`; device step `away-computer-switches` (`T/evidence/api-e2e/API-08-android.mjs.txt`)
- Evidence read: `T/evidence/api-e2e/API-13-android-away-run1` to `run7.json`, `API-13-MSP-902-16-relay.json`, `API-02-phone-probe-run.log`. Nothing was rerun: the evidence is clear.
- Tested product sources are those of IR-001 (`602a31858a`); only tests and `TESTING.md` changed since.

**Does the scenario stand?** Yes. Each step is ordinary: the person switches on the phone, puts it away while agents are being
stopped, chooses another account at the computer, opens the phone later. It is the scenario of MP-1 and of `AC-007`, reached
through the phone's page life, not made by the test. The approved result is that the last choice by hand stands
(`REQ-002`: "Nothing switches … by itself").

**Cause, confirmed**

1. The page sends once. `send()` is called only by `switchTo`, that only by the question's Switch, and the Apollo client has no
   retry. So the second request is not the page's.
2. The browser sends the second one. Chromium repeats a request when its connection fails before any answer and the
   connection had been used before; it does not look at the method, so a `POST` is repeated too
   (`net/http/http_network_transaction.cc`, `ShouldResendRequest`, `HandleIOError`). This confirms the API/E2E Engineer's
   inference. The relay log fits: link 36 is closed at 23139 ms with no answer, link 43 carries the same request at 23139 ms.
3. On Android the system closes the connections of an app that was left, about 6 s later, and the repeat goes out about 1.5 s
   after the app is opened again (runs 1, 3 to 6).
4. The node cannot tell a repeat from a new choice. `useAgentRuntimeAccount(runtimeKind, accountId)` carries nothing about
   when or from which account it was chosen, so `useAccount` writes the account and stops the runs on the other one.

**Origin:** the design. Its evidence table takes from "the Apollo client has no retry" (E-11) that "a switch is sent once",
remaining uncertainty "None". That is not true in a browser. K-1 covers a request that arrives late once, not one the node
runs a second time. The implementation follows the design. The test is right and states the approved behavior.

**Could the source review have caught it?** Partly, and it should have asked. No line of the diff shows it, but round 1 traced
only the page's own code for a switch that is never answered (S-2) and accepted "sent once" without asking what the browser does.
The harm needs two facts, a repeat and a later choice; the second was already known from MP-1.

**Not explained:** why two runs of about 5 minutes were not repeated. It does not change the classification.

**What the design revision has to settle** (for its owner; no option was tried):

- Ending the request in the page when it counts as lost and when the page is hidden: small, and it fits both failing sequences.
  It leaves a gap: a connection that breaks with the app in front, before the request counts as lost (up to about 16 s), can
  still be repeated.
- Letting the node recognise a repeat closes that gap and can cover the desktop's identical call. A comparison with the account
  the person saw misses one case, A → B → A and then the repeat; an ID per tap does not. Either one changes the operation's
  contract and `useAccount`, which the design names as its escalation trigger.
- By reading: the answer the page gets may be the repeat's. If the first send still runs, that is `AGENT_RUNTIME_BUSY`: a *known*
  answer, so rule 3 settles without looking at `accountChangeInProgress`, and the note can say "busy with another account
  change" about the person's own switch until it ends. The settle rule must cover this.
- The desktop's Switch (`W/composables/settings/useAgentRuntimes.ts`) sends the same operation without protection. If the chosen
  fix does not cover it, record it as a follow-up.

## Review Round Meta (round 1)

- Review Entry Point: `Implementation Review`
- Requirements Doc: `T/requirements-doc.md`
- Investigation Notes: `T/investigation-notes.md` (used through the design spec and the design review, not re-read in full)
- Solution Revision Record: `T/solution-revision-record.md` (index)
- Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-account-switch-902/ui-ux-spec.md`; `T/evidence/design/*`; `T/follow-ups.md`
- Relevant Solution Revision IDs: `SR-010`
- Design Review Report: `T/design-review-report.md`; Architecture Review Revision Record: `T/architecture-review-revision-record.md`; `ARCH-REV-002`
- Implementation Handoff: `T/implementation-handoff.md`; Implementation Revision Record: `T/implementation-revision-record.md`; `IR-001`
- Code Review Revision Record: `T/code-review-revision-record.md`
- Code Review Revision ID of this round: `CRR-001`
- Review Round: `1`; Latest Authoritative Round: `3` (above)
- Review Scope: `Full Review`; Review Scope Evidence: `N/A` (round 1)
- Trigger: Implementation Engineer, IR-001 ready for source review
- Prior Review Round Reviewed: `None`
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`; selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. One read-only contract field, no change to `useAccount`, nothing
  stored on the phone. The risk is the settle rule over an unreliable link. No correction.

## Review Scope

- Reviewed: `git diff e19bc82c07 602a31858a`, all product sources, texts, documents and changed tests.
- Traced most closely: `W/composables/mobile/useMobileAccounts.ts`, `W/components/mobile/accounts/*`,
  `TurnFailureSegment.vue`, `nodeRuntimeReading.ts`, `S/.../runtime-account-actions.ts` `change()` (the flag's lifetime),
  `S/api/graphql/types/agent-runtimes.ts`.
- Commands run by this review: diffs, reading, one value-import walk (below). No suite was rerun: product sources are unchanged
  since the recorded runs and no finding needs another run.
- Exclusions: temporary probe output; vendor behavior; the merge with `origin/personal` `08e2a74b86` (not made yet).

## Use Cases And Behavior Basis

- Approved requirements basis understood: `Yes`: a switch by hand on the phone, only among accounts already signed in on the
  computer; nothing is claimed about a switch before the node says it. Sign-in, add and remove stay on the computer.
- Design's use cases and paths verified against the implementation: `Yes`
- Design review confirmed: round 2, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: `None`; remaining ambiguity: `None`
- Round 3: all use cases are `Confirmed`; the sequence of API-F-001 is not one of them.

| UC ID | Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | `Confirmed` | `MobileMenu` → `openAccounts` → `MobilePairedShell` → `MobileAccounts`. `useMobileAccounts` clears the old list, reads at once, checks sign-ins, reads again 3 s after each reading; stops when hidden or left with nothing pending | — |
| UC-002 | `Confirmed` | Line → `MobileSwitchConfirm` (Cancel focused) → `switchTo` → `useAgentRuntimeAccount` → `readNow` → a reading begun after the answer settles it → note | — |
| UC-003 | `Confirmed` | Server path untouched; MSP-902-2 shows an old chat's next message on the new account | — |
| UC-004 | `Confirmed` | `settle` → `forgetNodeRuntimeReading` → version changes → an open card reads again and keeps its text until then | — |
| UC-005 | `Confirmed` | `send` separates the node's reply (a GraphQL error is one) from a lost one; `take` settles a lost one only with `accountChangeInProgress = false`; `noteOf` has one row per outcome | — |
| UC-006 | `Confirmed` | `MobileRuntimeAccounts.canSwitch`: signed in, checked, not in use, not signing in, nothing pending | — |
| UC-007 | `Confirmed` | `TurnFailureSegment` → `phoneNavigation.openAccounts()`; Back returns to the chat | — |
| UC-008 | `Confirmed` | Each opening reads afresh; `take` drops a note when another account is active | — |

The flag's lifetime, traced: `change()` sets `row.changingAccount` before its first `await` and clears it in `finally`; `useAccount`
and `removeAccount` are its callers; `list()` reads the same field. So "false" means no Switch or Remove runs, as the settle rule
needs, and `checkAll` leaves such a row alone, so the phone's own check cannot disturb a running switch.

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Path / Lifecycle | Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, 002, 004, 006 to 008 | User | Person away from the computer | Move a runtime to another signed-in account and go on | Run list menu, or Open Accounts on a card | Normal | As traced above | Node's account changes, screen and card say so | REQ-001 to 004, 007, 008 | `Supported Normal Scenario` | Use |
| S-2 | UC-005 | System | Phone's connection | The link drops, or the app goes to the background, during a switch | iOS / Android page life, Wi-Fi | Explicit Edge | `send` rejects or never answers → `lost` → readings with the flag | Nothing claimed until the node says | REQ-005, AC-004, MP-1 | `Supported Explicit Edge Scenario` | Use |
| S-3 | UC-005 | User | Person at the computer | Changes the same runtime's account meanwhile | Desktop Agent Runtimes page | Explicit Edge | Node answers `AGENT_RUNTIME_BUSY`, or another account is active later | "busy", or no note; the list is right | AC-003, AC-007 | `Supported Explicit Edge Scenario` | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | At depth 3 the cyclic folder group grows by `components/settings/agent-runtimes` and `components/workspace/tools` (asked for my judgment) | Core Principle 11; design's Dependency Rules | — | A cycle would mean that a file of the desktop page reaches the phone | `IMP-06-repo-checks.log`: 0 new reciprocal pairs. Import walk: `agentRuntimesPresentation.ts` imports one type and no value; `nodeRuntimeReading.ts` reaches 11 files, none of the phone | `Reject` | — | The two edges are the planned ones, and no file cycle arises. The group grows only because folders are counted as a whole: the two folders already led into it, and now something in it leads to them. The design's "cyclic already" is exact at depth 2 only; the handoff records it. No action |
| C-2 | The card asks `isMobileRemoteAccessRuntime()` instead of `route.path` (asked for my judgment) | S-1, UC-007 | A person opens a signed-out chat in the built phone app | Before, the built page (base `/mobile/`, route `/`) offered "Open Agent Runtimes", a page it does not have; Open Accounts could not be shown | `mobileRuntime.ts`; MSP-902-6 on the built page | `Reject` as a finding | — | Needed for UC-007, in a file the ticket changes, through the existing owner of "on the phone". In scope and right |
| C-3 | New comments say the readings are forgotten after "a successful Use" and "another account came into use" | Readable contract of an exported value | — | The phone forgets them whenever a switch is settled, a refused or lost one too; a reader could rely on "another account is in use" | `W/services/runContinuation/nodeRuntimeReading.ts:17`, `TurnFailureSegment.vue:139`; `useMobileAccounts.ts:98` | `Promote` | `This ticket` | Wording only: CR-001, Low |
| C-4 | The question sheet has no focus trap, and after Switch the focused line is no longer a button | S-1 | An external keyboard on a tablet | Focus goes to the page | `MobileSwitchConfirm.vue`, `MobileApplicationLinkConfirm.vue` | `Reject` | — | The same as the phone's existing confirmation, which returns no focus at all; no requirement asks for more |
| C-5 | Two quiet readings make a switch without an answer "lost" | S-2 | A request that hangs | Without the rule a hanging request would leave "Switching…" for ever | `take`; specs "hanging request" | `Reject` | — | The mechanism is the approved rule (DD-5) and has a supported trigger |
| C-7 | The browser can repeat the phone's switch request, and the node runs it again over a later choice (round 2) | S-2 with S-3; REQ-002, AC-007 | The phone is put away during a switch; the computer chooses another account | The computer's choice is replaced and its agent stopped, with nothing tapped | API-13, runs 1, 3 to 6; MSP-902-16; Chromium source | `Reject` (round 3; `Promote` in round 2) | Follow-up `FU-902-09` | No one is known to do both within a minute; the user says he would not |
| C-6 | A pending switch keeps the earlier list when the screen opens again | S-2 | The person leaves and returns during a switch | An old list for one reading | `watch(open)`; the runtime is shown as pending or neutral | `Reject` | — | Needed to show "Switching…"; the next reading replaces it |

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass` | Use-case table; every row of the note table traced in `noteOf`, `take`, `miss` | None |
| Behavior-defining supplemental artifacts | 1 | `Pass` | Texts, looks and states compared with `ui-ux-spec.md`; screenshots of the question, the signed-out card and Largest at 360 px looked at | None |
| Data contract | 2 | `Pass` | One new field, written from `row.changingAccount`, read once in `take`. `RuntimeAccountsStatus` is a `Pick` of the existing type | None |
| Persisted-data decision | 2 | `Pass` | `Not Affected`; the phone stores nothing | None |
| Reusable owned structures | 2 | `Pass` | Look and name of an account moved to `agentRuntimesPresentation.ts` and used by both pages | None |
| Shared-structure tightness | 2 | `Pass` | `MobileSwitchNote` is a union with only each outcome's own fields | None |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to 005 as designed; settling happens only in `take` | None |
| Off-spine concerns | 3 | `Pass` | Connection check and card refresh hang off `link` and `settle` | None |
| Design health assessment | 4 | `Pass` | Refactor limited to DD-2, DD-6, DD-9 | None |
| Ownership | 4 | `Pass` | The node owns the account in use; `useMobileAccounts` owns reading, timer and settling; the shell owns the connection state | None |
| Existing capability reuse | 4 | `Pass` | Existing operations, screen bar, navigation, texts | None |
| Repeated coordination | 4 | `Pass` | `None` repeated | None |
| Duplication | 4 | `Pass` | The phone's `lookOf` adds only the phone's own states around `accountLook` | None |
| Empty indirection | 4 | `Pass` | None added | None |
| Authoritative Boundary Rule | 4 | `Pass` | Screens use the composable only; the card uses `useMobileNavigation` only | None |
| Dependency graph | 5 | `Pass` | `IMP-06`: 0 new reciprocal pairs; both review notes are planned edges (C-1); no forbidden edge of the design is present | None |
| Visible dependencies | 5 | `Pass` | `open` and `pageVisible` are passed in; no new process-wide binding | None |
| Interface clarity | 6 | `Pass` | `key` is a field resolver: same schema, looked up only when selected. `toAgentRuntime` has no other caller | None |
| Separation of concerns | 7 | `Pass` | Reading, list, runtime section and question are four files with one job each | None |
| File placement | 7 | `Pass` | `accounts/`, `common/`, `runList/` as designed | None |
| Flat vs over-split | 7 | `Pass` | — | None |
| Naming | 8 | `Pass` | "Switch", "account", "in use" as on the desktop; one unclear comment, CR-001 | CR-001 |
| Patch-on-patch | 9 | `Pass` | — | None |
| Test scenarios and assertions | 11 | `Pass` | The stand-in node plays the change as `useAccount` does it; 17 outcomes and one control that shows why the flag is needed | None |
| Fixtures and helpers | 11 | `Pass` | — | None |
| Stale tests | 11 | `Pass` | `MobileOnThisPhoneMenu.spec.ts` replaced; no old test ID or text key left outside `tickets/` | None |
| Tests changed outside the picked groups | 11 | `Pass` | `None` | None |
| Folder and name of added or moved tests | 11 | `Pass` | `useMobileAccounts`, `MobileAccounts`, `MobileMenu`, `agentRuntimesPresentation` specs, `mobile-accounts-902-cases.mjs`: right | None |
| Catalog entries and check | 11 | `Pass` | No new group; `check:test-catalog` OK (`IMP-06`) | None |
| API/E2E readiness | 11 | `Pass` | Ten built-page cases; open points listed in the handoff | None |

## Source File Size And Structure Audit

Non-empty lines. Files with an import path change only are left out.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/.../agent-runtime-status-service.ts` | 433 | 434 | `Pass` | No | Right | Right | — | None |
| `S/api/graphql/types/agent-runtimes.ts` | 286 | 294 | `Pass` | No | Right | Right | — | None |
| `W/components/mobile/MobilePairedShell.vue` | 238 | 267 | `Pass` | No | Right | Right | — | None |
| `W/components/conversation/segments/TurnFailureSegment.vue` | 227 | 243 | `Pass` | No | Right | Right | — | None |
| `W/components/settings/agent-runtimes/AgentRuntimeAccounts.vue` | 239 | 234 | `Pass` | No | Right | Right | — | None |
| `W/composables/mobile/useMobileAccounts.ts` | 0 | 213 | `Pass` | 235 added: one job, the reading loop and the settle rule that uses it; a split would part state that changes together | Right | Right | — | None |
| `W/components/mobile/accounts/` (3 files) | 0 | 99, 150, 36 | `Pass` | No | Right | Right | — | None |
| `W/components/mobile/runList/MobileMenu.vue` | 0 | 106 | `Pass` | No | Right | Right | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | `Pass` | The new field is not optional: the node serves its own phone page |
| No legacy old-behavior retention | `Pass` | The Applications button and "On this phone" are gone |
| Dead code removed in the touched files and modules | `Pass` | Old text keys and test IDs searched: none left |

## Dead / Obsolete / Legacy Items Requiring Removal

`None`

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change: `W/docs/remote_access.md`, `applications.md`, `content_rendering.md`,
  `agent_execution_architecture.md`, `autobyteus-server-ts/docs/modules/agent_runtimes.md`. They match the code.

## Additional Material Premise Validation

| Premise ID | Current Status | Reason |
| --- | --- | --- |
| MP-1 | `Confirmed` | — |

New or reclassified: `None`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 (round 3; 7 in round 2) | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 9.5 | CR-001 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: `10.0` (average 9.95). Every category meets the bar of `9.2`. All but category 1 are carried from CRR-001.

## Findings

### CR-002 — WITHDRAWN in round 3: one tap can switch the account twice, the second time over a later choice (API-F-001)

Kept as written in round 2 for the record. It lowers no score and asks for nothing.

- Severity `High`, category 1. Candidate C-7. Protects `REQ-002`, `AC-007`; UC-002, UC-005, UC-008.
- Problem: the phone's unanswered switch is repeated by the browser and the node runs it in full. The account chosen at the
  computer is replaced and the agent working on it is stopped. `W/composables/mobile/useMobileAccounts.ts` `send()`;
  `S/runtime-management/agent-runtimes/agent-runtime-status-service.ts` `useAccount`; `T/design-spec.md` E-11, K-1.
- Action: the design decides how one tap takes effect at most once, and how the settle rule treats an answer to a repeat; then
  it is implemented. Proportionate, because the sequence is ordinary and stops work the person started.
- Classification and owner: `Design Impact`, Solution Designer.

### CR-001 — comments say when the readings are forgotten more narrowly than the code does it

- Severity `Low`, category 8 (an unclear comment). Candidate C-3. Protects the readable contract of `nodeRuntimeReadingVersion`.
- `W/services/runContinuation/nodeRuntimeReading.ts:17` says "(a successful Use)" and `TurnFailureSegment.vue:139` "(another
  account came into use)". `useMobileAccounts.settle` (line 98) forgets them for every settled switch, a refused and a lost one
  too, and the desktop also after a Remove. Nothing behaves wrongly: the card reads again and decides from what it reads.
- Action: say "after an account change was settled" in both places. Do it with the next change of these files; it does not block delivery.
- Classification and owner: `Local Fix`, Implementation Engineer. Still open.

## Follow-ups

- Added by this review: `None`. CR-002 went to `FU-902-09` (added by API/E2E). FU-902-01 (what a paired phone may call) stays as filed: it was so before this ticket.

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/delivery_engineer`

## Residual Risks

- One tap can be sent twice when the Android app is left during a slow switch (`FU-902-09`); harmless alone. How long a real switch
  takes was not measured, and iOS is open.
- No real vendor account and no physical phone was used (K-5).
- The branch is behind `origin/personal`; the merge and its rerun plan are still to be done.

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-003; the source is IR-001, unchanged since CRR-001)
- Review Entry Point: `API/E2E Failure-Origin Review`, corrected
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: overall `10.0/10` (9.95); below 10: category 8 `9.5` (CR-001, Low)
- Failure Origin: a test sequence that no supported use produces
- Recommended Recipient: `/delivery_engineer`
- Task size `Medium`, architectural risk `High`: unchanged
