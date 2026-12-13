# API/E2E Coverage Investigation — autobyteus-816
## Investigation Meta
- API-REV-001, round 1. Reviewed Medium / High. CRR-001 implementation Pass at 1d1d02fef0; API/E2E first run. No delivery revision. AB branch codex/autobyteus-816-installed-apps-contract-cut, base fea66302fa through source 4e2190f44a. Proofline codex/autobyteus-816-contract-7 c61d41b..546bdc0 (code through 1106f5a). No base refresh here.
- Ticket authorities: requirements-doc.md, investigation-notes.md, solution-revision-record.md SR-004, design-spec.md, design-review-report.md and architecture-review-revision-record.md ARCH-REV-003; implementation-handoff.md and implementation-revision-record.md IR-002; code-review-report.md and code-review-revision-record.md CRR-001. Proofline listing-change.md for delivery.
## Current Requirement And Design Basis
DEC-001..006 and design Words. No compatibility mode. Refused installations are registry facts, not runnable; never launch a refused app. Action offered only to owner on verified matching listing record. Preserve canonical IDs, even LOCAL_PATH with escaped paths (DI-001 decision, FU-003); diagnostic detail owner-only. No founder node, install, settings, credentials or other application data touched.
## Supported Scenarios And Real Usage
- UC-001/002/007/008/010: user upgrades node with two real older listing installs. An updated listing may offer only Lead Radar. Recover in place from Installed and by exact owner mutation, and preserve data on a node without the new UI.
- UC-003..006/012/013: paired phone discovers but cannot open refused apps; owner distinguishes source/damage, remove scopes to the registry install; desktop with phone access gets guidance only. Preserve runnable paths.
- UC-009: isolated Proofline file setup, verified settings/vault, dossier and question. UC-011, publication and live signed list are delivery work.
## Changed Behavior Summary
New unavailable projection, typed contract refusal, GraphQL read and web store, desktop remedies and phone rows. No change to execution, package/update command or grant model. Proofline manifest, SDK versions and CI only.
## Changed Surface And Boundary Classification
GraphQL, package provider, registry and transition, file installer, signed list, authorization, renderer and paired production shell, vaulted setting and worker boundaries require actual nodes. No Electron-specific interaction changed. Package preflight still required for generated GraphQL.
## Project Execution Discovery
AutoByteus AGENTS.md and package guides, TESTING.md (whole suites, coverage by impact, one heavy job, new mobile ID, fresh-start build, isolation, credentials, listing harness), Proofline TESTING.md (Node, stand-ins, fresh CI, key checks). Node 22 macOS arm64; clean env, capped workers and private temporary homes. Keep only named evidence. No live credentials in logs or source.
## Persisted Data Transition Coverage Basis
Not Affected per Data Contract B. Prove a normal existing installation over a contract cut; do not generate fake package identities or run a compatibility reader. Populate through normal beta.6 installs, configure and search. Stop cleanly, snapshot; independent clones for each path. Compare actual app reads, key configuration, stable IDs and storage counts.
## Existing Durable Coverage Inventory
Still valid: IMP-01..20, notably 12/13/15/18/19/20 for typed refusals, privacy, mixed installs, localized card, owner controls, persisted registry, generated types and graphs. Preserve IMP-07 Nuxt file reconciliation caveat. Reuse Proofline IMP-10/16/17 unit, engine and package checks. Baseline listing suites and MSP-781/789 exercise normal installs, not newly refused rows. LR upgrade-from-1.1.0 uses files not the required listing identity; reuse its scripted model and search fixtures, not that result.
## Planned Cases
| ID | Coverage | Procedure |
| --- | --- | --- |
| API-01 | AC-008, ASM-002 | vault status, local evidence decision if no authorized route for live model |
| API-02 | AC-001..007/012 | durable signed listing refusal → owner update + phone restrictions; whole server E2E including listing lifecycle |
| API-03 | AC-005/006/012 | add MSP-816-1 in actual mobile shell; run whole default probe |
| API-04 | build | fresh clone, frozen install and release macOS unsigned steps including metadata, Prisma, terminal |
| API-05 | AC-001/002/003/004/005/009 | fetch verified old releases and engines, beta.6 listing seed and populate, compare snapshots |
| API-06 | AC-001/002/004/005/006/007/012 | new build with old packages, refusal classification and owner real Update, desktop/phone reads and actions |
| API-07 | AC-003 | owner mutation fresh copies on ticket and unchanged beta.9 |
| API-08 | AC-008/009 | Proofline 0.3.0 candidate, file install and listing path on isolated nodes, configured model/keys and dossier + question |
| API-09 | regression | gates for affected tests, cycle ticket on clean source, hygiene/licensing |
## Durable Coverage To Add
API-02 missing refused listing journey on real routes; API-03 missing production mobile refusal and non-launch case. Keep external downloads, full release histories and one-off runner probes in evidence, not CI.
## Durable Coverage To Update
Only stale setup or expectations proved by execution; never weaken assertions.
## Durable Coverage To Remove
None.
## Desktop Application Validation Plan
Desktop renderer via real web frontend with production GraphQL on an isolated node. Build-level macOS preflight, not signing, publication or another OS.
## Live Environment And Fixture Plan
Use throwaway test-signed list under real listing IDs. Only synthetic configuration data for stand-ins, owner mutation through test-owned credential. Test vault status only for eligibility; no environment keys. No credential supplied to any public service from application configuration.
## Not Tested / Infeasible / Deferred
AC-010/011/013 are Delivery; local candidate digest never for publication. No claim to actual listing signature or user checkout.
## Ambiguities Or Reroute Triggers
Ask Solution Designer about unavailable live access. Refusal mismatch, lost data, leaked details, false offers and regressions go to failure-origin review. Keep running safe checks.
## Investigation Decision
Proceed. New durable coverage required, no removal or migration. Reviewed success → proportional test-code review; failure → focused origin review.

## Round 1 amendments
- DEC-007 (afa91c0468): ASM-002 closed false. AC-008 requires stand-in header and model checks, source-code identity against c61d41b, and isolated file setup and chat. Public data/service availability, real credentials and answer quality remain untested. No provider requests with real keys.
- DEC-008, SR-005 (a4440993d1, 4e95fe42c2): add grey state verification to API-03/06; only CSS classes changed. Existing button, failure, offline and data results remain valid. API-06 adds an isolated older FILE and damaged FILE pair: IMP-15 proves downgrade and mixed package, but not the older-file remedy on a real FILE row.
- DEC-009 (22c4697bd8; global founder-rule-machine-load.md): record load, run anyway, one heavy job at a time, no wait loops. Whole server then desktop clone then production mobile and refreshed visual checks. "Phone" means a paired production mobile shell in Chromium at 390 × 844. No personal device.
- Individual evidence from IMP-12/15/19 includes owner data protection, non-owner viewing, file/folder actions, mixed Remove, built-ins and existing application behavior. IMP-10/16/17 in the Proofline repo cover the same candidate source and isolated release checks. No independent publication or re-release.
- CRR-002 approved IR-003 as a targeted delta (1ec804085f, web only through 7a0ec4479d). Cumulative Medium / High unchanged. Reuse IMP-21/22/23 for component and rendered contrast and unchanged guards. Add phone styles and real packages to the app-specific visual checks, and capture the answer itself in frame (the first screenshot showed the top of the dossier). No reason to repeat API-05 seed or API-07.
- SR-006/DEC-010: the INVALID guidance now says “Its files have a problem.”; on a phone “See why in AutoByteus on your computer.” Refresh API-06 and add MSP-816-2 to API-03. No change to signed-list, update/data or model proof.
