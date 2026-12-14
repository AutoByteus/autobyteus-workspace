# Delivery Handoff Summary: autobyteus-27 Computer Engine on Linux x64

**Result: Blocked (DR-001).** The base is integrated, the integrated checks pass and the docs are synced. Delivery cannot finalize yet: one requirement is failed with no decision, the validation report has no final ticket-wide result, and merge and release are not authorized.

## State

| Item | Value |
| --- | --- |
| Classification / route | Medium / High, reviewed (not reclassified) |
| Worktree W | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux`, `design/autobyteus-27-computer-engine-linux` |
| Base | `origin/personal` `5b7bc71aea`, merged as `f5f9e4695e` (92 commits, no conflicts). DR-001 docs and records are committed locally on top. |
| Extensions E | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions`, `feat/autobyteus-27-computer-engine-linux` `b837020e3c`, current with `origin/main` `c279b6aa56` |
| Pushed / merged / released | Nothing |

## What changed for users

The Computer Engine runs on Linux x86_64 hosts with KVM and QEMU: plain computers and computers with AutoByteus, shared folders, kept computers and in-place engine update. In the server core the product change is small: computer pairing retries an unreachable miss (3 attempts) and a grant holder sees why each address failed.

## Open items, in the order they block

1. **QR-001 failed, undecided.** First computer from a stopped engine was ready in 34.3 s (API-08c CEL-04) and 31.9 s (API-08b); the limit is 30 s. CEL-13, also from a stopped engine, took 24.8 s. SR-033 21:05 says the Solution Designer decides at the end. There is no `DEC-*` row yet.
2. **No final ticket-wide validation result.** The execution report still opens with API-REV-001 Fail 47.1%, its confidence table is from that round, and its Acceptance-Criteria Proof predates item 5 and the CRR-008 retest. API-REV-002 Pass 93.3% covers relay and pairing only.
3. **Criterion parts with no cited proof and no accepted risk** (table in [release-deployment-report.md](release-deployment-report.md#verification)): AC-005 (cancelled or failed Remove; Off with a kept computer), AC-010 (card Confirm / Later / Cancel), AC-011 (idle stop of a kept computer; delete with the engine off; sweep of leftovers beside foreign ones; lost folder omitted), AC-012 (card for Update). Several have unit tests in `autobyteus-server-ts/tests/unit/computers/` that the report does not cite. These paths are shared code this ticket does not change, so citation or a decision may be enough; new VM runs may not be needed.
4. **Merge and release are not authorized.** Required: the founder's explicit authorization through the Mac PTM, the Mac parity check (the pairing path is shared), and notice to the PTM before either merge. Order once approved: app reading contract v4, then one package 1.0.0, then the catalog.

## Also for the decision

- Live results predate the base merge. The base (autobyteus-344) now sets `AUTOBYTEUS_TEMPORARY_COMPUTER=1` on a temporary computer's node, and a kept computer's node installs and updates agent runtimes (about 2 GB). Neither was exercised on this Linux engine. Delivery did not run live tests; they are API/E2E's under the execution gate.
- Evidence durability: the API-15 card evidence exists only in the untracked `autobyteus-web/test-results/` of W, and the RLY-01…07 evidence only in `/home/ryan-ai/hdd_drive/ab27/harness/logs-13/`. Worktree cleanup would delete the first. Keep or copy them before cleanup.
- Follow-ups FU-27-04…07, FU-27-12 and the new FU-27-13 are not yet sent.

## Required residual lines

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
