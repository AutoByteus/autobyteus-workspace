# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases
- Scratch (mine): `/home/ryan-ai/hdd_drive/autobyteus_org/scratch-60-api-e2e/`; containers and images I create are named `ab60-e2e*`
- Lesson to apply: begin every message that calls a tool with one sentence; times written by command.

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-24 12:53 | API-R01 | Completed | Pass | IMP-01..08 reused; core code unchanged since 833b79e6de, extensions at b1a03e4 |
| 2026-12-24 12:53 | API-R02 | Started | | server integration: agent-tools/mcp and studio server http contract |
| 2026-12-24 12:55 | API-R02 | Completed | Pass | 4 files, 22 tests; evidence/API-R02-integration.log |
| 2026-12-24 12:55 | API-R03 | Started | | /home/ryan-ai/hdd_drive/autobyteus_org/scratch-60-api-e2e/r03.sh in background; log evidence/API-R03-server-e2e.log ('ALL DONE' at end) |
| 2026-12-24 12:56 | API-P01 | Started | | evidence/API-P01-display-change-probe.mjs in the Docker test desktop (2560x1600); R03 still running in background |
| 2026-12-24 13:04 | API-P01 | Completed | Fail | scale/rotate of the shared screen during a held session: next look fails once, next click lands elsewhere and answers done; monitor plug/unplug (other screen) is fine; evidence/API-P01-*.log |
| 2026-12-24 13:04 | API-P02 | Started | | two screens in the test desktop, share the second, pull it out |
| 2026-12-24 13:09 | API-P02 | Completed | Fail | share second screen, pull it out while held: next click answers done and presses on the unshared screen; look path and idle path give screenGone correctly; evidence/API-P02-*.log |
| 2026-12-24 13:13 | API-R03 | Completed | Pass | 9 files, 24 tests, CEL-01 in a container (path length); two runner mistakes of mine (scripted-CLI variable missing, script edited while running), both rerun; evidence/API-R03-*.log |
| 2026-12-24 13:14 | API-P03 | Started | | with API-P04 in one test desktop (ab60-e2e:run) |
| 2026-12-24 13:21 | API-P03 | Completed | Pass | X11 window: exact text, 10890 characters |
| 2026-12-24 13:21 | API-P04 | Completed | Pass | Ptyxis: exact lines with terminal true; refused not_pasted without it; evidence/API-P03-P04-apps.log |
| 2026-12-24 13:21 | API-P05 | Started | | GNOME's own lock screen in ab60-e2e:run with a stand-in display manager |
| 2026-12-24 13:35 | API-P05 | Completed | Pass | real GNOME lock path: 20 animated and 3 idle locks ended as locked; about 0.87 s of a 1 s window; headless GNOME does not end sessions on lock (noted); evidence/API-P05-*.log |
| 2026-12-24 13:37 | API-D01 | Started | | writing and running tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts |
| 2026-12-24 13:47 | API-D01 | Completed | Pass | 6/6; evidence/API-D01-* |
| 2026-12-24 13:47 | API-D02 | Started | | tests/integration/desktop-control/desktop-control-composition.integration.test.ts |
| 2026-12-24 13:50 | API-D02 | Completed | Pass | 2/2, mutation run fails as it must; evidence/API-D02-composition-integration.log |
| 2026-12-24 13:50 | API-R05 | Started | | server typecheck in background; module cycles, hygiene, licensing, web guards here |
| 2026-12-24 13:50 | API-R04 | Started | | fresh clone of the extensions commit |
| 2026-12-24 13:51 | API-R04 | Completed | Pass | 184/184, packed; evidence/API-R04-extensions-fresh-start.log |
| 2026-12-24 13:55 | API-R05 | Completed | Pass | typecheck PASS at baseline (first run found a type error in my new test, fixed); module cycles, hygiene, licensing, catalog, web guards pass; evidence/API-R05-* |
| 2026-12-24 13:57 | API-E01 | Started | | node with /.dockerenv inside the test desktop container; card and install refusal |
| 2026-12-24 13:58 | API-E01 | Completed | Pass | container reason on the card, no install button, install refused EXTENSION_NOT_AVAILABLE; evidence/API-E01-* |
| 2026-12-24 13:58 | API-E02 | Started | | node restarted without /.dockerenv; install from the catalog, Allow on the card, real GNOME prompt |
| 2026-12-24 13:59 | API-E02 | Completed | Pass | unmodified package installed from catalog, real prompt answered, record 600, allowed after restart with no window; evidence/API-E02-* |
| 2026-12-24 14:00 | API-E03 | Started | | native scripted model; the real Computer Use Operator definition as a team member: look, read, click, type, click, look |
| 2026-12-24 14:04 | API-E03 | Completed | Pass | one press each, exact text, picture reached the model, card names the Operator with Stop; evidence/API-E03-* |
| 2026-12-24 14:04 | API-E04 | Started | | top-bar stop during use, refused, node restart, still stopped, Resume on the card |
| 2026-12-24 14:04 | API-E04 | Completed | Pass | top-bar stop ends the session, refused until Resume also after a restart, no prompt after Resume; evidence/API-E04-* |
| 2026-12-24 14:05 | API-E07 | Started | | Stop on the card while an agent holds the screen |
| 2026-12-24 14:05 | API-E07 | Completed | Pass | card Stop ends the session, refused until Resume, no prompt; evidence/API-E07-* |
| 2026-12-24 14:05 | API-E05 | Started | | clipboard, file modes, logs, work journal; then Forget, Off, Remove |
| 2026-12-24 14:08 | API-E05 | Checkpoint | | idle end 120 s, Forget and old-token checks done; Off and Remove follow after API-E08 |
| 2026-12-24 14:08 | API-E08 | Started | | Cancel, interaction off, then Allow from the card |
| 2026-12-24 14:09 | API-E08 | Completed | Pass | card says Cancel / incomplete, nothing stored, Allow asks again; evidence/API-E08-* |
| 2026-12-24 14:09 | API-E05 | Completed | Pass | clipboard, modes, logs, journal, idle end, Forget, old token, Off, Remove; evidence/API-E05-* |
| 2026-12-24 14:10 | API-E06 | Started | | real Codex run (gpt-6.1-terra, medium) of the Computer Use Operator in a fresh container |
| 2026-12-24 14:12 | API-E06 | Completed | Pass | real Codex Operator did the click-and-type task in 41 s through the desktop tools and opened the pictures; pictures deleted at restart; evidence/API-E06-* |
| 2026-12-24 14:12 | API-E09 | Started | | missing system package named with its command; Check again; Chinese card |
| 2026-12-24 14:14 | API-E09 | Completed | Pass | missing package named with its command (en, zh-CN), Check again returns to Allowed; evidence/API-E09-* |
| 2026-12-24 14:18 | round 1 | Completed | Fail | API-P01, API-P02 fail; all other cases pass; report and API-REV-001 written; containers, image and scratch data removed |
| 2026-12-24 15:18 | round 2 | Started | | plan written: rerun P01, P02 first; VM cases V01-V06 new; scratch scripts as round 1; VM data under /var/tmp/ab60-vm-* |
| 2026-12-24 15:18 | API-P01 | Started | | round 2: probe in Docker test desktop on extensions 5d7fb8b; log evidence/API-P01-round2.log |
| 2026-12-24 15:27 | API-P01 | Completed | Pass | scale/rotate: a first click is refused and reaches nothing, the next look and click land right; plug/unplug of an unshared screen: actions keep working; evidence/API-P01-round2.log |
| 2026-12-24 15:27 | API-P02 | Completed | Pass | four variants: refused, only the warm-up Shift on the unshared screen, then screenGone; evidence/API-P02-round2.log |
| 2026-12-24 15:28 | API-R04 | Completed | Pass | fresh clone of 5d7fb8b: 184/184, packed; evidence/API-R04-round2.log |
| 2026-12-24 15:29 | API-D01 | Started | | on the server built from 62359603f4 |
| 2026-12-24 15:30 | API-D01 | Completed | Fail | evidence/API-D01-round2.log |
| 2026-12-24 15:30 | API-D02 | Started | | on the server built from 62359603f4 |
| 2026-12-24 15:30 | API-D02 | Completed | Fail | evidence/API-D02-round2.log |
| 2026-12-24 15:30 | API-D01, API-D02 | Checkpoint | | the two Fail rows above are my runner: corepack had no cache under the temp HOME and could not download pnpm, no test ran; rerunning with node_modules/.bin/vitest |
| 2026-12-24 15:30 | API-D01 | Started | | on the server built from 62359603f4 |
| 2026-12-24 15:33 | API-D01 | Completed | Pass | evidence/API-D01-round2.log |
| 2026-12-24 15:33 | API-D02 | Started | | on the server built from 62359603f4 |
| 2026-12-24 15:35 | API-D02 | Completed | Pass | evidence/API-D02-round2.log |
| 2026-12-24 15:36 | API-P03, API-P04 | Started | | ab60-e2e:run, extensions 5d7fb8b |
| 2026-12-24 15:37 | API-P03, API-P04 | Checkpoint | | probe exit=0; read evidence/API-P03-P04-round2.log |
| 2026-12-24 15:38 | API-P03 | Completed | Pass | X11 window exact, 10890 characters; evidence/API-P03-P04-round2.log |
| 2026-12-24 15:38 | API-P04 | Checkpoint | | keys ctrl+u refused "shared screen changed or is gone" on an unchanged terminal screen; not yet judged; reproducing (API-P07) |
| 2026-12-24 15:49 | API-P07 | Checkpoint | | fixed program: 0 refusals in 6 rounds each on still terminal, window, desktop; the P04 refusal needs a narrower condition; repeating P04 as written |
| 2026-12-24 16:25 | API-P07 | Completed | Pass | no refusal in over 1,100 actions: still screens, back-to-back keys, refused-paste loop, 8 and 32 busy loops, beside an app build; the one API-P04 refusal stays unexplained |
| 2026-12-24 16:25 | API-P04 | Completed | Pass | three unchanged reruns pass exactly; the first run had one refused keys call (cause not established) |
| 2026-12-24 16:31 | API-V01 | Started | | QEMU/KVM Ubuntu 26.04.1, GNOME 50.1, logged in at GDM; AppImage beta.2 built from core 62359603f4; scripts scratch-60-api-e2e/vm/, VM data /var/tmp/ab60-vm-round2 |
| 2026-12-24 16:36 | API-V01 | Completed | Pass | managed-install state in /opt, started from the app grid (app-autobyteus-managed scope); card from the signed catalog, installed, "Not allowed yet", no missing package on stock ubuntu-desktop-minimal |
| 2026-12-24 16:36 | API-V02 | Started | | Allow in the real portal window, then restart, log out and in, reboot |
| 2026-12-24 16:39 | API-V03 | Started | | Operator (Codex gpt-6.1-terra, medium) in the installed app: type a German line into TEST WINDOW and press BUTTON |
| 2026-12-24 16:41 | API-V03 | Completed | Pass | Operator switched to TEST WINDOW, one click on the field, exact German line, one press of BUTTON; all desktop tools succeeded |
| 2026-12-24 16:41 | API-V04 | Started | | real lock screen: Super+L while a session is held by the app |
| 2026-12-24 17:02 | API-V04 | Completed | Pass | real lock: idle-held and between two tool calls of one turn, log "session: locked", the next call says the screen is locked, no click while locked, after unlock it acts with no prompt and no Resume; the top-bar stop is a stop (card "Stopped by you", calls refused) until Resume |
| 2026-12-24 17:55 | API-V02 | Completed | Fail | restart, log out, reboot with the same app id work without a window; after the app id changes the permission is refused and dropped: seen after quit and start from the grid ('' to autobyteus-managed) and after a restart from the app's own scope (back to '') |
| 2026-12-24 17:56 | API-V06 | Started | | resolution changed in the VM while the app holds a session |
| 2026-12-24 18:03 | API-V06 | Completed | Pass | click from the old picture refused "nothing was sent", nothing reached the window; next look 1440x900; next click landed (presses 1 to 2) |
| 2026-12-24 18:04 | API-P06 | Started | | two screens in the Docker test desktop; the shared one moved to the other side while a session is held |
| 2026-12-24 18:06 | API-P06 | Completed | Pass | first click after the rearrangement refused "nothing was sent" and reaching nothing; the next look and click work at the new place; look-first variant exit 0 |
| 2026-12-24 18:12 | Round 2 | Completed | Fail | API-V02 (AC-002); P01 and P02 pass; documents, evidence and cleanup done |
| 2026-12-24 20:25 | Round 3 | Started | | plan written (SR-005, IR-003, CRR-005): recheck API-V02 first; then V05, V07, E02 to E05, E07, P08, P09 |
| 2026-12-24 20:30 | API-E02 | Completed | Pass | container journey on the built node, extensions 1b917e5: allow, app file 0644, grant under com.autobyteus.DesktopControl, restart with no window |
| 2026-12-24 20:31 | API-E03 | Completed | Pass | native team member, scripted model: look, open picture, click, type with umlauts and Chinese exact, two presses, card names the Operator |
| 2026-12-24 20:31 | API-E04 | Completed | Pass | top-bar stop, refusals, still stopped after a node restart, Resume, acts with no window |
| 2026-12-24 20:44 | API-E07 | Completed | Pass | card Stop while a session is held: session closed, agent refused, Resume, acts with no window |
| 2026-12-24 20:44 | API-E05 | Completed | Pass | logs hold no typed text, token or picture; idle end 120 s; Forget; old token not honoured; Off keeps permission and app file; Remove deletes store entry, folder and app file. E05c rerun twice: my script order, then my stale scripted-model case ids |
| 2026-12-24 20:45 | API-P08 | Completed | Pass | Ubuntu 24.04.5, portal 1.18.4 (no Registry): card notSupported, Allow opens nothing, look refused, no app file; same probe on 26.04 reads notAllowed |
| 2026-12-24 20:50 | API-V01 | Completed | Pass | started from Files; the app consent, Ubuntu password and installer put beta.2 into /opt; card install and Allow; app file written before the prompt; grant under com.autobyteus.DesktopControl with the server in dbus.service |
| 2026-12-24 21:04 | API-V03 | Completed | Pass | the Operator typed the German line exactly and pressed BUTTON once; permission window in 0 of 1080 pictures |
| 2026-12-24 21:04 | API-V02 | Started | | first app-grid start done: acted with no permission window, scope app-gnome-autobyteus-managed (before: dbus.service) |
| 2026-12-24 21:04 | API-P10 | Started | | |
| 2026-12-24 21:17 | API-P10 | Completed | Pass | probe answered: empty or short view also on a chat with no desktop tool, records complete: not Desktop Control; FU-009 extended |
| 2026-12-24 21:32 | API-V02 | Completed | Pass | six starts (installer, app grid twice, terminal, after logout, after reboot), different node scopes, each acted with no permission window; grant stays com.autobyteus.DesktopControl; app grid shows one AutoByteus |
| 2026-12-24 22:06 | API-V04 | Completed | Pass | real lock held and mid-turn, unlock, act with no window; top-bar stop refused, still stopped after an app restart, Resume, acts; wording risk for an in-flight action recorded as FU-012 |
| 2026-12-24 22:14 | API-V05 | Completed | Pass | real update beta.2 to beta.98 by the app updater and managed writer on the loopback origin; installed file equals the new build; grant kept; acted with no permission window |
| 2026-12-24 22:20 | API-V07 | Completed | Pass | Remove while a session was held: grant, record, app file, folder and program gone; reinstall asked GNOME again; acted afterwards |
| 2026-12-24 22:21 | API-P09 | Started | | 5 idle and 5 loaded sessions of 100 calls in the virtual machine |
| 2026-12-24 22:35 | API-P09 | Completed | Pass | 1000 calls, 0 without success, 0 over 1 s, slowest 0.49 s; loaded half at load up to 12 on 6 processors |
| 2026-12-24 22:35 | API-D01 | Completed | Pass | read as a later runner: fixed a teardown hang when the build is missing (480003c013); 6 of 6 |
| 2026-12-25 00:02 | API-R07 | Started | | |
| 2026-12-25 00:03 | API-R07 | Completed | Pass | 6 files, 45 tests |
| 2026-12-25 00:03 | API-V08 | Started | | released beta.5 on the virtual machine |
| 2026-12-25 00:16 | API-V08 | Completed | Pass | released beta.5: Desktop Control shows Needs a newer AutoByteus, no Install; other five installable |
| 2026-12-25 00:16 | API-V09 | Started | | |
| 2026-12-25 00:27 | API-V09 | Completed | Pass | Off SFS with share removed on merged build; helper unlink at Remove; files unchanged |
| 2026-12-25 00:28 | API-V10 | Started | | merged build on the VM: install, Allow, Operator types and presses, restart, Off, Remove |
| 2026-12-25 00:34 | API-V10 | Checkpoint | | installed, allowed, first Operator run pressed and typed with no prompt; session held, running V12 now |
| 2026-12-25 00:34 | API-V12 | Started | | quit the app while the session is held |
| 2026-12-25 00:34 | API-V12 | Completed | Pass | app and session program gone 1 s after quit; sharing sign gone |
| 2026-12-25 00:39 | API-V10 | Completed | Pass | install, Allow, press+type, restart, act with no prompt, Off, Remove on merged build |
| 2026-12-25 00:39 | API-V11 | Started | | Voice Input, Computer Engine, Tailscale, Your VPN on the merged build: install, Off, restart, Remove |
| 2026-12-25 01:01 | API-V11 | Completed | Pass | 4 published extensions: install, Off, restart, Remove; folders gone |
| 2026-12-25 01:01 | API-R06 | Completed | Pass | implementation IMP-19..23, 25, 26 reused; ran on 6efea588d4 / extensions 72e6baf, product code unchanged since |
| 2026-12-25 01:01 | API-V13 | Started | | Chinese card on the merged installed app |
| 2026-12-25 01:05 | API-V13 | Completed | Pass | six card states in Chinese on the installed app; removed afterwards; codex link removed |
| 2026-12-25 01:10 | report | Checkpoint | | report, revision record, investigation note written; next commit, reflection, handoff |
| 2026-12-25 05:47 | API-R08 | Started | | implementation IMP-27..33, checking headers and lines |
| 2026-12-25 05:47 | API-R08 | Completed | Pass | IMP-27 to IMP-33 logs name 118d3ddc72 / 426a2e4 and show their pass lines |
| 2026-12-25 05:50 | API-V15 | Completed | Pass | install, Allow, agent acts, restart, acts with no prompt, Off+restart, On, Remove while never loaded (Started row not written before the run) |
| 2026-12-25 05:50 | API-V14 | Started | | published beta.7 AppImage in the test desktop |
| 2026-12-25 05:52 | API-V14 | Completed | Pass | beta.7 running app: Needs a newer AutoByteus, no Install, server refuses; six published cards unchanged |
| 2026-12-25 05:53 | report | Checkpoint | | report, revision record, investigation header written; next commit, secret gate, handoff |
