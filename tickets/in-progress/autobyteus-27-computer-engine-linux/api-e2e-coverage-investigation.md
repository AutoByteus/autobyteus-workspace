# API/E2E coverage investigation — autobyteus-27 / Mac -800

## Current investigation · 2026-12-13

Reopened round 1 on independent **CRR-003**, Medium / High. No prior completed API-REV or DR. Prior plan, uncompleted cases and scores preserved in W d65455b311 and append-only [progress](api-e2e-test-progress.md); none of the pre-808 results establishes v4 behavior. See [current report](api-e2e-execution-coverage-report.md).

- [Requirements](requirements-doc.md) SR-012, [investigation](investigation-notes.md) L10–25, [solution history](solution-revision-record.md) SR-012…016, [design](design-spec.md) SR-013, [808 Linux handoff](../../done/autobyteus-808-share-any-folder/linux-handoff-note.md) and adjacent SR-027, [design review](design-review-report.md) and [record](architecture-review-revision-record.md) ARCH-REV-004→005. The earlier -819 hold was superseded by corrected Mac -792 Part A, [isolated check](evidence/P-792A/corrected-landing.md), review and [execution gate](handoff-execution-gate.md) at 6d1915f83e.
- [Implementation](implementation-handoff.md) and [record](implementation-revision-record.md) IR-002…003, [source review](code-review-report.md) and [record](code-review-revision-record.md) CRR-002→003 Pass. CR27-001/002 corrected listing; FU-27-02 TS2307 on base too, not waived. W design/autobyteus-27-computer-engine-linux af68dbbd48 on personal 631ac539d6; E sibling autobyteus-27-extensions feat/autobyteus-27-computer-engine-linux 93885237a9 on 331725ecd9. Unmerged. No E, production, workflow, baseline, package, shared policy or gate edits by tests.
- API-12 rerun plan: 808 changes role version, grant policy/paths, kept lifecycle, update stamp and both suites. Re-evaluate all journeys including previous API-04…07; old probes using mount namespaces are prohibited. Reuse only **post-rebase** results for unchanged code (below). IR-003 replaces old listing checks. No new product scenarios outside UC-001…009. Do not treat ARM, emulation, host Docker or provider access as supported substitutes.

## Surfaces and project discovery

- W AGENTS.md, DESIGN.md rules 6,7,9,11,12, TESTING.md (root; Environments, Gates, Computers, desktop, fresh-start), autobyteus-server-ts and autobyteus-web AGENTS.md, package.json scripts, server vitest config and tsconfig.tests.json. Node 22.23.2, pnpm 10.28.2, one heavy job, existing dependency graph only. No fresh install, SDK workaround or release job. No release-input path or new cross-package build import planned. A fresh install is not established by copied dependencies. Stop dependent work for SD if FU-27-02 becomes a prerequisite.
- Server tests/e2e/computers (paths below), tests/e2e/applications/application-computers-live.e2e.test.ts, helpers/{engine-test-node,test-engine,engine-test-platform}.ts, helpers/test-engine-host.mjs, tests/fixtures/agy-failure-cli.mjs, test-support/live-e2e/test-runtime-bootstrap.mjs, server docker/system-level.json. Build in isolated short checkout: pnpm -C autobyteus-server-ts build, use dist/app.js with startBuiltTestServer, server listening on unused loopback, disposable owner session, in-memory signed test catalog, recording PATH docker, scripted evaluator. Use pnpm -C autobyteus-server-ts exec vitest run <file> --no-watch, serial, explicit opt-in only. No host credentials, vault, provider or .env keys.
- E computer-engine/{extension.json,server/index.mjs,ui/index.html}, tests/computer-engine.test.mjs, scripts/lib/extension-package.mjs: contract v4 only. Backend host check, publication and transport, filesystem rights, QEMU/guest subprocesses, paired node network and renderer all require distinct evidence. Existing 770 four-hash-only setup intentionally disposable; valid three-pin + image record directly usable, marker recoverable, unknown/unreadable fails closed. Never preserve old broad grants or dual reader. No new core storage or shell API.

## Independent Group Pick

N/A — no test catalog (`TESTING.md` has none; checked 2026-12-14 after the skill update).

## Planned Cases and durable coverage inventory

| ID | UC / AC (Linux unless qualified) | Validity, boundary and evidence |
| --- | --- | --- |
| API-01 | 001…009; AC-001,003…007,009…012 | Still valid, Reused IMP-08 E01 unchanged part, scripted host/CLI, both platforms; IMP-10 replaces affected descriptions. No VM claim. |
| API-02 | 003…009; AC-003…007,010…012 | Replace stale part smoke with Reused IMP-07 W08,09…12 server/renderer tests for current list, roles, publication/restore, kept behavior and prefix eligibility. Real boot separately. |
| API-03 | all; regression gates | Reused IMP-06/07 for unchanged paths, retain failed server typecheck. After test edits, check affected graph, both typechecks, licensing, artifact hygiene, clean commit module-cycles --ticket, collection, targeted tests. |
| API-04 | 006 passing through; AC-006 | CEL-01 valid, assert actual platform too. Built node, RUN_COMPUTER_ENGINE_LIVE_E2E=1 without real package: unavailable/missing/other platform/v5/failed/Off, no host daemon. |
| API-05/06 | 002,003,007,009; AC-006,010,012 | Replace stale namespace probes with safe scripted host facts at existing seams. Deny missing tools/access before transfers and required boots; unchanged Running unaffected; check reason from real node. No simulated test is real ACL loss. |
| API-07 | 001/005; AC-009,013; QR-002 | Reused IMP-10 E04/05, current descriptor/pack, corroborate pinned digests/size, notices, role refusal at v3, released-host v4 boundary, no v5. |
| API-08 | 001,003,005,008,009; AC-001,002,004,005,011,012; QR-001…003 | Needs update: CEL-09→02→03→04…13 incl. interruption races. Keep Mac disk and setup, use Linux verified second device, actual socket lengths, 3 downloads vs 4, QEMU vs vz, 9p vs virtiofs, source+target+mode, idle/quit and residue. CEL-03 one extra grant only. |
| API-09/10 | 003,005,006; AC-002,004,011 | PLC, DSK-01…05, RDC, SMG, CFA still valid on isolated test-engine endpoint (RUN_COMPUTER_LIVE_E2E=1), own bind parents only; no broad path. Screen View/Control, Chromium, command limits, cleanup. CMP/DSK provider paths out of current keyless scope; not proof by skip. |
| API-11 | 004,007; AC-003,007,010; QR-004 | Add real DEC-013 pair to SKL; exact four then three, see below. Also 2/12 warm timing and eleventh refusal, names/paths, overlap, aliases, unavailable/pending, default contents, A→B→A, access reversal, Later/Cancel/restart. |
| API-12 | all | Rebase inventory above, compare changed paths to IR evidence. |
| API-13 | 003,008; AC-002,011; DEC-010 | Add gated keyless native turn via paired amd64 worktree node, scripted loopback upstream at existing relay seam, verify peer, relay receipt/log, package import and exact cleanup. Not real-provider evidence. |
| API-14 | 005,008,009; AC-004,005,011,012 | Needs update: SKL-01…12, older signed fixture only exact selected descriptors (Lima 2.3.0, Docker 29.10.1), no global replace. Other platform and image untouched. Keep private client + daemon, same disk/images, both kinds, volumes, login, markers after actual guest swap, rebuild, delete, peer and sweep controls. Image-only/no-op and failed transfer/replace/publish/restore/cleanup, controls/reload/retry correlate with IR tests; fill remaining failure seams without inducing real I/O faults. |
| API-15 | 001,002,005,007…009; AC-013 | Temporary journey in isolated changed app per TESTING.md; actual en/zh-CN card/page height, recovery, consent, stopped status and controls. Component tests alone not shell proof. |
| API-16 | all | Temporary preflight/continuous safety monitor and exact teardown evidence. |

## Live environment, fixtures and stop plan

[Execution gate](handoff-execution-gate.md) is binding. DEC-014 replaces 011. All controlled files under /home/ryan-ai/hdd_drive/ab27 including private child HOME, caches and temporary paths via env -i. Never change host settings. No host mounts, privileges, desktop, users' services (29695,8001,8002), Docker, secrets or real data. Guest-only noninteractive root solely offline Docker setup, Read remount and guest swap. Incidental OS/limactl/QEMU internals only on tmpfs. Pre-existing downloads immutable, verified before use. One exclusive short checkout w if free; strict tests/.tmp guard, exclusive six-character leaf, real data ≤69 bytes and Docker and longest Lima socket paths each <108; verify all ownership and containment before live use.

- 36 active minutes charged before API intake. Conservatively start 05:01:45 UTC on Dec 13, stop by 08:25:45 UTC less other use; reserve cleanup. One heavy job and at most one VM; exact previous disposal first. 25,000,000,000 **physical bytes total** incl. existing cache, clone, downloads, archive layers, growth and guest. Check load, disk, peak projections before each step and during growth. No build/export overlap without assured headroom.
- Pre-launch record /proc/meminfo MemAvailable, SwapTotal − SwapFree (kB × 1024). Require VM size + comfortable host reserve, working read-only continuous monitor and verified stop path before boot. Preserve baseline across restarts. On swap growth ≥256,000,000 B, I/O error, ambiguity/loss, unexpected result, any genuine timeout or product timed-out fallback STOP VM immediately and alert SD at once with clock, phase, exact event, last good step, cumulative elapsed, scratch and resources. No retry, diagnostics or destructive cleanup. Only the exact three L25 expected results are authorized; retain all three assertions in report. Stop only owned resources, verify IDs, process/listener cessation, exact residual paths.
- DEC-013: create exclusive fx/home/projects writable and fx/ro Read, backing device vs OS via findmnt. Synthetic files ≤4 KiB. Owner actions only. Two distinct selections, sentinels by name, negative cross-reads, workspace only, root Read writes denied before/after remount, container write refused, host UID, independent monotonic add/change ≤5s. No broad grants. Remove projects then next start SAME machine, only two defaults + Read. Check omitted project, home and app siblings, DB/log/settings/key markers, unchanged files. Not Linux AC-012.
- Escalate gaps, unsafe prerequisites, different swap or /host/r or /host/w refusal immediately via SD. No silent substitution. Separate immediate first VM start, guest swap and 808:AC-012 messages. Mac checks and founder via Mac PTM still required; no merge/tag/catalog/publication/release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

**Decision:** proceed with unaffected bounded validation. No old jobs. Update plan before a changed method. No claim until direct evidence.

### API-11 ordering refinement · 05:15 UTC

Use a separate Linux-only SKL companion with the same signed catalog, EngineTestNode, gates and real C-2; this proves the pair against the final unmodified program pins before risking any older fixture, image archive or upgrade. Otherwise SKL-01…03 require older pins and a two-image archive before the first share assertion. Distinct from the SKL-03 three-added-folder cases. Run the pair first, then 2/12 with a warm image where safe. Require dedicated COMPUTER_ENGINE_LIVE_E2E_FIXTURES (an existing owned second-disk scratch parent), create fx exclusively below it, retain failed run evidence. First launch after the no-machine CEL-01 and contract checks; the affected repository gate delta follows fixture work and remains a gate. Supervisory envelope: cap before 22,000,000,000 B mutable high estimate, pre-launch MemAvailable ≥ VM + 5,000,000,000 B, stop also below 2,500,000,000 B available. Check swap continuously, stop on growth ≥256,000,000 B. Preserve baseline between restarts of the suite. No large node image or archive overlapping this machine.

### SR-018 DEC-019 · 2026-12-13 06:04:55 UTC

One diagnostic retry of API-11 only on W 83ff948238 + E 93885237a9 unchanged, under [decision](handoff-evidence-sr018.md), after first STOP and verified teardown. Charge from 64 min, hard ceiling 09:00:55 UTC if continuously active, supervisor reserve stop 08:45 UTC. Same isolation, limits, original deadline and verified pins, no changes to guest services/network/product. Filter SKL-L1 and SKL-L2 only (paired proof conditional on healthy install, same machine); no L3 or node images. Before launch reverify KVM, ownership, disk, ports by test allocator, RAM/swap, socket guard, and instrument the supervisor to capture only allowlisted test serial and Lima milestones, same-timestamp cloud-init/interface/lease/route hints when available, expected guest NIC, SSH and guest-agent progression, extension and runner events. Include guest systemd failure in immediate STOP logic; no subsequent search for a cause. Preserve sanitized signals before exact cleanup. The failed service cannot be assumed benign or equated to an elapsed outer timeout. No release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### Paused handoff after API-11b · 2026-12-13

Linux Solution Designer classified the repeated wait-online failure as **Design Impact**: the pinned Lima Ubuntu 26.04 template includes a setting absent from the custom guest YAML. This is the designer's finding, not proof of causation or of a fix. [Observed timeline](evidence/API-linux/API-11b-watch.txt) and [teardown](evidence/API-linux/API-11b-stop.txt) are preserved. No identical retry or waiver. DEC-019 was exhausted. Await revised design, implementation and independent source review before any further tests or live work. Keep the failed-unit and genuine-timeout stops, time and space accounting, guest isolation, prelaunch monitoring, original 300 s gate and same-machine obligations. Reconcile reviewed deltas and refresh the plan at the next routed source handoff. Uncommitted SKL-11 fixture edits have no validation result.

### Resumed on CRR-004 · DEC-020/021 · 2026-12-13

Freshly reviewed W 8e3612b0ed68969c482b7d48e51ca4ad55d61825 (test basis vs 83ff948238: docs/design-cases.md and ticket records), E 92ba78f9c1dff018d72c59878776ee9d3b5502fd on A2 c279b6aa56. [SR-020/021 gate](handoff-execution-gate.md), [first-boot rubric](handoff-evidence-sr021.md), SR-019 ARCH-REV-006, IR-004 and [CRR-004](code-review-report.md) replace the blocked pre-A2 launch authority. Reuse unchanged W build/unit and CEL-01 evidence only for their original boundaries; reuse IR-004 E06–09 (75 selected + 4/4 generated configurations; intentional stop excluded, old IMP-08 #25 unchanged stop path only). FU-27-02 remains failed/open. No image work, older fixture, product edit, package policy change, dependency install or general trial in this attempt.

- API-11c: one fresh private KVM machine. Repack E with packExtension and verify exact IMP-13 and server SHA-256. Keep test-signed tar digest distinct (test helper reserializes the manifest and tar metadata). Preserve existing SKL-L1→L2 inputs, supply only logging for test package identity and actual private Lima/CLI/daemon versions; observe the same real guest and ordinary desktop pulls, not extra connectivity probes. Capture network-config optional for matching NIC supplied on the first guest seed, actual wait-online unmet condition and readiness before stop, without reading user-data. Keep first-boot milestones distinct from later boots. Missing signals are not successes. Compare create → Lima success to 180 s separately from stopped, ready Install ≤300 s. Any service failure, genuine timeout, 120 s blocker, fallback, unexpected result, ambiguous storage, I/O failure or swap growth ≥256,000,000 B stops immediately. Preserve observations and alert SD, no further diagnosis or retry. Same confirmed healthy machine only for 808:AC-012. Any change to scope or uncertain privilege requires a decision before launch.
- Carry 108 min through CRR-004, conservatively add elapsed from 06:47:57 UTC, 08:59:57 hard ceiling and 08:44 supervisor reserve. Reverify exclusive owned ab27 scratch, exact path lengths and HDD, verified local files, single VM, monitored physical estimate (22 GB tripwire vs 25 GB cap). Same ≥5 GB reserve above VM and continuous swap/RAM watch, real-time milestones, exact cleanup and six unproven items under DEC-021. No merge or release.

### DEC-022 · focused reproduction · 2026-12-13

[SR-022](handoff-evidence-sr022.md) releases only API-11d on CRR-004. API-11c L2 Fail stands regardless of outcome, for focused independent failure-origin review. No revised source, general retry, new network request, registry substitution, pre-pull, update or node image. Only the matching real guest endpoint and pinned desktop create are evidence. Host P-22 does not establish a guest result. Cumulative 137/240 min plus from 07:14:43 UTC; 08:57:43 absolute ceiling with 08:42 supervisor reserve. Reverify W/E, three files, private pack and SHA, actual test tar, isolated short paths, limits, monitoring and cleanup. Keep all DEC-021 gates, separate readiness and elapsed facts. Stop and alert immediately on any trigger; supervisor intervention independent of short control polls.

- Test-only temporary Node 22 --import on the ab27/w test launch command, never application source/dist or global settings. Before the VM, exercise an inert mock event against the exact per-runtime socket, POST and encoded pinned route; reject other sockets/paths, non-POST and incomplete consumers. Observe a second listener only after the actual callback attaches streaming listeners, without changing its input/consumption. Test refusal JSON, streamed error/detail, bounds, split lines, complete delivery and redaction. Emit only UTC, stage, guest API status, reason length and fixed categories; signal supervisor immediately on failure, independent of the public cap. No raw payloads, extra connections or retries. Temporary diagnostic code removed, not committed.
- At most one read-only shell per confirmed readiness on first Install and first desktop boot, no privileges or extra probes. First: exact wait-online Conditions tuple via system bus if available; supplied NIC, matching guest config if accessible, status, timestamp, lease and route. Second: only matching guest NIC, IP, route and presence of DNS data for that link, no lookup. Separate boot records, no claims from absence. Finish 808:AC-012 same-machine L2 only if healthy. Preserve failure paths and milestones before exact teardown. Report outstanding cases and prior failure even on successful reproduction. No provider, host Docker or release authority.

### Completed round disposition · API-REV-001

Focused failure-origin review under STOP; see the [current report](api-e2e-execution-coverage-report.md#preliminary-classification-and-latest-authoritative-result). API-11c's real create failure remains independent of API-11d's interrupted observation. Do not retry or use the latter as evidence of a resolved cause. No review of successful tests, no implementation or release authorization. No additional check until the applicable route and explicit clearance.

### DEC-023 · API-16 safety local fix only, 2026-12-13 UTC

CRR-005 blocked; API-REV-001 Fail and F27-IMAGE unresolved. [SD scope](handoff-evidence-sr023.md) permits no product run, network, guest, checkout, host change, pressure, timeout injection, platform intervention or trial. Carry 171/240 min, charge from 07:44:56 UTC. Target finish by 07:56:56 incl preservation. Fresh private owned ab27 leaf only; leave downloads unaccessed. No source or test edits.

Plan: in a foreground, clean stdlib-only process create a bounded, inert fixture with an independent parent receipt collector, distinct synthetic wrapper, reciprocal monitor and guard, separately grouped workload and helper. Pre-arm safety before release. Verify positive fork identity, UID, start ticks, group/session, role-specific inherited descriptor and pidfd. Release only after both protectors acknowledge full enrollment. Refuse mismatched synthetic identity. Model clean completion, deliberate synthetic wrapper/primary/guard loss under load, and loss during gated registration using deterministic handshakes, not induced deadlines. Surviving controller records detection and targeted TERM by pidfd before any flush; independently retain exact wait statuses, timing, largest protection gaps and quiescence. Check RAM, swap growth, fixed bounded tree, deadline and event gates through teardown. Preserve only sanitized method/metrics and hashes. Explicitly qualify platform/common-mode and real VM enrollment gaps. No automatic progression; SD decision required.

### DEC-023 local correction · 07:49 UTC · W e0192187ee

One new private inert proof after s23 disposal. First attempt's REGISTER 257 was incorrectly remapped to 2056. Separate scalar and role slot writers; check all raw slots, every role and scalar, bounds, collisions and round trips via the same read/write functions in anonymous memory before any forks, then reset all state. Keep emergency wait results per child. Same six controls and separate parent receipt; no claim about loss of the actual collector or tool platform. No product, host intervention, live trial, network or credentials. 177/240 min carried + from 07:49:21 UTC; original proof target 07:56:56 incl preservation.

### DEC-023 decision request · real supervision still blocked

[Six corrected inert controls](evidence/API-linux/API-16-s23b-receipts.txt) give a receipt when a synthetic role exits with its parent alive. They **do not** prove the foreground collector can disappear safely. Identity uses that parent, and a real launcher can start helpers beyond this fixture's gate. A second process group alone cannot guarantee survival of the terminal record or immediate alert. Do not retry with this setup.

[Proposed bounds and missing prerequisites](evidence/API-linux/API-16-s23b-method.txt): SD to decide whether an approved runner can independently supervise, identify and gate every generation, preserve terminal receipts and relay an alert through loss of one controlling session. Require independent inert proof under fresh scope before considering any product run. Otherwise remain blocked. No authority for additional checks. Real AC-002, AC-003, AC-007 and 808:AC-012 need the actual signed create and same-machine pair, not this fixture.

### DEC-024 · incoming merge and API-16 outer-command proof · 2026-12-13

Read revised TESTING.md and [L33 refresh plan](investigation-notes.md). Confirmed W bf19267234 → a1f39bf234 incoming de78c96233 = TESTING.md alone, common files ∅. E 92ba78f9c1 unchanged. Previous case map API-01…16 above retained: incoming guidance affects selection only; no changed behavior, fixture, consumer, dependency, generated input, removed guarantee or execution setting. No rerun selected merely for that document. Cheap gates and fresh output builds outstanding as in L33. Server typecheck FU-27-02 remains failed, not waived. Neither pending SKL observations nor untested product rows gain credit.

- Keep API-01/02/04/07 proofs on their original revisions for the scoped script, v4 reader, publication, renderer, host refusal and listing paths. API-03 gates still required as in L33. No evidence that this merge fixes the guest transfer. AC-001/QR-003: preserve previous stopped/ready local-input timings and unresolved exact unit skip. No new release, ACL or update proof.
- Follow actual SKL-L1→L2: signed catalog → isolated built node → E private CLI and real guest daemon → pinned manifest → actual desktop and persisted machine → same-machine 4→3 grants and checks. API-11c failure and API-11d interruption remain distinct. API-05/06 and 08–15 include other entry paths, lifecycle, negative, compatibility, pairing, upgrades and UI; leave these out of this proof because no production surface is authorized. No broad suite or alternate network path.
- Add API-16 temporary process-boundary fixture only. DEC-023 controls did not cover loss of the actual foreground collector. Under [DEC-024](handoff-evidence-sr024.md) run two real foreground commands per scenario, a primary in one fresh private user scope and an independent guard. Verify scope identity, inheritance and ownership before release; reciprocal pidfd monitoring; stable in-scope reaper to collect child exits. Test planned voluntary primary or guard exit during second-generation registration and active work, native new-session helper adoption and restart after confirmed first exit. Require positive identity checks, immediate survivor cancellation and individual verified TERM, independent alert, terminal records and scope disposal. Resource and deadline checks throughout. No platform intervention, service, network, download, guest or product. Stop on any unexpected outcome. Report limitations before any live decision. 191/240 carried + from 09:35:09 UTC, proof target 09:47:09 incl cleanup.

### DEC-024 · scoped correction · 09:39 UTC

SD ece2005c83 permits one new inert four-case proof following verified s24 disposal. Only new private leaf, receipt timeline rename and serializer preflight; same controls and original safety deadline. Before launch exercise the real encoder with all six event shapes including STOP and TERMINAL; check reserved envelope names disjoint, exact round trip of integer timings, identities, waits and errors. No replay of any product test. Report unannounced loss and native-launch limitations separately; a fixture's planned intent assertion cannot be an emergency stop prerequisite. 196/240 through 09:40:09.

### DEC-025 · one normal signed download attempt · 09:43:18 UTC

[Release for API-11e](handoff-evidence-sr025.md) only. Apply the refreshed L33 impact map above; W 4ac6a8c7d5 post a1f39bf234; E 92ba78f9c1 unchanged. Incoming TESTING.md touched no callers; keep previous distinct 11c create failure / 11d interruption. No guest or download assumed. API-16 recheck W/E, three offline engine inputs, fresh server build using existing isolated copies, pack, exact SKL-L1→L2 and passive observer only. Recheck all dependencies, actual signed hashes, socket/owner/path gates, SKL-L2 assertions. No extra product tests, provider or external probe. API-11e targets Linux AC-001/002/003/007, QR-003 and all five 808:AC-012 rows; signed Install → stopped/ready → create → guest stream start → completion → actual desktop and same-instance 4→3 grants are separate outcomes. No guest upgrade or extra image. No change to product, deadline, access, or risk.

Arm both foreground controllers, stable owning subreaper and independent monitoring before release. Continuous private scope and positive lineage/birth, exec, instance/UID and generation verification. Register in-flight native launches, including adoption/restart; unconditional triggers close dispatch before classification or output, only individually verified pidfd TERM, immediate alert and exact quiescence. No use of planned-intent bit, ACK prerequisite for stop, group signal or platform control. Reapply DEC-021/022 allowance for network seed, one read per authorized boot and redacted private image response only. All safety stops including swap +256,000,000 B, 22 GB tripwire, 25 GB physical cap, service failure, genuine timeout or I/O stand. Carry 201/240 from 09:43:18; absolute 10:22:18 UTC, stop live by 10:13 UTC for disposal and reporting. No automatic retry.

### DEC-025 · 09:51 pre-dispatch continuation

Under SD 09:51 scope, retain cancelled map, previous logs and proofs as historical; reverify exclusive trees, no survivors, previous exact hashes. Use fresh control, unit and outputs and only correct the temporary per-PID timestamp container. In memory run the actual guard's enrollment, description, liveness, reparenting, restart, refusal, cancellation, terminal and error logic with intercepted effects before any launch; ensure selected executable paths match positive checks. No change to signed bytes, SKL selection, time or other gates. One undelivered product run only, 10:13 UTC live deadline, 10:22:18 UTC hard completion. Any trigger stops immediately for exact disposal.

### DEC-026 · API-11f feasibility 09:58:43 UTC

Before scratch: 17m17s to 10:16, 23m35s to 10:22:18 incl reserved disposal. Last prepare measured copy 75 s, links 4 s, build 34 s, cache 5 s; allow 4m30 incl control design in parallel (no concurrent heavy work). Aim dispatch by 10:03:15 (~12m45s remaining live); reassess before release, never later than 10:06. Measured suite startup ~138s, two ~140s Installs, second boot 31–41s, previous interruption ~103s after create start. Allow 4–5 min image transfer and ~2m follow-through after ~320s setup; plausible, not guaranteed. Keep unconditional cutoff and deadline. Prior peak 10.63 GB; same immutable inputs and planned peak below 22 GB tripwire. One scratch-only additional helper role for the five exact vectors in [SD decision](handoff-evidence-sr026.md), never guest evidence. Require registered private Lima parent for that instance, actual system executable, identity and all prior ownership. Prove intercepted controls including exact prior rejection, both roles and actual generations first. No probe, substitutes or separate retry. Reapply DEC-025 and L33 API-11 SKL-L1→L2 map and stops. 11e triggering argv unknown.

### DEC-029 · API-11g changed E5 · 2026-12-13 UTC

[Decision](handoff-evidence-sr029.md) after SR-027/028 ARCH-REV-007 IR-005 CRR-006 source Pass. 256/300 from 10:43:00 UTC, hard finish 11:27:00 UTC, stop live by 11:19:00 for 8 min disposal and reporting. At 10:44 >42 min remaining (≥23). Allow 6–10 min preflight including fresh W build and actual intercepted dual controls, ≥13 min live at dispatch by 11:06; normal earlier startup ~138s, install ~140s, second boot 31–41s, unknown guest registry throughput. No extension of product deadlines.

TESTING.md impact map: reviewed W a0fc218fc5 plus SD records at fb15acfd34. No changed server callers vs previous check; docs/design-cases.md and TESTING.md do not change runtime. E d633531330 readiness :430–448 shared private version query and cancellation/response checks affect fresh setup, retained replacement and Start. Reuse IMP-17 (79 selected, not actual daemon) and earlier unchanged outcomes. Verify IMP-18 server a9144f01…307e4 and archive 8e2708aa…800d9, compare exact files, separately retain signed fixture hashes. Reapply L33 / DEC-025 map: one selected SKL-L1→L2, pending companion a94955ac…59488. Signed Install, actual boot vs 180s, guest/seed, stopped-ready vs 300s, same machine changed grant starts, private version, plain pinned desktop stream vs completed download vs ready. UC-001/003/004/007, Linux AC-001/002/003/007, QR-003 and 808:AC-012 rows 001/003/004/005/010. No replay of info or plugin allowance, separate upgrade, node images, other suites or substitution. API-REV-001, 11c–f, CRR-005 and FU-27-02 stand; no attribution.

Repeat private HDD-only, cache/device, runtime and two socket gates, DEC-013/-021/-022 observation and DEC-024/-025/-026 full dual controls before release. Continuous RAM, swap growth ≥256,000,000 bytes stop, 22 GB tripwire / 25 GB hard aggregate, one heavy job/VM, exact scoped identity/generation, unexpected result, service failure, genuine timeout, loss, ambiguity, control or I/O fault immediately STOP and alert; no automatic retry. No change to authority or other suites.

### DEC-030 · 2026-12-13 18:15:01 UTC · API-11h

[SD decision](handoff-evidence-sr030.md) for one replacement. Carry 275/300, dispatch by 18:21, live stop 18:34, hard end 18:40 UTC. Reapply unchanged TESTING.md impact map and DEC-029 preflight, SKL-L1→L2 and limits. API-16 recheck exact private built server parent only for direct QEMU --version, no changed guest or Lima classification. Intercept negative, generation, cancellation and ownership controls on both before release. 11g attribution unresolved; Linux AC-001/002/003/007, QR-003 and all five 808:AC-012 rows still need real results. No other workload.

### DEC-033 · API-11i · 2026-12-13 18:32:58 UTC

Per [SR-033](handoff-evidence-sr033.md), supersede all old aggregate clock/budget and swap-delta triggers for this fresh dispatch. Track elapsed, swap and RAM without changing host settings. Retain initial comfortable RAM check, actual pressure stop, 22 GB tripwire / 25 GB storage ceiling, identity, release gating, continuous dual protection, product/test/watchdog and unsafe outcome stops. Keep DEC-030 map and case selection: W 7ad999d403 since 18cfa196df changes only records; E d633531330 unchanged. API-16 recheck actual corrected controller functions with intercepted effects including 11h swap samples beyond old deadline, unsafe RAM, service, I/O, timeout, watchdog loss, role denials and verified cancellation. Rebuild W fresh, compare E bytes, recheck both disks, short paths/sockets and exact SKL-L. Only scratch observer and controller adaptations. API-11i one signed L1→L2: UC-001/003/004/007, Linux AC-001/002/003/007, QR-003 and all five 808:AC-012 rows; signed Install vs boot, guest pinned response vs completed download vs real desktop, then same VM 4→3 grants including negative checks and host visibility per prior map. No other workload, upgrade, host diagnosis, or retry. Keep API-11h STOP historical.

### API-11i stop: scripted client limit · 2026-12-13

`tests/fixtures/agy-failure-cli.mjs` — **Needs Update**, updated. Its 60 s to `AGY_FAKE_TOOL_TIMEOUT_MS` override did not cover Node fetch's 300 s wait for response headers, so any scripted tool call longer than 300 s failed with "fetch failed". Added cases API-17 (loopback reproduction, old and fixed client) and API-18 (the other user of the setting, `teammate-delivery-task-closure-race`, 3 tests). Case selection and supervision for the live proof are unchanged: one fresh SKL-L1→L2 candidate, after SD confirms it is covered. Results: execution report, DEC-033 · API-11i.

SD cleared one run (SR-033, 19:37 UTC): API-11j, a fresh candidate at W `1e919e0bee` with the same case selection and protections. Only the Install result carries over from API-11i. A genuine fault or unexplained result ends the run with no further attempt.

### API-11j stop: second folder start · 2026-12-13

The monitor's rule "any guest `[FAILED]` line ends the run" met a case it had never seen: at the next start after a folder is removed, the guest first tries its saved `/etc/fstab`, still holding the removed folder (`nofail`), before cloud-init rewrites it. Planned change, only with SD's yes: allow exactly that line (`Failed to mount` for the path just removed, on the third boot) and keep every other `[FAILED]`, `Failed to start` and `Dependency failed` as a stop. Open until then: DEC-013 second start, 808 AC-005 after removal, Linux AC-007. Results: execution report, DEC-033 · API-11j.

### API-11k plan (SD decision (a), SR-033 20:05 UTC)

Same candidate, case selection and protections as API-11j; SKL-L test unchanged. Harness changes only:

- The monitor allows one `[FAILED] Failed to mount` line: third boot, target the removed `fx/home/projects`, its tag absent from that boot's `lima.yaml`/`cidata.iso`, and `no channels available` for that tag in the same boot. Every other fault still stops.
- Proven first on the recorded API-11j console lines, with the refusals: other target, tag or path still configured, second line, first-start boot, non-mount `[FAILED]`, missing kernel message.
- The test proves the three-share inventory, binds, private paths and readiness. The unprivileged guest observer additionally reads, on the third boot, the 9p mount table, `/etc/fstab` and the removed path. Any difference from the configuration is a product finding (Linux AC-007, 808 row 005) and stops the run.
- Screen View/Control is not added (it stays with the CEL suite, Linux AC-002).

### After API-11k · remaining live cases · 2026-12-13

API-11k passed, so the paired folder starts and the five 808 rows are proven on real Linux. DEC-033 clears SKL-L1→L2 only, so these wait for an SD decision: API-11 remainder (SKL-L3 is written: capacity, refusal, warm timings, Remove), API-08 (CEL, still to be reworked for Linux: screen View/Control, commands, lifecycle and recovery), API-09/10 (desktop suites), API-13 (node pairing, relay and import), API-14 (update from older programs), API-15 (card and dialogs in the app), API-05/06 (prerequisite matrix). The `tests/fixtures/agy-failure-cli.mjs` change and the SKL-L companion go to code review with the round's result.

### DEC-033 programme, item 1 · API-11l plan (SR-033 20:30 UTC)

SD cleared the rest of Linux validation as one serial programme. Item 1 is SKL-L1→L3 plus the rest of API-11.

**Coverage decision.** The kept-computer suite (SKL-01…12) cannot supply the remaining API-11 behaviour on Linux now: its gate needs the older program pins (item 3) and the AutoByteus node images (item 4), and its cases build on one another from the older-pin Install. **Add Durable Coverage:** one case, SKL-L4, in the Linux companion, on the same machine between the paired starts and capacity/Remove. It enters through the owner's REST routes and the agent's `create_computer`, as real use does.

| SKL-L4 step | What it proves | Expected |
| --- | --- | --- |
| Refused when added | REQ-004 never-list and aliases (link, `..`, second name), overlap, names, writable rules | each refusal with its code and reason |
| Refused for a computer, engine stopped | ambiguous, unlisted, missing, and a listed folder replaced by a link to `.ssh` (checked again at use) | never bound; no machine starts |
| Missing at start, restored while running | left out of the machine; then pending; Later = last close applies it | three exports, then available |
| Changed and changed back; AutoByteus-Shared contents and access | no interruption (same boot); new computers get the new state | same boot ID |
| Access change and removal with Restart now | Read → Read, write; write → Read; removal blocks new grants at once; next start matches the list | new boot, exact exports and binds |

SKL-L3 (unchanged) then proves 2 against 12 exports, the refused eleventh folder and Remove. The refusals of `/proc`, `/sys`, `/dev`, `/run`, `/boot` and `/root` only ask the server to look these folders up; nothing is shared, mounted or read. Cancel on the Restart now confirmation is a card behaviour (API-15).

**Monitor rule (inert replay before the run).** One `[FAILED] Failed to mount` line per boot, only on a boot that follows a removal, for the removed guest path, with its tag absent from this boot's `lima.yaml` and cidata and `no channels available` for that tag in the same boot. Two rules of this run are stricter than asked: every boot's configuration must equal the planned folders, and after every boot from the third the guest's 9p mounts and `fstab` must equal it with nothing at removed paths.

**Interpretation to note.** A guest path carries its access (`/host/r…` or `/host/w…`), and Lima's tag is derived from the host and guest path together. So an access change also removes one guest path, and the guest's saved table tries the old one once. The run treats that as a removal under the same four conditions.

SKL-L4 was written and type-checked (no new error in the file), and committed (5a6f59de00), before this entry; it had not run.

### DEC-033 programme, item 2 · API-08 CEL-02…13 plan (SR-033 20:30 and 21:05 UTC)

**Durable test changes (`Needs Update`).**

- CEL-03 proves screen View and Control through the node's `/ws/computer-desktop` route (Linux AC-002): View streams and drops keys, Control types into Chromium. DSK-02's screen client moves unchanged to `helpers/rfb-viewer.ts`; both suites use it (DSK itself runs in API-09/10).
- Each case that interrupts the engine on purpose writes `window-open-…` and `window-closed-…` evidence files around that step (CEL-09 once per signal, 05, 06, 07, 12, 13, 08, 11, 10).
- QR-001 is judged by a last case from the creates timed in CEL-03 (engine running) and CEL-04 and CEL-13 (stopped), limit 30 s, so a slow start does not stop the chain (SR-033 21:05). CEL-13's former 30 s assertion moves there.

**Selection.** `-t 'CEL-(0[23456789]|1[0-3])' --bail=1`: every case of the engine-on-this-host block, in file order. CEL-01 passed as API-04 and is not rerun.

**Stop rules (mine, per SR-033).** The protectors of API-11 are unchanged except two bindings the CEL order needs. The monitor stops the run on any of these; "window" means between a case's two marker files, plus 10 s after it closes.

| Signal | Outside a window | Inside the window | Windows |
| --- | --- | --- | --- |
| Storage error (I/O error, EIO, ENOSPC), memory floor, 22 GB tripwire, two guests, socket or process identity | stop | stop | — |
| A start whose folders are not exactly: none (the first start of an Install), or AutoByteus-Shared and the computers folder writable and CEL-03's folder read-only | stop | stop | — |
| Guest console `[FAILED]`, `Failed to start`, `Dependency failed` | stop | noted | every window |
| Lima `fatal` or `degraded` | stop | noted | every window |
| "timed out" in guest or host-agent logs | stop | noted | every window |
| Image pull ends `aborted` | stop | noted | CEL-11 |
| Extension log `install … failed` or "could not be created" | stop | noted | CEL-09 |
| A machine file gone while being read | stop | noted | CEL-09, 08, 10 |
| Any assertion or test failure, `create-failed-*` or `*-timeout` evidence | stop | stop | — (the last QR-001 case's own timing assertions are recorded as a result, not a stop) |

- The window marker files must be the planned ones; an unknown label stops the run.
- Outer protector and in-scope protector: a new node server process is bound only after the bound one is gone (CEL-09, CEL-05 restart it); a new machine directory only after the bound one is removed or replaced and no guest process lives (CEL-09, CEL-08 → 11). Everything else as API-11.
- No guest observers in this run: CEL reads the guest itself (CEL-03 mount table against the QEMU exports). No removed-folder line is expected, so none is allowed.
- Each rule is proven on synthetic input before the live run (`API-08a-preflight.txt`).
- Corrected after two harness stops: the 300 s Install timer arms only on the Install's start line (`API-08a-stop.txt`); both protectors treat an empty command line as the process exit race, refused if still empty after 200 ms (`API-08b-stop.txt`). Both proven inertly before API-08c.

### DEC-033 programme, item 3 · API-14 plan (SR-033 20:30 UTC)

**Images (API-14p).** The beta.9 amd64 server digest plus a guest-only overlay of this build, saved as `ab27/images/node-images.tar` with two tags. Done; evidence `API-14p-*`.

**Older pins.** Only Lima 2.3.0 and Docker 29.10.1, each checked against its upstream checksum, in `ab27/downloads`.

**Run.** `computer-engine-shared-kept-live` SKL-01…12, whole file, `--bail=1`. SKL-02 installs the older pins; SKL-10 loads the images and pairs a node computer; SKL-11 performs the guest swap to the current pins and now also checks kept identity, data and installed pins (`dfb928e6ba`).

**Stop rules, changes from item 2.**

- Planned folder sets, in order: the base set, then "late" added "Read", "Read, write", "Read", then "alpha" "Read, write". A later start must match the current or the next set.
- After a removal (an access change counts, SR-033), one failed mount of the removed guest path is allowed per start, and the guest's mounts and saved table are read and compared.
- The engine's own "not stopped in time … stopping it by force" line is noted, not a stop. Any other "timed out" line stops.
- A machine file may vanish while read only after SKL-11's record exists (the last case's Remove).
- Start-size bound of my own preflight: 8 GB instead of 5 GB, because the run starts with the 2.3 GB image archive (measured start 5.59 GB; expected peak about 17 GB). The 22 GB tripwire, 25 GB envelope, memory floor and every other limit are unchanged.

**Failure controls.** After the live run: map the update's failure and partial-failure paths to the implementation's tests and fill the remaining seams without causing real I/O faults.

**Failure controls: map of the update's failure paths** (extensions `tests/computer-engine.test.mjs`, scripted `limactl`/`docker`, temporary folders only).

| Path | Existing test (by subject) | Decision |
| --- | --- | --- |
| Image-only or no change | new Lima only and new image only; no unchanged transfers; changed programs only | Still Valid |
| Transfer to the host | download fails; hash mismatch; shared archive corrupted | Still Valid |
| Transfer into the machine (`limactl copy`) | none | Add: T1 |
| Replace a program | second rename interrupted | Still Valid; Add: T2 (archive cannot be unpacked) |
| Guest steps | stop, unpack, start fail; machine does not boot; shell fails | Still Valid |
| Docker does not answer after the swap | only with a lifecycle stop | Add: T3 |
| Machine does not stop | live machine or failed forced stop | Still Valid |
| Publish the setup record | marker or final rename fails; torn temporary file | Still Valid |
| Restore the shares | next start writes the mounts again | Still Valid |
| Cleanup | partial downloads; unfinished setup; no leftovers after retry | Add: T4 (removing the replaced program fails) |
| Stop, reload, retry | lifecycle and action stops; retry of one marked program; reloaded engine | Still Valid |

T1–T4 are `Add Durable Coverage` on the linux-x64 build: each asserts the unfinished record, the kept disk, no machine delete, and that the next Update finishes. They run after the live run ends (one job at a time).

**Correction after API-14a (23:39 UTC).** My rules missed the update's maintenance boot: the engine starts the kept machine with no shared folders to replace Docker Engine (DS-015). For the rerun the monitor accepts exactly one such boot, only after the engine's "updating … the virtual machine is kept" line and only after the last planned folder set, and then checks in the guest: no 9p mounts, no 9p entries in `/etc/fstab`, nothing at the six removed paths. That boot removes six folders at once; whether it may show one failed mount per removed path, instead of one per start, is the Solution Designer's decision (asked).

**SR-033 2026-12-14, option (a) (W 111a14da7f).** On the update's start only, at most one failed-mount line per path mounted on the previous start, each under the four conditions; a repeated path, a path not mounted before, any other `[FAILED]` or a second update start stops. Guest on that start: no 9p mounts, no 9p `/etc/fstab` entries, nothing at the previous paths. First normal start after the update: mounts equal its configuration, `/etc/fstab` rewritten to it, and any `[FAILED]` stops. All proven on synthetic input before the rerun (73 rows, in `API-14-preflight.txt`). One rerun of the whole chain.

**API-14b result (00:12 UTC).** Stopped at the update's boot: the guest's `/etc/fstab` kept the previous six 9p entries (`API-14b-stop.txt`). No mounts and nothing at those paths. A product finding under the recorded rule; reported to the Solution Designer, whose decision is pending. No further API-14 run until then.

**SR-033 API-14b decision (W 3474a585e0): not a defect for this ticket; one more rerun (API-14c).** On the update's start: no 9p mounts and nothing at the previous paths; the leftover `/etc/fstab` entries are recorded, not a stop (my reading: only entries the previous start had). The first normal start after the update takes the last normal start before the update as its stale-line baseline: one line per path mounted then and absent now, under the four conditions; then mounts equal to its configuration and `/etc/fstab` rewritten to it, else a product finding. In SKL-11 that start shares the same folders as before, so an unchanged table also equals the configuration; the observer now records the table's write time against the boot time (record only). Proven inertly on API-14b's boot 14/15 records plus synthetic next starts (94 rows).

**API-14c result (00:46 UTC).** All boot checks passed (update boot: no 9p mounts, nothing at the six paths, six entries left; next start: mounts and table equal the configuration, table rewritten 8 s after boot). SKL-01…11 passed; SKL-12 failed on a test timing fault: the node forgets kept computers after Remove succeeds (DS-016b) and the test read at once. Reproduced without a VM, fixed with a bounded wait, proven both ways (`API-14c-stop.txt`). My monitor also missed one split `[FAILED]` line (allowed case); fixed. Under the programme's harness-fault rule the case is rerun once (API-14d); SKL-12 cannot run alone, so the chain runs again.

**API-14d result (01:28 UTC). Pass.** SKL-01…12 12/12 with all 16 boot checks; `forgottenWaitMs` 50; every failed-mount line allowed by the rules. Programme item 3 done. Next: item 4, API-13.

### DEC-033 programme, item 4 · API-13 plan and stop · 2026-12-14 UTC

**Plan.** Per DEC-017/018: a keyless synthetic non-secret native turn through the host-side credential-proxy test boundary, upstream restricted to a test-owned loopback listener with no remote fallback; the matching amd64 node image (reused from API-14p, since the product's server package did not change this round). New durable suite `computer-engine-relay-keyless-live.e2e.test.ts` (RLY-01…07) plus three helpers (`keyless-relay-seam.mjs` — a `node:module` `registerHooks` interception of `createCredentialProxyHost`, applied only to the real built `dist/app.js` process, never a child; `relayed-node-client.ts`; `scripted-anthropic-provider.ts` — an HTTP stand-in for Anthropic's Messages API, recording request/response correlation and credential-presence booleans only, never secret values). Real engine, real pairing, real relay, real import; no mock of any of those paths, per DEC-017. Rehearsed the whole mechanism first on two plain built nodes with no VM (`ab27/harness/zz-rehearse-relay.e2e.test.ts`, scratch, not committed), which found and fixed a real `send_message_to`/`call_tool` scripted-provider bug (the native runtime only exposes `send_message_to` as a searchable tool through `call_tool({name,arguments})`, not declared directly) — committed `e31d57c507` — and a rehearsal-only workspace-env gap not needed by the real suite (a real computer's container already gets `AUTOBYTEUS_TEMP_WORKSPACE_DIR` mapped automatically; the rehearsal's plain node does not). Inert checks (`checks-13.sh`) and pre-launch state (`verify-13.sh`) passed before launch.

**API-13 result (03:32 UTC). Stop at RLY-02.** RLY-01 passed (seam applied, both node images loaded, engine 1.0.0 installed). RLY-02 (AC-002) failed: `create_computer` for a computer With AutoByteus (agent package + shared folder) returned `COMPUTER_START_FAILED`/`PAIR_ADDRESS_UNREACHABLE`: "The computer's node could not pair with this node: This node reaches the asking node at none of the addresses it gave." This is the monitor's own stop (vitest exit 1), not a harness-detected condition; boot 2's guest configuration matched the plan exactly (no removal, no stale-mount question). I have not reproduced the refusal without the product, so the programme's harness-fault rule does not apply. Traced as far as the evidence allows: `ComputerPairing.pair()` has the host offer its own candidate addresses (`ServerAddressCandidateService.listCandidates()`) for the computer's node to call back on (`answeringAddress` in `peer-pairing.ts`); for a loopback seed this adds a `docker-host` alias (`host.docker.internal:<port>`), which the engine's own `lima.yaml` maps on Linux via `hostResolver.hosts` to `host.lima.internal` (`computer-engine/server/index.mjs:325`) — this is the first real-Linux exercise of that path by an automated test (SKL-10's "With AutoByteus" case uses the separate access-code flow, not the eager `autobyteus.agentPackages`-at-creation pairing RLY-02 exercises), and I could not confirm or rule out the DNS hop inside the guest's Docker before the product's own error handling and the test's `afterAll` tore the computer and machine down. My relay-specific environment variables are unrelated to this failure's mechanism. Reported to the Solution Designer per the standing stop rule (product finding / unexplained result); survivor check clean, scratch disposed (peak 16.64 GB, swap to 3.95 GB observed only). Evidence API-13-*. Waiting for the decision before RLY-03…07 or item 5.

### DEC-033 programme, item 5 (API-09/10 plain-computer parts) plan · 2026-12-14 UTC

Per the Solution Designer's direction while SR-036 is reviewed/implemented: PLC, DSK-01…05, RDC, SMG, CFA
(`design-spec.md:322`'s abbreviation map), excluding CMP and DSK-06/07 (AutoByteus-paired, out of current keyless
scope). One test engine for all five files (`autobyteus-770`, `helpers/test-engine-host.mjs`), loading the
Computer Engine package directly (`$E/computer-engine`, unchanged at E b837020e3c), not through the full
extension-install flow. Scratch: `ab27/api/API-0910/{engine,e,evidence}` under the same owned, HDD-resident `ab27`
root used throughout this ticket; `ab27/w`'s archived copy (BASE_COMMIT bf5f0c8b26) is confirmed still current
(`git diff --name-only bf5f0c8b26 HEAD` is empty for `autobyteus-server-ts/src/computers`,
`autobyteus-server-ts/tests/e2e/computers`, `autobyteus-server-ts/docker/system-level.json` and
`tests/e2e/applications/application-computers-live.e2e.test.ts` against current W `27a8dc1dea`), so no re-copy.

**Engine.** `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=ab27/downloads` (the same pinned Lima 2.3.1/Ubuntu 26.04/Docker
29.10.2 files already used this ticket) `node test-engine-host.mjs --package $E/computer-engine --dir
ab27/api/API-0910/engine --short-dir ab27/api/API-0910/e`, launched once, kept running for all five files, stopped
(SIGTERM, no `--remove`; manual teardown checked instead) at the end. No `--share-ro`/`--share-rw`: PLC/DSK stub
`ComputerEngineRole` and talk to the engine's own Docker directly; RDC/SMG/CFA never call the role's `start` with
host folders either (RDC/SMG script `docker` from PATH, CFA's plain-computer path does not share folders into the
provider engine itself). Printed endpoint recorded in `evidence/docker-{host,command,config}.txt`.

**Images.** The real pinned desktop base, `autobyteus/chrome-vnc@sha256:665ba198…` (`system-level.json:4`,
unchanged in this ticket), pulled into the test engine (a real registry pull: CFA's own header states plain
computers there "run the release's pinned desktop image … which must be pulled", so this is documented setup, not
a forbidden substitute; distinct from SR-029/033's no-pre-pull rule, which was specific to proving the Install
download step itself) and tagged `autobyteus-local/chrome-vnc:739-default` for `PLAIN_COMPUTER_LIVE_E2E_IMAGE` /
`COMPUTER_DESKTOP_LIVE_E2E_IMAGE`. `busybox:stable` (a trivial real pull, 6.8 MB) for RDC's / SMG's "any image
with `sleep`" (`REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_IMAGE` / `SANDBOXES_MIGRATION_LIVE_E2E_IMAGE`); confirmed
it has `sleep`.

**Order (increasing setup weight).** PLC (in-process `ComputerManager`, no build) → DSK-01…05 (in-process Studio
server, `ANTIGRAVITY_CLI_COMMAND=ab27/w/.../tests/fixtures/agy-failure-cli.mjs`, skip DSK-06/07 by name) → RDC
(built server, `dist/app.js`, Docker-Desktop-upgrade migration) → SMG (built server, sandboxes migration) → CFA
(built server, applications, most cases, real plain-computer provisioning with a real pull per case; planned last
and re-assessed for scope/time once the first four are recorded). `ab27/w`'s existing build (from the DEC-035
`prep-13.sh` run, same commit) is reused for RDC/SMG/CFA; confirmed unchanged by the same diff above.

**Isolation.** Each file's own `afterAll`/`removeOwnedTestRuntime` cleanup, each container named and removed by
its `autobyteus-<computerId>` / case-specific name; `docker ps -a` and `docker volume ls` on the test engine
recorded before and after each file. No host Docker is touched (`DOCKER_HOST`/`DOCKER_COMMAND` always point at the
test engine, never the ambient environment, which has no Docker at all on this host). No change to KVM or host
packages. One file run at a time; the next starts only after the previous file's containers are confirmed gone.

**API-09/10 result (2026-12-14 09:46 UTC). Pass.** PLC 4/4, DSK 5/5 (+2 self-skipped, 06/07 out of scope), RDC 3/3,
SMG 1/1, CFA 11/11 — 24/24 planned cases across the five files, all through the one test engine. Two harness-only
setup gaps found and fixed in the first two files (PLC, then DSK), each a missing `--share-rw` for a host folder
the product's own `vmPathOf` convention needs mounted into the VM before any `docker run` bind-mount can resolve:
`autobyteus-server-ts/tests/.tmp` (the fixed `testRuntimeRoot`, covering PLC/RDC/SMG/CFA's own suffixed
subfolders) and a dedicated `TMPDIR` (covering DSK's and CFA's `os.tmpdir()`-rooted folders) — both explained
directly from `test-engine-host.mjs`'s own header and `computer-folders.ts`'s `vmPathOf`, fixed once each, proven
by the immediate clean rerun, no further recurrence through RDC/SMG/CFA. One pre-existing, ticket-unrelated
durable-test gap found and fixed in SMG: `sandboxes-migration-live.e2e.test.ts`'s `MIG-01` hardcoded
`container: false, volume: false` regardless of platform, but the migration's own source
(`sandboxes-to-computers-migration.ts:132`, from autobyteus-739, untouched by this ticket) unconditionally skips
container removal off-`darwin` ("Sandboxes ran only on macOS; no sandbox container can exist here") — correct,
intended behavior, not a product defect; made the one assertion platform-aware in both the scratch and the real
worktree copy (diffed identical), confirmed by the clean rerun. CFA (the most complex file: applications, a
test-signed-catalog stand-in provider, 11 cases) passed its first attempt with no fix needed. Full per-case detail
in `api-e2e-test-progress.md`'s PLC/DSK/RDC/SMG/CFA rows; evidence under `evidence/API-linux/API-09-10-*`. Scratch
(`ab27/api/API-0910`) fully disposed (VM stopped, folders removed, `docker ps -a`/`volume ls` confirmed empty
before each stop); `ab27/downloads`/`ab27/images` cache and `ab27/w`'s build kept for the remaining item-5 cases
(API-15, AC-001). Next: API-15, then the AC-001 failed-download case.

**API-15 (plan, written before execution) + AC-001 failed-download case.** DEC-016's method: "Use existing
sandboxed headless Chrome with test-owned node and real card, dialogs, bridge and installed package frame, both
locales." Template: `autobyteus-web/tests/e2e/extensions-page-probe.mjs` (the Voice Input analog: a probe-owned
real node built from `autobyteus-server-ts/dist/app.js`, a throwaway-ed25519-signed dev catalog on loopback, the
real Nuxt dev frontend, `window.electronAPI` stubbed as the desktop shell, locale switching, `data-testid`
locators, screenshot-on-failure, one JSON evidence file). Computer Engine needs none of Voice Input's macOS-only
microphone (`say`/`ffmpeg`) machinery, so the new probe (`computer-engine-extensions-page-probe.mjs`, same
directory) runs on this Linux host. Confirmed shared, generic components (`ExtensionCard.vue`,
`ExtensionDialogs.vue`, `ExtensionsManager.vue`) render Computer Engine the same way as Voice Input; confirmed
`data-testid`s: `extension-card-computer-engine`, `extension-state-computer-engine`, `extension-install-computer-engine`,
`extension-reinstall-computer-engine` (shown only in `state==='failed'`), `extension-failed-computer-engine`
(renders `item.failureMessage`), `extension-progress-computer-engine`, `extension-message-computer-engine`
(renders the engine's own `status().message`: `TEXT.running`/`TEXT.stopped` from `server/index.mjs`),
`extension-toggle-page-computer-engine`, `extension-remove-computer-engine`, `extension-remove-dialog` /
`extension-remove-confirm` (generic, with Computer-Engine-specific "names the kept computers that go with the
engine" logic per `ExtensionDialogs.vue`'s own comments, autobyteus-808 flow 5.9 / DS-016b).

Traced the exact mechanism to combine AC-001 (UC-001's "download or check fails → Failed with the reason, nothing
half-installed") into the probe rather than building a second harness: `server/index.mjs`'s `download()`
(~L551–601) reads `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` and, when set, streams each pinned file from that folder
instead of the network, always hashes the bytes, and on a SHA-256 mismatch does
`fs.rm(part,{force:true})` then throws `'${pin.label}: the download does not match its SHA-256 pin; nothing was
changed.'`. `prepare()` (~L673–701) downloads every needed pin first, inside `try{…}finally{removePartials}`, and
calls `setUp()` (which creates the VM-level `home`/`dockerConfig`/`limaHome` folders and starts the VM) only after
every download has already succeeded — so a download failure can never reach `setUp()`, let alone VM creation:
"nothing half-installed" holds structurally, before any VM-level folder exists. `install(ctx)` is a thin wrapper
(`await prepare(ctx, signal)`, no catch) — the server part itself never renders a card state. Core's
`extension-manager.ts` catches the rejection: `this.installFailures.set(id, errorMessage(error))` (L434), and the
next status read returns `state: "failed", failureMessage: installFailure` (L336-338) — the exact same generic
mechanism `ExtensionCard.vue` renders through `extension-failed-${id}`/`item.failureMessage`. This is core-owned,
identical for every extension; no computer-engine-specific re-derivation needed.

**Planned mechanism (no process restart, no mutation of `ab27/downloads`):** the probe's own `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS`
points at a probe-owned scratch folder seeded with copies of the three Linux x64 pins already cached in
`ab27/downloads` (`lima-2.3.1-Linux-x86_64.tar.gz`, `ubuntu-26.04-server-cloudimg-amd64-20261129.img`,
`docker-29.10.2-linux-x86_64.tgz` — confirmed present and matching `LINUX_X64_PINS` in `server/index.mjs`). For
the failed-download case, flip a byte in the scratch copy of one pin (breaking its SHA-256) immediately before
clicking Install; `download()` re-reads the file from disk on each call (no caching across installs for a fresh,
never-installed extension), so no server restart is needed. After observing the Failed card and its exact
SHA-256-mismatch message, restore the pin's correct bytes from the untouched `ab27/downloads` original and click
"Install again" for the real, successful install — proving AC-001 ("Failed, nothing left") and part of AC-013
("actionable failures") together, then continuing the same probe run into the Running/Stopped, page, locale and
Remove cases on the one successful install.

**Planned cases (probe IDs, all through the real product's own install/status/action paths, no Electron, both
locales where AC-013 requires it):**
- R1 — Not installed: card shows platform download cost (~0.90 GiB on Linux) and the Linux prerequisite text
  before Install (REQ-006, UC-002's "names exactly what is missing" is a separate case below if QEMU/KVM can be
  hidden safely; otherwise recorded as Not Tested with reason, since removing host KVM access is not a safe
  per-case toggle in this shared environment).
- R2 — Install with a corrupted pin: Failed card, exact message, nothing left (no VM folder, no stamp) — AC-001 +
  part of AC-013.
- R3 — Install again with the pin restored: phase progression without a stuck Loading overlay, final Installed +
  `TEXT.stopped` ("Stopped: starts when a computer starts") — rest of AC-013, DEC-016.
- R4 — Running vs Stopped: `POST /rest/computers` (`kind:"plain"`) to create a kept computer, which starts the
  VM; card flips to "Running"; delete the computer, card reverts to "Stopped: starts when a computer starts"
  (REQ-006's "correct stopped status").
- R5 — Package page: `ui/index.html`'s two sections load in the frame, height follows its `ResizeObserver`/
  `postMessage({resize:{height}})` contract (contract §5), no stuck loading state (AC-013's "proper height, no
  Loading overlay").
- R6 — zh-CN: translated card title ("计算机引擎") and description (`extension.json`'s `translations.zh-CN`);
  package page content stays English by design (static page, no locale JS) and still loads/resizes.
- R7 — Remove: create a kept computer first, click Remove, confirm the dialog names the kept computer before
  confirming (UC-005, autobyteus-808 DS-016b), confirm it is gone afterward and the card returns to Not
  installed, extension folder removed; no duplicate controls after a repeat open/close (AC-013's
  Alternate/Failure column).
- UC-007's "Restart now"/"Later" access-change dialog needs a second kept computer whose folders change while
  busy; deferred unless R4/R7's setup makes it cheap to add once the probe is running — recorded as Not Tested
  with the reason if it is not added, not silently dropped.

Durable coverage decision: `Use Temporary Executable Probe Only` — a one-off Node+Playwright script matching the
existing `extensions-page-probe.mjs` convention for this kind of card/dialogs/page proof (not added to the
default CI-run suite, per that file's own precedent), kept in the repository at
`autobyteus-web/tests/e2e/extensions/computer-engine-extensions-page-probe.mjs` (moved here from `tests/e2e/`
by the base integration's `check:test-catalog` grouping, 2026-12-14; see the base-integration note at the end of
the API-15 result below for the path-depth fix that move needed).

### API-15 result · 2026-12-14 UTC (R1-R3/R5-R7 Pass throughout; R4 — ambiguity reported, resolved by DEC-036, rerun Pass — full Pass, item 5 complete)

R1, R2, R3, R5, R6, R7 all passed, each confirmed stable across the attempts that reran them (two harness-only
fixes along the way, both fully explained and proven inertly before their one rerun each, recorded in
`api-e2e-test-progress.md`'s 10:00/10:09/10:16/10:25/10:36 UTC checkpoints): AC-001 ("failed download → Failed,
nothing left" — the exact SHA-256 message, no setup stamp, no VM folder, no half-installed state) and the rest of
AC-013 (download cost and Linux prerequisite before Install; phase progression into a real successful install
with no stuck Loading overlay; the package page's two sections loading and resizing in en and zh-CN; the Remove
dialog correctly naming the kept computer before confirming, then Not installed with the extension folder gone
and no duplicate controls after a repeat open/close) are all directly proven on real Linux QEMU/KVM.

**R4 ("Running vs Stopped: the card follows it both ways") did not complete as planned — not a timeout I can
just enlarge again, and not a product defect I can call a `Fail` on either; it is a genuine requirement-reading
ambiguity, fully mechanism-explained from source, reported to the SD below.**

What happened, across three attempts with escalating wait budgets (60 s → 150 s → 240 s, each a harness-only fix
proven inertly before its one rerun per the standing rule): every time, the card's message stayed on "Running"
for the *entire* wait, no matter how long, and the page's own auto-captured failure screenshot confirms it (still
"Running" at both the 150 s and the 240 s timeout). Yet the very next cases in the same run (R5, R6, R7), which
each call `openExtensions()` again, read the card as already "Stopped:" — R7's own screenshot shows the Remove
dialog correctly naming "api-15-probe" with the background card already reading "Stopped:", taken only seconds
after R4 gave up. So the real backend state does settle to stopped — just never while the same page instance
stays mounted and merely waiting, however long I wait.

Root cause, fully traced from source, not a hang: `stores/extensionsStore.ts`'s `refresh()` only re-arms its own
poll (`EXTENSIONS_POLL_INTERVAL_MS = 1000`) when `this.pageOpen && this.isBusy`, and `isBusy` is
`item.state === 'installing' || item.state === 'updating' || item.starting` — none of which cover an
already-installed, already-"On" extension whose kept computer underneath it is merely starting or stopping. The
Extensions page's own `onMounted`/`onBeforeUnmount` (`ExtensionsManager.vue`) call `store.open()`/`store.close()`,
so the card's text is fetched exactly once per mount and never again until the component unmounts and remounts —
confirmed by grepping the whole frontend for any extension-status subscription/push channel (none exists; the
1 s `isBusy` poll and the one-shot mount fetch are the only two channels). This file is unchanged by this ticket
(`git diff --stat bf5f0c8b26 -- stores/extensionsStore.ts` is empty): the mechanism is pre-existing, generic to
every extension, not something autobyteus-27 introduced.

The ambiguity: REQ-006 says "correct stopped status" and AC-013 says "Running or 'Stopped: starts when a computer
starts'" for the trigger "Open card … in isolated app" — both read naturally as "the status shown when you open
or look at the card is correct," which the product already satisfies (confirmed: reopening the page always shows
the true current state). Neither says the text must keep tracking live, second by second, while the same page
stays open without any re-fetch trigger — but a real user who creates a kept computer and stays on the Extensions
page watching it stop would, under the current implementation, see it frozen on "Running" indefinitely until they
navigate away and back. R4's own case title ("the card follows it both ways") was my own stronger framing of
REQ-006 while planning the case, not a quote from the approved text — so this is a **Requirement Gap**, not a
confirmed defect: I do not know whether the approved intent for Changed UC-005 was open/view-time correctness
(already met) or continuous live tracking (not met, by a pre-existing, generic, out-of-this-ticket's-diff
mechanism shared with every other extension). Recorded here per Coverage Investigation Rules' "If test validity
cannot be decided from the approved artifacts, classify a `Requirement Gap` … and route it before forcing
implementation changes" — reported to the SD, not resolved unilaterally, and not patched around in the probe
(which would hide the real, demonstrated discrepancy rather than prove intended behavior). Evidence: the three
attempts' `evidence.json`/`backend.log`/`R4-running.png`/`R4-failure.png` under
`evidence/API-linux/API-15/api-15-computer-engine-extensions-page{,-attempt4-superseded,-attempt5-superseded}/`
(copied from W `autobyteus-web/test-results/` per SR-040/DEC-039 item 4), and the sixth
(current, canonical) attempt's full R1-R3/R5-R7 Pass plus R4 Fail, kept at
`evidence/API-linux/API-15/api-15-computer-engine-extensions-page/`.

**DEC-036 resolution (2026-12-14, after the sixth attempt above):** the SD read AC-013 as satisfied by the status
being correct when the card is opened — "Running" while a kept computer runs, "Stopped: starts when a computer
starts" after it stops — not by continuous live tracking while the same page stays mounted. The live-tracking gap
this investigation traced above is recorded as a follow-up, not this ticket's defect: `follow-ups.md` FU-27-06
("The Extensions card does not follow a provider's Running/Stopped change while the page stays open… Pre-existing
and shared by every extension… Low"). R1-R3/R5-R7 stand as already proven; R4 was redefined and rewritten to match
this reading — open the card while the computer is really running (`GET /rest/computers`'s own `state==='ready'`,
not the page's cached text) → assert "Running"; stop it, wait for the real backend `state==='stopped'`, then
navigate away and back (a fresh `openExtensions()`) → assert "Stopped: starts when a computer starts"; cover en
and zh-CN. One rerun was authorized under DEC-033 rules.

That rerun took three more attempts (seventh, eighth, ninth — recorded in full in
`api-e2e-test-progress.md`'s 11:08/11:19/11:32 UTC checkpoints) before the tenth attempt passed cleanly, each time
for a reason fully traced from source or from this run's own measured evidence, never a blind bigger-number guess:
a pre-existing R6 timing gap (no stabilization wait before measuring the zh-CN iframe's resize, unlike R5) whose
thrown assertion, with no `finally`, leaked the zh-CN `page` into every later case including R7 — fixed with the
same stabilization wait R5 already has, plus a `try/finally`; the "really running" wait undershooting because a
brand-new plain computer's *first-ever* image pull (~1.1 GiB, exactly the cost R1's own card text names, measured
directly via the computer's own `progress` field, `{"what":"desktop","doneBytes":802970952,"totalBytes":1182242279}`,
never exercised to completion anywhere else in this ticket) was still in progress at timeout — fixed by projecting
the real measured rate (≈5.18 MB/s) to a real total (≈253 s) and setting the budget well above it (420 s); and a
genuine two-stage stop (the computer/container-level stop settling before the shared virtual machine's own
slower stop, ~150-165 s, finishes) compounded by a resource leak of my own (the zh-CN context closed in the wrong
`finally`) — fixed by restructuring R4 around one outer `finally` and `waitFor`-driven retry-reopen loops for the
stopped reads instead of a single read. Each fix was proven inertly (replayed against the exact leak/race/rate
shape, or computed from this run's own measured bytes) before its one rerun, per the standing DEC-033 discipline;
none of this touched product code.

**Final result, tenth attempt (2026-12-14 11:48 UTC): full Pass, all seven cases.** `evidence.json`:
`"result":"Pass"`; `r4RunningLastSeen:{"state":"ready","progress":null,"note":null}`,
`r4StoppedLastSeen:{"state":"stopped","progress":null,"note":null}`, both read via a genuine fresh
`openExtensions()` each time, exactly matching DEC-036's redefinition. Four distinct screenshots
(`R4-running-en.png`, `R4-running-zh.png`, `R4-stopped-en.png`, `R4-stopped-zh.png`) were viewed directly and
confirm the card pill ("On"/已开启) and message ("Running" / "Stopped: starts when a computer starts") in both
locales at both points — the message itself stays English in zh-CN by design, the same already-established,
out-of-scope behavior as R6's own card description/title translation versus its English package-page content.
R5 did not recur as a failure in this attempt, confirming round 9's call that its one occurrence was a timing
flake, not a bug. AC-001 and the rest of AC-013/REQ-006 (R1,R2,R3,R5,R6,R7) remain fully proven as recorded above;
R4 is now fully proven under DEC-036's reading. One correction recorded for the record, found while re-checking
evidence for this writeup, that changes no result: `computersAfterRemove.firstDownload` reads
`{"plain":true,"autobyteus":true}` even in this fully-passing run; that field (`computer-views.ts`'s `hasCurrent`)
asks whether a *currently active* computer record exists with the pinned image, not whether a download ever
completed, and `computersAfterRemove` is captured after R7 removes the extension (and so its only computer) — so
it reads `true` regardless of download history. My rounds-8/9 notes describing it as "the download never
completed" were a misreading of the field, not a finding about the product; R4's own pass used the computer's
real `state` (`ready`/`stopped`), never this field, so no rerun was needed for this correction.

Evidence (full trail kept, nothing overwritten): `evidence/API-linux/API-15/api-15-computer-engine-extensions-page/`
(canonical, tenth/final attempt — `evidence.json`, all screenshots, `backend.log`; copied from W
`autobyteus-web/test-results/` into the ticket per SR-040/DEC-039 item 4, Secret Gate clean) plus nine superseded
attempt folders (`-attempt4-superseded` … `-attempt9-superseded`) holding every prior attempt's own evidence.

**Item 5 is complete**: API-15 + AC-001 (this case, full Pass), API-05/06 and API-09/10's plain-computer parts
(already Pass — `api-e2e-test-progress.md` 08:50-09:55 UTC rows). RLY-02…07 and item 5's remaining
paired-computer/With-AutoByteus parts stay on hold pending SR-036 (DI-27-pair), per the SD's own standing
direction.

**Base-integration note (2026-12-14 15:33 UTC):** after this result, the Solution Designer merged
origin/personal (`0de9c32a7c`) into the ticket branch (handoff-base-integration-2026-12-14.md); none of its
meeting points invalidate this Pass, so no rerun was triggered by the merge itself. The merge's own
`check:test-catalog` move relocated this probe to `tests/e2e/extensions/` as a pure rename with no content
change, which left its two directory-depth-dependent lines wrong for the new location (`./fixtures/...` instead
of `../fixtures/...`; `webDir`'s `'../..'` instead of `'../../..'`) — reproduced directly (`ERR_MODULE_NOT_FOUND`
on the very first import, at the new path, before anything else runs), fixed, and proven inertly with a real,
zero-cost Node execution (imports resolve, `webDir`/`serverDir` compute correctly, `prepareOutputDir` writes
`evidence.json`, and the process now stops only at the expected missing-`--extensions-repo` assertion) — no live
VM rerun needed, since the fix changes no tested behavior from the already-fully-proven tenth attempt above.
Full detail in `api-e2e-test-progress.md`'s 15:30/15:33 UTC rows.

### CRR-008 full retest · API-13 RLY-02…07 complete, item 5's remaining paired-computer parts resolved · 2026-12-14 UTC

**Plan (per CRR-008, code review Pass for SR-036/037, as recorded in `api-e2e-test-progress.md` 15:45 UTC):** rebuild the node images from reviewed W (`663b65e549` + docs commit `e7f46ae865`); run RLY-02's own "create a computer With AutoByteus at least 5 times in one run" requirement, recording every attempt and `pairing attempt` log line; then RLY-03…07; also run `pairing-requests-real-servers.e2e.test.ts` and `node-access-model.e2e.test.ts` (touch the changed pairing route, not run by implementation) and a cheap raw `POST /rest/remote/pair` check of CR27-003. Same rules as DEC-033 throughout: harness-only faults with a reproduced cause fixed/proven/recorded/rerun once by me; product findings or unexplained results stop and report.

**Supplementary checks (done first, cheaper, before the heavy node-image/VM phase).** `pairing-requests-real-servers` initially produced an unexplained identical-across-all-3-nodes timeout (DEC-037's measured cause: three concurrent first-start SQLite migrations, fsync-bound on `ab27`'s rotational scratch disk, ≈180 s — longer than the test's own 120 s deadlines; not the framework, not the product, reproduces on base). Per DEC-037/SR-038: ran once from an uncommitted scratch copy with only the timeouts raised to 600 s (diff exactly 7 lines, deleted after) — PRQ-01…05 all passed on real built servers on SR-037's source (plain-address Pair→Accept with real key exchange, Reject, Cancel-then-refused-Accept, both NAS-53 raw-pair cases). `node-access-model` ran unchanged (in-process, no multi-spawn, not expected to share the signature, and did not): 23/23 passed. A cheap raw `POST /rest/remote/pair` check of CR27-003 (one real built node, request-ID form, no grant, unreachable address) returned exactly the fixed pre-SR-036 text (`409 PAIR_ADDRESS_UNREACHABLE`, no `addresses` field), confirmed against `peer-pairing.ts:311-313`'s request-ID branch. Full detail: `api-e2e-test-progress.md` 16:05…17:24 UTC rows.

**Node-image rebuild.** `prep-sr036.sh`/`install-14.py API-14p` rebuilt the node images from the reviewed W (two of my own script's bugs found and fixed first: an overbroad symlink-ownership preflight, and a duplicate boot-file patch). Result: both roles reached TERMINAL cleanly, `changedOutsideTheOverlay:[]`, every compared package identical except the expected `release-identity.json`, `hostDockerCalls:[]`. Full detail: `api-e2e-test-progress.md` 17:33…18:42 UTC rows.

**Primary retest — four attempts, three self-resolved faults, one SD decision, full Pass.**

| Attempt | Result | Cause (owner) | Fix |
| --- | --- | --- | --- |
| 1 | RLY-01 Pass; RLY-02 Fail at its own first throwaway repeat, `COMPUTER_ARGUMENT_INVALID` | My own RLY-02 5x-repeat edit: `autobyteus: {}` omitted the `agentPackages` the schema requires once `autobyteus` is present at all — the product correctly refused it | Gave the 4 throwaway creates the same real `agentPackages` the kept 5th create uses. Committed `d63fe6cdb8`. |
| 2 | RLY-01…05 Pass (confirms the fix); RLY-06 (AC-011) Fail at "after the node's restart" — `turn:{completed:true, replied:false, upstream:[], relay:[]}`, pairing and address intact | Unexplained at the time — stopped and reported to the SD per the standing rule rather than guess | SD's DEC-038/SR-039: `EngineTestNode.start()` always reserves a fresh port, breaking a kept computer's already-pinned host address across a restart; the product's own restart never moves its fixed port, so AC-011's "node's restart" is inherently same-address. Gave `start()` an opt-in `samePort` (remembers its own last port; every other caller's default unchanged) and asserted the restarted URL equals the first. Committed `d38c2fc624`. |
| 3 | RLY-06 Pass (first-ever Pass, confirms DEC-038); RLY-07 Fail, `peers:1` instead of `0` right after Remove | My own diagnosis, not an SD decision: `engineRemoved()` forgets records then removes each peer as two sequential awaits inside one fire-and-forget background task; RLY-07 waited for records to settle but read peers exactly once with no wait | Added the same `until(...)` wait for the peer count, same idiom already used for records. Committed `21589b6642`. |
| 4 | **All 7/7 Pass**, no bail, no rerun needed | — | — |

Full per-attempt detail, exact assertions, JSON evidence and source citations: `api-e2e-test-progress.md`'s 19:02…21:12 UTC rows; the RLY-06/RLY-07 correction and direction themselves: `handoff-evidence-sr039.md` (DEC-038/SR-039).

**Result.** RLY-01…07 all Pass (1,413.29 s total; guard+primary both TERMINAL with an empty stops list, reaper's last line `reaped all ... []`). This completes CRR-008's entire retest plan and resolves what item 5 was holding on (row 225 of the progress log: "RLY-02…07 and item 5's remaining paired-computer parts stay on hold pending SR-036" — RLY-02…07 was that remaining paired-computer part). Item 4 (API-13) and item 5 are both now complete; items 1–5 of the programme are all complete. The RLY-02/RLY-06/RLY-07 test-code changes go through normal proportionate code review per DEC-038's own closing direction.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### SR-040/DEC-039: rerun at the merged base, the 8 partial AC parts, API-REV-003 · 2026-12-14 UTC

**Why.** After item 5's CRR-008 retest Pass above, Delivery's DR-001 found `origin/personal` `5b7bc71aea`
(ticket autobyteus-344, agent-runtime node installs) merged into the ticket branch after that Pass
(merge `f5f9e4695e`). autobyteus-344 changes the computer-node path that runs inside the Linux VM:
`computer-container-spec.ts`'s `TEMPORARY_COMPUTER_SWITCH` sets `AUTOBYTEUS_TEMPORARY_COMPUTER=1` only for a
`run`-owned (temporary) computer's node; a kept computer's node now installs and checks/updates its own agent
runtimes by default (`agent-runtime-node-policy.ts`'s `installsAgentRuntimesByDefaultOf`), a ~2 GB download
inside the VM; `docker/Dockerfile.monorepo` adds DeepSeek Harness (`dsh`) to the node image. The merge's own
proof of this (`computer-live.e2e.test.ts`'s new CMP-09) is gated `process.platform === "darwin"` only, so it
does not run on Linux. Full detail and the SD's own reasoning: `handoff-evidence-sr040.md`.

**Plan (DEC-039, 4 items).**
1. Rebuild the node images at the merged base, then rerun RLY-01…07 once (keeping RLY-02's 5 creations and the
   DEC-038 same-port restart). Record (not gate) whether the kept "With AutoByteus" computer's own runtime
   install started, finished or failed, and how long it took; readiness and relayed turns must not wait on it.
   Durable addition: RLY-06 now samples `agentRuntimeInstallMode`/`agentRuntimes{...operation}` from the Lab
   node at its 3 existing stages (first start, after stop/start, after the node's restart), timestamped from the
   first `nodeAnswers` — no new assertion, folded into the existing per-stage record. Committed `3666fa94c4`.
2. Classify the 8 named partial/"Not run" Acceptance-Criteria Proof parts (AC-005 cancelled/failed Remove and
   Off with a kept computer; AC-010 card Confirm/Later/Cancel; AC-011 idle stop, delete with the engine off,
   leftover sweep beside foreign containers, lost folder omitted; AC-012 the card for Update): (a) no
   Linux-specific code — prove via unit/integration tests on this host at the final base, one-line platform
   rationale, no new VM run; (b) Linux-specific code in E — prove via E's own tests on this host if they reach
   it, else fold into run 1 if cheap/safe there, else **Not proven** for the SD; see the classification table
   below.
3. One final ticket-wide report, `API-REV-003`, covering every AC/QR at the final base; QR-001 written exactly
   as measured (DEC-040, the founder's own decision on it, is not mine).
4. Preserve the API-15 card output and the RLY harness logs as ticket evidence before any cleanup, Secret Gate
   clean, canonical docs repointed at the ticket copies — **done** (commits `176f9ffe97`/`d22f2373d7`,
   `scripts/check_secrets.sh 176f9ffe97~1..176f9ffe97` → PASS). FU-27-13 (the untracked `test-results/` folder)
   follows.

**Item 2 — the 8 parts, each classified (a): none of this is Linux-specific (core W domain/store logic, or the
shared web card/store — identical on every platform), so every part below is proven on this Linux host by an
existing or newly-added unit/integration test, with no new VM run.**

| AC part | Citation | Note |
| --- | --- | --- |
| AC-005 Off with a kept computer | `autobyteus-server-ts/tests/unit/computers/computer-kept.test.ts:302` "the provider stops (Off, Update, Remove): kept computers become stopped, temporary ones are removed; a start in flight ends" | Pre-existing; distinguished from `computer-manager.test.ts:465`'s run-owned-only version of the same name. |
| AC-005 failed Remove | `autobyteus-server-ts/tests/unit/computers/extension-manager.test.ts:509` "autobyteus-770 DS-004 step 5: a part that does not stop: Remove deletes nothing (EXTENSION_STOP_FAILED)…" | Pre-existing. |
| AC-005 cancelled Remove | `autobyteus-web/components/settings/extensions/__tests__/ExtensionDialogs.spec.ts` "AC-005: Cancel closes the dialog and removes nothing" | Added this round (commit `dc9a0fcbaf`); no existing test exercised the Cancel button's click wiring, only Confirm. |
| AC-010 card Confirm/Cancel | `autobyteus-web/components/settings/sharedFolders/__tests__/EngineRestartDialog.spec.ts` (new) "Confirm asks the store to restart, naming what closes" / "Cancel closes the card and restarts nothing" | Added this round; no component-level test existed for this dialog at all (only its own store action, `managedComputersStore.spec.ts`). |
| AC-010 card Later | `autobyteus-web/stores/__tests__/computers/sharedFoldersStore.spec.ts:135-138` (`store.later = true`; `removedWaiting`/`later` reset) | Pre-existing. |
| AC-011 idle stop of a kept computer | `computer-kept.test.ts:293` "unused for 30 minutes: a kept computer is stopped, never removed" | Pre-existing. |
| AC-011 delete with the engine off | `computer-kept.test.ts:250` "Delete of a running computer removes its container, its volumes and its peer; of a stopped one with the engine stopped, only its record" | Pre-existing. |
| AC-011 leftover sweep: unkept owned removed, kept spared | `autobyteus-server-ts/tests/unit/computers/computer-engine.test.ts:57` "starts once with the host folders, connects Docker, then removes what this node left in it except the kept computers'" (`listHostComputers` returns `["cmp_old1","cmp_kept","cmp_old2"]`; only the two old ones are `rm`'d) | Pre-existing; also proves the labelled-volume half (`autobyteus-cmp_kept-home` spared, `autobyteus-cmp_gone-home` removed). |
| AC-011 leftover sweep: peer/record level | `computer-manager.test.ts:394` "stops the engine first, then removes every temporary computer and every computer peer no kept computer names; the containers go at the engine's next start" | Pre-existing. |
| AC-011 leftover sweep: foreign/unlabelled spared | `computer-docker.ts:249-254`'s `listHostComputers` — `docker ps --filter label=<COMPUTER_HOST_LABEL>=<hostNodeId>` | Architectural, not an application-code branch: the Docker daemon's own server-side label filter never returns a foreign or unlabelled container to this code at all, so there is nothing for a unit test to exercise beyond the command's own construction (cited above); unchanged by this ticket. |
| AC-011 lost folder omitted at a start | `computer-kept.test.ts:142` "a listed folder missing at its start is left out and said; ports taken by another program move it; its peer follows" (asserts `note:{code:"foldersLeftOut",names:["Gone"]}`) | Pre-existing. |
| AC-012 the card for Update: display states | `autobyteus-web/components/settings/extensions/__tests__/ExtensionCard.spec.ts:69` "Update available, failed update and an update that needs a newer AutoByteus" | Pre-existing; extended this round with one assertion that the failed-update case still offers the same retry text (kept state). |
| AC-012 the card for Update: opens the engine's confirm card vs. direct update | `ExtensionCard.spec.ts` (new) "an ordinary extension's Update goes straight to the store; the Computer Engine's opens its confirm card instead" | Added this round; `ExtensionCard.vue`'s `onUpdate()` branches on `item.id==='computer-engine'` and this branch had no test. |
| AC-012 the card for Update: that card's Confirm/Cancel | `ExtensionDialogs.spec.ts` (new) "Confirm asks the computers store to update…" / "Cancel closes the card and starts no update…" | Added this round. |
| AC-012 the card for Update: the store action | `autobyteus-web/stores/__tests__/computers/managedComputersStore.spec.ts:182-194` "counts as running while the engine restarts, and marks the restart when it is done" (`confirmUpdate()` calls the real `updateExtension` mutation, advances `restartedAt`) | Pre-existing. The real engine-side VM version transition itself is the separate "real QEMU version transition" column of AC-012, a live/E2E concern, not part of "the card" DEC-039 named here. |

All four new/extended test files pass (`pnpm vitest run` on this host) and the web package's `pnpm typecheck`
stays at its existing baseline (production errors 0; test-file errors 85 in 35 files, unchanged). Committed
`dc9a0fcbaf`.

**Item 1 — execution.** Node images rebuilt at `3666fa94c4` (`zz-prep-node-images.e2e.test.ts`'s `PREP-images`:
both `ab27-local/autobyteus-server:1.5.16-skl{1,2}` tags, `sharesBaseLayers:true`, `changedOutsideTheOverlay:[]`,
`hostDockerCalls:[]`, archive sha256 `de4a0b0709af5d0a5e53e264849b930c229b49df29fefb4f44675894e67cc22f`). RLY-01…07
relaunched once at the merged base (`install-13.py`/`checks-13.sh` CHECKS OK/`verify-sr036.sh` PRE-LAUNCH OK,
all at `3666fa94c4`); result: Pass, 7/7, clean `TERMINAL` — full per-case durations, RLY-06's 3-stage runtime-install
sample and the evidence paths are in `api-e2e-execution-coverage-report.md`'s API-REV-003 Item 1.

**DEC-041/SR-041 addendum (for the record; no new checks run).** Delivery's DR-002 asked for a decision on the
two remaining partial items. The Solution Designer accepted both as bounded, low risk
([handoff-evidence-sr041.md](handoff-evidence-sr041.md)): AC-006 (the real `realHost` probe's four negative
outcomes on a real host — `/dev/kvm` ENOENT/other-error, a missing `TOOL_PATH` program, an unreadable
`qemu --version`) and QR-003 (a timed real-network end-to-end Install, decided by the measured parts added up).
API/E2E's measured rows are unchanged; the execution report's AC-006/QR-003 rows and confidence scorecard now
read `Accepted Unverified Risk (DEC-041)` instead of `Not Proven (partial)`. Two wording corrections, judgement
unchanged: API-15 ran in headless Chrome (DEC-016), not "a real isolated app"; RLY-06's runtime-install
`elapsedMs` is counted from one shared start point set before the "first start" stage, not reset per stage and
not measured from the restart action itself.
