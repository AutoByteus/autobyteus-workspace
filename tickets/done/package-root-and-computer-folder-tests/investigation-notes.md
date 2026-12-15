# Investigation Notes · autobyteus-109 (Task 98 Round 14) · package-root-and-computer-folder-tests

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests`, branch `codex/package-root-and-computer-folder-tests`, created right after `git fetch origin personal` from origin/personal `6e9276780090f14f56fc22bf1ef44ed386c526fc` (Round 13's records commit).
- S = `autobyteus-server-ts`. This container runs as uid 0 and has no `/System`.

## Initial Request And Clarifications

- Standing user rule "urgent first" (Round 12 FU-001; Tasks 108–112, one at a time). **autobyteus-109**, IN_PROGRESS. Done-when as saved: "(1) The tests no longer depend on the machine they run on: they pass in the build container and on an ordinary machine, with the machine fact (the root user, /System) stood in by the tests. (2) The real case keeps a test of its own (an unreadable folder is refused; an operating-system folder is refused: still tested by an existing or an added test). (3) No src file changes behaviour. (4) Merged on origin/personal, worktree and branches cleaned up, follow-ups recorded, and the Project Task Manager told so that autobyteus-16 can be updated." Constraints: as 107/105/103; no rule-file change without the user's yes (83 FU-014's TESTING.md idea stays out); no publish, version or tag; no node touched; only unreadable-package-root.test.ts and computer-folder-refusals.test.ts and the test support they use; do NOT make the product refuse or allow differently. Facts as saved: the unreadable case fails only as root (16's group A, from autobyteus-46 FU-004); `/System` reads `notAFolder` on Linux (no earlier follow-up).

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `tests/unit/agent-package-definitions/unreadable-package-root.test.ts` (2 cases) makes `external/agents` unreadable with `chmod 0o000` and expects the store to keep its last definitions with `DEFINITION_SOURCE_UNAVAILABLE` "could not be read". As root, `chmod` does not stop reads: both fail here (`['alpha','ext']` listed; no issue). It needs `pnpm prepare:shared` (contracts dist) to load. | Run, Read |
| E2 | The package-definition code reads through the shared `fs.promises` object (`import fs from "node:fs/promises"` or `import { promises as fs } from "node:fs"`; no named-function imports under src/agent-package-definitions, src/agent-definition, src/collaboration-definition-admission, src/agent-team-definition). So a test can stand in an unreadable folder by spying those functions. The unavailable issue is raised in `agent-package-definition-store.ts:116–130` (`markSourceUnavailable`). | `git grep`, Read |
| E3 | `tests/unit/computers/computer-folder-refusals.test.ts:68` expects `reasonOf("/System")` = `system` (with `places.platform: "darwin"`). `checkShareable` (src/computers/computer-folder-refusals.ts:100–145) first realpaths and stats the given path; `/System` exists only on macOS, so on any Linux machine (not only containers) it answers `notAFolder` — which is the product's correct answer there. The darwin never-list check (`NEVER_LISTED.darwin`, `within(real, "/System")`) is reached only when the path exists. The module imports `{ readdir, realpath, stat }` by name from `node:fs/promises`, so a stand-in needs a module mock, not a spy. Last change: 32984bde4e (autobyteus-808, 2026-12-12). | Run, Read |
| E4 | Real cases that stay real: on a machine that honours permissions (any non-root user; API/E2E's unprivileged run here), the chmod path is real; `computer-folder-refusals.test.ts` keeps `reasonOf("/dev")` = `system` (real on Linux and macOS), and on macOS `/System` is real. | Read |
| E5 | **Feasibility measured** (evidence/SD-01): (a) the unreadable file with a probe ("does this process read a 0o000 folder?") and, only then, `EACCES` from `fs.promises` readdir/opendir/readFile/open for the folder and below and stat/lstat/access/realpath below it, restored when the folder is made readable again → 2/2 as root; (b) the refusals file with `vi.mock("node:fs/promises")` mapping `/System` to a test-owned folder for `realpath`/`stat`, only where the machine has no `/System` → 7/7. Both files restored afterwards. | Run |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- The EACCES stand-in emulates POSIX 0o000 on a folder: listing or opening it or anything below fails; stat of the folder itself succeeds. If the store later reads through another API, the stand-in would need that function too; the probe keeps the real path wherever permissions work, so a gap would show there.

## Requirement Implications

- Two test-only stand-ins, each active only where the machine lacks the fact; product decisions untouched.

## Notes For Architecture Design

- Stand-ins live in the two test files (or a small helper under tests/helpers if the implementer prefers), each with a comment naming the machine fact and where the real case runs.
