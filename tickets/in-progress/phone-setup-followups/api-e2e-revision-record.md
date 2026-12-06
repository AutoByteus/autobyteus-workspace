# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002, round 2 | SR-006, ARCH-REV-005, IR-005, CRR-002 | N/A | `Fail` / 75% final |

## Revision Entries

### API-REV-001 — First API/E2E round: D-3's real Serve-read subprocess fails in a real production launch environment

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-002, round 2, Pass), first API/E2E round for this ticket.
- Triggering finding or case IDs: CRR-002's Latest Authoritative Result Notes (the embedded `apiService.get` success path untested; AC-011 on a built desktop; a rendered check of `PhoneWayTab.vue`; D-6 against a real refusing node if available) and its Review Scorecard row 7 ("API/E2E Readiness").
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-006 (requirements), ARCH-REV-002…ARCH-REV-005 (design), IR-001…IR-005 (implementation), CRR-001/CRR-002 (code review).
- Why this baseline or coverage/execution revision was recorded: first API/E2E validation round for `phone-setup-followups`; establishes the baseline and records this round's `Fail`.
- Coverage decisions or durable test paths changed: `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts` — one case added (API-02), closing the one specific untested branch CRR-002 named (the embedded window's successful `apiService.get` Serve read). No existing test changed or removed.
- Cases added, changed, removed, or rechecked: API-01 (added, Fail), API-02 (added, Pass), API-03 (added, Pass). Reused without rerunning: `IMP-01`…`IMP-15` (implementation handoff) and the full code-review-confirmed repository suite — nothing in production code changed since CRR-002, and this round's own change (API-02) does not touch what they exercise.
- Commands, environment, fixture, or broader-validation delta: added a live, read-only check (`API-01`) against this real Mac's real, already-configured Tailscale Serve state, through a disposable `startBuiltTestServer()` instance — the first time this ticket's D-3/D-4 Serve read was exercised against the real `tailscale` binary under the real production server's actual process environment, rather than a mocked `runFile` or a loosely-asserting E2E case.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| None. | N/A | N/A | N/A |

None — this is the first API/E2E round; there is no prior API/E2E failure to resolve. (CRR-001's `Local Fix`, round 1 of code review, was already resolved by implementation before this round started, per CRR-002.)

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (new), `api-e2e-execution-coverage-report.md` (new), this revision record (new), `evidence/API-01-tailscale-serve-real-read-production-env.log` (new).
- Prior result and confidence: N/A (`API-REV-001` is the baseline).
- Current result and confidence: `Fail`; 85% post-repository / 75% final overall (see the execution report's Validation Confidence Scorecard).
- New or remaining failure IDs: `API-01` (new) — AC-006, AC-007, AC-008's live "read" outcome not proven in the real production environment on this machine; preliminary classification `Local Fix` (implementation).
- Recommended owner: `/implementation_engineer`, via `/code_reviewer`'s failure-origin review first (per the handoff rules).
- Remaining risks, blocked evidence, or untested scope: D-6 against a real second refusing node remains unavailable here (unchanged from the architecture investigation's P-3…P-5); the literal rendered visual appearance of D-4's caution line and D-6's states was not screenshotted live this round (cosmetic, not a gate, already an accepted limitation per implementation and code review); AC-005 remains the user's own optional post-beta device check, not a gate.
