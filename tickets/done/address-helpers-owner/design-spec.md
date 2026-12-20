# Design Spec · Round 28 · The server's address helpers move to server-addressing

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–004, AC-001–003, DEC-001–007). Task autobyteus-136.
- Evidence: investigation-notes.md E1–E17. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md, repository `DESIGN.md` (rule 11; rule 12 checked: not triggered, E10), ticket-scope.md; precedents Round 24 (a piece moved to its owner) and Round 27 (two commits with per-commit emit proofs; whole-file check over every touched file).

## Current-State Read

- `server-addressing` lists the node's own reachable URLs and classifies them; to do so it imports two pure, import-free helpers kept in `remote-access/services`: the IP address ranges and node base-URL normalization (E1–E4). That is server-addressing's only import of remote-access, while remote-access imports `runsInContainer` from server-addressing (E1).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two files and their two tests moved unchanged; 13 import lines in 10 files; 1 docs line (commit 1). Commit 2: 17 `export` keywords, one 3-line dead function, one condition and one import name.
- **architectural_risk: Low.** Emitted JS identical apart from specifiers (E8), then exactly E16; nothing stored; no build input (E10).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E3 | candidate service :3–11; the two helpers; 10 importers, 2 tests | One back direction, two pure helpers | Move them |
| E4, E13, E17 | server-addressing; utils; node-access/domain/ip-network.ts | The owner of the node's addresses and URL candidates | Owner: server-addressing (DEC-002) |
| E5, E6 | cycle check | Pair gone at d1–d3; 3 review entries = replaced edges | Shape confirmed on this base |
| E7–E9, E16 | SD-01 | Typecheck baseline; d.ts clean; JS identical / exactly E16; 17 test files pass | Proofs per commit |
| E12 | docker/wsl/check-archive.sh:40 | `runs-in-container.ts`'s built path is a release input | Not the file to move |
| E14, E15 | touched files | 16 + 1 unused exports, 1 dead function, 1 redundant condition | Commit 2 |

## Data Contract

- None changes. Persisted data: **Not Affected**.

## Intended Change

**Commit 1 (moves and paths):**

1. `git mv S/src/remote-access/services/ip-address-ranges.ts S/src/server-addressing/ip-address-ranges.ts` and `git mv S/src/remote-access/services/url-normalization.ts S/src/server-addressing/url-normalization.ts` (contents unchanged).
2. Import specifiers → the new paths (base line numbers):
   - `S/src/server-addressing/server-address-candidate-service.ts:10` `"../remote-access/services/ip-address-ranges.js"` → `"./ip-address-ranges.js"`; `:11` `"../remote-access/services/url-normalization.js"` → `"./url-normalization.js"`;
   - `S/src/memory-sync/hub/memory-hub-config.ts:1`, `S/src/remote-collaboration/pairing/peer-pairing.ts:4`, `S/src/remote-collaboration/settings/peer-directory.ts:4`: `"../../remote-access/services/url-normalization.js"` → `"../../server-addressing/url-normalization.js"`;
   - in `S/src/remote-access/services/`: `client-facing-url-resolver.ts:7`, `node-network-service.ts:32`, `remote-access-pairing-service.ts:3`, `pairing-url-policy.ts:2`: `"./url-normalization.js"` → `"../../server-addressing/url-normalization.js"`; `ipv4-networks.ts:1`, `network-interface-classifier.ts:8`, `pairing-url-policy.ts:10`: `"./ip-address-ranges.js"` → `"../../server-addressing/ip-address-ranges.js"`.
3. `git mv S/tests/unit/remote-access/ip-address-ranges.test.ts S/tests/unit/server-addressing/ip-address-ranges.test.ts` and the same for `url-normalization.test.ts`; in each, line 2's `"../../../src/remote-access/services/…"` → `"../../../src/server-addressing/…"` (DEC-003).
4. `S/docs/features/remote_access.md:24`: "`ip-address-ranges.ts`" → "`src/server-addressing/ip-address-ranges.ts`" (the row keeps listing it as one of the files the network facts use).

**Commit 2 (whole-file cleanup, DEC-005):**

5. Drop only the `export` keyword (declarations stay):
   - `S/src/memory-sync/hub/memory-hub-config.ts`: `MEMORY_SYNC_REST_PREFIX` (:3), `MEMORY_SYNC_HEALTH_PATH` (:4), `MEMORY_SYNC_BATCHES_PATH` (:5);
   - `S/src/remote-access/services/ipv4-networks.ts`: `ipv4NetworkCovers` (:39);
   - `network-interface-classifier.ts`: type `MirroredWsl` (:59);
   - `node-network-service.ts`: type `VpnAdmissionSource` (:40);
   - `pairing-url-policy.ts`: types `PairingUrlTransportSecurity` (:12), `PairingServerBaseUrlPolicyDecision` (:14), `PairingServerBaseUrlPolicyOptions` (:20); `isTrustedPrivateHttpHost` (:69);
   - `S/src/remote-collaboration/pairing/peer-pairing.ts`: `PAIR_ADDRESSES_MAX` (:31), `PAIR_ADDRESS_PROBE_TIMEOUT_MS` (:33), types `PairCaller` (:52), `PendingPairRequest` (:76), `OutstandingPairRequest` (:87);
   - `S/src/remote-collaboration/settings/peer-directory.ts`: type `PairedPeerInput` (:55);
   - `S/src/server-addressing/url-normalization.ts`: class `RemoteAccessUrlError` (:1).
6. Delete `resetClientFacingUrlResolverForTests` (`client-facing-url-resolver.ts:88–90`) and the blank line before it; `let singleton` stays (still assigned by `??=`).
7. `pairing-url-policy.ts:93` `if (error instanceof RemoteAccessUrlError || error instanceof TypeError || error instanceof Error) {` → `if (error instanceof Error) {`; line 2 imports only `normalizeNodeBaseUrl`.

- The exact trial diffs of both commits and their measurements are in `evidence/SD-01-measure.log`.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/remote-access/services/ip-address-ranges.ts` → `S/src/server-addressing/ip-address-ranges.ts` | Rename, content unchanged | REQ-001 |
| `S/src/remote-access/services/url-normalization.ts` → `S/src/server-addressing/url-normalization.ts` | Rename (commit 1); `export` of `RemoteAccessUrlError` (commit 2) | REQ-001, REQ-003 |
| `S/src/server-addressing/server-address-candidate-service.ts` | Import paths (2 lines) | REQ-001 |
| `S/src/memory-sync/hub/memory-hub-config.ts` | Import path; 3 `export` keywords | REQ-001, REQ-003 |
| `S/src/remote-collaboration/pairing/peer-pairing.ts` | Import path; 5 `export` keywords | REQ-001, REQ-003 |
| `S/src/remote-collaboration/settings/peer-directory.ts` | Import path; 1 `export` keyword | REQ-001, REQ-003 |
| `S/src/remote-access/services/client-facing-url-resolver.ts` | Import path; delete the dead reset function | REQ-001, REQ-003 |
| `S/src/remote-access/services/node-network-service.ts` | Import path; 1 `export` keyword | REQ-001, REQ-003 |
| `S/src/remote-access/services/remote-access-pairing-service.ts` | Import path | REQ-001 |
| `S/src/remote-access/services/ipv4-networks.ts` | Import path; 1 `export` keyword | REQ-001, REQ-003 |
| `S/src/remote-access/services/network-interface-classifier.ts` | Import path; 1 `export` keyword | REQ-001, REQ-003 |
| `S/src/remote-access/services/pairing-url-policy.ts` | Import paths (2 lines); 4 `export` keywords; condition and import name | REQ-001, REQ-003 |
| `S/tests/unit/remote-access/{ip-address-ranges,url-normalization}.test.ts` → `S/tests/unit/server-addressing/` | Rename; import line | REQ-001, REQ-002 |
| `S/docs/features/remote_access.md` | Line 24 | REQ-004 |

Deliberately left alone (Keep): `runs-in-container.ts` (E12); `node-access/domain/ip-network.ts` and the two encodings of the Tailscale range (E17, FU-001); the name `RemoteAccessUrlError`; the two test hooks (DEC-006); exports that tests import of live production code; the tests' `describe` labels. Follow-ups: FU-001 (not urgent).

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: candidate listing (`server-address-candidate-service.ts:23` and neighbours) → range checks; interface classification (`network-interface-classifier.ts:115`, `:144`) → range checks; pairing URL policy (`pairing-url-policy.ts:40`) → range checks. Only the helpers' file location changes.
- UC-003: pairing (`remote-access-pairing-service.ts`, `pairing-url-policy.ts:91`), peer pairing and directory, memory-sync hub config, client-facing URL resolver, node network report → `normalizeNodeBaseUrl`. Only the location changes; at `pairing-url-policy.ts:93` every thrown value that was caught as an `Error` still is (E15), with the same code, message and status.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction) plus dead-code removal in touched files. Root cause: the node's address vocabulary kept in a feature module (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged.

## Ownership Map

- server-addressing owns the node's own addresses: listen address, reachable URL candidates, and now the address ranges and base-URL normalization they use. remote-access owns phone pairing and the network report; remote-collaboration owns peer pairing; memory-sync owns its hub configuration; node-access owns admission (including its CIDR sets).

## Ownership Overlap Check (Principle 10)

- One pass. Items: address ranges and base-URL normalization (server-addressing), admission's CIDR sets (`node-access/domain/ip-network.ts`), the pairing URL policy (remote-access), the interface classifier (remote-access). Requirement-change test: how a node base URL is normalized touches only `url-normalization.ts`; which octets count as private / link-local / Tailscale touches only `ip-address-ranges.ts` — **except** the Tailscale IPv4 range, which `ip-network.ts`'s `TAILSCALE_NETWORKS` also encodes (E17). That overlap exists on the base, is not created or widened by this round (no new user of either), and unifying it changes code paths admission and classification share → FU-001. Nothing else found.

## Existing Capability / Subsystem Reuse Check

- Searched server-addressing, node-access and utils for URL normalization and range checks: E17's CIDR set is the only neighbour; nothing duplicates `normalizeNodeBaseUrl`. The helpers move as they are.

## Dependency Rules

- server-addressing must not import remote-access (this round's outcome); the cycle check enforces it.
- Removed module edges: server-addressing → remote-access; memory-sync → remote-access; remote-collaboration/pairing and /settings → remote-access/services (each importer's only one, E5). New edges, all in existing or pair-free directions: memory-sync, remote-collaboration (pairing, settings) and remote-access → server-addressing. remote-access → server-addressing grows from 1 import to 8 lines, one direction.

## Interface Boundary Mapping / Check

- The moved files' exports are unchanged in commit 1; commit 2 makes `RemoteAccessUrlError` module-private (it is still thrown and still an `Error`). Commit 2 narrows eight files' export lists by declarations nothing imports; declaration emit stays clean (the types remain local declarations in the emitted `.d.ts`, as in Rounds 24 and 27).

## Empty Indirection Check (Principle 8)

- No new layer.

## Folder Boundary Check

- 0 new pairs. The review block's 3 entries (E6) are dispositioned: each is an importer whose only edge to remote-access is replaced by one to server-addressing (E5); server depth-1 edges 667 → 666.

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: the old paths (no re-export); `resetClientFacingUrlResolverForTests` (dead); the redundant operands at `pairing-url-policy.ts:93`.
- Dead code: the moved files have none; the touched files' 17 unused `export` modifiers go in commit 2 (E14, E15). Test-only production code that tests do call: DEC-006 (Round 27 FU-002).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export from the old remote-access paths | Keeps a second path and the edge for whoever uses it |
| Move `runs-in-container.ts` instead | Its built path is imported by `docker/wsl/check-archive.sh:40`: a release-input change needing Docker and WSL build-only runs (E12) |
| Move to `utils/` | Measured clean, but the node's address vocabulary is not a generic utility (E13, DEC-002) |
| `ip-address-ranges.ts` to `node-access/domain` | Admission's CIDR sets, not the node's own address classification; would split the two helpers across owners (DEC-002) |
| Inline copies into server-addressing | Two copies of each helper |

## Change / Refactor Sequence

1. Commit 1: steps 1–4.
2. Commit 2: steps 5–7.
3. After each commit: cycle check (commit first) including its review block; typecheck; declaration emit; ES-module emitted-JS comparison (commit 1 vs base: moved files identical, importers specifier-only; commit 2 vs commit 1: exactly E16). AC-001 grep and git checks; the 17 test files of E9 (AC-003).

## DESIGN.md Rule 12 Obligations

- Not triggered: no workspace-package import, script, tsconfig, workflow, lockfile or `docker/**` change; the moved files import nothing (E10). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- DEC-002's choice of owner; E17's overlap is recorded, not fixed.

## Design Walk (Mandatory)

- UC-001: grep empty; d1/d2/d3 79/221/255, 0 new pairs, review entries = replaced edges (measured).
- UC-002/UC-003: JS identical apart from specifiers, then exactly E16; the 17 test files pass (measured, 172 tests).

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted JS: `ts.transpileModule` with `module: ESNext`, comments removed (a `.cjs` script with `NODE_PATH` pointing at the server's `node_modules`, since ES-module imports ignore `NODE_PATH`).
- No user nodes or real data; no release, publish, version or tag (release hold for #882). Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
