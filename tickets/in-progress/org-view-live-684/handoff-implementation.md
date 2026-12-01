# Handoff — autobyteus-684 Architecture Design Complete (SR-001), direct route

- Package `org-view-live-684`. Task autobyteus-684 (urgent), from `/project_task_manager` at the founder's word.
- Result: `Architecture Design Complete`, task_size `Small`, architectural_risk `Low`. Route: `/implementation_engineer` (Small/Low).
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/org-view-live-684`, branch `codex/org-view-live-684`, base `origin/personal` `b835c56f5c`. Docs commit `e808777a00`.
- **Rebuild first:** the worktree's server and phone dist folders were built for the investigation, with temporary logging that is now removed from the sources (`pnpm -C autobyteus-server-ts build`, `pnpm -C autobyteus-web build:mobile-web`).

## The cause (measured)

`autobyteus-web/stores/agentOrgContextsStore.ts:50` keeps pending sends in a plain `Map`, which Vue does not track. `accessFor` (the check at :300) reads it.

1. Since the Org-container merge `dc9df13941`, a message to a fresh Org member triggers an in-band snapshot before its acknowledgement.
2. That makes the active target re-evaluate during the pending send: `read_only`.
3. The send's end changes only the untracked Map, so the composer stays locked: Stop disabled (MSP-82), Send never back (MSP-87).

Evidence:

- bisect SD-01…SD-03;
- server relay working, SD-04;
- the phone showing the live turn, SD-05;
- the access and ack trace, SD-06.

## The fix

`const submissions = shallowReactive(new Map<…>())`, nothing else (design-spec.md).

## Tests

- **AC-001,** the web store spec that fails on the base: send pending → in-band context publish → ack → `live`.
- **AC-002,** MSP-82 and MSP-87, then the whole phone probe. Run under `env -i HOME=<tmp> PATH TMPDIR` only (the autobyteus-623/675 rule).
- **AC-003,** the desktop journey.

## Rules

- No release; the founder decides a patch.
- Never the founder's app, nodes or data.
