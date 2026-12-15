# Implementation Coverage Investigation · autobyteus-107 (Task 98 Round 12)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-14 UTC.
Base `origin/personal` `81bc988980` (the designer's). Re-fetched at the start: the tip is still `81bc988980`. Worktree HEAD `87ebd5570c` (documents only). S = `autobyteus-server-ts`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| `S/tests/unit/private-network/private-network-resolver.test.ts`: after the imports, a comment and `vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }))`. The comment is worded for the whole file (ARCH-REV-001 AR-001): the module's three consumers this file reaches (the VPN overview, the admission facts, the PeerDirectory's container hint) all answer "not a container", so the whole file runs as on an ordinary machine; the container state has its own test | Modified (test) |
| Nothing else: no src file, no other test file, no `package.json`, docs, `TEST-CATALOG.md` or rule file | — |

Preserved behavior boundary: all other cases in the file and every other test file are unchanged; `runs-in-container.ts` (which reads `/.dockerenv` once per process) is untouched; vitest's `vi.mock` is scoped to the file's own module graph (E6), so no other test file sees the stand-in.

## 2. Impact trace (test → composition → who asks the machine)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 the VPN overview | `PrivateNetworkResolver.privateNetwork` → `composed.role.overview/vpnOverview` → `PrivateNetworkRole.vpnOverview()` (`private-network-role.ts:229`: `runsInContainer?.()` first, then `overview("container")`) ← `private-network-composition.ts:136` passes the module's `runsInContainer` | the stand-in answers `false`, the overview reads `notRouted` (`:65`, `:76`) |
| P2 the admission facts | composition `:134` `getNodeNetworkService()`, `:139` `localNetworkAllowed` → `node-network-service.ts:10` imports the module; `:120`, `:169`, `:176` ask `facts.runsInContainer()` (in a container: `localNetwork: null`) | the stand-in answers `false` (ordinary machine) |
| P3 the PeerDirectory hint | `bindProcessRemoteCollaboration` → `remote-collaboration-services.ts:30,107` (`input.runsInContainer ?? processRunsInContainer`) → `peer-directory.ts:25` (`loopbackInContainer`) | the stand-in answers `false` |
| P4 the container state's own test | `private-network-role.test.ts:79` builds the role with `runsInContainer: () => input.container === true`; `:95` asserts `{ state: "container", vpns: [], inUse: null, previous: null }` | untouched; passes on any machine (E4) |

Other consumers searched (`git grep -n -E "runsInContainer|processRunsInContainer|dockerenv"` in S src and tests, before any edit): importers of `runs-in-container.js` in src: `compositions/extensions-composition.ts:14` (its `composeExtensions` default is `input.runsInContainer ?? false`, line 49; `:59` is a different, production function), `compositions/node-access-composition.ts:23`, `compositions/private-network-composition.ts:19`, `remote-access/services/node-network-service.ts:10`, `remote-collaboration/remote-collaboration-services.ts:30`; in tests: only `tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts:26` and `tests/integration/api/server-lifecycle/studio-server-http-contract.integration.test.ts:22` (E5; not unit tests, out of scope). Every other unit test injects `runsInContainer` as a function. The module exports one name, `runsInContainer`, so a factory with that one export fits every importer (no "no export defined on the mock" error).

## 3. Hit classification (`git grep`, before)

| Hit | Kind | After the change |
| --- | --- | --- |
| `S/tests/unit/private-network/private-network-resolver.test.ts` imports `composePrivateNetwork` (:8), `bindProcessRemoteCollaboration` (:12) | The file under change; composes the real private network | gets the stand-in |
| Unit tests that construct the owners with their own injected `runsInContainer` (`private-network-role.test.ts:79`, `provider-switch.test.ts:76`, `node-network-service.test.ts`, `peer-directory.test.ts`, `network-admission.test.ts`, `extension-*`, `node-identity-hold-back.test.ts:87`) | They never read the machine | Unchanged |
| Other unit tests that call `composePrivateNetwork`, `getNodeNetworkService`, `composeRemoteCollaboration` or `composeExtensions` (`extensions-routes.test.ts`, `extension-manager.test.ts`, `extension-parts.test.ts`, `node-identity-hold-back.test.ts`, `pairing-settings-resolver.test.ts`, `peer-node-offer-resolver.test.ts`) | Not machine readers on the two NAS-08 paths; the full unit suite before/after (IMP) shows whether any of them is red on the base here | Unchanged (out of scope; the wider container family is 98 FU-009) |
| `runs-in-container.ts:9–12` `cached ??= fs.existsSync("/.dockerenv")` | The one machine fact | Untouched |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `remote-collaboration` (server `tests/unit/private-network/`, 9 files) | Picked | The file's own group. `private-network-role.test.ts` carries the `container` assertion (AC-003); `provider-switch.test.ts`, `node-info.test.ts`, `local-network.test.ts` and the rest of the folder share the code the file composes. `tests/e2e/private-network/` and `tests/integration/private-network/` are API/E2E's and gated respectively |
| The whole server unit suite (`pnpm -C autobyteus-server-ts test:unit`) | Picked (AC-004: "results equal the base's apart from the two fixed cases, or a recorded known-red list") | Run twice on identical environments: at the base code and after the change; compared by case |
| `others` (always) | Picked | `pnpm check:test-catalog` (no test file added or moved), licensing and hygiene gates, the module-cycle tool (tests are outside its `src` scope: expected unchanged) |
| `ts-*`, web, devkit, other server groups | Not picked | The change is one server unit-test file; nothing imports it |

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `private-network-resolver.test.ts` → :65 "NAS-08 the private network's overview is the owner's…" and :76 "NAS-08 REQ-017 joined…" | the owner reads the overview; `vpn: NOT_ROUTED` | **Keep** (they are the tests being fixed); unchanged lines | Fail on the base here (`container`), pass with the stand-in (SD-01) |
| the other four cases in the file (:28, :47, :100, :123) | switches, Found, `use`/`stop`, removal | **Keep** | E3: independent of the container state (they spy, or do not assert the state) |
| `private-network-role.test.ts:93–95` | `vpnOverview` with `container: true` → `{ state: "container", … }` | **Keep** unchanged, run in AC-003 | REQ-002 / DEC-003: the one owner of the `container` state; no second case in the resolver file |
| new resolver-level `container` case | — | **Not added** | DEC-003 (design): it would test the same rule twice and need a second stand-in value; the Task limits scope to these two tests |
| the rest of `tests/unit/private-network/` | gate, listener, found nodes, local network, node info, provider switch, VPN scanner | **Keep** | AC-004 "the folder passes" |
| `tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts`, `tests/integration/…/studio-server-http-contract.integration.test.ts` | read the real `runsInContainer()` to choose their expectation | **Not touched** | E5; they adapt to the machine by design and are not unit tests |

No test is removed or replaced. The change is one stand-in in a test file; there is no behavior change to write new cases for. The proofs below are what makes the stand-in credible.

## 6. Gaps and findings from the map

1. **The stand-in answers three consumers, not only the role** (AR-001, which I confirmed in the greps above): the VPN overview, the admission facts and the PeerDirectory hint. A caller-stack probe (IMP) records which of them actually ask during the file, so the comment names the real ones.
2. **AC-002 ("container marker absent") has a strong and a cheap method.** Strong: run the file with `/.dockerenv` really absent for the test process, without touching the machine's file: a private mount namespace (`unshare --user --map-root-user --mount`, a tmpfs root with the top-level directories bind-mounted, `chroot`) in which `ls /.dockerenv` fails. Cheap: show the real detection is not consulted when the stand-in is in place (the stand-in's call count and callers; the stand-in is the only source of the answer). I do not rename or delete `/.dockerenv` on the machine: other roles' runs read it at the same time. The design allows either method; I record which one ran.
3. **The mutation set for AC-001:** (M1) remove the stand-in → exactly :65 and :76 fail here; (M2) the stand-in answers `true` → the same two fail (the stand-in is what drives the answer), plus any other case that depends on the answer, named in the log.
4. **The unit-suite comparison needs identical environments.** `pnpm test:unit` before (code = base; HEAD is documents only) and after, `env -i` in the loopback-only namespace with the Prisma client prepared first (`pnpm -C autobyteus-server-ts typecheck` runs `prepare:source`; the designer's scratch left a client but I run it anyway). Compare by test case (`--reporter=json` or the verbose lines), not by totals only.
5. Typechecks: TESTING.md:206 "Both typechecks, whatever the change touches" (a change to TypeScript in any workspace package, tests included). Server baseline 848 test-file errors in 275 files, web 85 in 35, production 0 in both; the `vi.mock` line must add no error.
6. No gated live-provider or real-network test reads this code. Nothing needs the test vault. Nothing runs against a user node (8000/8001) or real data: every run is in a private loopback-only namespace with synthetic data. I never rename, remove or write `/.dockerenv` or any file outside the worktree and my scratch folder.

## 7. Planned checks (private loopback-only namespace, scratch HOME, `env -i`)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | `ls -la /.dockerenv`; `git grep` inventory of `runsInContainer` importers (the three consumers; the module's one export); the file's cases at the base | UC-001 trigger; AR-001 |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base (run before any step that leaves untracked output) | AC-004 baseline |
| IMP-03 | Server typecheck at the base (also runs `prepare:source`); then the file alone at the base: 2 failed (:65, :76), 4 passed | AC-001 base; AC-004 baseline |
| IMP-04 | `pnpm test:unit` at the base (code = base): the known-red list, saved as per-case results | AC-004 baseline |
| IMP-05 | Commit the change; the file alone in this container: 6 passed | AC-001 |
| IMP-06 | Mutations: M1 stand-in removed, M2 stand-in returns `true`; each run against the file and the role test; the file restored by `git checkout --` | AC-001 (the stand-in is what fixes it) |
| IMP-07 | Caller probe: a temporary stand-in that records the stack of every call (to a scratch file) while the file runs; restore | AR-001 comment; AC-002 (cheap method) |
| IMP-08 | Marker absent: the file at the base (2 pass → shows the base file passes on a marker-less machine) and after the change, both inside the private mount namespace where `/.dockerenv` does not exist | AC-002 |
| IMP-09 | `private-network-role.test.ts` unchanged (`git diff` empty for it) and passing, with the `state: "container"` assertion present | AC-003 |
| IMP-10 | `tests/unit/private-network/` (9 files) after | AC-004 |
| IMP-11 | `pnpm test:unit` after; compared case by case with IMP-04 | AC-004 |
| IMP-12 | `pnpm check:module-cycles --ticket` after: counts identical to IMP-02, 0 new | AC-004 |
| IMP-13 | Server and web typechecks after | TESTING.md:206 |
| IMP-14 | `pnpm check:test-catalog`, licensing, artifact hygiene | gates |
| IMP-15 | Scope oracle: the diff against the base lists only the test file (and ticket records); the added lines are exactly the comment and the one `vi.mock` line; no src, package.json, docs, rule-file change | AC-004 |
| IMP-16 | Secret gate `bash scripts/check_secrets.sh <base>..HEAD` | hygiene |

Not planned and not run: the two-server e2e (`tests/e2e/private-network/`, built server) and the gated mDNS integration test (API/E2E's); `check:module-cycles --strict` on the integrated merge (delivery's); web tests; release, publish, version or tag.

## 8. Execution notes (added after the checks; the sections above were written before any check)

1. **Reproduced on the base, fixed by the stand-in.** `/.dockerenv` exists (`-rwxr-xr-x 1 root root 0 Dec  8 15:07 /.dockerenv`). The file at the base: `Tests  2 failed | 4 passed (6)`, the two cases read `container` where `notRouted` is expected (`IMP-03-file-at-base.log`). With the stand-in, the same container: `Tests  6 passed (6)` (`IMP-05`). Removing the stand-in again (M1) fails exactly those two cases; making it answer `true` (M2) fails exactly the same two (`IMP-06`).
2. **Only the VPN overview asks today (informational for ARCH-REV-001 AR-001).** A recording stand-in showed that during this file's six cases the module is asked twice, both times by `PrivateNetworkRole.vpnOverview` (`private-network-role.ts:229`) through the GraphQL resolver (`api/graphql/types/private-network.ts:173`); the admission facts and the PeerDirectory hint do not ask in these cases. The stand-in still answers all three importers, so the comment is worded as the reviewer suggested for the whole file ("asks … for the VPN overview, the admission facts and the peer directory"); it does not claim that every case reaches all three. A positive control (no stand-in, `fs.existsSync('/.dockerenv')` logged) saw the real check once (`IMP-07`).
3. **AC-002 by the strong method.** `evidence/IMP-scripts/hide-marker.sh` builds a private mount namespace (tmpfs root, every top-level directory bind-mounted, the two top-level files `/.dockerenv` and `/entrypoint.sh` left out, `chroot`) inside the loopback-only namespace; in it `/.dockerenv does not exist`. The file passes there with the stand-in (6 of 6) and without it (the base's file, 6 of 6): the stand-in reproduces the ordinary machine. The machine's own marker is unchanged (`ls` before and after in the log); I did not rename or delete it. First attempt of this check: the helper's `chroot` reset the working directory to `/`, so `pnpm` found no package and printed no results; I fixed the helper (`cd` into the original directory inside the chroot) and reran; the first run's log was replaced, not kept.
4. **The unit suite before and after, by case.** `pnpm -C autobyteus-server-ts test:unit` in the same isolated environment: before (code = base) `Test Files  8 failed | 1246 passed | 5 skipped (1259)`, `Tests  23 failed | 10832 passed | 15 skipped (10870)`; after `7 failed | 1247 passed`, `22 failed | 10833 passed`. The two NAS-08 cases are the only ones fixed; 21 cases in 7 other files fail in both runs (the known-red list, FU-001). One case failed after and not before: `user-file-routes` F15 (a same-size, same-mtime ETag case). It is the file's known flake (autobyteus-55 FU-009): run alone four times at the same commit, it fails 5, 3, 4 and 3 cases, a different set each time (`IMP-11b`), and neither it nor anything it imports is touched by this change. The runs' vitest `--outputFile.json` option did not take effect (a second `--` after `pnpm … test:unit --`), so the comparison reads the console logs' `FAIL` lines and per-file result lines; both runs used the identical command.
5. **Both console logs are 1.6 MB each:** the ticket keeps an excerpt of each (the failing cases, failing files and the summary) and the compare log; the full logs stay in my scratch folder, which I remove at the end.
6. **Scope oracle, first run:** one of my own checks matched `describe` in the import line and reported FAIL; I fixed the pattern (`^describe`) and reran; only the rerun's log is kept. The product diff was not at fault.
7. **No deviation from the design.** One block after the imports: the reviewer's comment wording (AR-001) and the design's one `vi.mock` line. No src change, no other file.
