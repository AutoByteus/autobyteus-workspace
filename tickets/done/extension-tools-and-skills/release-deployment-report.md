# Delivery / Release / Deployment Report: extension-tools-and-skills

Status at `DR-002`: **merged tree validated; releasing (DEC-007).** The sections below describe `DR-001` until the release
results replace them.
Task size `Large`, architectural risk `High`, reviewed route.

## Integration refresh (trial only, nothing changed)

| Repository | Validated head | Base then | Base now |
| --- | --- | --- | --- |
| core | `931ea6665a` | `5e77d09f71` | `origin/personal` `86c21f019a` (147 commits more; beta.11) |
| extensions | `899aae1` | `3fead52` | unchanged |
| agents | `d9fab51` | `48ab026` | unchanged |

Conflicts (core only, `git merge-tree`):

1. `autobyteus-server-ts/tests/integration/skill-update-notices/skill-update-notice-service.integration.test.ts`: one
   import block; this ticket added the `extension-agent-kits` import and the base added the `stoppable-agent-run` import
   at the same place.
2. `docs/design-cases.md`: both appended cases. The base now runs to Case 77, so this ticket's Cases 70 and 71 need new
   numbers (78 and 79 today).

Extension contract version 8 is free on `origin/personal`, beta.11 and recent remote branches. `RELEASE.md`,
`TESTING.md` and `DESIGN.md` did not change on the base.

## Rerun plan for the merge

1. Cheap whole-tree checks on the merged tree: build, server and web typecheck, web `codegen:check`
   (`generated/graphql.ts` changed on both sides), `check:contract-dist`, licensing, artifact hygiene,
   `check:test-catalog`, `check:module-cycles` against `origin/personal` `86c21f019a`.
2. Resolved by hand: `skill-update-notice-service.integration.test.ts`.
3. This ticket's tests whose code the base changed: `skill-update-notice-service.integration.test.ts`,
   `tool-list-update-service.integration.test.ts`, and the extension built-server journey with the signed-catalog test
   (both sides changed or feed `skill-update-notice-service.ts` and `tool-list-update-service.ts`).
4. Incoming tests that import files this ticket changed (ungated ones):
   `agent-execution/autobyteus-runtime/autobyteus-active-turn-append.integration`,
   `autobyteus-agent-run-backend-factory.integration`, `unit/agent-execution/agent-runs/agent-run-input-row-order-runtimes`,
   `unit/agent-execution/backends/acp/acp-agent-run-backend-factory`, `.../acp/acp-tool-list-reopen`,
   `.../claude/session/claude-command-backgrounding`, `.../claude/session/claude-session-integration-environment`,
   `.../mcp-and-tool-lists/immediate-tool-list-apply`, the two service integration files above, and in
   `autobyteus-web`: `NodeRow.spec`, `PrivateNetworkCard.spec`, `controlled-node-pair-record.integration`.
   The import match finds direct imports only.

## Release preflight

Release decision: AutoByteus beta, Desktop Control package, catalog entry, operator (DEC-007, the user). No merge hold
found (no Project Task). Secret Gate over `origin/personal..HEAD` (26 commits) and the extensions and agents ranges:
pass. It runs again after the merge.

## Status

- Verification complete: `No` (integrated state not yet built)
- Repository finalization and release: not started
- Next: `/implementation_engineer`
