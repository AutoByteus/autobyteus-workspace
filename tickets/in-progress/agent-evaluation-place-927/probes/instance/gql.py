import json,sys,urllib.request
d=sys.argv[1]; h=json.load(open(d+'/host.json')); c=open(d+'/credential').read()
def gql(q,v=None):
    r=urllib.request.Request(f"http://127.0.0.1:{h['port']}/graphql",data=json.dumps({'query':q,'variables':v or {}}).encode(),headers={'Authorization':'Bearer '+c,'Content-Type':'application/json'})
    try: return json.loads(urllib.request.urlopen(r,timeout=120).read())
    except urllib.error.HTTPError as e: return {'http':e.code,'body':e.read().decode()[:600]}
if __name__=='__main__': print(json.dumps(gql(sys.argv[2],json.loads(sys.argv[3]) if len(sys.argv)>3 else None))[:int(sys.argv[4]) if len(sys.argv)>4 else 1500])
