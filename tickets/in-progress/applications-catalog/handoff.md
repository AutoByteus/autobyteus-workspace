# Handoff — applications-catalog (Task autobyteus-46)

- Result: `Architecture Design Complete` (revised after ARCH-REV-001, round 1 `Fail`)
- Classification: `task_size` **Large**, `architectural_risk` **High** → independent architecture review (`/architecture_reviewer`)
- Current solution revision: `SR-005` (design; requirements at SR-004; requirements approved at SR-002 by Ryan, 2026-12-02; SR-004 amendment approved by the Solution Designer within Ryan's direction, Ryan informed)
- Worktree / branch: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog`, branch `autobyteus-46-applications-catalog` (see the latest commit on the branch)
- Base / finalization target: `origin/personal` at `5dd41fbd337f7377a02cbd43bd7e11c3730c39da`
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/`
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at the autobyteus-36 Solution Designer's request on Ryan's direction

## Original request (short)

With Applications on, show a list of available applications "like the extensions"; the user installs from it; the list grows; each application lives in its own repository. Signed by AutoByteus; entries point at released packages (URL + checksum); install checks the package and installs only that application, prebuilt files only; update keeps data and configuration; remove follows today's rules including vault secrets. Done when merged on `origin/personal` with tests, a rendered check, docs, cleanup and follow-ups; install/update/remove shown with evidence; the autobyteus-36 designer told when the listing accepts its first entry.

## Revision SR-005 (answers ARCH-REV-003)

- AR-006: install state (busy / already installed / not installed) decided only by `ApplicationPackageCommandService` under the busy lock, for listing and file; the listing service keeps verified → listed → runnable → higher version → command, and reads records and `isBusy` for the view only.
- AR-007: `readSignedListSource` in `src/distribution/signed-list-source.ts`; both source files keep only constants.
- AR-008: `requires` rule owned by the entry file; size limit owned by the route's `bodyLimit` / the download's `maxBytes`.
- AR-009: `unpackPackageArchive(bytes, targetDir)` owns the temporary archive file.
- No behavior or API change. Re-review scope: AR-006..AR-009.

## Revision SR-004 (answers ARCH-REV-001)

- AR-001: REQ-003 and DEC-018 amended: no file-level format version; per-entry `requires` with the unknown-key rule ("Needs a newer AutoByteus"). Approval recorded in SR-004.
- AR-002: REQ-002 names `applications-listing.json` (+ `.sig`) on release `listing`; DEC-012/REQ-013/AC-012 use `AUTOBYTEUS_APPLICATIONS_LISTING_URL` / `AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY`; vocabulary note in Requirements; UI line says package file name.
- AR-003: design-spec LS-1 (unique staging folder under `<data>/application-packages/.staging/`, `moveToPending`, `discard`), "Install from the listing" order, "Install from a file: order" (7 steps), busy-set text.
- AR-004: Persisted Data (GitHub row's root rediscovered as a folder install under a new package ID) and RSK-001 (older reader needs `normalizedSource`) corrected, with evidence rows in investigation-notes.
- AR-005: `downloadChecked` `maxBytes` optional; Extensions pass none; extension wording kept.
- Re-review scope per the reviewer: AR-001..AR-003, plus AR-004/005 text.

## What was decided (approved requirements, SR-002)

Settings → **Applications** has three install ways and nothing else:
1. **The application listing** (signed, own repository `AutoByteus/autobyteus-applications` and own key; Ryan chose A): Install, Update, Remove.
2. **Install from a folder** (developers; today's behavior, now owner-only).
3. **Install from a file** (a released package file someone sent; warning first; same checks except the signature).
GitHub link install is removed completely (Ryan; Applications is off by default, nobody has such installs). All install/update/reload/remove actions are owner actions (absorbs FU-001). An empty listing is released at delivery on Ryan's word (DEC-014, OA-002).

## Design (SR-003) in one paragraph

Data contract first (C-1 listing file, C-2 package file, C-3 `registry.json` record kinds `LOCAL_PATH`/`LISTING`/`FILE`, C-4 node API), validated with a prototype on real `node:crypto` and `tar` (`probes/`). The Extensions trust code (signed list, checked download, safe unpack, version compare) is extracted to `src/distribution/` and used by both. A new `src/application-packages/listing/` (source, entry reader with the `requires` rule, `ApplicationListingService`) decides whether; `ApplicationPackageCommandService` decides how (archive installer stages and checks, then the one catalog transition commits; `update` keeps the package ID so data stays). Owner gate: one `requireOwner` GraphQL helper and the REST route table. DESIGN.md rule 9 gets a third exception (the listing contract is frozen across versions); GLOSSARY gets the listing vocabulary (the word "catalog" already means installed applications here).

## Points for the reviewer's attention

- Deliberate deviation recorded in the design spec: the import mutation keeps `sourceKind` with one value (devkit compatibility while autobyteus-45 runs in parallel). The missing listing-level format version is now approved requirement text (REQ-003, SR-004).
- Owner action OA-001 (Ryan runs the founder setup script that creates the repository and key) sits inside implementation slice S6; the built-in public key must be the real one before code review passes.
- Persisted data: `Directly Usable — No Migration` with the data migration guideline §2 answered.

## Open risks

RSK-001 (downgrade drops new record kinds; accepted), RSK-002 (package format vs autobyteus-45), RSK-003 (OA-001 timing), RSK-004 (100 MiB upload in memory). No `DEC-*` evidence decisions yet.

## Follow-ups

`follow-ups.md`: FU-001 absorbed; FU-002 (devkit Studio mode sends no credential), FU-003 (two stores for package roots). Sent by the Solution Designer when the ticket leaves the team.

## Documents

- `requirements-doc.md` (Approved, SR-004)
- `investigation-notes.md`
- `design-spec.md` (Ready, SR-005)
- `design-review-report.md`, `architecture-review-revision-record.md` (reviewer's, round 1)
- `solution-revision-record.md`
- `follow-ups.md`
- `probes/listing-contract-prototype.mjs`, `probes/listing-contract-prototype-output.txt`
- Project documents changed in this branch: `DESIGN.md` (rule 9 third exception), `GLOSSARY.md` (Applications terms)

## Route

Handoff rule applied: Large/High → `/architecture_reviewer`.
