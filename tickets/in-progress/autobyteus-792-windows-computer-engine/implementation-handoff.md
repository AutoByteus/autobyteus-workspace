# Implementation handoff — autobyteus-792 Part B • IR-004 • Design Impact

**Stopped before product edits.** A design correction is needed for startup, shared folders, the release image and Docker-node recognition. Large / High unchanged (B.3). No change to approved intended behavior requested. Do not start source review, Windows checks or delivery from this handoff.

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine`, branch `codex/autobyteus-792-windows-computer-engine`. Ticket: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine/tickets/in-progress/autobyteus-792-windows-computer-engine`.
- Basis: `requirements-doc.md` Part B, `investigation-notes.md` P-22…31, `solution-revision-record.md` SR-013, `design-spec.md` B.1–B.15 at ec40df59a9, `design-review-report.md` and `architecture-review-revision-record.md` ARCH-REV-004 Pass (89a1f4fa1f). Includes AR-018 (only embedded skips the mirrored Wi-Fi probe; C-W5 get-info example and reader) and SR-014 B.12 item 5 at fd2d8482e5 (own-window UI scope, failed-update title, full paths and removal text). Neither has been implemented. Product references in the notes; corrected reference pending at handoff.
- Parts A/A2 are **delivered**, independently, through extensions main c279b6aa56 (DR-003, API-REV-003). Their earlier implementation record follows for reuse only.

## Findings and affected paths

### IR4-F1 — The launch owner credential would reach the desktop programs (UC-B1/B3/B11, DS-B2, C-W1)

`autobyteus-server-ts/docs/design/node_access_model.md` NA-5, NA-8 and **NA-15** require a private launch credential for the node alone. B.8 lines 422–428 put it into the inherited environment of the whole launch. C-W1 explicitly says supervisord passes that environment to its programs. Those include dbus, Xfce and TigerVNC, not just the starter. [Supervisor's subprocess rules](https://supervisord.org/subprocess.html#subprocess-environment) confirm that the per-program settings are additive; changing the user is not a clean environment. A sign-in browser launched in the desktop is not necessarily a child of the server.

`docker/starter/server-supervisor.mjs:56` copies the starter environment to the server. `src/node-access/launch-credential-intake.ts:10–11` deletes the variable in the server **only**, not its parent or siblings. IMP-15 F1 shows this with a harmless sentinel and the actual intake, not a real credential or a Supervisor run.

**Design needed:** specify a private launch handoff and its trusted boundary for first start, automatic starter restart, package switch and rollback. No global secret for every desktop program, no secret in arguments, disk or logs. B.3 excludes unilateral C4 changes. Require negative environment checks for desktop programs and server descendants plus a positive owner request across a restart/update.

### IR4-F2 — Removing or narrowing a folder can leave a hidden write grant (UC-B4/B5, REQ-B3/B7, AC-B3/B8)

- DS-B3:468 orders core Remove → C-W2 record → unmount. If the record write fails (`RECORD_FAILED`) or the app exits after core commits, the row is gone but C-W2 still authorizes a mount on every later start (DS-B2:421). Even a successful immediate unmount alone does not fix that. The user has no row to remove again. `src/computers/shared-folders.ts:149–169` notifies listeners; `src/compositions/computer-composition.ts:92` sends this to `computer-manager.ts:271` to forget kept computers' assignments. Re-adding is not a rollback.
- DS-B3:465–467 read-only change: after the read-only mount and the core change, the same interruption restores write access to the Linux at next start while the row says Read. Add has a record-failure outcome; neither mutation above does. The SR-014 “until it restarts” line is valid only after durable revocation.
- DS-B2:437 expects core to mark a failed mount missing. Its preceding mkdir leaves an ordinary directory. `SharedFolders.presentPath` (:304–308) checks the real directory, not a mount. IMP-15 F2 observes `missing = false` for exactly that directory. A rapid restart is also not a fresh namespace (P-23, P-26): mounting on top of existing mounts does not revoke a removed one.

**Design needed:** define durable narrowing/removal before an irreversible core change or an equivalent recoverable order, outcomes for failed writes and interrupted changes, and restart reconciliation using only desktop grants. Specify how failed mounts leave no misleading directory, how existing mounts are detached on same-Linux restart, and what the user sees when the operations diverge. Test record refusal/interruption at each boundary, not just busy unmount. No changes made to core or the C-W2 format.

### IR4-F3 — A computer “With AutoByteus” has no release image (UC-B5/B6, DS-B2/B4/B6)

`autobyteus-web/electron/server/baseServerManager.ts:343–345` normally sets `AUTOBYTEUS_RELEASE_VERSION`. DS-B2's WSLENV list does not. The archive environment, `docker/entrypoint.sh` defaults and starter do not set it either. `autobyteus-server-ts/src/compositions/computer-composition.ts:52,82` calls `computers/computer-images.ts:30–35`: without a user override or the release value, the result is null. `computer-temporary.ts:75–81` and `computer-kept.ts:101,382` refuse with `COMPUTER_IMAGE_UNKNOWN`. Plain computers still resolve; a plain-only test misses this.

**Design needed:** identify how the active **server** release reaches this reader at first boot, after an in-place switch and after failed update → Continue. Simply forwarding the app version is wrong when Continue uses the old node. C1 reads the starter version but does not put it into the server's environment. B.3/B.5 forbid quietly changing C4 or core's computer path. Test both image kinds without overrides; image selection can be checked before 800.

### IR4-F4 — NAT loses local Docker nodes added by access code (UC-B12, DEC-020, AC-B15)

The Windows launcher can put this PC's Tailscale or LAN IP into a Docker node's access code (`scripts/public/docker/autobyteus-docker.d/powershell/Commands.ps1:130–139`). This is explicitly supported by `autobyteus-web/utils/phoneAccess/__tests__/phoneConnectionWays.spec.ts:48–63`. In `stores/phoneAccessStore.ts:170–185`, `recognizeNodeKind` needs either loopback or a match in `thisComputerAddressesOf(embeddedNetwork)`. DS-B12 requires that list to be empty under NAT. IMP-15 F4 shows both same-PC addresses then classify as remote. The local-container card does not apply; an actual remote container must still remain remote (AR-018).

**Design needed:** identify a Windows-side fact and its reader for local-container recognition under NAT without advertising WSL's internal addresses or treating all remote containers as local. Keep loopback, LAN, Tailscale and genuinely remote controls in tests. No additional setting or firewall change proposed.

## Checks run

| ID | Command / commit / environment | Code and criteria | Result / evidence |
| --- | --- | --- | --- |
| IMP-15 | From the ticket, `env -i PATH="$PATH" HOME=<empty scratch> node --experimental-transform-types evidence/IMP-15-contracts.mjs`, fd2d8482e5, macOS 26.5.2 arm64 Node 22.23.1 | F1–F4 above. Production intake, SharedFolders, image resolution and phone classifier; modelled process inheritance, interruption before record, synthetic reports. Stub logger, memory core store, temporary folders only. | **Design premises fail**; reproduction assertions exit 0. `evidence/IMP-15-contracts.log`: “separate desktop child: true”, “core entries = 0”, “With AutoByteus image = null”, “F4 docker 192.168.1.20 nat: remote mirrored: local_container”. Node transform and module-type warnings only. |
| IMP-16 | From worktree root on fd2d8482e5 + staged ticket paths, `git diff --cached --check`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | Ticket evidence only | Pass: `evidence/IMP-16-ticket.log`: “Licensing is consistent.” and “Repository artifact hygiene check passed.” Temporary Python cache and HOME removed. |

No base merge. No product code, migration, compatibility path, design edit, PC access, real Docker, provider, WSL or VM work. B.7 unchanged. No frontend rendered or interacted with, no builds, unit suites, API/E2E or release checks: stopped at the design boundary. No Part B use case claimed implemented; the other paths remain pending. Resume on a corrected design, retaining B.13, AR-018, SR-014, DEC-003 and the 800 dependency.

---

# Implementation handoff — autobyteus-792 Parts A and A2: Computer Engine setup and boot

## Upstream artifact package

- Ticket: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine/tickets/in-progress/autobyteus-792-windows-computer-engine`, superrepo branch `codex/autobyteus-792-windows-computer-engine`.
- Solution Designer's `implementation-handoff-request.md`, `requirements-doc.md` Part A (approved), `investigation-notes.md` Part A, `solution-revision-record.md` SR-001…003 and `design-spec.md` Part A2 at `cee2b8e387`. Former 819 is included here. Part B is separate.
- Architecture and code review not selected; review reports and review records: N/A. Rework trigger: Solution Designer's SR-002, Linux SR-014 A1 (`evidence/linux-sr014/finding.md` at c07e30eed5). The original handoff request names the prior base; SR-002 used delivered main d46741823d. SR-003 follows DR-002 at 331725ecd9 and the Linux team’s two failed first boots. Use SR-003 for the VM gate, not the initial request.

## Current implementation summary

IR-003 in `implementation-revision-record.md`, Part A2, SR-003 after IR-002, API-REV-002 and DR-002. ARCH-REV and CRR: N/A. No formal new finding ID.

Code: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-netplan` (extensions branch `codex/autobyteus-792-netplan`), `8b1482dc2be817ffb62d5efb911100964f44d036` on `331725ecd9e386cb82401c234de3f1ec026bae31`. The generated YAML opts into Lima's Ubuntu 26.04 network behavior. Prior setup protection and selective downloads are unchanged.

## Routing classification

Confirmed **Small / Low** from design-spec.md § Task Size And Architectural Risk. Only the package's existing lifecycle owner and its tests changed. No new storage format, ownership, external interface or deployment behavior. No escalation trigger. Lightweight self-review completed; direct API/E2E.

## Reviewed behavior implementation trace

| UC | Outcome | Path in computer-engine/server/index.mjs | Evidence |
| --- | --- | --- | --- |
| Part A2 / REQ-A3 | Avoid the NIC rename wait at boot | `vmYaml` :174–202 writes `param.internal_netplanOptional` as the string "true" after ssh. Used at :445 first creation, :477 engine replacement and :563 normal start. | IMP-11/12: real Lima accepts the first two written YAMLs, scripted mount and restart behavior passes. AC-A5 boot timing and serial logs still required. |
| UC-A1 / REQ-A1 | Refuse unreadable records without cleanup | `readStamp` :224–240 throws a local StampUnreadable for non-ENOENT reads, malformed JSON or unknown shape. Install/Update :497 fails before clearing or downloading; start :558 propagates it via setUpStamp. Status :614 reports ready:false and the same reason only for this error. | IMP-06 tests 14–15 and IMP-08 subtests 1–21: EISDIR, EACCES as non-root, injected EIO, invalid JSON, malformed or incomplete records. No calls, download or progress; disk contents, image hash and record bytes preserved for all six A1 regressions. A list failure still throws. |
| UC-A2 / REQ-A2 | Download only changed programs | `install` :500–509 selects changedPrograms once, skips downloads on an empty list, passes that same selection to updateInPlace :468. A replacing marker still differs from a pin. Archive cleanup keeps the original image. | IMP-06 tests 6–12, 16: empty and engine-only updates with absent CLI and Lima archives, failures and retries. |
| UC-A3 / both | Preserve setup and rebuild | Only ENOENT or the exact 770 shape below yields null. Install :498–506 clears an unfinished setup, takes all pin names including the image and calls setUp. | IMP-06 tests 3, 5 and 13; IMP-08 subtests 11–16 refuse the six lookalikes. |

Scope Guardrail: Yes. Key files: the module above and `tests/computer-engine.test.mjs` only. No core, web, Windows, catalog or release work.

## Assumptions and risks

The 770 writer (ac4ed3d:232,431) stored only `pins`, with exactly `lima`, `image`, `engine`, `cli`, each a 64-character lowercase hex string. Key order is irrelevant. An absent file still permits rebuilding. This does not restore already missing records or repair damaged ones. DR-002 synced the exact exception. The earlier Mac SKL-11 SSH timeout is not proven to be this NIC issue.

## Design health and self-review

- IR-003: local configuration omission in the one writer. No refactor or contract change. Verified the setting against the pinned Lima template. To stay at 500 effective lines the existing disabled containerd settings use a YAML flow mapping; both booleans remain false, and containerd is still the next top-level key after mounts. No change to mountsOf, storage, retry, timeouts, Linux or host network policy. No dead code or new dependencies. IMP-13: 3 additions / 3 removals, 586 nonblank unchanged (corrected count 500 effective as in IMP-07).
- Prior rounds, unchanged:

- Design correction: the prior absence-of-image test allowed clearing incomplete current records. `hasExactKeys` requires the right count and every own name; the string guard rejects arrays that a regex alone would coerce. Current records still accept replacing markers with a valid image. setUpStamp still maps missing or changed pins to not set up and propagates errors to its two awaiting callers. No refactor needed; the existing owner enforces both rules before side effects. Design matched; challenge N/A.
- Clean cut: removed the broad 770 test; no old-format read for normal use. No compatibility wrappers, new dependencies or parallel structures. Checked touched paths for dead code; none left or found elsewhere. Shared guidance reapplied; no new deviations.
- AC-A4: IMP-07, 500 → 500 effective lines (nonblank excluding standalone comments); counting comments too, 587 → 586 nonblank. No growth above the shared guardrail, below the approved 600 single-module cap (808 SR-019/SR-025, existing FU-808-04). Source churn 7 additions / 8 removals.
- Persisted data: current C-D directly usable, no migration. The existing discard/rebuild decision for 770 alone is preserved (design § Intended Change 1). Same stamp projection, marker and atomic writer. C-2 actions, manifest and contract version 4 unchanged. No transition deviation.

## Checks run

Evidence paths relative to `evidence/`. macOS 26.5.2 arm64, Node 22.23.1, uid 501. Clean environment, temporary HOME and fixtures; scripted limactl and docker only. No provider, real VM, user app or Windows PC in these implementation checks. For A2 only, downloaded the pinned Lima archive into an isolated temporary folder, checked its SHA-256 before extraction and used its real validator, not a live machine. Scratch removed (IMP-13). One worker for the package under high host load.

| ID | Command / commit | Scope | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | `node --test --test-name-pattern="792 REQ-" tests/computer-engine.test.mjs` on 43c5911aff + initial regression cases | AC-A1, A3 negative control | Expected fail, 2/2: `IMP-01-reproduce.log` shows rm EISDIR and “Downloading Lima (1 of 3)” with no pin change. |
| IMP-02 | `node --test --test-concurrency=1 "tests/*.test.mjs"` on 9784eb7 | Entire extensions package including AC-A1…A3, contract packing | Pass, 66/66, 0 skipped; `IMP-02-package.log`, tests 1–16 and summary. |
| IMP-03 | `git diff --check 43c5911aff HEAD`, numstat, `node --check` both files, count nonblank/code lines on 9784eb7 | AC-A4, syntax and scope | Pass; `IMP-03-review.log`: “HEAD nonblank 587 effective 500”. |
| IMP-04 | `python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py` on superrepo 860e41a744 + staged evidence | Ticket artifacts | Pass; `IMP-04-ticket.log`: “Licensing is consistent.” and “Repository artifact hygiene check passed.” |
| IMP-05 | `node --test --test-name-pattern="792 REQ-A1: an unreadable" tests/computer-engine.test.mjs` on d46741823d + SR-002 regression cases | AC-A2 negative control | Expected fail: `IMP-05-incomplete.log`, “Missing expected rejection.” on the first no-image lookalike (empty pins). |
| IMP-06 | `node --test tests/computer-engine.test.mjs` on b6c7c1d | AC-A1…A4 engine and packing | Pass 29/29, 0 skipped; `IMP-06-engine.log` tests 5 and 13 clear missing and genuine stamps. |
| IMP-07 | `git diff --check d46741823d HEAD`, numstat, `node --check` both files, count lines and inspect ac4ed3d writer on b6c7c1d | AC-A4 | Pass; `IMP-07-review.log`: “HEAD nonblank 586 effective 500”. |
| IMP-08 | Same command as IMP-05 on 5b097d9 after test expansion; node --check test and git diff --check clean | AC-A1/A2, Linux SR-014 A1 | Pass, 21 named cases + parent, 0 skipped; `IMP-08-record.log` lines “ok 11 - empty pins” through “ok 16 - extra pin” cover all six. |
| IMP-09 | Same two scripts as IMP-04 on superrepo c07e30eed5 + staged evidence | Ticket paths | Pass; `IMP-09-ticket.log`: “Repository artifact hygiene check passed.” |
| IMP-10 | `node --test --test-name-pattern=AC-A5 tests/computer-engine.test.mjs`, 331725ecd9 + test | REQ-A3 negative control | Expected failure in `IMP-10-no-param.log`: regex for internal_netplanOptional not matched. |
| IMP-11 | Same command, 8b1482d, TEST_LIMACTL set to verified Lima 2.3.1 | AC-A5 config | Pass; `IMP-11-validate.log`: “limactl validate vm.yaml passed” and “limactl validate lima.yaml passed”. No boot. |
| IMP-12 | `node --test --test-name-pattern="^(?!.*AC-A5)" tests/computer-engine.test.mjs` with TEST_LIMACTL on 8b1482d | Engine regression including mounts and restarts | Pass; `IMP-12-engine.log` 51/51 (30 top-level, 21 nested). Despite the intended exclusion the runner reported AC-A5 again; count it once. |
| IMP-13 | git diff --check/numstat 331725ecd9 HEAD, node --check both files, size and upstream template check at 8b1482d | AC-A4, A5 | Pass; `IMP-13-netplan-review.log`: corrected “HEAD nonblank 586 effective 500”, template lines 90–94 and scratch cleanup. |
| IMP-14 | Same scripts as IMP-04, superrepo cee2b8e387 with staged logs | Ticket paths | Pass; `IMP-14-ticket.log`: “Repository artifact hygiene check passed.” |

IR-003 rerun by impact: no merge; 5b097d9 → 331725ecd9 README only, then vmYaml and its test. Engine tests drive setup, update and start; IMP-11/12 supersede the engine results. Reuse 37 untouched tests from IMP-02. Real VM proof is not covered by the scripted hooks or the validator.

IR-002 rerun by impact: no base merge; 9784eb7 → d46741823d was README only. From there the reader and its engine tests changed. IMP-06 replaced the engine portion of IMP-02; the other 37 package tests stand on 9784eb7 (no other suite references the engine). Only the refusal test changed from b6c7c1d to 5b097d9; IMP-08 replaces test 14, not an additional whole-suite run. Linux's record-probe.mjs was used as a case list, not executed. The packed recovery check is for API/E2E to assess against the changed reader.

Round 1: IMP-02 and IMP-04 commands exited 0; the shell cleanup initially returned 1 because rmdir found fixture/cache files. Inspected and removed both temporary homes and verified absence. No base merge this round.

Not run: superrepo web/server typechecks, guards and module cycles (ticket records only, no installed workspace dependencies; this independently merged extensions repository uses Node built-ins and no TypeScript/build). No live system or API/E2E sign-off here. Frontend rendered-result check: Not Applicable — package error text tested at its source, no UI change.

## Downstream coverage and delivery

API/E2E: AC-A5 needs **one test-owned real Mac run**: fresh install, then an in-place Docker Engine change that boots the kept machine. Record both boot durations against LIMITS.boot (180 s), and inspect each serial log for failed systemd-networkd-wait-online. Follow 808 evidence-decision-dec-040.md: isolated HOME and VM, checked test downloads, no user app/data/Docker, one heavy run at a time, load ≤20 at start, exact cleanup. The implementation check saw 80.69 (IMP-13); no VM started. Follow the evidence decision route if unsafe. No delivery until this proof is assessed.

Delivery: own extensions main integration before Linux rebase and 801; return the remote hash. Keep Part B open. No catalog, publication or release.
