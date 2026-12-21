# SD-02 · Architecture case durations (ms) per run; F = failed

Source: vitest --reporter=json runs in /tmp/144 (full JSON not committed: M3/M5 are 4.6 MB). Classification column from SD-01-classify.tsv (WALK = walks a folder; FIXTURE = builds a fixture repository; last = existing bound).

## M2 (base, architecture alone, 1 worker): 86 tests, 1 failed, wall 63 s
- architecture/others/node-access-boundaries.test.ts :: names every scenario of the contract's table (NAS-01…) in at least one

## M3 (base, full test:unit under load): 11201 tests, 8 failed, wall 1237 s
- app-data-migrations/collaborators-to-delegated-runs-v1/collaborators-to-delegated-runs-v1-app-data-migration.test.ts :: is registered right before task-agent-own-run (then the append-only lo
- app-data-migrations/application-short-folders/application-short-folders-migration.test.ts :: is appended after every earlier migration, holds back application_stor
- app-data-migrations/delegated-copy-own-file-complete-v1/delegated-copy-own-file-complete-v1-app-data-migration.test.ts :: is registered after every released run-tree migration (then the Skill 
- app-data-migrations/delegated-run-own-attachment-links/delegated-run-own-attachment-links-app-data-migration.test.ts :: is registered right after the migration, both after the newest release
- app-data-migrations/extension-private-network-tailscale-id/extension-private-network-tailscale-id-migration.test.ts :: is registered after the released migrations, before the peer provider 
- app-data-migrations/peer-private-network-provider/peer-private-network-provider-migration.test.ts :: is registered after every released migration (only 739's sandboxes_to_
- app-data-migrations/remove-docker-desktop-computers/remove-docker-desktop-computers-migration.test.ts :: is registered last, after its prerequisite; startup only; holds nothin
- architecture/others/node-access-boundaries.test.ts :: names every scenario of the contract's table (NAS-01…) in at least one

## M4 (trial, architecture alone): 86 tests, 1 failed, wall 61 s
- architecture/others/node-access-boundaries.test.ts :: names every scenario of the contract's table (NAS-01…) in at least one

## M5 (trial, full test:unit under load): 11201 tests, 8 failed, wall 1183 s
- app-data-migrations/application-short-folders/application-short-folders-migration.test.ts :: is appended after every earlier migration, holds back application_stor
- app-data-migrations/collaborators-to-delegated-runs-v1/collaborators-to-delegated-runs-v1-app-data-migration.test.ts :: is registered right before task-agent-own-run (then the append-only lo
- app-data-migrations/delegated-copy-own-file-complete-v1/delegated-copy-own-file-complete-v1-app-data-migration.test.ts :: is registered after every released run-tree migration (then the Skill 
- app-data-migrations/delegated-run-own-attachment-links/delegated-run-own-attachment-links-app-data-migration.test.ts :: is registered right after the migration, both after the newest release
- app-data-migrations/extension-private-network-tailscale-id/extension-private-network-tailscale-id-migration.test.ts :: is registered after the released migrations, before the peer provider 
- app-data-migrations/peer-private-network-provider/peer-private-network-provider-migration.test.ts :: is registered after every released migration (only 739's sandboxes_to_
- app-data-migrations/remove-docker-desktop-computers/remove-docker-desktop-computers-migration.test.ts :: is registered last, after its prerequisite; startup only; holds nothin
- architecture/others/node-access-boundaries.test.ts :: names every scenario of the contract's table (NAS-01…) in at least one

## M6 (trial, architecture, --testTimeout=1000): 86 tests, 1 failed, wall 58 s
- architecture/others/node-access-boundaries.test.ts :: names every scenario of the contract's table (NAS-01…) in at least one

## M7 (base, architecture, --testTimeout=1000): 86 tests, 7 failed, wall 58 s
- architecture/others/agent-provider-composition-boundaries.test.ts :: closes retired symbols and provider-specific construction below suppor
- architecture/others/app-data-migration-boundaries.test.ts :: allows no import between production code and migration code, nor betwe
- architecture/others/app-data-migration-boundaries.test.ts :: reaches every frozen file from a migration folder
- architecture/others/application-framework-boundaries.test.ts :: keeps the complete current TS/JS/Vue tree inside AFB-001 through AFB-0
- architecture/others/application-framework-boundaries.test.ts :: guards the exact SR-011 host definition and public/general run authori
- architecture/others/node-access-boundaries.test.ts :: names every scenario of the contract's table (NAS-01…) in at least one
- architecture/others/runtime-labels-source-check.test.ts :: do not occur as string literals in current source outside the sealed m

| case | walk | fixture | bound at base | M2 | M3 | M4 | M5 | M6 | M7 |
|---|---|---|---|---|---|---|---|---|---|
| build-release/server-package-contents.test.ts:36 lists exactly dist, prisma, application-packages and the bas | - | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| build-release/server-package-contents.test.ts:40 declares the Prisma CLI as a production dependency, once | - | - | - | 0 | 0 | 0 | 0 | 0 | 0 |
| build-release/server-package-contents.test.ts:45 has no file nothing refers to (canuse-ok.txt is gone) | - | - | - | 0 | 0 | 0 | 0 | 0 | 0 |
| build-release/server-package-contents.test.ts:49 packs the runtime content and nothing else | - | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| build-release/server-package-contents.test.ts:66 keeps every migration folder of prisma/ in the package | WALK | - | - | 2 | 2 | 2 | 2 | 2 | 2 |
| others/agent-provider-composition-boundaries.test.ts:378 keeps each supported root on one exact workspace, builder, H | - | - | - | 4 | 5 | 3 | 3 | 3 | 4 |
| others/agent-provider-composition-boundaries.test.ts:407 keeps application capability injection tight on the tokenles | - | - | - | 4 | 3 | 3 | 3 | 2 | 3 |
| others/agent-provider-composition-boundaries.test.ts:457 closes retired symbols and provider-specific construction be | WALK | - | - | 1498 | 1626 | 1446 | 1469 | 1358 | 1424F |
| others/agent-provider-composition-boundaries.test.ts:495 keeps activation provider-local and deactivation at the Agen | - | - | - | 1 | 1 | 1 | 1 | 1 | 2 |
| others/agent-provider-composition-boundaries.test.ts:507 autobyteus-80: the application platform builds no run owner; | WALK | - | - | 119 | 132 | 120 | 119 | 113 | 119 |
| others/agent-provider-composition-boundaries.test.ts:520 keeps configured Agent and flat-Team construction inside the | WALK | - | - | 730 | 808 | 781 | 726 | 672 | 707 |
| others/agent-provider-composition-boundaries.test.ts:532 keeps AgentTeamRunManager creation explicit and process acce | WALK | - | - | 364 | 404 | 354 | 349 | 343 | 355 |
| others/agent-provider-composition-boundaries.test.ts:551 binds exactly one production flat-Team factory, in the one p | WALK | - | - | 362 | 387 | 376 | 385 | 336 | 347 |
| others/agent-provider-composition-boundaries.test.ts:569 closes complete Agent manager and AgentRun construction to p | WALK | - | WHOLE_SOURCE_SCAN_TIMEOUT_MS | 4345 | 4811 | 4400 | 4246 | 4142 | 4150 |
| others/agent-provider-composition-boundaries.test.ts:584 selects one host validator and propagates it to the one proc | WALK | - | WHOLE_SOURCE_SCAN_TIMEOUT_MS | 3584 | 3987 | 3864 | 3512 | 3483 | 3484 |
| others/agent-provider-composition-boundaries.test.ts:635 keeps context translation provider-neutral and all path auth | WALK | - | WHOLE_SOURCE_SCAN_TIMEOUT_MS | 3639 | 4065 | 3653 | 3453 | 3439 | 3462 |
| others/agent-provider-composition-boundaries.test.ts:680 creates one frozen context path value per host and gives it  | WALK | - | - | 395 | 397 | 360 | 360 | 343 | 356 |
| others/agent-provider-composition-boundaries.test.ts:705 rejects retired root-bound execution construction symbols | WALK | - | - | 469 | 520 | 496 | 451 | 466 | 470 |
| others/agent-tool-result-boundaries.test.ts:56 scans the platform tool adapters | WALK | - | - | 14 | 14 | 13 | 16 | 13 | 12 |
| others/agent-tool-result-boundaries.test.ts:61 has no removed serializer left | WALK | - | - | 20 | 20 | 20 | 20 | 20 | 19 |
| others/agent-tool-result-boundaries.test.ts:65 serializes no tool result with JSON.stringify outside the al | WALK | - | - | 19 | 19 | 19 | 18 | 18 | 18 |
| others/agent-tool-result-boundaries.test.ts:69 builds structuredContent only in the MCP structured helper | WALK | - | - | 20 | 19 | 21 | 21 | 19 | 19 |
| others/agent-tool-result-boundaries.test.ts:73 keeps each allow-list entry needed (no stale entry) | - | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| others/app-data-migration-boundaries.test.ts:117 allows no import between production code and migration code, | WALK | - | - | 1346 | 1340 | 1336 | 1340 | 1309 | 1358F |
| others/app-data-migration-boundaries.test.ts:121 reaches every frozen file from a migration folder | WALK | - | - | 1084 | 1100 | 1127 | 1097 | 1089 | 1133F |
| others/app-data-migration-boundaries.test.ts:125 fails on each kind of crossing and reports an unused frozen  | WALK | FIXTURE | - | 4 | 4 | 3 | 3 | 3 | 4 |
| others/application-agent-addressing-boundaries.test.ts:46 keeps the public contract exact and rooted-member canonical | - | - | - | 2 | 1 | 2 | 1 | 2 | 1 |
| others/application-agent-addressing-boundaries.test.ts:57 keeps authorization as the sole public-to-runtime translator | - | - | - | 2 | 1 | 2 | 2 | 2 | 2 |
| others/application-agent-addressing-boundaries.test.ts:88 removes old target, URL, and application-role shapes from su | WALK | - | - | 27 | 22 | 23 | 22 | 21 | 22 |
| others/application-agent-addressing-boundaries.test.ts:102 keeps only logical root/member backend builders | - | - | - | 1 | 0 | 0 | 1 | 0 | 1 |
| others/application-agent-addressing-boundaries.test.ts:113 requires owned current-schema projectors and the one private | - | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| others/application-agent-addressing-boundaries.test.ts:125 keeps old wire literals only as explicit rejection fixtures | - | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| others/application-computers-dependency-rules.test.ts:45 application-orchestration never imports application-computer | WALK | - | - | 223 | 185 | 177 | 211 | 175 | 179 |
| others/application-computers-dependency-rules.test.ts:52 the computer manager's module imports no application module  | WALK | - | - | 154 | 136 | 127 | 141 | 134 | 131 |
| others/application-computers-dependency-rules.test.ts:59 the page computer routes reach computers only through Applic | WALK | - | - | 319 | 106 | 103 | 117 | 106 | 107 |
| others/application-database-opens.test.ts:49 application storage has no bare new DatabaseSync( outside op | WALK | - | - | 8 | 6 | 6 | 8 | 6 | 6 |
| others/application-database-opens.test.ts:54 every other bare open in the server is an explicitly exclude | WALK | - | - | 437 | 391 | 374 | 432 | 373 | 374 |
| others/application-framework-boundaries.test.ts:1716 keeps the complete current TS/JS/Vue tree inside AFB-001 thr | WALK | - | - | 1896 | 2167 | 1962 | 1877 | 1767 | 1808F |
| others/application-framework-boundaries.test.ts:1736 keeps required tool registration behind the single lifecycle | WALK | - | 30_000 | 2803 | 3147 | 2948 | 2640 | 2664 | 2926 |
| others/application-framework-boundaries.test.ts:1860 extracts every governed import form without reading comments | WALK | FIXTURE | - | 5 | 5 | 6 | 6 | 6 | 7 |
| others/application-framework-boundaries.test.ts:1884 enforces every named AFB-001 private runtime category while  | WALK | FIXTURE | - | 34 | 12 | 8 | 8 | 8 | 9 |
| others/application-framework-boundaries.test.ts:1944 enforces each GraphQL and Studio presentation direction in A | WALK | FIXTURE | - | 6 | 7 | 7 | 7 | 6 | 9 |
| others/application-framework-boundaries.test.ts:1986 enforces every AFB-003 outward owner direction with only the | WALK | FIXTURE | - | 7 | 8 | 7 | 7 | 7 | 7 |
| others/application-framework-boundaries.test.ts:2055 fails closed for malformed Vue and unresolved governed sourc | WALK | FIXTURE | - | 3 | 4 | 4 | 3 | 3 | 3 |
| others/application-framework-boundaries.test.ts:2076 resolves Vue external-script imports from that script while  | WALK | FIXTURE | - | 2 | 3 | 3 | 2 | 2 | 2 |
| others/application-framework-boundaries.test.ts:2118 governs Vue external-script targets under AFB-002 and AFB-00 | WALK | FIXTURE | - | 3 | 4 | 4 | 3 | 3 | 3 |
| others/application-framework-boundaries.test.ts:2195 resolves package imports only from the owning manifest | WALK | FIXTURE | - | 4 | 5 | 5 | 4 | 3 | 4 |
| others/application-framework-boundaries.test.ts:2210 uses each AFB-005 importer's own manifest and project root | WALK | FIXTURE | - | 4 | 5 | 4 | 4 | 4 | 4 |
| others/application-framework-boundaries.test.ts:2231 resolves named aliases and namespace members for every direc | WALK | FIXTURE | - | 5 | 7 | 5 | 5 | 5 | 5 |
| others/application-framework-boundaries.test.ts:2264 accepts only the two named assembly roots as process-owner s | WALK | FIXTURE | - | 3 | 3 | 4 | 3 | 3 | 3 |
| others/application-framework-boundaries.test.ts:2285 autobyteus-80: rejects every construction of the run machine | WALK | FIXTURE | 30_000 | 51 | 51 | 54 | 47 | 47 | 42 |
| others/application-framework-boundaries.test.ts:2305 enforces the exact scope, orchestration, and platform assemb | WALK | - | - | 55 | 52 | 55 | 54 | 51 | 51 |
| others/application-framework-boundaries.test.ts:2383 guards the exact ApplicationExecutionScope containment and c | WALK | - | - | 76 | 86 | 77 | 70 | 69 | 77 |
| others/application-framework-boundaries.test.ts:2536 rejects synthetic live-aggregate escape and direct consumer  | WALK | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| others/application-framework-boundaries.test.ts:2573 guards the exact SR-011 host definition and public/general r | WALK | - | - | 2235 | 2580 | 2346 | 2170 | 2082 | 2296F |
| others/application-framework-boundaries.test.ts:2762 guards SR-003 completion-only correlation and the two lifecy | WALK | - | - | 368 | 447 | 370 | 394 | 342 | 351 |
| others/application-framework-boundaries.test.ts:2818 guards the revised root-neutral Agent and flat-Team executio | WALK | - | 15_000 | 1459 | 1579 | 1469 | 1440 | 1370 | 1401 |
| others/application-framework-boundaries.test.ts:2854 autobyteus-80: only application-platform/execution and the M | WALK | - | - | 410 | 381 | 367 | 382 | 368 | 375 |
| others/application-framework-boundaries.test.ts:2878 autobyteus-80: the module import reader sees multi-line, re- | WALK | FIXTURE | - | 1 | 1 | 1 | 2 | 1 | 1 |
| others/application-framework-boundaries.test.ts:2900 autobyteus-80: the run machinery imports nothing of the comp | WALK | - | - | 414 | 401 | 377 | 380 | 385 | 399 |
| others/application-framework-boundaries.test.ts:2915 autobyteus-80 AR-016, AR-017, SR-011: run-history imports no | WALK | - | - | 89 | 90 | 89 | 91 | 88 | 91 |
| others/application-framework-boundaries.test.ts:2927 autobyteus-80: the application platform imports no run histo | WALK | - | - | 38 | 38 | 38 | 37 | 37 | 39 |
| others/application-framework-boundaries.test.ts:2937 autobyteus-80 UC-016, UC-017: the node's collaboration asks  | WALK | - | - | 28 | 29 | 28 | 28 | 28 | 29 |
| others/e2e-node-credential-paths.test.ts:72 composes in-process nodes only through startStudioE2eRuntime | WALK | - | - | 121 | 103 | 107 | 114 | 102 | 108 |
| others/e2e-node-credential-paths.test.ts:77 opens the MCP gateway only through connectMcpGatewayClient | WALK | - | - | 116 | 106 | 104 | 101 | 105 | 98 |
| others/e2e-node-credential-paths.test.ts:82 flags a directly composed node, naming the file, the cause a | WALK | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| others/e2e-node-credential-paths.test.ts:96 flags a gateway transport without the helper across lines, a | WALK | - | - | 0 | 0 | 0 | 0 | 0 | 0 |
| others/node-access-boundaries.test.ts:52 registers every node WebSocket route behind the gate, except | WALK | - | - | 27 | 25 | 27 | 126 | 33 | 24 |
| others/node-access-boundaries.test.ts:62 lists only registered WebSocket routes as phone routes, and  | WALK | - | - | 5 | 5 | 5 | 43 | 5 | 5 |
| others/node-access-boundaries.test.ts:74 leaves access decisions to the gate: handlers read the estab | WALK | - | - | 454 | 443 | 473 | 457 | 515 | 429 |
| others/node-access-boundaries.test.ts:90 names every scenario of the contract's table (NAS-01…) in at | WALK | - | - | 857F | 960F | 813F | 796F | 1007F | 862F |
| others/person-profile-boundaries.test.ts:25 is imported only by its GraphQL resolver | WALK | - | - | 496 | 482 | 482 | 581 | 476 | 482 |
| others/person-profile-boundaries.test.ts:29 imports nothing of agent execution, memory, journals, transc | WALK | - | - | 1 | 1 | 1 | 1 | 1 | 1 |
| others/projects-boundaries.test.ts:25 keeps the workspace subsystem unaware of projects | WALK | - | - | 5 | 5 | 5 | 5 | 5 | 5 |
| others/projects-boundaries.test.ts:29 reads workspace registration only through WorkspaceManager | WALK | - | - | 6 | 7 | 7 | 8 | 8 | 7 |
| others/projects-boundaries.test.ts:33 keeps GraphQL transport off the project store | WALK | - | - | 21 | 24 | 22 | 22 | 23 | 22 |
| others/projects-boundaries.test.ts:37 keeps Project Tasks and execution-internal delegated tasks a | WALK | - | - | 125 | 132 | 133 | 132 | 122 | 129 |
| others/runtime-labels-source-check.test.ts:25 do not occur as string literals in current source outside th | WALK | - | - | 1768 | 1650 | 1605 | 1740 | 1595 | 1586F |
| others/studio-start-declares-mcp-startup-load.test.ts:18 declares it once, right after the Studio is built and before | - | - | - | 2 | 2 | 2 | 2 | 2 | 2 |
| others/studio-start-declares-mcp-startup-load.test.ts:34 is not declared by the in-process E2E host, which runs no st | - | - | - | 0 | 1 | 0 | 0 | 1 | 0 |
| others/tracked-imports.test.ts:29 finds no tracked code importing an untracked file in this re | - | - | REPOSITORY_SCAN_TIMEOUT_MS | 2545 | 2705 | 2460 | 2679 | 2385 | 2375 |
| others/tracked-imports.test.ts:35 fails on tracked code importing an untracked or ignored file | - | FIXTURE | - | 93 | 77 | 76 | 75 | 75 | 76 |
| others/user-file-replies.test.ts:65 streams a file only in sendUserFile | WALK | - | - | 108 | 96 | 99 | 100 | 97 | 99 |
| others/user-file-replies.test.ts:75 leaves the user-file headers to sendUserFile | WALK | - | - | 58 | 43 | 42 | 47 | 41 | 46 |
| others/user-file-replies.test.ts:92 finds sendUserFile in every file route (F1-F15) and a stream | - | - | - | 5 | 5 | 5 | 6 | 5 | 5 |
| others/web-generated-graphql-current.test.ts:52 equals the web codegen output for the current server schema, | - | - | 180_000 | 6814 | 6373 | 5012 | 4820 | 5028 | 4723 |

Note on M6/M7 failures: vitest 4.1.12's JSON reporter keeps only a `STACK_TRACE_ERROR` stack for a case timeout, not the message. Each M7 failure except NAS-80 has a duration over 1000 ms and no assertion error. Running the base `runtime-labels-source-check` case alone with `--testTimeout=1000` and the default reporter prints `Error: Test timed out in 1000ms.` (1778 ms, 2026-12-21). So the six M7 failures are timeouts, and NAS-80 is the known assertion failure (Mac autobyteus-827 B).
