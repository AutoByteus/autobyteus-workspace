# Implementation Handoff — autobyteus-736 (Your VPN, the provider switch)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → independent architecture review was selected and passed (ARCH-REV-002); this handoff goes to Code Review (`get_handoff_rules`: Large or High → `/code_reviewer`).
- Requirements doc: `tickets/in-progress/autobyteus-736-own-vpn/requirements-doc.md` (Approved 2026-12-07)
- Investigation notes: `tickets/in-progress/autobyteus-736-own-vpn/investigation-notes.md` (evidence 01–09, `probes/`)
- Solution revision record: `tickets/in-progress/autobyteus-736-own-vpn/solution-revision-record.md` (SR-001, SR-002)
- Design spec (required on every route): `tickets/in-progress/autobyteus-736-own-vpn/design-spec.md`
- Supplemental task artifacts: the approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/own-vpn-736/ui-ux-spec.md` (VIS-001…054; design repository `personal` @ `28f89215`)
- Design review report: `tickets/in-progress/autobyteus-736-own-vpn/design-review-report.md` (ARCH-REV-002 Pass)
- Architecture review revision record: `tickets/in-progress/autobyteus-736-own-vpn/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md` and `code-review-revision-record.md` (CRR-001, CR-001)

Paths are relative to the ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-own-vpn` (branch `codex/autobyteus-736-own-vpn`).

**Two repositories:**
- **AutoByteus:** the ticket worktree above, branch `codex/autobyteus-736-own-vpn`. Code commit `9c6631a471`, test-only commit `9d163b59b6`, the CR-001 fix `49c597235b`, and the ticket documents and evidence in the commit after it; base `4bc91e634e`.
- **`AutoByteus/autobyteus-extensions`:** worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-extensions`, branch `codex/autobyteus-736-own-vpn`, commits `5638867` and `ad34684` (unique temporary name for `choice.json`) on `origin/main` `7df8b5c`. No upstream; not pushed.

## Current Implementation Summary

The design is implemented in full (Change Sequence 1–7):

- **Core VPN facts.** `vpn-facts.ts` reads the VPN interfaces and their routes on macOS, Linux and Windows. `ipv4-networks.ts` holds the range arithmetic and `vpn-routes.ts` the per-OS route parsers.
- **Contract version 2.** `networkKind`, `needsHostNetwork` and `ctx.hostNetwork`; the item reason `container`; an `onRemoved` listener.
- **The routed role.** `useNetwork`, `stopUsing`, `vpnInUse` and `vpnOverview`.
- **Admission.** `vpnNetwork` in the admission facts, plus the coalescing fix in `NetworkAdmission`.
- **Discovery and addressing.** The responder (routed), `VpnScanner` and FoundNodes (routed branch); the access code's VPN address.
- **Peers (C-4).** A provider without a machine is allowed; the connector reaches such a peer by plain address; pairing records the routed provider.
- **`ProviderSwitch` (C-6).** With its REST preview and start routes.
- **GraphQL.** `privateNetwork.vpn`, `useVpnNetwork`, `stopUsingVpnNetwork`, found `provider`, item `networkKind`.
- **Web UI per the UI/UX spec.** `PrivateNetworkCard`'s VPN states, `VpnFoundCard`, `ProviderSwitchDialog`, the Extensions container reason and switch entry, NodeRow's paired-over labels, and the VPN address line in `NodeCodePanel`.
- **The `private-network-own-vpn` package** in `autobyteus-extensions`, with its tests and stricter package checks.
- **Docs.**

Revision tracking:
- Implementation cycle: `Rework` (IR-002, after CRR-001)
- Implementation revision record: `tickets/in-progress/autobyteus-736-own-vpn/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-001 (and the review's optional temp-name note)

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md` header (Large / High); SR-001
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change touches admission (security), the extension contract (a new version), persisted peer rows (a newly allowed combination), a cross-process switch with rollback (concurrency), and three repositories' worth of surface (server, web, extensions). That is exactly the design's assessment.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. No path admits a public or LAN address through Your VPN: `acceptedRanges` are private only and exclude subnets routed through other interfaces; tests in `vpn-facts.test.ts` and `network-admission.test.ts`.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-001, C-1 `HostVpn` | Detect each connected VPN; address and range (prefix, else the single private route; /32 macOS); accepted ranges exclude every other interface's own network and the subnets routed through it, also when routes cannot be read (CR-001) | `remote-access/services/vpn-facts.ts` (`readHostVpns`, 2 s reuse), `vpn-routes.ts` (macOS `netstat -rn -f inet`, Linux `/proc/net/route`, Windows `Get-NetRoute` JSON), `ipv4-networks.ts`, `network-interface-classifier.ts` (`isVpnInterfaceAddress`, Tailscale excluded) | Implemented; parsers tested on captured outputs (macOS evidence 09, Linux 01–08). Windows parser tested on a constructed `Get-NetRoute` output, not on a real Windows VPN |
| REQ-002, C-2, C-2a, C-3, DS-1 | Use this network: admitted at once, choice by range, VPN off / back, a different VPN offered, several offered | Role `private-network-role.ts` (`useNetwork` refuses a non-VPN address `VPN_NOT_CONNECTED`; `vpnInUse`; `vpnOverview` in the order container → not routed → in use → changed → off → offer → none) → extension `useNetwork` (`choice.json`) → `hostNetwork.changed` / role `changed` → `NodeNetworkService.admissionFactsChanged` → `NetworkAdmission` (`vpnNetwork`); GraphQL `useVpnNetwork`, `stopUsingVpnNetwork`, `privateNetwork.vpn`; web `ownVpnStore.ts`, `PrivateNetworkCard.vue` | Implemented. `NetworkAdmission` now reads again when a change arrives during a refresh (`changedWhileReading`), which a lost hold release exposed |
| REQ-003, DS-6 | Access code carries the VPN address and listen port (app and CLI) | `compositions/node-access-composition.ts` `reachableAddressFor` (VPN address when the node listens on it; after the private-network address and the container check, before Tailscale) → `AccessCodeService` (shared by REST and the control-socket CLI); web `NodeCodePanel.vue` line | Implemented |
| REQ-004, DS-3 | Visible on my VPN; Found on your VPN (≤ /24, ports 29695, 8000); guidance for larger or unknown ranges | `node-info-responder.ts` (`onVpnInUse`: visible and the caller inside the accepted ranges), `vpn-scanner.ts` (1.5 s, 512 at a time, own address left out), `found-nodes.ts` routed branch (`tooLarge`, `rangeUnknown`); web `VpnFoundCard.vue` | Implemented |
| REQ-005, C-4, DS-4 | Pair over Your VPN records the provider; unavailable with the reason while it is not on | `peer-pairing.ts` (`routedProviderFor` when the address lies in the in-use accepted ranges: pair, receivePair grant and pending, receivePairAccepted), `peer-directory.ts` (rule: machine ⇒ provider; provider alone allowed), `peer-connector.ts` (`target()`: routed provider on → plain address; else "{name} is not on"; overlay provider alone → unavailable); web `NodeRow.vue` labels and hollow dot | Implemented |
| REQ-006, C-5, C-6, DS-5 | One-step switch on the node, hold, 60 s wait, rollback, `lastSwitch`; `VPN_NOT_CHOSEN`, `VPN_NOT_CONNECTED`; the dialog's lists | `private-network/provider-switch.ts`; `api/rest/private-network.ts` (`GET`/`POST /rest/private-network/provider-switch`, 409 for refusals); `private-network-composition.ts` (hold unioned with the in-use ranges in `setVpnAdmissionSource`); web `ProviderSwitchDialog.vue`, `ownVpnStore.switchTo` (reads the outcome by a new `lastSwitch`) | Implemented. Extra refusals beyond C-5: `EXTENSION_NOT_INSTALLED`, `PROVIDER_ALREADY_ON`, `PROVIDER_SWITCH_RUNNING` |
| REQ-007 | Container: not available here | `extension-manager.ts` / `extension-item.ts` (`needsHostNetwork` + `runsInContainer` → `notAvailableHere`, `container`); `vpnOverview` → `container`; web `ExtensionCard.vue` text | Implemented |
| REQ-008 | Removing Your VPN stops using it and turns visibility off | `extension-manager.ts` `onRemoved` (`RemovedExtension {id, description, wasOn}`) → `private-network-composition.ts` (routed private-network provider that was on: `visibility.set({privateNetwork:false})`, `changed()`); `choice.json` goes with the extension folder | Implemented |
| DEC-736-01 | The name "Your VPN", id `private-network-own-vpn` | `autobyteus-extensions/private-network-own-vpn/extension.json` (zh-CN "你的 VPN") | Implemented |
| DEC-736-03 | Unknown range: private sources routed back through that interface; never public, never the LAN | `vpn-facts.ts` `acceptedRanges` (full tunnel: private ranges minus the other interfaces' own networks and the subnets routed through them) | Implemented; the LAN-overlap case without readable routes is unit-tested (IR-002); real proof is API/E2E's |
| UIS-001…007 | The approved UI | Web components above; texts from the design repository (`localization/messages/{en,zh-CN}/ownVpn.ts`, `extensions.ts`) | Implemented; rendered check below |
| UIS-003 | Your VPN's page | `autobyteus-extensions/private-network-own-vpn/ui/index.html` (adapted from the design's page) | Implemented; standby cannot be shown (FU-736-01) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

**Server, new files** (`autobyteus-server-ts/src/`):
- `remote-access/services/vpn-facts.ts`, `vpn-routes.ts`, `ipv4-networks.ts`
- `private-network/vpn-scanner.ts`, `provider-switch.ts`

**Server, changed files:**
- private network: `private-network/private-network-role.ts`, `found-nodes.ts`, `node-info-responder.ts`
- compositions: `compositions/private-network-composition.ts`, `node-access-composition.ts`, `extensions-composition.ts`
- extensions: `extensions/domain/extension-description.ts`, `extension-item.ts`; `extensions/server-parts/server-part-host.ts`; `extensions/services/extension-manager.ts`
- node access and remote access: `node-access/domain/network-admission-facts.ts`, `node-access/services/network-admission.ts`, `remote-access/services/node-network-service.ts`, `network-interface-classifier.ts`
- remote collaboration: `remote-collaboration/channel/peer-connector.ts`, `peer-client.ts`; `pairing/peer-pairing.ts`; `settings/peer-directory.ts`
- API: `api/rest/private-network.ts`, `api/rest/index.ts`, `api/graphql/types/private-network.ts`, `extensions.ts`

**Server tests:**
- new: `tests/unit/remote-access/vpn-facts.test.ts`, `tests/unit/private-network/vpn-scanner.test.ts`, `provider-switch.test.ts`
- routed cases added to the role, admission, node-network-service, responder, resolver, FoundNodes, connector, directory, pairing, reachability, extension-manager and extension-parts tests

**Web** (`autobyteus-web/`):
- new: `stores/ownVpnStore.ts`, `components/settings/nodes/VpnFoundCard.vue`, `ProviderSwitchDialog.vue`, `localization/messages/{en,zh-CN}/ownVpn.ts`
- changed: `PrivateNetworkCard.vue`, `NodeRow.vue`, `NodeCodePanel.vue`, `ExtensionCard.vue`, `ExtensionsManager.vue`, `NodeManager.vue`, `stores/privateNetworkNodesStore.ts`, `types/extensions.ts`, the GraphQL documents, `generated/graphql.ts`
- specs: `stores/__tests__/ownVpnStore.spec.ts`, `components/settings/nodes/__tests__/OwnVpn.spec.ts`, plus cases in `ExtensionCard.spec.ts` and `NodeRow.spec.ts`
- probe: `tests/e2e/nodes-sections-layout-probe.mjs` and its fixture page gain the Your VPN states and the switch dialog

**Extensions repository** (`autobyteus-736-extensions`):
- `private-network-own-vpn/{extension.json, server/index.mjs, ui/index.html}`
- `tests/private-network-own-vpn.test.mjs`
- `scripts/lib/extension-package.mjs`: v2 field checks; the catalog comparison includes `provides`, `networkKind` and `needsHostNetwork`
- `README.md`

**Docs:**
- `autobyteus-server-ts/docs/modules/extensions.md` (v2, Your VPN)
- `private_network.md` (Routed providers, the provider switch, routes)
- `docs/design/node_access_model.md` (NA-3, NAS-64…67, section 5)
- `GLOSSARY.md` (overlay / routed provider, Your VPN, provider switch)

## Important Assumptions

Decisions made during implementation, within the design:

- **The item's `networkKind` is in GraphQL.** It is an addition to C-5: the web needs to know which provider is routed without knowing ids (REQ-014 of 737).
- **When pairing records the routed provider.** Only when the peer's address lies inside the in-use accepted ranges. A plain-address pair outside the VPN stays a plain pair.
- **The switch hold.** It is unioned with the in-use ranges, so a switch between two routed states never drops a range that is in use.
- **The role validates `useNetwork` itself.** It checks the address is a connected host VPN (`VPN_NOT_CONNECTED`) before calling the extension; the extension checks again.
- **REQ-008 uses an `ExtensionManager.onRemoved` listener.** The removal path then needs no knowledge of the private network.
- **The web reads the switch's outcome by a new `lastSwitch`** (its `at` differs from the one seen before the POST), not by clock comparison. A fetch error during the wait means the window lost the node, and counts as "the node finishes it".
- **Your VPN's `choice.json` also keeps `last`.** These are the chosen VPN's facts when last connected, which the page shows while the VPN app is off (VIS-020). Only the extension reads the file.
- **The catalog entry is prepared, not listed.** The release order is written in the extensions README. It is not in `catalog.json`, because `check-catalog` downloads each listed package, and the package is not released (founder's word).

## Known Risks

- **Windows route reading** is tested only on a constructed `Get-NetRoute` output; a real Windows VPN is an evidence decision (design Verification Intent).
- **A node restart during a switch's 60 s wait** loses the hold and `lastSwitch` (both in memory). The old provider is then off and the new one on, unconfirmed. This is the accepted residual: the design keeps the result in memory.
- **The VPN facts are reused for 2 s.** A reconnect is admitted after the next admission refresh: on a refused address at most every 5 s, else every 30 s (design "Facts refresh").
- **The extension page cannot show standby** (FU-736-01).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a new provider kind added once in core, plus a small extension.
- Reviewed root-cause classification: the overlay-only assumptions in the role, FoundNodes, the connector, the verifier and the peer store.
- Reviewed refactor decision: `No Refactor Needed`. The routed branches sit beside the overlay paths.
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: one fix outside the listed owners. `NetworkAdmission` coalesced a change raised during an in-flight refresh, so the switch's hold release was lost. It is a bug in an owner the design names (admission), fixed there, with its own test.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. Contract v2 uses the contract's own version mechanism; v1 extensions are unchanged.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`. Routed types (`RoutedStatus`, `VpnOverview`, `HostVpn`) are separate from the overlay `status` shape.
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source files stayed within the size guardrails: `Yes`. The largest are `peer-client.ts` (487 effective lines, +1), `extension-manager.ts` (471, +25) and `PrivateNetworkCard.vue` (435, +81). No delta exceeds 220 changed lines (largest: `private-network-role.ts`, 157).
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence:
  - `peers.json` accepts a provider without a machine; existing rows read unchanged (`peer-directory.test.ts`).
  - `choice.json` is new and owned by the extension.
  - `PRIVATE_NETWORK_VISIBLE` is reused.
- Migration implementation: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- **No new dependencies.** The route readers use the OS tools the design names (`netstat`, `/proc/net/route`, PowerShell `Get-NetRoute`).
- **The extension uses Node built-ins only**, and downloads and runs nothing.
- **Test environment.** Tests ran under `env -i` with a temporary `HOME`. No server was started against `~/.autobyteus`; no Docker; no real VPN.

## Checks Run

Evidence folder: `tickets/in-progress/autobyteus-736-own-vpn/evidence/implementation/`. The checks ran on AutoByteus `9c6631a471` (code) and `9d163b59b6` (test-only fixes), and on extensions `5638867`. Environment: macOS 26.5.2, Node 22.23.1, `env -i`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `node ./scripts/typecheck.mjs` (server) | `9c6631a471` | macOS, Node 22, `env -i` | server `src` and tests | all | Pass | `IMP-01-server-typecheck.log` | "production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)" |
| IMP-02 | `pnpm typecheck` (web) | `9c6631a471` | same | web, Electron, cross-package tests | all | Fail (superseded by IMP-10) | `IMP-02-web-typecheck.log` | "OwnVpn.spec.ts(117,58): error TS2554": a test-only mock; fixed in `9d163b59b6` |
| IMP-03 | `vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal --exclude "**/*.integration.test.ts" --maxWorkers=2` (the whole `test:unit`) | `9c6631a471` | same | the whole server unit suite | REQ-001…008, C-1…C-6 | Fail, 1 of 10099 (superseded by IMP-11) | `IMP-03-server-unit.excerpt.txt`, `IMP-03-server-unit.log.gz` | "Tests  1 failed \| 10089 passed \| 9 skipped (10099)"; the one failure: `node-access-boundaries` wants NAS-64…67 named in a test (the new doc rows) |
| IMP-04 | `node ./scripts/integration-test-prerequisites.mjs prepare` | `9c6631a471` | same | the integration build outputs | — | Pass | `IMP-04-server-integration-prepare.log` | "# exit: 0" |
| IMP-05 | `vitest run tests/integration .integration.test.ts --maxWorkers=2` (the whole `test:integration`) | `9c6631a471` | same | the whole server integration suite | preserved behavior | Pass | `IMP-05-server-integration.excerpt.txt`, `IMP-05-server-integration.log.gz` | "Tests  570 passed \| 72 skipped (642)" |
| IMP-06 | `NUXT_TEST=true vitest run --maxWorkers=2` (the whole `test:nuxt`) | `9c6631a471` | same | the whole web unit/component suite | UIS-001…007 | Fail, 1 of 6828 (superseded by IMP-12) | `IMP-06-web-nuxt.excerpt.txt`, `IMP-06-web-nuxt.log.gz` | "Tests  1 failed \| 6824 passed \| 3 skipped (6828)"; the failure: the phone demo's operation list lacked the four new VPN operations |
| IMP-07 | `node tests/e2e/nodes-sections-layout-probe.mjs --output-dir=…/IMP-07-nodes-layout-probe` | `9c6631a471` | same, Nuxt dev + headless Chrome, fixture page | Manage Nodes parts incl. Your VPN modes and the switch dialog | UIS-002, 004, 005; VIS-005, 007, 019, 024, 026, 040, 043 | Pass | `IMP-07-nodes-layout-probe.log`, `IMP-07-nodes-layout-probe/result.json`, 25 screenshots (VPN states, dialog both ways) | `result.json` "result": "Pass", 60 of 60 cases; screenshot `UIS-005-800-default-en-switch-to-private-network-own-vpn.png` shows two VPN radios |
| IMP-08 | `node --test "tests/*.test.mjs"` (extensions `npm test`) | extensions `5638867` | macOS, Node 22, `env -i` | `private-network-own-vpn` server part and page, packing, catalog checks | C-1, C-2, UIS-003, REQ-002, DEC-736-01 | Pass | `IMP-08-extensions-npm-test.log` | "# tests 36", "# pass 36" |
| IMP-09 | `guard-web-boundary`, `guard-localization-boundary`, `audit-localization-literals` | `9c6631a471` | same | web boundaries, localization | UIS texts | Pass | `IMP-09-web-guards.log` | "Passed with zero unresolved findings." |
| IMP-10 | `pnpm typecheck` (web) | `9d163b59b6` | same | as IMP-02 | all | Pass | `IMP-10-web-typecheck.log` | "production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)" |
| IMP-11 | `vitest run` the architecture boundary test and the five server test files whose names changed | `9d163b59b6` | same | IMP-03's failure and the renamed tests | NAS-64…67 | Pass | `IMP-11-server-unit-rerun.log` | "Tests  62 passed (62)" |
| IMP-12 | `NUXT_TEST=true vitest run scripts/__tests__/mobileBuildChecks.spec.ts components/settings/nodes/__tests__/OwnVpn.spec.ts` | `9d163b59b6` | same | IMP-06's failure; the new VIS-039 case | UIS-005, VIS-039, VIS-043 | Pass | `IMP-12-web-nuxt-rerun.log` | "Tests  17 passed (17)" |

| IMP-13 | `node ./scripts/typecheck.mjs` (server) | `49c597235b` | same | server `src` and tests after CR-001 | all | Pass | `IMP-13-server-typecheck.log` | "production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)" |
| IMP-14 | `vitest run tests/unit/remote-access tests/unit/node-access tests/unit/private-network tests/architecture/node-access-boundaries.test.ts --maxWorkers=2` | `49c597235b` | same | every test that reaches `describeVpns` / `readHostVpns`; admission; the role, switch and resolver | REQ-001, REQ-002, DEC-736-03, NAS-64…67 | Pass | `IMP-14-server-unit-vpn-consumers.log` | "Tests  286 passed (286)"; includes "CR-001 NAS-66 a LAN inside the VPN's own network is never accepted, also when the routes cannot be read" |
| IMP-15 | `node --test "tests/*.test.mjs"` (extensions) | extensions `ad34684` | same | the Your VPN part incl. concurrent status reads | C-2, UIS-003 | Pass | `IMP-15-extensions-npm-test.log` | "# tests 37", "# pass 37" |

`9d163b59b6` changes tests and the demo's operation list only (no source). Everything else IMP-03 and IMP-06 ran stands on `9c6631a471`; IMP-11 and IMP-12 rerun what the change reaches. `49c597235b` (CR-001) changes `vpn-facts.ts` and its test only; IMP-13 and IMP-14 rerun what reaches it (no web code reads it). Each new IR-002 test was first run against the unfixed source, and failed there.

- Base merged this round: `No`
- Not run, and why:
  - real WireGuard / OpenVPN networks, the macOS runner and Windows: API/E2E (design Verification Intent);
  - the whole server E2E suite: API/E2E (TESTING.md);
  - the phone probe `test:e2e:mobile-shell`: API/E2E, and the change touches no phone-bundle code;
  - `test:electron`: nothing under `autobyteus-web/electron/` changed;
  - codegen was not rerun on the final commit; `generated/graphql.ts` was regenerated after the last schema change, and the web typecheck (IMP-02) reads it.

## Frontend Rendered-Result Check (When Applicable)

- **Affected surfaces / journeys:**
  - Nodes: This node's Private network part (UIS-002), Found on your VPN (UIS-004), Paired rows (UIS-006), Create access code (UIS-007);
  - the provider switch dialog (UIS-005);
  - the Extensions card (UIS-001);
  - Your VPN's own page (UIS-003).
- **Approved references:** the UI/UX spec own-vpn-736 (VIS-005, 007, 009, 019, 024, 026, 040, 043 compared directly); the design repository's texts.
- **Existing design system reviewed:**
  - Manage Nodes' cards, the private-network card and Found on your local network (the found row layout);
  - the Remove dialog style (the switch dialog);
  - the Tailscale page (the extension page).
- **Surface used:** the Nodes layout browser probe (TESTING.md "Browser probes"): a fixture page with the real components in the app's layout, stores seeded, server calls stubbed, Nuxt dev and headless Chrome.
- **States, layouts and viewports inspected:**
  - modes `vpnOffer`, `vpnSeveral`, `vpnChanged`, `vpnOff`, `noVpn`, `vpnInUse` (with Found on your VPN), beside the four Tailscale modes;
  - the switch dialog to Your VPN (two VPNs to choose from) and back to Tailscale;
  - at 800 px (Default and Extra large, en and zh-CN) and 1440 px (Default, en).
  - Rules: no sideways scrolling, no 40+ character text squeezed below 40% of its card, parts stacked at 800 and side by side at 1440, the dialog inside the window, Cancel closes it.
- **Issues found and corrected:**
  - the final runs found three test-side gaps, fixed in `9d163b59b6`: a spec mock type (IMP-02), the NAS-64…67 names the architecture test requires (IMP-03), and the demo's operation list (IMP-06);
  - the probe's first run counted the dialog's fieldset as a VPN choice (a probe selector bug, fixed); the UI itself needed no change;
  - the extension page drew an empty "This computer on your VPN" block while the VPN app was off with no recorded facts: fixed by keeping `last` and hiding the block without facts;
  - the page did not follow the VPN app (the spec says it shows a VPN "as soon as it is connected"): it now asks every 3 s while shown.
- **Remaining limitations:**
  - the extension page was checked in a script harness (`node:vm`, the real page script against the real server part), not rendered in the app's frame;
  - the window-loses-the-node line (VIS-039, VIS-043) needs a remote window, which the probe's embedded fixture window is not; `OwnVpn.spec.ts` covers it (Tailscale address, VPN range, a LAN address with no warning; IMP-12);
  - the Extensions card states are covered by `ExtensionCard.spec.ts`, not rendered.

## Downstream Coverage Hints / Suggested Scenarios

- The design's Verification Intent in full:
  - real WireGuard and OpenVPN containers (`probes/wg736-probe.sh`, `ovpn736-probe.sh`) running the **built** server with the extension installed from a test-signed catalog (`AUTOBYTEUS_EXTENSIONS_CATALOG_URL`, `…_PUBLIC_KEY`) or a package dropped in the extensions folder;
  - Use → admitted without a restart; visible / found; pair (provider recorded in `peers.json`); control with an access code carrying the VPN address; VPN down/up → used again; a different range → offered, not used; a full tunnel → a LAN address refused.
- A switch from a stand-in overlay provider to Your VPN, with a client watching over the old network through the hold, and the never-joining overlay rollback (the unit test uses `readyTimeoutMs: 150`; a real run waits 60 s).
- REQ-008: remove Your VPN while it is on and visible → visibility off, the VPN client refused.
- The macOS runner: `probe-736-macos-vpn.yml` for the route reader on a real `utun`.
- Windows: `Get-NetRoute` with WireGuard for Windows, or an evidence decision.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of the above. These checks are implementation-scoped only.
