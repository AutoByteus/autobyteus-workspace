# Handoff — applications-catalog (Task autobyteus-46)

- Result: `Architecture Design Complete`
- Classification: `task_size` **Large**, `architectural_risk` **High** → independent architecture review (`/architecture_reviewer`)
- Current solution revision: `SR-003` (requirements approved at SR-002 by Ryan, 2026-12-02, in the Solution Designer's conversation)
- Worktree / branch: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog`, branch `autobyteus-46-applications-catalog` (commit `956bcaf064`)
- Base / finalization target: `origin/personal` at `5dd41fbd337f7377a02cbd43bd7e11c3730c39da`
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/`
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at the autobyteus-36 Solution Designer's request on Ryan's direction

## Original request (short)

With Applications on, show a list of available applications "like the extensions"; the user installs from it; the list grows; each application lives in its own repository. Signed by AutoByteus; entries point at released packages (URL + checksum); install checks the package and installs only that application, prebuilt files only; update keeps data and configuration; remove follows today's rules including vault secrets. Done when merged on `origin/personal` with tests, a rendered check, docs, cleanup and follow-ups; install/update/remove shown with evidence; the autobyteus-36 designer told when the listing accepts its first entry.

## What was decided (approved requirements, SR-002)

Settings → **Applications** has three install ways and nothing else:
1. **The application listing** (signed, own repository `AutoByteus/autobyteus-applications` and own key; Ryan chose A): Install, Update, Remove.
2. **Install from a folder** (developers; today's behavior, now owner-only).
3. **Install from a file** (a released package file someone sent; warning first; same checks except the signature).
GitHub link install is removed completely (Ryan; Applications is off by default, nobody has such installs). All install/update/reload/remove actions are owner actions (absorbs FU-001). An empty listing is released at delivery on Ryan's word (DEC-014, OA-002).

## Design (SR-003) in one paragraph

Data contract first (C-1 listing file, C-2 package file, C-3 `registry.json` record kinds `LOCAL_PATH`/`LISTING`/`FILE`, C-4 node API), validated with a prototype on real `node:crypto` and `tar` (`probes/`). The Extensions trust code (signed list, checked download, safe unpack, version compare) is extracted to `src/distribution/` and used by both. A new `src/application-packages/listing/` (source, entry reader with the `requires` rule, `ApplicationListingService`) decides whether; `ApplicationPackageCommandService` decides how (archive installer stages and checks, then the one catalog transition commits; `update` keeps the package ID so data stays). Owner gate: one `requireOwner` GraphQL helper and the REST route table. DESIGN.md rule 9 gets a third exception (the listing contract is frozen across versions); GLOSSARY gets the listing vocabulary (the word "catalog" already means installed applications here).

## Points for the reviewer's attention

- Deliberate deviations recorded in the design spec: the import mutation keeps `sourceKind` with one value (devkit compatibility while autobyteus-45 runs in parallel); no listing-level format version (per-entry `requires`).
- Owner action OA-001 (Ryan runs the founder setup script that creates the repository and key) sits inside implementation slice S6; the built-in public key must be the real one before code review passes.
- Persisted data: `Directly Usable — No Migration` with the data migration guideline §2 answered.

## Open risks

RSK-001 (downgrade drops new record kinds; accepted), RSK-002 (package format vs autobyteus-45), RSK-003 (OA-001 timing), RSK-004 (100 MiB upload in memory). No `DEC-*` evidence decisions yet.

## Follow-ups

`follow-ups.md`: FU-001 absorbed; FU-002 (devkit Studio mode sends no credential), FU-003 (two stores for package roots). Sent by the Solution Designer when the ticket leaves the team.

## Documents

- `requirements-doc.md` (Approved, SR-002)
- `investigation-notes.md`
- `design-spec.md` (Ready, SR-003)
- `solution-revision-record.md`
- `follow-ups.md`
- `probes/listing-contract-prototype.mjs`, `probes/listing-contract-prototype-output.txt`
- Project documents changed in this branch: `DESIGN.md` (rule 9 third exception), `GLOSSARY.md` (Applications terms)

## Route

Handoff rule applied: Large/High → `/architecture_reviewer`.
