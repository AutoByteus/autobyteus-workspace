# Documentation review · autobyteus-140 · Task 98 Round 30

Small / Low direct with standing reviews. Verified 5c876f97f6 against refreshed origin/personal b05034e857.

No long-lived edits needed. No project or module guide references the moved file or constant. The same 4096 limit now lives under config rather than api; all four servers still set the same Fastify option. CredentialProxyLocalServerRoutes is internal to one file. No change to public routes, settings, credentials, data, build or validation commands. No tests added, deleted or moved. DESIGN.md, TESTING.md, RELEASE.md and TEST-CATALOG.md remain accurate for this change. FU-001 concerns untouched siblings and requires verification before any cleanup.
