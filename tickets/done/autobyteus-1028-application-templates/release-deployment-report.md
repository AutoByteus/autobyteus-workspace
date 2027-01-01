# Delivery — autobyteus-1028 application templates

DR-001, Large / High, reviewed. See `handoff-summary.md` and
`delivery-revision-record.md`. Guide: `RELEASE.md` on `origin/personal`
`3892730627` plus the ticket's five-package section. No process deviation.

## Initial integration and rerun plan

`handoff.md` records `codex/autobyteus-1028-application-templates` from
`e2b11d6e4c`. Validated source at `6a9cb11191`; CRR-003 tip `76872c0a0f`.
Both document owners confirmed their three pending records, checkpointed
unchanged at `dc4336c39e`. Merged 64 incoming commits through `3892730627`
into the ticket at `92a7b14c40`. Confirmed second parent. Before publication,
replaced the local-machine author and committer addresses in 21 unpublished
commits with the originating roles at localhost. Compared all 30 commit trees
including the merge: identical. IDs here and in the ticket's text evidence
are the corresponding public-history IDs, including for checks run just
before the metadata rewrite.

1. Cheap gates: both typechecks (0 production errors; server tests 711 and web
   84, exact baselines), contract dist, catalog, licensing, artifact hygiene and
   strict module cycles passed. No changed GraphQL operations or generated client.
   Cycles target/base `3892730627` vs `92a7b14c40`: no new pair. Accept all
   13 review items: React/Vue plus creator replace basic (+3/−1 scopes),
   each template imports both SDKs and its CSS, creator imports devkit
   (+5/−2 package edges, +2 assets).
2. No manual resolution. Catalog changes combined cleanly; the other common
   file, `build-studio-server.ts`, took an unrelated comment on notice order.
3. Rebuilt server and integration inputs. Checked application setup, reload,
   local install and access against the integrated composition. Rechecked
   conversation order because incoming notice behavior changed the replay
   fixture and runtime.
4. Incoming tests on changed Vite 8 runners: 25 server and 2 core test files
   plus the five server boundary files above. Nuxt remains on Vite 7 and
   the new chat hint doesn't use the Applications page. Unreached evidence,
   including the real writing-agent sessions, still holds. Exact commands
   and selected results: `evidence/DEL-01-integration.txt`.

## Verification from evidence

Sufficient. Reviewed route, Large / High: requirements SR-007 approved, design SR-008, ARCH-REV-003 Pass, IR-002, CRR-002 Pass (10/10), API-REV-001, CRR-003 Pass. The execution report's equal-weight confidence rose from 82% to 96.9% (lowest dimension 96%, target 95%) after broader validation. The deciding evidence was the actual terminal, isolated desktop and fresh standalone sessions, not the score. No accepted-unverified DEC, gap or user check. Cases below refer to the numbered files in `evidence/` and the execution report's Cases table.

| AC | Files checked | Observation | Judgment |
|---|---|---|---|
| 001, 013, 014 | API-01, IMP-02, 05, 06 | React and Vue reached release with npm and pnpm 10/11/12; five dry runs. Version, wrong-range and parity tests passed. | Proven |
| 002, 010, 021 | IMP-02, API-05, API-06-terminal | Refusals write nothing; cancellation, No and failed installs covered. Noninteractive creation prints install steps. Actual npm/React and pnpm/Vue questions, Yes, lockfiles and exit 0. Conflicting builder and missing tools/config rejected. | Proven |
| 003–005, 011, 016 | API-06-terminal and live, API-07, API-08, IMP-04 | Followed instructions from packed projects. On desktop both briefs shortened (1563→161, 1576→157); independent chats and approvals retained after reopening and deleting the second. Both standalone projects also survived process restart. | Proven |
| 006, 012 | IMP-08, API-09, API-07 | Injected launch refusal preserved topic and left zero rows. No Codex sign-in named the writer slot; switching to Antigravity/Gemini yielded a draft. | Proven |
| 007 | API-07-react-740.png, API-07-vue-1340.png and API-07-standalone | Approved paragraph visible above chat at 740 (bottom 296 vs chat top 357) and beside chat at 1340 (right 800 vs chat left 939), both frameworks. | Proven |
| 008, 009 | IMP-02, 05, API-07 | Type error blocks build; live TS2322 then zero, config rebuild, real Vite syntax error followed by repaired page in both watchers. | Proven |
| 015 | IMP-03 case 36, IMP-13, API-03 | Unchanged plain 0.2.0 starter builds and validates, three samples pass and validate. Separate baseline fix for obsolete vault CLI test in `55b58ef5a7`; 4/4 including local secret with shared keys selected. | Proven |
| 017, 020, 023 | API-08-repair and repaired.png, API-04, IMP-01, 02 | Spring and Edited title, one card; Summer remained on failed build, Winter after repair and SIGINT. Wrong tool recovered via install, Reload and watch; saved approved body retained. Removed URL rejected. | Proven |
| 018 | API-05, 08, 10, IMP-01, 02 | Absent and older AutoByteus exit 1 with advice; first and later JSON failures, invalid tool and TS2322 diagnostic. Starting and Windows branches tested, Windows simulated. | Proven |
| 019, 022 | API-06-terminal, IMP-01, 12, API-04 | Absolute folder only, socket 0600 under 0700, access-code and VPN intact; owner list unchanged. Actual renderer focus changed matching cards 0→1 with only two installed reads; retained cards on failure and successful retry covered. | Proven |

Limits: macOS arm64; local registry stands in for public distribution. Focus via CDP, not a physical OS switch. No live outage induced, no gated real-user MCP server. Not a complete sweep of unrelated Vite 8 consumers (IMP-13 records 3,860 reused passes, not additional ones). No claim of native Windows terminal installation, Linux desktop interaction, production signing, npm authorization or provenance. No migration or package-format change; application data stays in place.

## Decision, documentation and rollback

**No release** (approved requirements, Document Status, and guide default).
No ticket version bump, tag, publication, deployment, data transition or
rollout. AutoByteus must first ship the new contract, then the SDK release
owner can version and publish all five together. The test tarball version
0.11.0 is not a public release of these changes. Before a release, revert
the target merge with mainline parent 1 if necessary; after publishing, fix
forward without moving tags. `docs-sync-report.md` records the durable
updates and FU-007. `release-notes.md` prepared for future use, not published.

## Finalization checkpoint

Verified before archive. Destination `tickets/done/autobyteus-1028-application-templates`.
Target `origin/personal` via separate finalize branch and `--no-ff`.
Branch checks, target push, checkout update and cleanup remain gates until
the final records and receipt confirm them.
