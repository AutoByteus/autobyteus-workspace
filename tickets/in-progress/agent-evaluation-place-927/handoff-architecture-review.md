# Handoff: Architecture Review, part 1 of autobyteus-927, round 2

- **Result:** `Architecture Design Complete`. Task size `Medium`, architectural risk `High`
- **Package:** `agent-evaluation-place-927`, SR-048, 2026-12-29. Answers ARCH-REV-001 (Fail, `Design Impact`, AR-001 to AR-009)
- **From:** Solution Designer. **Route:** `/architecture_reviewer` (risk is High)
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch `codex/autobyteus-927-agent-evaluation-place`, not pushed.
  Base and finalization target: `origin/personal`; 28 newer commits there, of the files the design touches only `GLOSSARY.md`
- **Ticket folder:** `tickets/in-progress/agent-evaluation-place-927/` in that worktree

## What The User Wants

A page where a user creates, evaluates and improves agents by talking to a builder. He split it on 2026-12-29: (1) tools that start and remove an
evaluation instance, (2) the builder's skill, (3) the page. **Only part 1 is up for review.** Any user with the downloaded app, without our source code, must be able
to evaluate, on every runtime. Parts 2 and 3 are not approved and stay in this ticket; the Task stays open after part 1.

## The Findings

All nine are accepted. None changed intended behavior, so requirements and approval stand.

| Finding | Answer | Where in `design-spec.md` |
| --- | --- | --- |
| AR-001 imports | Every import with file and spine step; node ID and "relayed" come in as values | Interfaces And Dependencies |
| AR-002 chat IDs | New owner `RunRecords`: agent runs and team trees, former members too, read from the instance's files after its end. Codex's `thread/delete` runs with the stored folder | Narratives "The test chats"; DS-002, DS-004 |
| AR-003 file tools | Row dropped. The file is protected by its rights, by opening one instance only, and by its removal | File Mapping, NA-8 |
| AR-004 environment | Seven steps, the last wins, `.env` empty, update checks off | "The instance's environment" |
| AR-005 force | 20 s, then `terminateServerProcessTree` with the instance's `pid`, then the instance | Lifecycle, "Ending the process" |
| AR-006 "ended" | New owner `InstanceCaller`: what the run history records for the root the caller runs in. Table of what happens to a conversation | Lifecycle |
| AR-007 a key that fails | The start goes on; optional field `keysNotCopied` | Data Contract; "The keys" |
| AR-008 documents | `agent_execution.md`, "Launch credential" | File Mapping |
| AR-009 notes header | Corrected | `investigation-notes.md` |
| Residual | Start limit 50 s; `EVALUATION_INSTANCE_UNAVAILABLE` on a relayed node or without the Studio. An instance in an instance after a power failure is left as it is: the user said power failures are not ours to handle | Refusals; Start |

## Where To Look Hardest

1. **"Ended"** and its table: is there a way to end or pause a conversation that it misses?
2. **The environment table:** a name that must be passed on or removed and is not in it.
3. **`keysNotCopied`** is a new field of the answer since the user's approval. He was told; it follows from REQ-012 (say what is missing).

## Proven And Not Proven

- **New trials** with the compiled code of the installed app 1.5.22-beta.7 (`probes/revision/`, E-50, E-51), no model calls, no real keys: the forced end left nothing where killing
  only the server left two programs; the existing readers gave the chat IDs of an agent and of a team member from another memory folder; an instance started with
  the environment rule was healthy in 3.3 s with the right settings.
- **Before** (`probes/instance/`, app 1.5.22-beta.6, the user's Mac): all six runtimes in one instance, an invented key copied in, everything gone 1 s after `kill -9` of the starter, four vendors'
  test chats found and deleted. The reaction to the broken channel was added from outside; the server does not have it yet.
- **Read in the code, not tried:** `InstanceCaller`, `thread/delete` through `CodexAppServerClientManager` with a stored folder, `GEMINI_SETUP_MODE`.
- **Not proven:** Linux and Windows; a real key by copying; image, sound and search keys; signed-in added accounts of Codex, Grok and Antigravity in an instance; the error of a missing login
  for the runtimes other than Codex and Grok; the minute sweeps; an app update while an instance runs. No build and no test suite was run.

## Open Risks

The design's sections "Limits To Tell The User" and "Risks". The user accepts that a tested agent works with his rights (DEC-024). FU-001 is sent; no new follow-up.
A lesson from AR-006 is in `docs/design-cases.md`, Case 96.

## Expected Next

Round 2 of the independent review. A pass goes on to implementation; findings on requirements or design come back to the Solution Designer.
