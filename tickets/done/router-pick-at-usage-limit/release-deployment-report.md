# Delivery and Beta rollout — autobyteus-771

DR-001, Large / High, independent review. [Handoff](handoff-summary.md) and [docs sync](docs-sync-report.md) updated. Guide: RELEASE.md on origin/personal, last changed a7ebaa88b0. Finalization target origin/personal. No project rule change.

## Initial delivery integration refresh

- Bootstrap a3492e07f0 → 940936fd26 → 9498dbb4fc (implementation handoff). CRR-029 followed 2f0f3f736f (validation fixes including fb78d01af3), evidence 8b3282adc3. Local checkpoint 89cc044395 protected all 11 outstanding record paths. Only the routing contract changed outside tickets after validation.
- Fetched 7fa69d388f, 137 commits ahead of the common base; merged into codex/router-pick-at-usage-limit as 7d092ca6bc. Both parents confirmed; no conflicts or manual product decisions. Delivery changes followed refresh. Rechecked before archive: still current.
- Reproduce sets with `git diff --name-only 9498dbb4fc 89cc044395 -- . ':!tickets'` (own: 280) and `git diff --name-only 89cc044395 7d092ca6bc -- . ':!tickets'` (incoming: 89). Both: server module model_routing.md (kept launch reason ownership) and phone/mobile-shell-probe.mjs (independent case registrations).
- Exact commands, selected output and exit statuses: [integrated.log](evidence/delivery/integrated.log). Node 22.23.1 macOS, isolated allowlist, one heavy job at a time; load 30.05 before mobile build and 37.92 before probe; capped concurrency, no devices.
  1. Both type gates passed (no production errors, test baselines 848 server and 85 web); codegen current, contract dist matched, catalog 3654/65, licensing and hygiene passed. Strict module cycles origin/personal target/base 7fa69d388f vs 7d092ca6bc: zero new reciprocal pairs. Retain the six IMP-37 dispositions: server file group 403→415 joins via typed switch, notice, proposal and tool dependencies without a reverse owner dependency; depths 1/2/3 stay at 77/243/276, same composition and ports. Web depths 2/3 grow by the delegationCard service (95→96, 109→110); one client adapter instead of Apollo in the card.
  2. Shared probe and incoming mobile shell: rebuilt server via codegen check and production mobile bundle. MSP-771-1 passed in Chrome; [receipt](evidence/delivery/peer.json) shows no overflow, Low on both, High on first and only peer launch after edit, no browser errors, cleanup complete.
  3. Launch reason extraction and type-only boundaries: 36/36 usability, resolver and late host checks. No change to decision logic.
  4. Incoming GraphQL freshness check against this schema: 1/1 including stale negative control. No incoming voice/bridge test drives a proposal; new dictation case has separate setup and action.
  5. No changed dependencies, shared test setup, migrations or configuration requiring broader reruns. Web package version only. The other evidence stands on its recorded commits.
  6. Mobile case ID checks 5/5; no shared migration or other extended lists.

## Verification

**Sufficient.** Verified all eight use cases against the [API-REV-011 proof](api-e2e-execution-coverage-report.md) and the evidence files below (under evidence/), not just the totals. Final broader confidence 95.7% (repository 92.1%, broader categories all at least 95%). Independent architecture ARCH-REV-022, source CRR-028 and test CRR-029 passed. No user check, waiver or unproven critical acceptance criterion.

| Scope | Evidence opened and finding |
|---|---|
| UC-001/002 | API-03R11-roots.log: all six delegated root cases, UL-20 edited choice not accepted, UL-24 old replay. API-07R8-clients.log and proposal-asking/time-limit screenshots: history while asking then router reason and settings. API-07R11-notice.log sw173 and phone screenshot: separate handover marker and structured notice, original input replayed on both. IMP-40/41 component and locale logs pass after correction. API-09R11-desktop.log and picker screenshot: packaged picker, one input and accepted switch. |
| Learning and settings | API-00R11-read, IMP-65, API-03R11-native and API-04R11-final logs: installed skills match, native correction and acceptance, Sonnet 5.5 standalone and queued Team cold miss → search → save before full and focused lists → proposal. Skill call first in qs19, no explicit load in ls19. API-04R11-study: three fresh teaching/reading trials, each saved and explained a lesson. DEC-033/035 require behaviour on this model, not visible skill invocation or universal model reliability. |
| Windows and cancellation | API-07-settings.log u71: 600000 then 1200000 ms for new requests. API-07-studio.log u72–75: delayed and expired queue, restart repair and capped app wait; use corrected runs, not failed setup assertions. API-03R10-queue.log UL-27/28/29/32: continue, disable, replace, stop. |
| UC-003/005 | API-03-manual, API-07-studio u74, API-03R11-roots and continuation logs: off and non-limit fallback, no extra request, stopped Team/Org recovery, one winner, invalid settings refusal and correction, no model (12 continuation cases). |
| UC-004 | API-01-local, API-07-settings, API-01R10-restore, API-03R7-discovery and API-08R11-schema: same-node defaults/inheritance, router start, retry, crash recovery and actual MCP settings shape. |
| UC-006 | API-05R11-apps: 10/10 host cases. API-03R11-roots UL-30: low effort retained on continuation. API-07-studio: interim result at 60450 ms while main card asking. |
| UC-007/008 | API-02R7/R8/R10 peers: paired loopback, explicit choice with omitted agents, transport bounds, stale report correction, Start race, restart and deletion. API-07R7-clients and peer phone screenshot: card, edit, one launch. Rechecked after integration above. |
| Build | API-08R11-build/gates, IMP-66: frozen unsigned arm64 build, Prisma, terminal spawn, guards and type gates; later template changes rebuilt and checked on isolated servers. |

Scripted CLI failures and local model fixtures reproduce limits without draining real subscriptions. Live learning remains probabilistic. Phone layout was tested in a browser, not a device. External relay long idle not exercised. FU-002: app SDK lacks live progress and reason; reopen after the 60 s cap for a later answer. FU-004: thrown peer Start may still show starting until restart. FU-001 and FU-003 folded into delivery. No claim about signing or other runners from local tests.

## Release decision and transition

DEC-036: founder requested release, Solution Designer chose the next 1.5.18 Beta. Archive to tickets/done/router-pick-at-usage-limit before finalization. [Release notes](release-notes.md) prepared; no mandatory user action. Routing requires a configured router, stored off stays off, automatic approval starts off. To continue switching automatically enable Auto-approve. No migration, discard or rebuild of user data; additive proposal, pending start and switch fields, restart/legacy evidence above. Built-in router template and skills refresh at startup. No hosted deployment. Rollback: stop rollout on incorrect launches or lost state; never move a tag. Revert the merge if needed and release forward; Docker can pin a previous version.
