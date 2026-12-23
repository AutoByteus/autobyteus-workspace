# SD-03 · Which outside hosts the started programs look up, before and after

Two suites that start built servers, `on-demand-stored-models-startup` and `lost-session-renewal-built-server` (6 cases), on this image host. A temporary Node preload wrote every host name a process looked up; it blocked nothing. Both runs passed. The recorder is removed.

| Host | Who asks | Before | After |
| --- | --- | --- | --- |
| `checkpoint.prisma.io` | Prisma's version check: the global setup's `migrate reset` and each server's migrations | 8 | **0** |
| `github.com` | `dist/app.js`: the application listing and the extension catalog | 14 | 14 |
| `release-assets.githubusercontent.com` | the same, after GitHub's redirect | 14 | 14 |

The GitHub lookups are follow-up FU-001.
