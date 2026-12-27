# Design Spec: account-usage-switching-979

Paths below are under `autobyteus-server-ts/src/` unless they start with `docs/`, `autobyteus-` or `GLOSSARY`.

## Solution And Approval Basis

- Current solution revision ID: SR-004
- Approved requirements: `requirements-doc.md` at SR-002; the user, 2026-12-27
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

- Task size: `Medium`: about 12 source files within existing owners, no UI, no stored data
- Architectural risk: `High`: a tool contract grows and a new one is added (now with an account's email), and the order of stopping live runs changes for one caller
- Escalation trigger: a second real caller for "stop last", or a need to store anything

## Architecture Investigation Evidence

`investigation-notes.md` E-01 to E-12. Design decisions: E-03, E-08 → where accounts are added; E-09, E-10 → the asking agent is stopped last; E-11 → how the tool knows its caller.

## Intended Change

`list_available_agent_runtimes` adds every account of a runtime with its limits. A new tool `switch_agent_runtime_account` calls the page's own switch. The agent that asked is stopped last.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-004. Areas: `available-agent-runtimes/`, `agent-tools/agent-runtimes/`, `agent-tools/mcp/providers/`, `restart-resume/runtime-account-restart.ts`, `runtime-management/agent-runtimes/` (one optional argument), docs, glossary
- Derived consumers: none of the report's other readers sees the accounts (Data Contract)
- Deliberately left alone: the page and phone, GraphQL, the peer answer, Model Routing, `accounts.json`, the notice's text
- Follow-ups: FU-001 (the Project Task Manager's definition and skill)

## Terminology

- **Asking agent:** the agent whose tool call made this switch. Only `RuntimeAccountRestart` uses it, as the parameter `askedBy`.
- *Account*, *account in use*, *outdated*: as in `GLOSSARY.md`.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | The tool returns `read()` or `readOne()` (E-08) | The same report, then the other accounts' limits added | DS-001 |
| UC-002 | New | None (E-05) | Tool → `useAccount` → restart | DS-002, DS-003 |
| UC-003 | New | The page's switch stops all together (E-09) | As UC-002; the asking agent last | DS-002, DS-003, DS-004 |
| UC-004 | New | Refusal codes (E-07) | The same refusals, as words | DS-002 |
| UC-005 | Passing through | `useAccount(kind, id)` from GraphQL | Unchanged: no `askedBy` | DS-005 |
| UC-006 | Passing through | `read`, `readWithSignIn`, `readWithSettings`, `readRuntime`, `listAvailableAgentRuntimes` for a peer | Unchanged | DS-006 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | Related | Relationship |
| --- | --- | --- | --- |
| `evidence/terms-2026-12-27.md` | Provider terms | REQ-004, QR-003 | Why no automatic switch |
| `evidence/claude-two-accounts-2026-12-27.txt` | Two real accounts read without a switch | REQ-001 | Proof of the premise |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `No`
- Structural triggers:
  - Data contract: fires; below.
  - Several kinds or forms: the tool's forms (with and without `runtime`, with `node`) and four runtimes; walked below.
  - Repeated coordination: the steps "sign-in, record the identity, limits" would exist twice. Response: one function for each, used by both reads.
  - Hidden dependency: the tool reaches the status service through its process binding, as GraphQL and the list tool do. Tools are created by registries, startup binds the service before any agent starts, and a server without it answers "not available on this server". Kept.
  - Responsibility overload: the service file has 443 lines. Response: the step helpers move out before the new code comes in.
- Deliberate deviations: none
- Root cause classification: `No Design Issue Found`
- Refactor needed now: `Yes`, small: move the read-step helpers (below)
- Residual risk: Risks

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Nothing stored changes. Two tool answers change; their contract is documented in `docs/modules/agent_tools.md`.

**1. `list_available_agent_runtimes`, this node only (no `node` argument).** Added to a runtime's entry only when the runtime has more than one account, uses its own sign-in (`usesLocalAccounts`) and is not set to an API key (`usesApiKey`):

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `accountInUse` | The account in use: the entry's `limits` and `models` are its own | `withAccounts` | The agent |
| `otherAccounts[]` | Every other account, in the page's order | `withAccounts` | The agent |
| `accountId` (in both) | The account's stable ID | `RuntimeAccounts.list` | The agent; `switch_agent_runtime_account` |
| `email`, `organization` (in both) | As the vendor reports them; left out when unknown | `RuntimeAccounts.list` | The agent, to match the user's words |
| `otherAccounts[].limits`, `limitsNote` | As the entry's fields of the same names | The strategy's `readUsageLimits` | The agent |
| `otherAccounts[].signIn` | `"signed out"` (then no `limits`), or `"not checked"` as in the entry | The sign-in reader | The agent |

These fields are a type of their own, `AccountsReport`, that only the tool's read returns. `AvailableAgentRuntimesReport`, which the page, Model Routing and peers get, keeps its fields. So no email can reach them by a forgotten filter.

**2. `switch_agent_runtime_account`.** Input: `runtime` (a runtime ID), `account_id` (an `accountId` from the list), both required. Answer: `runtime`, `accountInUse` (`accountId`, `email`, `organization`), `agentsFailedToStop` (a number; the asking agent isn't counted). A refusal is an error text.

**Names.** An agent has only the names and the description to go on, so each field must be clear when read alone, and one thing has one name in both tools. `agentsFailedToStop` is the tool's name for the count `useAccount` returns as `agentsNotStopped`; the internal and GraphQL name stays.

**Example, UC-001:**

```json
{"runtime": "claude_agent_sdk", "name": "Claude",
 "limits": [{"name": "Weekly", "remainingPercent": 60, "resetsAt": "2027-01-02T16:00:00.000Z"}],
 "models": ["…as today…"],
 "accountInUse": {"accountId": "65ef…", "email": "a@example.com"},
 "otherAccounts": [
   {"accountId": "default", "email": "b@example.com",
    "limits": [{"name": "Weekly", "remainingPercent": 100, "resetsAt": "2027-01-03T00:00:00.000Z"}]},
   {"accountId": "91c0…", "email": "c@example.com", "signIn": "signed out"}]}
```

**Example, UC-002, UC-003:** `{"runtime": "claude_agent_sdk", "accountInUse": {"accountId": "default", "email": "b@example.com"}, "agentsFailedToStop": 0}`

**Example, UC-004:** `This account is signed out. The user can sign in again in Settings → Agent Runtimes. Nothing was changed.`

**The tools' texts.** Added to the list tool's description: "When a runtime on this node has several accounts, accountInUse is the one it uses now, whose limits and models the entry shows, and otherAccounts lists the others with their own limits." The switch tool's description: "Change which account an agent runtime on this node uses. Use it only when the user asked for this switch or agreed to it. Take runtime and account_id from list_available_agent_runtimes. The runtime's agents are stopped; those that were working, or had stopped at the usage limit, continue by themselves on the new account. agentsFailedToStop counts agents that could not be stopped and still use the previous account. If you run on this runtime yourself, finish your answer after this call: you restart on the new account when your turn ends, at the latest after one minute."

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | "What is left on both?" | `accountInUse`, `limits`, `otherAccounts[]` | nothing | Yes |
| UC-001 | The other account is signed out, or its limits can't be read | `signIn`; `limits: "unknown: …"` | nothing | Yes |
| UC-002 | "Switch to B" | `email` → `accountId` | the account in use | Yes |
| UC-003 | The agent reports the result | `accountInUse`, `agentsFailedToStop` | nothing | Yes |
| UC-004 | Refused | the text | nothing | Yes |
| UC-006 | A peer or the page reads the report | the old type | nothing | Yes: no new field |

- Checks: both real Claude accounts read at the same time, without a switch (`evidence/claude-two-accounts-2026-12-27.txt`).
- Contract changes the validation caused: `otherAccounts` is separate from the entry's own fields, so `models` and `blocked` keep their one meaning, the account in use. Other accounts carry no models: their limits' names say what they cover.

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

- DS-001: `Agent → list tool contract → AvailableAgentRuntimesService (report) → withAccounts: per other account sign-in → limits (vendor program) → tool answer`
- DS-002: `Agent → switch tool contract → AgentRuntimeStatusService.useAccount → RuntimeAccounts.use → RuntimeAccountRestart (stop the others) → tool answer`

## Bounded Local / Internal Spines

DS-004: `wait for the asking agent's turn to end, at most 60 s → is this same run still live and outdated? → stop it, noting its work → working: continue it with the notice; idle: leave it stopped`

## Spine Narratives (Mandatory)

- **DS-001.** The tool gets the report as today. Without `node`, it then calls `withAccounts(report)`. For each runtime entry with several accounts, the other accounts are read in parallel: sign-in (6 s cap), then limits (8 s cap), both with that account's environment. The names are taken from `RuntimeAccounts.list` after the readings, because a reading can record a new identity. A failed account becomes text in its own row. The steps come after the report, so the shared read, the page and launches stay as fast as today. Two agents asking together each read the other accounts; no sharing is needed for a read of about half a second.
- **DS-002.** The tool checks its two arguments and calls `useAccount(kind, accountId, askedBy)` with its caller's run ID. `useAccount` is unchanged except that it passes `askedBy` on. `restartOutdatedRuns(kind, askedBy)` stops all outdated runs but that one and answers when those stops ended. A refusal happens before the choice is written, as today, and the tool turns its code into words.
- **DS-003.** As today, with the runs that were stopped and the usage-limit runs. It starts right after their stops and doesn't wait for the asking agent.
- **DS-004.** Started without being awaited, only when the asking agent is among the outdated runs. The turn's end is read from the run's own events: `subscribeToEvents` delivers a snapshot at once and then every event; the wait ends at the first one where the status is neither `initializing` nor `running`. A message that arrives meanwhile goes to the live run as usual, or waits for the stop and starts the run on the new account (E-10). After the wait, a run that is no longer live, or no longer outdated because the account was switched back, is left alone. The stop is the existing `stopNotingWork`; a run that was still working is continued alone, without a second search for usage-limit runs. A stop that fails is logged like the others.

## Spine Actors / Main-Line Nodes

Tool contracts, `AvailableAgentRuntimesService`, `AgentRuntimeStatusService`, `RuntimeAccounts`, `RuntimeAccountRestart`.

## Ownership Map

| Owner | Decides | Holds or writes | Creates | Starts | Publishes to | Used by | Does not own |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `AvailableAgentRuntimesService` (modified) | Now: steps, caps, what a report shows. After: also `withAccounts(report)`: which runtimes list accounts, and each other account's row | Now: the shared read. After: same | none | vendor reads | the tool | DS-001, DS-006 | Which account is used |
| `runtime-account-read.ts` (new) | The two steps for one account: sign-in with its identity recorded, and limits | none | none | the vendor reads its caller asks for | its caller | DS-001, DS-006 | Rows, caps |
| Switch tool contract (new) | Argument checks, the words of each refusal, the answer's shape | none | none | none | the agent | DS-002 | Checking or changing the account |
| `AgentRuntimeStatusService.useAccount` (modified) | Now and after: whether a switch is allowed, and its order | the row's `changingAccount` | none | none | its caller | DS-002, DS-005 | Stopping runs |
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
| Sign-in and limits steps of one account | `readInstalledRuntime`, `withAccounts` | One owner | `runtime-account-read.ts`; both call it |
| Is a switch allowed | page mutation, tool | One owner | `useAccount`; the tool only words the refusal |
| Words of a refusal | web localization, tool | Separate | The page's words are localized by code in the web client; the tool's are English for a model |
| When a run is stopped for an account | `RuntimeAccountRestart` | One owner | The tool passes who asked, not when to stop |
| Account names | page, tool | One owner | `RuntimeAccounts.list` |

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

Forbidden: `runtime-management` or `restart-resume` importing a tool; a peer or GraphQL path calling `withAccounts`. No cycle is added; prove it with `pnpm check:module-cycles`.

## Interface Boundary Mapping / Check

| Interface | Subject | Identity |
| --- | --- | --- |
| `AvailableAgentRuntimesService.withAccounts(report): Promise<AccountsReport>` | A report's runtimes | runtime kind |
| `AgentRuntimeStatusService.useAccount(kind, accountId, askedBy?)` | One switch | runtime kind + account ID; the asking run's ID |
| `RuntimeAccountRestart.restartOutdatedRuns(kind, askedBy?)` | Outdated runs of a runtime | as above |

`askedBy` is optional because people switch too; without it all runs are stopped together, as today.

## Reusable Owned Structures Check / Shared Structure Tightness Check

`AccountName = {accountId, email?, organization?}` is shared by `accountInUse`, `otherAccounts` and the switch's answer. An other account's row is a union: signed out without limits, or read with limits.

## Final File Responsibility Mapping / Target Subsystem, Folder And File Mapping

| File | Change | Responsibility |
| --- | --- | --- |
| `available-agent-runtimes/runtime-read-steps.ts` | Add (moved) | `runStep`, `StepOutcome`, `failureText`, `unreadableText`, `toLimitViews` and their private helpers, unchanged, out of the service |
| `available-agent-runtimes/runtime-account-read.ts` | Add | `readSignIn` and `readLimits` for one account |
| `available-agent-runtimes/available-agent-runtimes-service.ts` | Modify | Uses both; gains `withAccounts`; stays under 500 lines |
| `available-agent-runtimes/available-agent-runtimes-report.ts` | Modify | `AccountName`, `OtherAccountEntry`, `AccountsReport` |
| `agent-tools/agent-runtimes/list-available-agent-runtimes-contract.ts` | Modify | Description; `listAvailableAgentRuntimesFor` adds accounts when `node` is absent. `listAvailableAgentRuntimes`, which peers use, stays |
| `agent-tools/agent-runtimes/switch-agent-runtime-account-contract.ts` | Add | Name, description, schema, checks, answer, refusal words (a record over every `AccountRefusal`) |
| `agent-tools/agent-runtimes/switch-agent-runtime-account-tool.ts` | Add | AutoByteus tool; no caller ID, such an agent has no account |
| `agent-tools/agent-runtimes/register-agent-runtimes-tools.ts` | Modify | Registers it |
| `agent-tools/mcp/providers/switch-agent-runtime-account-mcp-adapter-provider.ts` | Add | MCP adapter; passes `session.sender.senderRunId` |
| `agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.ts` | Modify | Adds it |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts`, `runtime-status-row.ts` (dependency type) | Modify | `askedBy` passed on; `accountInUse` returned; a `find…` beside `get…` for a server without the service |
| `restart-resume/runtime-account-restart.ts` | Modify | Asking agent last |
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
  if (asking) void this.restartAfterItsTurn(asking, …); // never awaited, never throws
  return { notStopped };
}
```

Bad shape: the tool waiting, setting a timer or choosing which run to spare. The order of stops has one owner.

## Change / Refactor Sequence

1. Move the read-step helpers; extract the two account steps. Existing tests pass unchanged.
2. `withAccounts`, the report type, the list tool.
3. `askedBy` through the switch; the asking agent last.
4. The switch tool on both hosts, registration, docs.

## Key Tradeoffs

- **The asking agent finishes instead of being cut off:** one timer and one wait more. Without it, the tool's result can be lost and the user's manager is interrupted while answering him.
- **Accounts after the report, not inside it:** the tool takes about a second longer; every other reader stays as it is.
- **Agreement by the tool's text, not by code:** as for the other tools that act for the user.

## Risks

- A real second account of Codex, Grok or Antigravity was never read this way. The reader is the same; a failure would show as "could not be read" in that account's row.
- Provider terms may change: QR-003.

## Design Walk (Mandatory)

| UC ID / Kind | Walk | Result |
| --- | --- | --- |
| UC-001, no `runtime` | `read()` → entries → other accounts in parallel → names → answer | Holds |
| UC-001, with `runtime` | `readOne()` → report → same step | Holds; text answers (unknown, signed out) pass unchanged |
| UC-001, `node` given | The peer's report; no accounts | Holds (UC-006) |
| UC-001, API key or relay in use | `usesApiKey`, `usesLocalAccounts` → no accounts | Holds |
| UC-002, asking agent on another runtime | Not among the outdated runs → all stopped together, as the page | Holds |
| UC-002, asking agent on the AutoByteus runtime | No account; same | Holds |
| UC-003, idle at turn end | Stopped, not continued; its next message starts it on the new account | Holds |
| UC-003, longer than 60 s, or own background task running | Stopped, continued with the notice | Holds |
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
- Prove AC-004 on a built server through the real Agent Tools MCP path, with an agent on the switched runtime.
- The one-minute limit is a named constant next to the existing `ACCOUNT_CHANGE_INTERRUPT_LIMIT_MS` idea; tests use a controlled clock.
- Real accounts: reading only. Never switch, sign in or sign out the user's accounts.
- Nothing merges into `personal` before the v1.5.21 tag; ask `/project_task_manager`.
