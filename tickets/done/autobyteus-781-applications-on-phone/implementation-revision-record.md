# Implementation Revision Record — autobyteus-781

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` ARCH-REV-003 (Pass), round 1 | N/A | `Initial Baseline` | SR-014, ARCH-REV-003 | Implemented; ready for code review |
| IR-002 | Code reviewer, `code-review-report.md` CRR-001 (Fail), round 1 | CR-001..CR-005 | `Local Fix` | SR-014, ARCH-REV-003, CRR-001 | Fixed; back to code review |

## Revision Entries

### IR-001 — Applications on the phone: phone page pass, phone permissions, running-feed instance ID, phone Applications screens

- Triggering role, report path, and round: architecture reviewer, `tickets/in-progress/autobyteus-781-applications-on-phone/design-review-report.md`, ARCH-REV-003 (Pass, 9.9/10), round 1.
- Triggering finding IDs: N/A. AR-016 and AR-017 (Low, already resolved in SR-014) are implemented as designed; see the handoff's Reviewed Behavior Implementation Trace.
- Classification: Initial Baseline.
- Prior authoritative result: N/A.
- Current authoritative result: everything in Change Scope is implemented. The implementation-scoped checks pass (handoff, Checks Run). Nothing has been checked yet on a real node, a real phone or with a real application page.
- Related solution revision IDs: SR-014 (revises SR-012, SR-013).
- Related architecture-review revision IDs: ARCH-REV-003.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the first implementation handoff.
- Approved behavior or requirement IDs affected: UC-001..UC-006, UC-010..UC-012 (UC-007..UC-009 passing through); REQ-001..REQ-006, REQ-008, REQ-009; AC-001..AC-011.
- Implementation delta:
  - **Server:** the phone page pass (`pp.<deviceId>.<mac>`) as the fourth credential form, read only on application page routes and verified through `PhoneCredentialVerifier.verifyDevice`. Phone permissions for the three page WebSockets, the running feed, ensure-ready, configuration PUT (secrets refused, 403 `APPLICATION_SECRET_OWNER_ONLY`) and execution-resource PUT/DELETE. `Referrer-Policy: no-referrer` on application UI assets. `nodeInstanceId` in the running feed. Docs updated.
  - **Web:** `ApplicationSurface` gets a `phone` presentation (`launch-state`, `retry()`). The setup sequence is extracted into `useApplicationLaunchSetup`, plus `readApplicationLaunchReadiness` and `applicationSetupFixPlace`. The restart fact `nodeRestarts`. ensure-ready and stop go through `authorizedFetch`. Links are never trusted on the phone. The icon tile uses credentialed object URLs. The `applicationIframe` gate is removed. New phone screens under `components/mobile/applications/`, with navigation and the run-list entry point.
- Changed files or areas: see the handoff's Key Files Or Areas.
- Local validation and result: see the handoff's Checks Run. Typechecks, the server unit and integration suites, the full web suite, the guards and the icon check pass. 15 rendered phone states were inspected.
- Next recipient or routing: Code Review (Large/High), per `get_handoff_rules`.
- Remaining limitations or risks: AC-007 links depend on WKWebView passing the frame's user activation up. Not checked yet: real devices, a real application page, iPad split, the phone bundle probe. Listed in the handoff's Known Risks.

### IR-002 — CRR-001 Local Fix: tests for the new phone rules, dead members, one baseline-scope rule, comment and doc

- Triggering role, report path, and round: code reviewer, `tickets/in-progress/autobyteus-781-applications-on-phone/code-review-report.md`, CRR-001 (Fail, Local Fix, 9.4/10), round 1 (the review commit `1406aa6120`).
- Triggering finding IDs: CR-001 (Medium), CR-002 (Medium), CR-003 (Medium), CR-004 (Low), CR-005 (Low).
- Classification: Local Fix.
- Prior authoritative result: IR-001 at `fd8707c8c4`. Two server e2e files and a web probe still pinned the rules the change reverses. `useApplicationLaunchSetup` returned members nothing read. The baseline-scope rule was written twice. A constant sat between a function and its doc comment. The access doc overstated where `no-referrer` is sent.
- Current authoritative result: all five fixed. Both e2e files pass, and OA-02 adds built-server coverage of the page pass, the running feed and revocation. Classification stays Large/High.
- Related solution revision IDs: SR-014.
- Related architecture-review revision IDs: ARCH-REV-003.
- Related code-review revision IDs: CRR-001.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: the reviewer's Local Fix.
- Approved behavior or requirement IDs affected: none changed. Test coverage was added for AC-003, AC-004, AC-005 and AC-011 (NAS-63, NAS-72..NAS-76).
- Implementation delta and changed files: see the handoff's "CRR-001 Resolution (IR-002)" table:
  - server e2e `request-origin-and-phone-routes.e2e.test.ts` (NAS-05, NAS-09)
  - `application-owner-actions-and-link-trust.e2e.test.ts` (OA-01 rewritten, OA-02 new)
  - `test-support/node-access/owner-credential-attachment.mjs` (a page pass counts as the request's credential)
  - the web probe's feed frame
  - `useApplicationLaunchSetup.ts` and its spec
  - `applicationSlotScope.ts` (`applicationAgentBaseline`, `applicationTeamBaseline`) and `ApplicationExecutionResourceSlotEditor.vue`
  - `useMobileSubjectRestore.ts`
  - `node_access_model.md`
- Local validation and result: IMP-09..IMP-14 in the handoff's Checks Run.
- Next recipient or routing: Code Review (Targeted Delta Review of CR-001..CR-005), per `get_handoff_rules`.
- Remaining limitations or risks: unchanged from IR-001 (real phone apps, AC-007 links, iPad, real page). For the Solution Designer: the design spec's interface line names `useApplicationLaunchSetup.readiness`, which no longer exists (CR-002).
