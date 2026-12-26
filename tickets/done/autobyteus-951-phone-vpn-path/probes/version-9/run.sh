#!/usr/bin/env bash
# Offers the packed AutoByteus VPN package to the extension manager of one AutoByteus tree (autobyteus-951, CR-951-03).
#
#   run.sh <git ref of an AutoByteus tree> <private-network-autobyteus-1.1.0.tar.gz> <refused|offered>
#
# The ref's server source and test fixtures go into a new scratch folder, laid out as the repository is, which links to
# this worktree's installed and built workspace packages (this ticket changes neither the lockfile nor any of those
# packages). Nothing of the user's is read or written.
set -euo pipefail
REF=$1
TARBALL=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
EXPECT=$3
HERE=$(cd "$(dirname "$0")" && pwd)
W=$(git -C "$HERE" rev-parse --show-toplevel)

RUN=$(mktemp -d /private/tmp/autobyteus-951-version9.XXXXXX)
mkdir -p "$RUN/home" "$RUN/tmp"
git -C "$W" archive "$REF" autobyteus-server-ts/src autobyteus-server-ts/tests/fixtures autobyteus-server-ts/package.json \
  autobyteus-server-ts/tsconfig.json | tar -x -C "$RUN"
S=$RUN/autobyteus-server-ts
mkdir -p "$S/tests/probe"
cp "$HERE/released-app.probe.ts" "$S/tests/probe/released-app.probe.test.ts"
# The server's own resolution (its tsconfig paths), without its database and environment setup.
printf '%s\n' \
  "import tsconfigPaths from 'vite-tsconfig-paths';" \
  "export default { plugins: [tsconfigPaths({ projects: ['./tsconfig.json'] })], server: { deps: { inline: ['repository_prisma'] } }," \
  "  test: { pool: 'forks', include: ['tests/probe/*.probe.test.ts'] } };" > "$S/vitest.probe.config.mjs"
# pnpm's links are relative, so the root's node_modules and the sibling packages have to sit where they sit in the tree.
ln -s "$W/node_modules" "$RUN/node_modules"
for package in "$W"/autobyteus-*; do
  [ "$(basename "$package")" = autobyteus-server-ts ] || ln -s "$package" "$RUN/$(basename "$package")"
done
cp -R -P "$W/autobyteus-server-ts/node_modules" "$S/node_modules"

status=0
(cd "$S" && env -i PATH="$PATH" HOME="$RUN/home" TMPDIR="$RUN/tmp" PACKAGE_TARBALL="$TARBALL" EXPECT="$EXPECT" \
  node_modules/.bin/vitest run -c vitest.probe.config.mjs --no-watch --maxWorkers=1) || status=$?

# The links first, so that nothing behind one can be reached by the removal of the folder.
find "$RUN" -type l -delete
rm -rf "$RUN"
echo "ref $REF ($(git -C "$W" rev-parse --short=10 "$REF^{commit}")), expected $EXPECT: exit $status"
exit $status
