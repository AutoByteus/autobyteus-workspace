# Handoff Summary: The Applications page, Applications always on, Configure on the run settings card (autobyteus-774)

## State

**Delivered and released.** Merged into `personal` (`89cb279a5a`); `v1.5.16-beta.4` (all four workflows green) and
Application SDK `0.2.0` (four packages on npm) are published (`release-deployment-report.md`).

- `task_size` Large, `architectural_risk` High, route `Code Review` (architecture review ARCH-REV-001..004, source code
  review CRR-001..CRR-004, test-code review CRR-005, API/E2E API-REV-001 Fail → API-REV-002 Pass at 96%).
- Ticket branch `codex/autobyteus-774-applications-page`, with the API/E2E branch `codex/autobyteus-774-api-e2e`
  (`b1a5a5a52f`) merged in (`a15d5fa8d9`) and `origin/personal` `a5fd91882b` merged (`ba200a6fea`).
- Ticket folder moved to `tickets/done/autobyteus-774-applications-page/` at finalization; `tickets/in-progress/` paths in
  earlier records were true when written.
- Release: beta `v1.5.16-beta.4` (release commit `0444abdec0`), then `application-sdk-v0.2.0` (merge `1177e7fe60`). The SDK
  publish job needed four attempts: a Sigstore transparency log outage (502) on the platform's side, recovered by rerun.

## What The Change Does

- **One Applications page** (installed apps, the signed list's apps not yet installed, Install / Update / Remove / Open /
  Info; Install from a file or a folder with Replace and Reload), on every node and in every desktop window. A window
  without the owner credential sees and opens installed apps and is told installing is the owner's. Settings has no
  Applications section; Server Settings has no Applications switch (`ENABLE_APPLICATIONS` is a retired setting, removed
  from `.env` at start, writes refused). Remove keeps the app's data.
- **Configure on the run settings card.** An app's agent, team and members use the same Model, Thinking, Folder and
  Members rows as a normal run; every row always offered; each agent or team shown once by its own name; saved member
  settings follow a changed team.
- **Published contract:** the application entry is `{ slotKey, defaultExecutionResourceRef }`; the node reads packages that
  still carry the retired keys and ignores them. The SDK contracts and devkit stop offering them (SDK 0.2.0).
- **Antigravity and Grok readiness (IR-002, CR-005):** an app on either runtime is runnable when it is signed in; signed
  out asks for the sign-in.

## Verification

Evidence judged **sufficient** (table in `release-deployment-report.md` › Verification). Every critical acceptance
criterion is directly proven by API-02 (the page on a real built node, 14 cases, headless Chrome), API-03 (Configure,
five cases), API-04 (the node's launch record, six cases), API-09 (docs search), API-R01 (reused unit, spec and
integration layers) and API-06 (whole server E2E: 153 files, 696 tests pass). Final confidence 96%, every category at or
above 95%. I opened the result files for P01, P07, P08, P10, P12 and S05, the LS-06 receipt, and the P02 and S05
screenshots. After merging the base I reran what the two changes meet (both typechecks, the architecture folder with the
vault units, a server build, the two server E2E files): all pass.

## Accepted Risks And Not Tested

- No `DEC-*` row accepts an unverified criterion.
- Accepted in the design (not DEC rows): R-006 (an Antigravity readiness check runs `agy models` up to three times) and
  R-007 (on a relayed node Antigravity reads as signed out and maps to `SIGN_IN_REQUIRED`).
- Antigravity and Grok were proven with scripted CLIs only (the reader's answers are scripted); a real signed-in account
  needs the founder.
- macOS signing and notarization, and the Windows and Linux builds, are the release runners' (RELEASE.md: not tested
  locally); the fresh-start macOS ARM64 build on a clean clone passed (API-07).
- Not driven headless: HL-03 and later of `application-header-and-links-probe.mjs` (the browser refuses full screen,
  FU-006). Six older fixture-route probes fail on the base as on the head (FU-005).

## Open After This Ticket

- `follow-ups.md`: FU-001, FU-002 and FU-004 are the Solution Designer's to send when the ticket leaves the team;
  FU-003 → Task autobyteus-783; FU-005 and FU-006 → Task autobyteus-784.
- Proposed guide fixes (four, for RELEASE.md; none applied, the rule files are the founder's): `release-deployment-report.md` › Rollback Criteria.
