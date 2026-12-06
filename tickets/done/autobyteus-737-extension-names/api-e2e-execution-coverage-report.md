# API/E2E Execution Coverage Report — autobyteus-737

Latest result: **Round 2 (API-REV-002) on c674576c49: Pass**, 95%. Large / High: test-code review requested (two durable cases added to `private-network-two-server.e2e.test.ts`). Round 1 (API-REV-001, `8ccff13255`): on hold, superseded.

## Round 2 — IR-002 / CRR-001 on c674576c49

- Code: this repository `c674576c49` (`462d4d0698` + docs, after the merge `8f0de7ddeb`); extensions `390eb8d`; program `c0ab487`. Clone `/tmp/737-api/clone` at `c674576c49` (frozen install, server build, integration prerequisites, `nuxi prepare`). env -i, resolved scratch HOMEs, `--maxWorkers=2`, one heavy run at a time. Nothing pushed, released or tagged. Evidence: `evidence/api-e2e/round-2/`.
- Reused: IMP-11…19, CRR-001's rerun (92 files, 782 tests).

| Case ID | Criteria | Result | Command / environment | Evidence → look for |
| --- | --- | --- | --- | --- |
| API-737-R2-01 | The changed-fixture suites | **Pass** (one base red) | `scripts/targeted-r2.sh`: `private-network-two-server` with `RUN_AGY_FAILURE_E2E=1` and the scripted AGY CLI; `node-access-model`; `provider-relay-peer` integration | `r2-two-server.log`: `9 passed`, 1 failed: PN-08 ("Cannot query field \"getRunProjection\""), a base red since 688 (FU-737-02); `r2-node-access-model.log` `23 passed`; `r2-provider-relay-peer.log` `13 passed` |
| API-737-R2-03 | NAS-47 by provider (AC-014, REQ-013); AC-017 (REQ-016) | **Pass** | new durable cases PN-09, PN-10 in the same run | PN-09: both records' `provider` = `pn-standin`; with B's second stand-in on, A's own key from machine-a → `401 NODE_CREDENTIAL_INVALID`; back → `200`. PN-10 (scripted AGY): with A's second stand-in on, `delegate_task` to B answers "Network Stand-in is not on", the relay asked nothing, `peerNodeAvailability` `PEER_UNREACHABLE`; back → reached. First run (`r2-two-server-1.log`): PN-10 used the removed `getRunProjection` (my error), rewritten to read the run's stream frames |
| API-737-R2-02 | Design §2 item 9, AC-012, AC-016 | **Pass** | `probes/zz-api737-released-shape.probe.e2e.test.ts`: the released 1.0.0 package (packed by the extensions repo's `pack.mjs` at `0f3077a`), extracted as `extensions/private-network/package/`; its `data/` written by that package's own server part (install → start → useAuthKey → stop, a scripted program keeping its membership in `--state-dir`); `state.json` `{"private-network":{"enabled":true}}`; then the new server's first start, the 1.1.0 update (a catalog signed in the probe, the 1.1.0 package packed at `390eb8d`), a second start | `released-shape-probe.json` / `r2-released-shape.log`: both migrations `SUCCEEDED` (attempts 1); old folder gone, new folder, package id rewritten (version 1.0.0 kept), `state.json` `{"private-network-tailscale":{"enabled":true}}`, `state/` byte-identical; listed `installed`, `installedVersion 1.0.0`, `catalogVersion 1.1.0`, `update: available`, on, ready, `provides: private-network`; joined ("Connected to your private network as home-mac."); the program launched with the new folder's `state/`; after the update: 1.1.0, name Tailscale, `installation.json` `{programVersion 0.2.0, binary autobyteus-tailscale}`, last launch `autobyteus-tailscale` 0.2.0, `state/` unchanged, still joined ("Connected to your Tailscale network as home-mac."); second start changes nothing |
| API-737-R2-04 | Whole suites | **Pass (no failure of 737's)** | `scripts/suites-r2.sh` | `server-unit-integration.log` `1169 passed \| 25 skipped`, `9520 passed`; `web-test-nuxt.log` `851 passed`, `6641 passed`; `web-test-electron.log` `69 passed`, `580 passed`; `server-e2e-summary.log` `143 passed \| 190 skipped (333)`, `658 passed`; `web-build-mobile.log` exit 0 (Corepack from the real cache); `phone-probe.log` 126 Pass, MSP-74 timed out on the Monaco file viewer at the largest text size (load 45–111), alone `phone-probe-msp74.log` Pass; 737 changes no file viewer |
| API-737-R2-05 | AC-015, REQ-004 in a browser | **Pass** (the six cases) | `probes/tailscale-provider-ui-probe.mjs`: a probe-owned node (this build, the desktop's own node), a development catalog (Tailscale 1.1.0 packed at `390eb8d`, the released Voice Input entry), the scripted program, Nuxt dev, headless Chrome, the desktop shell stood in as `extensions-page-probe.mjs` does | `ui-probe/result.json`, screenshots: N1 "No network provider is installed on this node." + "Install one in Extensions"; N2 lands on `/settings?section=extensions#network-providers` (the group's top at 380 px, in view at 1440×900 without a scroll: the page has no hash handling, as the code reviewer noted; in a taller list it would not scroll to it); E1 the "Network providers" group holds only `extension-card-private-network-tailscale` (Voice Input outside); E2 installed from the page, on, joined through its action, then ready; N3 "On Tailscale · alex@example.com." and zh-CN "已加入 Tailscale · alex@example.com。"; N4 off: "Provider: Tailscale", "Tailscale is installed but turned off on this node.", "Open Tailscale" (the card's setup mode). The probe's overall "Fail" is only 4 page errors from my stand-in shell (`upsertNodeRegistry` answers `undefined`, `nodeStore.ts:203` reads `result.snapshot`; 737 changes neither store). Runs 1–5 were harness errors (Nodes is `/nodes?nodeTab=manage`, not a Settings section; ready only after the join; the off card's test id) |
| API-737-R2-06 | AC-018 | **Pass** | `scripts/rename-search.sh` | `r2-rename-search.log`: every hit is in the implementation's classified table (history notes, migration fixtures, the role, slot wording) or the RELEASE.md lines pending DEC-737-12 |

## Acceptance (round 2)

| AC | Proof |
| --- | --- |
| AC-011 | API-737-R2-06; R2-02 (catalog, package, program names) |
| AC-012 | API-737-R2-02 (the real start on a released-shape folder); IMP migration tests (retry from each partial state; both-present warning) |
| AC-013 | IMP migration and store tests (every released `peers.json` row shape); R2-01 PN-09 (records keep `provider` after pairing) |
| AC-014 | API-737-R2-03 PN-09; PN-05 (another machine) |
| AC-015 | API-737-R2-05; component tests (IMP-14) |
| AC-016 | API-737-R2-02 (the update downloads the renamed program and keeps `state/`, still joined); IMP-17 |
| AC-017 | API-737-R2-03 PN-10; unit `peer-connector` |
| AC-018 | API-737-R2-06 |
| AC-001…AC-010 (round 1, where unchanged) | round 1's records, now under the new id: R2-05 (names, links), R2-04 (suites) |
| Not provable here | a real tailnet across the update (the founder's nodes, design §2 item 9 "Unverified"); the Windows hand-over workflow after its rename (`private-network-windows.yml`: delivery's PR run, TESTING.md rule 11); the releases and the catalog run (DEC-737-13) |

## Confidence

| Category | Score | Why |
| --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | Every new AC on a real path; the real tailnet is the founder's |
| Changed-boundary execution directness | 96% | The real start entrypoint on a released-shape folder, the real update path, two real servers |
| Cross-boundary integration realism | 94% | The released 1.0.0 code wrote the data; a scripted program stands in for tsnet |
| Environment, configuration, identity, fixture fidelity | 95% | The released package bytes; a signed catalog; scratch homes |
| Failure, edge-case, lifecycle and recovery | 95% | Second start, cross-provider refusal, provider off; partial-state retries are unit-proven |
| User surface | 94% | The Nodes card and the group in Chrome (en, zh-CN); the paired row's "is not on" tag only in component tests |
| Durable regression coverage | 95% | PN-09/PN-10 added; FU-737-02 open (PN-08, base) |
| **Overall** | **95%** | |

- Durable test changes: `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` (PN-09, PN-10, the `switchProvider` helper, the header list). Test-code review requested.
- Base red: FU-737-02 (PN-08, `getRunProjection` removed by 688), in `follow-ups.md`.
- Cleanup: no process left (probe receipts `terminated`); temporary probe files removed from the clone; the clone kept.
- **Result: Pass.** Next: `/code_reviewer` (Large / High).

Round 1 result: **On hold (no handoff)**, round 1 on `8ccff13255`: the Solution Designer stopped the ticket on 2026-12-06 (the founder is revising the requirements: the internal id, the program name, several network providers). The checks that were running are finished and recorded here; the result is given when the revised package comes back.

## Round 1 — IR-001 on 8ccff13255 (recorded, not handed off)

- Fresh clone of `8ccff13255` (`scripts/setup.sh`: frozen install, server build, integration prerequisites, `nuxi prepare`); env -i, scratch HOMEs, `--maxWorkers=2`, one heavy run at a time (`scripts/suites.sh`). Evidence: `evidence/api-e2e/`.

| Case ID | Criteria | Result | Evidence → look for |
| --- | --- | --- | --- |
| API-737-01 | Whole server unit + `test:integration` (not run by the implementation) | **Pass** | `server-unit-integration.log`: `Test Files 1160 passed \| 25 skipped (1185)`, `Tests 9443 passed \| 79 skipped (9522)` |
| API-737-02 | `test:nuxt` (whole) | **Pass** | `web-test-nuxt.log`: `Test Files 846 passed \| 1 skipped (847)`, `Tests 6569 passed \| 3 skipped (6572)` |
| API-737-03 | `test:electron` (`electron/privateNetwork/privateNetworkProxy.ts` changed) | **Pass** | `web-test-electron.log`: `Test Files 69 passed (69)`, `Tests 580 passed (580)` |
| API-737-04 | Whole server E2E suite (incl. `private-network-two-server`, the stand-in extension `provides: private-network`) | **Pass (no failure of 737's)** | `server-e2e-summary.log`: `1 failed \| 138 passed \| 190 skipped (329)`; the one failure, `llm-management/gemini-3-8-catalog-http` ("Hook timed out in 10000ms", load 51), passes alone (`rerun-gemini-catalog.log`: `1 passed`); 737 does not touch it |
| API-737-05 | The whole phone probe (the changed stores are in the phone bundle) | **Not Tested (my harness)** | `web-build-mobile-corepack.log`: `build:mobile-web` → `pnpm generate` → Corepack tried to download pnpm 10.28.1 under the scratch HOME and the fetch failed; the probe then refused (`phone-probe.log`: "Build the phone bundle first"). To run on the revised package with a HOME whose Corepack has the version (or the real HOME's cache) |
| API-737-06 | AC-010 under DEC-737-08 | **Pass** | `dec-737-08-check.log`: `checkCatalog: PASS ["voice-input 1.0.0","private-network 1.0.1"]`; the release URL served the locally packed 1.0.1 (sha256 `df9e8437…cacf`, `private-network-1.0.1.tar.gz.sha256`), voice-input by the real fetch. Untested scope under DEC-737-08: that the release URL answers (the catalog release runs the same check) |
| API-737-07 | Extensions repo tests (AC-005, AC-007's update keeping `state/`) | **Pass** | `ext-repo-tests.log`: `# tests 23`, `# pass 23` |
| API-737-08 | AC-004, AC-008, AC-009 (reads) | **Pass** | the web's only `private-network` literal is `PRIVATE_NETWORK_ROLE` (`types/extensions.ts:7`); `extensionsStore.networkExtension` selects by `provides`; the diff has no migration or stored-name change; no "Private Network" in GLOSSARY, docs or en messages |
| Reused | IMP-01…07 | — | typechecks, guards, `codegen:check`, touched unit areas, the Nodes layout probe (15 states, en/zh-CN) |

- What stays valid for the revision (the Solution Designer's note): the unchanged parts' results (texts, role lookup, DEC-737-08's catalog check) where the revised diff does not touch the code they exercise; the whole suites rerun only where the revision changes how a layer runs or the code they reach.
- Cleanup: the fresh clone `/tmp/737-api/clone` and the scratch extensions copy `/tmp/737-api/ext-scratch` kept for the revision; no process left.
