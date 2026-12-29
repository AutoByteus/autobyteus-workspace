# Handoff: Architecture Review, part 1 of autobyteus-927

- **Result:** `Architecture Design Complete`. Task size `Medium`, architectural risk `High`
- **Package:** `agent-evaluation-place-927`, SR-047, 2026-12-29. First architecture review of this ticket
- **From:** Solution Designer. **Route:** `/architecture_reviewer` (risk is High)
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch `codex/autobyteus-927-agent-evaluation-place`, not pushed.
  Base and finalization target: `origin/personal`; 28 newer commits there, of the files the design touches only `GLOSSARY.md`
- **Ticket folder:** `tickets/in-progress/agent-evaluation-place-927/` in that worktree

## What The User Wants

A page where a user creates, evaluates and improves agents by talking to a builder. He split it on 2026-12-29: (1) tools that start and remove an
evaluation instance, (2) the builder's skill, (3) the page. **Only part 1 is up for review.** Any user with the downloaded app, without our source code, must be able
to evaluate, on every runtime. Parts 2 and 3 are not approved and stay in this ticket; the Task stays open after part 1.

## What Is Designed

`start_evaluation_instance { agentPackages }` starts this node's own server a second time with a private temporary folder and the model access this node uses.
`stop_evaluation_instance { instanceId }` removes it. The app removes forgotten ones. All in `autobyteus-server-ts`: a new area `src/evaluation-instances/`,
two built-in tools, one new reaction in `ServerProcessShutdown`, documents.

## Approval

- Requirements of part 1 (REQ-007, REQ-012, REQ-013, REQ-016, of REQ-009 and REQ-023 what concerns the instances; AC-012, AC-013, AC-023, AC-025) and the design: the user, 2026-12-29,
  "since you validated send for review", after reading and questioning the design.
- Fixed by him: the temporary folder outside the app's data (DEC-034), the name (DEC-035), copying the keys (DEC-033), the account in use (DEC-032), every runtime (REQ-013).
- My own: the limit of 6, removal after 60 minutes without activity (DEC-013, DEC-036), no list of ready runtimes in the answer (E-48).

## Where To Look Hardest

1. **Keys** go into the instance's own Key Vault through the existing route and are deleted with its folder. Relay and Key Vault sharing were rejected (E-41, E-47).
2. **The credential file** and the changes to NA-5, NA-8 and NA-15 in the node access model.
3. **Deleting in the user's home:** test chats of Claude, Codex, Antigravity and Grok, by complete ID only (E-43).
4. **End of processes:** the broken parent channel in `ServerProcessShutdown`, and the sweep that ends a left process by `pid` after a restart (is it really ours?).
5. **Antigravity's own `HOME`** through a small program file, because one `HOME` for all signs out the others (E-38).

## Proven And Not Proven

- **Proven by a prototype on the user's Mac**, installed app 1.5.22-beta.6 (`probes/instance/`): start in 3 s, credential, only reachable from this computer; an invented key copied in reached a small
  fake model; everything gone 1 s after `kill -9` of the starter; four vendors' test chats found and deleted. All six runtimes worked in one instance (E-37).
- **The reaction to the broken channel was added from outside** in the prototype; the server does not have it yet.
- **Not proven:** Linux and Windows; a real key by copying; image, sound and search keys; signed-in added accounts of Codex, Grok and Antigravity in an instance; the error of a missing login
  for the runtimes other than Codex and Grok; the minute sweeps; an app update while an instance runs. No build and no test suite was run.

## Open Risks

The design's sections "Limits To Tell The User" and "Risks". The user accepts that a tested agent works with his rights (DEC-024). Follow-ups: FU-001 is sent; no new one.

## Expected Next

The independent review. Findings on requirements or design come back to the Solution Designer.
