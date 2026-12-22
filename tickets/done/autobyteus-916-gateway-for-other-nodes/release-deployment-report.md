# Delivery / Release / Deployment Report: autobyteus-916

## Release / Publication / Deployment Scope

Finalize the ticket into `origin/personal`, then release a new beta (REQ-007, AC-007).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal` @ `47e03d9139`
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

Pending.

## Repository Finalization

- Bootstrap context source: `solution-handoff.md` (target `origin/personal`)
- Ticket branch: `codex/autobyteus-916-gateway-for-other-nodes`
- Repository finalization status: pending at the time of this commit; the Finalization Record follows below

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration` (an MCP server address is free text; the certificate is made when missing and never replaced)
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut the next beta. An address saved with `#cert-sha256=` stops working on an older version (it refuses the node's certificate); other MCP server entries are unaffected.
