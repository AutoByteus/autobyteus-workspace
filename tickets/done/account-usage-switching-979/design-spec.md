# Design Spec: account-usage-switching-979

Paths below are under `autobyteus-server-ts/src/` unless they start with `docs/`, `autobyteus-` or `GLOSSARY`.

## Solution And Approval Basis

- Current solution revision ID: SR-009
- Approved requirements: `requirements-doc.md` at SR-005; the user, 2026-12-27, details by the Solution Designer
- User approval of the design: `Not required` (his rule: a passed architecture review is his design approval)
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read, 2026-12-27: `references/design-principles.md`; `DESIGN.md`; `docs/design-cases.md` Cases 80, 86
- Conflicts between project and general principles: none

## Current-State Read

- One reader of what can run: `AvailableAgentRuntimesService`. Its public reads use the account in use; `readRuntime(kind, {accountId})` already reads another one for a failed turn (E-03).
- One owner of a switch: `AgentRuntimeStatusService.useAccount` checks the sign-in, writes the choice, then calls `RuntimeAccountRestart.restartOutdatedRuns(kind)`, which stops every outdated run together and continues some afterwards (E-04, E-07).
- What the design must respect: `restartOutdatedRuns` answers only when all stops ended. An agent that switches its own runtime from a tool call would wait for the end of its own run (E-09).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`: about 14 source files within existing owners, no UI, no stored data
- Architectural risk: `High`: a tool contract grows and a new one is added (now with an account's email), and the order of stopping live runs changes for one caller
- Escalation trigger: a second real caller for "stop last", or a need to store anything

## Architecture Investigation Evidence

`investigation-notes.md` E-01 to E-19. Design decisions: E-13 → a switch reads the installed version itself when nothing has; E-14, E-15 → who gets the accounts; E-16, E-19 → one search after each stop, in which the asking agent counts with any failed turn; E-03, E-08 → where accounts are added; E-09, E-10 → the asking agent is stopped last; E-11 → how the tool knows its caller.

## Intended Change

For an agent that can switch, `list_available_agent_runtimes` groups each runtime's limits by account, for every account. A new tool `switch_agent_runtime_account` calls the page's own switch. The agent that asked is stopped last.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-004. Areas: `available-agent-runtimes/`, `agent-tools/agent-runtimes/`, `agent-tools/mcp/providers/`, the AutoByteus tool resolver (one argument), `restart-resume/runtime-account-restart.ts`, `runtime-management/agent-runtimes/`, the work journal's tool lines, docs, glossary; and the outdated test of FU-002 (test code only, requirements' In Scope)
- Derived consumers: the work journal reads both answers; the Model Router, the page, Model Routing's service and peers keep today's report (Data Contract)
- Deliberately left alone: the page and phone, GraphQL, the peer answer, Model Routing and its Model Router agent, the shared report type, `accounts.json`, the notice's text
- Follow-ups: FU-001 (the Project Task Manager's definition and skill)

## Terminology

- **Asking agent:** the agent whose tool call made this switch. `askedBy`, its run ID, goes from the tool through `useAccount` to `RuntimeAccountRestart`, which acts on it and names it to `LimitStoppedRuns.find`.
- *Account*, *account in use*, *outdated*: as in `GLOSSARY.md`.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | The tool returns `read()` or `readOne()` (E-08) | The same reading, viewed by account, and the other accounts' readings | DS-001 |
| UC-002 | New | None (E-05) | Tool → `useAccount` → restart | DS-002, DS-003 |
| UC-003 | New | The page's switch stops all together (E-09) | As UC-002; the asking agent last | DS-002, DS-003, DS-004 |
| UC-004 | New | Refusal codes (E-07) | The same refusals, as words | DS-002 |
| UC-005 | Passing through | `useAccount(kind, id)` from GraphQL | Unchanged: no `askedBy` | DS-005 |
| UC-006 | Passing through | `read`, `readWithSignIn`, `readWithSettings`, `readRuntime`, `listAvailableAgentRuntimes` for a peer; the tool called by an agent without the switch tool, such as the Model Router (E-14) | Unchanged | DS-006 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | Related | Relationship |
| --- | --- | --- | --- |
| `evidence/terms-2026-12-27.md` | Provider terms | REQ-004, QR-003 | Why no automatic switch |
| `evidence/claude-two-accounts-2026-12-27.txt` | Two real accounts read without a switch | REQ-001 | Proof of the premise |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`
- Structural triggers:
  - Data contract: fires; below.
  - Several kinds or forms: the tool's forms (with and without `runtime`, with `node`) and four runtimes; walked below.
  - Repeated coordination: the steps "sign-in, record the identity, limits" would exist twice. Response: one function for each, used by both reads.
  - Hidden dependency: the tool reaches the status service through its process binding, as GraphQL and the list tool do. Tools are created by registries, startup binds the service before any agent starts, and a server without it answers "not available on this server". Kept.
  - Responsibility overload: the service file has 443 lines. Response: the step helpers move out before the new code comes in.
- Deliberate deviations: none
- Root cause classification: `Shared Structure Looseness`: a limit stands on the runtime's entry although it is the account's. Harmless while only one account was ever read; wrong with several
- Refactor needed now: `Yes`: the service reads into a model where the account owns its limits, and the read-step helpers move out (sequence step 1)
- Residual risk: Risks

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Nothing stored changes. Two tool answers change; their contract is documented in `docs/modules/agent_tools.md`.

### Data Model

The model follows the owners. Each fact stands with the thing it is about, once:

| Fact | Belongs To | Why |
| --- | --- | --- |
| Name, what it can run now (`models`, with their blocks) | The runtime | It runs on one account at a time; a block is derived from the limits of that account |
| Sign-in, limits, their note | The account | Another account has others; they stay with it through a switch |
| Email, organization | The account | As the vendor reports them |
| Which account is in use | The runtime | One per runtime; changed only by a switch |
| Limits where no account exists (API key, relay, a runtime without accounts); an AutoByteus provider's balance | The runtime or the provider | Nobody else to own them |

In the server today a limit is written onto the runtime's entry the moment it is read, and its account is known only from the side (`accountIdentityId`). From this ticket on the service reads into this model, in `runtime-reading.ts`:

```ts
/** What was read for one account, or for a runtime that has none (`accountId` null). */
type AccountReading = { accountId: string | null; identityId?: string } & (
  | { signedOut: true }
  | { signedOut: false; signIn?: "not checked"; limits: …; limitsNote?: string });
type RuntimeReading = { runtime: …; name: string; models: …; inUse: AccountReading };
```

`limits` keeps what the vendor's reader gave, so that a model's block is derived from the account's limits and from nothing else.

Two views are made from the one reading. Neither is made from the other:

- **By runtime** (`AvailableAgentRuntimesReport`, unchanged): what this node can run now. It shows the limits of the account in use on the entry. The page, the conversation cards, Model Routing and peers ask exactly this, so it stays.
- **By account** (`AccountsReport`, new): the answer below, for an agent that can switch.

**1. `list_available_agent_runtimes`, for an agent that also has `switch_agent_runtime_account`, on this node (no `node` argument).** Every other call answers as today.

A runtime that runs on an account (`usesLocalAccounts`, not `usesApiKey`) has `signIn`, `limits` and `limitsNote` only inside its accounts, not on the entry. `accountIdentityId`, a second ID of the same account, is left out. An entry without an account (AutoByteus, an API key, a relay, a runtime without accounts) keeps today's shape.

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `accountInUse` | The account the runtime uses now; the entry's `models`, with their blocks, are what it can run | `readAccounts` | The agent; its work journal |
| `otherAccounts[]` | Every other account, in the page's order; left out when there is none | `readAccounts` | The same |
| In each account: `accountId` | Its stable ID | `RuntimeAccounts.list` | The agent, for `switch_agent_runtime_account` |
| In each account: `email`, `organization` | As the vendor reports them; left out when unknown | `RuntimeAccounts.list` | The agent, to match the user's words |
| In each account: `limits`, `limitsNote` | Today's values, for this account | The account's `AccountReading` | The agent |
| In each account: `signIn` | `"signed out"` (then no `limits`) or `"not checked"` | The same | The agent |

Both use one type, `AccountUsage`. `AccountsReport` is returned only by `readAccounts`, and the by-runtime type has no field for a name, so no email can reach its readers by a forgotten filter.

**Who gets the accounts (DEC-004).** An agent whose tools include the switch tool. The host knows it at the call: `session.enabledTools` over MCP, `requestedToolNames` when the AutoByteus resolver binds the tool. The Model Router has no switch tool and gets today's answer without a rule of its own.

**The work journal** prints the list's answer, emails included, as part of that agent's conversation (QR-002). The switch gets the line `Switch agent runtime account: <runtime> to <email, or the account ID>` with its outcome.

**2. `switch_agent_runtime_account`.** Input: `runtime` (a runtime ID), `account_id` (an `accountId` from the list), both required. Answer: `runtime`, `accountInUse` (`accountId`, `email`, `organization`), `agentsFailedToStop` (a number; the asking agent isn't counted). A refusal is an error text.

**Names.** An agent has only the names and the description to go on, so each field must be clear when read alone, and one thing has one name in both tools. `agentsFailedToStop` is the tool's name for the count `useAccount` returns as `agentsNotStopped`; the internal and GraphQL name stays.

**Example, UC-001:**

```json
{"runtime": "claude_agent_sdk", "name": "Claude",
 "models": ["…as today…"],
 "accountInUse": {"accountId": "65ef…", "email": "a@example.com",
   "limits": [{"name": "Weekly", "remainingPercent": 60, "resetsAt": "2027-01-02T16:00:00.000Z"}]},
 "otherAccounts": [
   {"accountId": "default", "email": "b@example.com",
    "limits": [{"name": "Weekly", "remainingPercent": 100, "resetsAt": "2027-01-03T00:00:00.000Z"}]},
   {"accountId": "91c0…", "email": "c@example.com", "signIn": "signed out"}]}
```

**Example, UC-002, UC-003:** `{"runtime": "claude_agent_sdk", "accountInUse": {"accountId": "default", "email": "b@example.com"}, "agentsFailedToStop": 0}`

**Example, UC-004:** `This account is signed out. The user can sign in again in Settings → Agent Runtimes. Nothing was changed.`

**The tools' texts.** The list tool's description stays. The switch tool's description, which only the agents that see the accounts get: "Change which account an agent runtime on this node uses. Use it only when the user asked for this switch or agreed to it. With this tool, list_available_agent_runtimes shows each runtime's accounts on this node: accountInUse, the one it uses now, and otherAccounts, each with its own limits. Take account_id from otherAccounts. The runtime's agents are stopped; those that were working, or had stopped at the usage limit, continue by themselves on the new account. agentsFailedToStop counts agents that could not be stopped and still use the previous account. If you run on this runtime yourself, you stay on the previous account until your turn ends. Do everything you still have to do in this turn: when it ends you are stopped, and only the next message starts you again, on the new account. If your turn takes longer than one minute, you are stopped and then continue by yourself on the new account."

An error that is no refusal answers: "The switch failed. Call list_available_agent_runtimes to see which account is in use."

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | "What is left on both?" | `limits` of `accountInUse` and of each of `otherAccounts` | nothing | Yes |
| UC-001 | One account, or a runtime without accounts | `accountInUse` alone; the entry's own `limits` | nothing | Yes |
| UC-001 | The other account is signed out, or its limits can't be read | `signIn`; `limits: "unknown: …"` | nothing | Yes |
| UC-002 | "Switch to B" | `email` → `accountId` | the account in use | Yes |
| UC-003 | The agent reports the result | `accountInUse`, `agentsFailedToStop` | nothing | Yes |
| UC-004 | Refused | the text | nothing | Yes |
| UC-002 | The agent, or another one, reads later what happened | the journal's lines | nothing | Yes |
| UC-006 | A peer, the page or the Model Router reads the report | the old type | nothing | Yes: no new field |

- Checks: both real Claude accounts read at the same time, without a switch (`evidence/claude-two-accounts-2026-12-27.txt`).
- Contract changes the validation caused: limits stand in the account that owns them, in the server's model too, not only in the tool's answer (the user). An `AccountReading` carries the ID of the account it was read for, so a switch during a read can't put one account's limits under another's name. `models` stay on the entry: they are what the runtime can run now. Other accounts carry no models: their limits' names say what they cover.

## Persisted Data / State Transition Decision

`Not Affected`: `accounts.json` is written by the existing owner in its existing shape.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | N/A | Tool call | Report with accounts | `AvailableAgentRuntimesService` | The limits of all accounts |
| DS-002 | Primary | UC-002 to UC-004 | N/A | Tool call | Account changed, other agents stopped, answer | `AgentRuntimeStatusService` | The switch |
| DS-003 | Return/Event | UC-002, UC-003 | DS-002 at `RuntimeAccountRestart` | The other agents' stops ended | They continue | `RuntimeAccountRestart` | Work goes on (exists) |
| DS-004 | Bounded local | UC-003 | DS-002 at `RuntimeAccountRestart` | Answer given | Asking agent restarted | `RuntimeAccountRestart` | The asking agent finishes first |
| DS-005 | Primary | UC-005 | N/A | GraphQL mutation | As today | `AgentRuntimeStatusService` | Preserved |
| DS-006 | Primary | UC-006 | N/A | Page, router, peer | As today | `AvailableAgentRuntimesService` | Preserved |

## Primary Execution Spine(s)

- DS-001: `Agent → list tool contract → AvailableAgentRuntimesService.readAccounts → the node's reading, then per other account sign-in → limits (vendor program) → by-account view → tool answer`
- DS-002: `Agent → switch tool contract → AgentRuntimeStatusService.useAccount → RuntimeAccounts.use → RuntimeAccountRestart (stop the others) → tool answer`

## Bounded Local / Internal Spines

DS-004: `wait for the asking agent's turn to end, at most 60 s → is this same run still live and outdated? → stop it, noting its work → still working, or its turn failed: continue it with the notice; otherwise leave it stopped`

## Spine Narratives (Mandatory)

- **DS-001.** An agent that can switch, without `node`: the contract calls `readAccounts(runtime?)`. It takes the node's reading, the same shared one that `read()` uses, or the focused one when `runtime` is given. Then the other accounts of each runtime that runs on an account are read in parallel: sign-in (6 s cap), then limits (8 s cap), both with that account's environment. For Codex the program is held over both steps, as the service does today, so that it starts once. The names come from `RuntimeAccounts.list` after the readings, because a reading can record a new identity; each reading finds its name by its `accountId`. A failed account becomes text in its own place. The other accounts come after the shared read, so the page and launches stay as fast as today. Two agents asking together each read the other accounts; no sharing is needed for a read of about half a second. Every other caller gets the by-runtime view as today.
- **DS-002.** The tool checks its two arguments and calls `useAccount(kind, accountId, askedBy)` with its caller's run ID. `useAccount` changes in two ways. When nothing has checked the runtime since the start, also while the first check still runs, it reads the installed version first, by the same private step as `startSignIn`; otherwise the row's "not installed" would refuse a good switch. And it passes `askedBy` on. `restartOutdatedRuns(kind, askedBy)` stops all outdated runs but that one and answers when those stops ended. A refusal happens before the choice is written, as today, and the tool turns its code into words.
- **DS-003.** As today, with the runs that were stopped and the usage-limit runs. It starts right after their stops and doesn't wait for the asking agent.
- **DS-004.** Started without being awaited, only when the asking agent is among the outdated runs. The turn's end is read from the run's own events: `subscribeToEvents` delivers a snapshot at once and then every event; the wait ends at the first one where the status is neither `initializing` nor `running`. A message that arrives meanwhile goes to the live run as usual, or waits for the stop and starts the run on the new account (E-10). After the wait, a run that is no longer live, or no longer outdated because the account was switched back, is left alone. The stop is the existing `stopNotingWork`; then the existing `continueRuns` runs once more, with this run when it was still working. It passes the asking agent on to `LimitStoppedRuns.find`, which now finds it, because it is no longer live, by its open failure of whatever kind. The kind can't be asked here: Codex names a usage limit in the error, but Claude, Grok and Antigravity only say "error", and `LateUsageLimitClassification` finds the limit up to 18 s later, for a live run only (E-19). It isn't needed either: this agent's turn didn't finish, whatever the reason, and it now has another account to finish on (DEC-006). Every other run still needs the usage limit. `TurnFailureClaims` keeps every failure to one continue, so the second search does no harm. A stop that fails is logged like the others.

## Spine Actors / Main-Line Nodes

Tool contracts, `AvailableAgentRuntimesService`, `AgentRuntimeStatusService`, `RuntimeAccounts`, `RuntimeAccountRestart`.

## Ownership Map

| Owner | Decides | Holds or writes | Creates | Starts | Publishes to | Used by | Does not own |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `AvailableAgentRuntimesService` (modified) | Now: steps, caps, what a report shows. After: also `readAccounts(runtime?)`: which runtimes run on an account, and which accounts are read | Now: the shared read of finished entries. After: the shared `RuntimeReading`s | none | vendor reads | the tool | DS-001, DS-006 | Which account is used |
| `runtime-reading.ts` (new) | The reading's types and its two views; pure | none | none | none | the service | DS-001, DS-006 | Reading |
| `runtime-account-read.ts` (new) | One account's `AccountReading`, in two steps: sign-in with its identity recorded, then limits. The runtime's own read asks for its models beside the second step, as today | none | none | the vendor reads its caller asks for | its caller | DS-001, DS-006 | Rows, caps |
| Switch tool contract (new) | Argument checks, the words of each refusal, the answer's shape | none | none | none | the agent | DS-002 | Checking or changing the account |
| `AgentRuntimeStatusService.useAccount` (modified) | Now and after: whether a switch is allowed, and its order. After: it learns by itself whether an unchecked runtime is installed | the row's `changingAccount` | none | none | its caller | DS-002, DS-005 | Stopping runs |
| `RuntimeAccountRestart` (modified) | Now: whom to stop and continue. After: also that the asking agent is stopped last, when its turn ended or after 60 s | none | none | After: one timer per switch by an agent on the switched runtime; cleared when the turn ends, never keeps the process alive | the waker | DS-003, DS-004, DS-005 | The account choice |

## Thin Entry Facades / Public Wrappers

The AutoByteus tool class and the MCP adapter, both required by their frameworks, as for the list tool.

## Off-Spine Concerns Around The Spine

Read-step helpers (time caps, failure words) serve the service.

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| Limits of a chosen account | `readUsageLimits`, `accountForRead`, `readRuntime` | All strategies take an account | Reuse; not `readRuntime`: it also reads models and joins the failed-turn reads |
| Switch with its checks | `useAccount`, `useAgentRuntimeAccount` | One owner | Reuse |
| Naming an account | `displayIdentity`, `RuntimeAccounts.list` | Used by the page | Reuse |
| Wait for a turn's end | `turn end`, `whenIdle`, `quiescent`, `subscribeToEvents` | Quiescence is asked, not waited for; events are public | One small private wait in `RuntimeAccountRestart` |

## Main Domain Subject Naming Check

`switch_agent_runtime_account` follows the page's word "Switch" and the glossary's "Account (agent runtime)". `account_id` equals GraphQL's `accountId`. No new domain word.

## Ownership Overlap Check (Mandatory)

| Item | Owners | Verdict | Reason Or Change |
| --- | --- | --- | --- |
| Sign-in and limits steps of one account | the runtime in use, the other accounts | One owner | `runtime-account-read.ts` |
| An account's limits | by-runtime entry, by-account answer | One owner | `AccountReading`; both views are made from it |
| Which stopped runs an account change continues | the restart, the search | One owner | `LimitStoppedRuns.find`; the restart says who asked |
| Is a switch allowed | page mutation, tool | One owner | `useAccount`; the tool only words the refusal |
| Words of a refusal | web localization, tool | Separate | The page's words are localized by code in the web client; the tool's are English for a model |
| When a run is stopped for an account | `RuntimeAccountRestart` | One owner | The tool passes who asked, not when to stop |
| Account names | page, tool | One owner | `RuntimeAccounts.list` |
| Who may see the accounts | both hosts of the list tool | One owner | The contract file's `canSwitchAccounts(toolNames)`; each host passes its agent's tool names |
| Is an unchecked runtime installed | `startSignIn`, `useAccount` | One owner | One private step of `AgentRuntimeStatusService` |

One pass; nothing unresolved.

## Ownership Boundaries / Boundary Encapsulation Map

Tools depend on `AvailableAgentRuntimesService` and `AgentRuntimeStatusService` only, never on `RuntimeAccounts` or `RuntimeAccountRestart`. `useAccount` therefore also returns the account now in use (`accountInUse`) for the tool's answer; GraphQL ignores it.

## Dependency Rules

| From | To | Used By | Status |
| --- | --- | --- | --- |
| `agent-tools/agent-runtimes/*` | `available-agent-runtimes/*` | DS-001 | exists |
| `agent-tools/agent-runtimes/switch-…-contract.ts` | `runtime-management/agent-runtimes/agent-runtime-status-service.ts`; `…/runtime-accounts/runtime-account-types.ts` (refusal codes) | DS-002 | new |
| `agent-tools/mcp/providers/switch-…` | the contract | DS-002 | new |
| `available-agent-runtimes/*` | `runtime-management/*` | DS-001 | exists |
| `restart-resume/runtime-account-restart.ts` | `agent-execution/domain/agent-run.ts` | DS-004 | exists |

Forbidden: `runtime-management` or `restart-resume` importing a tool; a peer or GraphQL path calling `readAccounts`. No cycle is added; prove it with `pnpm check:module-cycles`.

## Interface Boundary Mapping / Check

| Interface | Subject | Identity |
| --- | --- | --- |
| `AvailableAgentRuntimesService.readAccounts(kind?): Promise<AccountsReport reading>` | This node's runtimes, by account; signed-out runtimes as `readOne` tells them | runtime kind |
| `AgentRuntimeStatusService.useAccount(kind, accountId, askedBy?)` | One switch | runtime kind + account ID; the asking run's ID |
| `RuntimeAccountRestart.restartOutdatedRuns(kind, askedBy?)` | Outdated runs of a runtime | as above |

`askedBy` is optional because people switch too; without it all runs are stopped together, as today.

## Reusable Owned Structures Check / Shared Structure Tightness Check

`AccountName = {accountId, email?, organization?}` is the switch's `accountInUse`. `AccountUsage` is `AccountName` with a union: signed out without limits, or limits as read. `accountInUse` and `otherAccounts` of the list both use it.

## Final File Responsibility Mapping / Target Subsystem, Folder And File Mapping

| File | Change | Responsibility |
| --- | --- | --- |
| `available-agent-runtimes/runtime-read-steps.ts` | Add (moved) | `runStep`, `StepOutcome`, `failureText`, `unreadableText`, `toLimitViews` and their private helpers, unchanged, out of the service |
| `available-agent-runtimes/runtime-reading.ts` | Add | `AccountReading`, `RuntimeReading`, the two views |
| `available-agent-runtimes/runtime-account-read.ts` | Add | Reads one `AccountReading` |
| `available-agent-runtimes/available-agent-runtimes-service.ts` | Modify | Reads into `RuntimeReading`; `read`, `readOne`, `readRuntime`, `readWithSettings` return the by-runtime view as today; gains `readAccounts`; stays under 500 lines |
| `available-agent-runtimes/available-agent-runtimes-report.ts` | Modify | `AccountName`, `AccountUsage`, `AccountsReport` |
| `agent-tools/agent-runtimes/list-available-agent-runtimes-contract.ts` | Modify | `canSwitchAccounts(toolNames)`; `listAvailableAgentRuntimesFor` calls `readAccounts` for such an agent when `node` is absent. The description stays. `listAvailableAgentRuntimes`, which peers use, stays |
| `agent-tools/agent-runtimes/list-available-agent-runtimes-tool.ts`, `agent-tools/mcp/providers/list-available-agent-runtimes-mcp-adapter-provider.ts`, `agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.ts` | Modify | Pass the agent's tool names |
| `agent-work-journal/rendering/platform/discovery-tool-converters.ts` | Modify | The switch tool's journal line |
| `agent-tools/agent-runtimes/switch-agent-runtime-account-contract.ts` | Add | Name, description, schema, checks, answer, refusal words (a record over every `AccountRefusal`) |
| `agent-tools/agent-runtimes/switch-agent-runtime-account-tool.ts` | Add | AutoByteus tool; no caller ID, such an agent has no account |
| `agent-tools/agent-runtimes/register-agent-runtimes-tools.ts` | Modify | Registers it |
| `agent-tools/mcp/providers/switch-agent-runtime-account-mcp-adapter-provider.ts` | Add | MCP adapter; passes `session.sender.senderRunId` |
| `agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.ts` | Modify | Adds it |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts`, `runtime-status-row.ts` (dependency type) | Modify | The installed version read when nothing checked yet; `askedBy` passed on; `accountInUse` returned; a `find…` beside `get…` for a server without the service |
| `restart-resume/runtime-account-restart.ts` | Modify | Asking agent last; its run ID goes to the search after its stop |
| `restart-resume/limit-stopped-runs.ts` | Modify | `find(kind, besides, askedBy?)`: the run `askedBy` counts with any open failure; all its other conditions stay |
| `compositions/build-studio-server.ts` | Modify | Passes `askedBy` |
| `docs/modules/agent_runtimes.md`, `agent_tools.md`, `agent_tools_mcp_server.md`, `restart_resume.md` (in `autobyteus-server-ts/`), `GLOSSARY.md` | Modify | The two tools; an account changes on the user's word, by him or by an agent he asked; the asking agent goes last |
| `api/graphql/types/agent-runtimes.ts`, `remote-collaboration/**`, `model-routing/**` | Keep | |

## Applied Patterns

None new.

## Legacy Removal Policy / Removal Plan / Backward-Compatibility Log

Nothing is replaced. The moved helpers leave the service; no re-export stays. Dead code in the touched files: none found.

## Concrete Examples / Shape Guidance

```ts
// RuntimeAccountRestart
async restartOutdatedRuns(kind, askedBy?) {
  const outdated = …;
  const asking = outdated.find((run) => run.runId === askedBy);
  const stops = await Promise.all(outdated.filter((run) => run !== asking).map((run) => this.stopNotingWork(run)));
  void this.continueRuns(…);                        // as today
  if (asking) void this.restartAfterItsTurn(asking, …); // never awaited, never throws; ends in continueRuns too
  return { notStopped };
}
```

Bad shape: the tool waiting, setting a timer or choosing which run to spare. The order of stops has one owner.

## Change / Refactor Sequence

1. Move the read-step helpers; read into `RuntimeReading` and make the by-runtime view from it. Every existing test passes unchanged: the outside format is the same.
2. `readAccounts`, the by-account view, the list tool.
3. `askedBy` through the switch; the asking agent last.
4. The switch tool on both hosts, registration, its journal line, docs.

## Key Tradeoffs

- **The asking agent finishes instead of being cut off:** one timer and one wait more. Without it, the tool's result can be lost and the user's manager is interrupted while answering him.
- **Accounts after the report, not inside it:** the tool takes about a second longer; every other reader stays as it is.
- **Accounts only for an agent that can switch:** an agent with the list tool alone does not see them. Nobody else can act on them, and the rule needs no list of exceptions.
- **The by-runtime format stays:** its readers ask what can run now, not which account has what. It is a view of the clean model, not a second model.
- **Agreement by the tool's text, not by code:** as for the other tools that act for the user.

## Risks

- A real second account of Codex, Grok or Antigravity was never read this way. The reader is the same; a failure would show as "could not be read" in that account's row.
- Provider terms may change: QR-003.

## Design Walk (Mandatory)

| UC ID / Kind | Walk | Result |
| --- | --- | --- |
| UC-001, no `runtime` | Shared reading → other accounts in parallel → names → by-account view | Holds |
| UC-001, one account | Limits in `accountInUse`, no `otherAccounts` | Holds |
| UC-001, agent without the switch tool; the Model Router | The by-runtime view, as today | Holds (UC-006; corrected by AR-002) |
| UC-001, with `runtime` | Focused reading → same steps | Holds; text answers (unknown, signed out) pass unchanged |
| UC-001, `node` given | The peer's report; no accounts | Holds (UC-006) |
| UC-001, API key or relay in use | `usesApiKey`, `usesLocalAccounts` → no accounts | Holds |
| UC-002, first switch after a start, page never opened | `useAccount` reads the installed version, then as usual | Holds (corrected by AR-001) |
| UC-002, asking agent on another runtime | Not among the outdated runs → all stopped together, as the page | Holds |
| UC-002, asking agent on the AutoByteus runtime | No account; same | Holds |
| UC-003, idle at turn end | Stopped, not continued; its next message starts it on the new account | Holds |
| UC-003, longer than 60 s, or own background task running | Stopped, continued with the notice | Holds |
| UC-003, its last request hits the old account's limit | Turn failed → stopped → the second search finds it by its open failure, whether or not the runtime named the limit → continued, on all four runtimes | Holds (corrected by AR-003 and CR-001) |
| UC-003, its turn fails for another reason | The same: one continue on the new account; a failure there stays an error | Holds (DEC-006) |
| UC-003, the user stops the agent while it finishes | No longer live → left alone | Holds |
| UC-003, "switch, then start the next task" | The text tells it to do that in the same turn; longer than a minute, it continues by itself | Holds (corrected by AR-005) |
| UC-003, member of a Team or an Org's agent | `stop` and `placeOf` go through its root, as for every run | Holds |
| UC-003, switched back within the minute | No longer outdated → left alone | Holds |
| UC-003, its agents that it delegated on the same runtime | Among the others: stopped at once and continued | Holds |
| UC-004, each code | Thrown before `accounts.use` → text | Holds |
| UC-004, account already in use | `useAccount` finds nothing outdated and answers it as in use | Holds |
| UC-005 | No `askedBy` → the existing order | Holds |
| UC-006 | The shared type has no account field | Holds; first draft had the fields in the shared type, changed |

After a restart of the server nothing of this is pending: the asking agent is loaded on the account in use.

## Guidance For Implementation

- Use invented addresses (`@example.com`) in tests and docs.
- Prove AC-005's limit case on a built server on Codex and on Claude: the error without a kind first, the limits read showing the limit.
- Prove AC-004 on a built server through the real Agent Tools MCP path, with an agent on the switched runtime, and do not open the Agent Runtimes page before the switch.
- The one-minute limit is a named constant next to the existing `ACCOUNT_CHANGE_INTERRUPT_LIMIT_MS` idea; tests use a controlled clock.
- Real accounts: reading only. Never switch, sign in or sign out the user's accounts.
- The merge hold is lifted: v1.5.21 is tagged (`d6fab8c979`, 2026-12-27).
