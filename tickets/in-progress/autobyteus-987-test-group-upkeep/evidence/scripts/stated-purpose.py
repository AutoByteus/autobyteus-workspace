import json,re,sys,os
R='/tmp/987clone'; d=json.load(open('/tmp/987fit.json'))
nl=json.load(open('/tmp/987moves2.txt.json')); mv=dict(l.rstrip('\n').split(' -> ') for l in open('/tmp/987moves2.txt'))
rows=[]
for f in d['files']:
    g=nl['new'][f]
    r=d['res'].get(f)
    if r and r[1]: continue
    if not re.search(r'\.(mjs|ts)$',f) or g in('others','app-sdks','stream-contracts','ios-app','build-release','message-gateway','phone') or g.startswith('ts-'): continue
    p=R+'/'+mv.get(f,f)
    t=open(p,errors='ignore').read()
    c=re.search(r'^(?:#!.*\n)?\s*((?:\s*(?://|/\*\*?|\*)[^\n]*\n)+)',t)
    h=''
    if c: h=' '.join(re.sub(r'^\s*(//|/\*\*?|\*/?)\s?','',l) for l in c.group(1).splitlines()).strip()
    if len(h)<25 or 'eslint' in h[:30]:
        ds=re.findall(r'''(?:describe(?:\.\w+(?:\([^)]*\))?)?|\bit|\btest)\(\s*[`'"]([^`'"]{6,140})''',t)[:3]; h='D: '+' | '.join(ds)
    rows.append((g,os.path.basename(f),re.sub(r'\s+',' ',h)[:230]))
rows.sort(); cur=None
print(len(rows))
for g,b,h in rows:
    if g!=cur: print('##',g); cur=g
    print(' ',re.sub(r'\.(e2e|integration)?\.?(test|spec)?\.?(mjs|ts)$','',b),'—',h)
