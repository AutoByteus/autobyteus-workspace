# Implementation handoff — autobyteus-840 part 2 (840-F3: the desktop waits for its X server) • IR-002

**Implemented and checked on macOS. The WSL archive is not built, so nothing is proven on WSL: AC-4 and the archive half of AC-6 are open.** The Solution Designer's decision: build it once, after part 3 has passed review. Source and tests at `da9cf9ba9d` on `codex/autobyteus-840-windows-follow-ups`, ticket base `960f5cdd2f`. Not pushed.

Part 1's handoff (IR-001, released as v1.5.17-beta.3) is this file at `309b61f9e9`.

## Upstream artifact package

All in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups/tickets/in-progress/autobyteus-840-windows-follow-ups`: `requirements-doc.md` (part 2 Approved), `investigation-notes.md` (P-5…P-7), `design-spec.md` ("Part 2"), `solution-revision-record.md` (SR-002), `handoff-design-part2.md`, `follow-ups.md`, `evidence/FU-792-11-F3-desktop-black.log`. Architecture review of part 2: N/A, not selected.

- Implementation cycle: second round of this ticket. Revision record: [implementation-revision-record.md](implementation-revision-record.md), IR-002. CRR, API-REV, DR for part 2: N/A.
- Solution Designer's note during the round (part 3 in architecture review): keep the wrapper, the `desktop-programs.mjs` change and the X99 removal; keep the `Dockerfile.wsl` and `check-archive.sh` items minimal, as part 3 absorbs them; build the archive once, after part 3.

## Routing classification

- Task size **Small**, architectural risk **Low** (design spec, Part 2): **confirmed**. One new script, the build's command rewrite, one line in the root starter, one line each in the image build and the archive check.
- Lightweight implementation self-review: **Yes** (the whole source diff against the design). No design impact or escalation.
- Next: it travels with part 3 (High: source review, then API/E2E), as `handoff-design-part3.md` plans. Not sent to API/E2E on its own.

## Behavior trace

| UC / AC | Implemented path | Result |
| --- | --- | --- |
| UC-2, REQ-4, AC-4 | `autobyteus-wsl-start --start` removes `/tmp/.X11-unix/X99` and `/tmp/.X99-lock` → `supervisord` → `xfce`, `fcitx`, `disable_screensaver`, `copyq` each run as `wait-for-x-wsl.sh <command>` → `exec` once the socket exists | Unit-tested, and the rewrite checked on the base image's real `base.conf` (IMP-10). **Not run on WSL.** |
| REQ-5, AC-5 | The wrapper `exec`s after 30 s without a server | Tested: a short bound, and the default's 300 checks of 0.1 s |
| REQ-6, AC-6 | No file under `docker/` outside `wsl/` changed; the Docker image's runtime stage copies nothing from `wsl/` | Docker side holds (IMP-13). **WSL archive build and `check-archive.sh` not run.** |

Changes stayed within the requirements' Scope Guardrail: **Yes**.

## Assumptions, risks, design health

- `Dockerfile.wsl` and `check-archive.sh` got one line each rather than none: without the `COPY`, the branch would build an image whose four desktop programs cannot start. Part 3 installs the script at the same path.
- The bound is 300 checks, so slightly over 30 s on a loaded machine.
- A wrapped program keeps the wrapper's pid and start time. To time AC-4, use a child's start time (the panel, as P-5 did), not `startxfce4`'s own.
- Design assessment matched. No compatibility path, no dead code. Nonempty lines: `desktop-programs.mjs` 36, `autobyteus-wsl-start` under 250. Persisted data: **Not Affected** (only the two files of display `:99` under `/tmp` are removed at start).

## Test Impact Plan

Written before any code change (at `c35f87370f`); it did not grow.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `build-release` | The change and its tests are under `autobyteus-server-ts/docker/` (this group's folder); it changes what the WSL archive build writes and checks | 3: four program commands replaced; only `docker/wsl/tests/` assert them |
| `others` | Runs on every ticket | — |
| `desktop-shell` | It proves start and stop of the app's own AutoByteus in WSL. None of the code its tests run changes, so part 1's run stands (not rerun) | — |

Not picked: `computers` (no server or web code changes; none of its tests read the WSL image). Kind 9, startup order, is the server's, not the order of the desktop programs inside the image.

| Name or owner | Tests found (all `*.test.*`, `*.spec.*`, `test_*.py`) |
| --- | --- |
| `desktop-programs.mjs` | `docker/wsl/tests/desktop.test.mjs` |
| `autobyteus-wsl-start` | `docker/wsl/tests/start.test.mjs`; `wslHost.spec.ts` (asserts the path only; unchanged) |
| `check-archive.sh`, `Dockerfile.wsl`, `desktop-wsl.conf` | none |
| `wait-for-x` | none (new) |

| Test path or case | Group | Decision | AC |
| --- | --- | --- | --- |
| `docker/wsl/tests/desktop.test.mjs`: exactly the four X programs get the wrapper; a missing wrapper, or a wrapped `dbus` or `tigervnc`, is rejected | `build-release` | Needs Update | AC-4, AC-6 |
| `docker/wsl/tests/wait-for-x.test.mjs`: socket present, late, never; arguments unchanged | `build-release` | Add | AC-4, AC-5 |
| `docker/wsl/tests/start.test.mjs`: `--start` removes the stale X99 socket and lock before supervisord | `build-release` | Add (other cases Still Valid) | AC-4 |
| `wslHost.spec.ts` | `desktop-shell` | Still Valid | — |

## Checks Run

macOS 26.5.2 arm64, Node 22.23.1, `env -i` with scratch HOME and a physical scratch `TMPDIR` (the starter fixture fails under the default `/var/...` one, a symlink on macOS), one heavy run at a time; load 40–120.

| Check and evidence | Commit | Code exercised | Result and locator |
| --- | --- | --- | --- |
| [IMP-09](evidence/IMP-09-wsl-red.log) | `438785a84f` + new tests | `docker/wsl/` before the change | Expected Fail: the 5 new or updated cases only ("# pass 31", "# fail 5") |
| [IMP-10](evidence/IMP-10-real-base-conf.log) | `438785a84f` + change | `desktop-programs.mjs` on the pinned base image's `base.conf`; `bash -n` of the three scripts | Pass: four `command=` lines change, each keeps its arguments under `shlex.split`; "check (today's file, no waits): exit 1" |
| [IMP-11](evidence/IMP-11-wsl-green.log) | `438785a84f` + change (as `da9cf9ba9d`) | All `docker/wsl/tests/` | Pass, "# pass 39", "# fail 0" |
| [IMP-12](evidence/IMP-12-build-release.log) | `da9cf9ba9d` | The `build-release` group except the Linux installer's Go tests; the `others` files that read the tree (module cycles, test catalog) | Pass: node "# pass 78", scripts "# pass 101", Python "Ran 280 tests" "OK (skipped=4)", starter "# pass 55", server "3 passed", web "74 passed \| 1 skipped (75)", cycles and catalog "# pass 116" |
| [IMP-13](evidence/IMP-13-gates.log) | `da9cf9ba9d` | Catalog, module cycles (`--ticket`), licensing, hygiene, Docker files against the base | Pass: "3589 test files in 65 groups, 718 folder lines; OK", "no new reciprocal folder pair", "Licensing is consistent.", empty Docker diff |

Reused from part 1, since nothing after `ced93e8ea9` changes code they run (IMP-13 lists the eight changed files): `desktop-shell` and the rest of `others` (IMP-02, IMP-04, IMP-06) and both typechecks (IMP-03, IMP-08).

- Base merged this round: **No.**
- **Not run, owed before the merge** (`docker/**` is a build input): the WSL archive build with `check-archive.sh`, and the Server Docker Release's build-only run that TESTING.md asks for any `docker/**` change. Both need Linux with Docker or a pushed branch; this Mac proves neither. Do them once, on parts 2 and 3 together.
- **Not run:** anything on WSL or the founder's PC, supervisor itself, the 13 Linux-installer Go tests (their code is untouched and they need Linux).

## Rendered result

Not Applicable: no web or app screen changes. The visible effect, the desktop drawing soon after a start, is inside WSL and is AC-4's check.

## For API/E2E (with part 3)

- Needs a new archive imported (or part 3's layer update). **AC-4:** mirrored mode, three starts, from the screen server's start to the desktop drawn, under 15 s each (today 134–136 s).
- **AC-5:** `docker/wsl/tests/wait-for-x.test.mjs`; run the WSL tests with `node --test "autobyteus-server-ts/docker/wsl/tests/*.test.mjs"` — `test-catalog:files` names a command that skips them (FU-840-03).
- Founder's PC: nothing installed or changed there without his word.
