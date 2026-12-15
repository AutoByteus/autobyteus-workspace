# Coverage investigation · 110 / Round 15
SR-002 Small / Low; ARCH-REV-001, IR-001, CRR-001. Test harness only. No runtime, legacy retention, data transition or release input. Root AGENTS.md, TESTING.md (server-unit, clean environment, cheap gates, fresh start), autobyteus-server-ts/AGENTS.md, package.json and vitest.config.ts: use installed Vitest forks on disposable local data, no ports, provider, credentials or application. No closer testing guide. No build trigger in test-only diff.

| Case | Scenario and proof | Decision |
|---|---|---|
| API-01 | UC-001 REQ-001 AC-001: renderer documents via in-process schema on image, ordinary policy defaults; UC-002 REQ-002 AC-002: initialize against read-only retired key as root | Both changed files Still Valid: Reused IMP-04a/b,06b,07/07b,08b; base failures, final controls, removal mutants and scope assertions |
| API-02 | UC-003 AC-003 both requirements: real denial, no spy, ordinary defaults | Reused IMP-08/09c/10b; Still Valid |
| API-03 | DEC-003, UC-001/002 capability rather than identity, nonroot mode bypass | Temporary executable probe only: run both files with DAC override; no permanent privilege dependency |
| API-04 | UC-004 REQ-003 AC-004: preserve image policy, suite and scope | Still Valid service and node-policy cases; Reused IMP-11/12/12b/05/16 and 14a/b,15d-f; apply IR impact replacement for schema |
| API-05 | AC-004 graph and project guards | ticket cycles plus three web guards |

6d66a29b1c to b2185d41a4 records only. From 0c2b25fa85 only schema test mock narrowed; its results replaced by final runs. No changed assertions or obsolete runtime paths. No additional durable tests or UI/live layers warranted. No ambiguity.
