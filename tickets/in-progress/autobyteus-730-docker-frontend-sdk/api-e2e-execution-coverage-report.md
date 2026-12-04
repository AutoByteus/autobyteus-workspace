# API/E2E Execution Coverage Report — autobyteus-730 (Server Docker build: the frontend SDK manifest)

Latest result: **Round 1 (API-REV-001) on 92b2079c62: Pass**, 96%. Small / Low, direct route: test-code review `Not Required — direct low-risk route` (no test code changed). Delivery's build-only Server Docker run on both architectures is the image's own proof.

## Round 1 — IR-001 on 92b2079c62

- The failure (delivery, Server Docker Release run 47290301859, tag v1.5.15-beta.9 → `ad7263b654`): builder step 30/30 `pnpm --filter autobyteus-server-ts deploy /out/server-package --legacy --prod` → `ERR_PNPM_WORKSPACE_PKG_NOT_FOUND In autobyteus-web: "@autobyteus/application-frontend-sdk@workspace:*" … no package named "@autobyteus/application-frontend-sdk" is present in the workspace`.
- Method, no Docker daemon: `replay_builder.py` replays the builder stage of the commit's `Dockerfile.monorepo` in an empty folder: exactly its COPY instructions, in order, from a `git archive` of the commit; its `pnpm install --frozen-lockfile`; then the deploy command of the final RUN. The build RUNs between them (contract builds, prisma generate, the server and mobile-web builds) are skipped: they make build output, not workspace packages. env -i, a scratch HOME, the local pnpm store; pnpm 10.28.2 (the `packageManager`), Node 22.
- Evidence: `evidence/api-e2e/`.

| Case ID | Criteria | Result | Command | Evidence → look for |
| --- | --- | --- | --- | --- |
| API-730D-01 | The failure reproduces without Docker | **Fail on the base, as required** | `replay_builder.py <ad7263b654 tree> <its Dockerfile.monorepo>` | `replay-tag.log`: install `[exit 0]`; the deploy: `ERR_PNPM_WORKSPACE_PKG_NOT_FOUND In autobyteus-web: "@autobyteus/application-frontend-sdk@workspace:*" …`, "This error happened while installing a direct dependency of …/autobyteus-web", `[exit 1]`: the runner's line |
| API-730D-02 | The fix makes the deploy pass | **Pass** | the same on the `92b2079c62` tree | `replay-head-92b2079c62.log`: install `[exit 0]`, deploy `[exit 0]`; the server package folder holds `package.json`, `node_modules`, `prisma`, `application-packages` |
| API-730D-03 | Manifest only is enough for the builder's later steps | **Pass (read)** | `grep -rl '@autobyteus/application-frontend-sdk'` over `autobyteus-web`, `autobyteus-server-ts`, `autobyteus-ts` | only `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` and `autobyteus-server-ts/tests/architecture/application-framework-boundaries.test.ts` import it: neither is in the server build or `build:mobile-web`. The full build is delivery's build-only run |
| API-730D-04 | The guards on the fix | **Pass** | `python3 -m unittest scripts/tests/test_install_from_lockfile.py`, `…/test_docker_build_context_sources.py` at `92b2079c62` | both `OK`; IMP's `scripts/tests` family 278 OK reused |
| API-730D-05 | Origin and the existing check | Recorded | the guard at `822638dd26^`, `822638dd26`, the tag | `check-at-822638dd26p.log` `OK`; `check-at-822638dd26.log` and `check-at-tag.log` `FAILED`: "autobyteus-web links to autobyteus-application-frontend-sdk, whose package.json the Dockerfile does not copy". The check existed and went red at 822638dd26 (autobyteus-39 FU-014); no workflow runs it and TESTING.md names it nowhere |
| API-730D-06 | What the guards do not see (delivery's question 2) | Recorded | `mutate.sh`: mutations of the full-copy proposal (`proposed.diff`: the frontend SDK in both COPY blocks; deploy `[exit 0]`, `replay-proposed.log`; both guards OK, `check-proposed.log`), each running both guards | M1 drop `COPY autobyteus-application-backend-sdk ./…` (a sources COPY): **both OK, not seen**. M2 drop the frontend SDK's sources COPY: **both OK, not seen**. M3 `autobyteus-web` gains a lockfile link to `autobyteus-application-devkit`: `test_install_from_lockfile` **FAILS** (seen). M4 drop `RUN pnpm -C autobyteus-team-stream-contracts build`: `test_docker_build_context_sources` **FAILS** (seen; only the three named contracts have a build rule) |

## Answers to delivery and the PM

1. Reproduction and fix: API-730D-01 (red, the runner's line) and API-730D-02 (green), Docker-free.
2. The guards:
   - **Confirmed:** `test_install_from_lockfile.py` checks, for each importer whose `package.json` the Dockerfile copies, that every lockfile `link:` target's `package.json` is copied (M3 is caught). The second (sources/tsconfig) COPY block is not checked (M1, M2 not caught), and only the three named contracts are checked for a build step (M4).
   - Web, devkit, `applications/*`: a new link from a copied importer (server, web, autobyteus-ts, the SDKs and contracts) to any of them is caught by the manifest rule. A package whose sources the image needs but whose sources COPY is missing is not caught, nor a linked package that needs a build.
   - `prepare-server.*`: it runs in the full checkout, where every workspace package exists, so the copy lists do not apply to it.
   - Today nothing needs more than this fix: the frontend SDK is imported only by test files, so its manifest suffices.

## Confidence

| Category | Score | Why |
| --- | --- | --- |
| Requirement proof | 96% | The runner's exact error reproduced, and gone with the fix, on the real builder file and lockfile |
| Directness | 95% | The builder's own COPY list, install and deploy; the build RUNs skipped (read: no import of the SDK) |
| Integration realism | 94% | No daemon and no linux runner: delivery's build-only run on both architectures is the full proof |
| Environment fidelity | 95% | pnpm and Node versions as the image; macOS instead of Debian for the install (workspace resolution is platform-free) |
| Failure and edge cases | 96% | Red on base, green on fix; guard mutations both ways |
| Durable regression coverage | 95% | The existing guard is red on the base and green on the fix (it is not run automatically: delivery's and the PM's point) |
| **Overall** | **96%** | |

- Broader validation: **Required, delivery's**: the build-only Server Docker run on `92b2079c62`, both architectures, before the merge.
- Cleanup: scratch folders under `/tmp/735-docker` only; no Docker, no push, no tag.
- **Result: Pass.** Next: `/delivery_engineer` (direct route).
