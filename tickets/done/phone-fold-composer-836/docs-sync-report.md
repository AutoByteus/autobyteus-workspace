# Docs sync — autobyteus-836
DR-001 · Medium / Low · direct, reviews not applicable · 2027-01-01

## Scope and reason
API-REV-001 on b48cd48868 plus the ticket, refreshed with origin/personal 02fd3a1d79 at 86c0a07791. The integration checks passed before documentation edits (release-deployment-report.md). The phone reading gesture and Stop with a draft change how to use and maintain a run.

## Long-lived docs reviewed and changes
| Path | Decision | Durable knowledge and source |
| --- | --- | --- |
| autobyteus-web/docs/remote_access.md | Updated | Replace the always-visible assumption with tap sequence, exceptions, focus, layout, restoration and Android vs WebKit. From design-spec.md, usePhoneComposerFold, MobileRunTargetView and the device cases. |
| autobyteus-web/docs/agent_execution_architecture.md | Updated | Shared Stop decision replaces the inline predicate. Folded controls use the existing interrupt path and count unsent files separately from sendability. From IR-001, agentPrimaryAction and PhoneFoldedComposer. |
| DESIGN.md | No change | Same context owns the draft. No new project-wide principle or persistent state. |
| TESTING.md | No change | New cases run under the existing production phone runner, catalog and keyboard proof guidance. |
| RELEASE.md | No change | Standard beta; no new publication path, platform, migration or gate. |

No form was replaced. The shared field classifier replaces a private check; keyboard measurement is shared with the desktop viewer, not a new global setting. FU-001…005 remain outside scope. Pass; proceed with archive and the requested beta.

## DR-002 — one tap, 2027-01-01
Small / Low direct; reviews not applicable. API-REV-002, SR-013. Bootstrap and refreshed origin/personal both d8564b8bde; see integrated gate on b1c70e4807 in release-deployment-report.md.

Pass. Checked autobyteus-web/docs/remote_access.md against the integrated gesture and IMP-12/13 evidence. IR-002 already replaces the two-tap description with one tap to dismiss and fold, including outside an answer field. Android Back still dismisses only the keyboard. No other durable edit needed: agent_execution_architecture.md still describes the unchanged Stop and draft ownership, DESIGN.md has no new principle, TESTING.md already covers the IME/paired checks, RELEASE.md still governs standard betas. The keyboard-open early return and pointer-down keyboard snapshot are gone; keyboard visibility still controls request-card button clearance. No new follow-up. Continue to archive and one new beta.
