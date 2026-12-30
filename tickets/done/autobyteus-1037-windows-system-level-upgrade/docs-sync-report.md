# Docs sync — autobyteus-1037-windows-system-level-upgrade

Medium / High, independently reviewed. After API-REV-002 and CRR-002, checked the integrated b8ef9a3cd3 (bootstrap e34ade4fb5, refreshed ecedace944; rerun results in release-deployment-report.md).

**Pass: updated by IR-001 and verified at delivery.** The previous guidance tied a server's requirements to the image that built it. That could turn an unrelated image change into a refusal on every old Windows installation.

- GLOSSARY.md and autobyteus-server-ts/docker/README.md separate image level 4 from package minimum 3. The latter documents the two commands, pin, PID and health checks, and why changing Grok channels does not require the server to change its minimum.
- RELEASE.md documents native execution against the minimum image before signing, including build-only, the independent package legs, and when to retry instead of fixing forward.
- autobyteus-web/docs/electron_packaging.md covers the Windows limit, localized refusal, retained log detail and Continue. No Linux replacement, starter change or protocol migration.
- docs/design-cases.md case 98 records why the old single value was misleading and overriding a level in tests missed it. No collision after refresh.
- DESIGN.md rules on fixed contracts and release gates still apply unchanged. TESTING.md already requires the server workflow trial and names the existing local suite; no new global layer, command or rule. Actual gate and its operator instructions are in the workflow, RELEASE.md and Docker README.

No additional edits to project docs needed. Proceed with the approved beta; follow-ups FU-001–004 remain separate.
