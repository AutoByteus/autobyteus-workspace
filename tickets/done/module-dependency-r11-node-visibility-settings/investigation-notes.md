# Investigation Notes · autobyteus-106 (Task 98 Round 11) · module-dependency-r11-node-visibility-settings

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings`, branch `codex/module-dependency-r11-node-visibility-settings`, created right after `git fetch origin personal` from origin/personal `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2`.
- S = `autobyteus-server-ts/src`.

## Initial Request And Clarifications

- User, 2026-12-14: "Next round please", within the standing direction "you decide … follow the same approach and do it slowly and steady". analysis.md rank 4 names "same-folder contract/gateway type cycles" among the remaining T/L leaves. evidence/pairs.tsv lists `private-network ↔ services` as "T: type-only outbound from left", witnesses `private-network/node-visibility.ts:1 -> services/server-settings-service.ts (T)` (1/0/0) and `services/server-settings-service.ts:12 -> private-network/node-visibility.ts (V)` (0/1/0), the smallest type-only pair in the server.
- Project Task Manager created **autobyteus-106** (part of 98). Done-when as saved: "(1) private-network/ imports nothing from services/, including type imports. NodeVisibility's settings input lists only getBooleanSetting(key): boolean | null and setBooleanSetting(key, enabled): void. The composition (compositions/private-network-composition.ts:142) keeps passing the server settings service, and no other file changes behaviour. (2) Behaviour is unchanged: both switches are off by default; state() reads the PRIVATE_NETWORK_VISIBLE and LOCAL_NETWORK_VISIBLE settings; set() refuses the local switch with LOCAL_NETWORK_NOT_ALLOWED while the local network is not allowed, writes only the switches given as booleans, and calls changed() with the new state. This is shown by the existing private-network tests plus direct tests where they don't cover it. (3) The autobyteus-98 module-cycle check shows private-network <-> services removed at depths 1, 2 and 3 and no pair added. (4) Merged on origin/personal, docs synced where they name the module (docs/modules/private_network.md describes NodeVisibility's behaviour, not its settings type), worktree and branches cleaned up, follow-ups recorded." Constraints: re-fetch before the merge and report the merge commit; no rule-file change without the user's yes on the exact wording; no publish, version or tag; no node touched; nothing may run against the user's node or real data (tests and a scratch setup only). autobyteus-102 (another manager's Task) has no known overlap.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | The only private-network → services import in S: `private-network/node-visibility.ts:1`, `import type { ServerSettingsService } from "../services/server-settings-service.js"`, used only in `settings: Pick<ServerSettingsService, "getBooleanSetting" \| "setBooleanSetting">` (NodeVisibility's constructor dependencies). | Read, `git grep` (both quote styles) |
| E2 | The two methods' signatures: `getBooleanSetting(key: string): boolean \| null` (server-settings-service.ts:505) and `setBooleanSetting(key: string, enabled: boolean): void` (:514). NodeVisibility calls nothing else on `settings`. | Read |
| E3 | Reverse edge: `services/server-settings-service.ts:12` imports `LOCAL_NETWORK_VISIBLE_SETTING` and `PRIVATE_NETWORK_VISIBLE_SETTING` from node-visibility.ts. The settings service collects setting keys from feature folders the same way (credential-proxy, computers, update-notifications, runtime-management; lines 1–30). So services → feature is the established direction; the feature's type import of the service is the back edge (cause T). | Read |
| E4 | Construction: `compositions/private-network-composition.ts:142` passes `getServerSettingsService()`, which satisfies any structural type with these two methods. Tests construct NodeVisibility with plain two-method objects: `tests/unit/private-network/node-info.test.ts:27–29`, `local-network.test.ts:42–44`. | Read, `git grep` |
| E5 | **Measured by experiment** (throwaway worktree at the base): remove line 1; type `settings` as `Readonly<{ getBooleanSetting(key: string): boolean \| null; setBooleanSetting(key: string, enabled: boolean): void }>`; commit; `check.mjs --ticket`. S: depth 1 83/673/77 → 83/672/76, depth 2 306/1944/114 → 306/1943/113, depth 3 397/2485/134 → 397/2484/133. Totals 91/226/260 → 90/225/259. Gone: private-network ↔ services at depths 1, 2, 3. **New pairs 0**; "review: no finding". Experiment removed. | Measured (evidence/SD-01-node-visibility-experiment-cycle-check.log) |
| E6 | Existing coverage of NodeVisibility: node-info.test.ts:33 (both off by default; set one at a time; stored values), :42 (local switch refused with `LOCAL_NETWORK_NOT_ALLOWED` while not allowed; off always allowed), local-network.test.ts:168 (`changed` called with the new state). **Not pinned directly:** a `null` or omitted switch writes nothing; a refusal writes nothing and does not call `changed`; `state()` treats a stored `null` as false and returns a frozen object; turning the private switch on does not consult `localNetworkAllowed`. | Read |
| E7 | Docs: `docs/modules/private_network.md:30` and `:59` describe NodeVisibility's switches and GraphQL fields, not its settings type; they stay true. No rule file names it. | `git grep` |

## Persisted Data And State Facts

- The two switches live in `<data>/.env` via the settings service; unchanged.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None material: a type-only change; emitted JavaScript identical apart from the erased import.

## Requirement Implications

- Narrow NodeVisibility's settings input to the two methods; add direct tests for E6's unpinned points.

## Notes For Architecture Design

- Same technique as Round 9 (narrow a type-only input to what is used). Tests go into `tests/unit/private-network/node-info.test.ts`, which already holds the NodeVisibility cases.
