# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002, round 2 | SR-006, ARCH-REV-005, IR-005, CRR-002 | N/A | `Fail` / 75% final |
| API-REV-002 | `/code_reviewer`, `code-review-report.md` CRR-004 (targeted re-review, Pass), round 2 | IR-006, CRR-003, CRR-004 | `Fail` / 75% final (API-REV-001) | `Pass` / 94% final |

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

### API-REV-002 — Second API/E2E round: API-01's rerun confirms IR-006's fix; round result is now `Pass`

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-004, targeted re-review, Pass), second API/E2E round for this ticket, requested a rerun of `API-01` against implementation's fix.
- Triggering finding or case IDs: `API-REV-001`'s `Fail` on `API-01`; `/code_reviewer`'s failure-origin review `CRR-003` (confirmed runtime-only origin, matching D-3, not detectable by source review); implementation's fix `IR-006`; `/code_reviewer`'s targeted re-review `CRR-004` (Pass).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `IR-006` (implementation fix: `tailscale-serve-status.ts` runs each candidate with `env: { ...process.env, TAILSCALE_BE_CLI: "1" }`, plus a new unit test and a doc line), `CRR-003` (failure-origin review), `CRR-004` (targeted re-review, Pass).
- Why this revision was recorded: `/code_reviewer` explicitly asked API/E2E to "rerun API-01 through the real route with the rebuilt server, under a no-shell environment," staying read-only (`serve status` only), after the fix landed; this records that rerun's result and resolves `API-REV-001`'s `Fail`.
- Coverage decisions or durable test paths changed: none by API/E2E this round (a targeted rerun only). `API-02` (`phoneAccessStore.spec.ts`, added round 1) is unaffected, reused, and now attached for the proportional test-code review this round's `Pass` requires. Implementation's own `IR-006` added one unit test to `tailscale-serve-status.test.ts` (reviewed by code review in `CRR-004`, not an API/E2E-owned change).
- Cases added, changed, removed, or rechecked: `API-01` (rechecked, round 2, now `Pass`). Reused without rerunning: `API-02`, `API-03` (round 1, unaffected by the fix, per the code reviewer's own note they "passed" and are "unaffected"); `IMP-01`…`IMP-15` (implementation handoff, unchanged).
- Commands, environment, fixture, or broader-validation delta: rebuilt `autobyteus-server-ts` with `IR-006`'s fix applied; reran the original live-route script against the rebuilt server through a fresh disposable `startBuiltTestServer()` instance; independently re-verified by calling the real compiled `readTailscaleServeStatus()` under a hand-built copy of the real production server's actual environment with no `SHLVL` present, confirming the fix works via `TAILSCALE_BE_CLI=1` and not an `SHLVL` dependency; sanity-checked `TAILSCALE_BE_CLI` is a real string the Tailscale binary itself recognizes (`strings` on the binary); reran the full affected server regression suite (4 files, 31/31 pass, +1 new test since round 1's 30) and server typecheck (baseline unchanged).

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| `API-01` (`API-REV-001`, `Fail` — D-3's Serve-read subprocess returns `unreadable` under a real no-shell production launch environment, even though Tailscale Serve is genuinely configured) | Preliminary `Local Fix` (implementation) | Resolved: implementation's fix (`IR-006`) runs the Tailscale CLI subprocess with `TAILSCALE_BE_CLI=1` (Tailscale's own documented CLI-mode switch), reviewed by code review (`CRR-003` failure-origin review confirming runtime-only origin; `CRR-004` targeted re-review, Pass), and independently re-verified against the real system by API/E2E, including under a hand-built copy of the real production environment with no `SHLVL` present | `API-01` (rerun, round 2) |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Investigation Meta, Ambiguities Or Reroute Triggers, Investigation Decision), `api-e2e-execution-coverage-report.md` (Round, Routing Classification, Tested Builds And Environments, Cases, Acceptance-Criteria Proof, Validation Confidence Scorecard, Broader Validation Decision, Desktop Application Validation, Durable Coverage Changed, Preliminary Classification — resolved, Latest Authoritative Result), this revision record (new entry), `evidence/API-01-rerun-round2-tailscale-serve-fix-verified.log` (new).
- Prior result and confidence: `Fail`; 85% post-repository / 75% final overall (`API-REV-001`).
- Current result and confidence: `Pass`; 93% post-repository / 94% final overall (see the execution report's Validation Confidence Scorecard). The default clean target of 95% overall is not met, but no applicable category is below 90% and every critical acceptance criterion is directly proven; recorded transparently.
- New or remaining failure IDs: None new. `API-01` is resolved (see Prior Failure Resolution above).
- Recommended owner: N/A (no open failure this round).
- Remaining risks, blocked evidence, or untested scope: unchanged from round 1 and carried forward, none newly introduced — the cosmetic rendered-visual gap for D-4/D-6 (user-surface confidence 90%, not a gate); D-6 against a real second refusing node remains unavailable here (P-3…P-5, unchanged); the darwin fallback-on-non-JSON branch remains only indirectly exercised (not required by this round's fix); AC-005 remains the user's own optional post-beta device check, not a gate.
