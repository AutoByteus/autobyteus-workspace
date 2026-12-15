# autobyteus-27 · SR-041 · DEC-041: AC-006 and QR-003 after delivery DR-002

- **Trigger:** /delivery_engineer DR-002 **Blocked** (W 6680eea586; base origin/personal 81bc988980 merged as 65525fdc41; API-REV-003 stands, CRR-010 Pass). Item 2: AC-006 and QR-003 are partial and no DEC row covers them.
- **Classification:** Evidence Decision. Decided by the Solution Designer within the founder's direction (low and bounded risk; no credentials, host change or release). Requirements and design are unchanged. Still open with the founder: DEC-040 (QR-001) and the merge authorization.

## AC-006 · accept the unverified risk, bounded

- **Proven:**
  - The refusal logic (which need, which step, which retry text, before any download or required boot, no emulation) is covered by the scripted host matrix in E's tests and by CEL-01's seven refusals on a built node, with no host calls (API-04).
  - The UC-006 codes without an engine or in a container are covered too.
  - The real host probe's success paths ran in every real Install and start on this host (API-11c/d/k/l, API-08, API-14d).
- **Not run:** the real probe's negative outcomes on a real host. The probe is `realHost` (computer-engine/server/index.mjs:120–135):
  - opening `/dev/kvm` (`ENOENT` → absent, any other error → denied);
  - `fs.access(X_OK)` over TOOL_PATH (missing program);
  - an unreadable `qemu --version`, which counts as ok by design, and Lima then reports at boot.
- **Why the risk is low:** each probe is one direct call whose failure mapping is the documented errno, and the scripted tests check everything built on those results. If a mapping were wrong, the refusal would name the wrong one of two KVM steps, not miss the problem. The check runs before any download or boot.
- **Untested scope:** the four negative probe outcomes on a real Linux host.
- **Option not taken:** a bubblewrap sandbox run (no /dev/kvm, empty TOOL_PATH). It is safe and possible here, but would add a test round for a narrow gain.

## QR-003 · other evidence: the measured parts, added up

- **Measured:** Install to a ready engine with the downloads cached took 86.7 s (API-08c) and 87.7 s (API-11l) on this HDD host.
- **Downloads for the current pins:** Docker 29.10.2 at 78,853,339 B, Lima 2.3.1 at 39,281,750 B, and the Ubuntu 26.04 image at 845,607,424 B. That is 963,742,513 B in total (ab27/downloads).
- **Sum:** with the download counted fully on top of the cached install, the 300 s limit holds whenever the download takes ≤ 213 s. That needs a sustained 4.5 MB/s, about **36 Mbit/s or faster**. On a slower connection the first Install takes longer than 5 minutes. Computer images are extra, as the requirement says.
- **Reading of "a normal connection":** about 36 Mbit/s or more. The requirement does not define the term, and the 770 reference measurement (P-1, 89 s of download on the Mac) is of the same order. This is an interpretation, not a narrowed requirement.
- **Unproven:** a real first Install over a real internet connection, timed end to end.

## Records

requirements-doc DEC-041; solution-revision-record SR-041. API/E2E's report keeps its measured rows; DEC-041 is the acceptance delivery asked for.
