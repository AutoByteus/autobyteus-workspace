import sys; sys.path.insert(0,'/private/tmp/e927rt'); from api import *
key=open(os.path.expanduser('~/.autobyteus-test/vault-access-key')).read().strip()
s,r=call(sys.argv[1],'PUT','/rest/vault/connection',{'address':'https://127.0.0.1:29780','accessKey':key})
print(s, json.dumps(r).replace(key,'<key>')[:900] if s!=200 else 'connected')
if s==200:
    v=r.get('keyrings') or r
    for k in (v if isinstance(v,list) else []): print(' ',k.get('id') or k.get('name'),'keys:',len(k.get('keys',[])))
