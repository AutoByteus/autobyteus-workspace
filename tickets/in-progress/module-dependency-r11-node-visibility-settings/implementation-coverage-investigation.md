# Implementation Coverage Investigation · autobyteus-106 (Task 98 Round 11)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-14 UTC.
Base `origin/personal` `5b7bc71aea` (the designer's). Re-fetched at the start: the tip is still `5b7bc71aea`. Worktree HEAD `00f52dfe62` (documents only). S = `autobyteus-server-ts`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| `S/src/private-network/node-visibility.ts`: line 1 (`import type { ServerSettingsService } from "../services/server-settings-service.js"`) removed; a local, non-exported `VisibilitySettings = Readonly<{ getBooleanSetting(key: string): boolean \| null; setBooleanSetting(key: string, enabled: boolean): void }>` with a one-line doc comment; `settings: VisibilitySettings` instead of `Pick<ServerSettingsService, "getBooleanSetting" \| "setBooleanSetting">`. Nothing else in the file | Modified (types only) |
| `S/tests/unit/private-network/node-info.test.ts`: direct NodeVisibility cases (AC-003 a–d) in the existing `NodeVisibility` describe; the local `settingsStore` helper gets a write log and can hold `null` | Added test cases |
| Nothing else: the composition (`compositions/private-network-composition.ts:142`), the settings service, `server-settings-service.ts`'s import of the two keys from this file, the other private-network files, GraphQL, docs, `package.json` and rule files are not edited | — |

Preserved behavior boundary: same two keys and `=== true` reads, same refusal (`NodeVisibilityError`, code `LOCAL_NETWORK_NOT_ALLOWED`, same message) before any write, same writes only for boolean inputs, same `changed(state)` call after each accepted `set`, same frozen state object. The change is type-only, so the emitted JavaScript must be byte-identical (checked, IMP-05d).

## 2. Impact trace (entry → shared code → consumers → what the user sees)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 the owner reads the switches | GraphQL `nodeVisibility` (`api/graphql/types/private-network.ts:165`) → `visibility.state()` → `settings.getBooleanSetting` ×2 | `node-visibility.ts:31–36` (type of `settings`) |
| P2 the owner changes a switch | GraphQL `setNodeVisibility` (`:219`) → `visibility.set({ privateNetwork, localNetwork })` → `localNetworkAllowed()` (local on only) → `settings.setBooleanSetting` → `changed(state)` → `announcer.sync()` | `node-visibility.ts:38–48` |
| P3 a provider switch turns the private switch off | `provider-switch.ts:161`, composition `:161` → `visibility.set({ privateNetwork: false })` | same `set` |
| P4 `POST /rest/remote/info` | `NodeInfoResponder` (`node-info-responder.ts:27`) → `visibility.state()` | same `state` |
| P5 composition | `private-network-composition.ts:142` passes `getServerSettingsService()` (the full service) | the type must accept it: the server typecheck is the proof |
| P6 graph | `private-network ↔ services` at D1–D3: `node-visibility.ts:1 → services/server-settings-service.ts` (this import) and `services/server-settings-service.ts:12 → private-network/node-visibility.ts` (the two keys, stays) | the import line |
| P7 build | `tsc -p tsconfig.build.json` emits `dist/private-network/node-visibility.js` and `.d.ts` | the type only; an `import type` and a type alias leave no JavaScript |

Other consumers searched (`git grep -n "NodeVisibility\b"`, outside `tickets/`, before any edit): `compositions/private-network-composition.ts:9,29,142`; `private-network/node-info-responder.ts:2,19` (`Pick<NodeVisibility, "state">`); `private-network/provider-switch.ts:2,69` (`Pick<NodeVisibility, "set">`); `api/graphql/types/private-network.ts:5` (`NodeVisibilityError` only); tests: `node-info.test.ts:11,35,44`, `local-network.test.ts:5,52,170`, `private-network-resolver.test.ts`, the two-server e2e (through GraphQL). No other package imports it (web uses the GraphQL operations only). The only other `private-network → services` import found by `git grep -n -E "from [\"'](\.\./)+services/" -- autobyteus-server-ts/src/private-network` is this one (E1).

## 3. Hit classification (`git grep`, before)

| Hit | Kind | After the change |
| --- | --- | --- |
| `private-network/node-visibility.ts:1` `import type { ServerSettingsService } …` | The only `private-network → services` import (AC-001 target) | Removed; the same `git grep` finds nothing |
| `node-visibility.ts:24` `Pick<ServerSettingsService, …>` | Its only use | `VisibilitySettings` |
| `services/server-settings-service.ts:12` imports the two key constants from `node-visibility.ts` | Reverse edge (the established services → feature direction) | Unchanged |
| `private-network-composition.ts:142` `settings: getServerSettingsService()` | The one production construction | Unchanged and must still compile |
| `tests/unit/private-network/node-info.test.ts:27–29`, `local-network.test.ts:42–44` plain two-method stores | Test constructions | Unchanged (the first gets a write log and a nullable value type) |
| `autobyteus-server-ts/docs/modules/private_network.md:30`, `:59` | Docs describing the switches and GraphQL fields, not the settings type | Unchanged and still true (no edit) |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `remote-collaboration` (89 files) | Picked, its private-network files | `src/private-network` is its code. The group's server files that reach NodeVisibility are `tests/unit/private-network/` (9 files: `found-nodes`, `local-network`, `node-info`, `private-network-gate`, `private-network-listener`, `private-network-resolver`, `private-network-role`, `provider-switch`, `vpn-scanner`); the rest of the group does not import it |
| `remote-collaboration` e2e `tests/e2e/private-network/private-network-two-server.e2e.test.ts` and gated `tests/integration/private-network/local-network-mdns.integration.test.ts` | Not run here | The two-server e2e starts two built servers (`dist/app.js`) and is API/E2E's; the mDNS integration test is gated on a real network. The change is type-only: the emitted JavaScript is compared byte for byte instead (IMP-05d) |
| Settings service tests (`tests/unit/services/settings/server-settings-service.test.ts`, `tests/unit/api/graphql/types/settings/server-settings.test.ts`) | Picked as a side check | The services side of the pair keeps importing the two keys; the service's boolean methods are the ones the new type must fit |
| `others` (always) | Picked | `pnpm check:test-catalog` (no test file added or moved), licensing and hygiene gates, the module-cycle tool |
| `ts-*`, web, devkit, every other server group | Not picked | Nothing there imports `node-visibility.ts` |

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `node-info.test.ts` → "REQ-005 REQ-018 both switches are off by default and set one at a time" (:33) | Absent keys read as off (the helper answers `null`); one switch at a time; stored values | **Keep** unchanged | P1/P2 end to end over a plain store; also pins a `null` read as off indirectly |
| same → "REQ-018 the local switch turns on only while this node accepts connections…; off is always allowed" (:42) | Refusal `LOCAL_NETWORK_NOT_ALLOWED`; off allowed while not accepting | **Keep** | P2 refusal |
| `local-network.test.ts` → "REQ-018 tells its listener after each change" (:168) | `changed` called with the new state | **Keep** | P2 `changed` |
| `private-network-resolver.test.ts` (:41–44) | The GraphQL resolver over a visibility double | **Keep** | P1/P2 shape |
| the rest of `tests/unit/private-network/` | Gate, listener, role, found nodes, provider switch, VPN scanner | **Keep** | AC-003 "everything in the folder passes, existing tests unchanged" |
| `node-info.test.ts` → **new** (a) a stored `null` reads as off for each switch while the other switch's stored `true` still reads on; `state()` returns a frozen object | `state()` | **Add** | Frozen result and a per-switch null are not pinned (E6) |
| same → **new** (b) `set({ privateNetwork: null, localNetwork: undefined })` and `set({ privateNetwork: undefined, localNetwork: null })` write nothing, still call `changed` once each with the unchanged state | `set` guards `typeof … === "boolean"` | **Add** | E6 |
| same → **new** (c) a refused local switch writes nothing (also not a private switch given in the same call), does not call `changed`, state unchanged | `set` order: check before any write | **Add** | E6 |
| same → **new** (d) turning only the private switch on, or the local one off, does not call `localNetworkAllowed`; turning the local one on calls it once | the allowed check is consulted only for local-on | **Add** | E6 |
| `tests/e2e/private-network/*` two-server | Real servers over GraphQL | **Not run** | See §4 |

No test is removed or replaced. The new cases are written first against the unchanged module (the base) and committed green (base-parity evidence); the source commit then changes only types, so no test line changes with it.

## 6. Gaps and findings from the map

1. **Four behaviors are unpinned at the base** (E6): the frozen state object; `null` or omitted inputs write nothing but still announce; a refusal writes nothing and announces nothing; the allowed check is consulted only for local-on. The new cases fix that. Part of (a), the `null` read as off, is already pinned indirectly by :33 (the helper answers `null` for an absent key); the new case holds `null` explicitly and checks each switch separately.
2. **The proof for a type-only change is the emitted output, not a test.** After `tsc -p tsconfig.build.json --outDir <scratch>`, `sha256sum` every `.js` and `.d.ts` before and after: only `private-network/node-visibility.d.ts` may differ. The tests cannot show that the type narrowing compiles with the composition; the server typecheck does. A drift probe (rename a method in the new type; change its return type) must fail the typecheck at the composition and in the fakes.
3. The server typecheck runs `prepare:source` first (shared package builds, Prisma generate with the staged engines); it leaves untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` (and `autobyteus-ts/dist/`): never staged (`git add` by path).
4. Server and web typechecks: TESTING.md:206 "Both typechecks, whatever the change touches". Baselines from the last round: server 848 test-file errors in 275 files and web 85 in 35, production 0 in both; the server gate compares with `typecheck-baseline.json`.
5. No gated live-provider or real-network test reads this code. Nothing needs the test vault. Nothing runs against a user node (8000/8001) or real data: every run is in a private loopback-only namespace.

## 7. Planned checks (private loopback-only namespace, scratch HOME, `env -i`)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Before-state `git grep` inventory (the `services` import in `private-network`, NodeVisibility's users, the two methods' signatures) | AC-001 before |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base (S 83/673/77, 306/1944/114, 397/2485/134; totals 91/226/260) | AC-002 baseline |
| IMP-03 | Baseline: `tests/unit/private-network` (9 files) and the two settings tests; server typecheck (also prepares the shared packages); emit hash of `tsc -p tsconfig.build.json --outDir <scratch>` | baselines |
| IMP-04 | Commit 1 (tests only): the whole `tests/unit/private-network` folder with the new cases against the base module | AC-003 base parity |
| IMP-05 | Commit 2 (types): the same folder and the settings tests; server typecheck; emit hash compared with IMP-03 | AC-003, AC-001, emitted JS identical |
| IMP-06 | Mutations of `node-visibility.ts` (null/omitted inputs written; frozen state dropped; truthiness on a read; refusal after a write; `changed` on a refusal; `changed` dropped on a no-op; allowed check always called; allowed check for any non-false) each caught by a named new case | the new cases can fail |
| IMP-07 | Type drift probes: rename a method in `VisibilitySettings`; change a return type; `tsc` must fail at the composition and the fakes; reverted | the narrow type is the real constraint |
| IMP-08 | After-state inventory and `pnpm check:module-cycles --ticket` (must equal SD-01: S 83/672/76, 306/1943/113, 397/2484/133; totals 90/225/259; `private-network ↔ services` gone at D1–D3; 0 new) | AC-001, AC-002 |
| IMP-09 | `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-web typecheck` | AC-001, TESTING.md:206 |
| IMP-10 | `pnpm check:test-catalog`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | gates |
| IMP-11 | Scope oracle (the src diff is exactly `node-visibility.ts`, +1 import line removed, one type added, one type line changed; the product diff is that file and `node-info.test.ts`; no `package.json`, docs or rule-file change) | AC-001, AC-004 |
| IMP-12 | Secret gate `bash scripts/check_secrets.sh <base>..HEAD` | hygiene |

Not planned and not run: the two-server e2e and the gated mDNS integration test (API/E2E's; needs a built server and a real network), the whole `test:unit` suite (known container baseline failures; the picked folder ran), `check:module-cycles --strict` on the integrated merge (delivery's), release, publish, version or tag.

## 8. Execution notes (added after the checks; the sections above were written before any check)

1. **Two baseline tests fail on the base in this container, unrelated to the change.** `private-network-resolver.test.ts` "NAS-08 the private network's overview is the owner's…" and "NAS-08 REQ-017 joined…" read the machine's real container detection (`vpn.state` is `container`, the tests expect `notRouted`). They fail identically at the base (`IMP-03`: 2 failed, 108 passed), with the new cases on the unchanged module (`IMP-04`: 2 failed, 112 passed) and after the change (`IMP-05`: 2 failed, 112 passed). A recurrence of `tool-array-argument-json-text` FU-004 and `native-long-turn-compaction-and-intake-90` FU-002 (Task autobyteus-16); recorded as `follow-ups.md` FU-001 (urgent by the rule: red on the base commit) and sent to the Solution Designer by message.
2. **Setup order.** The first baseline unit run happened before `prepare:source` (run by the server typecheck) had generated the Prisma client, so `private-network-resolver` and `server-settings-service` tests failed with `Cannot find module '.prisma/client/default'`; the emit step of the same script also called `iso` inside `bash -c`. Both first attempts are kept as `*-attempt1-*` logs; the reruns are at the same commit (`2089eccfb0`, documents only: the code is the base).
3. **The (a) case is partly redundant by design.** The existing store already answered `null` for an absent key, so "both off by default" (:33) kills a `null`-reads-as-on mutant (M3, M4 fail there too, `IMP-06`). The new case adds the frozen state, a stored `null` held explicitly, and per-switch independence; M5 (no `Object.freeze`) is killed only by it.
4. **Drift probes** (`IMP-07`) show the narrow type is the real constraint: a return type the service does not have (D1, D2) fails the src project at the composition (`private-network-composition.ts(142,43)`); a third method the service lacks (D3) fails the composition and, in the tests project, the four fakes of `node-info.test.ts` and `local-network.test.ts` (857 errors against the baseline 848). Each probe was reverted (`git diff --quiet` clean).
5. **Emitted output identical** (`IMP-05`): 2378 `.js` and 2378 `.d.ts` files hashed before and after; zero JavaScript files differ; the only declaration file that differs is `private-network/node-visibility.d.ts`. The non-exported `VisibilitySettings` is emitted as a local declaration there, and the server typecheck passes.
6. **No deviation from the design.** Source is the design's intended change (one import removed, one local type, one line changed; `VisibilitySettings` not exported); the test helper `settingsStore` gained a write log and a nullable value type, which the existing cases use unchanged.

