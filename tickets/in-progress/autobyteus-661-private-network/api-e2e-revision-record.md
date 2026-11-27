# API/E2E Revision Record — autobyteus-661

The latest coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, code-review-report.md, CRR-002 (slice T-3) | SR-001 (+ decision (b), CR-001/CR-002 decisions), ARCH-REV-004, IR-001, IR-002, CRR-001, CRR-002 | N/A | Pass / 95% |
| API-REV-002 | Code reviewer, code-review-report-t4.md, CRR-005 (slice T-4) | SR-001, ARCH-REV-004, IR-003, IR-004, CRR-004, CRR-005 (T-3 test review CRR-003 Pass) | Pass / 95% (T-3) | Pass / 95% (T-4) |

## Revision Entries

### API-REV-001 — slice T-3 (node keys, one pairing model, migration) at b59628b4bf

- Trigger: `/code_reviewer`, `code-review-report.md` (CRR-002, Pass).
- Commit under test: b59628b4bf, which also contains 7f723d717b (T-4 part 1, not code-reviewed); runs in API/E2E's own clone.
- Coverage changes: new durable `autobyteus-server-ts/tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts` (PRQ-01…05).
- Cases: API-01…API-08, API-R1 (IMP-01…07 reused).
- Environment: three built servers; Docker nodes with this commit's server package; the released 1.5.14-beta.7 image for the upgrade.

#### Prior Failure Resolution

None.

- Canonical artifacts: investigation, report, progress log (new).
- Current result: Pass, 95%.
- Remaining risks: 7f723d717b unreviewed (reviewed with T-4); the Manage Nodes UI and probes are T-6 (FU-661-02); the private-network machine rule has no producer before T-4.

### API-REV-002 — slice T-4 (private-network identity, discovery, relay route) at 1bd18104ff

- Trigger: `/code_reviewer`, `code-review-report-t4.md` (CRR-005, Pass).
- Commit under test: 1bd18104ff (the reviewed T-4 head); API/E2E's own clone.
- Coverage changes: new durable `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` (PN-01…PN-08, PN-08 gated on the scripted AGY runtime); `tests/helpers/fake-network-relay.ts` gains `closeTunnels()`.
- Cases: API-T4-01…05, API-T4-09, API-T4-R1 (IMP-T4-01…10 reused).
- Environment: two built servers, each with a stand-in `provides: private-network` extension installed from a catalog the test signs, and a stand-in network relay into the other node's real caller socket; the build-only release run 45990822513.

#### Prior Failure Resolution

None (T-3 round passed; its test review CRR-003 passed; the label note was fixed by implementation in d68bd559e1).

- Current result: Pass, 95%.
- Remaining risks: the real AutoByteus Network program, Tailscale sign-in, real machine list and tailnet transport, mDNS across two computers and the Electron PAC (PoC 2a, T-2, T-5, T-6). Observation for T-6: the Nodes API gives no reason value for "Private Network is off" on a private-network peer.
