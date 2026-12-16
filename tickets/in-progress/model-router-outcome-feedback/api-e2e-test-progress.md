# API/E2E test progress — 314

2026-12-16 UTC, E1 9b404e7b5c plus test changes

|UTC|Case|Step|Result|Note|
|---|---|---|---|---|
| 17:18:05 | API-01 | Started | - | D-10 test vault status, no credentials read |
| 17:20:31 | API-01 | Completed | Pass | Vault status configured Anthropic/Grok. GraphQL read 17:18:47.384Z 31 models, autobyteus Kimi kimi-k3 blocked, 30 unblocked. |
| 17:20:31 | API-01 | Started | - | AC-021 Kimi blocked → Sonnet 5.5 router → Grok. One case, fail closed on missing test vault. |
| 17:22:03 | API-01 | Completed | Fail | F-314-01 AC-021: Kimi live 429 insufficient balance. TURN_FAILED error_kind null; after 45s zero proposals or requests. Not a Sonnet miss. |
| 17:22:55 | API-02 | Started | - | stored-router-launch 2 scripted cases. Real lifecycle via built Studio. |
| 17:23:24 | API-02 | Completed | Pass | Both modes: old AGY process stopped, pending same ID, Talk delivered real journal handover to Codex, settings-only edit, fresh replacement after two changes. |
| 17:23:24 | API-06 | Started | - | Catalog and narrow diagnostics for the two new files first; no full gates on failing candidate. |
| 17:24:11 | API-06 | Completed | Pass | check:test-catalog 3656 in 65 groups; focused semantic and syntactic diagnostics zero each. No broad gate verdict. |
