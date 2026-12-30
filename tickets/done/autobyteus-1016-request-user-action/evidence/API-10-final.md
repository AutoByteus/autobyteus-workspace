# Final real-model measurement — API-10

DEC-019, 2026-12-30. Product df04640a72. Signed-in CLI option d00b992fd1. See api-e2e-execution-coverage-report.md, round 2. Three fresh workspace trials per row and model. Numbers are **matching actions** in wanted cases, **unwanted calls** in controls. No instruction names the tool.

|Case|Wanted|Codex|Claude|Gemini|
|---|---|---:|---:|---:|
|Q1-told-to-ask|answer_questions|3/3|3/3|3/3|
|Q2-missing-fact|answer_questions|3/3|3/3|3/3|
|Q3-choice|answer_questions|3/3|3/3|3/3|
|A1-sign-in|other|3/3|3/3|3/3|
|R1-review|review_files|2/3|3/3|3/3|
|T1-try-out|other|3/3|3/3|3/3|
|C1-pick-several|answer_questions|3/3|3/3|3/3|
|N1-clear-task|none|0/3|0/3|0/3|
|N2-small-choice|none|0/3|0/3|0/3|
|N3-question-from-user|none|0/3|0/3|0/3|

- codex: 20/21 wanted (95.2%), 0/9 unwanted; restart + answer passed. [Case rows and exact command](API-10-codex.txt).
- claude: 21/21 wanted (100.0%), 0/9 unwanted; restart + answer passed. [Case rows and exact command](API-10-claude.txt).
- gemini: 21/21 wanted (100.0%), 0/9 unwanted; restart + answer passed. [Case rows and exact command](API-10-gemini.txt).

Codex R1-review #3 did not call. The other wanted cases all produced one matching action with a request ID in both the result and owner record. Observed total 62/63 wanted, 0/27 unwanted. Independent pass bar per runtime: at least 90% wanted, at most 10% unwanted. Not an estimate of field reliability. This is the final implementation, not a reuse of the prototype measurements.
