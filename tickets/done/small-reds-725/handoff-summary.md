# Handoff Summary — small-reds-725 (autobyteus-725, Round A)

## Summary Meta

- Ticket: `small-reds-725` (Project Task `autobyteus-725`, Round A). It carries autobyteus-714, 715, 711 and the PM's A4, a set of reds in gated suites and probes that might each hide a product defect. Rounds B and C are written by the Solution Designer after Round A is finalized; RC-12 and the Team idle schedule (C1) belong to Round C (DEC-A5).
- Date: `2026-12-03`
- Classification: `task_size: Medium`, `architectural_risk: Low`.
- Route: direct (implementation IR-001 → API/E2E API-REV-001 `Fail` 83.1% (F-01) → code reviewer failure-origin CRR-001 (`Local Fix` CR-001) → implementation IR-002 → API/E2E API-REV-002 `Pass` 92.9% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`. (The failure-origin report says a test review follows; the direct low-risk route has none, and API/E2E's handoff rules sent the Pass to delivery. Delivery follows the classification and does not reclassify.)
- Current Status: `Verified from evidence / finalized on personal; no release` (the commits are in `release-deployment-report.md`).
- Branch: `codex/small-reds-725`, base `origin/personal` @ `cea3d26c5b`; the base had not moved, so delivery made no merge. Commits: `056f117a23` (the Round A tests), `0c194c32f8` (API/E2E round 1), `925d712635` (CR-001, RC-13), `a10a51494b` (API/E2E round 2); the code reviewer's two reports were untracked and are committed with the ticket.

## Delivery Summary

- **Test code only, no product source** (`git diff cea3d26c5b HEAD -- autobyteus-server-ts/src` is empty; 21 files). Each item's cause is named:
  - **A4 (the PM's, first):** `work-journal-run-updater.test.ts` N1 failed because autobyteus-695 made `origin` required on every `TURN_STARTED`, and test fixtures built the event without it. Every product producer sets it (read by the Solution Designer, DEC-A4). `origin` was added on 51 sites in 15 files; N1 is 6/6; the whole server unit suite was run once, with no other red. What a missing `origin` would do (the event is delivered, but the input stays unattached and the next input stays queued, silently) is recorded as a Round C design note (FU-002).
  - **A2 (715):** both Team cells of the credential-proxy suite sent on `/ws/agent-team` before `CONNECTED`, so the lead's turn never ran. They now wait for it. The product is fine: the lead's turn runs with the variables and the helper's does not.
  - **A3 (711):** the Org runtime-switch probe read Org members from a file shape that changed (`units`) and waited for turns by event. It reads `units` and waits by `/ws/run-status`. **Switching an Org member's runtime works today**, for an Org's direct agent and for an Org Team's member (RSM-01..07).
  - **A1b (714, two load-sensitive reds):** `os-file-event-probe.test.ts:33` and DCF-E2E-007 had the same root: a fresh FSEvents stream starts late, and a write made before it is up is never delivered. The shared probe now rewrites its sentinel every 500 ms until the watch reports it, and the tests take their waits from `os-latency-under-load.ts`.
  - **A1 (714), RC-13 only:** the remote-delegation case's restart wake. Since 638 a node's boot restore relaunches the roots a person had running, so under load the restore could win and the case counted it as the wake. After CR-001 the owner stops those roots before each alpha stop, asserts that alpha's running-run record holds neither, and counts launches after `start()` again, so only the reply or the Team link can wake them (247 AC-304).
- **One product defect found, not fixed here (autobyteus-727, FU-001):** after a delivered message to a switched Org member, the page shows "The connection to the node was lost while sending" and leaves the text in the composer. The message was delivered and answered. The Team member has no banner.
- Docs: none changed (`docs-sync-report.md`); FU-003 proposes a `TESTING.md` rule.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion is directly proven. Delivery opened the logs and receipts, read both screenshots, ran its own scan of `TURN_STARTED` publishers in the tests, and ran the three unit files closest to the changes on the committed tree.
- Key evidence (under `evidence/`):
  - AC-A4: `IMP-A4-01` (N1 `Tests 6 passed`), `IMP-A4-02` (the whole unit suite: `1163 passed | 5 skipped` files, `9690 passed | 9 skipped` tests, exit 0, started at load 24). Delivery's scan found 15 run-event sites in the tests, 8 with `origin` nearby; the other 7 are Team and application stream wrappers or a converter assertion that never reach a run's input lifecycle, the only caller of the resolver that throws.
  - AC-A2: `IMP-A2-01` (`7 passed | 6 skipped`; the fake GitHub, a made-up token, the vault not read) against `IMP-A2-02`, the control with no wait (`2 failed | 5 passed`: both Team cells red after 90 s).
  - AC-A3: `IMP-A3-01` (RSM-01..RSM-07 `Pass`) and two screenshots read by delivery: the Org direct member after its switch shows the runtime-changed row, the answered message and the 727 banner; the Team member shows no banner.
  - AC-A1b: `IMP-A1b-01` (probe test `4 passed`), `IMP-A1b-02` (the live-refresh suite `10 passed`, DCF-E2E-007 included, at load 38).
  - AC-A1 (RC-13): `IMP-CR001-02`, the whole two-server file: `61 passed (61)`, exit 0, started at load 11.35 (the Task's bound is 20); RC-13 14.4 s; alpha's log shows "Running runs after the restart: 7 / 7 / 9 / 18 brought back", so the record assertion is not empty. RC-12 also passed there (151.9 s) and stays in Round C.
  - AC-AZ: `IMP-CR001-03` and `IMP-99-*`: the server typecheck `965 in 296 files (baseline 965 in 296)`, `PASS`.
- Delivery's own run on the committed tree (`evidence/delivery/dr001-unit-files-committed-tree.log`): `work-journal-run-updater`, `os-file-event-probe` and `chokidar-watcher-runtime-links`, `Tests 11 passed`.
- Final confidence 92.9% (API-REV-002), no category below 90%; under the 95% target because long, load-sensitive files ran once each. Accepted by delivery: every criterion is directly proven; the gap is single runs, not missing proof.
- Accepted unverified risks (`DEC-*`): none. RC-12 is out of the round by decision (DEC-A5), not an accepted risk.

## Residual Risks For The User

- **Greens that ran beside log-only diagnostics.** The A2, A3 and A1b greens ran while two `src` files (the remote Team's idle shutdown and root Team run) carried temporary `console.info` lines for Round C. Those lines are not in the committed tree (the product diff is empty); the later runs on the clean tree (`IMP-CR001-02`, the meeting-point rerun, delivery's run) are green. The patch is kept in `evidence/A1-apply-diagnostics.py` for Round C.
- **Single runs.** The whole two-server file, A3 and the credential-proxy suite each ran once on their final test code; they are load-sensitive and long.
- **Two integration tests use the changed probe helper** (`package-auto-refresh`, `file-system-watcher`) and were not run: they call it only after a timeout, and its exports did not change.
- **autobyteus-727** (the Org send banner) is a product defect that ships until its own ticket.
- **The credential-proxy cells ran with a fake GitHub and a made-up token**, because the test vault's GitHub token is expired (a founder-only fix). A live GitHub run of that suite was not possible.

## Follow-ups

`follow-ups.md`: FU-001 (autobyteus-727, a product defect, already filed with the PM), FU-002 (the `TURN_STARTED` `origin` hardening: a Round C design note) and, from delivery, FU-003 (`TESTING.md` has no rule that a test waits for `CONNECTED`; not urgent). The Solution Designer sends them.

## Release

- No release. Not asked for, and RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". No `release-notes.md`: the change is test code, with no user-visible effect.
