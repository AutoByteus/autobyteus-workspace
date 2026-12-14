import os, re, sys, collections
sys.path.insert(0, os.path.dirname(__file__))
ROOT = sys.argv[1]
import closure as C
C.ROOT = ROOT; C.WEB = os.path.join(ROOT, 'autobyteus-web')
inc = set(l.strip() for l in open(sys.argv[2]) if l.strip())
own = set(l.strip() for l in open(sys.argv[3]) if l.strip())
cache = {}
def imports(f):
    if f in cache: return cache[f]
    out = []
    try: txt = open(f, encoding='utf-8', errors='replace').read()
    except Exception: txt = ''
    for m in C.SPEC_RE.finditer(txt):
        r = C.resolve(m.group(1), f)
        if r: out.append(r)
    cache[f] = out; return out
def closure(f):
    seen = set(); st = [f]
    while st:
        x = st.pop()
        if x in seen: continue
        seen.add(x)
        st.extend(imports(x))
    return seen
tests = []
for d, ds, fs in os.walk(C.WEB):
    ds[:] = [x for x in ds if x not in ('node_modules', '.nuxt', '.output', 'dist', 'tickets', '.git')]
    for fn in fs:
        if re.search(r'\.(spec|test)\.(ts|mjs|js)$', fn): tests.append(os.path.join(d, fn))
print('web test files scanned:', len(tests))
touch_own = []; touch_inc = []; both = []
for t in tests:
    c = closure(t); rels = set(os.path.relpath(x, ROOT) for x in c)
    a = rels & own; b = rels & inc
    if a: touch_own.append(os.path.relpath(t, ROOT))
    if b: touch_inc.append((os.path.relpath(t, ROOT), sorted(b)))
    if a and b: both.append(os.path.relpath(t, ROOT))
print('tests whose closure reaches a ticket product file:', len(touch_own))
print('tests whose closure reaches an incoming non-ticket file:', len(touch_inc))
print('tests in both:', len(both))
for t, b in touch_inc[:40]: print('  ', t, '->', b[:3])
open('/tmp/r7-tests-reach-own.txt', 'w').write('\n'.join(sorted(touch_own)) + '\n')
