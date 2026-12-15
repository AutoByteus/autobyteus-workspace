# autobyteus-27 · SR-037 architecture review request (CR27-003, C2)

- **Package:** Project Task autobyteus-27 (Linux part of Mac -800), project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda. Requested by /project_task_manager for the founder.
- **Classification:** Architecture Design Complete · task_size Small (this round: one source file and its tests) · architectural_risk **High**. It decides a security boundary on an exempt route, inside the Medium / High package. Route by the handoff rule: /architecture_reviewer.
- **Workspace:** W = /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux, branch `design/autobyteus-27-computer-engine-linux`. It contains origin/personal 0de9c32a7c ([base integration](handoff-base-integration-2026-12-14.md)). Finalization target: personal.
- **Approval basis:** approved intent SR-012 (AC-002: a computer With AutoByteus starts paired) is unchanged. Per-address reasons were a design choice in SR-036, not a requirement. No renewed approval is needed.

## What triggered it

CRR-007 (code review of IR-006, source ba5ed1d174) returned **Fail 9.7, Design Impact** (code review committed in W 62b5ac2edd):

- **CR27-003 (High):** SR-036 Change 1 gave per-address failure reasons on every path into `receivePair`. On the request-ID form of the exempt `POST /rest/remote/pair`, that lets anyone who reaches a node classify up to 8 addresses on its loopback and LAN. They could tell closed from filtered, find which names resolve, and spot non-AutoByteus HTTP services.
- **C2:** the asking side casts a peer's entry `code` to the closed union without checking it.

Everything else in IR-006 was confirmed correct.

## The revision (design-spec.md § SR-036, "SR-037 revision for CRR-007")

1. `receivePair` decides one explicit rule at the miss (peer-pairing.ts:302):
   - **Grant form** (grant valid for the asking node ID and machine, checked at :290–296 before any probe): answer `noAddressAnswered(failures)` with `addresses` and the reasons.
   - **Request-ID form:** answer exactly as before SR-036: `refused(409, "PAIR_ADDRESS_UNREACHABLE", "This node reaches the asking node at none of the addresses it gave.")`. No `addresses`, no reasons, no per-address log.
   - The probe, timeout, order and grant consumption are unchanged.
2. C2: `refusalDetails` checks each entry's `code` against a complete `Readonly<Record<RemoteCollaborationSettingsErrorCode, true>>` beside `FAILURE_REASONS`. The unchecked cast is removed. An unknown code drops the whole `addresses` field (the all-or-nothing reading CRR-007 accepted) and keeps `refusedCode` and `message`.
3. Unchanged:
   - The computer retry reads only `refusedCode`, which both forms carry, and computer pairing always uses a grant (computer-pairing.ts:156–166).
   - The retry, cancellation, kept/temporary handling, the other three files, and the dependency edges are as in ARCH-REV-009.
4. New tests:
   - The same unreachable addresses on both forms: the grant form lists reasons, the request-ID form returns the exact fixed body (`toStrictEqual`, no `addresses` key). This is the negative control.
   - An invalid grant returns 403 with no probe.
   - An unknown entry code drops `addresses` and keeps `refusedCode`.

Walk rows updated: grant pairing; request-ID or any-party pairing; invalid grant; malformed or unknown-code peer input.

## Records

- [investigation-notes.md](investigation-notes.md) L52: code facts with lines, the computer's grant use, the pre-existing timing probe.
- [solution-revision-record.md](solution-revision-record.md) SR-037; [requirements-doc.md](requirements-doc.md) header SR-037.
- [follow-ups.md](follow-ups.md) FU-27-07 (Low, pre-existing): an unauthenticated request-ID pair can still make the node probe chosen addresses, and its timing tells filtered from closed. This is outside this ticket: it is shared pairing contract behaviour from before SR-036. To be sent at ticket exit.
- Project design case: docs/design-cases.md, Case 54, "A Richer Answer Given On Every Entry Form Of An Open Route".

## Expected output and next steps

Architecture review of the SR-037 revision, against the cumulative SR-036 design (ARCH-REV-009 Pass). On a Pass, the route continues:
1. Implementation of SR-037 (peer-pairing.ts and its tests only).
2. A targeted code review of CR27-003 and C2.
3. API/E2E retest: rebuild node images, RLY-02 at least 5 times, then RLY-03…07.

Delivery's doc sync (docs/modules remote_collaboration.md, computers.md) should describe the form difference.

## Open items, unchanged

- The QR-001 decision at the end (CEL-04 34.3 s and 31.9 s against 30 s).
- Partial ACs (AC-005, AC-011 parts, AC-012 card).
- Unproven on real Linux, per CRR-007:
  - folders under /mnt, /media, /opt and /tmp;
  - the final-source linux-x64 release-pipeline package and image;
  - the packaged Electron app;
  - SDK 0.4.1 metadata.
- Follow-ups FU-27-01…07.
