# Code Review Revision Record — autobyteus-623

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1, Full Review (IR-001, 78c968b28a) | N/A | Fail — Local Fix | CR-001 |
| CRR-002 | `code-review-report.md` § Round 2 | Targeted Delta Review of CR-001 (IR-002, 85c55fe2de, originally 374783f33c) | Fail — Local Fix | Pass | CR-001 (resolved) |
| CRR-003 | `code-review-report.md` § Round 3 | Full Review of IR-003, the revised design (SR-004, DEC-008; 1b7be45124) | Pass (CRR-002) | Fail — Local Fix | CR-002, CR-003, CR-004 |
| CRR-004 | `code-review-report.md` § Round 4 | Targeted Delta Review of CR-002…004 (IR-004, a28445e787) | Fail — Local Fix | Pass | CR-002, CR-003, CR-004 (resolved) |
| CRR-005 | `api-e2e-test-review-report.md` | Proportional test-code review after API/E2E round 1 (API-REV-001, f1f229d24d) | Pass (CRR-004) | Pass | None |
| CRR-006 | `code-review-report.md` § Round 5 | Full Review of IR-005, launcher ownership (REQ-013/014; 294ded8254) | Pass (CRR-005) | Pass | None |
| CRR-007 | `api-e2e-test-review-report.md` § Round 2 | Proportional test-code review after API/E2E round 2 (API-REV-002, 6a5935ecfb): TESTING.md | Pass (CRR-006) | Pass | None |
| CRR-008 | `api-e2e-test-review-report.md` § Round 3 | Test-code check of IR-006 (2874c86f79) after delivery base refresh (merges 08b4e5c6c4, b09ef071e7) | Pass (CRR-007) | Pass | None |

### CRR-001 — Implementation Review, round 1

- Canonical report: `tickets/in-progress/autobyteus-623-test-data-isolation/code-review-report.md`
- Relevant revisions: SR-001, SR-002; ARCH-REV-001, ARCH-REV-002; IR-001. Medium / High confirmed.
- Result: **Fail — Local Fix**.
  - DS-1…DS-4 are confirmed in code: the guard runs before any mkdir or open; the strip, the helper refusal, the baseline-only main and the secret-store switch before ready.
  - Deviations 1–3 are accepted.
  - No dead code; files within limits (`app-config.ts` 499).
- **CR-001:** `XAUTHORITY` is missing from the isolated baseline, which now also sets the Electron main's environment. A Linux X11 or XWayland isolated launch, with a scratch HOME or a GDM or `xvfb-run` cookie outside HOME, cannot open its display. Fix: add it to `isolatedBaselineEnv.json`, a spec case, and the planned Linux launch check.
- Ran: server tests 69/69; web launchEnvironment 2/2 (env -i); the compiler unused-code checks.
- Recipient: `/implementation_engineer`.

### CRR-002 — Targeted review of CR-001

(Restored on 2026-12-02; lost in the SR-004 rebase.)

- Result: **Pass**. `XAUTHORITY` is in the one baseline list, with spec cases for the server env and the Electron main (red then green), and the docs line. I reran `launchEnvironment` 2/2.

### CRR-003 — IR-003, the revised design

- Scope: Full Review of the new settings contract and its writers and tests. REQ-001 and REQ-003…009 carry forward. Large / High.
- The core is correct:
  - the data folder is the only source;
  - `.env` lines are retired file-only;
  - the memory output is assigned;
  - Prisma is bound explicitly before any repository use (`repository_prisma`'s lazy fallback is checked);
  - AC-002 is proven on a built server;
  - deviations 2–4 are accepted.
- **CR-002:** `electron-launch-profile-probe.mjs:302/346` asserts the removed backend `DATABASE_URL`, so it fails after REQ-010. Rewrite it as REQ-010's proof.
- **CR-003:** about 50 web probes still write `DATABASE_URL`/`DB_TYPE`, and some pre-migrate a file the server no longer opens (AC-010; the design's "a launcher writing DATABASE_URL… is removed").
- **CR-004:** `AppConfig.get`'s `DATABASE_URL` branch is now test-only; the dev runtime's `databaseUrl` result has no reader.
- Ran: server tests 127 passed / 1 skipped; run-dev 4/4; `<server>/db` absent; no unused code in config.
- Docs-impact list for delivery.
- Recipient: `/implementation_engineer`.

### CRR-004 — Targeted review of IR-004

- Result: **Pass**.
  - CR-002: the electron probe now proves REQ-010.
  - CR-003: no web probe writes a database location to a server; the remaining 4 lines are absence checks or Prisma's migrate input. Deviation 5 is accepted.
  - CR-004: both leftovers are removed.
- oxlint `no-undef` over the 51 probes: 0. Config tests 100 passed / 1 skipped; run-dev 4/4.
- Recipient: `/api_e2e_engineer`; `/implementation_engineer` informational.

### CRR-005 — Test-code review after API/E2E round 1

- Result: **Pass**. `electron-launch-profile-probe.mjs`: the stale pre-623 main-environment expectation is rewritten to REQ-004. Caller sentinels outside the baseline are asserted absent in the prepared env, the running main and the parallel mains; no sentinel is a baseline name. Red on the base launch environment, green on the change.
- Not yet delivery: SR-005/006's REQ-013 and REQ-014 are unimplemented, and REQ-012's Windows half is pending.
- Recipient: `/api_e2e_engineer` (the requester; no delivery rule fits yet).

### CRR-006 — IR-005, launcher ownership and fake-docker isolation

- Result: **Pass**.
  - The ownership rules 1–3 are one function per twin, routed through every daemon lookup that acts. The raw lookups left are deliberate: name availability and image in use.
  - The identity is computed after the state folder exists; the account home comes from the OS record.
  - Labels, identity names and the recorded `VOLUME_PREFIX` follow the design.
  - The REQ-013 helpers (Python and the Windows smoke) make a real docker fail.
  - AC-011 and AC-012 (a)–(d) are tested.
  - Deviations 6–9 are accepted.
- Reused IMP-24…27, not rerun. shellcheck clean; sizes under 500.
- Recipient: `/api_e2e_engineer`; `/implementation_engineer` informational.

### CRR-007 — Test review after API/E2E round 2

- Result: **Pass**. The TESTING.md launcher rule is aligned with REQ-013 and DEC-012 (no launcher command on the real daemon; images only by plain `docker run` under DEC-012's rules) and is consistent with the launcher rows and rule 11. The subprocess trace and reuse are accepted. Two wording suggestions.
- Recipient: `/delivery_engineer`.

### CRR-008 — IR-006, stale expectation after the base refresh

- Result: **Pass**. The unit-folder allowlist expectation gains `AUTOBYTEUS_LIVE_STRICT`, which 685 E2-6 added deliberately. Red then green; no API/E2E rerun needed. Both merges are clean (empty `--remerge-diff`).
- Note: delivery's merge rerun plan is not yet recorded in the ticket folder.
- Recipient: `/delivery_engineer`.
