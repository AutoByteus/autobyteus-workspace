# API/E2E Execution Coverage Report — autobyteus-940 Install an application by one absolute path

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; implementation source review passed (CRR-001)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - E2E-03 (replace) ran in the desktop app's own node window, not the container node's window; Replace on the Linux
    node was exercised in E2E-08 (question and Replace).
  - E2E-03 and E2E-04 each failed once on my own scripts and were corrected (see their rows); no product code changed.
  - The test VM stopped on SIGTERM but left its folders; I removed them by hand.
  - `pnpm check:test-catalog` was run: `3718 test files in 65 groups … OK` (no test file added or moved).
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-940-application-install-path/tickets/in-progress/autobyteus-940-application-install-path/evidence/api-e2e/`
- Branch head: `41eedc860a` plus this round's evidence commit. The cases ran on `9327c18eec`; after it only `TESTING.md`
  (a testing rule, `41eedc860a`) and this ticket's documents changed.

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `9327c18eec` | macOS 26.7.5, arm64 | Node 22.23.1, pnpm 10.28.2 | `env -i` allowlist for server and web tests |
| ENV-2 | `9327c18eec` | macOS 26.7.5, arm64 | Desktop app built from the worktree (`isolated-app start --build`) | own data root and ports; English (`ENV-2-desktop-instance.txt`) |
| ENV-3 | `9327c18eec` | Linux arm64 container, runs as root | Server image built from `autobyteus-server-ts/docker/Dockerfile.monorepo` | own Docker engine in a throwaway VM; published on `127.0.0.1:29940`; no host folder mounted (`ENV-3-node-image.txt`) |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | — | Import graph gate | `pnpm check:module-cycles --ticket` | ENV-1 | Pass | `API-01-module-cycles.txt` | `new reciprocal folder pairs: 0`, `review: no finding`, exit 0 | The first run exited 2 because files it reads were uncommitted; rerun on the committed tree |
| API-02 | — | Built server e2e on the changed test helper | `env -i … pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions/extension-signed-catalog.e2e.test.ts --no-watch --maxWorkers=1` | ENV-1 | Pass | `API-02-extension-signed-catalog-e2e.txt` | `Tests  7 passed (7)` | |
| API-03 | UC-004 | Folder import on a built node | `env -i … vitest run` of `application-import-codex-launch` and `application-setup-without-default-runtime-import` e2e | ENV-1 | Pass | `API-03-app-config-import-e2e.txt` | `Test Files  2 passed (2)`, `Tests  7 passed (7)` | |
| DUR-01 | CR-002; AC-001, AC-002, AC-004, AC-006 | Test helper; server typecheck, build, listing e2e | remove `headers` from `installPath`; `pnpm -C autobyteus-server-ts typecheck`; `build`; `vitest run` of the two listing e2e files | ENV-1 | Pass | `DUR-01-server-typecheck.txt`, `DUR-01-server-build.txt`, `DUR-01-listing-e2e.txt` | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)`; `exit 0`; `Tests  19 passed (19)` | |
| API-04 | — | Message catalogs | `env -i … pnpm -C autobyteus-web test:nuxt localization --run --maxWorkers=2` | ENV-1 | Pass | `API-04-localization-specs.txt` | `Test Files  20 passed (20)`, `Tests  59 passed (59)` | |
| REU-01 | AC-001, AC-002, AC-004, AC-007, AC-008 | Web specs; server unit | IMP-05, IMP-06 | — | Pass | — | — | Reused: since `1a1db621d4` only an icon bundle, ticket files and this round's test helper, two doc texts and one comment changed |
| REU-02 | AC-001 to AC-004, AC-006, AC-008 | Built server e2e; integration | IMP-08, IMP-09 | — | Pass | — | — | Reused: no product code changed since `ad6101fc44`. The listing files were run again (DUR-01) |
| REU-03 | AC-001 to AC-004, AC-008 | Page in headless Chrome | IMP-10, IMP-15 | — | Pass | — | — | Reused: no product code changed since `ad6101fc44` |
| REU-04 | gates | Typechecks, codegen, guards, icons, catalog, licensing, hygiene | IMP-01 to IMP-04, IMP-07, IMP-11 | — | Pass | — | — | Reused; server typecheck and build ran again (DUR-01) |
| REU-05 | release build | Fresh-clone builds | IMP-13, IMP-14 | — | Pass | — | — | Reused: build inputs unchanged since `ad6101fc44` |
| E2E-01 | UC-001, UC-003; AC-001, AC-008 | Desktop app, its own node window | `probes/e2e-01-own-window.mjs`: open the dialog; a `.zip` path; a released `.tar.gz` in a folder named `My Downloads`; warning; Install; open and enter | ENV-2 | Pass | `E2E-01.txt`, `E2E-01-own-window-{field,warning,installed,application-open}.png` | `"label":"Absolute path on Embedded Node","inputs":["text"],"buttons":["[Close]","Install"]`; the application shows `Build one` | |
| E2E-02 | UC-001, UC-003, UC-005; AC-004, AC-005, AC-008 | Desktop app, connected node window, Linux container node | `probes/e2e-02-node-window.mjs`: add the node with its access code; open its window; type the path of the file on the Mac; then the path in the node; Install; open | ENV-2, ENV-3 | Pass | `E2E-02.txt`, `E2E-02-node-{added,window-field,window-mac-path,window-installed,window-application-open}.png` | `"label":"Absolute path on Linux box"`; `There is no file or folder at /private/tmp/ab940.kjiGrj/My Downloads/rolecheck-0.1.0.tar.gz on this node.`; the running application reports `"storageRoot": "/home/autobyteus/data/applications/rolecheck"` | The file exists on the Mac and in the container at different paths; the node has no access to the Mac's |
| E2E-03 | UC-002; AC-002 | Desktop app, its own node window | `probes/e2e-03-replace.mjs`, then `e2e-03b-reload-application.mjs`: 0.1.0 open and a setting saved; 0.2.0 by path; Cancel at the Replace question; again, Replace | ENV-2 | Pass | `E2E-03.txt`, `E2E-03-reload-application.txt`, `E2E-03-{replace-question,replaced-card,settings-kept,kept-page-before-reload,new-build-open}.png` | `question: Replace Role Check? … Its data and settings are kept.`; `still 0.1.0 after Cancel`; `the saved setting is kept`; `after Reload application the page shows the new build (Build two)` | `E2E-03.txt` ends `exit 1`: my script expected the new page at once, but the application was open and AutoByteus keeps its page until Reload application (FU-002). Planned as "same window" after E2E-02; it ran in the own-node window |
| E2E-04 | UC-004; AC-003 | Desktop app, connected node window, Linux container node | `probes/e2e-04-folder.mjs`: folder path; open; rebuild the folder with the devkit; copy it over; ⋯ Reload | ENV-2, ENV-3 | Pass | `E2E-04.txt`, `E2E-04-{folder-installed,reloaded,rebuilt-open}.png`; first run: `E2E-04-first-run.txt`, `E2E-04-first-run-frames.txt` | `a folder asks no question`; `the card says From a folder`; `the application shows the rebuilt page (Folder build two)` | The first run failed in my helper, which read the hidden page of another open application (`E2E-04-first-run-frames.txt`: on screen `Folder build one`, hidden `Build one`). Fixed, the folder application removed through its card, rerun. The open page needed Reload application, as in E2E-03 |
| E2E-05 | UC-003; AC-004 | Same window | `probes/e2e-05-refusals.mjs`: `~/…`, `.zip`, folder without `applications/`, 101 MiB file, damaged archive | ENV-2, ENV-3 | Pass | `E2E-05.txt`, `E2E-05-refusal-{too-large,damaged}.png` | `huge.tar.gz is larger than 100 MiB.`; `The package could not be unpacked: TAR_BAD_ARCHIVE: Unrecognized archive format`; `nothing was installed or changed` | The unpack text predates this ticket. "Not allowed to read" cannot be produced: the node runs as root |
| E2E-06 | UC-001 (the original may be deleted) | Container node | `probes/e2e-06-restart.mjs`: delete the installed `.tar.gz`; `docker restart`; open | ENV-2, ENV-3 | Pass | `E2E-06.txt`, `E2E-06-after-restart.png` | `it opens after the file is gone and the node restarted` | |
| E2E-07 | UC-005; AC-008 | Built node's REST and GraphQL | `probes/e2e-07-removed-route.mjs`: `POST /rest/application-package-files` with the window's owner credential and with none; input type | ENV-3 | Pass | `E2E-07.txt` | `owner POST /rest/application-package-files -> 404`; `no-credential POST -> 401`; `import input fields: ["sourceKind","source","acceptUncheckedFile","replace"]` | |
| E2E-08 | UC-006; AC-007 | Desktop app, Reinstall | `probes/e2e-08-reinstall.mjs`: on the node, set the installed manifest's frontend contract to `6`; restart; Reinstall; path of 0.2.0; Replace; open | ENV-2, ENV-3 | Pass | `E2E-08.txt`, `E2E-08-{refused-card,reinstalled}.png` | `Reinstall opens the dialog on the path field`; `the reinstalled application opens` | The refused state was made by editing the installed manifest, standing in for an AutoByteus upgrade that no longer accepts it |
| E2E-09 | UC-007 | Published devkit 0.6.0 → the desktop app's own node | `probes/e2e-09-devkit.mjs`: `autobyteus-app dev --host studio` directly, then through a loopback proxy adding the owner credential; edit a source file | ENV-2 | Pass | `E2E-09.txt`, `E2E-09-dev-{imported,reloaded}.png` | `Studio GraphQL request failed with HTTP 401.`; `Studio package ready: application-local:…`; `Studio package reload complete`; `E2E-09 \| Pass` | The published command sends no credential (FU-001): the proxy stands in for it |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 file by path: warning, installed, "From a file", opens | Yes | E2E-01, E2E-02, DUR-01, REU-02, REU-03 | Proven | — |
| AC-002 second version: Replace question, new version with data and settings | Yes | E2E-03, E2E-08, DUR-01, REU-02, REU-03 | Proven | — |
| AC-003 folder path installs in place and reloads | Yes | E2E-04, API-03, REU-03 | Proven | — |
| AC-004 each wrong path: own message, nothing installed, path kept | Yes | E2E-05, E2E-02 (missing), E2E-01 (`.zip`), REU-01, REU-02, REU-03 | Proven | "Not allowed to read" is proven on macOS only (unit and IMP-15); the container node runs as root |
| AC-005 window on a Linux container node, file only there | Yes | E2E-02, E2E-04 | Proven | — |
| AC-006 a phone credential is refused | Yes | DUR-01 (API-46-10), REU-02 | Proven | — |
| AC-007 Reinstall opens with the path field focused | Yes | E2E-08, REU-01 | Proven | — |
| AC-008 own window and connected window: one field and Install; no file button, no Browse…; upload route gone | Yes | E2E-01, E2E-02, E2E-07, REU-01 | Proven | — |
| AC-009 a beta holding this change is published | No (release step) | — | Not Proven | After the merge: delivery publishes it and records it in its release report |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | AC-001 to AC-008 above | The unreadable-file reason was not seen on Linux | A node that runs as a normal user |
| Changed-boundary execution directness | 90% | 95% | E2E-01 to E2E-09 on the packaged app and the built node image | None material | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | Real desktop app, real container node, published devkit | No Windows or WSL run | A Windows PC |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | Node image of the same commit run as the launcher runs one; added by access code; packages made by the published devkit | The test node mounts no host folder; E2E-09 needs a proxy for the credential | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | E2E-05, E2E-06, E2E-08, REU-01, REU-02 | As above | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | Both window kinds with screenshots | Windows and Linux desktop apps not run (no shell code changed); the macOS folder-access prompt not seen | Runs on those machines |
| Durable regression coverage quality and relevance | 95% | 95% | Unit, built-server e2e, web specs and page probe of this change; DUR-01 | The two-machine window journey has no durable test; its parts do | — |

- Overall post-repository confidence: 82%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - **Older desktop app, updated node** (read from the code, not run): a connected node's window shows the desktop app's
    own screens, so an older app still shows the file button and its upload gets "not found". No compatibility was
    asked for; the release note should say to update the desktop app and the nodes together.
  - **Windows** (not run): the app's own node runs in WSL there, so a `C:\…` path is refused as not absolute and the
    file must be given by its path inside that node (accepted in DEC-001).
  - An application that is open keeps its old page after Replace or Reload until "Reload application" (FU-002; existing
    behavior).

### Shipped platforms

- macOS desktop (arm64): proven here.
- Linux server node in Docker (arm64 container): proven here. amd64 was not run; the change has no architecture-specific code.
- Windows desktop: not run; no shell code changed.
- Linux desktop: not run; no shell code changed.
- Phone: the refusal of a phone credential is proven on a built server; the phone has no install dialog.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Project Desktop Validation`, `Lifecycle`, `CLI`
- Confidence gap or residual risk it addresses, and the expected gain: after the repository checks, AC-005 and the two
  window kinds of AC-008 had only been seen in headless Chrome against a development server, and UC-007 had not run.
- Browser validation needed, and why or why not: the desktop app was driven instead; it renders the screens a user sees.
- If `Not Required`: N/A
- If `Blocked`: N/A

## Desktop Application Validation

- Approach executed: an isolated desktop app built from the worktree (`pnpm --silent isolated-app start --build`),
  driven over its control endpoint; a second window bound to the Linux container node, added by access code.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent E2E-01
  to E2E-05 and E2E-08; node-window binding E2E-02; lifecycle E2E-06.
- Effect on any already-running desktop application: `None`. Other instances that were running were not mine and were
  left alone.
- Behavior not directly proven and its confidence consequence: see Shipped platforms.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: the released `FILE` record of the existing e2e fixtures (REU-02, DUR-01)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: DUR-01 (listing lifecycle: restart, Update, Remove of file installs)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none found

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the upload route answers 404)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts` | Updated: the `headers` parameter of `installPath`, which no caller passed, is removed (CR-002) | DUR-01, API-02 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed
- Not test code: the three texts of CR-001 (`TESTING.md`, `autobyteus-server-ts/docs/modules/application_listing.md`,
  a comment in `autobyteus-application-devkit/src/release/package-file-writer.ts`), commits `8de1b77356`, `9327c18eec`;
  and one new `TESTING.md` rule (`41eedc860a`): a container test never starts the user's stopped Docker Desktop.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| A user's remote node | Throwaway Linux container node on a test-owned Docker engine in its own VM | The user's nodes must not be tested against; Docker Desktop on this Mac was stopped and holds them, so it was not started | None material |
| The devkit's credential | Loopback proxy in the probe adding the window's owner credential (memory only) | The published command sends none (FU-001) | E2E-09 proves the import and reload calls, not an unaided developer run |
| An upgrade that stops accepting an installed application | The installed manifest's frontend contract set to `6` by hand | No older-contract package can be installed to begin with | None material: the refusal and Reinstall are the node's own |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated desktop instance `iso-63458-ca88` | Yes | `isolated-app stop` | Stopped; not in `isolated-app list` (`CLEANUP.txt`) |
| Container `ab940-node` and its three volumes | Yes | removed | None left in the engine (`CLEANUP.txt`) |
| Test engine VM and its folders | Yes | stopped; folders removed by hand | Gone; no process left (`CLEANUP.txt`) |
| Temporary fixtures, devkit project and probes' work folder under `/private/tmp` | Yes | removed at the end of the round | Removed |
| Journey scripts | Yes | kept as evidence in `evidence/api-e2e/probes/` | Kept |
| Other isolated instances and the user's Docker | No | not touched | — |

`LOG-scan.txt`: no server error-level line on the container node; each refused path is logged as an ordinary request.
The desktop log's `ERROR` lines are a socket path too long for the isolated data folder, a duplicate tool name at start,
and the expected credential refusal of E2E-09's direct run.

## Preliminary Classification (On `Fail`)

`None` (no product failure).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-009 (delivery's, after the merge)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: see the handoff message; proportional test-code review of `listing-harness.ts`
- Notes: follow-ups FU-001 (devkit sends no credential; already known) and FU-002 (open application keeps its old page),
  both not urgent, in `follow-ups.md`.
