# What a re-cut of runtime-management would change: which topic did each ticket that picked it actually change?
exec(open('/tmp/987.py').read())
pk=json.load(open('/tmp/987-picks.json'));g,l=cat('origin/personal');fs=tree('origin/personal')
def topic(p):
    if re.search(r'install|node-policy|node-channels|updat|runtime-version',p): return 'installs'
    if re.search(r'account|sign-?in|usage-limit',p): return 'accounts'
    if re.search(r'/claude|Claude|/codex|Codex',p): return 'claude/codex client'
    return 'availability/rest'
F=[p for p in fs if groupOf(p,l)=='runtime-management'];print(collections.Counter(map(topic,F)), 'e2e', collections.Counter(topic(p) for p in F if '/e2e/' in p))
c=collections.Counter()
for n in pk:
    if 'runtime-management' not in pk[n]: continue
    m=git('log','--first-parent','-m','--diff-filter=A','--format=%h','origin/personal','--','tickets/done/'+n+'/implementation-handoff.md').split()[-1]
    ch=[p for p in git('diff','--name-only','--no-renames',m+'^1',m).split('\n') if p and isTest(p) and groupOf(p,l)=='runtime-management']
    t=collections.Counter(map(topic,ch)); c[len(t)]+=1
    if t: print(n[:44],dict(t))
print('tickets by number of topics touched',c)
print('added since catalog', collections.Counter(topic(p) for p in set(F)-set(tree(git('log','-1','--format=%h','--before=2026-12-14','origin/personal').strip()))))
