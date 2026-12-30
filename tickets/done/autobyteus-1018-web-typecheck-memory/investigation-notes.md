# Investigation Notes: autobyteus-1018

## Meta

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1018-web-typecheck-memory`, branch `codex/autobyteus-1018-web-typecheck-memory`
- Base and finalization target: `origin/personal`, base `6d2bf0d5a1`
- Authorities read (2026-12-29): `requirements-engineering.md`, `design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, `handoff.md`, `reality-check.md`, `project-documents.md`; repository `DESIGN.md`; `TESTING.md` lines on the typechecks
- Status: complete

## Request

The Task's text, its four comments and six attached files (1001 FU-004, 827 FU-003, 1003 FU-002, 927 FU-002). They had established: the abort, the wrong exclusion, and that correcting it alone stops the abort (compiler only). Open: how to make Nuxt write the right entry, the whole gate, and the headroom.

## Findings

| # | Finding | Established | Source |
| --- | --- | --- | --- |
| F1 | Nuxt adds `<workspaceDir>/node_modules` to its module folders and writes each of them into the generated `exclude` | Read | nuxt 3.21.11 `dist/index.mjs:6472`; `@nuxt/kit` `dist/index.mjs`, `_generateTypes` |
| F2 | Without a `workspaceDir` in the config, Nuxt searches for one, and a `pnpm-workspace.yaml` is searched first and taken from the **furthest** parent. `/Users/normy/autobyteus_org/pnpm-workspace.yaml` wins over the repository's | Read, and reproduced: resolved `workspaceDir` is `/Users/normy/autobyteus_org` | `@nuxt/schema` `dist/index.mjs:839`; `pkg-types` `findWorkspaceDir`; SD-01 |
| F3 | So the repository's `node_modules` is not excluded, and Nuxt's own `dist/app` (in the generated `include`) enters the program: 5382 files instead of 5236 | Measured | SD-01 |
| F4 | `workspaceDir: '..'` in `nuxt.config.ts` (resolved against the web package) gives an identical generated config and file list, and the gate passes | Measured, whole gate | SD-01 |
| F5 | In a standalone checkout Nuxt already finds the repository, so the setting changes nothing there, also with `BUILD_TARGET=electron` | Measured | SD-01 |
| F6 | `workspaceDir` also feeds the dev server's allowed folders and Nitro's module folders. In a nested checkout these named the outer workspace; now they name the repository, as on a release runner | Read | `@nuxt/vite-builder` `dist/index.mjs:1965`; `@nuxt/nitro-server` `dist/index.mjs:225` |
| F7 | The needed heap is 3840 to 4096 MB. The compiler's real memory is 4.4 GB at a limit of 4096 and 4.5 GB at 6144 | Measured | SD-01 |
| F8 | Other packages' build output adds 13 declaration files; same errors, same memory. The earlier "build output" explanation (1001) was mostly F3: 146 of 159 files | Measured | SD-01 |
| F9 | The gate compares counts with the baseline even when a compiler did not finish, and prints every unread file as `lower` | Read | `scripts/typecheck-gate/run-typecheck-gate.mjs`, `runTypecheckGate` |
| F10 | The server package uses the same runner, so F9's repair serves both gates | Read | `autobyteus-server-ts/scripts/typecheck.mjs:11` |
| F11 | The desktop build runs this gate, on macOS runners with 7 GB | Read | `autobyteus-web/package.json:47-52`; `.github/workflows/release-desktop.yml`; `scripts/typecheck.mjs` comment |

Not run: a release runner (AC-005 does it), Windows and Linux.

## Reproduction

In any worktree below `/Users/normy/autobyteus_org`, after `pnpm install --frozen-lockfile`: `pnpm -C autobyteus-web typecheck` aborts. The prototype (two lines) was removed; the design states them.

Temporary diagnostics: throwaway scripts and one clone under `/tmp/1018`, never in the repository; removed.

## Supplements

| Path | Purpose |
| --- | --- |
| `evidence/SD-01-heap-and-inputs.txt` | All measurements |

Structural surfaces: one Nuxt config value, one heap constant, the shared gate runner's report. No API, stored data, security or concurrency. Product Design: not requested.
