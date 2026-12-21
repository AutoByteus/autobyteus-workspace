# API/E2E revision record — 888

| Revision ID | Trigger | Upstream | Prior | Current |
|---|---|---|---|---|
| API-REV-001 | Solution Designer lifted IR-001 hold; [handoff](implementation-handoff.md) | SR-006, UIS-001/002, IR-001; direct Medium / Low | N/A | Pass 97.3% |

## API-REV-001 — runtime account and session proof

- Baseline AC-015..024, no prior failure. [Investigation](api-e2e-coverage-investigation.md) and [report](api-e2e-execution-coverage-report.md) list cases, exact commands, durable paths and evidence. 142d307aa9, cb990a74d8, cebf3d0cea, c181f711d2.
- Removed obsolete local-key tool coverage and Grok's local-key turn; retained sign-in/relay checks. Moved gated callers to test-owned loopback, added account, migration, Claude and Codex continuity proof. API-01b fixed the Team test observer (688); API-06a corrected synthetic SSE/upgrade responses; API-06 allowed the required journal read. No relaxed assertion or product edit.
- API-01..07 on isolated macOS. Broader Required → completed (92.1% to 97.3%). No real provider inference except the requested Terra signed-in case. No in-scope failures or decisions outstanding. No release. Delivery next; review not required.
