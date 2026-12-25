# Delivery Revision Record: token-area-per-provider (autobyteus-687)

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | CRR-005, ready for delivery | N/A | Integrated and verified; the founder's check (AC-013) is open | All delivery documents |
| DR-002 | The founder's word, SR-024 | Waiting for AC-013 | Verified; merge and one beta release | Handoff summary, release/deployment report |
| DR-003 | The release smoke check failed | Merged | Beta blocked before the tag; to API/E2E | Release/deployment report |
| DR-004 | CRR-006, the test fix is reviewed | Beta blocked | Delivery completed: `v1.5.21-beta.6` is out | Release/deployment report, handoff summary, docs sync report |

## Revision Entries

### DR-001: Integrated state ready for the founder's check

- Delivery round and trigger: 1, message of the code reviewer (CRR-005)
- Prior authoritative result: `N/A`
- Current authoritative result: `origin/personal` `480382a1bb` is merged and the rerun plan passes; the evidence proves every criterion but AC-013
- Docs sync report, handoff summary, release/deployment report: written on the integrated state
- Integration and post-integration verification: merge `40308ace20`, now `de68201ebe`; a private screenshot was taken out of the unpushed commits
- Verification and finalization state: waits for the founder; nothing pushed
- Terminal return to the Solution Designer: `Not yet eligible`
- Next recipient/action: the founder looks at the app; then finalization
- Remaining blockers, rollback concerns, or untested scope: AC-013; real programs and paid models only from recordings

### DR-002: The founder accepts; merge and one beta release

- Delivery round and trigger: 2, message of the Solution Designer (SR-024, DEC-031)
- Prior authoritative result: `DR-001`
- Current authoritative result: AC-013 is closed by the founder's acceptance; the ticket is merged and released as a beta. The outcome of each step is in `release-deployment-report.md`
- Integration and post-integration verification: `674938a23c` merged in `de3c4eae7c`; no overlap, gates pass
- Remaining blockers, rollback concerns, or untested scope: real programs and paid models only from recordings

### DR-003: Merged; the beta is blocked by outdated Grok 2.x tests

- Delivery round and trigger: 2, the release smoke check on `5aba31aaea` exits 1
- Prior authoritative result: `DR-002`
- Current authoritative result: the merge stands; no tag. 21 tests expect that a Grok 2.x turn has no call count, which REQ-030 and AC-028 changed
- Classification: ours, test code. Next recipient: API/E2E
- After the fix: merge it, run the checks before tagging again on that state, then the beta

### DR-004: Beta released, delivery completed

- Delivery round and trigger: 3, message of the code reviewer (CRR-006)
- Prior authoritative result: `DR-003`
- Current authoritative result: the test fix and the Grok document are merged in `a2354bba4f`; all checks before tagging pass; `v1.5.21-beta.6` (`4ecc58c695`) is published by all four pipelines
- Docs sync report: one more document, `grok_build_runtime.md`
- Verification and finalization state: complete; cleanup complete
- Terminal return to the Solution Designer: `Delivery Completed`, after the push of this record
- Remaining blockers, rollback concerns, or untested scope: no blocker. Paid models are proven from recordings only
