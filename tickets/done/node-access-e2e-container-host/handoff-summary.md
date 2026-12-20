# autobyteus-142 · Node access on container test hosts

Independent task, not part of Task 98. Resolves Round 31 FU-001/002 and the corresponding autobyteus-16 FU-011. The model suite now tests a computer's network policy on any host. Container policy remains covered separately. The helper comment now describes its real uses; production JavaScript is unchanged.

Small / Low direct with standing reviews (DEC-003). ARCH-REV-001 and CRR-001 passed 10/10. No further test review. API-REV-001 Pass 99.17%. Verified AC-001–005 on unchanged base 1b4121f8d3. Model 23/23 twice, exact two-case negative control, 17 units and 4 HTTP cases passed. AC-005 uses E8 reasoning, not a physical computer run. No accepted unverified gaps. Architecture 84 passed; NAS-80 and a scan timeout failed outside scope. See release-deployment-report.md.

Relay merge SHA and follow-ups.md via Solution Designer to Project Task Manager. FU-001/002 cover the intermittent scan timeout and recurring pattern. No release.
