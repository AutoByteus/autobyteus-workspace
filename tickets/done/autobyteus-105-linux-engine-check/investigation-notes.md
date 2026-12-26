# Investigation notes: Computer Engine 2.0.0 on Linux (autobyteus-105)

## Meta

- Workspace: worktree `autobyteus-105-linux-engine-check`, branch `investigate/autobyteus-105-linux-engine-check`
- Base: origin/personal at `0398aec419` (the released v1.5.21-beta.16). Finalization target: origin/personal
- Current solution revision: SR-002
- Authorities read (2026-12-26): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `handoff.md`, `TESTING.md` (environments, Linux, rules, evidence)

## Request

The released brief is `tickets/done/autobyteus-961-computer-engine-agent-kit/linux-check-request.md`. One change by the user: what fails is fixed, with the failing output kept first.

## System and versions

| What | Value |
| --- | --- |
| System | Ubuntu 26.04 LTS, kernel 7.0.0-48-generic, x86_64, no container; QEMU 10.2.1 (Debian 1:10.2.1+ds-1ubuntu3.4); KVM usable by the user; 30 GB memory; Node 22.23.2, pnpm 10.28.2 |
| AutoByteus | tag `v1.5.21-beta.16`, `0398aec419d75d649617a7a30542fb0c6fe870fe`, cloned from GitHub and built |
| Computer Engine before | tag `computer-engine-v1.0.0`, commit `79126723dc07a0b046d60f6c78016b5c2664f30b`, contract version 4 |
| Computer Engine after | tag `computer-engine-v2.0.0`, commit `d4108b0b0b5380389692e5c6217a3ca812b9717f`, contract version 10 |

The pinned Linux programs (Lima 2.3.1, Ubuntu 26.04 image, Docker 29.10.2) are the same in both versions (Read).

## Facts

| Fact | Source | Established |
| --- | --- | --- |
| A native agent's tool name that nothing registers is skipped with a log line; the run goes on | `autobyteus-agent-tool-resolver.ts`, "not found in registry. Skipping." | Read |
| 961 decided so: an agent that names the tools has none until the user ticks Computer Engine (UC-010, DEC-003) | 961 `requirements-doc.md` | Read |
| Agent Package Creator as installed here names three computer tools and has no tick; the published version has the tick as well | its `agent-config.json`, installed and on GitHub | Read |
| In the native runtime an extension's tools are not in the model's direct tool list: the model finds them with `search_tools` and calls them with `call_tool` | UPD-05; 961 LIVE-01 | Reproduced |
| A native agent reads `{}` for an empty `list_computers`: empty fields of every tool result are left out | `autobyteus-ts/src/tools/tool-result-json.ts`, UPD-05 | Reproduced |
| With the tick, Agent Package Creator's skill `autobyteus-computers` comes from the engine, although the log also says it could not be resolved (seen on the Mac too) | UPD-05 node log; 961 UPG-04 | Reproduced |

## Results on the released tags

| Case | Result | Evidence (`evidence/`) |
| --- | --- | --- |
| UPD-01 engine 1.0.0 on the new AutoByteus; 2.0.0 is offered; agents have no computer tools until the update | Pass | `UPD-run2-UPD-01.json` |
| UPD-02 the kept computer after the update: same name, image and container, its file, its browser login | Pass | `UPD-run2-UPD-02.json` |
| UPD-03 the tick gives the five tools, the file is read by the computer's name; untick takes them | Pass | `UPD-run2-UPD-03.json` |
| UPD-04 (added) an agent creates, runs in, lists, stops and destroys computers; a stopped kept computer starts again with its file | Pass | `UPD-run2-UPD-04.json` |
| UPD-05 (added) Agent Package Creator, native runtime and scripted Antigravity CLI: without the tick it starts and answers with no computer tools; with it, all five and the skill | Pass in run 4 | `UPD-05-run4.json` |
| `computer-engine-live.e2e.test.ts` on 2.0.0 | 14 of 14 pass (CEL-01 to CEL-13, QR-001) | `CEL-output.txt`, `CEL-*.json` |

### Runs that failed, and why

| Run | What failed | Cause | Change |
| --- | --- | --- | --- |
| 1 (`UPD-run1-failed-test-packing-output.txt`) | All five; engine 1.0.0 was never installed | The test helper `packageFiles` (`helpers/engine-test-node.ts:326`) reads a `skills` folder, which 1.0.0 does not have | An empty `skills` folder in the 1.0.0 clone; the packed files stay the same |
| 2 (`UPD-run2-output.txt`) | UPD-05 only | My added check read only the model's direct tool list | The scripted model searches and calls |
| 3 (`UPD-05-run3-output.txt`) | UPD-05 only | My added check expected an empty list where the model gets `{}` | The assertion |

No run failed because of the product. UPD-01 to UPD-03 are the brief's cases, unchanged. The code of run 2 is `engine-update-case-run2.ts.txt`, the final one `engine-update-case-final.ts.txt`.

### How it ran

- In the evidence, the user name, home folder, second disk, time zone and network IDs are replaced.
- Clones and node under `/var/tmp/l961` (data folder 54 bytes), private TMPDIR on the second disk, umask 022, `env -i`, one virtual machine at a time.
- Run 2 downloaded everything as a user does. Runs 3 and 4 and the CEL suite took the engine's pinned files from a folder, each checked against its SHA-256.
- The scripted Antigravity CLI and a stand-in for LM Studio answered as the model. Not run: a real model on Linux (it passed on the Mac, 961 LIVE-01 and LIVE-02), and a computer with AutoByteus inside.

### Safety and cleanup

- The user's engine (1.0.0), his computers' files and his list: 281 entries, sizes and times identical before and after. His node ran throughout; the two server containers were not restarted.
- After the runs: no process, virtual machine or folder of the test. Both test folders are deleted. Packages that pnpm fetched stay in its shared cache.
