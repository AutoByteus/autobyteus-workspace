# Handoff Summary: Computers without Docker, slice T-1 (macOS, Apple silicon) (autobyteus-770)

## State

**T-1 is delivered (round `DR-001`) and the ticket is closed and archived (round `DR-002`, 2026-12-12).** The founder's DEC-013 moved the Linux part (UC-011, REQ-011, AC-010) to its own Task on the Linux node (`linux-slice-handoff.md`, FU-770-08), so this ticket closes with T-1 and its folder is in `tickets/done/`. No release was cut: the founder's requirements say "no release in this ticket" and RELEASE.md's default is no release. **Finalized:** `personal` merged at `fb93de87c9`, the extensions repository's `main` at `ac4ed3d` and the skills repository's `main` at `9473526` (pull request #16); the user's three checkouts are fast-forwarded. The finalization states and the cleanup are in `release-deployment-report.md` › Repository Finalization and › Final Status.

- `task_size` Large, `architectural_risk` High, route `Code Review`: architecture review ARCH-REV-001 Fail, -002 Pass (SR-006), -003 Pass (SR-007), -004 Fail (narrow, on SR-008), -005 Pass (SR-009), source review CRR-001…004 (Pass, 10 in every category), API/E2E `API-REV-001` Fail, `API-REV-002` Pass, `API-REV-003` Pass at 95%, test-code review CRR-005 Fail (two comment findings), CRR-006 Pass.
- Three repositories (T-1 is built in all three):
  - this repository, ticket branch `codex/autobyteus-770-computers-without-docker` (code `5c8e5f0a48`), the API/E2E branch `codex/autobyteus-770-api-e2e` fast-forwarded in (`bdfb34a56d`), then `origin/personal` `7a2d6fab58` merged (`c9837276d2`, no conflicts);
  - `AutoByteus/autobyteus-extensions`, branch `codex/autobyteus-770-computer-engine` (`ac4ed3d`): the `computer-engine` package 1.0.0 and the README release order;
  - `AutoByteus/autobyteus-skills`, branch `codex/autobyteus-770-computer-engine` (`6145f6a`): the `autobyteus-computers` skill's refusal table.

## What The Change Does

- **Computers run only in the Computer Engine**, an extension (`computer-engine`, a new role, extension contract version 3) that brings a small Lima (vz) Linux virtual machine with Docker Engine inside, from pinned and SHA-256-checked downloads, with no administrator password and no restart. Docker Desktop is no longer used for computers, even when it runs.
- **The engine runs only while a computer needs it:** it starts with the first `create_computer`, stops after the last removal and at node stop. A computer sees its own workspace folder (writable) and its shared folders (read-only); the agent's browser and commands run in the container in the VM, never on the Mac.
- **One refusal:** `COMPUTER_ENGINE_UNAVAILABLE` (replacing `COMPUTER_DOCKER_UNAVAILABLE`) with what to do in Settings → Extensions; `COMPUTER_PLATFORM_NOT_SUPPORTED` names why where the extension is not offered (Intel Mac, Windows, a node in a container).
- **Off, Update and Remove at any moment** (SR-008, SR-009): core lets go of the engine before its provider stops (`ExtensionManager.onStopping`, awaited and bounded), the package's stop cancels a start, Remove and Update act only after a finished stop; the computers go with reason `computer_engine_stopped` (reported to applications).
- **One-time cleanup:** the sealed migration `20261211_remove_docker_desktop_computers` removes the records, `computer` peers and containers the released app left in Docker Desktop (result folders stay; Docker answering late or not at all is handled with a warning that names the containers).
- The Extensions card states the download and disk cost before Install; the container reason now takes the extension's name.

## Verification

Evidence judged **sufficient** (the table is in `release-deployment-report.md` › Verification). Every critical acceptance criterion is directly proven on the merged build's code by the API/E2E real-VM run (CEL-01…13, PLC, RDC, CMP, CFA) and the reused implementation checks. I opened the result files for CEL-01, -02, -03, -04, -10, -11, -12, -13, RDC-01 and RDC-03, the suites' run logs and the final machine check, and read the process listings: `hostDockerCalls: []` throughout, no `limactl` or host agent left after any Off, Update or Remove during a boot. Final confidence 95% with every category at 95%.

After merging the base I ran the rerun plan (`release-deployment-report.md` › Initial Delivery Integration Refresh): both typechecks at their baselines, codegen, contract-dist and the web guards; 190 server unit files and 22 web spec files; the integration and contracts tests; the server build and the extensions, computers, applications, shutdown and migration E2E folders; and the one live suite the base's change reached (CFA). **All of it passed**: group 1 (cheap gates) at their baselines, H1 190 files and 1498 tests, H2 7, H3 15, H4 22 files and 79 tests, the server build, K3 `25 passed | 15 skipped` files and `104 passed | 64 skipped` tests, and CFA 11 of 11 on a real VM (`evidence/delivery/`). CFA's first run on the new engine failed 5 of 11 because CFA-01's 180 s wait ended while the engine was still pulling the 4.7 GB image under load 50 (FU-770-07's first-pull wait; the other four failures follow from it); the rerun with the image cached passed all 11, and both runs are kept.

## Accepted Risks And Not Tested

- No `DEC-*` row accepts an unverified criterion.
- **AC-001 on a clean macOS account** (quarantine, the virtualization entitlement on a first run): only the user can check it (a new account needs an administrator). It is an open user check for the founder before the package is released; it is not a gate for this merge, which ships nothing. See `release-deployment-report.md` › Verification.
- **AC-010 (Linux):** not in this ticket (DEC-013): the Linux Task on the Linux node, from `linux-slice-handoff.md`.
- **C-15's millisecond window** (a host agent launched but without its pid file yet): real use cannot aim at it; Remove at `limactl start` and Update with the host agent up both left nothing within 50 ms.
- **FU-770-07 (R-B):** the first computer on a fresh engine takes about two minutes on a quiet machine (the pull of the 4.7 GB desktop image), longer under load: an agent whose tool call gives up at 60 s gets no answer, and delivery's first CFA run on a new engine hit the same wait (CFA-01's 180 s, load 50).
- The 739/752 suites reach the engine through a stand-in provider (the real provider's lifecycle is CEL's); Docker Desktop's own CLI output is not listed (DEC-012: never touched).

## Open After This Ticket

- `follow-ups.md`: FU-770-01, -03, -04, -06, -07 are open (the Solution Designer sends them when the ticket leaves the team; -06 was sent urgently in round 1: the runner passes the step on the base, run 48891613383, see the row's delivery check); FU-770-02 and FU-770-05 are already sent.
- Held for the founder's yes (rule files): TESTING.md § Computers and § Fresh-Start Build; one RELEASE.md addition. Wording in `release-deployment-report.md` › Proposed guide fixes.
- Release readiness, all on the founder's word: the app with this change, then the package `computer-engine-v1.0.0`, then its catalog entry (the extensions README's order); the SDK release that carries the new removal reason (`computer_engine_stopped`); the skill's pull request is merged with the delivery.

## Archive (DR-002)

- The ticket folder was moved to `tickets/done/autobyteus-770-computers-without-docker/` and brought onto `personal` as a documents-only change; the finalization states are in `release-deployment-report.md` › Archive Round (DR-002). The follow-ups are the PM's Tasks (autobyteus-800 Linux, -802, -803, -804), and the founder's open checks (AC-001's clean-account Install, the TESTING.md and RELEASE.md wording) are in Task autobyteus-801.
