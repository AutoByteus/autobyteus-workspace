# Investigation Notes

## Investigation Meta

- Package identifier: autobyteus-72 (part of autobyteus-28)
- Workspace root / worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-72-app-requires-extension`, branch `codex/autobyteus-72-app-requires-extension`
- Base and finalization target: `origin/personal`, created at `1ef51a4a18` (v1.5.21-beta.8)
- Bootstrap: done 2026-12-25; no blocker
- Current solution revision ID: `SR-002`
- Authorities read (2026-12-25): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`; for the design `references/design-principles.md`, `DESIGN.md`
- Status: complete for the design

## Initial Request And Clarifications

- Task text: an application names the extensions it requires in `application.json`; its configuration page shows what is missing and takes the user to installing it; general for any extension and application.
- User, 2026-12-25: "on the configuration page … the UI has to help the user, you need to go there and install the extension"; "any vertical application, maybe they need to require something to be installed beforehand".
- Told to the user and agreed: the rest of the application should still work.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-25 | Code | `autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts:209,263`; `autobyteus-application-devkit/src/validation/application-root-validator.ts:108,137` | Both refuse unknown top-level keys and call the contracts package's parser for each optional list. `configurationFields` came in this way, with the manifest version unchanged |
| 2026-12-25 | Code | `application-bundles/domain/models.ts:46,77`; `providers/file-application-bundle-provider.ts:236,402`; `services/application-bundle-service.ts:193` | The parsed list is carried on the bundle; `getApplicationById` returns it |
| 2026-12-25 | Code | `application-platform/launch-configuration/application-launch-configuration-service.ts` | The configuration view is also read at every launch (`requireRunnableConfiguration`) and at the runtime's readiness check, so extension status must not be in it |
| 2026-12-25 | Code | `extensions/services/extension-manager.ts` `list`, `itemOf`; `domain/extension-item.ts`; `distribution/signed-list.ts` | An item exists for each offered or installed extension. `list({refreshCatalog:false})` uses the catalog in memory, fetched once at the node's start (`server-runtime.ts:277`); `true` fetches it (≤ 10 s) |
| 2026-12-25 | Code | `computers/computer-engine-role.ts:55-80` | The same question for one role: list in memory, else one fetch; no item with a verified catalog = not offered |
| 2026-12-25 | Code | `extensions/domain/voice-input-availability.ts` | "installed, on and ready" is written here for Voice Input only |
| 2026-12-25 | Code | `api/rest/application-page-computers.ts`, `api/rest/application-pages.ts`, `standalone-application-host/api/register-standalone-application-rest.ts:61`; `autobyteus-application-frontend-sdk/src/{application-computers-client,application-page-base-urls,application-client-transport,application-client,create-application-backend-mount-transport}.ts` | How a page reads a host's list today: a route under the page path (Studio) and `/_autobyteus/…` (standalone), a client method in the frontend SDK |
| 2026-12-25 | Code | `api/security/phone-permissions.ts:30-70` | Phones read an application's configuration routes; GraphQL `extensions` is owner-only |
| 2026-12-25 | Code | `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue`, `ApplicationShell.vue`, `setup/ApplicationLaunchReadinessNotice.vue`, `composables/useApplicationLaunchSetup.ts`, `components/mobile/applications/MobileApplicationConfigure.vue` | One panel serves the page and the in-application Configure; the phone has its own screen over the same composable. The readiness notice means "can't run", and Enter follows it |
| 2026-12-25 | Code | `autobyteus-web/components/settings/ExtensionsManager.vue` (`watch(wantedState)`), callers of `extension=` | For an installed extension the link opens its settings, then scrolls to `#shared-folders` whenever that element is on the page, whichever extension was asked for. For a not installed one it does nothing |
| 2026-12-25 | Data | `AutoByteus/autobyteus-extensions` `catalog.json` | Six extensions; Computer Engine 1.0.0: darwin-arm64, linux-x64; names have Chinese translations |
| 2026-12-25 | Data | `AutoByteus/autobyteus-applications` `applications-listing.json` | Two listed applications, minimum AutoByteus 1.5.16-beta.9; neither requires an extension |
| 2026-12-25 | Code | `autobyteus-web/pages/applications/index.vue:243`; `stores/windowNodeContextStore.ts` `isEmbeddedWindow`; `components/settings/ExtensionsManager.vue` `nodeName` | "Update AutoByteus" goes to Settings → Updates in this computer's window and to Nodes in another node's; a window's node name comes from the node store |
| 2026-12-25 | Doc | `DESIGN.md` rules 8, 9, 13; "A second instance of a service told apart by what it was not given"; `docs/design-cases.md` case 66 | The standalone host's difference must be named; an optional extension must not be asked on a path everything uses |

## Existing Use Cases And Supported Product Paths

| UC ID | Current Path | Evidence |
| --- | --- | --- |
| UC-001 to UC-006 | No current supported behavior | Above |
| UC-007 | Applications → application page → `ApplicationLaunchSetupPanel` reads the configuration view → Enter when `RUNNABLE` and saved | `ApplicationShell.vue`, `applicationSetupGate.ts` |
| UC-008 | Computers panel, phone set-up, private network card, Windows first start → Settings → Extensions with `extension=` → `ExtensionsManager` opens and scrolls | `ComputersPanel.vue:70`, `VpnPhoneSetup.vue:116`, `PrivateNetworkCard.vue:255`, `WindowsSetup.vue:95` |

## Structural And Payload Surface Inventory

- New: a manifest key (public package contract), two read routes in Studio and one in the standalone host, one frontend SDK method, two phone route permissions.
- No persisted schema, no migration, no concurrency, no secret.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication |
| --- | --- | --- | --- | --- |
| `probes/required-extension-state-probe.test.ts.txt` (copied into `autobyteus-server-ts/tests/unit/extensions/` as `.test.ts`, run with `npx vitest run <file> --silent=false --disable-console-intercept`, then moved out) | The proposed rule on the real `composeExtensions` manager with the real public catalog, list only, nothing installed, temporary data folder | linux-x64: Computer Engine `notInstalled`; darwin-x64 and a container: `notAvailable`, with its name in English and Chinese; an unknown id: `notAvailable`; catalog unreachable: `notInstalled`, name = id | Reproduced 2026-12-25 | The rule and the fields serve every case; offline without any catalog the id stands for the name |
| Same probe, a test extension | Install → off → on → remove | `notInstalled → notReady → ready → off → ready → notInstalled` | Reproduced | — |
| Same probe, a test catalog with an extension of a newer contract version and one built for another platform (added for ARCH-REV-001 AR-001) | `unavailableReason` on the real manager | `needsNewerAutoByteus` and `notAvailable` | Reproduced 2026-12-25 | Six states |

- Temporary diagnostics: the probe file only, removed from the source tree.

## Persisted Data And State Facts

- None affected.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Related | Status |
| --- | --- | --- | --- | --- |
| `ui/configuration-page-mock.html`, `.png` | Solution Designer | Layout and texts of the notice | REQ-002, REQ-003 | Current |
| `probes/required-extension-state-probe.test.ts.txt` | Solution Designer | State rule evidence | REQ-002 | Done |
| `follow-ups.md` | Solution Designer | FU-001 | — | Current |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| ASM-001 | Assumption | Coming back from Settings creates the page's component again and reads the status | To be verified in the rendered flow |
| RISK-001 | Risk | `list()` asks every installed extension's server part for its status; a slow one delays the notice, never the page | Accepted (same call as `GET /rest/voice-input`) |
