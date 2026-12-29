# Documentation sync — autobyteus-827

DR-001 · Small / Low · direct, independent reviews N/A. API-REV-001 on SR-003 / IR-002.
Bootstrap f547dadce7; reviewed integrated 75b2a3eee3 including origin/personal 554a1c0a34 after the checks in evidence/DR-001-integration.log.

| Document | Disposition | Reason |
| --- | --- | --- |
| test-support/native-input-history/README.md | Updated in implementation, verified at delivery | Replaces the stale harness description with the current stream, snapshot, pending tray, socket stand-in and single-consumption checks for standalone and Team member pages. |
| autobyteus-web/docs/agent_execution_architecture.md | No change | Workspace harness and web-boundary rule still accurate. Neither obsolete mock represents a product API. |
| DESIGN.md | No change | Tests observe real state without product hooks or a new message policy. |
| TESTING.md, TEST-CATALOG.md | No change | Same commands and test locations. Probe-specific requirements belong in headers, not global policy. The type-gate environment finding is FU-003, not a new testing rule. |
| RELEASE.md | No change | No version, rollout, package, schema or release procedure changes. |

The SDK chat probe header documents browser priority and minimum Chromium 147 (D-7). The story explains the owner-side stop check (D-4); the demo helper names the only excused sentence (D-6). D-5 replaces obsolete input projections and removes two dead mocks. No shipped component removed or changed, no D-1–3 waiting behavior to document. No additional long-lived edits needed. **Pass** — proceed to finalization.
