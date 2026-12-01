# Design Spec — autobyteus-684

## Basis

- SR-001. Requirements Approved (within the direction). Design approval: not required.
- Authorities read: `architecture-design.md`, `design-principles.md`, `DESIGN.md`, lessons L1–L5.

## Data Contract

None. No stored record or exchanged shape changes: the server's frames, the web's GraphQL and the stream messages stay as they are (Principle 17 does not apply).

## Current State and Cause

See investigation-notes §3. `stores/agentOrgContextsStore.ts:50`: the pending-send registry `submissions` is a plain `Map`. `accessFor` (:297-306; the check at :300) derives the member's access from it, and `activeContextStore.activeWorkspaceTarget` (:51) is a computed over that. A pending send's end is invisible to Vue.

## Design

- **The change:** in `stores/agentOrgContextsStore.ts`, make the pending-send registry tracked: `const submissions = shallowReactive(new Map<string, LocalUserSubmissionHandle>())`. Vue tracks `has`, `set`, `delete` and `keys` on a reactive Map, so `accessFor` re-runs when a send starts and ends.
- **Every use stays as it is:** `submissions` is declared at :50 and used at :62, :73 (context hydration), :129 (`releaseContext`), :300 (`accessFor`), :313 and :321 (`submit`), :351 (its `finally`) and :461 (the stop check). The handles inside are not made deep-reactive (`shallowReactive`), so the submission handles and their contexts are unchanged. Import `shallowReactive` from `vue` (the store already uses `ref`).
- **Root cause:** a missing invariant ("a derived access re-computes when any of its inputs changes"). The owner is right; one input was untracked.
- **Left alone:**
  - `services` (a Map of stream services). Their readiness changes come with a tracked context publish (snapshot) or are re-checked by `submit` itself, which refuses a stale target ("not ready or is stale", :312-314).
  - `deferredReleases` (no reader in a computed).

## Tests

- **AC-001,** web unit spec in `stores/__tests__/agentOrgContextsStore*.spec.ts`. It fails on the base and passes with the change:
  1. open a live Org;
  2. start `submit` with a send promise held open; assert `activeTargetFor(id).access === 'read_only'`;
  3. publish a new context for the same Org (as an in-band snapshot does);
  4. resolve the send (the ack); after `nextTick`, assert the target's access is `live` and that the composer's `isActionDisabled` is false for Stop when the member is Running.
- **AC-002:** `node tests/e2e/mobile-shell-probe.mjs --cases=MSP-82,MSP-87`, then the whole phone probe. Use `env -i` with an allowlist, and rebuild `autobyteus-server-ts` and `build:mobile-web` first: the worktree's dist folders hold investigation builds.
- **AC-003:** a desktop check of the same journey (nuxt dev against a probe-owned node, or an existing desktop Org case).

## Task Size And Architectural Risk

- task_size: `Small` (one line in one store, plus one spec).
- architectural_risk: `Low` (no contract, persistence or ownership change; restores the intended reactivity of an existing derived value).
- Escalation trigger: anything beyond the store's registry (a server change, a stream protocol change).

## Change Scope

- In: `autobyteus-web/stores/agentOrgContextsStore.ts`, its spec.
- Follow-ups:
  - FU-684-01: the stop probe's frame capture hides event frames, which misled 654's diagnosis;
  - FU-684-02: the reds MSP-82/87 stayed for 6 days after 628's FU-002 named them.
