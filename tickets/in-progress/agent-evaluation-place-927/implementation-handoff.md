# Implementation Handoff

**Status while this line stands: in progress. Only the Test Impact Plan below is written.**

## Upstream Artifact Package

- Design spec: `design-spec.md` (SR-049). Requirements: `requirements-doc.md` (part 1 approved). Review:
  `design-review-report.md`, ARCH-REV-003, round 3, `Pass`.

## Test Impact Plan

Written 2026-12-29 before the first code change, from `TEST-CATALOG.md` at `91535cd232`.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `evaluation-instances` (new) | The feature: the owner of the instances and its two tools | — |
| `server-lifecycle` | `ServerProcessShutdown` gets the broken channel; a new composition; the tool unit list | 9 |
| `migrations`, `projects`, `nodes`, `remote-collaboration`, `app-runtime` | The server composition changes; the catalog names them for it | 9, 2 |
| `agent-tools`, `mcp-and-tool-lists`, `running-agent-updates`, `collaboration` | Two new tools in the registry and the MCP adapter list; tests assert tool lists | 2 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `grok-runtime`, `deepseek-runtime`, `acp-runtime` | The same new tools reach every runtime | 2 |
| `work-journal` | Every platform tool needs a journal line; an existing test refuses one without | — |
| `others` | Always | — |

Unaffected areas: the other groups. The change adds no field, event, schema or stored record of this node that their
tests build or read, and changes no existing screen: `computers`, `node-access`, `secrets`, `llm-providers`,
`runtime-accounts` (read through their existing public calls, unchanged), and the web, phone and app-SDK groups.

Search (names and owners the change touches; nothing is removed or renamed):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `ServerProcessShutdown` | `git grep -l -E "ServerProcessShutdown\|server-process-shutdown" -- tests` | `unit/shutdown/server-process-shutdown.test.ts`, `e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` |
| Tool unit list (`agent-tool-loader.ts`) | `git grep -n -E "registerRequiredGroups\|agent-tool-loader" -- tests` | `unit/startup/server-lifecycle/agent-tool-loader.test.ts`, `architecture/others/application-framework-boundaries.test.ts`, two e2e that only call it |
| MCP adapter list | `git grep -n buildDefaultAgentToolMcpAdapterProviders -- tests` | `agent-tools-mcp-host`, `-session-service`, `-routes`, `platform-completeness`, three tool tests |
| Studio composition | `git grep -l -E "buildStudioServer\|build-studio-server" -- tests` | composition unit tests, three architecture tests, the migration gate test, the Studio e2e helper |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/shutdown/server-process-shutdown.test.ts` | server-lifecycle | Needs Update | AC-013 | Add the broken-channel cases |
| `e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` | server-lifecycle | Needs Update | AC-013 | Add: a built server whose channel breaks after it listens stops and exits 0 |
| `unit/startup/server-lifecycle/agent-tool-loader.test.ts` | server-lifecycle | Needs Update | REQ-016 | Asserts the exact unit list |
| `architecture/others/application-framework-boundaries.test.ts` | others | Needs Update | REQ-016 | Asserts the exact unit list |
| `agent-work-journal/rendering/work-journal/platform-completeness.test.ts` | work-journal | Still Valid | — | Fails until both tools have a line |
| `agent-tools-mcp-host` and the other adapter-list tests | agent-tools | Still Valid | — | They derive the list from the providers |
| `unit/evaluation-instances/*` | evaluation-instances | Add | AC-012, AC-013, AC-023, AC-025 | Owner, process, keys and environment, records, chat removal, folder, caller |
| `unit/agent-tools/evaluation-instances/*` | evaluation-instances | Add | REQ-016 | Both tool forms: answers, refusals, who is calling |
| the rest of the picked groups | as picked | Still Valid | — | Guard against a changed tool list or composition |

What has to be seen working, from the criteria and the design's contract (each action made the way it happens):

| # | Case | Planned proof |
| --- | --- | --- |
| P1 | Start answers with address, credential file, node program, memory folder, agents and teams; a tool call of an agent in the instance can be made with the script way | unit (fake); real built instance |
| P2 | `keysNotCopied`: a refused key, an unreadable key, an unanswered one; keys in no answer, command line, environment or log | unit; real instance with invented keys, then vault keys |
| P3 | Refusals: relayed node, no Studio, application's agent, unknown caller, seventh instance, bad package folder, broken package, start that fails or takes too long, unknown or foreign or removed instance ID | unit; the real ones with a real instance where it can be made |
| P4 | Removed on: stop; failed start; instance ended by itself; conversation stopped, deleted, archived; 60 idle minutes; app closed; app killed (ends itself, start sweep deletes) | unit with a controlled clock; real instance; built app for close and kill |
| P5 | Removal deletes process, test chats (each runtime that keeps them in the user's home) and folder; nothing in this node's data folder | unit; real runs, built app |
| P6 | AC-012: Claude subscription, no key: a run answers without asking | built app |
| P7 | AC-025: each ready runtime answers, with the account in use, also an added one; a missing login or key is named | built app on macOS; Linux and Windows as said under Not run |

- Selected to run: see Checks Run.

### Group Evaluation

Filled when the tests are in place.
