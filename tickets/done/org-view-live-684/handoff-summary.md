# Handoff Summary — org-view-live-684 (autobyteus-684)

## Summary Meta

- Ticket: `org-view-live-684` (Project Task `autobyteus-684`, urgent): an Org started from its own view showed nothing usable until reopened; phone probe cases MSP-82 and MSP-87 had been red since 2026-11-24.
- Date: `2026-12-01`
- Classification: `task_size: Small`, `architectural_risk: Low`.
- Route: direct (implementation IR-001 → API/E2E API-REV-001 Pass 96% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`.
- Current Status: `Verified from evidence / finalized on personal; no release` (the commits are in `release-deployment-report.md`).
- Branch: `codex/org-view-live-684`, base `origin/personal` @ `b835c56f5c`; delivery merged `origin/personal` @ `88cdace762` (9 commits of autobyteus-685 Round A) as a clean merge with no file changed by both sides. The fix is `49f35eda9a`; the durable desktop case `90add8bdb7`.

## Delivery Summary

- **Cause (measured by the Solution Designer, `investigation-notes.md` §3):** an Org's pending-send registry in `agentOrgContextsStore` was an untracked `Map`. `accessFor` derives a member's composer access from it, so a send's start and end were invisible to the composer; the composer only re-evaluated when some other tracked state changed. When a unit's liveness change published an in-band snapshot during the send, the composer re-evaluated once, saw the pending send, went `read_only`, and then never saw the send end: Stop stayed disabled, Send never returned, until the view was reopened. The server's snapshot is correct and needed; the defect was the web (DEC-001).
- **Fix (`49f35eda9a`):** the registry is a `shallowReactive(new Map(...))`; every use (`has`, `get`, `set`, `delete`, `keys`) is unchanged. One line in one store, plus its spec.
- **Tests:** the store spec in `agentOrgComposerSubmission.spec.ts` (fails on the base: `expected 'live' to be 'read_only'`; passes with the fix) and a new durable desktop case `MSP-684-1` (`tests/e2e/desktop-org-composer-cases.mjs`, run by the phone probe), whose control with the base store fails as it should.
- Docs: `agent_execution_architecture.md` states that `accessFor` reads the pending-send registry as tracked state (`docs-sync-report.md`).

## Verification Summary

- Verified from evidence by delivery. No user check is needed: AC-001, AC-002 and AC-003 are directly proven.
- Key evidence (under `evidence/API/` unless named):
  - AC-001: `API-01-spec.log` `Tests 26 passed (26)`; `IMP-01-spec-and-web-checks.log` shows the new spec failing on the base with `expected 'live' to be 'read_only'` and passing with the fix.
  - AC-003: `API-02-msp-684-1.log`: a never-started Org opens on the desktop in its own view; the planner's first message starts it; the member's turn is held on a tool call until the case creates a file. Stop is enabled 199 ms after the send, the turn ends by itself, Send returns 315 ms later, and a second message from the same composer runs and ends (Stop, then Send). The control with the base store (`API-02-msp-684-1-base-control.log`): `Stop offered and enabled while the member runs its first turn` fails; Stop is shown but disabled for 62 s and Send never comes back.
  - AC-002: `API-03-whole-phone-probe/` (the probe JSON): 121 cases, none failing, including MSP-82 (55.9 s), MSP-87 (11.3 s) and MSP-684-1; the phone bundle was rebuilt after the fix.
- Integrated state (`evidence/DEL-post-integration/`): install exit 0; both typechecks at baseline (web 85/35, server 971/298); 127 web spec files (1253 tests) in `services/agentOrgExecution`, `stores/__tests__` and the probe's case-ID spec pass; the server and the phone bundle rebuilt from the merged state; MSP-82, MSP-87 and MSP-684-1 `Pass` on that build (`DEL-02`: MSP-684-1 Stop enabled 355 ms after the send, Send back 168 ms after the turn ended, a second message answered), with a screenshot of the planner Running and its red Stop button.
- Final confidence 96% (API-REV-001), no category below 94%.
- Secret Gate and artifact hygiene: see the release/deployment report.

## Residual Risks For The User

- **Electron's packaged window was not run.** The renderer is the same and no Electron code changed.
- **The runtime is scripted** (the scripted AGY CLI, no model), so the turn lengths are the test's.
- The probe case waits for button states by sampling; on a slow machine the first state can come later (here Stop enabled in 0.2–0.4 s at load ~65).

## Follow-ups

`follow-ups.md`: FU-684-01 (the stop probe's frame capture leaves out `ROOT_EXECUTION_EVENT` frames, which misled autobyteus-654's FU-003 diagnosis) and FU-684-02 (a red phone probe case that a delivery calls "known" can hide a regression for days: MSP-82 and MSP-87 were red from 2026-11-24 until this ticket); the Solution Designer sends them. autobyteus-654's FU-003 is resolved by this ticket. Docs sync found none.

## Release

- No release. Not asked for, and RELEASE.md's default is no release. `release-notes.md` holds the user-facing note for whichever release includes this change.
