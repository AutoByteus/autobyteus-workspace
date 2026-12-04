# Requirements — autobyteus-730 Docker fix

## Document Status

- Status: `Approved`. SR-001.
- Package `autobyteus-730-docker-frontend-sdk`, inside Task autobyteus-730.
- Requested by `/delivery_engineer`, on the PM's binding rulings (2026-12-04).
- Approved by the Solution Designer within the direction (the PM's ruling 2), with the user informed in the conversation.

## Problem And Desired Outcome

- **Problem:** the server image's builder cannot deploy the server package. The web manifest links to a workspace package whose manifest the Dockerfile does not copy (F-01…F-03). So v1.5.15-beta.9 has no Docker image and no server packages; it is a partial release.
- **Desired outcome:** the Server Docker build passes on both architectures for a replacement beta, with the smallest change.

## Behavior

| ID | Current | Desired | Preserved |
| --- | --- | --- | --- |
| BEH-001 | The builder's `pnpm deploy` fails on `ERR_PNPM_WORKSPACE_PKG_NOT_FOUND` | It succeeds; the image and both server packages are built | The image's contents. The frontend SDK is not built into the image, not deployed with it, and not part of the server package |
| BEH-002 | The guard `test_install_from_lockfile.py` fails | It passes | Its checks are unchanged |

## Scope Guardrail

- **UC-001:** the Server Docker Release builds the image and server packages from a tag or a build-only ref.
- **Out of scope:**
  - other Dockerfiles and workflows;
  - the web package's dependencies;
  - a pre-tag run of `scripts/tests`: that is delivery's rule-file proposal (PM ruling 5);
  - every rule file.
- **Non-goals:** copying the frontend SDK's sources or building it in the image.
- **Preserved:** the frozen-lockfile install, `--prod` deploy, the image layout, `system-level.json`.
- **Prerequisites:** none.

## Requirements And Acceptance Criteria

| ID | Requirement | AC | Verification |
| --- | --- | --- | --- |
| REQ-001 | The builder copies the manifest of every workspace package a copied manifest links to, the frontend SDK included, before the install. Only what the install and deploy need | AC-001: `python3 -m unittest discover -s scripts/tests -p test_install_from_lockfile.py` passes, and the whole `scripts/tests` family passes (278 at the PM's run) | Run locally |
| REQ-002 | The server package deploy and the image build succeed on both architectures | AC-002: the build-only Server Docker run on the pushed fix branch, `gh workflow run release-server-docker.yml --ref codex/autobyteus-730-docker-frontend-sdk -f build_only=true`, is green for amd64 and arm64. It publishes nothing. AC-003 (supporting): API/E2E's Docker-free reproduction fails on `ad7263b654` and passes with the fix | GitHub run; local reproduction |
| REQ-003 | The fix changes only `Dockerfile.monorepo`: no unrelated file, no rule file | AC-004: `git diff --stat ad7263b654..` lists only that file, besides the ticket folder | Review |

## Decisions

| ID | Question | Reasoning and decision | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-730D-01 | Copy only the manifest, or the sources too (as backend-sdk has)? | Backend-sdk's sources are copied because the server builds against them. Nothing in the image imports the frontend SDK (F-04): web's only importer is an e2e test, and the mobile build succeeded without it. The guard asks only for the manifest (F-07). So copy the manifest only. If the build-only run shows the deploy needs more, add exactly that and record why | Solution Designer | Decided |

## Readiness

Ready; approved within the direction.
