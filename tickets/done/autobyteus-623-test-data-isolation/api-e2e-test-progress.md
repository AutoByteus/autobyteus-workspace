# API/E2E Test Progress — autobyteus-623

| Time | Case | Status | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-02 09:42 | setup | Completed | — | clone a28445e787: frozen install, server build, integration prerequisites, nuxi prepare (env -i) |
| 2026-12-02 09:45 | API-623-01 | Completed | Pass | probe in tests/e2e and tests/real-release from a polluted parent: 8 live-data variables absent (DATABASE_URL = the test db set by prisma-env), kept knobs and the RUN_ gate present; red with fb5ee68322's setup (all 8 visible) |
| 2026-12-02 09:47 | API-623-02a | Completed | Pass | polluted: data-folder-state-locations (AC-002) 1/1, server-settings 12/12; made-up folder empty; autobyteus-server-ts/db absent |
| 2026-12-02 09:50 | API-623-09 | Completed | Pass | bash launcher offline tests 64 / 3 skipped (REQ-012 non-Windows half) |
| 2026-12-02 09:48 | API-623-03 (first run) | Stopped | — | my setup: Playwright's browser cache under the fresh HOME; blocked probe's --kept prerequisite; stopped and rerun |
| 2026-12-02 10:21 | API-623-03 | Completed | mixed | token-statistics-ui Pass; memory-search Pass 23/23; blocked-team-root-reason Fail; delegated-launch-defaults 7/8 (LRL-001 Fail); agent-runtimes-settings ARP-11 Fail; model-routing-settings 5 Fail; extensions-page not run (--extensions-repo missing) |
| 2026-12-02 10:24 | API-623-03 reruns | Completed | Pass | LRL-001 alone Pass; extensions-page (fresh output dir, a throwaway extensions clone) Pass |
| 2026-12-02 10:37 | API-623-03 base compare | Completed | pre-existing | on fb5ee68322: blocked-team-root-reason, ARP-11, MRP-01/02/04/05/06 fail identically → FU-623-04; LRL-001 order dependency → FU-623-05 |
| 2026-12-02 10:44 | macOS build | Completed | — | `pnpm build:electron:mac` at a28445e787, exit 0 |
| 2026-12-02 10:45 | API-623-05 (isolation probe) | Completed | **Fail** | E2E-PKG-001 "Prepared environment did not preserve OPENAI_API_KEY": the probe still expected the pre-623 rule (main keeps the caller env); a test this ticket made untrue |
| 2026-12-02 10:45 | API-623-06 (isolated-app probe) | Completed | Pass | isolated-app-lifecycle probe passed |
| 2026-12-02 10:47 | API-623-05 (probe updated) | Completed | Pass | electron-launch-profile-probe updated to REQ-004 (main keeps the baseline, never the caller's keys/settings/locations): E2E-PKG-001…005 Pass; with fb5ee68322's launchEnvironment.mjs → Fail naming the 10 leaked keys |
| 2026-12-02 10:58 | API-623-07 | Stopped | — | INC-4: the launcher's `upgrade --all` recreated the founder's three real nodes; restored ~11:05 with his OK; no Docker command since (Solution Designer) |
| 2026-12-02 11:20 | Round 1 | Blocked | — | waiting for the founder's agreement to use Docker (API-623-07, API-623-08); TESTING.md rule moved into the 623 worktree; superrepo TESTING.md restored |
| 2026-12-02 11:23 | DEC-012 | Started | — | before listing recorded |
| 2026-12-02 11:31 | API-623-08 | Completed | Pass | Linux: isolated basic_text + window, no item; no-xauth X refused; direct-e2e basic_text; direct-production gnome_libsecret + "Chromium Safe Storage" item |
| 2026-12-02 11:32 | API-623-07 | Completed | Pass | image on released data: same production.db (inode, marker), DB_TYPE/DATABASE_URL/LOG_DIR retired, no DB_TYPE env |
| 2026-12-02 11:34 | DEC-012 cleanup | Completed | — | api623 images and the old linux probe image removed; after listing = before (containers, volumes) |
| 2026-12-02 11:40 | Round 1 | Completed | Pass | 95% |
| 2026-12-02 | Round 2 (IR-005) | Started | — | reuse IMP-24…27 (same content, judgeable evidence); static helper trace; TESTING.md vs REQ-013 |
| 2026-12-02 | API-623-10 | Completed | Pass | every launcher subprocess call in the launcher tests uses `fake_docker_environment`; the others override `docker` with a shell function and have no docker on PATH, are node socket clients, or parse PowerShell only |
| 2026-12-02 | API-623-11 | Completed | Fixed | TESTING.md allowed single-node launcher commands on the real daemon (contradicts REQ-013 / DEC-012): aligned |
| 2026-12-02 | Round 2 | Completed | Pass | 95% |
