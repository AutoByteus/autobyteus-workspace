# Delivery handoff — 843 · DR-002

Small / High, reviewed route. SR-006 and IR-004 address the beta.2
Design Impact. On the Windows app’s own mirrored connection, Phone Setup
uses the recognised Tailscale IP without testing it from the PC itself.
It still prefers HTTPS when that name answers for the right computer.
LAN permission and all other connection checks remain in place.

- [Verification and delivery](release-deployment-report.md): ARCH-REV-006
  Pass 9.95 (AR-005 text corrected at 983d2d3585), CRR-005 Pass 10,
  API-REV-002 Pass 95%, CRR-006 N/A. Integrated 0c6fd3a63b at 44c3c5f8e5,
  gates and 109 targeted tests passed. AC-1–10 sufficient to publish.
  Real PC and peer pairing proven on the isolated build, not a physical
  phone. AC-11 is a separate check of the installed beta after publication.
- DEC-6 stands: a hostile network forging a /32 lease and Tailscale marks
  could still fool classification in mirrored WSL. Disclosed, not a claim
  of authentication. DEC-8 authorised the isolated test. Round 1 installer
  test limitations and separate follow-ups remain as recorded below.
- DEC-7: one further beta, no stable or hosted deployment. [Notes](release-notes.md)
  and [docs](docs-sync-report.md) updated. 850 verifies the same tag; it
  does not cut another release. See [revision history](delivery-revision-record.md).

**[Beta.3 published](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.3).**
Merged 17f2b474d0, tagged 7570ade7f8. All four workflows passed
after iOS runner/simulator retries; 30 assets and user notes verified.
No hosted deployment. DEC-6 remains. AC-11 / DEC-9: the installed
Windows app.asar matches the published payload and carries the fix.
The released screen itself is unobserved, accepted pending founder
confirmation; AC-10 proves the test build's real UI and peer exchange.
See [evidence](evidence/AC-11-installed-beta3.txt). A grey option on the
released build would reopen the finding. Separate bundle rows stay open.

---

## Historical record · DR-001 (beta.2, superseded)

Windows setup now installs for the signed-in user, checks the folder and
stops before replacing an all-users copy. To switch, uninstall it once,
answer **No** to removing data, and reinstall. Existing all-users copies
still update in place with Windows permission. The server recognises Windows
Tailscale adapters in mirrored WSL, but **Phone Setup still shows the
option as unavailable** on the founder’s PC. The desktop self-check fails.

- Scope: round 1 only. Small / High; reviewed route, SR-005, ARCH-REV-005
  Pass (AR-004 corrected at c513fa731f), IR-003, CRR-001 and CRR-003 Pass
  10/10. API-REV-001 Pass 95%, CRR-004 N/A (no durable test delta).
- [Verification](release-deployment-report.md): sufficient for AC-1–7 and the AC-8 server cases only.
  REQ-8 user outcome blocked (Design Impact, see post-tag finding).
  Base ed51757be7 integrated at 07472eb516. No repeated founder-PC test.
  The original installer journey used his active PC contrary to testing
  policy, with his agreement; API-843-12 shows restoration, not a byte
  comparison of caches/logs.
- DEC-6: a deliberately forged /32 and mark can fool mirrored WSL detection.
  Disclosed to the founder and PM. A Mac reached the beta.2 node over the tailnet;
  no actual paired-phone journey was demonstrated. No update-feed simulation claimed.
- [Docs](docs-sync-report.md) updated. [Release notes](release-notes.md)
  include the one-time switch. DEC-4: one beta only. No hosted deployment.
- [Follow-ups](follow-ups.md): FU-843-01 still open at desktop readiness; -02 and -03 separate;
  -04 already tracked as 827. Other bundle rows remain with the Task, not
  this archive.

**Beta.2 published; ticket completion held.** Merge fd65cceef6, tag
[v1.5.18-beta.2](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.2)
at 9498dbb4fc. All four workflows passed; 30 assets verified. Known issue
published with the installer action. Design Impact to Solution Designer:
prove desktop readiness and selection, not just server detection, in the
approved next round. No terminal return or worktree cleanup yet.
