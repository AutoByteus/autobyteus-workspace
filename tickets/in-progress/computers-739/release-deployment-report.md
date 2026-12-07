# Delivery / Release / Deployment Report: Computers (autobyteus-739)

`task_size`: Large. `architectural_risk`: High. Route: reviewed (architecture, source, API/E2E, test-code).

## Status: Blocked (DR-001)

1. **Merge conflicts** with the latest `origin/personal`. To `/implementation_engineer` (`Local Fix`).
2. **DEC-008 release gate** (design Change Sequence step 11): the merge into `personal` waits for the founder's word
   to publish browser-docker 1.5.0. Asked through the Solution Designer.

No delivery docs, release notes or handoff summary were written: the integrated state does not exist yet. Nothing was
pushed, tagged or published.

## Project Release Guide

- `RELEASE.md` at the repository root (`origin/personal` `3100da2628`).
- Deviations: None. Proposed guide fixes: None.

## Initial Delivery Integration Refresh

- Bootstrap base: `origin/personal` `7bba46634d`.
- Latest base checked: `origin/personal` `3100da2628` (13 commits: autobyteus-756 stable v1.5.15 and autobyteus-736
  "Your VPN"). The merge condition "after the stable v1.5.15 tag" is met: `v1.5.15` is on `origin` at `9ab48cc582`.
- Local checkpoint commit: Completed, `5414008a8a` (the Solution Designer's DEC-012 edits).
- Integration method: Merge. Result: **Blocked** (trial merge with `git merge-tree`; the ticket branch is untouched):
  - `autobyteus-server-ts/src/remote-collaboration/pairing/peer-pairing.ts`: the new peer record line. The ticket has
    `computer: input.computer ?? false`; the base has
    `provider: on?.provider ?? await this.routedProviderFor(address)` with `sandbox: input.sandbox ?? false`.
    Both sides are needed: the base's `provider` expression with the ticket's `computer` field.
  - `autobyteus-server-ts/docs/modules/remote_collaboration.md`: the peer record paragraph. Keep 736's routed
    provider sentences with the ticket's `computer: true` wording and the `computers.md` link.

### Rerun plan for the integrated base commits

Merged commit: `3100da2628`. Validated before it: code `cb0b5db523` (documents to `3fba29fc15`).

| Group | To run |
| --- | --- |
| 1. Cheap whole-tree gates | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-web codegen:check` (generated types changed on both sides). `check:contract-dist`: not needed (no contract package changed on either side). The ticket's own rename gate (`git grep -il sandbox` outside `tickets/`): in the incoming code, our meaning of "sandbox" appears only in the two conflict hunks; `.github/release-notes/release-notes.md` is the released 1.5.15 text (history). |
| 2. Tests of hand-resolved files | `tests/unit/remote-collaboration/peer-pairing.test.ts`; the two-node pairing and relay integration (`tests/integration/credential-proxy`). The document has no test. |
| 3. Ticket tests whose code the base changed | `tests/unit/remote-collaboration/{peer-directory,peer-connector,private-network-reachability}.test.ts`; `autobyteus-web/components/settings/nodes/__tests__/NodeRow.spec.ts`. Where the two meet in behavior: pairing a computer with AutoByteus now also runs 736's `routedProviderFor(address)`; confirm its peer record still has no provider for the computer's address. |
| 4. Incoming tests that exercise ticket code | The same remote-collaboration files and `NodeRow.spec.ts` (run once). |

Everything else stands.

## Delivery's own checks still open (on the integrated branch)

- `pnpm release:test --ref codex/computers-739` (a renamed file in the gate's lists changed: `nuxt.config.ts`,
  `tsconfig.cross-package-tests.json`).
- Server Docker build-only run: `autobyteus-server-ts/docker/**` changed (`docker/README.md`).
- Docs sync with the review's Docs-Impact lines; verification from evidence (AC-003's paid Codex turn: accepted risk,
  DEC-012).

## Release Decision

- Product release: none asked. The founder's later word (Task constraint, DEC-008).
- Base image `autobyteus/chrome-vnc` 1.5.0 (default and `zh`): needs the founder's word. Not published.
- Other repositories: browser-docker `codex/chromium-no-sandbox-switch` `186fbd6` (one commit ahead of `origin/main`,
  not pushed to `main`); skills PR https://github.com/AutoByteus/autobyteus-skills/pull/12 (not merged).

## Repository Finalization / Cleanup

Not started. Ticket stays in `tickets/in-progress/computers-739/`.

## Escalation

- Classification: `Local Fix` (merge conflicts).
- Recipient: `/implementation_engineer`.
