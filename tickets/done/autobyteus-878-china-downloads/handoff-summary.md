# Handoff Summary: autobyteus-878

State: **released** (2026-12-30): website `v1.0.56` and app beta `v1.5.22-beta.11`, without an iOS build. Mirror file
check still open. Releases and runs: `release-deployment-report.md`, "Final State".

## What this delivers

- Website: a download from a mainland China address comes from our download server when it holds that exact file,
  from GitHub otherwise.
- Windows app: in mainland China it takes its Linux system from the faster of the two; elsewhere GitHub only, with no
  contact with the download server. A broken download goes on where it stopped.
- Server: a script and timer copy the newest three stable releases from GitHub and check each file.

## Classification and route

- `task_size` Medium, `architectural_risk` High, reviewed route.
- Requirements SR-008, decisions to DEC-009; source review CRR-003 `Pass`; API/E2E API-REV-002 `Pass` 95.3%;
  test-code review CRR-004 `Not Applicable`.

## Verified

- On the real server: every other service, port and site answers as before; certificate test renewal passes; 0.68 MB/s
  with the first copy also running; ten `HEAD` requests from the website's host under 2 s; one 144 MB file whole over
  HTTPS with GitHub's SHA-256.

## Still open

- The first copy finishes after the releases; then all 27 files are checked against GitHub's sizes and SHA-256.
  A file that has not arrived comes from GitHub.
- iOS: six UI tests failed in the runner's simulator, so this beta has no TestFlight build. No iOS file changed; the
  user accepts it.

## Not proven, to say in the result

- Speed at a home connection in China (ASM-001).
- The mirror path inside the packaged app (it needs the released website and a China address).
- macOS builds were not run on the ticket branch before the merge (no runner then); the beta release built both.
- Sleep during the download on a real PC: accepted unverified (DEC-007), checked before the next stable release
  (FU-878-03, the beta may be used).
- The beta's Linux system comes from GitHub everywhere: the download server holds stable releases only.

## For the Solution Designer

- `follow-ups.md`: FU-878-03, FU-878-05, FU-878-06, FU-878-07 to be sent when the ticket leaves the team.
