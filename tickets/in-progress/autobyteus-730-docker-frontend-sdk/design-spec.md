# Design Spec — autobyteus-730 Docker fix

## Basis

SR-001; requirements Approved. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-730-docker-frontend-sdk`, branch `codex/autobyteus-730-docker-frontend-sdk`, base `ad7263b654`. Authorities: as listed in the investigation notes, including `DESIGN.md` rule 12.

## Classification

- `task_size`: `Small`. One line in one build file.
- `architectural_risk`: `Low`. The existing builder absorbs it. No contract, persistence, security, concurrency or ownership change. The deployment surface is unchanged: the image's contents and the server package stay the same, and the frontend SDK is neither built nor deployed. Uncertainty is closed by the required build-only run before the merge (PM ruling 3; DESIGN.md rule 12).
- Escalation trigger: if the build-only run shows that the deploy needs more than the manifest (sources, a build), return a Design Impact before adding it.

## Current State And Cause

- Investigation notes F-01…F-08.
- **Root cause:** `Missing Invariant`. The builder's invariant, "the manifests copied before the install are the server's and every workspace package they link to" (Dockerfile comment L29-30, checked by the guard), broke when `822638dd26` added a new link in web's manifest without the matching COPY. The guard that would have caught it runs in no pipeline and in no pre-tag step. That gap goes to delivery's rule-file proposal (PM ruling 5).
- **Refactor needed now:** no.

## Change

`autobyteus-server-ts/docker/Dockerfile.monorepo`, in the manifest block, directly after the backend-sdk line (L22):

```dockerfile
COPY autobyteus-application-frontend-sdk/package.json ./autobyteus-application-frontend-sdk/
```

- No tsconfig files: nothing builds the SDK in the image.
- No line in the sources block (L33-40): nothing imports it (DEC-730D-01).

## Change Scope

- **Modify:** `autobyteus-server-ts/docker/Dockerfile.monorepo`, one added line.
- **Left alone:**
  - the rest of the Dockerfile; `autobyteus-web/package.json`; the lockfile;
  - the guard test, which is correct as it is;
  - the workflows; every rule file.
- **Follow-ups:** none new. The pre-tag `scripts/tests` step is delivery's proposal, ruling 5.

## Data, Spines, Removal

N/A. No data contract and no persisted data. The spine is the builder stage, unchanged apart from one manifest. Nothing is removed.

## Verification (for implementation and API/E2E)

1. Implementation:
   - Make the one-line change.
   - Run `python3 -m unittest discover -s scripts/tests -p test_install_from_lockfile.py`, then the whole family: `python3 -m unittest discover -s scripts/tests`.
   - Push the fix branch after the Secret Gate (`scripts/check_secrets.sh origin/personal..HEAD`). Tell delivery the branch is pushed.
2. API/E2E:
   - Run the Docker-free reproduction delivery asked for: a clean folder with exactly the Dockerfile's COPY sources, then `pnpm install --frozen-lockfile` and the same `pnpm --filter autobyteus-server-ts deploy … --legacy --prod`. It must fail on `ad7263b654` and pass with the fix.
   - Run the build-only Server Docker run on the pushed fix branch: both architectures green, nothing published.
   - No Docker against the real daemon locally.
3. Delivery merges with `--no-ff` after both are green, then cuts beta.10 under the PM's ruling 6.
