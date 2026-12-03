# Architecture Review Revision Record — autobyteus-22

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / SR-001 handoff (items A, B, C, D.1, D.2, E) | SR-001 | N/A | Fail (Design Impact) | 8.7; 7 (categories 2, 3, 4) | AR-001..AR-007 |
| ARCH-REV-002 | Round 2 / SR-002 revision | SR-001, SR-002 | Fail | Pass | 10; 10 | AR-001..AR-007 resolved |
| ARCH-REV-003 | Round 3 / SR-003 delta (Antigravity availability check, DEC-009) | SR-003 | Pass | Pass | 10; 10 | none |
| ARCH-REV-004 | Round 4 / SR-004 delta (launch-check refusals CR-001/DEC-010; glossary names DEC-011) | SR-004 | Pass | Pass | 9.8; 9 (categories 4, 6) | AR-008, AR-009 (Low, new) |

## Revision Entries

### ARCH-REV-001 — Baseline review of SR-001 (D.3 excluded)

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's SR-001 handoff (`handoff-SR-001.md`, docs commit `d7511d8b44`).
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`.
- What changed in the review result or what baseline was established: baseline established. Items D.1, D.2 and E pass. A, B and C need revision.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High; A relay value check has no owner), AR-002 (High; Codex interrupt order and the second ERROR producer), AR-003 (High; Grok/Antigravity activation-failure path has no details), AR-004 (Low), AR-005 (Low), AR-006 (Low), AR-007 (Medium; `vi.waitFor` under fake timers).
- Material classification changes: none (`Medium`/`High` confirmed).
- Score change and the resolved or new findings behind it: baseline 8.7/10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: P-001 (whether Codex reports `failed` or `interrupted` after an interrupt during retries) is `Unclear`; D.3 is unreviewed (SR-002).

### ARCH-REV-002 — Round 2: SR-002 resolves AR-001..AR-007

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/design-review-report.md`
- Review round and trigger: round 2, the Solution Designer's SR-002 revision (`handoff-SR-002.md`, commit `4d3bc3d9b9`).
- Triggering role, report path, and finding IDs: Solution Designer; ARCH-REV-001 report; AR-001..AR-007.
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: `Fail` (Design Impact)
- Current authoritative decision: `Pass`
- What changed in the review result: every finding is resolved in the current design spec, requirements and investigation notes, and verified against the code at the cited lines and against the new evidence SD-B5. No new findings.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-002; design S-A, Interface Boundary Mapping; BEH-A1, AC-A1; E-A3; FU-003 | Two normalizers owned by `provider-relay-settings.ts` are registered as the settings' `valueValidation`. One shared unknown-runtime message serves both these checks and `parseRelayedNodeSettings`. `updateSetting` runs `normalizeForPersistence` (L438–460). |
| AR-002 | Open (High) | Resolved | SR-002; design S-B1 and its producer table; E-B10 | `reported(T)` is recorded before `await interrupt(T)` while T is still active; then the error is emitted, then `markTurnFailed`. The handler drops the three producers for a reported turn. Dropping `turn/completed` is safe: the turn-scoped terminal ERROR ends the turn in the lifecycle converter (L58–80); `release()` needs only `activeTurnId` to be null; interrupt is bounded by the request timeout. The emitter is a closure given at construction. |
| AR-003 | Open (High) | Resolved | SR-002; DEC-008; REQ-B4, AC-B5; Data Contract §2; E-B9 | The message ends with "(<Runtime> said: …)". `RuntimeNotSignedInStartError` has no `code`, so `describeActivationFailure` returns the message unchanged (`configured-agent-execution-support.ts` L41). Walked for the standalone, team-member and delegated forms, with examples. |
| AR-004 | Open (Low) | Resolved | SR-002; SD-B5; E-B8; BEH-B4 | With the server argv, agy refuses at once before `init`, with no URL and no wait. `AgyStreamProcess` is no longer changed. |
| AR-005 | Open (Low) | Resolved | SR-002; S-B2; E-B11 | `isClaudeNoCredential` skips the synthetic text and classifies the result; the builder carries `details`. |
| AR-006 | Open (Low) | Resolved | SR-002; Ownership Map; Dependency Rules | The exemption set uses imported constants; the context-tokens key moves into the new file. |
| AR-007 | Open (Medium) | Resolved | SR-002; Guidance (C) | A block-local `until` polls with `setImmediate` under a `Date.now()` bound; `vi.waitFor` is excluded from the fake-timer block; `advance` becomes only the fake-clock advance. |

- New or remaining finding IDs: none.
- Material classification changes: none (`Medium`/`High`).
- Score change and the resolved or new findings behind it: 8.7 → 10. Category 2 (AR-003), 3 (AR-002), 4 (AR-001) 7 → 10; category 10 (AR-007, AR-005) 8 → 10; category 1 (AR-004) and 6 (AR-006) 9 → 10.
- Recommended recipient: implementation engineer; informational notice to the Solution Designer.
- Remaining risks or uncertainty: P-001 is no longer material (both outcomes are dropped). D.3 is unreviewed and waits for DEC-005.

### ARCH-REV-003 — Round 3: SR-003 delta, Antigravity availability-check path

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/design-review-report.md`
- Review round and trigger: round 3 (delta), the Solution Designer's SR-003 (`handoff-SR-003.md`, commit `ba27a95bfb`), after the implementation engineer's Design Impact report (E-B12).
- Triggering role, report path, and finding IDs: implementation engineer, then Solution Designer; no review finding IDs.
- Relevant solution revision IDs: `SR-003`
- Prior authoritative decision: `Pass` (ARCH-REV-002)
- Current authoritative decision: `Pass`
- What changed in the review result: S-B4 now has two entry points. Step 0: the factory's `assertAvailable` maps `AgyDiscoveryError` `AGY_SIGN_IN_REQUIRED` to `RuntimeNotSignedInStartError("antigravity", null)`. Step 1: the existing start refusal. The REQ-B4/AC-B5 exception (DEC-009) was reviewed and accepted. Verified at factory L81, L103 and L186–189, and capability L20–40, L58–61 and L95–130. The other readers of the capability are unchanged.

#### Prior Finding Resolution

None. No finding was open at ARCH-REV-002.

- New or remaining finding IDs: none.
- Material classification changes: none (`Medium`/`High`).
- Score change and the resolved or new findings behind it: none (10). Categories 1–4 re-scored; 5–10 carried from ARCH-REV-002.
- Recommended recipient: implementation engineer (the Antigravity part of step 3); informational notice to the Solution Designer.
- Remaining risks or uncertainty: agy's wording may change. An unrecognised wording keeps `AGY_MODEL_DISCOVERY_FAILED` or `AGY_STARTUP_REFUSED`. D.3 is unreviewed (DEC-005).

### ARCH-REV-004 — Round 4: SR-004 delta, launch-check refusals and glossary runtime names

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/design-review-report.md` (section "SR-004 Delta Review (ARCH-REV-004)")
- Review round and trigger: round 4 (delta), the Solution Designer's SR-004 (`handoff-SR-004.md`, commit `c5aa98f673`). It follows API-07b's failure, the code reviewer's failure-origin review CRR-002, and CR-001.
- Triggering role, report path, and finding IDs: code reviewer, `code-review-report.md` CR-001; Solution Designer.
- Relevant solution revision IDs: `SR-004`
- Prior authoritative decision: `Pass` (ARCH-REV-003)
- Current authoritative decision: `Pass`
- What changed in the review result:
  - S-B5 (signed-out verdict from availability `signedOut` or Model Routing's facts, checked before plain unavailable) and Data Contract §3 were verified against `launch-usability-check.ts` L218–238, `runtime-availability-service.ts`, and the embedding frames (`remote-refusals.ts` L48–52, `collaborator-launch-resolver.ts` L397/L400, `launch-configuration-notes.ts` L41/L61).
  - DEC-011 was checked against GLOSSARY.md L575–583. It corrects a short-name use that ARCH-REV-001 had wrongly accepted.

#### Prior Finding Resolution

None. No finding was open at ARCH-REV-003.

- New or remaining finding IDs:
  - AR-008 (Low, category 6): `routing-request-text.ts` L33 embeds the verdict detail but is not in the §3 walk.
  - AR-009 (Low, category 4): the dependency rule at design-spec L354 is out of date after DEC-011 and the new `launch-preferences → agent-execution/domain` import.
- Material classification changes: none (`Medium`/`High`).
- Score change and the resolved or new findings behind it: 10 → 9.8. Category 4 → 9 (AR-009); category 6 → 9 (AR-008).
- Recommended recipient: implementation engineer; informational notice to the Solution Designer.
- Remaining risks or uncertainty:
  - Fallback details persisted before this change keep "<Name> is signed out." (display text, no migration).
  - Model Routing's own Settings problem text stays separate (DEC-010).
  - D.3 is unreviewed (DEC-005).
