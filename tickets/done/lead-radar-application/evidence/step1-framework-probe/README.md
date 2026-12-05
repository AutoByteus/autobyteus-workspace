# Step 1 — framework probe (Change / Refactor Sequence step 1)

Date: 2026-11-30. Result: **all five behaviors work. No framework prerequisite.**

## Setup

- Code: branch `codex/lead-radar-application`, base commit `f1eaa0f637` plus the uncommitted scaffold (`applications/lead-radar`: final `application.json`, final `agents/lead-radar/*`, and a throwaway probe `backend-src/index.ts` kept here as `probe-backend-index.ts.txt`).
- AutoByteus: `autobyteus-server-ts` built from this worktree (`pnpm -C autobyteus-server-ts build`), started from `dist/app.js` on `127.0.0.1:18731` with its own data dir `/tmp/lr-iso/data`, a throwaway `.env`, an environment cleared with `env -i`, and a launch owner credential. It is not the production node (port 8000, `/home/autobyteus/data`), which was not touched.
- The package was packed with `autobyteus-app pack`, validated with `autobyteus-app validate`, and imported through the `importApplicationPackage` GraphQL mutation. The setup defaults (bundled agent `lead-radar`, `codex_app_server` / `gpt-5.6-luna`, default workspace under the data dir) made the slot runnable without a saved override.
- Runtime: real Codex with the user's ChatGPT login (`CODEX_HOME=/root/.codex`).
- Deviation from the review's wording ("an isolated AutoByteus"): this is the isolated **server** the desktop app embeds, not the Electron shell. The five behaviors are all server-side (application engine, agent binding, event stream, agent-tool MCP route), and the Electron package needs a ~25 min arm64 build. The shell is exercised later when the UI is checked.

## Result per item (runs 1-3: `run*-events.jsonl`)

| Item | Result | Evidence |
| --- | --- | --- |
| (a) AGENT-slot launch from `startSearch` | Pass | `start:requireRunnable` → `resourceKind: "AGENT"`; `start:startAgent` → `subject: "AGENT_RUN"`, `status: "ATTACHED"`, `launchRequestId` = the id the command passed |
| (b) `submit_profile` with `caller.bindingId` → `launchRequestId` | Pass | `tool:submit_profile`: `callerBindingId` = the binding that `startAgent` returned; `agentExecution.get(callerBindingId).launchRequestId` = the search id. Same for `submit_leads` and `submit_drafts`, in all 3 runs |
| (c) `subscribeEventStream` gets `TURN_STARTED` and `TURN_COMPLETED` | Pass | `stream:event` `TURN_STARTED` (sequence 1) and `TURN_COMPLETED` (sequence 2), in all 3 runs. No `ERROR`, no `onError` |
| (d) `terminate(bindingId)` from the monitor after a turn end | Pass | called inside `onEvent` on `TURN_COMPLETED`: returns `status: "TERMINATED"`; `get` afterwards returns `TERMINATED` |
| (e) `toolNames` with `search_web` and `read_url` | Pass | The agent config lists both. The runs start, call all app tools, and the server log has no error or warning about them (0 error-level lines) |

## Extra observations (used by the implementation)

1. **Terminating a run ends its stream and raises a run event.** After `terminate`, the same millisecond brings `onClosed {reason: "BINDING_ENDED"}` and the run event `runTerminated` with the binding. Our own termination therefore always produces a `run_failed` signal for the search. This is harmless only because every failure writer is a conditional `UPDATE … WHERE status = 'running'` and the search is already terminal by then (as the design's rules require). The monitor must treat `onClosed` after an own termination the same way.
2. **Web search works inside an app run on Codex** (run 3). Asked for one search, the agent submitted a real Reddit lead (url, title, verbatim snippet quote) with `submit_leads`. This removes UNK-001's "search inside an app run" part for Codex. The first probe (run 2) did **not** search: it submitted an empty lead list with a fabricated one-line summary although it was told to search once. So the prompt must be explicit about searching, and validation must measure how often an agent skips it. (`submit_leads([])` followed by `submit_drafts([])` is accepted by the design as "nothing found"; a skipped search looks the same as an honest empty result.)
3. Startup of one run, `startAgent` to the first `TURN_STARTED`: about 0.3 s. The agent's first tool call came 9-27 s later.
4. Tool arguments arrive as the declared JSON (optional keys omitted when unknown), with keys in the model's order.
