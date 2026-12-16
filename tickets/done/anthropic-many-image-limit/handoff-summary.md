# Native Claude image limits — autobyteus-127

Package **anthropic-many-image-limit** · Medium / High · independent reviews. Approved SR-010, ARCH-REV-002 pass, IR-003, CRR-004 pass 10/10, API-REV-002 pass 96.4%, CRR-005 N/A. DR-002 resolves DR-001 via SR-008 Case 60. [Documentation](docs-sync-report.md) · [Verification and finalization](release-deployment-report.md) · [Revision record](delivery-revision-record.md).

Native Claude sends smaller copies only when needed, including on cached summaries. Continue works on previously stuck histories without editing stored messages or pins. A real copied run went from an image-size 400 to a 200 with a stored assistant answer; a repeat send reused Claude's cache. No automatic compaction added. An actual OpenAI request preserved the original bytes. All 13 criteria proven, no outstanding evidence waiver or user check.

Bootstrap origin/personal 5063272bc2 → d14d61cc60 integrated by merge d66de3a87d. Only release-scope records changed since, through fd8355eb7e. Integrated typechecks, build, importer, native continuation, switches, router and repository checks passed. See [evidence](evidence/DEL-01.log).

First reduction can delay Stop. Reduced copies apply EXIF orientation and use only the first GIF frame. A changed image prefix can restart the prompt cache and require one existing signed-thinking retry. Linux arm64 host validation, not a cross-platform release test. [Follow-ups](follow-ups.md) cover whole-request limits and separate baseline defects; no founder data touched.

**Finalize only** per DEC-009 / SR-010. No tag, version bump, publication or deployment. Another team owns any later release.

Ticket 635cb37043 merged and pushed to origin/personal as **454568c8c2afd19c37b394e65443ca3b35ba06f6**. Post-push checkout and cleanup evidence accompanies this archive.
