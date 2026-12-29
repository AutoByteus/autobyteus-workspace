# Handoff: Architecture Review, part 1 of autobyteus-927, round 3

- **Result:** `Architecture Design Complete`. Task size `Medium`, architectural risk `High`
- **Package:** `agent-evaluation-place-927`, SR-049, 2026-12-29. Answers ARCH-REV-002 (Fail, `Design Impact`, AR-010 to AR-012)
- **From:** Solution Designer. **Route:** `/architecture_reviewer` (risk is High)
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch `codex/autobyteus-927-agent-evaluation-place`, not pushed.
  Base and finalization target: `origin/personal`; 28 newer commits there, of the files the design touches only `GLOSSARY.md`
- **Ticket folder:** `tickets/in-progress/agent-evaluation-place-927/` in that worktree

## What The User Wants

A page where a user creates, evaluates and improves agents by talking to a builder. He split it on 2026-12-29: (1) tools that start and remove an
evaluation instance, (2) the builder's skill, (3) the page. **Only part 1 is up for review.** Any user with the downloaded app, without our source code, must be able
to evaluate, on every runtime. Parts 2 and 3 are not approved and stay in this ticket; the Task stays open after part 1.

## The Findings Of Round 2

All three are accepted. None changed intended behavior, so requirements and approval stand. AR-001 to AR-009 were resolved in round 2.

| Finding | Answer | Where in `design-spec.md` |
| --- | --- | --- |
| AR-010 second owner of "ended" | `InstanceCaller` keeps the root, or its Org, and asks `RootHistory.stateOf`, passed in by the composition | Lifecycle; Ownership Map; Overlap Check; Dependencies |
| AR-011 a silent key service | Ordinary keys, then packages, then Qwen and custom providers together, each up to its own 15 s. The sum against the 50 s is in the text | Narratives, "Start" and "The keys" |
| AR-012 the user's own settings | The rule is turned around: kept unless a step removes it. You asked for a changed list; without the list nothing can be missing from it | "The instance's environment" |
| Residual: applications | Refused with `EVALUATION_INSTANCE_UNAVAILABLE` | Refusals; Lifecycle |
| Residual: compaction limits | The two `AUTOBYTEUS_` names are kept | Environment, step 2 |
| Note on `thread/delete` | An account entry of its own | "The test chats" |

## Where To Look Hardest

1. **Environment, "kept unless removed":** is there a setting without the prefix `AUTOBYTEUS_` that must not reach an instance and has no row? I found the three visibility settings, one of which is on when absent.
2. **`RootHistory` through the composition:** `restartResume.history` is built in the same file and is already handed to the account restart.

## Proven And Not Proven

- **New trial** with the installed app 1.5.22-beta.7 (`probes/revision/env-and-keys.mjs`, E-52), invented values only: healthy in 3.5 s with the right settings; with a silent Qwen and a silent custom provider
  all other keys and providers were stored within 0.1 s, the silent ones refused with their reason after 15 s.
- **Before:** forced end and chat IDs (E-50); all six runtimes in one instance, an invented key reaching a fake model, everything gone 1 s after `kill -9` of the starter, four vendors' test chats deleted
  (`probes/instance/`). The reaction to the broken channel was added from outside; the server does not have it yet.
- **Read in the code, not tried:** `InstanceCaller` with `RootHistory`; `thread/delete` through `CodexAppServerClientManager` with a stored folder; that a vendor program uses a proxy from the settings inside an instance.
- **Not proven:** Linux and Windows; a real key by copying; image, sound and search keys; signed-in added accounts of Codex, Grok and Antigravity in an instance; the error of a missing login
  for the runtimes other than Codex and Grok; the minute sweeps; an app update while an instance runs. No build and no test suite was run.

## Open Risks

The design's sections "Limits To Tell The User" and "Risks". The user accepts that a tested agent works with his rights (DEC-024). FU-001 is sent; no new follow-up.
A lesson from AR-006 and AR-010 is in `docs/design-cases.md`, Case 96.

## Expected Next

Round 3 of the independent review. A pass goes on to implementation; findings on requirements or design come back to the Solution Designer.
