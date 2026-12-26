# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `N/A` (round not finished)
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review Pass (CRR-001)
- Prior round reviewed: none

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-07 | unchanged behavior around the change | unit, integration, web, Electron, scripts | `key-*` file lists of the eight extra groups (`pnpm test-catalog:files`), run under `env -i`: server `vitest run` (unit and integration files together), `test:electron`, `test:nuxt --maxWorkers=2`, `node --test`, `python3 -m unittest` | ENV-1 | `Pass` (one failure that is red on the base) | `API-07-server.log`, `API-07-electron.log`, `API-07-web-nuxt.log`, `API-07-web-settings-catalog-alone.log`, `API-07-starter-wsl.log`, `API-07-scripts-node.log`, `API-07-scripts-python.log` | server `Tests  625 passed (625)`; Electron `378 passed \| 11 skipped (389)`; web `1 failed \| 1461 passed \| 2 skipped (1464)`; `# pass 105`; `# pass 172`; `Ran 326 tests` `OK (skipped=8)` | The web failure is the server-setting descriptions catalog: neither side is in this diff, both keys are missing on `a7fef927d4`; already filed and sent (autobyteus-69 `FU-003`). Go files of `build-release` run in FRESH-01 |
| API-01 | gates | whole tree | `IMP-01`, `IMP-02`, `IMP-05`, `IMP-07` | | `Pass` (`Reused`) | | | No file outside `tickets/` changed since `576623eb15` |
| API-02 | UC-001 to 011 | server and web | `IMP-03`, `IMP-04`, `IMP-06` | | `Pass` (`Reused`) | | | Same; server sources equal `d1ac2769b7` |
| API-03 | UC-001 to 003; AC-001 to 003; QR-002 | real GNOME Shell 46, 48, 49, 50 | `IMP-08` | | `Pass` (`Reused`) | | | The reader is unchanged since `d1ac2769b7` |
| API-04 | UC-007; AC-008 | released v1.5.21-beta.14 reader | `IMP-09` | | `Pass` (`Reused`) | | | Released code does not change |
| API-05 | AC-002 to 004, 013 | rendered card, en and zh-CN, both windows | `IMP-10` | | `Pass` (`Reused`) | | | Card and texts unchanged since `d1ac2769b7` |
| API-06 | UC-009; AC-011 | extensions repository | `IMP-12` | | `Pass` (`Reused`) | | | `c22e863` is still the head |
| API-08 | UC-010 and unchanged behavior | built node | the ungated end-to-end files of the extra groups that name extensions, in one `vitest run` with API-09 and API-10 under `env -i` | ENV-1 | `Pass` | `API-08-09-10-server.log` | `Test Files  7 passed (7)`, `Tests  46 passed \| 7 skipped (53)` | The 7 skipped are gated cases of `agent-semantic-memory`. The seven `computer*-live` files need a Computer Engine machine and were not run: the engine's availability rule is unchanged |
| API-09 | UC-006, UC-004; AC-004, 007 | built node, restarted in another session and with no desktop | EXT-01i in `extension-signed-catalog.e2e.test.ts` | ENV-1 | `Pass` | `API-08-09-10-server.log` | `✓ EXT-01i signed in to another desktop, an installed extension stays and what does not fit is not offered` | |
| API-10 | UC-010 | application status of a node | `application-required-extension-service.test.ts`, the desktop assertion | ENV-1 | `Pass` | `API-08-09-10-server.log`; `API-10-unit.log` | `application-required-extension-service.test.ts (9 tests)` | The first run failed by my mistake: the assertion used the made-up test platform, and only Linux is asked about its desktop (`API-10-unit.log`) |
| WEB-01 | UC-010; AC-002, 013 | application notice, Extensions card, agent's Extensions field, en and zh-CN, this node and a second node | temporary probe: built node started as a "KDE with Wayland" session, signed stand-in catalog, Nuxt dev server, headless Chrome (`web01-probe.mjs`, shortened from the required-extensions probe) | ENV-1 | `Pass` | `WEB-01-probe.log`, `WEB-01-result.json`, `WEB-01-application.png`, `WEB-01-application-zh.png`, `WEB-01-extensions-card.png`, `WEB-01-extensions-card-zh.png`, `WEB-01-agent-edit.png`, `WEB-01-agent-edit-zh.png` | `Desk Thing isn't available on this computer.`; card `Works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland.` with no Install; agent field `Not available on this node.` | Temporary: the durable probe covers this rendering path and only the reason's value is new, which API-10 holds. No browser errors |
