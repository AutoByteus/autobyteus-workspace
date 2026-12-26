# Architecture review, round 1: what was run (2026-12-26, base a7fef927d4)

A scratch copy of the server with the ticket's two prototype files and the other changes of the design made by the
reviewer: `host()` is asked for each entry, as DS-001 says. Test-owned folders, a test-signed catalog with 7 entries (as
many as the public one). Nothing was opened on a desktop.

## `review-reads.test.ts.txt`

```
GNOME, version answered at once (as in the ticket's prototype): first list 1 read, 1 at once; second list 0
GNOME, version answered after 30 ms (as the real program): first list 7 reads, 7 at once; second list 0
No GNOME Shell (Budgie:GNOME): first list 8 reads, second list 8
Environment of the Windows app's node (linux-x64, not in a container, no XDG_CURRENT_DESKTOP): notAvailableHere desktop, list.desktop null
  Install: EXTENSION_NOT_AVAILABLE: Desktop Control works on GNOME 48 or newer with Wayland. AutoByteus runs here without a desktop.
The call of docker/wsl/check-archive.sh, with a rule that tests `entry.requires === null`: throws "Cannot read properties of undefined (reading 'unknown')"
```

The ticket's own 15 cases (`prototype/proto-new.test.ts.txt`) gave the same results again, but for one count: Budgie 8
reads instead of 6 (my copy also reads for the list's `desktop`).

`gnome-shell --version` with an empty environment on GNOME 50.1: 0.04, 0.03, 0.04 s, about 31 MB each.

## `import-graph.mjs` (TypeScript parser, type-only imports included)

```
base:                    file cycles touching extensions/: none | module groups [80], 61 two-way pairs | extensions in a cycle: no
with the design's edges: file cycles touching extensions/: none | module groups [80], 61 two-way pairs | extensions in a cycle: no
extensions imports declared-agent-tools and distribution, before and after
extension-requirements.ts imports nothing; node-desktop.ts imports only extension-requirements.ts
```
