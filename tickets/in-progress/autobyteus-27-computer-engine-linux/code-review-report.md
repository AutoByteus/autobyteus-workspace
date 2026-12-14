# Code review — autobyteus-27 / Mac -800 · CRR-008

**Pass · 10.0/10 · independent source review only.** CR27-003 is resolved. When no offered address answers, `receivePair` gives the per-address reasons only to an asker with a grant that was valid before probing. The request-ID form answers the fixed 409 from before SR-036 again, with no `addresses` and no reasons. C2 is settled: a peer's entry `code` must be a known settings code, otherwise the `addresses` field is dropped. Retry, cancellation, the other three SR-036 files and the dependency edges are unchanged from CRR-007. No open findings. This review is no live proof of pairing.

## Review Round Meta

- Review entry point: **Implementation Review**, round 8, 2026-12-14. Current revision **CRR-008** in [code-review-revision-record.md](code-review-revision-record.md); prior **CRR-007 Fail 9.7** (CR27-003 High, Design Impact).
- Trigger: /implementation_engineer [IR-007](implementation-handoff.md) ([revision record](implementation-revision-record.md)), SR-037 after CRR-007. Design [§ SR-036 with the SR-037 revision](design-spec.md) (:5, :29, :64, :91, :111, :113); [ARCH-REV-010 Pass](design-review-report.md) ([record](architecture-review-revision-record.md)); [SR-037 review handoff](handoff-architecture-sr037.md); [follow-ups](follow-ups.md). Requirements SR-012 (AC-002) unchanged. API-REV and DR: N/A this round.
- **Review Scope: Targeted Delta Review.** `3df6e4fab7..f7b6777596` changes only `peer-pairing.ts` (+17/−5) and its test (+55/−4). It stays within CR27-003's file and behavior and C2's line. `git diff 3df6e4fab7 HEAD -- autobyteus-server-ts/src` shows only that file; HEAD `663b65e549` adds documents and evidence only. No data shape changes for the grant form; the request-ID form returns to its pre-SR-036 answer. Categories 2–11 are carried from CRR-007 except where this delta touches them (rechecked below).
- Routing classification: Medium / High package confirmed; this round is Small. Independent review: Yes (High).

## Review Scope

- W `design/autobyteus-27-computer-engine-linux`, source `f7b6777596`, base merge of origin/personal `0de9c32a7c` already in the branch (reviewed in CRR-007). E untouched.
- Read: the source and test diff; `peer-pairing.ts:280–315` at HEAD, including the grant check at :299–304 before the probe; the handoff's Checks Run IMP-28…38 and follow-ups FU-27-08…10. The reviewer ran nothing; the code these checks exercise has not changed since they ran (reusing-test-results: still holds).

## Use Cases And Behavior Basis

| UC / walk | Status | Evidence |
| --- | --- | --- |
| UC-003/008 computer pairing: miss → retry → pair, or reasons after 3 misses | Confirmed | Always uses a grant (`computer-pairing.ts:155–166`). `withGrant` is set and the grant is checked (forNodeId, forMachine) before probing, else 403 (`peer-pairing.ts:298–304`). On a miss: `noAddressAnswered(failures)` (:311–313). Retry and signal as in CRR-007, unchanged. |
| Request-ID pair, any connection (design :111) | Confirmed | :312–313: `refused(409, "PAIR_ADDRESS_UNREACHABLE", "This node reaches the asking node at none of the addresses it gave.")`, the pre-SR-036 text, with no `addresses`. The asking node still gets `refusedCode` only. Test "CR27-003: only a grant holder learns why…" covers both `caller` forms. |
| Invalid grant | Confirmed | 403 before any probe. Test "a grant that is not valid here is refused before any address is asked" asserts `b.probes` is empty. |
| Peer entry with an unknown code (design :113) | Confirmed | `isErrorCode` (:127–128) → `isSentFailure` (:130–133) → whole `addresses` dropped; `refusedCode` and message kept. Tests include `"constructor"`, which `Object.hasOwn` rejects (no prototype hit). |

Behavior basis **Confirmed**; supported-scenario gate as in CRR-007 (P1–P4), now with P3's outcome restored.

## Prior Finding Resolution

| Finding | Prior | Current | Verification |
| --- | --- | --- | --- |
| CR27-003 | High, cat 1 = 7 | **Resolved**, cat 1 = 10 | `peer-pairing.ts:309–313` gives reasons only on the grant form. The grant is validated before probing at :299–304, so a caller without a grant made for its node ID gets no outcome per address. [IMP-28](evidence/IR-007/IMP-28-new-tests-old-source.log): the 4 new or changed cases fail on the CRR-007 source (`4 failed \| 33 passed`) and pass now ([IMP-29](evidence/IR-007/IMP-29-picked-groups-server.log)). The probe on the request-ID form itself remains, as before SR-036 (CRR-007 C6, rejected). |
| C2 (rejected observation) | Unchecked cast | Settled | `ERROR_CODES: Readonly<Record<RemoteCollaborationSettingsErrorCode, true>>` (:41–46). Typed as `Record` over the union, so it must list every code and nothing else: a new or removed code fails the typecheck. It cannot drift from its owner, the union type in the domain file. [IMP-32](evidence/IR-007/IMP-32-server-typecheck.log) passes. The `as` cast is gone (:142). |

## Structural Checks Rechecked On The Delta

| Check | Cat | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | As above. |
| Data contract | 2 | Pass | 409 shape unchanged for the grant form. The request-ID form is back to `{code, message}`. Received entries now honor the closed `code`. |
| Ownership / duplication | 4 | Pass | The known-code set is a compile-checked view of the domain union, not a second list that can drift. The decision of who may see reasons sits in `receivePair`, the one owner that knows whether the grant check passed. |
| Dependency graph | 5 | Pass | No import change in the delta. [IMP-35](evidence/IR-007/IMP-35-module-cycles.log): 0 new reciprocal pairs. |
| File size | 7 | Pass | `peer-pairing.ts` 491 non-blank lines (measured), under 500. The next addition needs a split (handoff notes it). |
| Naming / comments | 8 | Pass | `isErrorCode`, `ERROR_CODES`; the comment at :310 names CR27-003 and why. |
| Tests | 11 | Pass | Grant vs request-ID on both connection forms, same probes for both, nothing stored; invalid grant asks nothing; unknown code drops the field. Test catalog check passes ([IMP-34](evidence/IR-007/IMP-34-repository-gates.log)); test stays in `tests/unit/remote-collaboration/remote-collaboration/`. |
| API/E2E readiness | 11 | Ready | Retest plan unchanged: rebuild node images from W, RLY-02 at least ×5 recording attempts and reasons, then RLY-03…07 and item 5, under the execution gate. |

Other checks: carried from CRR-007 (Pass), as nothing else changed.

## Source File Size And Structure Audit

| File | Before (CRR-007) | After | >500 | >220 delta | Result |
| --- | --- | --- | --- | --- | --- |
| `remote-collaboration/pairing/peer-pairing.ts` | 479 | 491 | Pass | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

Pass. No compatibility path. The request-ID answer is restored because the design says so, not kept as an old branch. No dead code: `noAddressAnswered` is still used on the grant form.

## Docs-Impact Verdict

Yes, for delivery sync: `docs/modules/remote_collaboration.md` (409 lists reasons only for a grant holder) and `docs/modules/computers.md` (pairing retry).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 (CR27-003 resolved) | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 (carried from CRR-007) | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 (carried) | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall **10.0/10**. Pass bar 9.2 met in every category.

## Findings

None open. CR27-003 resolved (see Prior Finding Resolution).

## Follow-ups

- Added by this review: None. FU-27-08 (run-binding delete timeouts with TMPDIR on the HDD), FU-27-09 (native-input-history harness import) and FU-27-10 (6 compaction-card cases) were added by implementation. Each also fails on the base's source ([IMP-31](evidence/IR-007/IMP-31-run-binding-file-base-source.log), [IMP-38](evidence/IR-007/IMP-38-harnesses-base-source.log)). None runs a line this ticket changed. They are not this ticket's and do not block this review. FU-27-02 no longer reproduces (IMP-32); its owner closes it.

## Classification

N/A (Pass).

## Recommended Recipient

- /api_e2e_engineer (primary pass rule), then /implementation_engineer (informational).

## Residual Risks

- Real pairing from inside a computer, real reasons and timing are unproven until the API/E2E retest on rebuilt node images.
- The root cause of the single API-13 miss is still unknown; the retry covers only a transient miss.
- Not run by implementation: server e2e `pairing-requests-real-servers` and `node-access-model` touch this route. API/E2E should include them, because the request-ID 409 text is back to the old text and the grant-form text changed.
- The Mac parity check before merge is still required (shared pairing path).
- F27-IMAGE / F27-SUPERVISION (CRR-005) are unchanged and not touched by this delta.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: Implementation Review (round 8, CRR-008, Targeted Delta Review)
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: **10.0/10**; no category below 10; no Low findings
- Failure Origin: N/A
- Recommended Recipient: /api_e2e_engineer, under the existing execution gate. No live execution, merge or release authorized by this review.
