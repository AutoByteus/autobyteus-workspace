set -u
T=tests/unit/private-network/private-network-resolver.test.ts
BASEF=tests/unit/private-network/zz-base-resolver.test.ts
export NODE_OPTIONS="--require /tmp/api107r12/probes/no-dockerenv.cjs"
echo "######## METHOD 2: a preload that makes fs.existsSync('/.dockerenv') answer false (nothing else changes)"
echo "with the preload, in a plain node: $(node -e 'console.log(require("node:fs").existsSync("/.dockerenv"))')   without: $(env -u NODE_OPTIONS node -e 'console.log(require("node:fs").existsSync("/.dockerenv"))')"
cd autobyteus-server-ts
git show 81bc988980:autobyteus-server-ts/$T > $BASEF
v() { pnpm exec vitest run "$@" --no-watch --reporter=verbose 2>&1 | grep -E "^\s*(✓|×)|Test Files|Tests " | sed -E 's/^\s+//; s#tests/unit/private-network/##; s/ [0-9]+ms$//' | cut -c1-200; }
echo; echo "## A: the file AT HEAD (with the stand-in), real marker hidden by the preload"; v $T
echo; echo "## B: the file AS AT THE BASE (no stand-in), real marker hidden by the preload"; v $BASEF
rm -f $BASEF; echo; echo "scratch file removed: $(test -e $BASEF && echo NO || echo yes); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
