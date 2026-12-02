import re, json, os, subprocess, sys
W = sys.argv[1]
added = open('added.txt').read()
text = {f: open(f'{f}.head.md').read() for f in ('TESTING', 'RELEASE')}
def slug(h):  # GitHub's heading slug
    s = h.strip().lower()
    s = re.sub(r'[^\w\- ]', '', s)
    return s.replace(' ', '-')
headings = [slug(re.sub(r'^#+\s*', '', l)) for l in text['TESTING'].splitlines() if re.match(r'^#{1,6} ', l)]
res = {'anchors': {}, 'scripts': {}, 'paths': {}}
for a in sorted(set(re.findall(r'\]\(#([^)]+)\)', added))):
    res['anchors'][a] = headings.count(a)
pkg = lambda p: json.load(open(os.path.join(W, p, 'package.json')))['scripts']
root = json.load(open(os.path.join(W, 'package.json')))['scripts']
for m in re.finditer(r'pnpm (?:-C ([\w./<>-]+) )?([\w:-]+)', added):
    d, s = m.group(1), m.group(2)
    if s in ('install', 'exec'): continue
    if d == '<package>':
        res['scripts'][f'-C <package> {s}'] = {p: (s in pkg(p)) for p in ('autobyteus-agent-presentation-contracts', 'autobyteus-team-stream-contracts', 'autobyteus-collaboration-stream-contracts')}
    elif d: res['scripts'][f'-C {d} {s}'] = s in pkg(d)
    else: res['scripts'][s] = s in root
for s in ('guard:localization-boundary', 'audit:localization-literals', 'test:nuxt', 'test:electron', 'codegen:check'):
    res['scripts'][f'web {s}'] = s in pkg('autobyteus-web')
for s in ('test:integration', 'typecheck'):
    res['scripts'][f'server {s}'] = s in pkg('autobyteus-server-ts')
for p in sorted(set(re.findall(r'`((?:autobyteus|tests|test-support|scripts)[\w./-]*)`', added))):
    res['paths'][p] = os.path.exists(os.path.join(W, p)) or os.path.exists(os.path.join(W, 'autobyteus-web', p)) or os.path.exists(os.path.join(W, 'autobyteus-server-ts', p))
rules = [int(n) for n in re.findall(r'(?m)^ ?(\d{1,2})\. \*\*', text['TESTING'])]
res['ruleNumbers'] = rules
res['ruleRefs'] = sorted(set(re.findall(r'Rule (\d+)', added)))
print(json.dumps(res, indent=1))
