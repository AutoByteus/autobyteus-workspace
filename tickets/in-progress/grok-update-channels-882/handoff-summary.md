# Grok update channels · autobyteus-882

Medium / Low direct; SR-005, IR-002 and API-REV-001. Independent review gates not applicable. Refreshed origin/personal d206c7f151 already integrated at d197a291e0. Product verified at 97% without a user test.

The Grok row now names the installed channel when known and offers a newer unified version separately. Only an explicit switch changes channels; a refusal leaves the installed version and allows retry. Remote users see a command. No storage transition. Real signed-out behavior verified; successful vendor switch scripted. See follow-ups.md.

DEC-008 requests one new beta and an isolated published macOS check. See [release and verification record](release-deployment-report.md) and [notes](release-notes.md).

DR-001: merged and pushed to personal at 346594bde1; user's checkout updated. **Beta blocked before tagging.** Signed-in startup smoke conflicts with account restrictions. AC-015 requires explicit resolution; AC-016 awaits publication. See release-deployment-report.md.

**DR-002 supersedes DR-001.** Existing CLI sign-ins authorized and documented in DESIGN.md rule 14, merged 73ad365cde. Ten smoke scenarios passed; three Grok startup scenarios failed. Grok 2.0.25 reads the tools but omits the readiness event AutoByteus requires. Solution Designer confirmed this existing compatibility issue and requested a separate prerequisite Task. Hold the beta until it is fixed on personal; then rerun the gates and ship one beta with both changes. No waiver. AC-016 remains signed out and isolated.
