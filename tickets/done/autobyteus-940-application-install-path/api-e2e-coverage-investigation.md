# API/E2E Coverage Investigation — autobyteus-940 Install an application by one absolute path

The plan. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

Paths are in this ticket folder unless absolute.

- Requirements Doc: `requirements-doc.md` (SR-002, approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts: `evidence/contract-prototype.patch`, `evidence/contract-prototype-output.txt`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001, Pass; Low findings CR-001, CR-002)
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation source review passed (CRR-001)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- The owner types one absolute path **on the window's node**, of a `.tar.gz` / `.tgz` file or of a folder (REQ-001, REQ-004).
- A file is asked about twice at most: `APPLICATION_FILE_NOT_CHECKED` before anything is read, then
  `APPLICATION_ALREADY_INSTALLED` with `application { packageId, name }` before a replace. Data and settings are kept
  (REQ-002). The file is copied; the original may be moved or deleted (Preserved behavior).
- A path that cannot be installed keeps the dialog open with the path and the reason (REQ-003).
- Owner only (REQ-005). Reinstall of a file install opens at the path field (REQ-006).
- The upload route, the file button and this dialog's Browse… are gone (REQ-007).
- A folder is linked in place and Reload works as before (UC-004); the devkit's call is unchanged (UC-007).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-007.
- Real-use scenarios added from investigating the implemented behavior (each under its use case):
  - UC-003: someone types the path of a file that is on his own computer while the window is on another machine (E2E-02).
  - UC-001: the path has a space in it, as a Finder or file-manager copy gives it (E2E-01).
  - UC-001 / preserved "original may be deleted": the downloaded file is removed afterwards and the node restarts (E2E-06).
- Scenarios that fit no listed use case: `None`.
- Designer-rejected scenarios, not tested: a `.zip` package as a supported format (only its refusal is checked, under
  UC-003 "not a `.tar.gz`"); a path typed for a computer other than the node (only its refusal, the UC-003 "nothing there").

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 file by path | New | REQ-001, REQ-002, AC-001, AC-005 | Prove on the own node and on a Linux container node, in the real desktop app |
| UC-002 replace by path | New | AC-002 | Prove Replace keeps data and settings |
| UC-003 wrong path | Changed | AC-004 | Each reason on a real node; path kept; nothing installed |
| UC-004 folder | Passing through | AC-003 | Install in place and Reload unchanged |
| UC-005 upload, Browse… | Removed | AC-008 | Gone in both window kinds and on the built node; its tests removed |
| UC-006 Reinstall | Changed | AC-007 | Path field focused |
| UC-007 devkit | Passing through | `studio-application-client.ts` | The published devkit imports and reloads against a node of this branch |
| AC-006 phone | Preserved owner gate | AC-006 | Refused (server e2e) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Path check, command service | Unit (IMP-06) | Linux file system behavior on a node in a container | Container node |
| API / transport / contract | Yes | Mutation input, refusal extensions, route removed | Unit, built-server e2e on macOS (IMP-08) | A node built as the image is; the published devkit | Container node; published devkit |
| Frontend component / state | Yes | Dialog, store | Web specs (IMP-05) | Real windows | Desktop app |
| Browser integration / user journey | Yes | Applications page | Probe in headless Chrome against a Nuxt dev server (IMP-10) | Packaged renderer; node window | Desktop app |
| Authentication / session / permissions | Yes | Owner gate on file installs | e2e API-46-10 (IMP-08) | None material | — |
| Desktop renderer / web-equivalent UI | Yes | The same dialog in the desktop app | None in the packaged app | Own and connected node windows (AC-008) | Isolated desktop instance |
| Desktop shell / Electron-specific integration | No | No file under `electron/` changed | — | — | — |
| Process / lifecycle | Yes (light) | A file install must not depend on the original | e2e restart (API-46-12) keeps a file install | Original deleted before the restart | Container node restart |
| Persisted-data transition | No (`Not Affected`) | Existing `FILE` record | API-46-12, API-46-19 (IMP-08) | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-940-application-install-path`,
  branch `codex/autobyteus-940-application-install-path`, head `68366d4390` (code `0d61a5635f`, same as `ad6101fc44`
  but for `tickets/`), base `959f3da568` = `origin/personal` (fetched 2026-12-23).
- Project type and stack: pnpm monorepo; Fastify/GraphQL server (Node 22), Nuxt/Electron desktop app, devkit.
- Project testing guideline: root `TESTING.md` (no closer `TESTING*.md`); catalog `TEST-CATALOG.md`.
- Conflicting, missing or unclear instructions: `TESTING.md` "Docker server nodes" assumes a Docker daemon. This Mac's
  Docker Desktop is stopped (`AutoStart: false`) and holds the user's saved nodes, which the launcher creates with
  `--restart unless-stopped`; starting it could start them. Not started. A test-owned engine in its own VM
  (`autobyteus-server-ts/tests/e2e/computers/helpers/test-engine-host.mjs`, "It runs nothing on the host's Docker") is
  used instead.
- Changed build-input paths: `autobyteus-web/generated/graphql.ts`, the devkit and template READMEs. Fresh-start proof:
  reused IMP-13 (SDK `verify` job) and IMP-14 (desktop job), both from a fresh clone of `ad6101fc44`.
- Required secrets: `N/A` (no provider call is needed to install an application).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Layers, environments, safety | `env -i` for server e2e; isolated desktop instance for product journeys; container only test-owned, bound to `127.0.0.1`, fresh volumes; built image for image validation |
| `docs/isolated-app-instances.md` | Desktop instance | `pnpm --silent isolated-app start --build`, `stop <instanceId>`, CDP at `controlEndpoint` |
| `TEST-CATALOG.md` | Group map | `pnpm test-catalog:files <group>` |
| `autobyteus-server-ts/docker/Dockerfile.monorepo` | Node image | Built from the commit; build context from `git archive` |
| `scripts/public/docker/.../container-config.sh` | How a user's node is run | Env, volumes, `--cap-add SYS_ADMIN`, port 8000; copied for the test container (no host mounts) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test engine (own VM with Docker) | temp folders | `node …/test-engine-host.mjs --package <extensions>/computer-engine --dir <t>/engine --short-dir <s> --remove` | Lima `vz`, its own Docker socket | prints `running` | SIGTERM; `--remove` deletes VM and folders |
| Node image of this branch | worktree commit | `git archive <commit> \| docker build -f autobyteus-server-ts/docker/Dockerfile.monorepo -t ab940-node -` | built inside the VM | build exit 0 | goes with the VM |
| Container node | — | `docker run` as the launcher does, `-p 127.0.0.1:<port>:8000` | fresh volumes, no host mounts | `/rest/health` 200 | `docker rm -f -v`; VM removed |
| Isolated desktop app | worktree | `pnpm --silent isolated-app start --build` | own data root and ports | `start` JSON, window | `isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Release package file and package folder | The **published** devkit (npm, `0.6.0`): `create`, `pack`, `release` in an empty folder | No publishing | Temp folder removed |
| Two versions with a configuration field (Replace keeps data) | Same devkit project with a configuration field, released twice | — | Temp folder removed |
| Owner access to the container node | Access code from the node's own node-access CLI, pasted into Nodes, as a user does | Code held in memory, never written | Goes with the node |
| Phone credential | `listing-harness` pairing (reused e2e) | test node | test node |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected`.
- References: design spec "Persisted Data / State Transition Decision"; handoff "Persisted Data Transition Check".
- Required behavior: a file install writes the existing `FILE` record; a released registry reads as before.
- Evidence: reused e2e API-46-12 and API-46-19 (IMP-08).
- Migration scenarios: none. Ambiguity: none.

## Independent Group Pick

Written on 2026-12-23 from the requirements doc, the design spec, `TEST-CATALOG.md`, the source diff
`959f3da568...0d61a5635f` and a search of all tests for the removed and renamed names, **before** opening the
implementation handoff. (The code reviewer's message had already named four of the implementer's groups.)

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | The install command, path check, GraphQL input, refusal extensions, packages store and the listing probe all live here | — |
| `app-pages` | The install dialog and the Applications page; `applications-recovery.spec.ts` asserts the dialog's focus; the removed route's test sat here | — |
| `node-access` | A route is removed (route permission table) and `ownerRefusal.ts` loses its REST `status` branch | 3: behavior removed |
| `workspaces` | Search hit: `nativeFolderConsumers.spec.ts` lists this dialog as a native folder picker user | 3: behavior removed |
| `extensions` | `extension-signed-catalog.e2e.test.ts` is built on the changed `listing-harness.ts` | 7: shared test helper |
| `app-sdks` | The published devkit calls `importApplicationPackage` (UC-007); devkit and template READMEs changed | — |
| `app-config` | Its e2e files import folders through the changed command, which now runs the path check first | 5: shared GraphQL types |
| `web-shell` | The `en` and `zh-CN` message catalogs changed | — |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `app-runtime` | Named by the catalog because the server composition changed (one dependency of the REST registration dropped) | 9: server composition |
| `others` | Always run | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-catalog` | Both | Reuse IMP-05/06/08/10; journeys E2E-01…08 |
| `app-pages` | Both | Reuse IMP-05/06/08; journeys |
| `node-access` | Both | Reuse IMP-05/06/08 (`phone-list-surface`, route table) |
| `workspaces` | Both | Reuse IMP-05 |
| `others` | Both | Reuse IMP-04/11; run module cycles (API-01) |
| `extensions` | API/E2E only | **Finding:** `extension-signed-catalog.e2e.test.ts` imports the changed `listing-harness.ts`, so the plan's "only the two listing files" was incomplete. Run it (API-02) |
| `app-sdks` | API/E2E only | Devkit code unchanged; the packed packages and template are covered by IMP-13; the published devkit is run against this branch (E2E-09) |
| `app-config` | API/E2E only | Run its two folder-import e2e files (API-03) |
| `web-shell` | API/E2E only | Run the localization specs (API-04) |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `app-runtime` | API/E2E only | Keep, not rerun: the composition change only removes one argument of the route registration; the typecheck (IMP-01) and every built-node start (IMP-08, API-02, API-03, the journeys) cover it |

The implementer's row `scripts/__tests__/build-release/buildIconBundle.spec.ts` (a group neither pick holds) is covered by IMP-04.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `S/tests/unit/application-packages/application-import-path.test.ts` (new) | One case per row of the path check, on real files, links and a pipe | AC-004 | Still Valid | read | Reuse IMP-06 |
| `S/tests/unit/application-packages/application-package-command-service*.test.ts` | Consent before reading, Replace, busy, folder unchanged | AC-001, AC-002 | Still Valid | diff read | Reuse IMP-06 |
| `S/tests/unit/api/graphql/types/app-catalog/application-packages-resolver.test.ts` | New fields, `application` extension | AC-002 | Still Valid | diff read | Reuse IMP-06 |
| `S/tests/unit/node-access/node-route-permissions.test.ts` | Route table without the upload route | AC-008 | Still Valid | — | Reuse IMP-06 |
| `S/tests/e2e/applications/app-catalog/application-listing{,-lifecycle}.e2e.test.ts` | File installs by path on a built node; phone refused; over-limit file | AC-001, AC-002, AC-004, AC-006 | Still Valid | diff read | Reuse IMP-08; rerun after CR-002 (DUR-01) |
| `S/tests/e2e/applications/helpers/listing-harness.ts` | Helper; `installPath` has an unused `headers` parameter | CR-002 | Needs Update | grep: no caller passes it | Remove it (DUR-01) |
| `S/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | Built on the harness | — | Still Valid | import | API-02 |
| `W` specs: `ApplicationInstallDialog`, `applicationPackagesStore`, `applications-recovery`, `nativeFolderConsumers`, `ownerRefusal` | Dialog, outcomes, focus, no folder dialog here | AC-001, AC-002, AC-004, AC-007, AC-008 | Still Valid | — | Reuse IMP-05 |
| `W/tests/e2e/app-catalog/application-listing-probe.mjs` P08, P09, P13 | Real page: field, warning, Replace, reasons, folder Reload, zh-CN | AC-001…AC-004, AC-008 | Still Valid | diff read | Reuse IMP-10, IMP-15 |
| `S/tests/e2e/runtime/app-config/application-{import-codex-launch,setup-without-default-runtime-import}.e2e.test.ts` | Folder import through the mutation | UC-004 | Still Valid | grep | API-03 |
| Route test and upload client spec | The removed route and client | AC-008 | Stale / Remove (done by implementation) | diff | — |

## Planned Cases

`S` = `autobyteus-server-ts`, `W` = `autobyteus-web`.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-001, AC-002, AC-004, AC-007, AC-008 | No user sequence | Web specs; server unit | Reused | IMP-05, IMP-06 (`1a1db621d4`) | Only `phone-icon-bundle.json` and `tickets/` changed since |
| REU-02 | AC-001…AC-004, AC-006, AC-008 | No user sequence | Built server e2e; integration | Reused | IMP-08, IMP-09 (`ad6101fc44`) | No code changed since |
| REU-03 | AC-001…AC-004, AC-008 | No user sequence | Page in headless Chrome | Reused | IMP-10, IMP-15 (`ad6101fc44`) | No code changed since |
| REU-04 | gates | No user sequence | Typechecks, codegen, guards, icons, catalog, licensing, hygiene | Reused | IMP-01…IMP-04, IMP-07, IMP-11 | No code changed since |
| REU-05 | release build | No user sequence | Fresh clone builds | Reused | IMP-13, IMP-14 (`ad6101fc44`) | Build inputs unchanged since |
| API-01 | — | No user sequence | Import graph gate | Existing Test | `pnpm check:module-cycles --ticket` | `TESTING.md` requires it at API/E2E |
| API-02 | — | No user sequence | Built server e2e on the changed helper | Existing Test | `vitest run tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` under `env -i` | Group pick |
| API-03 | UC-004 | UC-004, as written | Folder import on a built node | Existing Test | the two `app-config` import e2e files under `env -i` | Group pick |
| API-04 | — | No user sequence | Message catalogs | Existing Test | `pnpm -C autobyteus-web test:nuxt localization --run --maxWorkers=2` | Group pick |
| DUR-01 | CR-002 | No user sequence | Test helper | Durable | remove `headers` from `installPath`; rerun the two listing e2e files and the server typecheck | Dead code in a touched file |
| E2E-01 | UC-001, UC-003; AC-001, AC-008 | UC-001, as written | Desktop app, its own node window | Journey | Open the dialog; one field, no file button, no Browse…; a `.zip` path → its reason; a released `.tar.gz` in a folder with a space in its name → warning → Install → "From a file" → open it | AC-008 own window |
| E2E-02 | UC-001, UC-003, UC-005; AC-004, AC-005, AC-008 | UC-001, as written | Desktop app, connected node window, Linux container node | Journey | Add the node with its access code; open its window; label names it; type the Mac path of the file → "no file or folder"; type the container path → warning → Install → "From a file" → open it | AC-005 |
| E2E-03 | UC-002; AC-002 | UC-002, as written | Same window | Journey | Install v1, save a setting; v2 by path → warning → Replace question → Cancel (nothing changes) → again → Replace → "Replaced", setting kept, new version | AC-002 on Linux |
| E2E-04 | UC-004; AC-003 | UC-004, as written | Same window | Journey | Folder path in the container → "From a folder"; change a file in the folder; ⋯ Reload → the change shows | Folder on a remote node |
| E2E-05 | UC-003; AC-004 | UC-003, as written | Same window | Journey | `~/…`; a `.zip`; a broken `.tar.gz`; a folder without `applications/`; a file over 100 MiB: each shows its reason, keeps the path, installs nothing. Unreadable: the node runs as root, so not producible there (unit, IMP-06, IMP-15) | AC-004 on Linux |
| E2E-06 | UC-001 (preserved: the original may be deleted) | Passed | Container node | Journey | Delete the installed `.tar.gz`, restart the node; the application is still there and opens | Preserved behavior |
| E2E-07 | UC-005; AC-008 | No user sequence | Built node's REST and GraphQL surface | Temporary Probe | `POST /rest/application-package-files` with the owner credential → not found; input type fields | A removed route; an absence test would not be durable value |
| E2E-08 | UC-006; AC-007 | UC-006, as written | Desktop app, Reinstall | Journey | Make the node refuse an installed file application as an upgrade can; card → Reinstall → path field focused → type the path → installed again | Only jsdom has seen it |
| E2E-09 | UC-007 | UC-007, as written | Published devkit `dev --host studio` → this branch's node | Journey | Import a folder, edit a source file, see the reload; through a loopback proxy that adds the owner credential; also once without it | UC-007; the devkit sends no credential (FU-002 of application-configuration-follow-ups) |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E2E-06 | Install from a downloaded file; delete the download; the node restarts | The owner, tidying Downloads; the node restarts on an update or a reboot | 0 | Nothing held; the deletion and restart are done directly | Passed | — |

## Durable Coverage To Add

None. The behavior is covered at unit, built-server e2e, web spec and probe level.

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| DUR-01 | `S/tests/e2e/applications/helpers/listing-harness.ts` | Remove the unused `headers` parameter of `installPath` | CR-002. With it, the three CR-001 texts are corrected |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron.
- Instructions: `TESTING.md` (Test layers, Docker server nodes, environment rules), `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the dialog, store and mutation.
- Shell-specific or lifecycle behavior: none changed; only the windows' node binding matters (own and connected node).
- Chosen approach: an isolated instance built from this worktree, driven over its control endpoint, because AC-008 names
  the desktop app's two window kinds and a node window renders the desktop app's own bundle.
- Already-running desktop application: not touched; the isolated instance has its own data root and ports.

## Live Environment And Fixture Plan

- Startup order: test engine → node image → container node → desktop instance → add node.
- Health: engine prints `running`; node `/rest/health`; `isolated-app` JSON.
- Seed data: package files and folders made by the published devkit, copied into the container with `docker cp`.
- Identities: the node's access code (as a user does); the desktop's own credential (from its window's requests, in memory).
- Evidence: screenshots, DOM text, GraphQL answers, node logs.
- Owned processes and state: the VM, its containers and images, the isolated instance, temp folders, the loopback proxy.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| "Not allowed to read" on a container node | The node runs as root | None material: same code proven on macOS as a normal user | No | — |
| Windows desktop (node in WSL), Linux desktop | No change to shell code; no PC in this run | A Windows path typed there is refused as not absolute (designed, DEC-001) | No | — |
| macOS privacy prompt when the installed app reads `~/Downloads` | An instance started from a terminal inherits the terminal's permissions | The system asks once; same as folder installs today | No | — |

## Ambiguities Or Reroute Triggers

None at planning time.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one helper parameter)
- Reroute Required Before Validation Execution: `No`
- Notes: the case IDs are reused across rounds.
