# API/E2E Revision Record — application-configuration-follow-ups (autobyteus-39)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer / `code-review-report.md` (CRR-002) / Round A, round 1 | SR-001, SR-002, ARCH-REV-001, IR-001, IR-002, CRR-001, CRR-002 | N/A | Pass / 95% |
| API-REV-002 | Code Reviewer / `code-review-report.md` (CRR-005) / Round B, round 1 | SR-004, SR-005, ARCH-REV-002, ARCH-REV-003, IR-003, IR-004, CRR-004, CRR-005 | N/A (first Round B result; Round A was `Pass` / 95%) | Fail / 89% |

## Revision Entries

### API-REV-001 — Round A baseline: application pages isolated from the node (real Electron, real Chromium, built server, whole integration suite)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/code-review-report.md` (CRR-002 Pass), round 1
- Triggering finding or case IDs: CRR-002 Pass; implementation handoff "Downstream Coverage Hints" and "Still Required": the Electron desktop run (AC-001…AC-007), the two escalation triggers, the AC-006 devkit run, the whole `test:integration`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, ARCH-REV-001, IR-001, IR-002, CRR-001, CRR-002
- Why this baseline or coverage/execution revision was recorded: first API/E2E validation of Round A; the design left the Electron-specific premises (`Origin: null` from the sandboxed frame, the desktop's credential attacher on that frame) and the maintained apps to this stage
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts` (built server, real worker and sockets; 8 cases; mutation-checked)
  - Added `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs` and the script `test:e2e:application-page-isolation` in `autobyteus-web/package.json` (promotes the implementation's IMP-11 and adds the top-level, reload and removal cases)
  - Updated `TESTING.md` with two general rules learned running Electron in a root container
  - Ticket-owned automation (not repository coverage): `probes/API-desktop-probe.mjs`, `probes/API-desktop-lib.mjs`, `probes/devkit-owner-credential-preload.mjs`
- Cases added, changed, removed, or rechecked: planned `API-01…API-06`, `API-10`, `API-11`, `API-12`, `API-20…API-26`; added `API-10m`, `API-21-top-level`, `API-23-extension`, `API-24-failload`; the plan's `API-40` (fresh-start build) was replaced by the release build command run on this commit (`API-20`, `BUILD_EXIT=0`), since no build-input path changed
- Commands, environment, fixture, or broader-validation delta: not applicable (first round). Environment: Linux aarch64 container, root for build and repository suites; Electron run as unprivileged uid 20391 with the Chromium sandbox on, in an owned Xvnc display; fake LM Studio model; devkit credential by preload

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all, including Plan Updates During Execution), `api-e2e-execution-coverage-report.md` (all), `api-e2e-test-progress.md`, `follow-ups.md` (FU-001…FU-003), `evidence/API-*`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`, overall final confidence 95% (every category 93–97%)
- New or remaining failure IDs: none. Pre-existing, out of scope, recorded: FU-001 (quarantined app, unreachable setup page), FU-002 (the devkit cannot authenticate), FU-003 (Electron's stderr names a failed frame URL); `NAS-07` and `NAS-29` (container)
- Recommended owner: `/code_reviewer` for proportional test-code review of the two new durable files; the Solution Designer for the follow-ups
- Remaining risks, blocked evidence, or untested scope: only Linux arm64 Electron was run; the model is emulated; the devkit's credential is attached by preload; the extension page was planted rather than installed from the signed catalog; the stderr line of FU-003

### API-REV-002 — Round B baseline: `autobyteus-app config`, secrets of gone applications, setup header (real terminal, host under write load, built Studio, rendered probe, whole integration suite)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-follow-ups/code-review-report.md` (CRR-005 Pass), Round B, round 1
- Triggering finding or case IDs: CRR-005 Pass; the implementation handoff's "Downstream Coverage Hints" and "Still Required": the TTY path, `config` under write load (the design's escalation trigger), AC-010…AC-012 in Studio, AC-013 rendered, the whole `test:integration`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004, SR-005, ARCH-REV-002, ARCH-REV-003, IR-003, IR-004, CRR-004, CRR-005
- Why this baseline or coverage/execution revision was recorded: first API/E2E validation of Round B
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (real pseudo-terminal, 8 cases; 4 red until F-1 is fixed) and its name in the devkit `test` script
  - Added `API-31` to `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (a deleted application folder, a single-application reload of a deleted app, a deleted package folder)
  - Added `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` and the script `test:e2e:application-setup-header`
  - Ticket-owned: `probes/API-B-config-load-probe.mjs` (a timing measurement, not a durable test)
- Cases added, changed, removed, or rechecked: planned `API-B01…API-B16`; `API-B15` (packaged devkit outside the repository, optional) `Not Tested`; the gated real-host shutdown E2E added to `API-B05`
- Commands, environment, fixture, or broader-validation delta: Round A's Electron build was not repeated (no shell change); my Round A build output under `autobyteus-web/resources/` and `electron-dist` was removed because the demo-coverage web spec reads it (FU-005)

#### Prior Failure Resolution

None (Round A had no open failure).

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Round B part), `api-e2e-execution-coverage-report.md` (Round B part above Round A's record), `api-e2e-test-progress.md`, `follow-ups.md` (FU-008, FU-009), `evidence/B-*`
- Prior result and confidence: N/A for Round B (Round A: Pass, 95%)
- Current result and confidence: `Fail`, overall final confidence 89% (requirement proof 85%, failure and edge-case evidence 80%)
- New or remaining failure IDs: F-1 (hidden prompt puts arrow keys, Delete, Ctrl-D and Ctrl-U into the secret; `Local Fix`), F-2 (busy lines while the host's agents work: 8 of 146 commands; the design's trigger; `Design Impact` for the Solution Designer)
- Recommended owner: F-1 implementation engineer; F-2 Solution Designer
- Remaining risks, blocked evidence, or untested scope: only Linux; the terminal was a pseudo-terminal in a container; the model of the load probe is fake; the packaged devkit outside the repository not run; the gated shutdown E2E cannot pass in this container (FU-009)

Keep prior entries. Add a new entry for later rework instead of rewriting history, except to correct a factual error.
