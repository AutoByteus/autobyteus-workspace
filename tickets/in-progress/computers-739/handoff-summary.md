# Handoff Summary: Computers (autobyteus-739)

## What this delivers

Agents get **computers** in place of sandboxes: a disposable Linux desktop with a real browser (plain, or with
AutoByteus inside), three tools (`create_computer`, `run_in_computer`, `destroy_computer`), idle removal after 30
minutes, and a **Computers** tab in Studio where the user watches or takes over a computer's screen. The old sandbox
names are gone, and a first start removes leftover sandboxes and keeps their result files.

## State

- Branch `codex/computers-739`, current with `origin/personal` `74c8df2408` (merge `3a662cec26`).
- Verified from the evidence (see `release-deployment-report.md`).
- **Not merged into `personal`.** It waits for the founder's word to publish the desktop base image
  `autobyteus/chrome-vnc` 1.5.0 (DEC-008). On today's pinned image a plain computer does not start.

## After the founder says yes

1. browser-docker: fast-forward `main` to `186fbd6`, the pre-publish checks, publish `1.5.0` and `1.5.0-zh`, the
   post-publish checks.
2. Pin the digests in `autobyteus-server-ts/docker/system-level.json` (level 2 → 3, new hash) and
   `Dockerfile.monorepo`; rebuild the server image.
3. Recheck a plain computer on the pinned image.
4. Merge into `personal`. No product release unless the founder asks.

## Also open

- Skills PR https://github.com/AutoByteus/autobyteus-skills/pull/12 (`autobyteus-computers`): open, mergeable, the
  founder's to merge. It should be merged before the release that ships this.
- **A visible detail to decide before publishing (FU-739-07):** a computer's browser shows Chromium's warning bar
  about `--no-sandbox`.
- Accepted unverified (DEC-012): one paid Codex turn through the relay.
- Follow-ups for the Solution Designer: FU-739-01 (sent), 02 to 07.
