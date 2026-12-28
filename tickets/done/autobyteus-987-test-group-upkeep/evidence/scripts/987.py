import re,subprocess,collections,json,sys
R='/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-987-test-group-upkeep'
def git(*a): return subprocess.run(['git','-C',R,*a],capture_output=True,text=True,errors='replace').stdout
def cat(rev):
    t=git('show',f'{rev}:TEST-CATALOG.md'); g=collections.OrderedDict(); lines={}
    cur=None; infold=False
    body=t.split('\n## Groups\n',1)[1] if '\n## Groups\n' in t else ''
    for l in body.split('\n'):
        m=re.match(r'^### `([^`]*)`: (.+)$',l)
        if m: cur=m[1]; g[cur]={'title':m[2],'text':[]}; continue
        m=re.match(r'^  - `([^`]+)`',l)
        if m and cur: lines[m[1]]=cur; continue
        if cur and l.startswith('- '): g[cur]['text'].append(l)
    return g,lines
def isTest(p):
    if p.startswith('tickets/') or '/tickets/' in p: return False
    b=p.rsplit('/',1)[-1]
    if re.search(r'\.(test|spec)\.(js|jsx|ts|tsx|mjs|mts)$',b): return True
    if b.endswith('.type-test.ts') or b.endswith('.node-test.mjs'): return True
    if p.startswith('autobyteus-web/tests/e2e/') and b.endswith('.mjs') and '/fixtures/' not in p and '/helpers/' not in p: return True
    if re.match(r'test_.*\.py$',b) or b.endswith('_test.go'): return True
    if p.startswith('autobyteus-ios/') and b.endswith('Tests.swift'): return True
    if re.match(r'autobyteus-android/app/src/(test|androidTest)/',p) and b.endswith('Test.kt'): return True
    return False
def groupOf(p,lines):
    d=p
    while '/' in d:
        d=d.rsplit('/',1)[0]
        if d+'/' in lines: return lines[d+'/']
    return None
def tree(rev): return [p for p in git('ls-tree','-r','--name-only',rev).split('\n') if p and isTest(p)]
