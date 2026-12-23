# Design Spec: Claude's sign-in check asks as the agents do

`S/` is `autobyteus-server-ts/src/`. Requirements: `requirements-doc.md`, SR-001, Approved. Design status: `Ready`. User approval of the design: not required.

## Current State And Cause

One question, "which Claude sign-in works here", is asked with two environments: agents, usage and model lists go through `buildClaudeSignInSpawnEnvironment`, which drops inherited API keys; the sign-in check doesn't (E-06, E-07). Root cause: `Boundary Or Ownership Issue`, small: the check goes around the owner of Claude's environment.

## Size And Risk

- Task size: `Small`: one expression in one source file, tests, one line of a document.
- Architectural risk: `Low`: an existing owner is reused; no contract, stored data, dependency direction or lifecycle changes.
- Escalation trigger: a second provider or a change of `buildClaudeSignInSpawnEnvironment` turns out to be needed.

## Decision

| ID | Decision |
| --- | --- |
| DD-1 | `readSignIn` of the Claude strategy starts Claude with `buildClaudeSignInSpawnEnvironment(options.account.build(process.env))`, as `claude-sdk-client.ts` does |

- Not chosen: dropping the key when the node loads its settings (Codex tools and others may use it); a list of keys in the strategy (a second owner of the same rule).
- `N/A`, nothing new: data contract, persisted data, new files, removals, compatibility.

## Path

Check on page or phone → `AgentRuntimeStatusService` → `RuntimeAccountReadings.check` → `AgentRuntimeSignInReader.read` → Claude strategy `readSignIn` (**changed**) → `RuntimeAccounts.recordIdentity` → list → page and phone. Application readiness and the available-runtimes report use the same reader and become right too.

## Files

| Path | Change |
| --- | --- |
| `S/runtime-management/agent-runtimes/strategies/claude-agent-runtime-strategy.ts` | DD-1. New import of `claude/client/claude-sdk-spawn-environment.ts`; the file imports from that folder already |
| `autobyteus-server-ts/tests/unit/runtime-management/agent-runtimes/agent-runtime-strategies.test.ts` | Cases below |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | The Claude row of the sign-in table: asked without inherited API keys, as the agents |

Deliberately left alone: login, logout, version and update commands; other providers; the project rule files.

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001: sign-in and key | Email is read and stored at the next check; no agent stopped (E-09) |
| UC-002: key only | Claude answers signed out; the page offers Sign in. Before, agents failed while the page said signed in |
| Login token, relay, added account, no key | As before |

## Guidance

- The fake Claude of the strategy test must behave as the real one does (E-05): with `ANTHROPIC_API_KEY` it answers `loggedIn: true`, `authMethod: "api_key"` and no email. Show the new cases red before the change: key and sign-in → email; key and no sign-in → signed out; login token → signed in without email.
- One case over the real path to the list (server e2e with the fake programs) is enough for phone and desktop: both show the list's `email`, and their screens don't change.
- No real key, email or account in any test or file.
