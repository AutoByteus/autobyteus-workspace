# Design Spec · Round 17 · Pass the caller's corepack cache to the generated-GraphQL check

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-112.
- Evidence: investigation-notes.md E1–E5.
- Design: SR-002, 2026-12-15 UTC, Solution Designer.

## Current-State Read

- The test spawns the web check with `{ PATH, HOME: scratch, TMPDIR: scratch }`.
- A corepack `pnpm` then sees an empty cache and downloads the web's pinned pnpm 10.28.1, so it fails offline even where 10.28.1 is cached (E2, E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One test file, about 15 lines.
- **architectural_risk: Low.** Test-only; no src, script, build, gate, pin or data change.
- **Route:** Small/Low matches the direct rule. Per DEC-004 the Architecture Reviewer comes first, then an independent code review.
- **DESIGN.md rule 12:** not triggered. The gate's command and the release paths are unchanged, and no release path runs this test (E5).

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1, E2 | test :31–35; corepack.cjs:13018–13019 | Scratch HOME hides the cache; corepack's rule known | Forward `COREPACK_HOME` by that rule | — |
| E3 | uid 65534 run; R13 API-13e | Not container-specific; standalone pnpm unaffected | Corepack-only fix suffices | — |
| E4 | SD-01 | Offline pass (root, nobody, XDG); stale → fail; empty cache → named failure | Feasible, guard intact | — |
| E5 | `.github/workflows` | No CI runs it | Running offline widens the guard | — |

## Intended Change

All changes are in `autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts`.

- Import `homedir` from `node:os`.
- Add `corepackEnv()`, returning:
  - `COREPACK_HOME`: `process.env.COREPACK_HOME`, otherwise `join(XDG_CACHE_HOME ?? LOCALAPPDATA ?? join(homedir(), process.platform === "win32" ? "AppData/Local" : ".cache"), "node", "corepack")`;
  - `COREPACK_ENABLE_NETWORK`, only when the caller set it.
- `check`'s env becomes `{ PATH, HOME: scratch, TMPDIR: scratch, ...corepackEnv() }`.
- A doc comment on `corepackEnv`: "The caller's corepack cache, found as corepack finds it. The check runs with a scratch HOME, so without this a corepack `pnpm` would not see the pinned pnpm the machine already has and would download it again (offline: a red that is not about the generated file). Its network switch is passed on too."
- No change to the case body or its assertions.

The trial code is in evidence/SD-01 ("Trial diff"). The implementer may refine names; the behaviour must stay as above.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts` | Pass corepack's cache folder and network switch to the check | REQ-001–003 |

## Terminology

- **Pinned pnpm:** the `packageManager` version of `autobyteus-web` (10.28.1).

## Use Cases And Production Paths (Mandatory)

- No production path. The web `codegen:check` command is unchanged.

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- The defect sits where the test builds the child's environment, and the fix stays there. The scratch HOME's purpose (no user config) is preserved. Only a tool cache, which holds no user data, is passed through.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

- The check's corepack writes to the caller's corepack cache, as any `pnpm` run by the caller does. Before, it wrote a throwaway copy into the scratch folder.

## Data-Flow Spine Inventory

Not applicable.

## Primary Execution Spine(s)

- Test → `codegen-local.mjs --check` → `pnpm exec graphql-codegen` (through corepack, using the caller's cache) → compare → exit 0 or 1.

## Return Or Event Spine(s)

Unchanged.

## Bounded Local / Internal Spines

Unchanged.

## Spine Narratives (Mandatory)

- See Primary Execution Spine.

## Spine Actors / Main-Line Nodes

Unchanged.

## Ownership Map

- The test owns the child's environment.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

- No shared helper builds a child environment for corepack. One local function is enough.

## Main Domain Subject Naming Check

- `corepackEnv` says what it returns.

## Dependency Rules

- Node built-ins only.

## Interface Boundary Mapping

None.

## Interface Boundary Check

None.

## Subsystem / Capability-Area Allocation

- Server architecture tests (`tests/architecture/others`).

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

None.

## Final File Responsibility Mapping

See Change Scope.

## Applied Patterns

- Pass through exactly the tool settings the child needs, and isolate the rest.

## Target Subsystem / Folder / File Mapping

See Change Scope.

## Folder Boundary Check

- Test-only.

## Derived Layering

Unchanged.

## Legacy Removal Policy (Mandatory)

Nothing to remove.

## Removal / Decommission Plan (Mandatory)

None.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Skip offline | The check can run offline; skipping weakens the guard (user's rule) |
| Pass the whole caller environment, or the real HOME | Loses the isolation from user config that autobyteus-345 chose |
| Change `codegen-local.mjs` to call graphql-codegen without pnpm | Out of scope (the developers' command; the Task allows only the test and its support) |
| Change the web pin to 10.28.2 | Forbidden here; FU-001 |
| Prime a cache inside the test | Would need the network, or would copy the caller's cache anyway |

## Concrete Examples / Shape Guidance

- See Intended Change and the trial diff in evidence/SD-01.

## Change / Refactor Sequence

1. Implement `corepackEnv` and the env change.
2. Run the AC-001–003 runs: offline as root; offline as uid 65534 with the cache under `HOME` and under `XDG_CACHE_HOME`; online; a stale-file mutation; an empty cache.
3. Typecheck, unit suite comparison, cycle check.

## DESIGN.md Rule 12 Obligations

- Not triggered (above).

## Key Tradeoffs

- Corepack's folder rule is duplicated in the test (three lines). It is the documented rule, and a drift would show as an offline red, never a false pass.

## Risks

- None material.

## Design Walk (Mandatory)

- **Build container, offline, cache present:** `COREPACK_HOME=/root/.cache/node/corepack` → pnpm 10.28.1 from the cache → compare → pass. Stale file → fail.
- **Laptop online:** the user's cache → pass, with a download only if not yet cached, into the user's cache.
- **Offline, no pinned pnpm:** corepack's error appears in the assertion output → an honest red.

## Guidance For Implementation

- **Offline runs:** `unshare --net -- bash -c "npx vitest run <file>"` (root).
- **Non-root runs:** `unshare --net -- setpriv --reuid=65534 --regid=65534 --clear-groups --inh-caps=-all --bounding-set=-all env HOME=<home> [XDG_CACHE_HOME=<dir>] PATH=$PATH npx vitest run <file> --cache=false`, with a copy of the corepack cache owned by 65534. Scratch only; remove it afterwards.
- **Isolated validation runner:** prime its `COREPACK_HOME` with pnpm 10.28.1 first.
- Never commit `dist/`. No user nodes, real data, release, publish, version or tag.
