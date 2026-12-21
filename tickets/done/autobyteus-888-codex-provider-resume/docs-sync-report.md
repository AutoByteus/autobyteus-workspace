# Documentation sync — autobyteus-888

DR-001, Medium / Low, direct; SR-006 → IR-001 → API-REV-001. Reviewed route not applicable. From initial parent 673baca1f7 via solution base 0ba72e1eaa to origin/personal 2591938857 integrated at d1911b33fa. Updated after [integration checks](release-deployment-report.md) passed.

| Current documents | Result and reason |
| --- | --- |
| Root README, server README, server docs/modules/agent_runtimes.md | Updated. Replaced the local sign-in/API key switch with CLI accounts. Distinguished native and DeepSeek keys and C1 relays. Account no longer writes a mode. Documented nullable key instead of auth, label and actual vault problems. |
| GLOSSARY.md; server docs/modules/codex_integration.md, agent_execution.md and run_history.md | Updated. A saved thread can be unavailable because of its provider, not only a missing rollout. Recognized refusals, reply mismatch and owner-driven renewal before a turn; not an auth/network retry. Corrected stale Claude helper and spawn names. |
| Server docs/modules/antigravity_cli_runtime.md and llm_management.md | Updated. CLI vs relay; a model may be unavailable on sign-in. Claude direct environment drops API keys. Loopback vs explicit subscription gate for prompt-cache cases 004–006. |
| Server docs/modules/credential_proxy.md and secret_management.md; web docs/settings.md | IR-001 already replaced the local model-key routes and Claude setting copy. Verified against ProviderRelayAccess, the existing migration, AgentRuntimeRow and AgentRuntimes query. Grok runtime doc still matches the CLI's own environment. |
| DESIGN.md, TESTING.md, RELEASE.md | No further change. Clean-cut server/web contract and saved-data rules still apply. TESTING.md already changed in 23fc8f2c64 for test-owned Claude; individual subscription gates belong in suite headers/module docs. No new release process. |

Checked current Markdown for removed setting names, key-mode instructions, deleted live runtime-tool test and old Claude spawn helper; no active instructions remain. Historical tickets and the withdrawn architecture review are not current guidance. [Notes for the next release](release-notes.md) include key-only users and stable Claude upgrades. No docs blocker.
