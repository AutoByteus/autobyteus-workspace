# Delivery / Release / Deployment Report: autobyteus-916

## Release / Publication / Deployment Scope

Finalize the ticket into `origin/personal`, then release a new beta (REQ-007, AC-007).

The founder widened the release on 2026-12-22: the product beta, a new application SDK, and Lead Radar rebuilt on it ("we need to release an application SDK ... also need to release a lead radar version and also of course the product itself"). The reason is `autobyteus-39` (dictation in an application's chat), already merged into `personal`, which reaches a user only through all three.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal` @ `47e03d9139`; Lead Radar `RELEASE.md` on its `main` @ `e395d8e`
- Deviations from the guide and why: none so far
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md` (written with the finalization and release results)
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `08e2a74b86`
- Latest tracked remote base reference checked: `origin/personal` @ `47e03d9139`
- Base advanced since bootstrap: `Yes` (33 commits: autobyteus-150 dead-code sweep, records of autobyteus-910)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (everything was committed at `b4833ef7e7`)
- Integration method: `Merge`
- Integration result: `Completed`, merge `1879bb1ab8`, no conflict
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

### Rerun plan for the integrated base commits

Merged commit `1879bb1ab8` (`47e03d9139` into `b4833ef7e7`). Validated before it: code `ed661ff131`, head `7810462b96` plus API/E2E's one test. Sets: own 35 files, incoming 37, both 0 (`evidence/delivery/DEL-00-*`).

| Group | What Ran | Result |
| --- | --- | --- |
| 1. Cheap whole-tree checks | `check:test-catalog` (DEL-01), licensing (DEL-02), hygiene (DEL-03), `check:module-cycles` against `47e03d9139` (DEL-04), server typecheck (DEL-05), web typecheck (DEL-06), server build (DEL-07) | All exit 0. Web typecheck: 0 production errors, 85 test-file errors in 35 files (baseline). No GraphQL or contract file changed on either side, so no codegen or contract check |
| 2. Files resolved by hand | None | Not applicable |
| 3. Ticket tests whose code the base changed | `tests/e2e/mcp/mcp-gateway-addresses.e2e.test.ts` under `env -i` (DEL-08): it starts the whole built server. The other ticket tests import no incoming file (`DEL-00-reach.txt`) | 1 passed, 1 skipped (the Linux-only case) |
| 4. Incoming tests that exercise ticket code | None: the ten incoming test files name no gateway, node TLS, node access or MCP client code | Not applicable |

Everything else stands with the commit it passed on.

Module cycles: 0 new reciprocal folder pairs. The 3 review findings are the ones code review accepted (CRR-002, C-5: `node-https` joins the large folder group through a type-only import).

### Second base move: autobyteus-902 landed before the first push

- New base `origin/personal` @ `c5a1c15c5e` (autobyteus-902, switch provider accounts from the phone). Merge `ae8db3c52b` into `3af385c870`, no conflict, no file changed on both sides (`evidence/delivery/DEL-10-incoming-files-second-move.txt`).
- Release position of autobyteus-902: no release of its own (its DEC-004); it "reaches a phone with the next release made for another reason", so this beta carries it. Its release notes ask nothing of users.

| Group | What Ran | Result |
| --- | --- | --- |
| 1. Cheap whole-tree checks | Test catalog (DEL-11), licensing (DEL-12), hygiene (DEL-13), module cycles against `c5a1c15c5e` (DEL-14), server typecheck (DEL-15), web typecheck (DEL-16), server build (DEL-17), `codegen:check` (DEL-18, the generated GraphQL changed on the base) | All exit 0; web typecheck at the baseline; 0 new reciprocal pairs, the same 3 accepted review findings |
| 2. Files resolved by hand | None | Not applicable |
| 3. Ticket tests that exercise an incoming file | `McpGatewayPanel.spec.ts` (the message catalogs changed); the composed-server address test again on the new build (DEL-19, DEL-21) | Passed; DEL-19 1 passed, 1 skipped |
| 4. Incoming tests that reach ticket files | `mobileSettingsCatalog.spec.ts` (loads the catalogs, DEL-21); `agent-runtimes-resolver.test.ts` and `runtime-accounts.test.ts`, whose import chain reaches four changed `autobyteus-ts` files (DEL-20) | 41 server tests and 10 web tests passed |

The phone probes of autobyteus-902 were not rerun: they drive account switching, and this ticket changes no behaviour they exercise (network admission only gained a read-only question).

### Third base move: autobyteus-39 landed before the tag

- New base `origin/personal` @ `a13257553a` (autobyteus-39, dictation in an application's chat). The founder had asked delivery to wait for it so that this release includes it. The finalize branch fast-forwarded to it; nothing of this ticket changed.
- `autobyteus-39` was verified by its own delivery on a tree that already held this ticket's merge `6303ae9239`, so its results are reused. Run again here only for the tag: frozen install, server `prebuild`, licensing, hygiene, secrets `v1.5.20-beta.10..HEAD`, the two catalog keys, the applications listing check and the release smoke.
- Release position: `autobyteus-39` authorized no release of its own; the founder's instruction above covers it. Its FU-010 asks that the microphone be tried in the packaged app and on a real phone with a real microphone before it ships. **That was not done**; the founder was told that this release makes the microphone reach users.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases (95%), the files below opened by delivery, and the rerun above

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | E2E-01 log and three pictures; `IMP-10-zh-addresses.png`, `IMP-10-en-list-unavailable.png` | Labelled rows, each with Copy; both copy buttons give the row's address and a placeholder token; Chinese page; with the list failing only this computer's row, no error | `Proven` |
| AC-002 | E2E-02, E2E-03 logs | A Linux node on the local network called the Mac node's tool over https (`ran on MacBookPro (darwin)`); no token or `tools/call` in the capture; 401 without or with a wrong token; 403 with the network withdrawn | `Proven` |
| AC-003 | E2E-07 log | A Docker node called the tool through `host.docker.internal`; 401 without and with a wrong token; token in no log | `Proven` |
| AC-004 | E2E-01 pictures, `IMP-19` text and two pictures | Network not accepted: no local row, the line with its link; allowed in Phone Setup, or listed by the setting also in part: the row, no line | `Proven` |
| AC-005 | E2E-04, E2E-04b logs | Another certificate at the address: `OtherNodeAnsweredError` with the copy-again message; the other computer got 0 bytes after a handshake, and only the 1583-byte ClientHello | `Proven` |
| AC-006 | E2E-05, E2E-08 logs, `IMP-13` | Part on an http address and a short part: refused, 0 packets; no part on the node's certificate: refused; an http entry and a public https server connect as before | `Proven` |
| AC-007 | — | The release, below | Proven by the release |

- More evidence requested: `None`
- User check needed: `No`
- Not checked (not required by a criterion): a second physical computer; a tool call from a second machine over Tailscale; a signed desktop package; Mac Intel, Linux x64, Windows; a Docker node as the gateway
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`
- Decided by: the user (DEC-008, REQ-007): "for this ticket, we need to release a new beta version"

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated by delivery: `autobyteus-server-ts/README.md`, `docs/modules/mcp_server_management.md`, `docs/modules/mcp_gateway.md`

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-916-gateway-for-other-nodes`: `Yes`

## Version / Tag / Release Commit

Tag `v1.5.20-beta.11` on `14ead34eae` (bump commit on `a13257553a`), pushed to `personal` and then as a tag on 2026-12-22.

### Checks before tagging

| Check | Commit | Result |
| --- | --- | --- |
| Licensing, repository hygiene, secrets `v1.5.20-beta.10..HEAD` (136 commits) | `a13257553a` | PASS |
| Built-in keys equal the extensions and listing repositories' keys; applications listing check | `a13257553a` | PASS |
| Signing trust (`check-release-trust.mjs`) | `6303ae9239` | exit 0; witness `v1.5.20-beta.10` |
| Release smoke, 15 rows | `a13257553a` | PASS 15/15: claude haiku, codex gpt-5.6-luna, grok grok-4.7 (2.0.25), Grok 1.x 1.0.116, antigravity, autobyteus (`evidence/delivery/DEL-23-release-smoke.log`) |
| Signed-in Grok 2.x instruction and turn total | `a13257553a` | exit 0, 1 passed, `GROK_RELEASE_TURN` 2.0.25 passed; plan headroom under the limit before and after, on-demand use not increased |

## Repository Finalization

- Bootstrap context source: `solution-handoff.md` (target `origin/personal`)
- Ticket branch: `codex/autobyteus-916-gateway-for-other-nodes`; commit and push result: `14e86757cf`, pushed
- Finalization target: `origin` / `personal`
- Target advanced after verification: `Yes`, three times (above)
- Merge into target: `finalize/autobyteus-916-gateway-for-other-nodes`, `--no-ff`, merge `6303ae9239` (`HEAD^2` = `14e86757cf`, tree equal to the verified branch), secret gate PASS (34 commits), pushed
- Later pushes to `personal`: beta bump `14ead34eae`; application SDK 0.6.0 merge `db3f4fe8cb` (`--no-ff`, second parent `45f539d331`)
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`. Method: project release guides (`autobyteus-workspace` `RELEASE.md`, Lead Radar `RELEASE.md`, the listing repository's `README.md`)

### 1. AutoByteus `v1.5.20-beta.11`

- `bash scripts/desktop-release.sh beta --branch finalize/... --no-push`, then pushed `personal` and the tag.
- Runs: Desktop `51158757133` success; Android `51158757739` success; Server Docker `51158757217` success; iOS App Store Connect `51158757234`: success on attempt 6: 1.5.20 build 421 uploaded to App Store Connect/TestFlight (`UPLOAD SUCCEEDED with no errors`)
- GitHub pre-release with 30 assets; every `latest*.yml` (21:06:24Z) is newer than the server package files (20:23-20:24Z).
- Beta notes: `## What you need to do` above one Full Changelog line. Added before the iOS upload had run, against the guide's order: that upload writes nothing to the GitHub release, and desktop users were already offered the beta

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| `51158757234` attempts 1, 2, 3, "Build And Test iOS App" | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts" (0 steps ran) | `gh run rerun --failed` each time | Attempt 4 got a runner and passed |
| `51158757234` attempts 4, 5, "Archive And Upload To App Store Connect" | `Platform` | The same message, 0 steps ran; GitHub status reported no incident | `gh run rerun --failed` | Attempt 6 success |

### 2. Application SDK 0.6.0 (npm)

- `pnpm application-sdk:version 0.6.0`; minimum AutoByteus `1.5.20-beta.11` (the frontend SDK and contracts gained dictation). No manifest or contract version change.
- Branch dry run `51158993084` success; merged; tag `application-sdk-v0.6.0` on `db3f4fe8cb`; publish run `51170033601` verify and publish success.
- `verify-packed --registry` from the tagged commit exit 0 (pnpm 10, 11, 12); each package's `dist.integrity` equals the run's tarball; `latest` = 0.6.0 (`evidence/delivery/DEL-38-sdk-published.log`).

### 3. Lead Radar 1.4.0

- Repository `AutoByteus/autobyteus-lead-radar`: `main` fast-forwarded `e395d8e` -> `c3ba654`, tag `v1.4.0`, release with the package file and its `.sha256` (sha256 `cfca14339c41a3bbf4e67bd87774b3882a32b1b7307a9a10d23891d64425d51c`, 84318 bytes). Application code unchanged since 1.3.0: the SDK, the version, docs and test code.
- Two tests were out of date against beta.11 (the phone menu, and the removed folder test vault); `/api_e2e_engineer` fixed them and the one-line chat hint check, with no code review of those test commits.
- Fresh-clone checks (`DEL-39`): typecheck, 284 tests passed (42 gated skipped), build, validate, package, secrets, file names, gitleaks, tar members all clean. CI `51174285088` success.
- The 42 gated cases on the release file and the released beta.11 server: real-node 24, deletion 7, browser and phone 10, upgrade from 1.1.0 1, all passed; dictation journey passed (`DEL-40-41`).
- Older AutoByteus: the same code with the SDK packages passed on stable v1.5.19 (real-node, deletion, browser, phone; no microphone) and a no-microphone journey on v1.5.16-beta.9, the listing's minimum (`DEL-34-37`).
- One real search (real Tavily through the test sharing node, Codex): done, 13 leads, 1 company, 5 drafts, key not in the node's output or answers (`DEL-42`).
- Published files downloaded without signing in: checksum OK, byte-identical to the tested file. The checked file is also kept outside Git in `autobyteus-delivery-records/autobyteus-916-2026-12-22/held/`.

### 4. Applications list

- PR [autobyteus-applications#12](https://github.com/AutoByteus/autobyteus-applications/pull/12) (version, URL, SHA-256 only), local tests 16/16 and `check-listing` OK, PR check passed, squash-merged `95860fc`; "Release the listing" run `51175258194` success.
- Public list equals `main`, signature valid with `listing-public-key.pem`: Lead Radar 1.4.0, Proofline 0.3.1 unchanged, `minimumAutoByteus` unchanged.
- From the public list on a throwaway beta.11 node: 1.3.0 installed and used (no microphone), then offered 1.4.0 and updated; the earlier search kept; the chat took dictation and sent it (`DEL-43`, `UPDATE-01`, `UPDATE-02`).

### Not Proven

- The microphone with a real microphone in the packaged app and on a real phone (`autobyteus-39` FU-010). Dictation was tried here with Chromium's fake device and a stand-in transcription.
- Lead Radar with a Claude login or a Nebius key.

## Release Notes Handoff

- `release-notes.md` (this ticket) plus one line added by delivery to the beta's action section: update Lead Radar to 1.4.0 to dictate in its chat. `autobyteus-39`, `autobyteus-902` and `autobyteus-150` have no action section of their own.
- Lead Radar release notes: on the `v1.4.0` release.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration` (an MCP server address is free text; the certificate is made when missing and never replaced)
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut the next beta. An address saved with `#cert-sha256=` stops working on an older version (it refuses the node's certificate); other MCP server entries are unaffected.

## Post-Finalization Cleanup

- Ticket worktree `autobyteus-worktrees/autobyteus-916-gateway-for-other-nodes`: removed and pruned.
- Local branches deleted (all merged): `codex/autobyteus-916-gateway-for-other-nodes`, `finalize/autobyteus-916-gateway-for-other-nodes`, `finalize/application-sdk-0.6.0`, `finalize/application-sdk-0.6.0-merge`.
- Remote branches deleted and absent in `ls-remote`: the workspace ticket and SDK branches; both Lead Radar release branches; the listing branch.
- Temporary release checkouts, app copies, clones and scratch under `/tmp/dlv916`: removed.
- Kept on purpose: the tested Lead Radar 1.4.0 file in `autobyteus-delivery-records/autobyteus-916-2026-12-22/held/`.
- Docker builder `buildx_buildkit_multi-platform-builder0`: left running. It existed before the ticket, is idle, and two clients are still connected.
- The user's checkout of `personal` (`autobyteus-workspace-superrepo`): fast-forwarded to the records on `personal`; its 52 uncommitted entries unchanged.

## Final Status

- Verification complete (from the evidence): `Yes`
- Repository finalization complete: `Yes`
- Release and deployment complete: `Yes` (beta.11 with all four workflows, application SDK 0.6.0, Lead Radar 1.4.0, applications list)
- Safe cleanup complete: `Yes`
- Unresolved blocker: `None`
- Terminal package eligible for return: `Yes`

