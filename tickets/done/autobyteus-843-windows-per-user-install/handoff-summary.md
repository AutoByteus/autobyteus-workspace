# Delivery handoff — 843 · DR-001

Windows setup now installs for the signed-in user, checks the folder and
stops before replacing an all-users copy. To switch, uninstall it once,
answer **No** to removing data, and reinstall. Existing all-users copies
still update in place with Windows permission. Phone Setup recognises
Windows Tailscale adapters in mirrored WSL.

- Scope: round 1 only. Small / High; reviewed route, SR-005, ARCH-REV-005
  Pass (AR-004 corrected at c513fa731f), IR-003, CRR-001 and CRR-003 Pass
  10/10. API-REV-001 Pass 95%, CRR-004 N/A (no durable test delta).
- [Verification](release-deployment-report.md): sufficient for AC-1–8.
  Base ed51757be7 integrated at 07472eb516. No repeated founder-PC test.
  The original installer journey used his active PC contrary to testing
  policy, with his agreement; API-843-12 shows restoration, not a byte
  comparison of caches/logs.
- DEC-6: a deliberately forged /32 and mark can fool mirrored WSL detection.
  Disclosed to the founder and PM. No phone-to-PC or firewall proof; only
  with the founder's go after release. No update-feed simulation claimed.
- [Docs](docs-sync-report.md) updated. [Release notes](release-notes.md)
  include the one-time switch. DEC-4: one beta only. No hosted deployment.
- [Follow-ups](follow-ups.md): FU-843-01 covered; -02 and -03 separate;
  -04 already tracked as 827. Other bundle rows remain with the Task, not
  this archive.
