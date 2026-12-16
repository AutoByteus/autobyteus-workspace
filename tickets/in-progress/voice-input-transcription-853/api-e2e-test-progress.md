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
