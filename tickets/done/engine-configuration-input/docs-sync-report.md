# Documentation review · autobyteus-126 · Task 98 Round 25

Small / Low direct with standing reviews. Compared 18f0870a6f to refreshed origin/personal c091362d25.

**No long-lived edits needed.** The handler now declares ApplicationBackendConfiguration and the launcher uses it instead of both importing a Pick of the platform service. The platform still supplies ApplicationConfigurationService. The account of context.configuration in autobyteus-server-ts/docs/modules/application_engine.md (host application ID, key-only worker input, typed failures) remains correct. No documented API or SDK change. The new type import follows the existing fresh-start build rule. No test grouping, command, release path, persistence or project rule changed; DESIGN.md, TESTING.md, RELEASE.md and TEST-CATALOG.md remain current for this change.
