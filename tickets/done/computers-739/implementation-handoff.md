# Implementation Handoff: Computers (autobyteus-739)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-739`, branch `codex/computers-739`, base
`origin/personal` `7bba46634d`, merged with `origin/personal` `74c8df2408` in `3a662cec26` (IR-002); the NAS renumbering
`1884520f82` (IR-003). Implementation
commit `e180c02607`; the panel probe's CP-06 case `cb0b5db523`; the ticket folder and evidence in `0912e2f186`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High, so independent architecture review was
  selected; ARCH-REV-002 `Pass` on SR-009. The implementation's handoff rule for Large / High is the code reviewer.
- Requirements doc: [requirements-doc.md](requirements-doc.md)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-009 current)
- Design spec: [design-spec.md](design-spec.md)
- Supplemental task artifacts: [data-contract.md](data-contract.md), [rename-inventory.md](rename-inventory.md),
  [probes/](probes/), [follow-ups.md](follow-ups.md)
- Design review report: [design-review-report.md](design-review-report.md) (ARCH-REV-002)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report: IR-002: the delivery engineer's `Local Fix` (DR-001, [release-deployment-report.md](release-deployment-report.md),
  [delivery-revision-record.md](delivery-revision-record.md)): merge conflicts with `origin/personal`

## Current Implementation Summary

- Implementation cycle: `Rework` (IR-003: CRR-003 CR-001; IR-002 the base merge; IR-001 the initial implementation)
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: SR-009
- Related architecture-review revision IDs: ARCH-REV-002 (ARCH-REV-001's AR-001 to AR-004 as resolved in SR-009)
- Related code-review revision IDs: CRR-001 (Pass; C-01's handoff sentence corrected), CRR-002 (Pass), CRR-003 (Fail: CR-001)
- Related API/E2E revision IDs: API-REV-001 (Pass)
- Related delivery revision IDs: DR-001 (Blocked: merge conflicts)
- Triggering finding IDs: CRR-003 CR-001 (duplicate NAS-64/NAS-65 after the merge); before it DR-001's two conflicts

What is built (design Change Sequence steps 1–10; step 11 is the founder's release gate, DEC-008):

1. **browser-docker** (`/Users/normy/autobyteus_org/browser_docker-worktrees/chromium-no-sandbox-switch`, branch
   `codex/chromium-no-sandbox-switch`, commit `186fbd6`): `CHROMIUM_NO_SANDBOX=1` replaces
   `AUTOBYTEUS_NODE_PROFILE=mobile-safe` in `start-chrome.sh`, with tests, README and VERSION 1.5.0. Default and zh
   images built locally (`autobyteus-local/chrome-vnc:739-default`, `:739-zh`); **not published** (founder's word).
2. **Server rename**: `src/sandboxes` → `src/computers`, `agent-tools/sandboxes` → `agent-tools/computers`; tools
   `create_computer`, `run_in_computer`, `destroy_computer` (native and MCP, one manifest); `COMPUTER_*` codes;
   records at `<appDataDir>/computers/computers.json`; labels `autobyteus.computer`, `autobyteus.computer.host`;
   containers `autobyteus-<computerId>`; journal converters.
3. **The manager's two kinds** (`ComputerManager`): a plain computer from the pinned base image (no AutoByteus, no
   pairing, no credential) and a computer with AutoByteus (as 581's sandbox node, now with a published screen port);
   `ComputerReadiness` (CDP inside the computer, both kinds); `run_in_computer` under `timeout` in the workspace with
   the client's backstop and `timedOut`; idle removal 30 minutes after `lastUsedAt`; `sweepAtStart`; `listForRun`,
   `desktopTarget`, `noteControlInput`, `notePeerActivity`.
4. **Desktop streams**: `src/desktop-streams/` (the stream, one `DesktopViewers` registry for both routes, the input
   filter, the query) behind the unchanged `/ws/node-desktop` and the new `/ws/computer-desktop`; `GET
   /rest/computers?runId=`; the DS-009 hook in the remote routes' child scope (a request from a computer's node is use).
5. **Peers and settings**: the peer mark `computer: true`, `PeerNodeGql.computer`, the setting
   `AUTOBYTEUS_COMPUTER_NODE_IMAGE`, the node-route permissions NAS-68/NAS-69.
6. **The sealed migration** `20261207_sandboxes_to_computers` (items: containers, records, peers, folders, setting).
7. **Web**: `desktopStreamClient`, `DesktopTile` (shared by node desktop and computers), `ComputersPanel`,
   `useRunComputers`, `useComputerFocus`, the tab renamed Computers (DEC-009), Open computer on the
   `create_computer` card, the phone ⋮ label, en and zh-CN messages, the peer chip, generated GraphQL.
8. **Docs and search**: module docs, GLOSSARY, TESTING, Electron comments; the classified search (IMP-14).
9. **Live validation**: see Checks Run.
10. **Skills PR**: https://github.com/AutoByteus/autobyteus-skills/pull/12 (`codex/autobyteus-computers` → `main`,
    commit `a06a1eb`): `autobyteus-sandboxes` → `autobyteus-computers`, SKILL.md rewritten, README entry. Not merged.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: design-spec.md, classification section; ARCH-REV-002.
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the change crosses stored data (a sealed migration that
  removes containers and peers), a security boundary (what a plain computer holds; screens on loopback through the
  node's gate), a new WebSocket route and REST route under the node's permissions, and ~218 files in two packages
  plus two other repositories. Nothing found lowers that.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. The deviations below are local choices inside the design's
  boundaries; each is listed so the reviewer can judge it.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 / DS-001–003 | Three computer tools, `COMPUTER_*`, old names unknown | `src/agent-tools/computers/computer-{tool-contract,tool-manifest,native-tools}.ts`, `agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts`, `startup/agent-tool-loader.ts`, `computers/computer-refusal.ts` | Unit (contract, manifest, adapter); old names absent (IMP-14) |
| BEH-002 / DS-001 | `create_computer({})`: plain container from the pinned base, ready on CDP | `computers/computer-manager.ts` (`create`, plain kind), `computer-images.ts` (base from `docker/system-level.json`), `computer-docker.ts` (`CHROMIUM_NO_SANDBOX=1`, 127.0.0.1→5900, limits, mounts) | PLC-01 live: ready 3.2 s, no AutoByteus process, no credential-like env, only 5900 on loopback |
| BEH-003 / DS-001 | `create_computer({autobyteus})`: as 581, plus a published screen port | `computer-manager.ts` (node kind), `computer-pairing.ts`, `computer-docker.ts` (→5900 and →8000) | CMP-01..05 live (IMP-09) |
| BEH-004 / DS-001 | Ready gate: CDP inside, both kinds | `computers/computer-readiness.ts`; for the node kind after pairing and package import | PLC-01, CMP-01 |
| BEH-005 / DS-002 | `timeout` inside, client backstop, `timedOut` | `computer-docker.ts` (`exec` with `timeout <n>` in `/home/autobyteus/workspace`), `computer-manager.ts` (`run`) | PLC-02 live: `timedOut: true`, `exitCode: null`, the `sleep 30` gone, a `nohup sleep 600` kept |
| BEH-006 / DS-004 | Computers tab: tiles per computer of the viewed run; Open computer | web `components/workspace/tools/{ComputersPanel,DesktopTile}.vue`, `composables/{useRunComputers,useComputerFocus,useDesktopConnection,useRightSideTabs}.ts`, `utils/{desktopStreamClient,computerToolResult,toolCardPresentation}.ts`, `components/conversation/ToolCallIndicator.vue` | Web unit specs (IMP-06); rendered probe CP-01..06 (IMP-11) |
| BEH-006 / DS-005 | `/ws/computer-desktop`: screen and input through the shared pipe; Control input is use | server `api/websocket/computer-desktop.ts`, `desktop-streams/{desktop-stream,desktop-viewers,rfb-viewer-input-filter,desktop-stream-query}.ts`, `api/websocket/node-desktop.ts` (now on the shared pipe), `api/rest/computers.ts`, `api/security/node-route-permissions.ts` | Unit (route, filter, viewers, permissions NAS-68/69); PLC-03 (`noteControlInput` keeps it) |
| BEH-009 / DS-008 | `CHROMIUM_NO_SANDBOX=1`; `mobile-safe` gone; pin | browser-docker `186fbd6`; the pin in `docker/system-level.json` waits for publishing (step 11) | IMP-12 (both variants, with and without the switch); IMP-13 (node image on the new base) |
| BEH-010 / DS-003, DS-006 | Destroy, idle removal, start sweep | `computer-manager.ts` (`destroy` → one `remove` path; `removeIdle` timer; `sweepAtStart`), `computer-records-store.ts`, `remote-collaboration/settings/peer-directory.ts` (unpair) | PLC-03/04, CMP-04, CMP-07; unit with an injected clock |
| BEH-010 / DS-009 | A delegated run on a computer's node keeps it | `api/rest/remote.ts` (preHandler in the remote routes' child scope only) → `ComputerManager.notePeerActivity` (throttled 1/min) | Unit; CMP-06 live (`lastUsedAt` advances with no `run_in_computer`) |
| BEH-010 / DS-007 | Sealed upgrade from sandboxes | `app-data-migrations/migrations/sandboxes-to-computers/{sandboxes-to-computers-migration,released-sandbox-containers}.ts`, `frozen/{released-sandbox-data,released-node-identity}.ts`, registry line | Migration unit tests with fixtures; MIG-01 live on a built server (IMP-10) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. The phone shows no computer tiles
  (FU-739-05) and zh plain computers are deferred (FU-739-04), as designed.

## Key Files Or Areas

Server (`autobyteus-server-ts/src/`):

- `computers/`: `computer-manager.ts` (the governor of both kinds), `computer-docker.ts`, `computer-readiness.ts`,
  `computer-images.ts`, `computer-records-store.ts`, `computer-pairing.ts`, `computer-folders.ts`,
  `computer-platform.ts`, `computer-process-binding.ts`, `computer-refusal.ts`, `computer-settings.ts`
- `agent-tools/computers/*`, `agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts`,
  `agent-work-journal/rendering/platform/computer-tool-converters.ts`
- `desktop-streams/*` (moved from `node-desktop/`), `node-desktop/node-desktop-availability.ts`
- `api/websocket/{computer-desktop,node-desktop,index}.ts`, `api/rest/{computers,remote,index}.ts`,
  `api/security/node-route-permissions.ts`
- `app-data-migrations/migrations/sandboxes-to-computers/*`, `app-data-migration-registry.ts`
- `compositions/{computer-composition,build-studio-server}.ts`
- `remote-collaboration/{domain/peer-node,pairing/peer-pairing,settings/peer-directory,settings/peer-store}.ts`,
  `api/graphql/types/remote-collaboration-settings.ts`, `services/server-settings-service.ts`,
  `credential-proxy/{credential-proxy-host,provider-relays/provider-relay-refusals}.ts`

Web (`autobyteus-web/`): `components/workspace/tools/{ComputersPanel,DesktopTile}.vue` (`VncViewer.vue` and
`NodeDesktopTile.vue` gone), `composables/{useRunComputers,useComputerFocus,useDesktopConnection,useVncSession,useRightSideTabs}.ts`,
`utils/{desktopStreamClient,computerToolResult,toolCardPresentation}.ts` (`nodeDesktopClient.ts` gone),
`components/layout/{RightSideTabs,RightSidebarStrip}.vue`, `components/mobile/runScreen/MobileRunMenu.vue`,
`components/settings/nodes/NodeRow.vue`, `localization/messages/{en,zh-CN}/*`, `generated/graphql.ts`.

Tests added: server `tests/unit/computers/*`, `tests/unit/desktop-streams/*`, `tests/unit/api/websocket/computer-desktop.test.ts`,
`tests/app-data-migrations/sandboxes-to-computers/*`, `tests/e2e/computers/{computer-live,plain-computer-live,sandboxes-migration-live}.e2e.test.ts`;
web specs beside each changed unit, `tests/e2e/computers-panel-probe.mjs` with `tests/e2e/fixtures/computers-panel.page.vue`.

## Important Assumptions

- The plain image is the base image pinned in `docker/system-level.json`, read in place (one source). Until the
  founder publishes the new base and the pin moves (step 11), the pinned base reads only `mobile-safe` and ignores
  `CHROMIUM_NO_SANDBOX`, so a computer on the **current** pin would start Chromium with its own sandbox, which a
  container without `SYS_ADMIN` cannot give it (not run on the old base here). Every live check therefore ran on the
  locally built `autobyteus-local/chrome-vnc:739-default`. The release must
  publish the base, pin it, and rebuild the server image on it before shipping (design DS-008, release order).
- The live tests pass the image explicitly (`PLAIN_COMPUTER_LIVE_E2E_IMAGE`, `COMPUTER_LIVE_E2E_IMAGE`); the server
  image used for the node kind is `autobyteus-local/autobyteus-server:739`, built from `Dockerfile.monorepo` at this
  commit with its runtime stage `FROM autobyteus-local/chrome-vnc:739-default` (one changed line, in
  `/tmp/cmp739/Dockerfile.local-base`, not committed). These three local images are kept on this Mac for API/E2E's
  reruns: `autobyteus-local/chrome-vnc:739-default` (c4fa37e080ba), `:739-zh` (5804cfa7d707) and
  `autobyteus-local/autobyteus-server:739` (3da7b7626151); remove them when validation is done. No test container
  is left.

## Known Risks

- **A delegated run silent for 30 minutes is treated as idle** (accepted in review). DS-009 counts requests from the
  computer's node; a run that makes none for 30 minutes (no model call) is removed.
- **`docker` on the packaged app's PATH.** The packaged macOS server takes the login shell's PATH
  (`macOSServerManager.ts:33-37` → `serverRuntimeEnv.ts:96`); on this Mac the login shell finds
  `/usr/local/bin/docker` → Docker.app (IMP-15). A packaged-app run was not done (see "Not run").
- **`computer-manager.ts`** is 446 effective lines (≤ 500), but its diff shows > 220 lines because git does not pair
  it with the deleted `sandbox-manager.ts`. It is one owner for both kinds by design; readiness, the records store,
  images and the Docker CLI are already in their own files.
- **Release order**: browser-docker first, then the pin, then the server image, then the product release with the
  skills PR. Shipping the product before the base would break plain computers (see Assumptions).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`
- Reviewed root-cause classification: `Boundary Or Ownership Issue` (the desktop pipe) and `Legacy Or
  Compatibility Pressure` (the stored names)
- Reviewed refactor decision: `Refactor Needed Now` (the desktop pipe generalization and the full rename)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `desktop-streams/` holds the stream, the one viewer registry and the input filter; both routes
  give their target and close reasons; node-only availability stays in `node-desktop/`. Readiness and the
  time-limited command are their own owners; the manager stays the governor. The rename is complete (IMP-14).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (old tool names, codes, setting key, labels, records path
  and the `sandbox` peer field are gone; only the sealed migration knows them).
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (`VncViewer.vue`, `nodeDesktopClient.ts`,
  `node-desktop-viewers.ts`, `sandbox-*` files; the unused `includeVnc` option)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (the record's `node` is `null` or the node block; one `DesktopTile` with a
  target, not a mostly-optional base)
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`
  (`build-studio-server.ts` kept at 500 effective lines by folding the new argument into existing lines;
  `computer-manager.ts` assessed above)
- Notes: the deviations from the design's letter are listed under Environment Or Dependency Notes.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Migration Required` (DEC-004 A)
- Design-spec decision reference: design-spec.md "Persisted Data / State Transition Decision" and "Migration Plan";
  data-contract §3.4
- Implementation follows the approved decision without an unapproved migration or version-specific runtime
  fallback: `Yes`
- Direct-use evidence or discard/rebuild result: N/A
- Migration implementation and focused checks: `src/app-data-migrations/migrations/sandboxes-to-computers/`;
  `STARTUP_ONLY`, `holdsBackCapabilities: []`, prerequisite `20261206_peer_private_network_provider`; items in order
  containers, records, peers, folders, setting, each `MIGRATED`/`SKIPPED`/`FAILED` with "Will retry at the next
  start:" or "Needs a manual fix:"; the boundary test keeps it free of application imports. Unit tests with fixtures
  (every item's outcomes, Docker absent/not answering, unreadable files, a second start); MIG-01 live on the built
  server with a real stale container (IMP-10).
- Deviation from the reviewed transition decision: two, both inside the design's intent:
  1. The migration ID is **not** appended to `released-migration-order.json`: that file is written by each release
     (`tests/release/record-released-migration-order.test.ts`, RELEASE.md:359), so the release appends it.
  2. The node identity is read from a frozen reader of `remote-access/node-identity.json`
     (`frozen/released-node-identity.ts`); the design named a shared `frozen/released-node-identity-file.ts`, which
     did not exist. The released sandbox shapes are in `frozen/released-sandbox-data.ts` (the design said
     `released-sandbox-records.ts`; it also classifies the peer rows, so the name is wider).
  The `containers` item also runs when `sandboxes/sbx_*` folders exist (not only the records file or a peer mark),
  so a node whose records file was lost still has its containers found.

## Environment Or Dependency Notes

Decisions made during implementation, for the reviewer to judge:

- **Idle sweep guard**: the sweep reads the records once and skips computers that are not `ready` (a `starting` or
  `removing` computer is never swept). It does not re-read `lastUsedAt` before it removes (CRR-001 C-01: no
  mechanism needed; a running command's `lastUsedAt` is never 30 minutes old).
- **Forced `lastUsedAt` write** at the end of each `run_in_computer` (outside the once-a-minute throttle), so a long
  command does not leave a stale time behind it.
- **Readiness after pairing** for the node kind: CDP is checked after pairing and the package import, so `ready`
  means everything the result promises.
- **The input filter** passes RFB client message types 4 (key), 5 (pointer) and 255 (QEMU extended key) as input
  for "use"; View drops them as before.
- **The remote-run note stays in `RightSideTabs`** (the design placed it in the panel); it belongs to the run, not
  to one tab.
- **The panel asks again on any stream end** that is 4404 or a disconnect, not only 4404, so a computer removed
  while its stream reconnects is caught.
- **A starting computer is shown as a card**, not a tile (no screen yet).
- **The phone ⋮ label** is renamed Computers (it opens the same view, which still shows the node desktop only).
- **`includeVnc`** (an unused option of the old tile) was removed.
- **Tile header**: the title wraps and the controls go below it when the panel is narrow (found in the rendered
  probe; IMP-11).
- **CMP-06** checks that `lastUsedAt` advances during delegated work with no `run_in_computer`; the built host
  cannot inject a short idle time, so the removal itself is proven in-process by PLC-03.
- **CMP-07/08** run one computer at a time (the test-owned-host rule); the limit of four is unit-tested.
- The local server image differs from the release build only in its base line (see Assumptions).

## Checks Run

Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-739/tickets/in-progress/computers-739/evidence/`.
Environment for all: macOS 26 (Darwin 25.5), Apple silicon (arm64), Node 22, pnpm, Docker Desktop (context and
builder unchanged; builds used `--builder desktop-linux`).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | e180c02607 | as above | server src and tests | all | Pass | `IMP-01-server-typecheck-final.log` (`-before-fix.log`: the one new test error, fixed) | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)` |
| IMP-02 | `pnpm -C autobyteus-server-ts test:unit` | e180c02607 (two test fixes after the full run; the 4 affected files rerun) | as above | server unit, architecture and migration tests | BEH-001..010, AC-001, AC-004, AC-010 | Pass | `IMP-02-server-unit.log` | full run: 2 failures (NAS-64/65, now NAS-68/69 (IR-003), not named; untracked new files), both fixed; rerun `Tests 23 passed (23)` |
| IMP-03 | `pnpm -C autobyteus-web typecheck` | e180c02607 | as above | web | BEH-006 | Pass | `IMP-03-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-04 | `pnpm -C autobyteus-web guard:localization-boundary`; `audit:localization-literals` | e180c02607 | as above | web messages | BEH-006 | Pass | `IMP-04-web-localization.log` | `[guard:localization-boundary] Passed.`; `AUDIT EXIT 0` |
| IMP-05 | `pnpm -C autobyteus-web test:nuxt`; `test:electron` | before e180c02607 (see IMP-06) | as above | the whole web package | BEH-006 | Pass after reruns | `IMP-05-web-full-suites.log` | nuxt 6828 passed; failures were edited specs and the font audit path, fixed and rerun; Electron 581 passed plus one timing flake that passes alone |
| IMP-06 | `npx vitest run` on the 28 web spec files the commit adds or changes | e180c02607 | as above | web units of the change | BEH-006, AC-006 | Pass | `IMP-06-web-changed-specs.log` | `Tests 349 passed (349)` |
| IMP-07 | `pnpm -C autobyteus-server-ts build` | e180c02607 | as above | server build and bootstrap smoke | — | Pass | `IMP-07-server-build.log` | `Built-in agents bootstrap smoke check passed.` |
| IMP-08 | `RUN_COMPUTER_LIVE_E2E=1 PLAIN_COMPUTER_LIVE_E2E_IMAGE=autobyteus-local/chrome-vnc:739-default pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/plain-computer-live.e2e.test.ts` | e180c02607 | real Docker, one computer | `ComputerManager` (plain), `ComputerDocker`, `ComputerReadiness`, `ComputerRecordsStore` | BEH-002, BEH-004, BEH-005, BEH-010; AC-002, AC-004, AC-005; QR-001, QR-003, QR-004 | Pass | `IMP-08-plain-computer-live.log`, `plain-computer-live/PLC-0*.json` | `Tests 4 passed (4)`; PLC-01 `readyMs` 3.2 s |
| IMP-09 | `env -i PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_IMAGE=autobyteus-local/autobyteus-server:739 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-live.e2e.test.ts` | e180c02607 | built host, real Docker, test vault, one computer at a time | the node kind end to end: tools, pairing, relay, delegation, DS-009, destroy, start sweep, shared-folder guard | BEH-003, BEH-010; AC-003, AC-004; QR-002 | Pass except one provider refusal (see Look For) | `IMP-09-computer-live.log`, `computer-live/CMP-*.json` | full run `Tests 1 failed \| 7 passed (8)`: CMP-02..08 pass; CMP-01 stopped at its Codex turn with OpenAI's `401 ... Your API key has expired` through the relay (the vault's OpenAI key; the relay passed the call and the answer). Rerun of CMP-01 without the Codex turn (a temporary copy, deleted; diff in the log): `Tests 1 passed`, ready 8.9 s, relayed `anthropic/apiKey/200` and `xai/apiKey/200`, host direct turns with no relay line |
| IMP-10 | `RUN_COMPUTER_LIVE_E2E=1 SANDBOXES_MIGRATION_LIVE_E2E_IMAGE=autobyteus-local/chrome-vnc:739-default pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/sandboxes-migration-live.e2e.test.ts` | e180c02607 | built server started twice on seeded 581-era data; one stale container | the migration through the real runner | BEH-010 / DS-007; AC-010 | Pass | `IMP-10-migration-live.log`, `migration-live/MIG-01.json` | container and volume gone; peers `["lan-peer"]`; folders moved; key renamed; second start unchanged |
| IMP-11 | `node autobyteus-web/tests/e2e/computers-panel-probe.mjs --image=autobyteus-local/chrome-vnc:739-default --output-dir=<evidence>/computers-panel-probe` | cb0b5db523 (product code as at e180c02607) | Nuxt dev server, Playwright Chromium, one real computer behind a node stub | `ComputersPanel`, `DesktopTile`, `useRunComputers`, `useComputerFocus`, the tool card, the desktop client and noVNC | BEH-006; AC-006 | Pass | `IMP-11-computers-panel-probe.log`, `computers-panel-probe/` | `result: Pass`, CP-01..06 `ok` |
| IMP-12 | browser-docker `tests/validate-source-contract.sh`; `validate-image.sh` default and zh; `validate-running-container.sh` default and zh, with `CHROMIUM_NO_SANDBOX=1` and without it (`SYS_ADMIN`, `seccomp=unconfined`) | browser-docker 186fbd6 | Docker, containers `cmp739-bd-<variant>-<mode>`, removed | `start-chrome.sh` switch, images | BEH-009; AC-009 | Pass | `IMP-12-browser-docker-*.log` | each log's last line `PASS` |
| IMP-13 | the server image on the new base run as the Docker launcher runs a node (`--cap-add SYS_ADMIN --security-opt seccomp=unconfined`) | e180c02607 | Docker, container `cmp739-ac009-node`, removed | `Dockerfile.monorepo` on the new base | BEH-009; AC-009 | Pass | `IMP-13-docker-node-regression.log` | `server /rest/health: 200`; `chromium processes with --no-sandbox: 0`; a renderer `Seccomp: 2`; `CHROMIUM_NO_SANDBOX` not in the env; `removed: cmp739-ac009-node` |
| IMP-14 | `python3 evidence/IMP-14-classify-sandbox-hits.py <worktree>` (`git grep -il sandbox` outside tickets, classified by meaning) | e180c02607 | Python 3 | the whole repository | BEH-001; AC-001; AC-009 (`mobile-safe`) | Pass | `IMP-14-rename-search.log`, `../rename-search-classified.txt`, `../rename-inventory.md` | `TOTAL: 230 files; unclassified (??): 0`; `git grep -i mobile-safe` outside ticket documents: none |
| IMP-15 | `zsh -lc 'command -v docker'`; the code path that gives the packaged server the login shell's PATH | e180c02607 | this Mac | `macOSServerManager.ts`, `serverRuntimeEnv.ts`, `ComputerDocker` | residual risk | Pass (code + shell only) | `IMP-15-docker-on-path.log` | `/usr/local/bin/docker` → Docker.app |

- Base merged this round: IR-002, `origin/personal` `74c8df2408` (stable 1.5.15, autobyteus-756; Your VPN,
  autobyteus-736) merged in `3a662cec26`; validated before it: code `cb0b5db523`. Rerun plan (DR-001, as
  the shared reusing-test-results rule describes):

  | Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | IMP-16 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-web codegen:check` | 3a662cec26 | as above | both packages; the generated GraphQL against the merged schema | all | Pass | `IMP-16-merge-typechecks.log` | server and web `production errors: 0` at baseline; `CODEGEN CHECK EXIT 0` |
  | IMP-17 | the meeting-point tests: server `tests/unit/remote-collaboration/{peer-pairing,peer-directory,peer-connector,private-network-reachability}.test.ts`, `tests/integration/credential-proxy`, `tests/unit/computers`, `tests/unit/api/rest`, `tests/architecture`; web `NodeRow.spec.ts` | 3a662cec26 | as above | pairing (736's routed provider with 739's `computer` field), the relay, the peer chip, the computers | BEH-003, BEH-010 | Pass | `IMP-17-merge-meeting-point-tests.log` | server `Test Files 50 passed (50)`, `Tests 344 passed (344)`; web `Tests 25 passed (25)` |
  | IMP-18 | the rename search (IMP-14's script) on the merged tree | 3a662cec26 | Python 3 | the whole repository | AC-001 | Pass | `IMP-18-merge-rename-search.log` | `TOTAL: 230 files; unclassified: 0` (the merge brought no concept name; release notes are released history) |

  The behavior meeting point: pairing a computer with AutoByteus now also asks `routedProviderFor(address)`. The
  computer's address is `http://127.0.0.1:<port>`; a VPN's accepted ranges are only ever inside 10/8, 172.16/12 and
  192.168/16 (`remote-access/services/vpn-facts.ts`, `ipv4-networks.ts:43`), so the computer's peer record keeps
  `provider: null` (confirmed in code; the live CMP runs are not rerun).

  IR-003 (CRR-003 CR-001; test and contract text only, no product code):

  | Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | IMP-19 | `npx vitest run tests/architecture/node-access-boundaries.test.ts tests/unit/node-access/node-route-permissions.test.ts`; negative check: the duplicate put back briefly | 1884520f82 | as above | the contract table's IDs (739's rows now NAS-68/NAS-69); the new duplicate-ID assertion | NAS-68, NAS-69 | Pass | `IMP-19-nas-ids.log` | `Tests 13 passed (13)`; with the duplicate: `scenario IDs defined twice in the contract: expected [ 'NAS-64' ]` |

  Everything else stands: IMP-01..15 on
  `e180c02607`/`cb0b5db523`, and API-REV-001's evidence.
- Not run, and why:
  - **The packaged app** (`docker` found from the packaged server's PATH; tools in a packaged Studio): needs a
    packaged build; left to API/E2E.
  - **The browser-automation skill driving a computer's Chromium in a live agent run** (SKILL.md's attach-only
    route): the CDP endpoint it attaches to is proven (PLC-01, IMP-12); an agent run with the skill is left to API/E2E.
  - **The real `/ws/computer-desktop` route in a browser against a built host**: the panel probe uses a node stub
    in front of a real computer; the route itself is unit-tested with the filter and viewers. Left to API/E2E.
  - **The limit of four and several computers at once**: unit-tested only (one computer at a time live).
  - **zh plain computers**: deferred (FU-739-04).
  - **CMP-01's Codex turn through the relay** (and so the `openai` relay line): the test vault's OpenAI key is
    expired at OpenAI (`401 ... Your API key has expired`). It needs the user to renew `provider.openai.api-key`;
    then rerun CMP-01 as in IMP-09. The relay code is 581's, renamed only (`provider-relay-refusals.ts`).
  - **Step 11**: publish browser-docker, pin `system-level.json`, rebuild the server image, release, merge the
    skills PR: the founder's word (DEC-008).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the right panel's Computers tab (formerly VNC Viewer): the run's computer tiles,
  a starting computer's card, the node desktop tile, the empty and error states; Open computer on the
  `create_computer` tool card; the tab and phone labels in en and zh-CN.
- Approved references: requirements REQ-007 / AC-006; design DS-004/DS-005; data-contract §2.
- Existing design system reviewed: the node desktop tile (now `DesktopTile`), the tool card presentation, the right
  panel's tab strip, the localization catalogs.
- Surface used: TESTING.md's Nuxt dev server with a probe page (`tests/e2e/fixtures/computers-panel.page.vue`,
  installed only while the probe runs) that mounts the real `ComputersPanel` in a 420 px right panel and two real
  tool cards; a node stub answers `/rest/computers` per run and bridges `/ws/computer-desktop` to one real computer's
  screen.
- States inspected: listed and connected (screen drawn), starting card, node desktop error and Retry, Open computer,
  gone overlay then empty, list error and Retry, View versus Control typing into the real Chromium, zh-CN; at
  1100×800 with the panel at 420 px.
- Issues found and corrected: the title truncated in the narrow tile, then the controls were crushed: the header
  now wraps (title first, controls below when narrow).
- Check IDs and limits: IMP-11 (screenshots `CP-*.png`), IMP-06. Not inspected: the phone (no computer tiles by
  design) and the real node route in a browser (see "Not run").

## Downstream Coverage Hints / Suggested Scenarios

- A packaged Studio on macOS: an agent creates a plain computer, the user opens it from the tool card, switches to
  Control and signs in to a site; the agent then drives the same Chromium through browser-automation attach-only.
- `/ws/computer-desktop` through a built host: View sends no input (bytes dropped at the node), Control input moves
  `lastUsedAt`, another run's computer answers 4404, a phone is refused.
- A computer with AutoByteus left idle with no delegated work is removed after 30 minutes (`lastUsedAt`), and one
  with a delegated run making model calls stays.
- Upgrade from a real 581 release with a running sandbox (MIG-01 seeds the data; a real upgrade covers the release
  layout).
- The Docker launcher's nodes on the published base after step 11.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Everything under "Not run" above; the step-11 checks once the founder publishes the base.

## Security Statement (REQ-013 / AC-012)

data-contract §8, checked against the built behavior:

- **A plain computer** holds no AutoByteus, key, pairing or credential: PLC-01 checks for no AutoByteus process and
  no credential-like environment names, and that the only mounts are the workspace (read-write) and the shared
  folders (read-only). A website that takes over its browser gets the container only.
- **What remains**, as the statement says and as built: full network access; the workspace (read-write) and shared
  folders (read-only); what the user types in a login handoff stays in that computer until it is destroyed; the
  screen port has no password and is published only on the host's loopback (PLC-01: only `5900/tcp` on
  `127.0.0.1`), and Studio reaches it only through the node's gate (`/ws/computer-desktop`, owner only, NAS-68/69);
  Chromium runs without its own sandbox (`CHROMIUM_NO_SANDBOX=1`), so the container is the wall; on a Mac the kernel
  behind it is Docker Desktop's Linux VM. Shared folders inside the app data are refused
  (`COMPUTER_SHARED_FOLDER_INVALID`, CMP-08 for the home folder).
- **A computer with AutoByteus** keeps 581's risks: a paired peer with normal rights and provider access through
  this node's relay (CMP-03's value scan finds no vault secret and not the owner credential inside).
- No evidence file holds a key, token, credential, setup code, invite, peer secret or pass.
