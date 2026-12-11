# WIN-01, WIN-02, WIN-03 — AC-002 on real Windows (API/E2E, autobyteus-790), 2026-12-11
# Run: https://github.com/AutoByteus/autobyteus-workspace/actions/runs/48842821394
#   diag branch diag/autobyteus-790-windows-start at 320e2712c9 (workflow + helpers: ../diag-round5/)
# Machine: GitHub windows-latest = Microsoft Windows Server 2025 Datacenter 10.0.26100, x64, user runneradmin
# Installed: the windows-x64 installer of build-only release run 48838638682 (codex/autobyteus-790-windows-start-failure
#   at aa15f2f287), sha256 51e6269fb5b9523cb2034dbd9829780b3ca7038affdf2e85fa9a9af56419aa34, per-user silent NSIS (/S)
#   (its version label is 1.5.16-beta.4 because the branch did not bump it; the hash identifies the build)
# Quit: taskkill /PID <main> without /F (WM_CLOSE to the app windows, as closing the window does)
#
# Folders (artifacts of the three jobs; app-data-migration logs removed as noise):
#   logs-a-fresh/      WIN-01  fresh data: start 1, quit, start 2 on the same data, quit
#   logs-a-fresh-hook/ WIN-02  same, with ../../diag-hook.mjs in the installed server (autobyteus-790-diag.txt)
#   logs-b-upgrade/    WIN-03  published 1.5.15 installed + started, quit, fixed build installed over it, started, quit
#   summary.txt = the helper's per-step record; logs-server.log = server.log (appended over all starts);
#   logs-app.log = app.log of the LAST app start only (the shell opens app.log with 'w' at each start)
#   run.log = the full workflow log
#
# HARNESS DEFECT (not a product failure): Start-AndWait read app.log from the line count before the start, but the
# shell rewrites app.log at each app start, so the second start in WIN-01/WIN-02 was reported "outcome=timeout" and
# the jobs' Verdict step failed. The logs show both second starts listening and healthy (lines below).
#
# Look for:
#   WIN-01 start 1: summary.txt "START[a-fresh-start-1] outcome=listening after 22s"; "Server listening on 0.0.0.0:29695"
#          quit 1: "QUIT[a-fresh-quit-1] mode=graceful main_exited_after=1s app_processes_left=0 server_exit_code=0"
#          start 2: logs-app.log l.1 "18:06:51.930Z ... Application started", l.136 "18:06:57.479Z ... Server listening
#                   on 0.0.0.0:29695", l.156 "Server health check successful, server is ready"
#          quit 2: logs-app.log l.319 "Server process exited with code 0"; summary "QUIT[a-fresh-quit-2] mode=graceful"
#   WIN-02 autobyteus-790-diag.txt: "send(\"autobyteus.embedded-server.shutdown.v1:ready\") called" then
#          "send callback after 5355 ms error=none" (start 1, all migrations) and "send callback after 980 ms error=none"
#          (start 2); no "a 250 ms timer fired" line; at each quit "send(...:complete)", "process.exit(0)"
#          start 2: logs-app.log l.135 "Server listening on", l.155 "Server health check successful"; l.318 exit code 0
#   WIN-03 summary.txt "START[b-1.5.15] outcome=exited after 8s" with "Server process exited with code 1"
#          "DATA[b-after-1.5.15]" and "DATA[b-upgrade-after-fixed-install]": same .env sha256 08210c27… and
#          db\production.db sha256 5a7e1643… (the installer kept the data folder as is)
#          logs-app.log (the fixed start): no "first-run initialization", l.42 "No pending migrations to apply.",
#          l.144 "Server listening on 0.0.0.0:29695", l.164 "Server health check successful", l.1046 "Server process
#          exited with code 0"
#   All jobs: no "Shutdown IPC" line in any app.log, server.log or summary.txt
#   WIN-03 only: 5 "Health check failed ... timeout of 5000ms exceeded" 18:09:35–18:09:45 after the start, and
#          "EXTENSIONS_CATALOG_UNREACHABLE ... TimeoutError" at 18:09:53; quit took 14 s (still exit 0) — FU-003
