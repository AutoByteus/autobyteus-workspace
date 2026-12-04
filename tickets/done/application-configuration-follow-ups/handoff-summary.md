# Handoff Summary

> **Ticket status: complete.** Round A (application pages isolated from the node, `DR-001`) and Round B (the standalone `autobyteus-app config` command, the secrets of gone applications, the setup wording by kind, the bounded wait on application databases, `DR-003`) are delivered on `origin/personal`; REQ-011 (later extensions) is closed by decision and recorded as `FU-006`. Round B was blocked once at the base integration (`DR-002`, a `Design Impact`), redesigned, re-implemented and re-validated; its delivery is the **Round B** section at the end of this file. The sections from "Summary Meta" to "Release" describe **Round A** and are unchanged except "Remaining Work".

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

## Remaining Work (Round A's view, superseded)

Round A left Rounds B and C open. Round B is delivered (below); Round C no longer exists: its REQ-009 and REQ-010 were built in Round B and REQ-011 is closed by decision. **Nothing remains open in this ticket**; the folder is archived to `tickets/done/application-configuration-follow-ups` with Round B's delivery.

## Release

- No release: none was asked for, and `RELEASE.md` makes none the default. `release-notes.md` (with a "What you need to do" section for authors of custom applications) is ready for the next release; its user-action section goes into a beta's notes if a beta is cut ([Beta notes with a user action](RELEASE.md#beta-notes-with-a-user-action)).

---

# Round B

## Summary Meta (Round B)

- Ticket: `application-configuration-follow-ups` (Project Task `autobyteus-39`), **Round B**: REQ-008…REQ-010, AC-009…AC-013. REQ-011 / AC-014 is closed by decision (`FU-006`); nothing was built for it.
- Date: `2026-12-04`
- Classification: `task_size: Medium`, `architectural_risk: High`; route: `Reviewed`. Architecture review `ARCH-REV-002` Fail → `ARCH-REV-003` Pass; `ARCH-REV-004` Pass; `ARCH-REV-005` Fail (Design Impact, answering delivery's `DR-002`) → `ARCH-REV-006` Pass (10.0). Source review `CRR-004` Fail → … → `CRR-012` Pass (9.49). API/E2E `API-REV-002`…`API-REV-006`, last Pass at 94 %. Test-code review `CRR-011` Pass; `CRR-013` Not Applicable (no durable test changed in `API-REV-006`).
- Current Status: `Verified from evidence; Round B finalized on personal; no release`; the ticket is archived (finalization ids in `release-deployment-report.md`).
- Branch: `codex/application-configuration-follow-ups`; base `origin/personal` @ `fb5ee68322` at the start of Round B, integrated with `76049d5fe1` by implementation (`f3dc779d18`) and with `8340b9069a` by delivery (`f69d920efd`, ten test-only commits, clean). Code: `c675225437`, `c68b3b2a75`, `171048d178`, `421cc837a6` (the first design), `f9d039de28` (IR-007, config through the engine boundary), `822638dd26` (FU-014). The tested commit is `6a7f979178`. Delivery: `4079e9e2f8` (the architecture reviewer's `ARCH-REV-005`/`006` documents, checkpoint), `f69d920efd` (merge of `8340b9069a`), `2cc7146d13` (docs, archive). Finalized: `--no-ff` merge `7486737f3a` pushed to `origin/personal` (`8340b9069a..7486737f3a`), with the finalization record commit after it (ids in `release-deployment-report.md`). The user's own checkout was fast-forwarded (the stale lock of the earlier rounds is gone).
- Delivery rounds: `DR-001` (Round A), `DR-002` (Round B, blocked), `DR-003` (Round B, delivered) in `delivery-revision-record.md`.

## Delivery Summary (Round B)

- **`autobyteus-app config list | set | set-secret | clear`** (REQ-008): a standalone application is configured from the command line, since it has no setup page. It runs through the devkit's engine boundary like `validate`, `start` and `dev` (the devkit never imports the server): the new frozen export `configureStandaloneApplication` of the engine entry, added to `DESIGN.md` rule 9's third exception with its normative text in the server's `docs/modules/applications.md`. An engine without the export is refused before any secret is asked for. The secret travels only over the devkit's private IPC channel to the engine, never argv or the environment; it is never printed or stored outside the vault. The hidden prompt keeps printable characters only and a bare Escape has no effect.
- **Secrets of gone applications** (REQ-009): after every committed catalog transition (import, update, reload, remove) an application that left its package loses its secrets; an application whose manifest is present but invalid keeps them; a rolled-back transition removes nothing.
- **Setup wording by kind** (REQ-010, DEC-006, DEC-009): the setup panel header, the application card's pill and the entry gate follow what the application declares, in English and Chinese.
- **Bounded wait** (SR-006): every application-storage SQLite open waits up to 5 s for another process's lock; under agent load that gave 0 busy answers in 252 commands. It needs Node ≥ 22.16 where the engine is a built server folder.
- **Docs:** `DESIGN.md` rule 9, the server `applications.md` (the normative subsection), the devkit README, the author guide, `TESTING.md` (the `test:engine-config` gate), `docs/design-cases.md` (Case 39), `GLOSSARY.md`, and, added by delivery, the web `applications.md` (the setup wording by kind). See `docs-sync-report.md`.

## Verification Summary (Round B)

- Evidence judged `Sufficient` by delivery from the evidence files themselves; no user check is needed; no `DEC-*` accepted an unverified risk. Every critical criterion is directly proven:
  - **AC-009** (the command, hidden prompt, stdin, bounded wait, refusals, secret hygiene): `test:engine-config` 32 of 32 (built server folder, the 24 pseudo-terminal cases, the lock-wait file), the devkit plain gate 99 of 99, the scenario script 18 of 18 (stdout only the command's lines; the secret in no argv or environment of the devkit or the runner while the run waits behind a lock, in no output, in no plaintext file; an unknown action refused before any write), an older base engine refused before any prompt with nothing stored (6 of 6), a real packaged installation, a Linux AppImage built by the release build command and extracted, on its own Node (15 of 15, including the wait honoured at 5.15 s and the refusal at the bound), and the load probe (3 runs, 252 commands, 0 busy).
  - **AC-010** (gone applications lose their secrets, the `update` kind included): the transition-secrets integration test 8 of 8 and, with the removal after the commit switched off, the reload, update and remove cases fail (3 of 8): the negative control; `API-29`, `API-31`, `API-46-11` in the E2E.
  - **AC-011, AC-012** (invalid applications keep theirs; a rolled-back transition removes nothing): the same cases.
  - **AC-013** (setup wording): the header probe, three application shapes in English and Chinese on the setup page and the Configure panel, plus the loading moment; screenshots opened.
  - **AC-014**: `FU-006` records the three extensions with their sizes; nothing built.
- Final confidence 94 % (API/E2E: no category under 90 %). The default target of 95 % is **not** met; delivery accepts that as bounded by what this machine can reach, not as a gap the round can close: the packaged proof is Linux aarch64 only, and the terminals are pseudo-terminals. The macOS and Windows installation layouts are covered by the base's own resolver tests (`autobyteus-installation.test.mjs`: the `.app`, the Windows install folder, the AppImage and the standard locations), which `config` shares through `resolveAutoByteusInstallation`.
- **Delivery's checks on the merged state** (`f69d920efd`): `pnpm install --frozen-lockfile`; server typecheck `0` production errors, `925` test-file errors in `291` files (baseline `925`/`291`); web typecheck `0`, `85` in `35` (baseline); the devkit builds; `codegen:check` current; the architecture suite 15 files / 75 tests, including the guard that was red on the base (see `FU-013` below). Plan: `release-deployment-report.md`.
- Secret Gate (gitleaks 8.30.1), licensing and artifact hygiene: results in `release-deployment-report.md`.

## Residual Risks For The User (Round B)

- Not run: macOS and Windows installations and terminals; the merged Electron window (nothing it exercises changed); a real model under `config` (the load probe's model is emulated).
- A host call can block for up to 5 s on a stuck lock (accepted in SR-006); Node before 22.16 ignores the wait where the engine is a built server folder (documented).
- The host and `config` share a database only under the same `APP_ENV` (documented); for `configure` the engine entry loads before the minimum-version check (MP-B05, accepted).
- A new frozen export extends a contract Ryan froze in `DESIGN.md` rule 9 (DEC-007); the Solution Designer flagged it to him.
- An application dropped from its package while the server is stopped is never seen in a transition, so its secrets stay (`FU-007`).

## Follow-ups (Round B)

`follow-ups.md` holds sixteen rows for the Solution Designer to send; delivery sent none and added none this round (its Round A rows `FU-004` and `FU-005` and its `DR-002` row `FU-013` are already there).
- **Urgent, already sent to `/project_task_manager` on 2026-12-03:** `FU-005` (Round A's, delivery's: the demo-coverage spec counts a desktop build's `resources/` folder as source; re-marked urgent under the team's updated rule), `FU-009`, `FU-010`, `FU-011` and `FU-013`. `FU-013` (an architecture guard red on the base) is fixed on the base itself by autobyteus-725's `c3407672f4`, which delivery merged: the guard passes on the merged state (the architecture suite, 15 of 15 files), so that row can be closed.
- **Resolved in this ticket:** `FU-008` (setup wording, DEC-009), `FU-012` (the hidden prompt's bare Escape), `FU-014` (the web declares the frontend SDK for Round A's probe).
- **Open and not sent:** `FU-001`…`FU-004` (Round A's; `FU-004`, delivery's: nothing checks that the node access model's scenario IDs are unique), `FU-006` (the three later extensions, closed by decision), `FU-007` (an application dropped while the server is stopped keeps its secrets), `FU-015` and `FU-016` (the base's engine tests and this ticket's `application-config-engine.test.mjs` leave temp folders; non-urgent, change no result).

## Release (Round B)

- No release: none was asked for, and `RELEASE.md` makes none the default. `release-notes.md` now holds Round A's and Round B's notes for the next release; its "What you need to do" section goes into a beta's notes if a beta is cut.

