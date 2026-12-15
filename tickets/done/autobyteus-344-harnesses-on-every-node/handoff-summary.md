# Handoff Summary: autobyteus-344-harnesses-on-every-node

- Status: verified from the evidence (audited; only the merge's rerun plan ran), archived, finalized on `personal` (`4367a3156c`) and **released as beta `v1.5.17-beta.5`** on the founder's word (SR-005: REQ-013, AC-014, DEC-012). Codex is waived in the release smoke check: the test account hit its usage limit. Results are in the Release section below.
- Classification: `task_size=Large`, `architectural_risk=High`, reviewed route.
  - Architecture review ARCH-REV-002 Pass.
  - Code review: CRR-002 and CRR-004 Pass (CR-001 and CR-002 fixed); CRR-003 was the failure-origin review of API-10/NI-02.
  - API/E2E API-REV-003 Pass, 94%. Test review CRR-005 Pass.

## What Changed

- Every AutoByteus image node (Docker nodes, the Windows app's WSL node, computers) installs and updates its five agent runtimes itself: Codex, Claude Code, Antigravity, Grok Build and DeepSeek Harness.
  - The store is the node's own `<data>/agent-runtimes`, with one shim per command first on the server's `PATH` and a private Node for the npm-installed ones.
  - An update is checked before and after it switches. A version that does not start is rolled back and skipped. "Use previous version" swaps back and skips the version left.
  - Automatic runtime updates are on by default on image nodes and off on temporary computers. An update waits while that runtime's agents run.
- The image carries all five runtimes, dsh included (DEC-004), below the system-part marker, so `check-system-level` still passes at level 3.
- Launcher (bash and PowerShell):
  - new nodes get no `<node>-workspace` volume; existing nodes keep theirs;
  - an older launcher prints one line with the reinstall command;
  - the port test runs under pwsh.
- Desktop own node (Mac/Linux) and user installs: unchanged (AC-013).

## Integration

- `origin/personal` advanced from `76002e753d` to `2bd95c6998` (79 commits). Merged as `94f3d8bbbc`: no conflicts, and no file changed on both sides.
- Rerun plan (details in `release-deployment-report.md`):
  - cheap gates all pass;
  - the desktop build-only release run (API-02) reran because the base changed the Windows Linux layer (`Dockerfile.wsl`, `check-archive.sh`), which this ticket's image feeds;
  - everything else stands.

## Verification (audit)

- **AC-001**: built image, five installed (API-04: `VERSION dsh 0.3.0-rc.2`, store `bin` first on login PATH).
  - A real dsh turn, DEC-010 (a): `TURN_COMPLETED`, `AB344-DSH-OK` (API-11).
  - No-network start: the install fails with its reason (API-05b).
- **AC-002**: as `vncuser` (uid 1000), the first pass updated four and installed dsh, store owned 1000, `staging: []` (API-07 r2). This runs the old `:beta` image with the new server package, which is what a Windows node runs (it cannot get a newer image, F-13).
  - The new image's WSL archive was built and checked (API-02, rerun on the merged state).
- **AC-003**: real Computer Engine, DEC-011 (a). The temporary computer (CMP-01, checks off) and the kept one (CMP-09, automatic on) start with all five from the image; `Tests  9 passed` (API-12).
- **AC-004**:
  - an update waits while that runtime's agents run, then updates by itself (IMP-09 API-22, fake sources, as the design planned);
  - real concurrent updates all `SUCCEEDED` (API-10 r2);
  - start after a crash mid-install (API-10b).
- **AC-005**: broken newest Codex → `FAILED_CHECK`, 0.174.0 stays (API-05 NI-04).
- **AC-006**: "Use previous version" → 2.1.337 runs, 2.1.346 skipped `WENT_BACK` (NI-03); rendered page (API-04b screenshot).
- **AC-007**: automatic updates off → nothing installed (NI-01).
- **AC-008**: an upgrade keeps versions or newer and the logins (API-06).
- **AC-009…AC-012**: launcher and image review and tests (API-01, API-03, API-03b, IMP-13).
- **AC-013**: user installs unchanged (IMP-10).
- Not run: WSL on a real Windows PC and the packaged desktop window. The design's evidence plan covers them (uid-1000 run plus the archive job; the page in a dev window), so they are not accepted-risk DECs. DEC-010 and DEC-011 chose real runs, so no AC rests on an accepted risk.

## Release

- Beta `v1.5.17-beta.5`, tag on `f9183fc90b`: the release commit on `personal` after `ff73938c3b`. Workflow results, assets, image tags and the five-runtime check are in `release-deployment-report.md` ("Beta Release").

## Follow-ups

- FU-001…FU-005, for the Solution Designer to send. FU-004 is already Task autobyteus-842.
