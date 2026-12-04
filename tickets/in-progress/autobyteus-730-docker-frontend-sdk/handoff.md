# Handoff — autobyteus-730 Docker fix (Architecture Design Complete, Small / Low, SR-001)

- **Request:** `/delivery_engineer` (run `delivery_engineer_e52d723c736c4519889696eb4ab9355b`), 2026-12-04, inside Task autobyteus-730, on the PM's binding rulings:
  1. beta.9 stays a partial pre-release;
  2. the Dockerfile copies the frontend SDK, only what the deploy needs, and the guard goes green; no unrelated file, no rule file;
  3. the build-only Server Docker run on the fix branch must be green on both architectures before the merge. The freeze is lifted for this one fix only;
  4. the usual route. Send hashes before and after the push to the PM and delivery. Delivery does the merge;
  5. a permanent pre-tag step is delivery's rule-file proposal;
  6. delivery cuts beta.10 after the merge and does not push its tag before the PM's "GO beta.10".
- **Workspace:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-730-docker-frontend-sdk`, branch `codex/autobyteus-730-docker-frontend-sdk`, base origin/personal `ad7263b654`. Nothing is committed yet; commit this ticket folder with the fix.
- **Documents:** `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md` in `tickets/in-progress/autobyteus-730-docker-frontend-sdk/`.
- **The change:** one line in `autobyteus-server-ts/docker/Dockerfile.monorepo` after L22: `COPY autobyteus-application-frontend-sdk/package.json ./autobyteus-application-frontend-sdk/`. Manifest only (DEC-730D-01).
- **Proof required:**
  - the guard and the whole `scripts/tests` family;
  - API/E2E's Docker-free reproduction (red on the base, green with the fix);
  - the build-only Server Docker run on the pushed branch, green on both architectures.
- **Rules:** no Docker against the real daemon locally; no tag; no rule file; push only the fix branch. Report the branch head hash after the push to delivery, which merges.
- **Classification:** Small / Low. Route: direct implementation (handoff rules).
- **Delivery's evidence:** `/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.9/tickets/in-progress/release-v1.5.15-beta.9/evidence/delivery/rollout-docker-failure-triage.txt` and `rollout-docker-failed-run-47290301859.log`.
