# API-REV-001 — progress (CET, 2026-12-21)
- 12:21:23 Started API-01 • migration and non-live load
- 12:25:11 API-01 checkpoint • built server and sanitized bootstrap pass. Scripted AGY restart, Continue and usage-limit suites running serially, live gates closed. Extract shared built-run harness for 03/06; reload after extraction.
- 12:32:06 API-01 checkpoint • usage-limit 33 passed, 5 gates closed including 3 live. Scripted Continue running.
- 12:35:30 API-01 checkpoint • scripted Continue 27 passed; TFC-14 (live) and separate load measurement gated. Moved shared server helper loaded with the lost-session suite, 4 skipped as intended. Running AGY restarts.
- 12:36:57 Completed API-01 • Pass 67 passed, 130 gated skips. 19 files loaded. No removed names.
- 12:36:57 Started API-02 runtime GraphQL, availability, direct grants, P-1 and migration evidence audit
- 12:39:31 Completed API-02 • Pass 22 passed. Four direct route assertions before AR-01; statuses from scripted CLI, AAR-04 over MCP.
- 12:39:31 Started API-02b synthetic startup migration
- 12:39:45 Completed API-02b • Pass Failed index write preserved settings. 17 rows Default in use; no copied setting; restart still SUCCEEDED attempts 2.
- 12:39:46 Started API-03 isolated Claude restore with synthetic upstream
- 12:40:03 Completed API-03 • Pass Real CLI, APRICOT on a synthetic pass; PLUM on direct route through test helper, same session, history, no marker or key in home.
- 12:40:03 Started API-06a Codex rehearsal old key to default provider, both locally answered
- 12:40:21 API-06a checkpoint • local seed turn ended without a text delta. Check synthetic SSE shape before any signed-in run.
- 12:40:54 Completed API-06a • Pass Local rehearsal only. Fixed fixture SSE delta and 426 for WebSocket upgrade; 1 marker. No subscription in this case.
- 12:40:54 Started API-01b web scripted model lists, no real model
- 12:45:14 API-01b checkpoint • API-11,14,14b,19 passed. API-12 timed out seeding a scripted native Team turn before Claude. Inspect the fake upstream and wire.
- 12:46:16 API-01b checkpoint • listen for member completion on its own stream (688 C-6), keep Team command and turn assertion; targeted rerun.
- 12:47:37 Completed API-01b • Pass 4 passed initially; Team probe waited on wrong socket. API-12 passed using the member stream, including restart and second reply.
- 12:47:38 Started API-04 catalog, guards and typechecks
- 12:49:22 API-04 checkpoint • catalog 3669 files/65 groups; server types prod 0, tests 840/272 exactly baseline. Web types then conversation-order pending.
- 12:52:46 Completed API-04 • Pass 3669 files/65 groups; no new cycle; no production errors, tests match both baselines; 85 conversation-order checks.
- 12:52:47 Started API-04b fresh clone ARM64 desktop proof
- 12:55:05 API-04b checkpoint • new clone checked out cebf3d0cea, no workspace caches or vendor folders copied.
- 12:57:18 API-04b checkpoint • repository artifact hygiene and licensing passed; frozen install complete in 65.2s. Desktop packaging running.
- 13:04:00 Completed API-04b • Pass cebf3d0cea; unsigned package, host and bundled checks incl. Electron spawn. No release.

## Broader validation decision
Required • post-repository 645/7 = 92.1%. Scores (requirements, directness, integration, environment, failures, UI, durable): 88/95/91/92/97/86/96. The preview bypasses real node reads and loopback cannot prove a subscription answer. Use headless Chrome via credential-attached local Nuxt/isolated built server, simulated CLI state and disposable vault, and one isolated signed-in Codex scenario (private config plus TESTING.md login link, no credential output). No unrelated real model, no founder app access. Close owned processes and remove all disposable roots. Desktop package verification is separate; no shell-specific launcher change.

- 13:04:00 Started API-06 subscription handover
- 13:04:41 API-06 checkpoint • real signed-in answer, changed ID and one marker. The first prompt forbade tools, so the agent correctly said it needed the journal. Allow only the requested read in this run and require the remembered word.
- 13:04:41 Started API-06 subscription handover
- 13:05:09 Completed API-06 • Pass Codex 0.179.0 ChatGPT login verified. Terra medium recovered PLUM after exactly one handover; no second old-key call.
- 13:05:09 Started API-05 integrated English and Chinese account page
- 13:05:56 Completed API-05 • Pass 8 exact DOM checks, 2 Enter navigations, no writes or page errors. API-05-*.png screenshots.
- 13:07:19 Started API-07 • final evidence paths, diff, hygiene and catalog after prompt-only change and browser probe.
- 13:07:27 API-07 checkpoint • trimmed trailing space on the recorded API-01 command.
- 13:07:45 Completed API-07 • Pass 3669 / 65; tracked evidence paths pass.
