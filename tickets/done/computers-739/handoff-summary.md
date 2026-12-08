# Handoff Summary: Computers (autobyteus-739)

## What this delivers

Agents get **computers** in place of sandboxes: a disposable Linux desktop with a real browser (plain, or with
AutoByteus inside), three tools (`create_computer`, `run_in_computer`, `destroy_computer`), idle removal after 30
minutes, and a **Computers** tab in Studio where the user watches or takes over a computer's screen. The old sandbox
names are gone, and a first start removes leftover sandboxes and keeps their result files.

## State

- Merged into `personal` (see `release-deployment-report.md`). No AutoByteus release.
- `autobyteus/chrome-vnc` 1.5.0 and 1.5.0-zh are published and pinned (system level 3). A plain computer was
  rechecked in a packaged app on the pinned image.

## Open

- Skills PR https://github.com/AutoByteus/autobyteus-skills/pull/12 (`autobyteus-computers`): open, the founder's to
  merge before the release that ships this.
- Chromium's `--no-sandbox` warning bar shows in a computer's browser (FU-739-07). Leaving it is the Solution
  Designer's decision; the founder has been told. Hiding it means image 1.5.1.
- Accepted unverified (DEC-012): one paid Codex turn through the relay.
- Follow-ups for the Solution Designer: FU-739-01 (sent), 02 to 07.
