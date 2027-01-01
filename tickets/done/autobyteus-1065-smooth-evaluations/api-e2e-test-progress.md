# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2027-01-01 09:57:02 | API-01 | Started |  | script name mapping against a stub instance |
| 2027-01-01 09:57:03 | API-01 | Completed | Pass | evidence/api-e2e/API-01-model-names.txt |
| 2027-01-01 09:58:31 | RT-01 | Started |  | Codex: basic + message while working; output evidence/api-e2e/RT-01-codex.txt |
| 2027-01-01 09:59:56 | RT-01 | Completed | Pass | exit 0 |
| 2027-01-01 10:00:02 | RT-02 | Started |  | Antigravity: basic + message while working; output evidence/api-e2e/RT-02-antigravity.txt |
| 2027-01-01 10:04:40 | RT-02 | Completed | Fail | exit 1 |
| 2027-01-01 10:04:55 | RT-02 | Checkpoint |  | command line not exercised: my wait ended before agy recorded the tool call; rerun step 'command' |
| 2027-01-01 10:07:13 | RT-02 | Completed | Pass | command step, exit 0 |
| 2027-01-01 10:07:19 | RT-03 | Started |  | Grok: basic + message while working; output evidence/api-e2e/RT-03-grok.txt |
| 2027-01-01 10:09:02 | RT-03 | Completed | Fail | exit 1 |
| 2027-01-01 10:09:13 | RT-03 | Started |  | Grok step 'command': sleep 100, wait ends at 90 s |
| 2027-01-01 10:11:17 | RT-03 | Completed | Fail | command step, exit 1 |
| 2027-01-01 10:12:18 | RT-03 | Checkpoint |  | cause probe: ACP recorder in front of grok, sleep 60 |
| 2027-01-01 10:13:49 | RT-03 | Completed | Fail | cause confirmed: Grok sends in_progress only at completion; evidence RT-03-grok-cli-updates.txt |
| 2027-01-01 10:13:49 | RT-04 | Started |  | Claude Haiku: background, busy, delegate; output evidence/api-e2e/RT-04-claude.txt |
| 2027-01-01 10:16:32 | RT-04 | Completed | Fail | exit 1 |
| 2027-01-01 10:17:38 | E2E-02 | Checkpoint |  | desktop build of the worktree running in background (log /private/tmp/e2e1065/build-desktop.log); meanwhile E2E-01 |
| 2027-01-01 10:20:17 | E2E-01 | Started |  | released app 1.5.24-beta.3 as isolated instance iso-53508-9785, new skill scripts, stand-in model |
| 2027-01-01 10:23:01 | E2E-01 | Checkpoint |  | first run: only R1 failed, on my assertion's sentence (released app says EVALUATION_INSTANCE_PACKAGE_INVALID ... no 'agents' or 'agent-teams' folder); assertion fixed, rerunning whole case |
| 2027-01-01 10:25:54 | E2E-01 | Completed | Pass | released app 1.5.24-beta.3 + new scripts: refusal of org-only package, empty agents/ fallback, written answer file, Org/agent/Team, say --to member, exit 3, wait, scan 0, stop (evidence/api-e2e/E2E-01-released-app.txt) |
| 2027-01-01 10:26:26 | E2E-02 | Started |  | packaged app built from the worktree (a0a21bff85), isolated instance |
| 2027-01-01 10:30:18 | E2E-02 | Completed | Pass | Settings import of org-only package, listed, Org run from window answers; start answer appVersion/answerFile 0600/agentPackages/orgs/no key; empty folder refused, nothing made; script run names 1.5.24-beta.3; stop removes (evidence/api-e2e/E2E-02-*) |
| 2027-01-01 10:31:31 | E2E-03 | Started |  | AC-010: evaluator (agent-package-creator with new skill) in isolated worktree app iso-55421-8e8f, claude sonnet, tested agent haiku |
| 2027-01-01 10:35:45 | E2E-03 | Checkpoint |  | 11:31 the evaluator searched the whole disk for its skill's scripts (skill folder in its workspace is a link); macOS logged a permission prompt at 11:31:58; I stopped both searches (PIDs of this run only) and sent one message at 11:34 telling it to follow the link; it continued |
| 2027-01-01 10:39:01 | E2E-03 | Completed | Pass | AC-010: no answer typed into a file, no helper script or function, marker = criteria folder only; one run command for both instances, returned 0.4 s after the later answer; report with outputs and scan 0 findings; one intervention (disk search for its skill scripts) |
| 2027-01-01 10:54:34 | E2E-03 | Started |  | rerun on Claude Opus 5.6 high (evaluator and tested agent), isolated worktree app iso-56554-2f4d, skill cb108ce |
| 2027-01-01 10:57:40 | E2E-03 | Completed | Pass | Opus 5.6 high: evaluator and both tested agents; no answer file, helper script or marker list by hand; one run command, returned 0.8 s after the later answer; scans 0 findings; report 'Better'; 91 s; the safeguard stopped nothing |
| 2027-01-01 12:00:49 | GK-01 | Started |  | converter before (5a0f0c5eb5) and now on every recording |
| 2027-01-01 12:00:59 | GK-01 | Completed | Pass | 14 streams: DeepSeek profile and approval identical; Grok without approval 8 of 10 starts earlier, none later |
| 2027-01-01 12:00:59 | GK-02 | Started |  | live Grok 4.7: run-grok-start.sh agent,team,org |
| 2027-01-01 12:00:59 | GK-03 | Started |  | live Grok 4.7: run-grok-start.sh agent,team,org |
| 2027-01-01 12:00:59 | GK-04 | Started |  | live Grok 4.7: run-grok-start.sh agent,team,org |
| 2027-01-01 12:06:55 | GK-02 | Completed | Pass | recorded 0.00 s after the announcement, 25.1 s before the result; wait names it |
| 2027-01-01 12:06:55 | GK-03 | Completed | Pass | Team member and get_handoff_rules: one call, one result; first run's 2 FAIL lines were my check, rerun all passed |
| 2027-01-01 12:06:55 | GK-04 | Completed | Pass | Org member, rerun with corrected check: all passed |
| 2027-01-01 12:06:55 | GK-05 | Started |  | live Grok 4.7: run-grok-start.sh fail,stop,approval |
| 2027-01-01 12:06:55 | GK-06 | Started |  | live Grok 4.7: run-grok-start.sh fail,stop,approval |
| 2027-01-01 12:08:26 | GK-05 | Completed | Pass | failing command one call/one result; Stop: started once, interrupted once |
| 2027-01-01 12:08:26 | GK-06 | Completed | Pass | approval: not marked started while waiting, started after approve; deny ends denied; a tool_call record exists while waiting (as before) |
| 2027-01-01 12:08:26 | GK-07 | Started |  | round 1's RT-03 command step on a real evaluation instance, grok-4.7 |
| 2027-01-01 12:11:00 | GK-07 | Completed | Pass | wait names sleep 100 while it runs; recorded 100.1 s before its result; the one FAIL line is the scan finding of FU-003 (Grok reads its bundled skill) |
| 2027-01-01 12:11:32 | GK-07 | Checkpoint |  | recorded in the report as RT-03 round 2 (evidence RT-03-round2-grok-instance.txt) |
