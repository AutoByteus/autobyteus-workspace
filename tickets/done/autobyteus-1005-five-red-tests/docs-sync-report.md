# Docs sync — autobyteus-1005

DR-001 · Small / Low · direct (independent reviews N/A). API-REV-001 on the bootstrap and integrated base origin/personal a76b79f826; no incoming commits. Verification: release-deployment-report.md.

| Document | Result | Reason |
| --- | --- | --- |
| DESIGN.md and docs/design-cases.md | Case 44 updated by SR-003 | IMP-F01 demonstrated that a direct dependency resolving in Vitest need not resolve in the server type gate. Case 44 records reuse of the server-owned useMigratedTestDatabase helper instead of importing repository_prisma in test-support. No new design rule. |
| TESTING.md, TEST-CATALOG.md | No change | Same gates, commands, groups, vault policy and cleanup rules. The harness binds the existing run database before opening the vault and releases it after reset. No new or moved tests. Nested Nuxt memory issue already tracked (1001 FU-004); standalone command passed unchanged. |
| RELEASE.md | No change | No new release or deployment path. |
| autobyteus-web/docs/settings.md | No change | Two existing settings gain localized descriptions, not new behavior. The catalogs own the text. |
| autobyteus-server-ts/docs/modules/secret_management.md | No in-scope change | Test Vault describes the sharing node correctly. Separate older Gemini guidance: FU-004. |

The AGY case no longer filters aggregate Team frames or waits there for a reply. It uses the existing member channel; no production protocol, fallback or removed product component to document. Discovery still reports only the HTTP status. FU-001/002 relate to unavailable test nodes, not these fixes. **Pass** — Case 44 is durable; no additional project edits.
