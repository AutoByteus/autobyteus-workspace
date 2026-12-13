# Evidence Decision DEC-040: real-VM validation on this Mac (autobyteus-808)

- Requested by: API/E2E (`api_e2e_engineer_df71eb78e5bb4087b80d61111591f94f`), after CRR-002 Pass, 2026-12-12.
- Decided by: Solution Designer, 2026-12-12, within the founder's direction (his go for real-VM runs on this Mac in this ticket: P-1, P-1b, P-2; the same isolation as 770 DEC-012). The founder is informed; this is not the release gate.
- Criteria: AC-001, AC-003, AC-004, AC-005, AC-006, AC-010, AC-014, AC-015, AC-018 (VM part), AC-019, AC-020, AC-021, AC-023, AC-025, AC-026, AC-027, and CRR-002's items:
  - a real pull with progress;
  - an unknown tag → `COMPUTER_IMAGE_UNKNOWN`;
  - `docker start` vs rebuild;
  - the access-code exchange at `127.0.0.1:<port>`;
  - Delete and Remove taking the entry out of Settings → Nodes.

## Decision: option A, arrange a safe environment, now

Real-VM runs on this Mac, test-owned only.

**Test environment:**
- Test-owned built nodes, with a test HOME under `/private/tmp` (AutoByteus-Shared is made there).
- The real package from a test-signed loopback catalog; the VM in test folders.
- An isolated packaged desktop instance with its own data root (as 770 UI-01), for CR-2 and Open its AutoByteus.
- A test disk image under `/Volumes` (hdiutil).

**Downloads** (into test folders, SHA-checked, deleted at the end):
- upstream pins, including the older Lima 2.3.0 and Docker 29.10.1 for AC-027's test package;
- image pulls inside the VM: the desktop image; the node image built as in 770 from `autobyteus/autobyteus-server:1.5.16-beta.3` with this build's dists; a second tag for AC-026.

None of these is an install on the founder's machine: they live in test folders and go at the end.

**AC-001's `/opt/<t>` (A′):** option 1 now. The `/Volumes` test disk and the test home under `/private/tmp` show folders shared at `/host/r|w/<path>`.
- The case "a folder outside the old roots" on the Mac moves to the final Mac run (release gate): the founder creates `/opt/<t>` with one command then.
- Linux covers `/home` and `/tmp` (AC-012).
- Option 2 is rejected: a test folder inside `/opt/homebrew` touches the founder's Homebrew prefix.

## Conditions

- **Untouched:** the founder's running AutoByteus, its data (`~/.autobyteus`), his home folder, his Docker nodes and Docker Desktop. No real provider key from a file or the environment, and nothing printed (TESTING.md; the test vault only if a check needs a live key, and none of these does).
- **Machine load:** one heavy run at a time. Start a heavy run only when the 1-minute load is at most 20, and wait otherwise; the load was 29–35 at the decision. If the load stays above 20 for long, tell the Solution Designer, who asks the founder; do not exceed it on your own.
- **Rounds:** one committed tree per validation round; evidence in the ticket's `evidence/`.
- **Cleanup:**
  - remove the VM through the product;
  - delete scratch by exact name only, never a glob in /tmp;
  - remove containers and volumes by exact name;
  - check for leftover `limactl` and VM processes;
  - stop every background task before handoff.
- **Release gate:** the final Mac run, on the final package with the founder's word, stays separate (requirements "Release gate").

## Untested scope after this decision

- The Mac `/opt/<t>` case, until the final Mac run.
- Linux: AC-012, the Linux PTM's run.
