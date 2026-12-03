# Docs Sync Report: autobyteus-19 (codex-relay-https-19)

## Scope

- Ticket: autobyteus-19, Codex on the relay node's ChatGPT login through the provider relay (no HTTPS).
- Trigger: delivery round 2 (DR-002), after CRR-003, API-REV-002 and CRR-004 passed.
- Bootstrap base reference: `origin/personal` @ `5dd41fbd33`
- Integrated base reference used for docs sync: `origin/personal` @ `218a3f119c` (merge `29de9ea206`)
- Post-integration verification reference: release-deployment-report.md, "Initial Delivery Integration Refresh" (rounds 1 and 2)

## Why Docs Were Updated

- Summary: the change already updated the canonical docs. Delivery added the ticket's new gated E2E suite to the credential-proxy module's Tests list, which names the module's other gated suites.
- Why it belongs in long-lived docs: the suite is the re-check for a new Codex version (residual risk R-1). Future readers need to know it exists and what its gate is.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/credential_proxy.md` | relay behavior; tests list | Updated | The change rewrote the relay sections (CRR-001). Delivery added the gated suite to `## Tests` |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | Codex on a relayed node | No change | Matches the final code: plain-HTTP loopback relay, `codex-relay-home`, no HTTPS. Merged cleanly with the base's edit to another section |
| `GLOSSARY.md` | relay terms | No change | The old line "Codex always uses the API key … HTTPS workspace backend (DEC-115)" was replaced in the change |
| `autobyteus-web/localization/messages/{en,zh-CN}/serverSettingDescriptions.ts`, server setting descriptions | the login-token runtimes setting now accepts Codex | No change | Updated in the change (AC-010, API-04) |
| `DESIGN.md` | project design rules | No change | The change follows the existing rules. It adds no new project-level principle |
| `TESTING.md` | gates, test-only CLI homes, rerun rules | No change | The suite follows the existing "Gates" and "Test-only runtime CLI settings" rules (a throwaway `CODEX_HOME` that symlinks the login). TESTING.md does not list suites one by one |
| `RELEASE.md` | finalization | No change | This delivery followed it with one deviation (the branch name, in the release report). Nothing in it is wrong |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/credential_proxy.md` | Tests list entry | Added a bullet for `codex-login-token-relay-docker.e2e.test.ts`: its gate, what it proves, its cost, and when to rerun it | A durable test that exists only in a ticket report is not discoverable |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Codex login-token relay | Codex's ChatGPT mode on a relayed node uses a custom provider on the loopback relay, a placeholder `auth.json` in `<app-data-dir>/codex-relay-home`, no WebSocket and remote compaction v2. No HTTPS or certificate is needed | design-spec.md | `codex_integration.md`, `credential_proxy.md`, GLOSSARY (in the change) |
| Re-check for a new Codex | The gated Docker suite is the check | api-e2e-execution-coverage-report.md (R-1) | `credential_proxy.md` Tests (delivery) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Codex on a relayed node always uses the API key" (DEC-115) | Codex may use the relay node's ChatGPT login (`AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` accepts `codex_app_server`) | GLOSSARY.md, credential_proxy.md, codex_integration.md |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, archive the ticket, Secret Gate, finalization into `origin/personal`.
- Notes: FU-003 (the settings API refuses the two `TOKEN`-named relay settings) is pre-existing product behavior, not a docs gap. It stays a follow-up.
