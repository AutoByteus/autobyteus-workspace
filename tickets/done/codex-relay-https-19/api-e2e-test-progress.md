# API/E2E Test Progress: autobyteus-19

- Execution coverage report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- Planned cases: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) § Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-02 | — | Checkpoint | — | Investigation written; AC-005 evidence decision requested from /solution_designer; image build running in background (/tmp/api19/image-build.log) |
| 2026-12-02 10:50 | API-07 | Started | — | web typecheck in worktree root |
| 2026-12-02 10:53 | API-07 | Completed | Pass | production errors 0, test-file 85 = baseline |
| 2026-12-02 10:58 | API-08..API-12 | Started | — | gated suite codex-login-token-relay-docker (CRD-01..06), image autobyteus-server:api19-766024702f, evidence/API-08-12-live-r1/; log /tmp/api19/live-r1.log |
| 2026-12-02 11:05 | API-08..API-12 | Checkpoint | — | r1 stopped in CRD-01 setup: `updateServerSetting` refuses AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES / _LOGIN_TOKENS ("Sensitive settings must use their write-only credential editor": name rule /TOKEN/, pre-existing) -> C1 never listed Codex -> SIGNED_OUT. Harness cause, not product: suite now writes .env (owner's real path, as docker-8001) + restart. FU-003 to record. Pairing via host.docker.internal forwarder worked. Cleanup of r1 verified. Rerunning as r2 |
| 2026-12-02 11:06 | API-08..API-12 | Started | — | r2, evidence/API-08-12-live-r2/, log /tmp/api19/live-r2.log |
| 2026-12-02 10:50 | API-08..API-12 | Checkpoint | — | r2 done (exit 1). Relay path works: Codex SIGNED_OUT before / SIGNED_IN after listing; models via relay; every Codex turn reached chatgpt.com and got 429 "You've hit your usage limit ... try again at 10:31 AM" (container TZ UTC -> 11:31 CET): the ChatGPT plan quota, an environment limit. CRD-03 login-missing refusal Pass-shaped; CRD-06 unchanged true (23 calls). CRD-05: Gemini had no relayed call (catalog static) -> suite now sends a Gemini turn. Model pick fixed to gpt-6.1-terra; usage limit labelled ENVIRONMENT. Next: r3 after 11:35 CET |
| 2026-12-02 11:36 | API-08..API-12 | Started | — | r3, evidence/API-08-12-live-r3/, log /tmp/api19/live-r3.log |
| 2026-12-03 | API-08..API-12 | Checkpoint | — | r3 done (exit 1): CRD-02, CRD-03, CRD-06 Pass; CRD-01 turn answered (RELAY19-DOCKER-OK, codex/responses 200) but `find / -xdev` skipped the data volume (harness; reproduced in a control container); CRD-05 routing lines present (anthropic/loginToken RELAY_LOGIN_TOKEN_NOT_SET, gemini/apiKey RELAY_KEY_NOT_SET) but native runtime completes its turn with an ERROR frame, so `gemini.ok` was true (harness assumption). Both fixed in the suite. r4 = CRD-01, CRD-04/05, CRD-06 only (-t); CRD-02/03 stand from r3 |
| 2026-12-03 | API-08, API-12 | Started | — | r4, evidence/API-08-12-live-r4/, log /tmp/api19/live-r4.log |
| 2026-12-03 | API-08, API-12 | Completed | Pass | r4 exit 0: CRD-01, CRD-04/05 (routing), CRD-06 pass; CRD-02 (API-09), CRD-03 (API-10) Pass in r3 |
| 2026-12-03 | — | Checkpoint | — | Report, revision record written; images and /tmp/api19 removed; committing and handing off to /code_reviewer |
| 2026-12-03 | — | Checkpoint | — | Round 2 (DR-001 Local Fix, IR-002 1435d16b90 on merge bc23191b1a, CRR-003 Pass): rerun CRD-01..06 once on the merged state. Image autobyteus-server:api19-1435d16b90 = beta + merged server package + merged entrypoint.sh and starter/*.mjs (the base's only Docker changes; system level 2 unchanged); build log /tmp/api19/image-build.log |
| 2026-12-03 12:15 | API-08..API-12 | Started | — | r5 (round 2), all of CRD-01..06, image autobyteus-server:api19-1435d16b90, relay node dist/app.js from 1435d16b90, evidence/API-08-12-live-r5/; log /tmp/api19/live-r5.log |
| 2026-12-03 12:18 | API-08..API-12 | Completed | Pass | r5 exit 0: CRD-01, CRD-02, CRD-03, CRD-04/05 (routing), CRD-06 all pass in one run on the merged state (5 tests, 186.6s). Test images and /tmp/api19 removed |
