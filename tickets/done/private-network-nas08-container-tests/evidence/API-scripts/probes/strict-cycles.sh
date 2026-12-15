set -u
BASE=81bc988980ce46447d3f459b7851a5b041da470b
git update-ref refs/remotes/origin/personal $BASE
echo "origin/personal -> $(git rev-parse origin/personal); HEAD $(git rev-parse HEAD); origin/personal is an ancestor of HEAD: $(git merge-base --is-ancestor origin/personal HEAD && echo yes || echo NO)"
echo "=== pnpm check:module-cycles   (strict, the default: the integrated result against the fetched origin/personal)"
pnpm check:module-cycles; echo "strict exit: $?"
