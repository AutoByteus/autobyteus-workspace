# Test progress (round 1)
See api-e2e-coverage-investigation.md / api-e2e-execution-coverage-report.md.
| Time CET | Case | Event | Result | Note |
|---|---|---|---|---|
| 11:52:57 | API-01 | Started | - | inspect prior logs |
| 11:53:07 | API-01 | Completed | Pass | evidence verified |
| 11:53:17 | API-02 | Started | - | X fresh checkout |
| 11:54:37 | API-02 | Completed | Pass | clean X, 133 tests, packed |
| 11:54:44 | API-10 | Started | - | DEC-013 Ubuntu |
| 11:54:44 | API-11 | Started | - | DEC-013 Windows |
| 11:55:35 | API-10 | Checkpoint | - | R 8c9af6c, run 49779968836, Ubuntu and Windows (API-11); DEC-013 |
| 11:55:42 | API-03 | Started | - | X real endpoint → X share via Mac interface |
| 11:56:29 | API-03 | Checkpoint | - | harness assumed 44-byte WAV header on source with extended metadata; normalize via wave and rerun |
| 11:57:19 | API-10 | Completed | Pass | Linux scope only; both 600s, gateway and interface, venv in beta.3 |
| 11:57:19 | API-03 | Checkpoint | - | corrected run: 10s misreported as unreachable; tracing undici error codes only |
| 11:57:57 | API-03 | Completed | Fail | POST:EPIPE + GET:401; settings key refused, action unreachable twice |
| 11:58:47 | API-03b | Started | - | in-process gate, N-1/2, real platform packages, Fastify |
| 11:59:31 | API-03b | Checkpoint | - | first 10s N2 timing returned 401; extend to serial independent recordings to isolate intermittent upload close |
| 12:00:20 | API-03b | Completed | Pass | nine N2 returned correct cause on 401; EPIPE not hit in manager runs |
| 12:01:35 | API-05 | Started | - | X 0b81a63 and d143a2f packed; W real manager, signed catalog loopback |
| 12:02:56 | API-05 | Completed | Pass | actual Update, on/off and failed update zh recovery; beta.3 equivalent paths |
| 12:03:36 | API-09 | Started | - | multipart sizes, client timing; real MLX |
| 12:03:59 | API-09 | Checkpoint | - | received all words, bodyChunkSent did not expose language on Node 22; observe FormData append and size delta |
| 12:04:34 | API-09 | Completed | Pass | 2 × 600 s; latency outside upload-complete to headers <200ms |
| 12:05:54 | API-11 | Checkpoint | - | lock step succeeded. Windows real prepare step exceeded 10 min without logs; stop our isolated job to access diagnostics |
| 12:06:39 | API-11 | Checkpoint | - | runner: stop 69ms; prepare finished 44s; loading 571s to cancellation. Windows-only retry with faulthandler stack capture on stalled listener. |
| 12:07:16 | API-12 | Started | - | catalog licensing and hygiene; W source no diff |
| 12:07:33 | API-12 | Completed | Pass | all rc=0; typechecks and cycles unchanged reused |
| 12:08:57 | API-11 | Checkpoint | - | R 2a78208 loading stalled; stack at numpy import while watcher reading. Isolate with Windows pipe A/B only, same venv, then preload diagnostic |
| 12:10:37 | API-11 | Completed | Fail | Windows listener blocked by stdin/import ordering. Test-only preload confirms; independent read held import to EOF. |
| 12:11:08 | API-11 | Checkpoint | - | own throwaway runs and branch removed; cleanup verified |
| 12:24:29 | API-11 | Started | - | Round 2 CRR-003 Windows x64 R b017a89, DEC-013 |
| 12:24:51 | API-03 | Started | - | Round 2; 10s ×4, other durations, one POST, unreachable |
| 12:26:00 | API-03 | Completed | Pass | 11 rotations; each exactly one POST:401; settings key refused, true unreachable after off |
| 12:28:34 | API-11 | Completed | Pass | Windows: 5 tests, .cmd launch, idle reload, English words and EOF during and after startup |
| 12:28:39 | API-11 | Checkpoint | - | sole temporary workflow run deleted; branch deleted; gh run list empty and ls-remote 0; removed disposable worktree |
| 12:29:46 | API-04 | Started | - | R2 rewrite and run signed fixture on Mac, 848 routes |
| 12:30:49 | API-06 | Started | - | R2 rewrite browser gate, desktop checks |
| 12:33:46 | API-04a | Completed | Pass | signed catalog and candidate manifest, gate and health incl real 30 s expiry |
| 12:34:10 | API-04 | Checkpoint | - | Server 138/138 after pnpm -C autobyteus-server-ts build produced missing sdk-contracts dist (first run lacked package entry) |
| 12:34:10 | API-08 | Started | - | local whisper.cpp, verify model and C-3 compatibility |
| 12:38:37 | API-13 | Started | - | CRR-004 X 58bf77b six-string delta vs approved copy |
| 12:38:37 | API-13 | Completed | Pass | X 58bf77b 6/6 exact strings |
| 12:41:55 | API-07 | Started | - | prepare test-only synthetic source, Android pairing and real shared listener |
| 12:44:39 | API-06 | Checkpoint | - | R3 direct node CSP, U2 single-module failing fixture now green. E1 move from unindexed disabled Memory input to editable Project; require actual POST and keyboard Save |
| 12:45:34 | API-05b | Started | - | separate beta.3 host and process trace |
| 12:47:45 | API-06a | Completed | Pass | R1-8, U1-2, E1 passing including 401 toast, unchanged project draft, saved reason. Cleanup verified |
| 12:49:22 | API-14 | Started | - | SR-008 founder-authorized real Docker Desktop ARM path |
| 12:50:32 | API-05b | Completed | Pass | beta.3, pre-update current, post-update: zh all three. No prepare or bootstrap. |
| 12:58:12 | API-14 | Completed | Pass | ARM Docker→Mac end-to-end including owner and phone auth, bad key, stopped, metadata. Removed test objects and confirmed four identical inventories. |
| 13:01:50 | API-12 | Started | - | repository gates incl web typecheck via worktree Electron build |
| 13:02:26 | API-07 | Completed | Pass | Android 15 production /mobile, real shared listener, draft success; rotated during recording → 500 toast, draft unchanged. Instrumentation OK 1. |
| 13:06:50 | API-06 | Checkpoint | - | isolated-app start --build: first stopped at pnpm noninteractive store mismatch, reselected existing dependency store for temporary HOME. Both web typechecks passed (0/85). |
| 13:14:44 | API-06b / 08 | Checkpoint | Not Tested yet | Load 46–63 vs gate 20. Desktop own passed; second-window peer, third-party compile and speech, and remaining broader runs held under TESTING.md. Continue narrow checks. |
| 13:19:26 | API-06b | Completed | Pass | AC-018 packaged peer window and own; load 16.50 at start, test peer stopped, isolated-app stop and list clean. |
| 13:19:26 | API-08 | Completed | Pass | DEC-016 49794450674 independent whisper.cpp 404/200, expected words. Run and branch deleted, absent on verification. |
| 13:19:26 | API-04/12 | Checkpoint | - | 80 web tests locally. DEC-016 temporary hosted 49794718597 for remaining callers and typecheck. |
| 13:28:05 | API-04b | Completed | Pass | 138 server, 80 + 51 web, 7 lifetime and 23 projects (6 voice). Hosted cleanup: no run or ref, removed checkout. |
| 13:28:05 | API-12 | Completed | Pass | Both project typecheck gates (0/85 and 0/848), catalog, licensing, ticket cycles, staged evidence hygiene. |
| 13:28:39 | API-REV-002 | Completed | Pass | 96.7%; private scratch root and generated outputs removed. Proportional review requested. |
