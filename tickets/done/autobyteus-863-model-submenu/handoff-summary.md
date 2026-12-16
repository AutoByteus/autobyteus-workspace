# Delivery handoff — autobyteus-863

Small / Low, direct (architecture, source and test reviews N/A). SR-001 → IR-001 → API-REV-001, with SR-002 adding release only. The release requirement supersedes earlier no-release text. No node deployment.

RunSettingsCard now uses the existing in-place picker for every editable runtime (04ad2a2354ec). This delivers 729 REQ-015 / DC-08 once: 729 should integrate it and recheck AC-023, not reapply the change. Locked runtimes, the narrow sheet, New chat and Model Routing are unchanged. No data transition.

Verified on 5a267c7d37: origin/personal d3474a7b99 already integrated; no new commits to retest. API/E2E 95.7%, 255 focused tests and Chrome with a real node and scripted providers. Both docks open: at 1440×900 and 1024×768 all 14 model names fit, scrolling reaches the last, selection enables Save, dismissal preserves the draft. Reasoning details and the compact closed value can shorten; the title retains the full selection. See follow-ups.md (FU-001–003).

See docs-sync-report.md and release-deployment-report.md for verification and AC-006. Evidence paths in earlier reports are historical: resolve filenames under this archive's evidence/ directory.

DR-001: finalized and pushed as 13a824c19e on personal; user checkout fast-forwarded. All pre-tag checks passed on that merge after recovery (13/13 smoke, no waiver). AC-006 pending the user's Beta/Stable decision (DEC-004); no tag or publication. See delivery-revision-record.md.

DR-002 supersedes the pending decision. User chose Beta. Published [v1.5.18-beta.5](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.5) on b54f904a43 for desktop, Android and server, 30/30 GitHub assets verified. **Partial release**: Apple rejected TestFlight upload because 1.5.18 was already approved (90186, 90062). No tag retry or node deployment. AC-006 blocked pending fix-forward; see release-deployment-report.md and evidence/DR-002-ios-upload.txt.

**DR-003 — Released [v1.5.19-beta.1](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.19-beta.1)** on 253308e508, SR-003 / DEC-005(b). All four tag workflows passed on the first attempt, including the TestFlight upload of 1.5.19 (407); all 30 GitHub assets verified. AC-006 complete. Earlier beta.5 remains partial; no stable 1.5.18 issued. See release-deployment-report.md DR-003; FU-004 warns against letting subsequent betas default back to 1.5.18.
