# Receipt verification — autobyteus-840 parts 2-4 (840-F3, the Linux layer, 840-F4)

- Receipt: delivery engineer, DR-002, 2026-12-14. Verified by the Solution Designer, 2026-12-14.
- Identity: the same Task and parts (SR-002…SR-007; ARCH-REV-002 Pass; CRR-001 Pass 9.95; API-REV-002 Pass 94.6%; CRR-002 not applicable).
- Verification record: `release-deployment-report.md`: evidence judged sufficient for AC-4 (desktop 1-2 s in mirrored mode, was 134 s), AC-5, AC-6, AC-7 (layer installed on a setup from beta.3's archive, data kept), AC-8, AC-9, AC-10 (installer layer id = archive mark `76c7a5d9…`, 0 CR bytes, also on the published files), AC-11 except its last clause, AC-12. Open: AC-11's "the in-place server update follows", which needs the founder's beta.3 → beta.4 update.
- Finalization: merge `9f6359f1f8` and records `2a697882e3` on `origin/personal` (checked).
- Release: `v1.5.17-beta.4` → `86b9de4161`, pre-release, 30 assets (`gh release view`); stable still v1.5.16. Beta and the Codex waiver by DEC-10; Grok passed, its waiver unused.
- Cleanup: delivery's worktrees removed; the ticket worktree and branch kept (correct, the Task continues).
- Result: **parts 2-4 verified.** The Task stays open: AC-11's last clause on the founder's PC; 840-F1, 840-F6 (from FU-840-04), CR-1, 840-V1…V3, 840-F5 and the remaining 792 follow-ups. FU-840-03 sent to the PM (test tooling, outside this Task); FU-840-02 stays a pre-stable recheck in this Task.
- Addendum 2026-12-14 16:42: AC-11's last clause proven on the founder's PC (investigation P-11): beta.3 → beta.4 by the app's update, then the starter's in-place server update succeeded; the desktop drew 1 s after Xvnc. 840-F6 also seen in real use (an unattended automatic update left the app closed).
