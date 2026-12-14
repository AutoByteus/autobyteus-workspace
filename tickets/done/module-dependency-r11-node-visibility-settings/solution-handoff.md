# Architecture Design Complete · autobyteus-106 (Task 98 Round 11) · module-dependency-r11-node-visibility-settings

2026-12-14 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- User, 2026-12-14: "Next round please", within the standing direction "you decide … follow the same approach and do it slowly and steady". analysis.md rank 4 type-only leaves; the server's smallest one, private-network ↔ services. Project Task Manager created **autobyteus-106** (part of 98); its done-when and constraints are adopted verbatim (investigation-notes "Initial Request"), including no publish, version or tag and **nothing run against the user's node or real data**.
- Requirements SR-001 approved by the Solution Designer within the user's direction.
- **Standing user rules:** architecture review before implementation and an independent code review before merge (DEC-004); finalize without asking once reviews and validation pass, no release (DEC-005). Task 106 adds: re-fetch before the merge; tell the Project Task Manager the merge commit.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings, branch codex/module-dependency-r11-node-visibility-settings, base origin/personal 5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings.

## Scope
- `autobyteus-server-ts/src/private-network/node-visibility.ts`: remove the type-only import of `ServerSettingsService`; type NodeVisibility's `settings` input with a local type listing only `getBooleanSetting(key): boolean | null` and `setBooleanSetting(key, enabled): void`. The composition (private-network-composition.ts:142) and the settings service are unchanged.
- Direct tests in `tests/unit/private-network/node-info.test.ts` for the points the existing tests miss (null reads as off and frozen state; null/omitted switches write nothing; a refusal writes nothing and does not call `changed`; the private switch does not consult `localNetworkAllowed`).
- Measured beforehand (evidence/SD-01): private-network ↔ services removed at depths 1, 2 and 3 (server 83/673/77 → 83/672/76 at depth 1; totals 91/226/260 → 90/225/259), 0 new.
- No behavior, API or data change. docs/modules/private_network.md stays true; no rule-file edit.

## Expected output
- Architecture Reviewer: independent review of design-spec.md, in particular narrowing versus moving the keys (DEC-002) and test placement (DEC-003).
- Then, on pass: implementation with proofs AC-001–004, independent code review, API/E2E validation, delivery. Finalize per DEC-005 (re-fetch before the merge). No release, publish, version or tag. Tests and scratch setups only; no user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/evidence/SD-01-node-visibility-experiment-cycle-check.log

## Route
get_handoff_rules: Architecture Design Complete, Small / Low matches the direct rule (→ /implementation_engineer). The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now, and implementation starts from its pass handoff.
