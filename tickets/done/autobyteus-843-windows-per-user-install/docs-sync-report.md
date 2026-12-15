# Docs sync — autobyteus-843 · DR-002

Small / High, reviewed; SR-006, ARCH-REV-006 Pass, CRR-005 Pass,
API-REV-002 Pass, CRR-006 N/A. Checked 44c3c5f8e5 against 0c6fd3a63b.

- Verified both sets of edits in autobyteus-web/docs/remote_access.md:
  selection rather than universal probing, a narrow Windows exception for
  the two mirrored IPs, continued HTTPS identity check and preference, and
  the separate paired dictation instructions. No obsolete requirement to
  reach the mirrored Tailscale IP from the PC. No remaining consumer of
  ComposedWays.tailscaleDetected. docs/design-cases.md cases 55–56 capture
  the classifier and the need to trace the desktop check through to a peer.
- No new setup, admission policy, installer or server changes. Round 1 guides
  still apply. DESIGN.md, TESTING.md and RELEASE.md already cover isolation,
  merge verification and beta actions; DEC-8 is specific to this ticket.
- [Notes](release-notes.md): keep DEC-2 and replace the beta.2 warning with
  the DEC-5 fix for beta.3. Include 848's separate actions in publication.
  Beta.2’s original warning remains accurate for that version.

Published 843 and 848 actions together on beta.3 after the four
workflows passed. Verified notes on GitHub. DEC-9 records the exact
AC-11 limit in requirements and the delivery report; it changes no
product behavior or general project policy.

---

## Historical record · DR-001 (beta.2, superseded)

Small / High, reviewed. CRR-004 after API-REV-001. Bootstrap 940936fd26;
integrated ed51757be7 at 07472eb516. Verification: [delivery report](release-deployment-report.md).

| Long-lived document | Result and reason |
| --- | --- |
| autobyteus-web/docs/electron_packaging.md | Updated. The assisted NSIS pages no longer offer an install scope. Document folder validation, the refusal and the one-time Keep path, and distinguish new installs from continuing all-users updates. The include is now build/windows/installer.nsh, replacing uninstall.nsh. |
| autobyteus-server-ts/docs/features/remote_access.md and autobyteus-web/docs/remote_access.md | Checked implementation's updates against the classifier and network service. The mirrored WSL exception requires a /32 plus a mark. Clarify why these signals are not authentication in the server guide. |
| autobyteus-server-ts/docs/design/node_access_model.md | No policy change. NA-1 and NA-3 still require credentials and network admission separately; interface recognition details belong in remote_access.md. |
| DESIGN.md, TESTING.md, RELEASE.md | No change. Existing rules cover contracts, disposable test guests, branch builds for Windows packaging, release checks and user-action notes. The PC testing deviation is not an exception to adopt. |

The packaging guide now explains why customInstallMode must not govern the
uninstaller and why the updater is distinct from a manual install (design
walk, AC-1–6, API-843-05–11). The network guide records the limit of address
recognition (DEC-6, P-8, API-843-13/16). No end-user configuration or
data migration was introduced. The [release notes](release-notes.md) retain the installer line. After
the beta.2 check, Solution Designer replaced the proposed Phone Setup fix
line with a known issue. No new desktop readiness behaviour is claimed.
**Docs sync: Pass. Product handoff: held for Design Impact.**
