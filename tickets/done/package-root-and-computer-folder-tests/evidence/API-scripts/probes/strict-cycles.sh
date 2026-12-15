set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0="*"
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
git update-ref refs/remotes/origin/personal $BASE
echo "origin/personal -> $(git rev-parse origin/personal); HEAD $(git rev-parse HEAD); origin/personal is an ancestor of HEAD: $(git merge-base --is-ancestor origin/personal HEAD && echo yes || echo NO)"
echo "=== pnpm check:module-cycles   (strict, the default: the integrated result against the fetched origin/personal)"
pnpm check:module-cycles; echo "strict exit: $?"
