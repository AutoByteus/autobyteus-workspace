# Investigation Notes — autobyteus-730 Docker fix: the server image's builder lacks the frontend SDK's manifest

## Meta

- Inside Task autobyteus-730 (the beta.9 release). The route was requested by `/delivery_engineer` under the PM's binding rulings (delivery's message, 2026-12-04).
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-730-docker-frontend-sdk`, branch `codex/autobyteus-730-docker-frontend-sdk`, base origin/personal `ad7263b654` (the v1.5.15-beta.9 release commit). Target: `origin/personal`; delivery merges.
- Authorities read: `requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`, `architecture-design.md`, `design-principles.md`, `project-documents.md`, `handoff.md`; `DESIGN.md` rule 12 (a release build starts from `pnpm install` alone; a build-step change proves itself on the build-only run); `RELEASE.md` "Build-only release run". All were read in this conversation.

## Findings

| ID | Finding | How established |
| --- | --- | --- |
| F-01 | Server Docker Release run 47290301859 (tag v1.5.15-beta.9) fails in both "Build Server Image" jobs at `pnpm --filter autobyteus-server-ts deploy /out/server-package --legacy --prod`: `ERR_PNPM_WORKSPACE_PKG_NOT_FOUND In autobyteus-web: "@autobyteus/application-frontend-sdk@workspace:*" … no package named … is present in the workspace` | Delivery's log `…/release-v1.5.15-beta.9/tickets/in-progress/release-v1.5.15-beta.9/evidence/delivery/rollout-docker-failed-run-47290301859.log` (Read) |
| F-02 | `822638dd26` (autobyteus-39 FU-014, in beta.9, not in beta.8) added `"@autobyteus/application-frontend-sdk": "workspace:*"` to `autobyteus-web/package.json` devDependencies (L181), with a lockfile link entry | `git show --stat 822638dd26` (Read) |
| F-03 | `autobyteus-server-ts/docker/Dockerfile.monorepo` copies, before the install, the manifests of ts, sdk-contracts, backend-sdk, the three stream/presentation contracts, server-ts and web (L18-27), and later their sources (L33-40). It does not copy `autobyteus-application-frontend-sdk` | Read at `ad7263b654` |
| F-04 | The only importer of the frontend SDK in `autobyteus-web` is `tests/e2e/application-page-isolation-probe.mjs`, a test. Nothing the image builds (`build:mobile-web`) or deploys imports it. In the failed run, the web build succeeded without the package | grep (Read); delivery's log |
| F-05 | The frontend SDK has no `prepare` or `postinstall` script. Its only dependency is `@autobyteus/application-sdk-contracts`, which the Dockerfile already copies | Its `package.json` (Read) |
| F-06 | The existing source-only guard `scripts/tests/test_install_from_lockfile.py` (check at L129: "links to X, whose package.json the Dockerfile does not copy") fails on `ad7263b654` | `python3 -m unittest discover -s scripts/tests -p test_install_from_lockfile.py` → FAILED (Reproduced) |
| F-07 | With one line, `COPY autobyteus-application-frontend-sdk/package.json ./autobyteus-application-frontend-sdk/`, after the backend-sdk manifest line, the guard passes (8 tests OK) | Temporary edit, reverted; `git status` clean afterwards (Reproduced) |
| F-08 | No pipeline and no pre-tag step runs the `scripts/tests` Python family. The PM ran all 278 tests: this is the only red | Delivery's message (Read, not re-run) |

## Not established here

Whether `pnpm deploy` succeeds with the manifest alone is proven only by a real build. That is:
- API/E2E's Docker-free reproduction (a clean folder with exactly the Dockerfile's COPY sources, then the same install and deploy), asked by delivery;
- and the build-only Server Docker run on the fix branch (PM ruling 3).

## Scope judgement

- The missing manifest is this fix's subject.
- The missing pre-tag or per-ticket run of `scripts/tests` is the stage that let it through. The PM's ruling 5 gives it to delivery as one rule-file proposal, so it is not repeated here as a follow-up.
