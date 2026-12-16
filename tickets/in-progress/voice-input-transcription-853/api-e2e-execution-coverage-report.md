# Execution coverage — autobyteus-853
Round 1 · Large / High · IR-001 / CRR-001. No release.

## Cases
| ID | Command / working directory / environment | Result | Evidence / look for |
|---|---|---|---|
|API-01|Reused, W 835a3afe3a, R 4c984bb, X d143a2f; commands/env in IMP-01..08 headers; no production delta except key guard irrelevant to *unshared* IMP-04 and UI|Pass|evidence/IMP-01-runtime.log (23 ×3, 483971822→67150, reload OK), IMP-02-fresh-build.log (prepare rc: 0), IMP-03-extension.log (19), IMP-04-carry-over.log (stamp kept), IMP-05-typechecks.log (two PASS), IMP-06-web.log (111), IMP-07-preview.log (keyboard…remote note), IMP-08-guards.log (review: no finding). Components, not signed Update or real network.|
|API-02|X fresh no-local clone d143a2f, npm test then node scripts/pack.mjs voice-input --expect-version 2.0.0, Mac Node 22 isolated HOME|Pass|evidence/API-02-fresh.log; # pass 133, dist/voice-input-2.0.0.tar.gz|
|API-10|DEC-013 R 4c984bb + X d143a2f, Ubuntu runner → Docker Node 22 client, image venv, see API-10-linux.log header|Pass (Linux)|evidence/API-10-linux.log: both 600s, interface speech, old key-refused, off unreachable, Python 3.13.18, pip 26.2.2. Venv + weights 934,275,090 B (0.934 decimal GB; ~48% below 1.8 GB), approximate network 1.249 GB incl overhead. Not ARM or Mac.|
|API-03|Mac arm64 actual X ×2 and R MLX via LAN self-address; commands in evidence/API-03-reproduce.md, offline model. Real sharing, stale key, then re-save and unshare.|Fail|evidence/API-03-rotation.log: 10 s fails twice; POST:EPIPE, GET:401, metadata refused-key ×2, error cannot be reached. Other durations correctly refused. Fresh key and local dictation passed. First setup had WAV data at 4088 not 36, normalized via wave before both valid runs.|
|API-03b|W Vitest temporary diagnostic per API-03b-node.log header; two composeExtensions hosts, real server parts, Fastify injected with real gate + test phone verifier, Linux ARM context on Mac.|Pass for these timings|evidence/API-03b-node.log: phone 403 on setLanguage; N-1 true and 16k N-2 expected speech before rotation; on actual POST:401, N-2 500 ACTION_FAILED correct reason and N-1 false ×9. No EPIPE observed here; does not disprove API-03.|
|API-05|Mac real signed catalog and package manager, prepped MLX; commands in API-05-update.log, API-05-steps.md|Pass|evidence/API-05-update.log: genuine 1.0.0 package installed, zh before and after bad hash, retry and off case installed 2.0.0, stamp and weights unchanged, requests list, ARM context no manifest. Beta.3 boundary byte-identical by git diff (not a separate beta app).|
|API-09|Mac LAN self-address, X→R MLX, synthetic audio, exact method API-09-long.log header|Pass|evidence/API-09-long.log: 19,200,318 B both 600s, 7/6/23/195 ms outside bodySent→headers, language absent in auto, zh captured and returned expected words, 7 metadata lines, no temporary file.|
|API-12|W root pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py. API-01 reuses typechecks/cycles as no W code delta.|Pass|evidence/API-12-guards.log, 3654 tests, 65 groups, exit=0 three times.|
|API-11|DEC-013 Windows runner, R 4c984bb + X d143a2f. Actual .cmd bootstrap, interruption, restart. evidence/API-11-runner.md contains workflow and exact probe, then Windows-only diagnostic deltas.|Fail|evidence/API-11-windows.log: 11s contention then EOF, lock released on kill, 69ms cancellation; 571s stalled; trace at watch_parent and NumPy create_module. Import control: 132 ms vs 7062 ms after ending stdin at 7004 ms.|
|API-04,06,07,08|Signed 2.0 opt-in gate and page probe rewrites, remaining 848 suites, actual isolated two-window desktop, emulator and independent third-party server|Next Round|Product failure at provider boundary; exercise revised client/error behavior rather than duplicate on obsolete artifact. First repair the two stale gates listed in the investigation.|
|API-10-Mac|Founder’s Docker Desktop|Not Tested|DEC-013: exact ARM64 container→Mac reserved pending permission. No daemon calls.|

## Tested builds and environments
2026-12-16. W 835a3afe3a (review 8d1da83dc6, DEC-013 ab531d6c53 docs), X d143a2f + docs-only 2af1da8, R 4c984bb. No integrated merge. Mac arm64 macOS 26, Node 22.23.1, Python 3.11, private scratch HOME and disposable data, ticket APFS MLX venv and weights, ffmpeg for the old worker. One Mac job at a time after uptime/process checks. Test-owned keys, synthesized English and Mandarin. No founder apps, services, Docker or real audio. R runner fixtures: committed say-derived 16 kHz PCM rewrapped by Python wave, SHA-256 be7201b8afb1c1c147e60adf0a10defcbcea8a01c55a3bceb197496a59653003, X part copied unmodified (76bd8fb7408e4628449fb5e85958392146c0a0b20694c2230485468c44839c7a); no release credentials or publish steps.

## Acceptance-Criteria Proof
Critical except where noted. Cases above hold evidence and exact look-fors.
| AC | Case | Result and boundary |
|---|---|---|
|001|05,10|Not Proven: ARM platform/runsInContainer on Mac offered signed package without manifest; not an actual ARM container.|
|002|01,03,03b,10|Not Proven: ready and wrong key over actual network; not exact ARM settings.|
|003|03b,10|Not Proven: real N-1/2 success via test phone credential; emulator still required.|
|004|09,10|Proven: two 600 s formats remote on Linux, actual multipart size and words on Mac; QR-001 estimates below 1 s outside service wait on test LAN address.|
|005|03,03b|Not Proven — **Fail F-853-01**. Mismatch on rotation; full desktop failure, draft and recovery matrix still required.|
|006|03,10|Proven: private-address port unreachable after Off; local speech works.|
|007|03,10|Proven: missing/old key refused; only replacement succeeds. Error wording separate AC-005.|
|008|09|Proven: zh, Mandarin words, auto omits language.|
|009|03,03b,09,10|Metadata/counts and file cleanup checked; Not Proven end to end across full node failure paths (QR-002).|
|010|01,03,03b|Phone 403, POSIX mode 0600, key absent in observed error and metadata, public http refused. Not Proven across all phone/log paths; Windows ACL Accepted Unverified Risk DEC-013.|
|011|01,05,10,11|Not Proven — **Fail F-853-02** Windows. Real choice and clean prepare on Linux; Mac MLX, ARM refusal. See API-11 for Windows. Full desktop Download check remaining.|
|012|05,01|Not Proven in full: real manager Update and recovery proven with prepared copy; no stamp/model replacement, offline; explicit process trace of no pip incomplete.|
|013|01,03b|Not Proven: web unit and live phone N-2; remaining suites and emulator deferred.|
|014|05|Not Proven in full: signed catalog/1.0.0 real speech on byte-identical manager, extension/distribution code; not a separate beta.3 installation. Verify with older host next round.|
|015|08|Not Proven: dedicated third-party check deferred.|
|016|ARCH-REV-004, C-1..5|Proven by required independent review (design-review-report.md); new provider kind does not alter clients.|
|017|Delivery|Not Proven — release gate, not API-stage critical. Policy must precede catalog.|
|018|01,06|Not Proven: component and preview passed, no real isolated Electron windows this round.|
|019|01|Proven: injected clock + live MLX release and reload.|

## Confidence after repository baseline (API-01/02), before broader execution
Mean 65% (455/7): requirements 50 (no Docker or signed update), directness 75 (tested components), integration 50 (scripted peers), environment 50 (no real Windows, x64, container), failure/recovery 75 (scripted failures not transport faults), user surface 75 (preview, not shell), durable regression 80 (substantial unit and pack, two stale gates). Broader validation **Required**: actual launchers/real speech, OS runners, network refusal vs connection loss, test catalog, isolated desktop and emulator. Only these give process/identity/timing and visible draft oracles. No live credentials.

## Additional observations, scope and diagnostics
- **F-853-01 — AC-005, UC-002/005/013, REQ-007, C-3/C-4. Local Fix, Implementation Engineer (preliminary).** The client was Ready with a key before the server owner replaced it. After the server is listening with the replacement, the client's cached availability is still true. The same normal 10 s mono phone-format POST twice surfaced “cannot be reached”, not “The transcription server refused the key.” The server logged refused-key for both POST and the follow-up GET. On the trace run Undici emitted POST:EPIPE then GET:401. X index.mjs:283–289 treats a rejected upload as unreachable; 474–479 refreshes settings asynchronously and rethrows the original cause. R transcription_server.py:70–73 returns before reading a POST body (read at 85), so a still-writing client can lose the refusal on close. The key was always denied; wrong diagnosis, not an authorization bypass. The real manager/route in API-03b received 401, not EPIPE, and showed the expected cause; read extension-manager.ts:218–223 and voiceInputStore.ts:248–262 for propagation of the rejected error, not a claim of captured erroneous desktop output. No change of endpoint between failed POST and GET. This is a new wire path, not a pre-existing failure. A passing short scripted request that buffers the entire upload first (X tests/voice-input.test.mjs) does not exercise this failure. Need a regression with early refusal, normal unreachable still correct, no second submission, no stale result owning new settings.
- Persistence: **Migration Required**, C-7. The historical shape is handled only at install; no compatibility wrapper, dual reader, or test for unsupported legacy behavior. No app or owner folder used. The real package swap after a failed checksum used the original prepared test runtime; IMP-03 covers later scripted interruptions. Empty child-command arrays from the diagnostics channel are not proof no pip ran; stable stamp/weights, offline cache-only settings and HTTP log support no rebuild.
- No W durable test changed yet. X/TESTING.md created at 2af1da8; no production edits. Per skill, known stale tests excluded from broad runs and queued first after product rework. Current UI evidence is only preview and components, not actual desktop. Apps, native microphones, local Docker and paid endpoints untouched.
- Temporary probes: diagnostic code reproduced as text in evidence, not shipped. Only in-process W Fastify ingress and phone identity verification fixture; signing, manager, actual package swaps, C-3 HTTP, keys, listener, models and returned speech real. The Linux client container ran the real X actions, not the whole W phone node. Windows guard stand-in and actual bootstrap are separate checks. Lifecycle validation concerns the tested OS only.
- **F-853-02 — AC-011, REQ-003, UC-003 (Windows x64), C-2 / C-4. Local Fix, Implementation Engineer (preliminary).** On an offered platform the runtime finished model preparation but did not announce listening. First run: 571 seconds in loading before diagnostic cancellation. Retry: 18 s and 36 s stack snapshots both show watch_parent in os.read(0,1) and the main thread in native module creation under NumPy → faster_whisper → speech_backends.py:160 → transcription_service.py:25 → transcription_server.py:151. This is after prepare (not the lock). Loading counts as ready; the first real transcription waits on tasks. The server must become usable while the caller remains alive. Guard lock wait/holder death, EOF and X cancellation are separate and passed. No fallback or design change proposed.
- API-11 cause control: same real Windows bundle but test-only faster_whisper import **before** watcher → ready in ~3.5s, expected English returned. Independent Python comparison in the same venv: importing NumPy 2.4.6 completes at 132ms with idle pipe, but with a thread inside os.read(0,1) it completes at 7062ms, just after stdin EOF at 7004ms. This isolates an ordering interaction without inferring an internal native lock. The pre-import is diagnostic, NOT a shipping pass. Require an unmodified Windows launcher rerun with stdin held open, real words, shutdown and lifeline.
- Footprint note for review: Windows control installed 800,855,929 logical bytes for venv+weights (more than half below the 1.8 GB Apple estimate); not network bytes. ASM-003's specified Linux check is 934,275,090 logical bytes, slightly above half of 1.8 decimal GB, and ~1.25 GB received; consider the Windows discrepancy when reviewing copy.

## Cleanup
Owned Mac hosts stopped; no scratch worker left. Removed the test worktree, temporary tests, model clones, keys, private temp homes, diagnostic probes and generated packages after extracting evidence. Supplied design probe left untouched. All three authorized ephemeral GitHub Actions runs and their temporary branch deleted after evidence capture (evidence/API-11-cleanup.log: no runs or refs). No tag, release, shared-daemon interaction or deployment.

## Final confidence and result
| Category | Final | Evidence and missing proof |
|---|---:|---|
|Requirements|45%|Two critical failures; upgrade and speech proof do not override them.|
|Changed boundary|85%|Real X/R, manager, UI components; need integrated desktop.|
|Integration|80%|Actual distribution, LAN address and Linux Docker, but not third-party or ARM→Mac.|
|Environment|80%|Mac/Windows/Linux, synthetic inputs; no emulator or founder-permitted ARM fixture.|
|Failure/lifecycle|45%|Actual rollback passed, wrong cause and startup stall remain.|
|User surface|65%|Preview and component only; execute full settings and draft journeys.|
|Durable coverage|80%|Strong parts, two stale gates, add regressions for both failures.|

Overall **68.6%** (480/7; every category below 90, target 95 not met). Broader validation Required; CLI, lifecycle, API and distributed checks ran. Stop on product failures before expensive journeys that will need the corrected listener and error behavior. No user-only waiver. DEC-013 non-Mac decision requested and answered 16 Dec; exact ARM→Mac path still not exercised. See Acceptance-Criteria Proof for limits.

**Fail — API-REV-001, Large / High, focused failure-origin review requested.** No release or merge. Two candidate implementation defects, no request for successful-test review. Re-run both first after rework. No delivery until resolved.
