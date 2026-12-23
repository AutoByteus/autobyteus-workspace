# Follow-ups

## FU-928-1: a model host that never answers can hold up server startup

- Seen: 2026-12-23, packaged candidate on macOS. A reopened server with a saved LM Studio host that accepted
  connections and never replied did not start listening within 120 seconds (the test driver's own blocked
  server, see `extra-checks-report.md`).
- Known: `autobyteus-ts/src/llm/lmstudio-provider.ts` calls `fetch` for model discovery with no time limit of
  its own; the file is unchanged since v1.5.19. Which startup step waits on it was not traced.
- Not known: whether v1.5.19 behaves the same, and whether it needs an application that uses that model.
- Scope: not part of this release. Not urgent: it needs a host that accepts and never answers.

## FU-928-2: the release helper leaves edits behind when its migration step fails

- Seen: 2026-12-23. `scripts/desktop-release.sh release` bumped the version and synced the notes, then failed
  in `migrations:record-released` (no generated Prisma client), leaving both files modified.
- Not urgent: nothing is committed or tagged; the files can be restored.

## FU-928-3: the `latest-zh` Docker image is still 1.4.80

- Seen: 2026-12-23. `latest-zh` is the same image as `1.4.80-zh` (published 2026-09-25); no later `-zh` tag exists.
- The release workflow builds the `zh` variant only on a manual run with `publish_zh`, and the Docker README
  offers `--tag latest-zh` as a way to upgrade. A node on that tag does not get new versions.
- Decision for the user: publish it with releases, or stop offering it. Nothing was published or changed here.
