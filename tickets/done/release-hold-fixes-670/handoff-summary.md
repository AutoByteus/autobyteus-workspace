# Handoff Summary

## Summary Meta

- Ticket: `release-hold-fixes-670` (Project Task `autobyteus-670`; requested by `/project_task_manager`: the release hold, 2026-11-28)
- Date: `2026-11-28`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct (no architecture review, no code review); API/E2E `API-REV-001` `Pass`, confidence 97 %, no category below 90 %; test-code review not required (no test code changed by API/E2E).
- Current Status: `Verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/release-hold-fixes-670`, base `origin/personal` `730ccd18bb` at bootstrap; the base never moved, so there was no merge.
- Delivery rounds: `DR-001` delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (web only, three files, 6 lines added and 1 removed):
  - **The phone demo's coverage list names `SetUsageLimitSwitchEnabled`** (REQ-001): `autobyteus-web/demo/graphql/unreachable-operations.json` lists it with the reason `settings`. The mutation (autobyteus-646, the usage-limit switch of the Model Routing panel) is compiled into the demo bundle because the build compiles every page, but the phone cannot reach it: `ModelRoutingManager.vue` is its only sender and `/settings` is the phone's `desktopSettings` gate (API-002: pushing the route and typing the address both end at `/?unsupported=desktopSettings`, the mutation is never sent). That clears the demo coverage spec and the demo build (`The demo answers all 265 compiled operations`), which `release-ios.yml` runs twice, so the next iOS release or build-only run is no longer blocked: this resolves **autobyteus-669's urgent FU-001**.
  - **The Nodes row's sandbox label sizes by the rem scale** (REQ-002): `NodeRow.vue` line 39, `text-[11px]` → `text-[0.6875rem]`. At the default Text size (root 16 px) it is the same 11 px, the same 57.2 × 20 box; at Large it is 12.375 px and at Extra large 13.75 px, in the proportion of the name beside it (API-003, rendered). That clears the fixed-px font audit, the web suite's other base failure: this resolves **autobyteus-541's FU-001**.
  - The row's spec now asserts the rem class and the absence of any `text-[Npx]` class.
- Docs synced (`docs-sync-report.md`): `No impact` (the demo list rule is already in `TESTING.md` and `remote_access.md`; no doc describes the label's size or the audit).
- Durable coverage: `NodeRow.spec.ts` (the rem class and no fixed-px class on the sandbox label); the demo coverage spec and the font audit, which failed on the base and now pass; nothing was loosened.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-003) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 97 % (the 95 % default target met; no category below 90 %).
- Key evidence opened by delivery (details in `release-deployment-report.md`):
  - AC-001: API/E2E's fresh-clone build (`pnpm install --frozen-lockfile`, `prepare-demo-web.sh --build`) `exit 0` with the demo check's line; delivery's own `build:mobile-web --demo` `exit 0`; the phone-gate screenshots and JSON (both attempts end at "Unsupported on phone", `sentUsageLimitSwitch: false`); **and the CI proof: a build-only `release-ios.yml` run on the branch head, run `46179653081`, `success`** (`Build And Test iOS App` success including its demo build; the publish jobs skipped, nothing was published).
  - AC-002: the rendered Nodes page at the three Text sizes (computed style 11 / 12.375 / 13.75 px, the screenshots opened); the audit passes.
  - AC-003: the whole web suite 821 files / 6399 tests green (the base had two failures); the whole Electron suite 65 files / 543 tests green; web typecheck at baseline (`85 in 35 files`, 0 production errors); `check:contract-dist` `PASS`; both guards and the literal audit `Passed`.
- Integrated-state checks by delivery (`evidence/delivery/`): as above; the server and the contract packages were not touched and not rerun (the README says why).

## Residual Risks For The User

- **FU-001 (found by the Solution Designer; not this ticket's):** `PortOwnerInspectorFaults.spec.ts` "enforces the real 1000ms subprocess deadline and reaps only its owned child" fails under heavy machine load (load average 113–122, the child had not run its first line before the 1000 ms deadline). It passed in the whole Electron suite here (a quiet machine) and for API/E2E at load 125. Not urgent: a load-dependent test, not a product defect.
- **Not tested here:** a physical phone or the phone apps (headless Chrome at 390 × 844 stands in); a sandbox node created by a sandbox runtime (API-003 places a `role: 'sandbox'` peer in the store; the row's markup and classes are the real component's); signing, notarization and the other platforms (the release runners).
- **Environment (outside this ticket):** none left on the base from the two named failures. The router text (autobyteus-667) is another ticket's and was not touched.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet):

- **FU-001 (not urgent):** make the Electron deadline test independent of the child's own start-up (the child's pid from the spawn, asserted gone), keeping the real 1000 ms deadline.
- Closed by this ticket: autobyteus-669's FU-001 (urgent; the demo build) and autobyteus-541's FU-001 (the fixed-px font audit at `NodeRow.vue:39`).

## Release

- No release: no release was asked for (the Task says none) and `RELEASE.md` makes none the default. The base no longer fails the demo build, so a release or a build-only iOS run from it is unblocked: run `46179653081` proves it on this branch's head. `release-notes.md` holds the user-facing notes (no `## What you need to do`).
