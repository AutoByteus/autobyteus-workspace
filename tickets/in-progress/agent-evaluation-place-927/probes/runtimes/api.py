import json,sys,urllib.request,os
def base(d):
    c=json.load(open(f'/private/tmp/e927rt/{d}/copy.json')); cred=open(f'/private/tmp/e927rt/{d}/credential').read().strip()
    return c['port'],cred
def call(d,method,path,body=None,timeout=180):
    port,cred=base(d)
    r=urllib.request.Request(f'http://127.0.0.1:{port}{path}',method=method,data=None if body is None else json.dumps(body).encode(),headers={'Authorization':'Bearer '+cred,'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(r,timeout=timeout) as x: return x.status,json.loads(x.read() or b'null')
    except urllib.error.HTTPError as e: return e.code,e.read().decode()[:500]
def gql(d,q,v=None):
    s,r=call(d,'POST','/graphql',{'query':q,'variables':v or {}}); 
    if isinstance(r,dict) and r.get('errors'): return {'errors':[e['message'][:400] for e in r['errors']]}
    return r['data'] if isinstance(r,dict) else r
def mask(e): return None if not e else e[:2]+'…'+e[-3:] if '@' in e else e
