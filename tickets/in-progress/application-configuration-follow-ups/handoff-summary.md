# Handoff Summary

> **Round B status (2026-12-03): not delivered. `DR-002` is `Blocked` at the base integration with a `Design Impact` for the Solution Designer.** The base's autobyteus-45 moved the devkit behind an engine boundary ("the devkit no longer imports autobyteus-server-ts", `DESIGN.md` rule 9, third exception), and Round B's `autobyteus-app config` command imports the server, so the devkit does not build after the merge. The merge was aborted; nothing of Round B reached `origin/personal`. Facts, proof and the rerun plan: `delivery-base-integration-findings-round-b.md` and the Round B section of `release-deployment-report.md`. The text below describes **Round A**, which is delivered and unchanged; this summary gets its Round B content when Round B is delivered.

## Summary Meta

- Ticket: `application-configuration-follow-ups` (Project Task `autobyteus-39`, Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), **Round A** of up to three: REQ-001…REQ-007, AC-001…AC-008 (isolate application pages from the node). Requested by `/project_task_manager` for Ryan.
- Date: `2026-12-01`
- Classification: `task_size: Medium`, `architectural_risk: High`; route: `Reviewed` (architecture review `ARCH-REV-001` Pass; source review `CRR-001` Fail → `CRR-002` Pass; API/E2E `API-REV-001` Pass, 95 %; proportional test-code review `CRR-003` Pass).
- Current Status: `Verified from evidence; Round A finalized on personal; no release`. The ticket stays open in `tickets/in-progress/` for Rounds B and C (see Remaining Work).
- Branch: `codex/application-configuration-follow-ups`, bootstrap base `origin/personal` @ `a337db18e7`, integrated with `origin/personal` @ `ccf47662c3` (merge `84e2ff83e2`). Product code `cd18cbb897`, `ec280a20fb`, `8bc8a19c1f`; durable tests `5246d7c53a`; delivery `5e5e186511` and `6e0b74f815`. Finalized: `--no-ff` merge `14776d702b` pushed to `origin/personal` (`ccf47662c3..14776d702b`), with the finalization record commit after it (ids in `release-deployment-report.md`). The user's own checkout is not updated: a stale `.git/index.lock` makes git refuse (details there).
- Delivery rounds: `DR-001` (`delivery-revision-record.md`).

## Delivery Summary

- **An application's page can no longer drive the node.** It runs sandboxed (`allow-scripts allow-forms allow-modals`, the iframe attribute and a CSP `sandbox` header on every page response), so its origin is `null`. The node admits `Origin: null` only on the application's own page routes and checks an HMAC page token in the path before any handler runs. The page's assets, its backend gateway routes and its three WebSockets moved there (a clean cut). GraphQL, Studio REST, owner actions, other WebSockets and another application's page are refused 403/404 with no handler. Studio gets the path from `GET /rest/applications/:id/page` and hands the page its transport by window identity. Already-built applications need no change (REQ-001…REQ-005, REQ-007).
- **Programmatic owner callers are unchanged** (REQ-006): requests without an `Origin` and with the owner credential work on the same routes.
- **Logs stay clean:** the page token is redacted from the node's refusal and access lines and from the desktop log's console lines and failed-load records (REQ-002, NA-8).
- **Docs:** the author guide holds the one full "Application page isolation" section (linked from the iframe contract doc); the node access model, gateway and applications module docs, remote access doc and glossary describe the contract; `TESTING.md` has two general rules and `docs/isolated-app-instances.md` the `Xvnc` recipe (`docs-sync-report.md`).
- **Integration (delivery):** the base moved 150 commits (the autobyteus-661 private network, other rounds, a beta bump). One source conflict (`build-studio-server.ts`) and one doc conflict (`node_access_model.md`) were resolved, and the ticket's four page scenarios were renumbered NAS-47…NAS-50 → **NAS-56…NAS-59** because the base had taken NAS-47…NAS-55. Details in `release-deployment-report.md`.

## Verification Summary

- Evidence judged `Sufficient` by delivery from the evidence files themselves; no user check is needed. Every critical criterion is directly proven:
  - AC-001, AC-003, AC-004: `API-10` (built server, real worker and sockets, 8 of 8; the receipt shows 403 `REMOTE_ACCESS_ORIGIN_REFUSED` on `/graphql`, Studio REST read and write, owner action, old backend route and Studio sockets; 404 `APPLICATION_PAGE_NOT_FOUND` for crossed and guessed tokens), its two mutation controls (the suite fails when the origin rule admits everything, and when any token is accepted) and `API-20`/`API-21`/`API-23`/`API-23-extension` in a **real Electron 42** as an unprivileged user with Chromium's sandbox on: the frame's requests carry `Origin: null` and the desktop's owner credential, and every call to node APIs fails.
  - AC-002: `API-22` (Brief Studio and Socratic Math Teacher, bundles byte-identical to the maintained build, start, query their backends, receive notifications; the tutor answers over agent communication; screenshots opened) and the configuration probe `API-12`.
  - AC-005: `API-21-top-level`, `API-11` (origin `null`, storage `SecurityError`, node APIs unreadable, in the real desktop and in headless Chromium).
  - AC-007: `API-24` (Studio reload, in-app reload, re-entry, package removal, re-import, node restart: old path 404, token rotated, re-entry works) and `API-10g`/`API-10h`.
  - Not critical: AC-006 (see below), AC-008 (docs, read by delivery against the behavior).
- Final confidence 95 % (API/E2E: seven categories 93–97 %, none below 90 %).
- **Delivery's own checks on the merged state** (RELEASE.md: audit, and rerun after base commits; all on `84e2ff83e2`, none changed afterwards but documents): `pnpm install --frozen-lockfile` (the base added `bonjour-service` and `undici`); server typecheck `0` production errors, `969` test-file errors in `298` files (baseline `969`/`298`); web typecheck `0`, `85` in `35` files (baseline `85`/`35`); the server rebuilt; unit, node-access, private-network and architecture suites 33 files / 171 tests passed, the scenario-ID check among them; built-server E2E (`tests/e2e/applications`): isolation 8, configuration 12, standalone 1, all 21 passed, and the isolation receipt equals API/E2E's; web guards, localization audit and `codegen:check` pass; Electron specs 5 files / 54 tests pass; the browser isolation probe `Pass`; the built-server `node-access-model`, `request-origin-and-phone-routes` and `application-reload-repair` E2E files (the gate against the base's reworked gate, run after the push on the identical tree) 37 of 39 tests pass, the two failures being `NAS-07` and `NAS-29`, which fail the same way on the base because this container admits every network; web specs 24 of 25 files pass, and the 25th (`mobileBuildChecks`) passes 8 of 8 once a stale, git-ignored desktop build output is moved aside (FU-005, details in `release-deployment-report.md`). Not rerun, judged still valid: the real-Electron desktop run (the base changed the desktop's private-network and connect code, not the credential attacher, the credential lookup or the frame request path it exercises).
- Secret Gate (gitleaks 8.30.1): pass on the ticket branch (15 commits) and on the merged state (16 commits), after one false positive was resolved: a `generic-api-key` finding on the public RFC 6455 sample WebSocket nonce in API/E2E's probe, cleared by a narrow `.gitleaks.toml` entry that still flags any other value (`6e0b74f815`; details in `release-deployment-report.md`). Licensing and artifact hygiene (109,230 tracked files, no path over 200 characters): pass.
- **AC-006 as worded does not hold, and did not before this ticket.** `autobyteus-app dev --host studio` sends no credential, so every node refuses it (HTTP 401): `follow-ups.md` FU-002. REQ-006 (owner access unchanged), which AC-006 verifies, holds: with the owner credential attached below the devkit, import, reload and the app in Studio work (`API-25`), and the devkit and the gate are unchanged by this ticket. The Solution Designer may want to reword AC-006 or take FU-002 first.

## Residual Risks For The User

- Only Linux arm64 Electron was run (macOS and Windows share Chromium, but were not run); the model was emulated (a fake LM Studio server), so run answers are not a real model's.
- A page can still cause no-cors GET loads or navigations to node URLs that carry the owner credential and no `Origin`; it cannot read the answers (same as NAS-17 today). Page tokens rotate on every node restart by design.
- Electron's own stderr line for a failed frame load names the URL, page token included; the product's logs are clean (FU-003).
- Authors whose pages used `localStorage`, `sessionStorage`, IndexedDB or cookies lose them (DEC-003); the maintained apps do not use them. `release-notes.md` says so.
- Two cases of `node-access-model.e2e.test.ts` (`NAS-07`, `NAS-29`) cannot pass in a container (it admits every network); they fail on the base too and do not touch this change.

## Follow-ups

`follow-ups.md` holds five, none urgent, for the Solution Designer to send (none sent by delivery). From API/E2E: **FU-001** (an app whose default runtime is unusable is quarantined and its setup page cannot load), **FU-002** (the devkit's Studio mode has no credential option), **FU-003** (Electron's stderr names a failed frame's URL). Added by delivery: **FU-004** (nothing checks that the node access model's scenario IDs are unique; autobyteus-661 and this ticket both took NAS-47, caught only by an adjacent-row merge conflict) and **FU-005** (the demo-coverage spec reads a desktop build's `resources/server/mobile-web` bundle as source and fails in any worktree that built the desktop app before a web source change dropped an operation).

**A note for the next round in this worktree:** `autobyteus-web/resources/server/mobile-web/` here is API/E2E's pre-merge desktop build output (git-ignored). Until the next desktop build replaces it, `scripts/__tests__/mobileBuildChecks.spec.ts` fails in this worktree (FU-005); the tracked code is fine. Delivery left the build output in place.

## Remaining Work (why the ticket stays open)

- Round B: REQ-008 (the standalone host's operator command for application configuration) is approved and staged.
- Round C: REQ-009…REQ-011 wait on Ryan's decisions DEC-005…DEC-007 (`requirements-doc.md`).
- The folder stays at `tickets/in-progress/application-configuration-follow-ups` on `personal`, as for `followups-685`; the last round archives it. The worktree and the local ticket branch are kept for the next round.

## Release

- No release: none was asked for, and `RELEASE.md` makes none the default. `release-notes.md` (with a "What you need to do" section for authors of custom applications) is ready for the next release; its user-action section goes into a beta's notes if a beta is cut ([Beta notes with a user action](RELEASE.md#beta-notes-with-a-user-action)).
