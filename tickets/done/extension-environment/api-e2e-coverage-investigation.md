# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-003)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `screens/card-states.png`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: source review Pass (CRR-001)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

`extension.json` and the catalog entry may say `requires.desktop`. Where the node's Linux computer has none of the named
desktops, the extension is listed without Install, Install and Update are refused with the reason, and the card says why
(en, zh-CN). An installed extension stays as it is; an Update that does not fit is not offered. An unknown form asks for
a newer AutoByteus. Desktop Control 2.0.1 declares GNOME 48 or newer with Wayland. No contract version, no stored data.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-012.
- Real-use scenarios added: an existing user with Desktop Control 2.0.0 installed gets 2.0.1 offered on GNOME
  (DESK-02); the packaged app opened from GNOME's app grid reads the desktop (DESK-01).
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer as contrived (not tested): the Windows node started with its own Linux desktop's variables; the
  desktop changing while the node runs; a user editing environment variables to get past the check.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Passing through | IMP-08 (built node, GNOME 50.1) | Prove unchanged in the packaged app on a real GNOME session |
| UC-002, UC-003, UC-004 | Changed | IMP-08, IMP-10, EXT-01h | Refusal and card on the built node; real KDE session |
| UC-005 | Passing through | unit | Unit |
| UC-006 | Changed | unit only | Built node and real session switch |
| UC-007 | Passing through | IMP-09 (released code) | Reuse |
| UC-008 | New | unit, EXT-01h | Reuse, EXT-01h |
| UC-009 | Changed | IMP-12 | Reuse |
| UC-010 | Passing through | existing tests | Application notice and agent field with a desktop that does not fit |
| UC-011 | Passing through | unit, existing suites | Reuse, existing suites |
| UC-012 | Changed | IMP-10, IMP-11; `autobyteus-wsl-start` strips every inherited variable and exports no desktop one (read) | The real Windows archive |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | requirement reader, rule, desktop reader | unit, manager with signed catalog | none material | — |
| API / transport / contract | Yes | `extension.json` field, three GraphQL fields, refusal | built-server e2e, released reader | UC-006 and UC-004 on the built node | durable e2e |
| Frontend component / state | Yes | card, sentence, page | specs, IMP-10 render | none material for the card | — |
| Browser integration / user journey | Yes | agent and application screens with the new reason | existing probe (platform only) | desktop reason rendered | temporary probe |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | same card | render in Chrome | packaged app | isolated or real install |
| Desktop shell / Electron-specific integration | Yes (unchanged code, new reliance) | the node needs the app's `XDG_*` and a working `gnome-shell --version` inside the packaged app's environment | none: an isolated instance gets no `XDG_*` | a GNOME user refused because the AppImage's environment breaks the call or drops the variables | packaged AppImage on a real GNOME session (VM) |
| Process / lifecycle | Yes | node restart in another desktop session | unit | real restart and session switch | VM, built node |
| Persisted-data transition | No (`Not Affected`) | — | unit | installed package without the field | DESK-02 |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | `gnome-shell`, the Windows archive build | IMP-08, IMP-11 | archive not built | disposable host with its own Docker |

## Project Execution Discovery

- Assigned task worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-94-extension-environment`
  (and `…-extensions`).
- Project type: pnpm workspace; Node 22 server, Nuxt 3 web, Electron desktop.
- Testing guidelines: `TESTING.md` (root), `autobyteus-extensions/TESTING.md`; test map `TEST-CATALOG.md`.
- Conflicting or unclear instructions: RELEASE.md asks a Server Docker build-only run for any `autobyteus-server-ts/docker/**`
  change, DESIGN.md rule 12 a desktop build-only run for a changed release step. Both need a pushed branch: delivery's.
- Changed build-input paths: `autobyteus-web/generated/graphql.ts`, `autobyteus-server-ts/docker/wsl/check-archive.sh`
  -> FRESH-01 and WSL-01.
- Secrets or provider keys needed: `N/A` (no model, no account).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | strategy | `env -i` for server E2E; one heavy run at a time; Docker nodes of the user are off limits; Linux desktop behaviour on a QEMU/KVM Ubuntu; Windows archive on a disposable host with its own Docker |
| `.github/workflows/release-desktop.yml` | release jobs | Linux x64 build steps; `scripts/release/build-wsl-archive.sh` |
| `autobyteus-server-ts/AGENTS.md`, `autobyteus-web/AGENTS.md` | packages | vitest commands; never `git add -A` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built test node | worktree | harness `Studio.start` / `startBuiltTestServer` after `pnpm -C autobyteus-server-ts build` | Node 22 | health | harness `disposeHarness` |
| Web dev server for probes | `autobyteus-web` | the probe starts it | inotify instances are scarce on this host | probe | probe |
| Release build | fresh clone in scratch | `ubuntu:22.04` container, job's steps | no C toolchain on the host | job's verify steps | remove container and image by name |
| Ubuntu desktop VM | `/var/tmp/ab94-vm`, data disk on the HDD | QEMU/KVM, Ubuntu 26.04 cloud image, `ubuntu-desktop-minimal`, KDE Plasma session, Docker | 4 CPU, 10 GB | SSH on 127.0.0.1, screen through QEMU's monitor | power off, delete the folders |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Signed extension catalog | listing harness; in the VM a throwaway key and loopback server | developer override variables only | deleted with the run |
| Desktop Control 2.0.0 and 2.0.1 packages | `scripts/pack.mjs` from extensions `ae4dba9` and `c22e863` | — | scratch |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected`.
- Representative existing data: an installed `desktop-control` 2.0.0 package without `requires` read by the new node
  (DESK-02, API-09).
- Upstream ambiguity or reroute required: none.

## Independent Group Pick

Made from `TEST-CATALOG.md`, the requirements, the design, the changed files and a search of all tests for the two
changed owners (`composeExtensions`, `ExtensionManager`) and the changed names, before reading the handoff's Test Impact
Plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | The feature: the reader, the rule, the manager, GraphQL, the card, the texts | — |
| `agent-definitions` | An agent's Extensions reads the node's answer for a listed, unavailable extension (UC-010) | 3 |
| `app-runtime` | The required-extension service maps the new reason for an application (UC-010) | 3 |
| `app-config` | Launch setup asks for required extensions (UC-010) | 3 |
| `app-pages` | Application pages render that notice (UC-010) | 3 |
| `computers` | The Computer Engine role reads the reason | 3 |
| `remote-collaboration` | Private-network tests construct the manager; node rows read the list; another computer's window shows another sentence (UC-012) | 1, 5 |
| `server-lifecycle` | The server composition gives the manager a new input; a test constructs it | 1, 9 |
| `collaboration` | A team-communication API test constructs the manager | 1 |
| `user-files` | A run-file-changes API test constructs the manager | 1 |
| `file-explorer` | A search-content test constructs the manager | 1 |
| `migrations` | The tailscale id migration test constructs the manager | 1 |
| `settings` | Extensions is a section of the Settings page | — |
| `web-shell` | New en and zh-CN texts | — |
| `desktop-shell` | UC-012 rests on the Windows starter giving the node no desktop variables, UC-001 on the Linux app passing its own environment to the node | — |
| `build-release` | `docker/wsl/check-archive.sh` changed; a GraphQL query and generated types changed (demo coverage) | 5 |
| `others` | Every ticket | — |

Not picked: the runtime groups, `agent-runs`, `teams`, `orgs`, `streaming`, `run-history` and the rest: the change gives
no run a tool and takes none (an installed extension stays as it is, DEC-005), changes no run, data or startup order.
`phone`: its only view of extensions is an application's notice, whose status the server decides.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `extensions`, `others` | Both | Reuses IMP-03 to 05; adds durable cases |
| `migrations`, `file-explorer`, `collaboration`, `user-files`, `server-lifecycle`, `app-runtime`, `remote-collaboration` | Both | Reuses IMP-06 (unit and integration). Their e2e files build no manager: not run; every built node I start runs the composition |
| `agent-definitions`, `app-config`, `app-pages`, `computers`, `settings`, `web-shell`, `desktop-shell`, `build-release` | API/E2E only | Runs their unit, integration and web files (API-07) and the end-to-end files and probes that name extensions (API-08, WEB-01) |
| `conversation-view` | Implementation only | A probe fixture changed: reuses IMP-13 |
| `remote-access` | Implementation only | A search hit: reuses IMP-04 |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/extensions/{extension-requirements,user-desktop,extension-desktop-requirement,extension-availability}.test.ts` | reader, rule, manager | AC-001 to 010 | `Still Valid` | IMP-03 | reuse |
| `tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | EXT-01a to 01h | AC-001, 002, 009 | `Needs Update` | no built-node case for UC-006 or a node without a desktop | add EXT-01i |
| `tests/unit/application-platform/application-required-extension-service.test.ts` | maps item states | UC-010 | `Needs Update` | no case for the new reason | add one assertion |
| `tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts` | application status on a built node | UC-010, 011 | `Still Valid` | reads states, not reasons | run |
| `autobyteus-web/tests/e2e/app-config/application-required-extensions-probe.mjs` | notices and links | UC-010 | `Still Valid` | — | run |
| web specs of the card, page, sentence, store | rendering | AC-002 to 004, 013 | `Still Valid` | IMP-04 | reuse |
| extensions repository `tests/pack-and-catalog.test.mjs`, `desktop-control.test.mjs` | forms and declaration | AC-011 | `Still Valid` | IMP-12 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | gates | `No user sequence` | whole tree | `Reused` | IMP-01, 02, 05, 07 | no non-ticket file changed since `576623eb15` |
| API-02 | UC-001 to 011 | `No user sequence` | server and web | `Reused` | IMP-03, 04, 06 | same |
| API-03 | UC-001 to 003; AC-001 to 003; QR-002 | `UC-*, as written` | real GNOME Shell 46, 48, 49, 50 | `Reused` | IMP-08 | same reader code |
| API-04 | UC-007; AC-008 | `UC-*, as written` | released reader | `Reused` | IMP-09 | released code does not change |
| API-05 | AC-002 to 004, 013 | `UC-*, as written` | rendered card, en and zh-CN, both windows | `Reused` | IMP-10 | card unchanged since `d1ac2769b7` |
| API-06 | UC-009; AC-011 | `No user sequence` | extensions repository | `Reused` | IMP-12 | `c22e863` is the head |
| API-07 | unchanged behavior around the change | `No user sequence` | unit, integration, web, Electron | `Existing Test` | the eight extra groups' files | catalog |
| API-08 | UC-010 | `No user sequence` | built node | `Existing Test` | e2e files of the extra groups that name extensions | catalog |
| API-09 | UC-006, UC-004; AC-004, 007 | `UC-*, as written` | built node restarted in another session, then with no desktop | `Durable` | EXT-01i in the signed-catalog file | unit only before |
| API-10 | UC-010 | `UC-*, as written` | application status | `Durable` | one assertion in the service test | new reason value |
| WEB-01 | UC-010 | `Passed` | application notice and agent's Extensions, rendered, node without desktop | `Temporary Probe` | copy of the required-extensions probe with a desktop requirement | same rendering path as the durable probe |
| FRESH-01 | build inputs | `No user sequence` | release job, Linux x64 | `Journey` | fresh clone, frozen install, job's steps | generated types and `docker/` changed |
| WSL-01 | UC-012; AC-013 | `No user sequence` | real Windows archive | `Journey` | `scripts/release/build-wsl-archive.sh` on a disposable host | runs only in the release build |
| DESK-01 | UC-001; AC-001 | `UC-*, as written` | packaged app, real GNOME 50 Wayland | `Journey` | open the app from GNOME, Extensions, Install | packaged environment is proven nowhere |
| DESK-02 | UC-001, existing user | `Passed` | installed 2.0.0, catalog 2.0.1 | `Journey` | install 2.0.0, list 2.0.1, Update | every current user of Desktop Control |
| DESK-03 | UC-006; AC-007 | `UC-*, as written` | log out, sign in to KDE, restart | `Journey` | card, Off, On, newer version, Remove | real session switch |
| DESK-04 | UC-002; AC-002 | `UC-*, as written` | real KDE session | `Journey` | card after Remove, direct install | real session values |
| API-11 | gates | `No user sequence` | test catalog | `Existing Test` | `node scripts/test-catalog/check.mjs` (`pnpm check:test-catalog`) | two existing test files were edited this round |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| WEB-01 | opens an application that needs a desktop extension, and the Computer Use Operator, on a computer without that desktop | a user of a KDE or server node who has the official agents or such an application | none | the catalog and the application are test ones | `Passed` | |
| DESK-02 | has 2.0.0 installed, updates AutoByteus, sees the new Desktop Control version, presses Update | every user who installed Desktop Control before this release | none | catalog served locally | `Passed` | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-09 | `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` (EXT-01i) | UC-006 is a released behavior no built-node test holds |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-10 | `autobyteus-server-ts/tests/unit/application-platform/application-required-extension-service.test.ts` | the desktop reason reads "not available" | |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron; Linux managed install.
- Web-equivalent behavior: the card and sentence (rendered in Chrome, IMP-10).
- Shell-specific: the environment the packaged app hands its node; a restart in another desktop session.
- Approach: the AppImage built by the release job's steps, put into the released beta's own managed install on a QEMU/KVM
  Ubuntu desktop with a login screen, opened as a user opens it. An isolated instance cannot show this (no `XDG_*`).
- The user's running AutoByteus and desktop are not touched.

## Live Environment And Fixture Plan

- Order: fresh-start build (FRESH-01); VM with desktop and Docker; released beta installed in the VM; catalog; DESK-01 to
  04; WSL-01.
- Evidence: screenshots, the node's GraphQL answers, the node process's two desktop variables, script logs.
- Cleanup: VM powered off and deleted, containers and images of the build removed by name, scratch removed.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The Windows app itself (AC-013, its own window) | no Windows here | one sentence differs between the two windows; unit and render cover it | `No` (delivery checks the release) | listed for delivery |
| AC-012 | after release | — | `No` | Delivery |
| GitHub build-only runs | need a pushed branch | — | `No` | Delivery (RELEASE.md, DESIGN.md rule 12) |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
