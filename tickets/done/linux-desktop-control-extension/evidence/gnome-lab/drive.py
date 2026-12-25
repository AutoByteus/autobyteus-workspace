"""Drives the prototype the way the server part will: JSON lines; prints every answer. argv: seconds, tokenfile, commands..."""
import json,os,subprocess,sys,time,threading
secs,tokf=float(sys.argv[1]),sys.argv[2]
p=subprocess.Popen(['/usr/bin/python3','-I','/share/desktop_session.py'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
def send(c): p.stdin.write(json.dumps(c)+'\n')
t0=time.time(); send({'restoreToken':open(tokf).read() if os.path.exists(tokf) else None,'promptSeconds':secs}); n=0; started=threading.Event(); last=threading.Event()
def rd():
    for l in p.stdout:
        v=json.loads(l)
        if v.get('event')=='started':
            open(tokf,'w').write(v['restoreToken'] or ''); v['restoreToken']='…'; started.set()
        print(round(time.time()-t0,2),json.dumps(v,ensure_ascii=False),flush=True); last.set()
    started.set(); last.set()
threading.Thread(target=rd,daemon=True).start(); started.wait()
for c in sys.argv[3:]:
    if c.startswith('sleep'): time.sleep(float(c.split()[1])); continue
    if p.poll() is not None: break
    n+=1; last.clear(); send({'id':n,**json.loads(c)}); last.wait(12)
try: p.stdin.close()
except Exception: pass
p.wait(8); print('exit',p.returncode)
