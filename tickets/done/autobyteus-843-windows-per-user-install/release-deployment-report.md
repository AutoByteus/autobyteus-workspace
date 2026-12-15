# Delivery and beta report — autobyteus-843 · DR-001

## Scope and authority

Small / High, reviewed; round 1 only. [Handoff](handoff-summary.md),
[revision record](delivery-revision-record.md), [docs sync](docs-sync-report.md),
[notes](release-notes.md). Root RELEASE.md at ed51757be7 (last edit
e66d99f7f4); no release-guide deviations or proposed changes. Target
origin/personal, ticket codex/autobyteus-843-windows-per-user-install per
requirements. No hosted deployment, data migration or automatic scope move.
Rollback: revert on personal and release forward; never move a tag.

## Integration, 2026-12-15

Verified package: CRR-001 / CRR-003, e280546976, API-REV-001 aa8c382e1a,
CRR-004 227002c08d. Checkpoint dec0fd3e24 preserved two architecture
records and FU-843-03. Merged ed51757be7 into the ticket at 07472eb516
before delivery edits. Compared git diff --name-only 940936fd26 dec0fd3e24
with dec0fd3e24..07472eb516: **no common paths or conflicts**. Ticket:
Windows packaging and remote-access discovery. Incoming: ETag tests,
application conversation switching, contracts and SDK, app version,
test-vault support and records.

1. Cheap gates on the integrated commit (Node 22.23.1): pnpm install
   --frozen-lockfile --offline, pnpm -C autobyteus-server-ts prebuild,
   pnpm -C autobyteus-web exec nuxt prepare, pnpm -C autobyteus-server-ts
   typecheck and pnpm -C autobyteus-web typecheck passed (production 0;
   test baselines 848/275 and 85/35 respectively). Nuxt's duplicate store
   import warnings did not affect the checks. pnpm check:contract-dist
   passed all three; no GraphQL operation/generated delta. pnpm
   check:test-catalog: 3626 files / 65 groups. pnpm check:module-cycles
   integrated strict, target and base ed51757be7, HEAD 07472eb516: no
   new pairs, no warnings. python3 scripts/check_licensing.py and python3
   scripts/check_repository_artifact_hygiene.py passed.
2. No manual resolution or intersecting files to retest.
3. Application routes and test-vault changes reach the previous node-access
   group; server composition reaches phone routes. The checks below passed
   under env -i, scratch HOME and TMPDIR, one worker (104 unit, 39 E2E).
4. No incoming test directly references the changed classifier, service
   or NSIS hooks. No lockfile, shared setup, Prisma or relevant dependency
   change. Contract additions affect application chat, not network facts.
   Version only in web package.json. Reuse the rest of API-REV-001, including
   the branch builds, IMP-04 web guards and IMP-11 group results; not
   counting the known failed native-input-history import (FU-843-04, 827).

```bash
pnpm -C autobyteus-server-ts exec vitest run tests/unit/node-access/node-route-permissions.test.ts tests/unit/secret-management/node-access/{live-test-secret,local-environment-source-reader,provider-credential-catalog}.test.ts tests/unit/remote-access/{network-interface-classifier,node-network-service}.test.ts --no-watch --maxWorkers=1
pnpm -C autobyteus-server-ts exec vitest run tests/e2e/node-access/node-access-model.e2e.test.ts tests/e2e/remote-access --no-watch --maxWorkers=1
```

## Verification: sufficient

Reviewed the [proof and case index](api-e2e-execution-coverage-report.md)
and the underlying files below (API-843- prefixes in evidence/). 95% final,
90% minimum category. The repository-only checks could not show Windows
dialog order or actual network facts. No repeat check by the user required.

| AC | Files inspected | Result |
| --- | --- | --- |
| 1 | 03 manifests, 08 log and folder screenshot | Proven: asInvoker, folder first, no consent observed, HKCU only. |
| 2 | 08 refusals and screenshot, 11 nested-folder | Proven: two protected paths refused, Next restored, no probe residue, writable D: retry and nested install succeeded. |
| 3 | 09 per-user update | Proven: same folder, different payload, no consent or wizard observed, six non-elevated processes and health 200. |
| 4 | 04b, both 06 logs and image | Proven: unanswered prompt left old app closed; on acceptance elevated inner run, HKLM retained, payload replaced, settings marker intact and app reopened. |
| 5 | 05 dialog, log and hashes; 07 and 08 logs, 08 app screenshot | Proven: explicit Keep instructions, silent exit 2, prior installation unchanged. After Keep, HKCU install opened existing workspace with distribution and marker intact. |
| 6 | 07, 10 log and dialog, 15 identity | Proven: No focused, no per-user consent, data survived. Remove reused from 792: identical 1496-byte hook. All-users prompt and elevated removal observed separately, not continuous Settings UI. |
| 7 | IMP-04, 02 desktop | Proven: build.ts identical outside NSIS; build-only 49522903039 passed all targets after runner allocation retry. |
| 8 | 13a/b, IMP-14 mutations, 14 and 16 | Proven within DEC-6: 37 unit cases, admission addresses present only in mirrored mode for the hardware adapter; Docker 49518708897 passed; WSL archive parts and joined hash verified, health/network 200 in both children. Only the child seeing the adapter reported Tailscale, local allowance false in both. |

- The test PC auto-updated before the exercise. Released beta.1 and v1.5.17
  have identical installer/updater sources (diff of web build and electron/updater).
  The candidate used matching version metadata (683b513103), with payload
  AF2A49C27BB4FC44 → 35283FB1BF36B582. Updater arguments, not a feed or
  download test. Solution Designer confirmed this equivalence.
- **Testing deviation:** previous API/E2E ran against the founder's active
  PC with his help, contrary to TESTING.md rule 2 and guest isolation.
  12 restore shows original HKLM, payload, data marker, six processes and
  HTTP 200; no byte comparison of caches/logs. Not permission to repeat.
  All six images reviewed for credentials before delivery push.
- **DEC-6:** a deliberately forged /32 and mark in mirrored WSL may pass
  detection. Founder and PM informed. Client authentication still applies.
  Phone connectivity through a real firewall/tailnet is outside AC-8;
  only after release with his permission.

## Release decision

DEC-4: founder via PM, “after that deploy after this ticket is done right
deploy another beta version just in this ticket this ticket should have
the requirement for deploy as well”. Solution Designer confirmed the
pre-tag notice to founder and PM and renewed go. No standing waiver.
Since stable v1.5.17: test fixes, failed app chat model switching (already
in beta.1), SDK 0.5.0, test-vault work and this change. Only 843 supplied
user-action notes since beta.1. Use both Windows lines after publishing.
