# Investigation Notes · autobyteus-112 (Task 98 Round 17) · web-generated-graphql-offline

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline`, branch `codex/web-generated-graphql-offline`, created right after `git fetch origin personal` from origin/personal `a4048795bb0918e2ee8175bef11d4922cf043357` (Round 16's records commit).
- S = `autobyteus-server-ts`. Environment: Node 22, corepack 0.36.0, uid 0. The `pnpm` on PATH is a corepack shim (`/tmp/pnpmbin/pnpm`). "Offline" means `unshare --net`: no interface up, no route, no DNS.

## Initial Request And Clarifications

- Standing user rule "urgent first" (Tasks 107–112; this is the last). **autobyteus-112**, IN_PROGRESS.
- **DIRECTION, as saved:** "first decide what it is. (1) If the check can run without the network (for example the pinned pnpm already present …), make it do so, so it passes in the isolated build container and on an ordinary machine. (2) If it truly needs the network, say so with evidence, and propose the least change that makes the red honest (…). A check that guards the generated GraphQL file must not be weakened silently: the user's rule is that a stale generated file must still fail somewhere."
- **CONSTRAINTS, as saved:**
  - as 107/105/103: re-fetch before the merge and tell the manager the merge commit; no rule-file change without the user's yes; no publish, version or tag; no node touched;
  - "Only this test and the test support it uses; do not change src behaviour; do not change the pinned pnpm version or the lock files."
- **DONE WHEN, as saved:**
  - "(1) The cause is stated with evidence …, and the test either passes in the isolated build container and on an ordinary machine, or is skipped only where the network is truly missing, with a stated reason.
  - (2) The real case keeps a test of its own: a changed server schema still fails the check wherever it runs with the network (shown by the existing negative case or an added one).
  - (3) No src file changes behaviour.
  - (4) Merged on origin/personal, worktree and branches cleaned up, follow-ups recorded, and the Project Task Manager told so that autobyteus-16 can be updated."

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `S/tests/architecture/others/web-generated-graphql-current.test.ts` (autobyteus-345, `6777be781f`) runs `autobyteus-web/scripts/codegen-local.mjs --check --schema-file <sdl>` with env `{ PATH, HOME: <scratch>, TMPDIR: <scratch> }` only (:31–35). The script runs `pnpm exec graphql-codegen` in `autobyteus-web`, which pins `pnpm@10.28.1`. The root pins 10.28.2. | Read |
| E2 | **Cause: the test hides the caller's corepack cache.** Corepack looks for its cache at `COREPACK_HOME ?? join(XDG_CACHE_HOME ?? LOCALAPPDATA ?? join(homedir(), …'.cache'), 'node/corepack')` (corepack.cjs:13018–13019). With `HOME` set to an empty scratch folder and `COREPACK_HOME`/`XDG_CACHE_HOME` dropped, corepack sees an empty cache and downloads pnpm 10.28.1, **even where the machine has it** (this machine does: `~/.cache/node/corepack/v1/pnpm/10.28.1`). It also drops the caller's `COREPACK_ENABLE_NETWORK`. Offline, the base test fails: "Corepack is about to download …pnpm-10.28.1.tgz … getaddrinfo EAI_AGAIN". Online it passes, downloading into the scratch folder each run. | Read; Run (SD-01) |
| E3 | **Not the build container only.** As uid 65534 with no capabilities and its own cache holding 10.28.1, the base test also fails offline. Round 13's API-13e showed a standalone pnpm (not corepack) first on PATH passes offline with the same scratch HOME, so only corepack's lookup is lost. | Run (SD-01); tickets/done/agent-runtime-node-installs-tests API-13e |
| E4 | **Feasibility measured** (SD-01, trial diff included). The test computes the caller's corepack cache folder by corepack's own rule, passes it as `COREPACK_HOME`, and passes `COREPACK_ENABLE_NETWORK` when the caller set it. Its scratch `HOME`/`TMPDIR` stay. Results:
- online pass;
- offline as root 3/3 pass;
- offline as uid 65534 pass, with the cache under `HOME` and with it under `XDG_CACHE_HOME` only;
- with the generated file made stale, offline fails with "out of date" (the guard works offline now);
- the schema-changed half of the same case still runs in every passing run;
- with an empty cache offline (a machine truly without the pinned pnpm), it fails with corepack's own message naming the download (and, with `COREPACK_ENABLE_NETWORK=0`, "Network access disabled by the environment");
- server typecheck at its baseline.

The trial was reverted. | Run |
| E5 | No CI workflow runs this test or `codegen:check` (`git grep` over `.github/workflows`), so it is guarded where developers and agents run the server suite. Making it run offline makes it guard in more places, not fewer. | `git grep` |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- **A machine with neither the pinned pnpm cached nor a network** cannot run the guard: it has no pnpm 10.28.1 to run. The test then fails with a message naming the cause, so the red is honest. A skip there was considered and rejected (DEC-003).
- **The isolated validation runner** sets its own `COREPACK_HOME` to a fresh folder. It passes only if that folder holds pnpm 10.28.1, which an offline machine needs anyway. Validation primes it (for example by copying the cache, or `corepack install` while online).

## Requirement Implications

- A test-only change: pass the caller's corepack settings through. No skip.

## Notes For Architecture Design

- The web pin 10.28.1 vs the root's 10.28.2 is a follow-up (FU-001). The Task forbids changing pins.
