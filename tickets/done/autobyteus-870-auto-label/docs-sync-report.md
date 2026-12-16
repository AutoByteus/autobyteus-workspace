# Documentation sync — autobyteus-870, DR-001

**Pass.** Small / Low, direct validation; independent reviews N/A. API-REV-001 on aa98cc6. First delivery fetch and post-verification fetch: extensions origin/main 3eddab2 and workspace origin/personal f504b20997 still bootstrap bases and ancestors. No incoming changes or rerun. See [verification](release-deployment-report.md#verification).

| Project document | Decision and basis |
| --- | --- |
| Extensions README.md, Voice Input | Updated. Explain that Auto delegates detection by omitting the field, while the other choices send en or zh. A configured 2.0.0 update retains the provider and language and needs no new runtime/model. See AC-001–005, API-06 and server/index.mjs:280,483–491. |
| Extensions README.md, Releasing | Updated. Distinguish the previous 2.0.0 sequence from the 2.0.1 package verification → separately approved catalog sequence (DEC-004); no new runtime/app. |
| Extensions TESTING.md | Updated upstream in ebc440f, verified exact SR-003 rule. Tests now derive the expected version instead of repeating it (API-04). |
| Extensions DESIGN.md and RELEASE.md | No change. The existing update contract, signing process and two approvals remain authoritative; version-specific order belongs in README. |
| Workspace DESIGN.md, TESTING.md and RELEASE.md | No change. Ticket evidence only; no extension contract, shared validation policy or workspace release changes. |

The old English/Chinese restriction was misleading copy, not a feature. The HTML fallback stays. Native selects retain their own arrow clearance without the extra 32px rule (SR-004); no new component, API or design rule. See [FU-001 and FU-002](follow-ups.md) for unrelated version assumptions. Next: finalize both repositories without treating a merge as permission to publish.
