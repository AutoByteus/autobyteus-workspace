# API/E2E Test Progress

Ticket autobyteus-670 (release-hold-fixes-670), round 1, code `e4b7fba56b` (handoff `ecb92cbbc2`). Working root
`/tmp/api670` (mine).

| Time (2026-11-28) | Case | Event | Note |
| --- | --- | --- | --- |
| 19:50 | API-001 | Started | fresh `git clone --no-local`, checkout `ecb92cbbc2`; load average 39 |
| 19:52 | API-001 | Checkpoint | `pnpm install --frozen-lockfile`: exit 0 |
| 19:52 | API-001 | Completed: Pass | `prepare-demo-web.sh --build`: exit 0, "The demo answers all 265 compiled operations"; the mutation's document is in the bundle (compiled with every page) |
| 19:54 | API-002 | Completed: Pass | the demo served, phone 390×844: `/settings?section=model-routing` by router and by address → `/?unsupported=desktopSettings`, no model-routing panel, the mutation never sent |
| 19:59 | API-003 | Checkpoint | first run stopped at the dev-server readiness wait (it needs a node's `/rest/health`); the wait dropped |
| 20:00 | API-003 | Completed: Pass | the Nodes page's sandbox label: 11 / 12.375 / 13.75 px at roots 16 / 18 / 20 px |
| 20:00 | API-004 | Started | targeted specs, gates, `test:nuxt --run`, `test:electron --run`; load average 3.5 |
| 20:06 | API-004 | Completed: Pass | targeted 29/29; gates pass; web 821 files, 6399 tests; Electron 65 files, 543 tests (started at load 125.9; `PortOwnerInspectorFaults` passed) |
