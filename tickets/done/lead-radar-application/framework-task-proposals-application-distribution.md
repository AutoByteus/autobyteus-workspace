# Proposed framework Tasks: application distribution

- From: Solution Designer, Task autobyteus-36 (Lead Radar application and framework evaluation)
- Date: 2026-12-02
- The user's direction (Ryan, 2026-12-02, in the Solution Designer's conversation): each application is its own
  project. When the user turns Applications on in Settings, AutoByteus shows the list of available applications,
  "like the extensions": a catalog or registry that will grow as more applications are added. The user installs an
  application from that list. Each application is built in its own project and can run standalone or, once installed,
  inside AutoByteus. Lead Radar is not to be built into AutoByteus.

Two Tasks, because they have different timing: A is a prerequisite of Lead Radar's own repository; B can run in
parallel, with Lead Radar as its first entry.

## Task A (prerequisite): an application can be built outside the AutoByteus repository

### Problem (evidence)

- `docs/custom-application-development.md` tells outside developers to install `@autobyteus/application-devkit`,
  `-frontend-sdk`, `-backend-sdk` and `-sdk-contracts`. None of them is on npm (`npm view` → E404, re-checked
  2026-12-02). No publishing process exists in `RELEASE.md`.
- `@autobyteus/application-devkit` 0.1.0 depends on `autobyteus-server-ts` (for its standalone host), which is not a
  published package either. So the devkit cannot be published as it is.
- Building in the monorepo needs the server and the four packages built first, then a second
  `pnpm install --frozen-lockfile --offline` before the `autobyteus-app` bin exists (FW-012).
- Result: today every application must live inside `AutoByteus/autobyteus-workspace`. The user's model, one project
  per application, is impossible.

### Intended outcome

1. A developer creates an application in an empty folder or a new repository, installs the SDKs and the devkit from a
   public registry (npm), and runs `autobyteus-app pack` / `validate` / `dev` without a checkout of the AutoByteus
   repository.
2. Versioning and a publishing step for the four packages, recorded in `RELEASE.md`, with the contract versions they
   carry (manifest `5`, frontend SDK contract `6`, backend definition contract `7`).
3. The devkit's standalone host either ships with the devkit or is obtained another way that does not need the server's
   source; the worker decides.
4. The docs and the devkit template show the outside-project path end to end.

### Notes for the worker

- Lead Radar's own repository (`AutoByteus/autobyteus-lead-radar`, autobyteus-36) waits for this Task.
- npm organisation `@autobyteus` ownership and a publish token are owner actions (Ryan).

## Task B: the Applications catalog: a list of available applications to install, like Extensions

### Problem (evidence)

- Applications install only by a local path or a GitHub link in Settings → Application Packages
  (`autobyteus-web/components/settings/ApplicationPackagesManager.vue`,
  `application-packages/installers/github-application-package-installer.ts`). A user must know the link. The GitHub
  import takes the whole repository archive and installs every application in it (FW-003).
- Extensions already have what the user wants: a signed list (`extensions-catalog.json` on the release tag `catalog` of
  `AutoByteus/autobyteus-extensions`, Ed25519 key built in, `src/extensions/catalog/`), and a page listing the
  available ones with Install, Update and Remove (`docs/modules/extensions.md`).

### Intended outcome

1. With Applications turned on, the user sees the list of available applications (name, description, icon, version,
   publisher) and installs, updates or removes one. Installed applications appear in Applications as today, with their
   setup page.
2. The list is a catalog that AutoByteus maintains and signs, as for Extensions. Each entry names one application and
   one released package from that application's own repository (URL and checksum). Adding an application means adding
   an entry, not changing AutoByteus.
3. Install checks the package against the entry, installs only that application, and keeps today's import rule:
   prebuilt files only, no install scripts run.
4. Update is offered when the catalog lists a higher version; the application's data and configuration survive an
   update; Remove follows today's package-removal rules (including its secrets in the vault).
5. Install by local path or GitHub link stays available for developers.

### Notes for the worker

- Lead Radar (autobyteus-36) is the first entry; it supplies a released package from its own repository.
- Questions for the worker's design: one catalog repository (for example `AutoByteus/autobyteus-applications`) or a
  shared one with Extensions; whether to reuse the Extensions catalog code; what happens on a node with no internet.
- Not in scope: paid applications, third-party catalogs, reviews or ratings.
