# Grok update channels · autobyteus-882

**Final — DR-004: [v1.5.20-beta.4](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.4) published and verified.** Earlier holds are historical. See [final release evidence](release-deployment-report.md#dr-004--release-resumed-under-sr-020--dec-021).

Medium / Low direct; SR-005, IR-002 and API-REV-001. Independent review gates not applicable. Refreshed origin/personal d206c7f151 already integrated at d197a291e0. Product verified at 97% without a user test.

The Grok row now names the installed channel when known and offers a newer unified version separately. Only an explicit switch changes channels; a refusal leaves the installed version and allows retry. Remote users see a command. No storage transition. Real signed-out behavior verified; successful vendor switch scripted. See follow-ups.md.

DEC-008 requests one new beta and an isolated published macOS check. See [release and verification record](release-deployment-report.md) and [notes](release-notes.md).

DR-001: merged and pushed to personal at 346594bde1; user's checkout updated. **Beta blocked before tagging.** Signed-in startup smoke conflicts with account restrictions. AC-015 requires explicit resolution; AC-016 awaits publication. See release-deployment-report.md.

**DR-002 supersedes DR-001.** Existing CLI sign-ins authorized and documented in DESIGN.md rule 14, merged 73ad365cde. Ten smoke scenarios passed; three Grok startup scenarios failed. Grok 2.0.25 reads the tools but omits the readiness event AutoByteus requires. Solution Designer confirmed this existing compatibility issue and requested a separate prerequisite Task. Hold the beta until it is fixed on personal; then rerun the gates and ship one beta with both changes. No waiver. AC-016 remains signed out and isolated.

## DR-003 — same ticket, second part

SR-019, IR-006, Medium / High independent route. CRR-006 source and CRR-008 test review passed; API-REV-005 98%. Solution Designer folded the startup prerequisite into 882. The server now checks that Grok reads tools on each open rather than waiting for an absent notification. Both real versions ran locally across the merged boundary, including the 1.x → 2.x continuation. New 2.x usage comes from turn totals. No user retest or data transition. See the DR-003 release record for gates, decision and outcome; older holds are historical. The single beta is for both parts, not a second release.

**DR-003 hold:** personal merged at 7d95038b99. The live Grok rows passed. Downloads and post-smoke plan verification failed during a network outage. No tag or published app yet; see release record.

## DR-004 — delivered

One requested beta, v1.5.20-beta.4, contains both parts. DEC-021 resolved the outage hold. All release checks and four workflows passed; downloaded macOS ARM64 beta confirmed the signed-out 1.0.116 stable row, 2.0.25 unified note and Switch button. No live switch performed. Follow-ups remain in follow-ups.md; no outstanding release blocker.
