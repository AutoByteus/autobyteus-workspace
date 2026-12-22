# Design Spec: switch provider accounts from the phone

Paths are relative to the repository root. `S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`.

## Solution And Approval Basis

- Current solution revision ID: `SR-010`; SR-013 corrected only the fact in E-11 and K-1, no decision
- Approved requirements: `requirements-doc.md`, SR-009. Approved by the Solution Designer on 2026-12-22 under the user's standing rule (SR-006); the menu by the user the same day, after trying it on his phone.
- Behavior-defining supplement: the Product Team's final `ui-ux-spec.md`, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-account-switch-902/ui-ux-spec.md` @ `e4da8253` (`personal`), approved by the Solution Designer, its menu by the user.
- User approval of the design: `Not required` (his rule: the architecture review's Pass counts)
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-22): `references/design-principles.md`, `references/design-examples.md`, `DESIGN.md`, `TESTING.md` (except its last part, the rules for browser probes)
- Conflicts between project and general principles: none found

## Current-State Read

- **Node.** `AgentRuntimeStatusService` holds one row per runtime. `useAccount` (`S/runtime-management/agent-runtimes/agent-runtime-status-service.ts`) refuses a runtime that is not installed or already changing, then `change()` (`runtime-account-actions.ts`) sets `row.changingAccount`, checks the sign-in live, writes the choice, stops the runtime's running agents, and clears the flag in `finally`. The list does not report that flag.
- **List.** `agentRuntimes` returns all facts of the desktop page, including installer output, folder paths in commands, and the key's label and vault address. It also awaits `readKey` for each row; with a connected shared Key Vault that is off, that wait is up to 5 s per reading (E-09).
- **Desktop.** `useAgentRuntimes` treats a thrown request as "That didn't work" (E-05). `AgentRuntimeAccounts.vue` holds what a line means (in use, ended, unread, other) and how accounts are named.
- **Card.** `TurnFailureSegment.vue` reads the account identities when it is mounted, from a cache of 30 s that `forgetNodeRuntimeReading()` clears.
- **Phone.** `MobilePairedShell.vue` owns the status check, the page's visibility and the polling of the run list; `useMobileNavigation` is the only writer of `/mobile`'s query. Applications is the pattern of a screen that belongs to the node; its button is in the run list's bar. The ⋮ beside it (`MobileOnThisPhoneMenu.vue`) holds only Text size.
- No structural problem stands in the way. One fact the phone needs is missing from the contract.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Rationale: about 8 new and 20 changed source files, and 10 with a changed import only; one new screen; one new API field and one new query; no stored data.
- Architectural risk: `High`
- Rationale: the node's API contract changes, a switch stops every running agent of a runtime, and the phone must state a result truthfully when the answer was lost.
- Escalation trigger: a need for a second new contract field, for a change in `useAccount` itself, or for stored state on the phone returns the work to design.

## Architecture Investigation Evidence

| Source | Observation | Design decision | Remaining uncertainty |
| --- | --- | --- | --- |
| E-08, code | `changingAccount` covers the whole switch, set before the first wait, cleared before the answer | The list reports it (DD-1) | None |
| E-09, code | The list waits for a shared vault's key description | `key` is looked up only when asked for (DD-2) | None |
| E-10, code | `operation.command/step/error`, `newerChannel.switchCommand` and `key` carry paths and vault data | The phone has its own query (DD-3) | None |
| E-11, code; E-16, runs | The page sends a switch once. The browser can send it again when the connection breaks without an answer | None needed: a repeat of the account already in use changes nothing and stops no agent | FU-902-09 |
| `evidence/design/settle-rule-prototype.mjs` | 16 of 16 cases end with a true note, or none where the rule says so; without the new field one ends wrong | DD-1, DD-5 | Simulated time, not a real phone |
| `evidence/design/screen-bar-placement.sh` | The planned imports with the bar in `components/mobile/common/`: 0 new two-way folder pairs, exit 0 | DD-9 | None |
| `evidence/design/lazy-key-prototype.cjs` | A query without `key` looks up none; with it, both | DD-2 | None |

## Intended Change

A screen **Accounts** on the phone that shows the paired node's accounts and switches by hand; one menu on the run list for Applications, Accounts and Text size; two card sentences and one card button; one new fact in the node's list.

| ID | Decision |
| --- | --- |
| DD-1 | `AgentRuntime` gets `accountChangeInProgress` |
| DD-2 | The node looks a runtime's key up only for a request that asks for it |
| DD-3 | The phone reads its own small query |
| DD-4 | One owner on the phone, `useMobileAccounts`, created by the paired shell |
| DD-5 | A switch is settled only by a reading of the node (the settle rule) |
| DD-6 | What an account line means has one owner for desktop and phone |
| DD-7 | A settled switch makes open cards read again |
| DD-8 | The run list's ⋮ becomes the phone's menu, with Applications and Accounts as rows (DEC-006) |
| DD-9 | `MobileScreenBar.vue` moves to `components/mobile/common/`: several screens use it, so it doesn't belong to the shell's folder |

## Change Scope (Mandatory)

- In scope: UC-001, 002, 004 to 008. Areas: the runtimes' GraphQL type, the phone's shell, navigation, the run list's bar and menu, the new Accounts screen, the failed-turn card, the account presentation shared with the desktop.
- Derived consumers of the changed type: desktop page and Notification Center (`AgentRuntimes`): do not read the new field, unchanged. `generated/graphql.ts`: regenerated. The demo's operation list: updated.
- Deliberately left alone: `useAccount` and what it stops; the desktop's own handling of a lost answer (its page reads the node every 10 s); the desktop page's look; Applications' screens; the ⋮ inside a chat.
- Follow-ups: FU-902-01, FU-902-02, FU-902-03 (the other shared parts of `components/mobile`).

## Terminology

- **Reading**: one request of the phone for the list. **Pending switch**: a switch the phone sent and has not settled. **Lost**: its answer did not arrive. **Settled**: the phone knows the result; a note or none.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | New | None on the phone (E-01) | Menu → `/mobile?screen=accounts` → check and readings → list | DS-001, DS-004 |
| UC-002 | New | Desktop only (E-02) | Line → question → `useAgentRuntimeAccount` → reading → note | DS-002, DS-004 |
| UC-003 | Passing through | Next message starts on the account in use (#498) | Unchanged | — |
| UC-004 | Changed | Card; no way to the accounts (E-03) | Card → run list → DS-001, DS-002 → card reads again → Continue | DS-002, DS-003 |
| UC-005 | New | Desktop: refusals shown, a lost answer reads as failed (E-05) | Refusal code or lost answer → reading → note | DS-002, DS-004 |
| UC-006 | New | — | List without Switch, closing line | DS-001 |
| UC-007 | New | Card says "Sign in again" with no way on | Card → **Open Accounts** → DS-001 | DS-005, DS-001 |
| UC-008 | New | Desktop reads the node | Both read the node's own choice on opening | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `ui-ux-spec.md` (above) | Screens, texts, states | REQ-001 to 006, 008; AC-001 to 007, 009, 010 | Normative for everything visible | Approved, final |
| `ui-direction.md` | What the UI had to become | DEC-005 | Context | Superseded by the spec |
| `evidence/design/*` | Prototypes | AC-004, AC-008 | Support DD-1, DD-2, DD-5, DD-9 | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, small
- Structural triggers: *duplicated policy* would fire if the phone repeated the desktop's meaning of a line and its account names; response: DD-6. *Missing invariant* would fire on a lost answer; response: DD-1 and DD-5. No other plausible trigger: no file passes the size limit (largest touched: status service 433, phone shell 238 non-empty lines).
- Deliberate deviations: `None`
- Root cause classification: `Missing Invariant` (the list hides that a change runs)
- Refactor needed now: `Yes`, limited to DD-2, DD-6 and DD-9
- Rationale: they move existing code to where a further user can reach it, without changing the desktop. Without DD-9 the new folder and the shell's folder would import each other, which the project's cycle check refuses.
- Deferrals: none

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Location: this section; the node's API is described in `autobyteus-server-ts/docs/modules/agent_runtimes.md`, updated with the change.
- Shown to the user: with the message that reports this design (SR-007). No answer needed.

| Message | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntime` | Node → client | **`accountChangeInProgress: Boolean!`** (new) | A switch or a removal of one of this runtime's accounts runs now | `AgentRuntimeStatusService.list()`, from `row.changingAccount` | Phone |
| `AgentRuntime` | same | `key` (existing) | Same meaning; looked up only when a request selects it | Field resolver | Desktop |
| Query `AgentRuntimeAccounts` (new, over `agentRuntimes`) | Phone → node | `runtimeKind`, `installed`, `accountsMode`, `accounts { id active state email organization }`, `runningAgentCount`, `operation { kind state accountId }`, `checkInProgress`, `checkedAt`, `accountChangeInProgress` | All the phone needs, nothing more | Node | `useMobileAccounts` |
| `useAgentRuntimeAccount`, `checkAgentRuntimes` | Phone → node | Unchanged; the phone reads `code` and `agentsNotStopped` | As #498 | Node | `useMobileAccounts` |

- Identities: a runtime by `runtimeKind`; an account by `id` within its runtime.
- Invariants: at most one account of a runtime is `active`. `accountChangeInProgress` is true from before the sign-in check until all agents were told to stop, and false before the answer leaves. "Not checked yet" is an account state `CHECKING`, or `installed = false` with `checkedAt = null`.
- Phone state, in memory only: per runtime at most one pending switch `{ accountId, who, from, answer }` and one note.

Examples of one runtime:

```json
{ "runtimeKind": "claude_agent_sdk", "installed": true, "accountsMode": "SEVERAL", "runningAgentCount": 3,
  "accounts": [ { "id": "default", "active": true, "state": "SIGNED_IN", "email": "alex@gmail.com", "organization": null },
                { "id": "a2", "active": false, "state": "SIGNED_OUT", "email": "alex@northwind.com", "organization": "Northwind" } ],
  "operation": null, "checkInProgress": false, "checkedAt": "2026-12-22T09:00:00Z", "accountChangeInProgress": false }
```

| Case | What differs |
| --- | --- |
| A switch runs | `accountChangeInProgress: true`; `active` moves during it |
| Node just started | `installed: false`, `checkedAt: null`, states `NOT_APPLICABLE`, emails known |
| Not installed | `installed: false`, `checkedAt` set |
| Accounts unreadable | `accountsMode: "UNREADABLE"`, `accounts: []` |
| Relayed | `accountsMode: "STATE_ONLY"`, one account without email |
| Sign-in runs on the computer | `operation: { kind: "SIGN_IN", state: "RUNNING", accountId: "a2" }` |

### Data Contract Validation

| UC ID | Flow step (refusals included) | Reads | Writes | Served |
| --- | --- | --- | --- | --- |
| UC-001 | Open; first check; not installed; unreadable; relayed | Query | `checkAgentRuntimes` | Yes |
| UC-002 | Question; switch; agent not stopped | `runningAgentCount`; `agentsNotStopped` | `useAgentRuntimeAccount` | Yes |
| UC-005 | Refused | `code` | — | Yes |
| UC-005 | Answer lost before or after the node acted | `accountChangeInProgress`, `active` | — | Was No: the new field |
| UC-005 | Lost, and an agent could not be stopped | — | — | Not reported; accepted in the UI spec |
| UC-004, 007 | Card after a switch | `agentRuntimeAccountIdentities` (unchanged) | — | Yes |
| UC-006, 008 | One account; reopen | `accounts` | — | Yes |
| REQ-007 | Every answer the phone gets | Query without commands, output, key | — | Was No with the desktop's query: own query |

- Checks run: both prototypes above, no real account read.
- Changes the validation caused: DD-1, DD-2, DD-3.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

`Not Affected`. The choice stays in #498's accounts file; the phone stores nothing.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use cases | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, 006, 007, 008 | - | Accounts in the menu | List on screen | `useMobileAccounts` | The node's truth |
| DS-002 | Primary | UC-002, 004, 005 | - | Switch in the question | Note | Node: status service; phone: `useMobileAccounts` | The change |
| DS-003 | Return-Event | UC-004, 007 | DS-002 at settle | Reading forgotten | Card's new sentence | `nodeRuntimeReading` | Continue after a switch |
| DS-004 | Bounded Local | UC-001, 002, 005 | DS-001, DS-002 at `useMobileAccounts` | A reading is due | State updated | `useMobileAccounts` | Lost answers, reachability |
| DS-005 | Primary | UC-007 | - | Open Accounts | Back in the chat | `useMobileNavigation` | The way on |

**Area:** the files of the Target mapping below.

## Primary Execution Spine(s)

- DS-001: `MobileMenu` → `MobileRunList` → `MobilePairedShell` → `useMobileNavigation.openAccounts` → (screen `accounts`) `useMobileAccounts` → `AgentRuntimesResolver` → `AgentRuntimeStatusService` → `useMobileAccounts` → `MobileAccounts` → `MobileRuntimeAccounts`
- DS-002: `MobileRuntimeAccounts` → `MobileAccounts` → `MobileSwitchConfirm` → `useMobileAccounts.switchTo` → `AgentRuntimesResolver` → `AgentRuntimeStatusService.useAccount` → `RuntimeAccounts` and the runs' owners (unchanged) → answer → `useMobileAccounts` → DS-004 → note
- DS-005: `TurnFailureSegment` → `useMobileNavigation.openAccounts` → DS-001 → `back()`

## Return Or Event Spine(s) (If Applicable)

DS-003, at DS-002's settle: `useMobileAccounts` → `forgetNodeRuntimeReading()` → its readable version changes → `TurnFailureSegment` reads identities (and for a limit the reset time) again → guidance.

## Bounded Local / Internal Spines (If Applicable)

DS-004, inside `useMobileAccounts`: `due → read (5 s limit) → good or missed → settle → wait 3 s → due`.

**The reading loop**

- It runs while the page is visible and either the screen is `accounts` or a switch is pending. One reading at a time.
- Opening the screen: starts `checkAgentRuntimes` and reads at once. Without a pending switch the earlier list is dropped first (grey bars).
- A miss is a failed, timed-out or erroneous reading. Two in a row give `unreachable`; one is enough on the first reading after opening and after the page was hidden. The loop goes on; the first good reading gives `ready`.
- When the page is hidden nothing is read. When it is visible again: read at once.

**The settle rule** (DD-5)

1. The answer is *known* when the node replied, also with a code or a GraphQL error. It is *lost* when the request failed without a reply; or the screen became `unreachable`; or two good readings, begun after sending, say that no change runs while nothing was heard. A reply that still arrives while the switch is pending makes it known.
2. A known answer causes a reading at once. A lost one waits for the next regular reading.
3. Only a reading begun after 1. settles. After a known answer it is the first good one; after a lost one the first good one with `accountChangeInProgress = false`.
4. The note:

| Settling reading and answer, the first row that fits | Note |
| --- | --- |
| No account is in use: the accounts can't be read then, or the runtime is gone | None; the list shows it |
| The chosen account is in use | `switched`, with `agentsNotStopped` if the answer gave it |
| Another one is in use, the answer is lost | `answerLost` |
| … `ACCOUNT_NOT_SIGNED_IN` | `ended` |
| … `ACCOUNT_SIGN_IN_UNREADABLE` | `unread` |
| … `AGENT_RUNTIME_BUSY` | `busy` |
| … every other code, or an error | `failed` |
| … the node said done: another device switched since | None; the list shows it |

   `{active}` in `answerLost` and `unread` is the account in use in the settling reading, not the one from before the switch.
5. Every settle calls `forgetNodeRuntimeReading()`.
6. A note goes away with the next switch of that runtime, when the screen is left, or when a later reading shows another active account than at the settle: a note never contradicts the list.

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The menu's row closes the menu and pushes the screen. The shell's `useMobileAccounts` sees it open, asks the node for a check and reads. The node answers from its rows without waiting for a key. The screen draws what was read. | Runtime, account | `useMobileAccounts` | Names, looks, texts |
| DS-002 | A line opens the question. Its Switch makes the runtime pending and sends one request. The node checks, writes, stops, answers. The phone reads the node and only then says what happened. | Pending switch, note | `useMobileAccounts` | Forgetting old readings |
| DS-003 | The settled switch clears the cached readings and raises their version. A card on screen reads again and keeps its text until the new reading is there. | Failed turn | The card | — |
| DS-005 | The signed-out card pushes the same screen with the chat's keys, so Back returns to the chat. | Screen | `useMobileNavigation` | — |

## Spine Actors / Main-Line Nodes

`MobileMenu`, `MobileRunList`, `TurnFailureSegment`, `useMobileNavigation`, `MobilePairedShell`, `useMobileAccounts`, `AgentRuntimesResolver`, `AgentRuntimeStatusService`, `MobileAccounts`, `MobileRuntimeAccounts`, `MobileSwitchConfirm`.

## Ownership Map

```text
AgentRuntimeStatusService (S/runtime-management/agent-runtimes/agent-runtime-status-service.ts; existing, modified)
- Decides: whether a switch is allowed and done. Now and After the same.
- Holds: the rows. After: list() also reports accountChangeInProgress from row.changingAccount.
- Used by: DS-001, DS-002. Does not own: the wording of a result (clients).

AgentRuntimesResolver (S/api/graphql/types/agent-runtimes.ts; existing, modified)
- Now: maps rows and awaits every key. After: maps rows; `key` is its own field resolver over service.readKey.
- Decides, holds, starts: none (thin boundary).

useMobileAccounts (W/composables/mobile/useMobileAccounts.ts; planned)
- Decides: reachable or not for this screen; when a switch is settled and with which note.
- Holds: the last reading, pending switches, notes, missed count.
- Starts: readings, checks, switches; one timer; all end with the shell's scope.
- Publishes to: MobileAccounts (state); nodeRuntimeReading (forget).
- Does not own: the session's connection (mobileNodeSessionStore, through the shell), texts, the question.

MobilePairedShell (W/components/mobile/MobilePairedShell.vue; existing, modified)
- After: creates useMobileAccounts; shows the screen; runs its own checkStatus() when the accounts' link turns to or
  from `unreachable`, and on Retry.

MobileMenu (W/components/mobile/runList/MobileMenu.vue; existing as MobileOnThisPhoneMenu.vue, renamed, modified)
- Now: Text size behind ⋮. After: rows Applications and Accounts (not in the demo), then Text size, behind three lines.
- Holds: whether it is open. Publishes to: MobileRunList, "open applications" / "open accounts"; the shell navigates.
- Does not own: routes, and which screen is open (a prop from the shell, for the marked row).

useMobileNavigation (existing, modified)
- After: also the screen `accounts` and openAccounts().

MobileAccounts (planned): bar, states of the screen, closing line, the question that is open. Decides nothing about a switch.
MobileRuntimeAccounts (planned): one runtime's lines and note. MobileSwitchConfirm (planned): the question.

agentRuntimesPresentation.ts (W/components/settings/agent-runtimes/; existing, modified)
- After: also owns what a line means (accountLook) and how an account is named (sharedEmailOrganization, accountName).

nodeRuntimeReading.ts (W/services/runContinuation/; existing, modified)
- After: its `generation` is a readable ref, `nodeRuntimeReadingVersion`.

TurnFailureSegment (existing, modified): guidance and buttons of the card.
```

## Thin Entry Facades / Public Wrappers (If Applicable)

`AgentRuntimesResolver` only, unchanged in kind.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk if on the main line |
| --- | --- | --- | --- | --- | --- |
| Line meaning, account name | DS-001, 002 | Phone and desktop lines | Pure functions | One meaning on both devices | Two devices disagree |
| Key lookup | DS-001 | Desktop row | On request | A remote vault can be away | Phone's list waits 5 s |
| Status check | DS-004 | Shell | Phone access off, rejected credential, banner | Already owned there | A second owner of the connection |

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision | Why not the existing one |
| --- | --- | --- | --- | --- |
| Account data on the client | `useAgentRuntimes`, `RuntimeAccountActions` | `W/composables/settings/useAgentRuntimes.ts` | Create new | It reads the desktop's full list, words updates and installs, and takes a lost answer for a failure. Shared would be little more than the request |
| Poll owned by the shell | `useRunHistorySectionLoad` | Same pattern | Follow the pattern | Its subject is the history |
| "A change runs" | `changingAccount`, `checkInProgress`, `operation` | `runtime-status-row.ts` | Reuse the flag | — |
| Line meaning, names | `lookOf`, `tellsApart`, `nameOf`, `nameOfIdentity` | `AgentRuntimeAccounts.vue`; `nodeAccountIdentities.ts` | Extract the first; keep the second | The card's names use another record and form ("email · organization") |
| Screen bar, navigation, forget | `MobileScreenBar`, `useMobileNavigation`, `forgetNodeRuntimeReading` | — | Reuse / extend | — |
| Question sheet | `MobileBottomSheet`, outside-link question | — | Create new component in that style | Alert dialog with two equal buttons; the spec's own texts |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| A change of accounts runs | `accountChangeInProgress` | Yes | Parallel to `checkInProgress` | Low | — |
| The phone's screen | `accounts`, `openAccounts` | Yes | As `applications` | Low | — |
| The run list's menu | `MobileMenu`; was `MobileOnThisPhoneMenu` | Yes | "On this phone" is wrong now: it holds the node's screens too. Its text keys `mobile.onThisPhone.*` become `mobile.menu.*` | Low | Rename |
| Sentence of both cards | `turnFailure.guidance.nowUses`, `.nowUsesUnknown` | Yes | Were `signedOut.guidanceOther…`, wrong for a limit | Low | Rename |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Is the node reachable | `mobileNodeSessionStore`, `useMobileAccounts.link` | Separate owners | The store says whether the credential's check worked, for the whole phone; `link` says whether this list is current. A change of "two missed readings" touches only the second | Shell runs the check on a change of `link` |
| 1 | Line meaning and names | Desktop component, phone component | One owner | Same rule (REQ-001) | DD-6 |
| 1 | Result of a switch in words | `AgentRuntimeAccounts` note, phone note | Separate owners | The phone has `busy`, `answerLost`, other wording for `ended`, and no sentence about stopped agents. Shared texts are shared keys | — |
| 1 | A switch runs | Row flag, phone's pending switch | Separate owners | The flag is the node's fact; pending is what this phone sent | — |
| 1 | Active account | Node row, card identities, phone list | One owner (node) | Clients hold readings only | DS-003 |
| 2 | Colours | Desktop `LOOKS`, phone `LOOKS` | Separate owners | Greys and sizes differ by surface; the meaning is shared | — |

Pass 2 found nothing else.

## Ownership Boundaries

The node decides; the phone never infers a switch from its own request. `useMobileAccounts` is the only place on the phone that sends a switch or settles one; components give it a runtime and an account.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden | If too thin |
| --- | --- | --- | --- | --- |
| `useMobileAccounts` | Requests, timer, settle rule | Shell, `MobileAccounts` | A component calling the account operations | Extend its return |
| `AgentRuntimeStatusService` | Rows, flag | Resolver | Resolver reading rows | Extend `list()` |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `W/components/mobile/MobilePairedShell.vue` | `W/composables/mobile/useMobileAccounts.ts`, `W/components/mobile/accounts/MobileAccounts.vue` | DS-001 | Allowed |
| `useMobileAccounts.ts` | `W/graphql/{queries,mutations}/agentRuntimes*.ts`, `W/services/runContinuation/nodeRuntimeReading.ts` | DS-002, 003 | Allowed |
| `W/components/mobile/accounts/MobileAccounts.vue`, and the bar's 10 users today in `applications/` and `views/` | `W/components/mobile/common/MobileScreenBar.vue` | DS-001 | Allowed |
| `W/components/mobile/accounts/*`, `W/components/mobile/common/*` | A file directly in `W/components/mobile/` | — | Forbidden (cycle with the shell) |
| `W/components/mobile/accounts/*` | `W/components/settings/agent-runtimes/agentRuntimesPresentation.ts` | Names, looks | Allowed |
| `TurnFailureSegment.vue` | `W/composables/mobile/useMobileNavigation.ts`, `nodeRuntimeReading.ts` | DS-003, 005 | Allowed (as `AgentEventMonitor.vue` does) |
| `useMobileAccounts.ts` | `W/composables/settings/useAgentRuntimes.ts`, `W/stores/mobileNodeSessionStore.ts` | — | Forbidden |
| `W/components/settings/**` | `W/components/mobile/**` | — | Forbidden |

Disposition of the cycle check's two review notes (it exits 0): the new edges `components/mobile` → `components/settings` and `composables/mobile` → `services/runContinuation` lie inside folder groups that are cyclic already. Accepted, as in ARCH-REV-001: `agentRuntimesPresentation.ts` imports only types, `nodeRuntimeReading.ts` nothing of the phone, so no file cycle and no new folder pair arises.

Runtime contracts: `None` beyond the GraphQL operations. Collaborators: `useMobileAccounts({ open, pageVisible })` gets both as call arguments from the shell. New process-wide bindings: `None`; `nodeRuntimeReadingVersion` replaces an existing module variable.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `useMobileAccounts({ open: () => boolean, pageVisible: () => boolean })` → `{ runtimes, link, checking, pending, notes, check(), switchTo(runtimeKind, accountId) }` | The paired node's accounts | DS-001, 002, 004 | `runtimeKind`; with `accountId` | `runtimes`: without DeepSeek Harness (it has a key, no accounts) and without a runtime a check found missing. `checking`: a check was asked for or runs |
| `AgentRuntime.accountChangeInProgress` | One runtime | Fact | Row | — |
| `accountLook(account)`, `sharedEmailOrganization(accounts, who)`, `accountName(accounts, who, unknown)` | One account | Meaning, name | The account in its list | Pure |
| `useMobileNavigation().openAccounts()` | The screen | Push, unless it is open | None | Parent on a reload: the list, as Applications |
| `nodeRuntimeReadingVersion` | The node's readings | Changes when they are forgotten | None | Read only |

## Interface Boundary Check

All five: responsibility singular `Yes`, identity explicit `Yes`, ambiguous selector `Low`.

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| Server `runtime-management/agent-runtimes`, `api/graphql` | Fact, key on request | DS-001, 002 | Extend |
| Web `composables/mobile` | State and settle rule | DS-001, 002, 004 | Extend (new file) |
| Web `components/mobile/accounts` | Screen | DS-001, 002 | Create new, beside `applications` |
| Web `components/settings/agent-runtimes` | Meaning and names | DS-001 | Extend |
| Web failed-turn card | Guidance | DS-003, 005 | Extend |

## Draft File Responsibility Mapping

As the final mapping; the draft had the settle rule in a file of its own. It has one user and needs the loop's state, so it stays in `useMobileAccounts.ts` (expected 150 to 200 lines).

## Reusable Owned Structures Check

| Structure | File | Subsystem | Why shared | Redundant attributes removed | Overlaps removed | Must not become |
| --- | --- | --- | --- | --- | --- | --- |
| Look and name of an account | `agentRuntimesPresentation.ts` | Agent runtimes | Two surfaces | Yes | Yes | A place for classes or texts of one surface |
| `RuntimeAccountsStatus`, the phone query's row type | `W/types/agentRuntimes.ts` | Agent runtimes | Query and phone | Yes: `Pick` of `AgentRuntime` plus the new field | Yes | A second full row |

## Shared Structure Tightness Check

Both: one meaning per field `Yes`, redundant attributes removed `Yes`, overlap risk `Low`.

## Final File Responsibility Mapping

See the next table; each file has the one concern named there.

## Applied Patterns (If Any)

A small state machine per runtime (`switching → lost → settled`) inside `useMobileAccounts`.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility | Must not contain |
| --- | --- | --- | --- |
| `S/runtime-management/agent-runtimes/agent-runtime-types.ts`, `agent-runtime-status-service.ts` | Modify | The new fact in `AgentRuntimeStatus` and `list()` | — |
| `S/runtime-management/agent-runtimes/{runtime-account-actions,runtime-status-row}.ts` | Keep | The flag | — |
| `S/api/graphql/types/agent-runtimes.ts` | Modify | The field; `@Resolver(() => AgentRuntime)` with a `key` field resolver; `toAgentRuntime` without the key | — |
| `W/graphql/queries/agentRuntimesQueries.ts` | Modify | Query `AgentRuntimeAccounts` | Commands, output, key |
| `W/types/agentRuntimes.ts` | Modify | `RuntimeAccountsStatus` | — |
| `W/generated/graphql.ts` | Modify (generated) | — | — |
| `W/composables/mobile/useMobileAccounts.ts` | Add | DS-004, sending, settling | Texts, routes, session state |
| `W/components/mobile/MobileScreenBar.vue` → `common/MobileScreenBar.vue` | Rename/Move | The bar, unchanged; replaced path: the first | Anything of one screen |
| `W/components/mobile/applications/MobileApplicationsScreen.vue`; `W/components/mobile/views/{MobileActivity,MobileActivityDetail,MobileArtifacts,MobileFileViewer,MobileFiles,MobileMessages,MobileNodeDesktop,MobileRunSettings,MobileTeamReferenceViewer}.vue` | Modify | The bar's import only | — |
| `W/components/mobile/accounts/MobileAccounts.vue` | Add | Screen, open question | Requests |
| `W/components/mobile/accounts/MobileRuntimeAccounts.vue` | Add | Lines, bare lines, note | Requests |
| `W/components/mobile/accounts/MobileSwitchConfirm.vue` | Add | Question | — |
| `W/components/mobile/MobilePairedShell.vue` | Modify | Creates and shows; `checkStatus()` on a change of `link` | Settle rule |
| `W/components/mobile/runList/MobileOnThisPhoneMenu.vue` → `MobileMenu.vue` | Rename, Modify | The menu; the three "A" 14, 20 and 28 px (DEC-007) | Routes |
| `W/components/mobile/runList/MobileRunList.vue` | Modify | Bar with the node's button and the menu; the Applications button goes | — |
| `W/localization/messages/{en,zh-CN}/mobileOnThisPhone.ts` → `mobileMenu.ts` | Rename, Modify | The menu's texts | — |
| `W/composables/mobile/useMobileNavigation.ts` | Modify | `accounts`, `openAccounts()` | — |
| `W/composables/mobile/useMobileSubjectRestore.ts` | Modify | `accounts` shows no run | — |
| `W/components/settings/agent-runtimes/agentRuntimesPresentation.ts` | Modify | Look, names | Classes |
| `W/components/settings/agent-runtimes/AgentRuntimeAccounts.vue` | Modify | Uses them; same look | — |
| `W/components/conversation/segments/TurnFailureSegment.vue` | Modify | Guidance, Open Accounts, reads again | Switching |
| `W/services/runContinuation/nodeRuntimeReading.ts` | Modify | Readable version | — |
| `W/composables/settings/useAgentRuntimes.ts`, `W/services/runContinuation/nodeAccountIdentities.ts` | Keep | — | — |
| `W/localization/messages/{en,zh-CN}/mobileAccounts.ts` and both `index.ts` | Add / Modify | New texts | Texts the desktop has |
| `W/localization/messages/{en,zh-CN}/turnFailure.ts` | Modify | Renamed and new keys | — |
| `W/assets/css/phone-conversation.css` | Modify | Card buttons do not break inside | — |
| `W/demo/graphql/unreachable-operations.json` | Modify | New reason `accounts`: the demo leaves Accounts out; for `AgentRuntimeAccounts`, `CheckAgentRuntimes`, `UseAgentRuntimeAccount` | — |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md`, `W/docs/remote_access.md`, `W/docs/agent_execution_architecture.md` | Modify | API; screens; card | — |

## Folder Boundary Check

`W/components/mobile/accounts` holds one screen's components, like `applications`. `W/components/mobile/common` holds what several screens use, now the bar. Both: boundary clear `Yes`, risk `Low`.

## Derived Layering (If Useful)

N/A: the existing layers hold.

## Legacy Removal Policy (Mandatory)

- Obsolete in scope: the plan below. Kept compatibility paths: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why unnecessary | Replaced by |
| --- | --- | --- |
| `key` on the class `AgentRuntime` and in `toAgentRuntime` | Looked up on request | The field resolver |
| `lookOf`, `tellsApart`, `nameOf` in `AgentRuntimeAccounts.vue` | Shared | `agentRuntimesPresentation.ts` |
| Keys `turnFailure.signedOut.guidanceOther`, `…Unknown` | Used by both cards | `turnFailure.guidance.nowUses`, `…nowUsesUnknown` |
| Module variable `generation` | Must be readable | `nodeRuntimeReadingVersion` |
| The Applications button in `MobileRunList.vue`, with its mark | In the menu | Row in `MobileMenu.vue` |
| `MobileOnThisPhoneMenu.vue`, `mobileOnThisPhone.ts`, keys `mobile.onThisPhone.*` | Wrong name now | `MobileMenu.vue`, `mobileMenu.ts`, `mobile.menu.*` |

Dead code in the touched files: none found.

## Backward-Compatibility Rejection Log (Mandatory)

| Mechanism | Why considered | Decision | Instead |
| --- | --- | --- | --- |
| Optional `accountChangeInProgress` for older nodes | The phone page meets a node | `Rejected` | The node serves the page, so both are one version (E-07) |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Request fails 0.5 s after Switch; the node checks 9 s, then switches | "Checking which account is in use…" while `accountChangeInProgress`; then "Agents use B" | One reading at 3 s says A is active: "Agents use A now" | Shown by the prototype's control case |
| Refused as busy while another change runs 20 s | Note at the first reading after the answer | Waiting for the other change to end | The answer is known; only a lost one must wait |

## Change / Refactor Sequence

1. Move the bar (DD-9). Server: field, `key` resolver, documents, tests; regenerate types.
2. Extract look and names; the desktop's tests stay green unchanged.
3. `useMobileAccounts` with its tests, then navigation, screen, shell, menu (with the existing Applications probes moved to the menu).
4. Card and readable version. 5. Demo list, texts, documents. 6. Phone probe cases.

## Key Tradeoffs

- **Polling, not an event.** The desktop polls too; a push channel for a screen that is open for a minute adds an owner without a need.
- **Own query, not a shared composable.** Small repetition of a request against no path or vault data on the phone.
- **No link between a pending switch and the card.** The card says what the node says. While a switch is pending it may read the account in use before the change, and reads again at the settle.

## Risks

| ID | Risk | Handling |
| --- | --- | --- |
| K-1 | A request the phone counts as lost still reaches the node after the settling reading | Very small: the lost case waits for the next regular reading. If it happens, the next reading shows the truth and removes the note (rule 6). The same holds for a repeat by the browser. It would replace a later choice only if another switch were made elsewhere within about a minute; accepted, not a supported scenario (SR-013) |
| K-2 | A dead connection takes up to about 16 s until "Can't reach" (two readings of 5 s and the waits); a quickly failing one about 6 s | Meanwhile the lines are neutral and nothing is claimed |
| K-3 | Tests and probes open Applications by its button (`mobile-applications-button`) | They follow the menu. Uses today: `W/tests/e2e/phone/mobile-{applications-781,applications-816,run-settings}-cases.mjs`, `W/components/mobile/runList/__tests__/{MobileRunList,MobileOnThisPhoneMenu}.spec.ts`, `W/localization/messages/__tests__/mobileSettingsCatalog.spec.ts` |
| K-4 | After a page reload on Accounts opened from a card, Back leads to the run list | Same as Applications; accepted |
| K-5 | Real accounts of four providers may not be available for a test | Stand-in programs (existing helpers); a real check only with the user |

## Design Walk (Mandatory)

| Walk | Result | What failed and changed |
| --- | --- | --- |
| UC-001: opened; node off; Phone access off; just started; unreadable; relayed | Fixed | "Not checked yet" was read from `checkedAt` alone, which would hide a runtime's result until its version check ends. Now per account state |
| UC-002: with and without agents; one not stopped | Pass | — |
| UC-004: limit → list → switch → same chat → Continue | Pass | — |
| UC-005: every refusal; lost before and after; hanging; app in the background | Fixed | After the page was hidden an old list could stand for about 13 s; now one miss is enough |
| UC-005: the desktop switches back while the note stands | Fixed | The note contradicted the list; rule 6 |
| UC-005, UC-008: the node said done, then the desktop switched before the phone read; no account in use at the settle | Fixed | The note table had no row (AR-002) |
| Folder graph | Fixed | The bar in the shell's folder made a cycle (AR-001) |
| UC-006, UC-007 (Open Accounts, Back) | Pass | — |
| Menu: Applications, Accounts, Text size; demo; node away; tablet mark | Pass | — |
| UC-008: phone, then desktop | Pass | — |
| REQ-007: every answer on the phone | Fixed | Own query without commands and key |
| Overlap check, dependencies, inventory, removals | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `None` (feature).
- The normative look and texts are the UI spec's; take layout and classes from its reference components, not their state logic (`phoneAccountsWorld.ts`).
- `now` in the card stays as it is. Guidance for limit and signed-out cards: with `now`, "Agents now use …" on a card with Continue and nothing on one without; otherwise as before, on the phone the signed-out sentence for the phone. **Open Accounts**: phone, signed out, card with Continue, no `now`.
- When the card reads again because the version changed, it keeps what it shows until the new reading is there, and also when that reading fails.
- Easy to miss in `useMobileAccounts`:
  - Readings need `queryDeduplication: false`, and the request must really end after 5 s; otherwise a later reading joins an older one and "begun after" is not true.
  - A late answer belongs to the switch it was sent for, never to a newer one of the same runtime.
  - A reading that was running when the page was hidden is not the first reading after it; its failure alone doesn't give `unreachable`.
- Tests to plan (names per `TESTING.md` and its catalog; at most one heavy run at a time):
  - Server: the flag in `list()` during a switch, a refusal and a removal; `key` not looked up unless selected, executed through the schema.
  - Web: the settle rule through `useMobileAccounts` with fake time, at least the prototype's 16 cases and its control; navigation and reload; card in all combinations; desktop accounts unchanged.
  - Phone probe with new case IDs `MSP-902-<n>`: AC-001 to AC-010 against a node with stand-in vendor programs, including dropped connections before and after the node acted, and a recording of every answer for AC-008.
- Two real accounts: only with the user, never without him.
