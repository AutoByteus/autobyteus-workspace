# API/E2E Execution Coverage Report — autobyteus-737

Latest result: **On hold (no handoff)**, round 1 on `8ccff13255`: the Solution Designer stopped the ticket on 2026-12-06 (the founder is revising the requirements: the internal id, the program name, several network providers). The checks that were running are finished and recorded here; the result is given when the revised package comes back.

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
