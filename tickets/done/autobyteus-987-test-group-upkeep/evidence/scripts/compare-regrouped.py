"""Compares two runs of run-regrouped(.sh|-extra.sh): every vitest test by name and status, every probe by its case lines.
usage: compare-regrouped.py <before-dir> <after-dir>"""
import json,sys,glob,os,re,collections
A,B=sys.argv[1:3]
def tests(d):
    c=collections.Counter()
    for f in glob.glob(d+'/*.json'):
        j=json.load(open(f))
        for t in j.get('testResults',[]):
            n=os.path.basename(t['name'])
            if not t['assertionResults']: c[(n,'<file>',t['status'])]+=1
            for a in t['assertionResults']: c[(n,a['fullName'],a['status'])]+=1
    return c
a,b=tests(A),tests(B)
print('vitest tests:',sum(a.values()),sum(b.values()),dict(collections.Counter(k[2] for k in a.elements())),'->',dict(collections.Counter(k[2] for k in b.elements())))
bad=0
for k in (a-b): print('  only before',k); bad+=1
for k in (b-a): print('  only after ',k); bad+=1
def cases(f):
    s=open(f,errors='replace').read(); c=set()
    for m in re.finditer(r'\b([A-Z]{1,4}[A-Z0-9]*(?:-[A-Z0-9]+)*-\d+[a-z]?(?:-[a-z-]+)?)\b["\s:]+"?(Pass|Fail|PASS|FAIL|Completed|Failed)\b',s): c.add((m[1],m[2].lower()))
    for m in re.finditer(r'^\W*(Pass|Fail|PASS|FAIL)\W+([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+[a-z]?)',s,re.M): c.add((m[2],m[1].lower()))
    return c
for f in sorted(glob.glob(A+'/probe-*.log')):
    n=os.path.basename(f); x,y=cases(f),cases(B+'/'+n)
    ok=x==y; bad+=not ok
    print(('same  ' if ok else 'DIFFER'),n,len(x),'cases, failing:',sorted(k for k,v in y if v.startswith('fail')) or 'none','' if ok else sorted(x^y))
print('identical' if not bad else f'{bad} differences'); sys.exit(bool(bad))
