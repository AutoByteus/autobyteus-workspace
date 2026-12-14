# API/E2E revision record — autobyteus-27 / Mac -800

## Revision Index

| Revision ID | Trigger | Upstream | Prior | Current |
| --- | --- | --- | --- | --- |
| API-REV-001 | CRR-004 → DEC-020/021, DEC-022 single focused reproduction | SR-012/013, SR-015…022, ARCH-REV-005/006, IR-002…004, CRR-002…004; DR N/A | N/A | Fail · 47.1% |
| API-REV-002 | CRR-008 Implementation Review Pass 10.0/10 (SR-036 DI-27-pair + SR-037); DEC-038/SR-039 (RLY-06 restart-port correction) | SR-036/037, ARCH-REV-010, IR-006/007, CRR-008; DR N/A | Fail · 47.1% (API-REV-001, unrelated boundary — relay/pairing not yet attempted then) | Pass · 93.3% (relay/pairing boundary) |
| API-REV-003 | Delivery DR-001 Blocked (base refresh, autobyteus-344 merge `f5f9e4695e`); SR-040/DEC-039 | handoff-evidence-sr040.md; everything upstream of API-REV-001/002 plus the merge | Pass · 93.3% (API-REV-002, relay/pairing boundary only — not ticket-wide) | Fail · ~92% (ticket-wide, solely QR-001; DEC-040 pending) |

### API-REV-001 — first x64 v4 validation; desktop creation failed

- Trigger: [source review](code-review-report.md) round 4, Medium / High, W 8e3612b0ed and E 92ba78f9c1. Earlier pre-808 evidence was not acceptance. Initial and DEC-019 service stops returned as DI-27-boot within this round; A2 reconciliation preceded the routed changed-build run. No prior completed round or prior failure resolution.
- Coverage: [investigation](api-e2e-coverage-investigation.md), [Cases, Acceptance-Criteria Proof and final result](api-e2e-execution-coverage-report.md), [progress](api-e2e-test-progress.md), [evidence](evidence/API-linux). Reused current scripted and unit checks; added actual Linux path, device and paired grant coverage reaching the real guest; CEL-01 ran without a machine. W suite changes at 83ff948238 plus observed pending Linux SKL logging and unrun SKL-11 edits. No new test-code approval.
- Deltas: API-11c L1 and API-11d L1 installed and stopped; code, commands, thresholds and hash provenance in the report. API-11c L2 failed before desktop readiness. API-11d used an isolated launcher-only response observer after an inert check, same pinned image, no new connectivity request. Lost supervision; pulled stream aborted after safety intervention. All disposable trees removed and known exits accounted; no retry.
- Prior result/confidence N/A. Current **Fail, 47.1%**. F27-IMAGE: unresolved real guest desktop image request, owner pending independent failure-origin review. F27-SUPERVISION: separate interruption, likely validation environment, recommend API/E2E pending review. Existing FU-27-02 separate typecheck failure. Mandatory paired, retained, version swap, node, lifecycle and renderer proof missing. No waiver or unresolved failed assertion treated as passing.
- Route: code reviewer, focused origin only. SD authorizes **existing records/source and review documentation only** under STOP; no new tests, host or guest investigation, product edits, retry or release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### API-REV-002 — CRR-008 retest: RLY-02…07 (relay/pairing over SR-036/037), item 4 and item 5 complete

- Trigger: [CRR-008](code-review-report.md) Implementation Review Pass 10.0/10 for IR-006/IR-007 (SR-036 DI-27-pair + the SR-037 revision), ARCH-REV-010 Pass, W `663b65e549` + review commit `e7f46ae865` (docs only). Retest plan: rebuild node images from this W; RLY-02's 5x create-and-destroy with attempt/reason logging; RLY-03…07; `pairing-requests-real-servers`, `node-access-model`, a raw CR27-003 check. No prior completed round on this boundary (API-REV-001's Fail concerned the first x64 v4 validation round, before relay/pairing was attempted at all).
- Coverage: [investigation](api-e2e-coverage-investigation.md) "CRR-008 full retest" section, [Cases, Acceptance-Criteria Proof and confidence](api-e2e-execution-coverage-report.md) "CRR-008 full retest" section, [progress](api-e2e-test-progress.md) 15:45…21:12 UTC rows, evidence `evidence/API-linux/RLY/rly-final-evidence/` + `evidence/API-linux/RLY/rly-final-*` (copied from the session-scratch `ab27/harness/logs-13/` into the ticket per SR-040/DEC-039 item 4, Secret Gate clean).
- Deltas: three test-code faults found and fixed across four attempts, all self-resolved except one (RLY-06, an unexplained result stopped and reported, resolved by the SD's DEC-038/SR-039): RLY-02's throwaway repeats needed a real `agentPackages` (`d63fe6cdb8`); `EngineTestNode.start()` needed an opt-in `samePort` so RLY-06's restart keeps the kept computer's pinned address (`d38c2fc624`, per DEC-038/SR-039); RLY-07 needed to wait for the kept computer's peer, not just its record (`21589b6642`). Attempt 4: all 7 RLY cases Pass, 1,413.29 s, guard+primary TERMINAL with an empty stops list. Supplementary `pairing-requests-real-servers` (DEC-037/SR-038, timeouts raised in an uncommitted scratch copy only, PRQ-01…05 Pass), `node-access-model` (23/23 Pass unchanged) and the raw CR27-003 check (Pass) all completed before the heavy VM phase.
- Prior result/confidence: this specific boundary (relay/pairing) had no prior completed round — API-REV-001's Fail concerned an unrelated earlier-round boundary issue (API-11c's image-download failure), not relay/pairing, which had not yet been reached. Current **Pass, 93.3%** (relay/pairing boundary only; the ticket's overall confidence across every boundary is tracked across all of this and the item-5 rounds together, not re-stated here). AC-002/AC-003's relay/pairing parts and AC-011's same-address-restart part now Proven (x64). FU-27-12 (Low, a kept computer's host-address change across a real restart, not this suite's design) stands as the one named residual gap on this boundary.
- Route: normal proportionate code review of the RLY-02/RLY-06/RLY-07 test-code changes, per DEC-038's own closing direction — not yet requested as of this entry. Items 4 and 5 of the programme are both now complete; items 1–5 are all complete.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### API-REV-003 — final ticket-wide result at the merged base (SR-040/DEC-039)

- Trigger: Delivery's DR-001 Blocked — `origin/personal` `5b7bc71aea` (autobyteus-344, agent-runtime node installs) merged into the ticket branch after API-REV-002's Pass (merge `f5f9e4695e`). [handoff-evidence-sr040.md](handoff-evidence-sr040.md) (DEC-039/DEC-040). Four items: (1) rebuild node images, rerun RLY-01…07 once at the merged base, record the kept computer's own runtime install without gating readiness on it; (2) classify the 8 named partial AC parts; (3) one final ticket-wide report (this entry); (4) preserve API-15/RLY evidence before cleanup (done — commits `176f9ffe97`/`d22f2373d7`, Secret Gate PASS).
- Coverage: [investigation](api-e2e-coverage-investigation.md) "SR-040/DEC-039" section, [report](api-e2e-execution-coverage-report.md) "API-REV-003" section, [progress](api-e2e-test-progress.md) this round's rows, evidence `evidence/API-linux/RLY/` (this round's run added alongside the CRR-008 retest's own copy, Secret Gate clean).
- Deltas: RLY-06 now records the kept computer's own `agentRuntimeInstallMode`/`agentRuntimes{...operation}` at its 3 existing stages, no new assertion (`3666fa94c4`); four new/extended unit tests close the real card-level click-wiring gaps DEC-039 named for AC-005 (cancelled Remove), AC-010 (the restart card's Confirm/Cancel) and AC-012 (the Update card's open-vs-direct branch and its own Confirm/Cancel) (`dc9a0fcbaf`); the remaining 11 of the 15 individual AC-part citations were pre-existing tests, now cited for the first time against these specific gaps. RLY-01…07 relaunched once at the merged base: Pass, 7/7, clean `TERMINAL` (empty stops/terms, 5 generations); RLY-02's 5 create/destroy cycles all `ok:true` with zero pairing retries; RLY-06's 3-stage runtime-install sample recorded the install never observably starting within ~92 s of the node's restart while relayed turns kept completing cleanly at every stage; RLY-05/07 confirm no credential leak and no host Docker call. Full per-case durations and evidence paths in `api-e2e-execution-coverage-report.md`'s API-REV-003 Item 1.
- Prior result/confidence: API-REV-002's Pass·93.3% concerned the relay/pairing boundary only, not the whole ticket. Current, ticket-wide: every AC Proven (x64) except AC-006 (Not Proven, partial, scripted-seam only, by design) and AC-008 (Not Proven, arm64 deferred, DEC-006); QR-002/004 Proven, QR-003 Not Proven (partial, no real-network download measured), **QR-001 Fail as measured** (unaffected by the merge — confirmed from source that nothing on the VM-boot/engine-start path changed). Overall confidence **~92%**. Per the gate, a measured Fail not yet given an accepted-unverified-risk disposition blocks a clean Pass, so this round's result is **Fail, attributable solely to QR-001**; DEC-040 (the founder's own decision on QR-001) is pending and is not API/E2E's to resolve.
- Route: per DEC-039's own closing instruction ("hand on by your rules"), code review of this round's two test-code changes, then delivery.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
