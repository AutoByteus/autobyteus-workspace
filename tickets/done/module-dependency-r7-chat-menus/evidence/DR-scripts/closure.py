import os, re, sys, collections
ROOT = sys.argv[1]
WEB = os.path.join(ROOT, 'autobyteus-web')
SPEC_RE = re.compile(r"""(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*|vi\.(?:mock|doMock|importActual|importMock)\s*\(\s*)['"]([^'"]+)['"]""")
EXTS = ['', '.ts', '.tsx', '.vue', '.js', '.mjs', '.cjs', '.json', '/index.ts', '/index.js', '/index.vue', '/index.mjs']
def resolve(spec, frm):
    if spec.startswith('.'):
        base = os.path.normpath(os.path.join(os.path.dirname(frm), spec))
    elif spec.startswith('~/') or spec.startswith('@/'):
        base = os.path.normpath(os.path.join(WEB, spec[2:]))
    elif spec.startswith('~~/'):
        base = os.path.normpath(os.path.join(WEB, spec[3:]))
    else:
        return None
    for e in EXTS:
        p = base + e
        if os.path.isfile(p):
            return p
    return None
def closure(starts):
    seen = set(); q = collections.deque(starts)
    while q:
        f = q.popleft()
        if f in seen or not os.path.isfile(f): continue
        seen.add(f)
        try: txt = open(f, encoding='utf-8', errors='replace').read()
        except Exception: continue
        for m in SPEC_RE.finditer(txt):
            r = resolve(m.group(1), f)
            if r and r not in seen: q.append(r)
    return seen
def rel(p): return os.path.relpath(p, ROOT)
if __name__ == '__main__':
    mode = sys.argv[2]
    lst = [l.strip() for l in open(sys.argv[3]) if l.strip()]
    inc = set(l.strip() for l in open(sys.argv[4]) if l.strip())
    own = set(l.strip() for l in open(sys.argv[5]) if l.strip())
    if mode == 'group3':   # closure of the ticket's own tests, intersect incoming non-ticket files
        starts = [os.path.join(ROOT, p) for p in lst if os.path.isfile(os.path.join(ROOT, p))]
        c = closure(starts)
        print('starts', len(starts), 'closure files', len(c))
        hit = sorted(rel(x) for x in c if rel(x) in inc)
        print('ticket tests closure ∩ incoming:', hit if hit else 'NONE')
    else:                  # group4: each incoming test's closure ∩ ticket product files
        starts = [os.path.join(ROOT, p) for p in lst if os.path.isfile(os.path.join(ROOT, p))]
        tot = 0
        for s in starts:
            c = closure([s]); tot += len(c)
            hit = sorted(rel(x) for x in c if rel(x) in own)
            print(rel(s), len(c), 'files ->', hit if hit else 'none')
