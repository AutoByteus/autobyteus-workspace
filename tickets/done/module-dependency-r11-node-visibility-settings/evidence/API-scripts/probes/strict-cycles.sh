set -u
echo "HEAD $(git rev-parse --short HEAD) (the trial merge); origin/personal $(git rev-parse --short origin/personal); contained: $(git merge-base --is-ancestor origin/personal HEAD && echo yes || echo NO)"
rm -rf autobyteus-server-ts/dist-base; echo "removed my dist-base (debris the check refuses: it reads committed trees only)"
echo "untracked entries now: $(git status --porcelain | grep -c '^??')"; git status --porcelain | grep '^??' | head
echo "=== pnpm check:module-cycles   (strict default)"
pnpm check:module-cycles; echo "strict exit: $?"
