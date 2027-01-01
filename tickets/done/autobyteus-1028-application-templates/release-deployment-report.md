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

Sufficient. Reviewed route, Large / High: requirements SR-007 approved (SR-009 adds release only), design SR-008, ARCH-REV-003 Pass, IR-002, CRR-002 Pass (10/10), API-REV-001, CRR-003 Pass. The execution report's equal-weight confidence rose from 82% to 96.9% (lowest dimension 96%, target 95%) after broader validation. The deciding evidence was the actual terminal, isolated desktop and fresh standalone sessions, not the score. No accepted-unverified DEC, gap or user check. Cases below refer to the numbered files in `evidence/` and the execution report's Cases table.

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

## Release decision and finalization

**Beta and SDK only**, requested by the user in SR-009 (DEC-007, REQ-015).
That replaced the original no-release decision during branch verification.
No stable release. Replacing `basic` with explicit templates and dropping
`--studio-url` require a new minor release at 0.x. AC-024–026 were added as
delivery gates, with no change to the reviewed product or original criteria.

- Archived after verifying the product: `tickets/done/autobyteus-1028-application-templates/`.
  Docs updated; see `docs-sync-report.md`. Preserved `follow-ups.md` (including FU-007).
- Pushed ticket `9147b96a56` after Secret Gate (31 commits), then `2fa6f1f712`
  (32 commits; only seven ticket documents changed for SR-009). No build outputs.
  SDK branch run 53126870370 and Desktop build-only 53126871210 passed on
  `9147b96a56`. Same product and release inputs on the final tip.
- Fetched base remained `3892730627` through the merge. In the ticket checkout
  on `finalize/autobyteus-1028-application-templates`, merged `--no-ff` to
  `f72e9d02e3`; verified second parent and identical tree, Secret Gate (33),
  licensing and hygiene; fetched again, pushed to `origin/personal`. Its SDK
  verify 53129994559 passed. No further integration needed before release.
- Evidence: `evidence/DEL-02-pretag.txt` through `DEL-06-public-install.txt`.
  Run IDs resolve under https://github.com/AutoByteus/autobyteus-workspace/actions/runs/.

## AC-024 — AutoByteus beta: Proven

On `f72e9d02e3`: licensing and hygiene passed. Secret Gate passed on
`v1.5.24-beta.3..HEAD` (64 commits; 65 including release). Both catalog keys
matched upstream; both JSON/signature pairs present; voice-input present;
frozen install, server build including prebuild, and listing probe passed
(verified, two entries). Release smoke under a clean environment, exit 0:

```text
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.31)  PASS
grok        brand-new team member (2.0.31)                PASS
grok        different same-named skill (2.0.31)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.122)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.31)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    f72e9d02e3af109c75b427d9de831b282a3407ce
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 102s, antigravity 18s, autobyteus 7s, grok-versions 422s
result    PASS
```

Complete Grok plan/reset checks with headroom within limit before both
signed-in checks, unchanged on-demand usage afterwards. Separate signed-in
2.0.31 check exit 0: one selected test passed; one GROK_RELEASE_TURN,
instruction marker present, one successful list_available_agents, turn
completed and recorded tokens equal to the turn total. No waiver.

- `bash scripts/desktop-release.sh beta --branch finalize/autobyteus-1028-application-templates --no-push`
  initially stopped before changes: “Verify the official origin fetch/push
  destinations.” Local SSH alias, not a product defect. Used the canonical
  official GitHub HTTPS URL for both directions via command-scoped Git
  configuration, checked the same target SHA and push access, no persistent
  settings changed. Unmodified readiness gate passed with witness
  `v1.5.24-beta.3` run 53108333996, attempt 1. Migration-order recorder passed;
  only the web version changed. Fetched again, pushed `b774519e19` to personal,
  then its annotated tag [v1.5.24-beta.4](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.24-beta.4).
- **Platform failure, recovered:** Desktop 53131265592 attempt 1, macOS ARM64
  and Intel: “The job was not acquired by Runner of type hosted even after
  multiple attempts.” Both had zero steps; capacity annotation. Partial release
  until `gh run rerun 53131265592 --failed` succeeded on attempt 2, same tag.
  Server Docker 53131265582, Android 53131265693 and iOS 53131265619 all
  succeeded first attempt. TestFlight upload succeeded.
- All 30 assets present and nonempty, including two WSL parts and manifest.
  All four updater files followed all six signed server package files. Docker
  amd64/arm64 version digest matched beta at completion; latest stayed at
  1.5.23. GitHub prerelease, Latest remained v1.5.23. First-parent range since
  beta.3: 1070 had no action section, 1028 supplied `release-notes.md`.
  Added the required pre-1.5.14 update instruction, kept one generated
  changelog link, and verified the edited release body. No other deployment.

## AC-025 — Application SDK 0.12.0: Proven

Only after beta completion: from the pushed beta, `pnpm application-sdk:version 0.12.0`
updated all five versions, both templates and minimum `1.5.24-beta.4`. Added
compatibility row 5/7/7/1 and aligned the README and developer guide.
`release/application-sdk-0.12.0` commit `aefba15a04` passed SDK verify
53137087853. Target still at beta. On `finalize/autobyteus-1028-sdk`,
`--no-ff` merge `1f657c4ee7` had the right parents and identical tree.
Secret Gate passed on the version branch and the merge, licensing and hygiene
passed; fetched and pushed to personal. Verified run 53137784014 there.
The application restarted during that wait; rechecked the completed run and
remote pointers rather than repeating the release. Checked tag/version absence,
npm-publish tag policy and credential presence, and
`pnpm application-sdk:verify --tag application-sdk-v0.12.0` before tagging.

- Annotated `application-sdk-v0.12.0` on `1f657c4ee7`: tag run 53138413095
  verify and publish both passed first attempt. Application contracts, frontend,
  backend, devkit and the first `@autobyteus/create-app` are all npm latest 0.12.0.
  All five registry SHA-512 values matched the workflow's verified tarballs;
  public downloads matched byte for byte and provenance metadata was present.
- From the tagged commit, `pnpm application-sdk:verify-packed --registry`:
  a fresh HOME initially selected unsupported pnpm 12 via Corepack outside
  the checkout. Used the repository pnpm 10.28.2 installed directly in scratch.
  Registry propagation then returned 404 for the new creator tarball despite
  version visibility. Waited for the actual tarball, verified bytes and reran:
  all eight npm and pnpm 10/11/12 × React/Vue paths passed, including type
  failure, build, validation and release. No republish or tag changes.

## AC-026 — Public creator into the published beta: Proven

Matched the released ARM64 zip to latest-mac.yml, verified code signature and
version. Empty directory and fresh HOME, public npm: `npm create @autobyteus/app@latest harbor-notes -- --template react`,
then `npm install`. Confirmed all five versions. Used a separate test HOME
and isolated beta data. The scratch harness initially read top-level rather
than `result` fields (dataRoot error, stop with undefined ID found nothing).
Corrected the reader, verified the existing instance's executable, data root
and socket before installing. `npm run install:app -- --autobyteus-data <isolated-server-data>`
returned “Installed "Harbor Notes" in AutoByteus.” Stopped that instance by ID
(forced shutdown by the harness, both ports released), verified absence and
removed the test login link. No use of the user's running application or data.

## Outcome, limits and recovery

All 26 criteria proven. Repository finalized and both releases complete.
No user acceptance check, waiver, migration or persisted-data transition.
Previously installed projects are not rewritten. If a release issue occurs,
fix forward with a higher version, never move a tag or unpublish; deprecate
an affected npm version if needed. No independent server rollout required.

macOS arm64 for the real terminal and desktop journeys; Windows refusal
simulated, Linux desktop interaction not tested. Host builds are distinct
from interactive tests. Focus via CDP; no live provider outage induced,
no gated real-user MCP server and no claim of a full sweep of unrelated
Vite 8 consumers. See IMP-13 for the reused 3,860 passes.

The primary checkout on personal fast-forwarded from `3892730627` through
`fcd5c4de42` (another ticket advanced personal after these releases' commits);
2,644 local status entries unchanged. The delivery branch also fast-forwarded
for this ticket-only records commit; no overlap with the archive or change to
either release. No remaining release blocker. The terminal receipt records the
records push and final checkout SHA, then removal of the ticket checkout,
merged local branches and private scratch. Remote review branches are retained.
