set -u
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
git update-ref refs/remotes/origin/personal $BASE
echo "origin/personal -> $(git rev-parse origin/personal); HEAD $(git rev-parse HEAD); origin/personal is an ancestor of HEAD: $(git merge-base --is-ancestor origin/personal HEAD && echo yes || echo NO)"
echo "=== pnpm check:module-cycles   (strict, the default: the integrated result against the fetched origin/personal)"
pnpm check:module-cycles; echo "strict exit: $?"
