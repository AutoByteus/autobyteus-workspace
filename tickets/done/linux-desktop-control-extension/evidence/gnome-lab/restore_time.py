"""Times only the portal's Start call when a permission is restored. argv: tokenfile, repeats"""
import json,subprocess,sys,time
sys.argv; src=open('/share/desktop_session.py').read().replace("    result = request(RD, 'Start', '(osa{sv})', (session, ''), {}, seconds)","    _t=time.monotonic(); result = request(RD, 'Start', '(osa{sv})', (session, ''), {}, seconds); say(event='restore', seconds=round(time.monotonic()-_t,3))")
open('/tmp/timed.py','w').write(src); out=[]
for _ in range(int(sys.argv[2])):
    p=subprocess.run(['/usr/bin/python3','-I','/tmp/timed.py'],input=json.dumps({'restoreToken':open(sys.argv[1]).read(),'promptSeconds':10})+'\n{"do":"end","id":1}\n',capture_output=True,text=True)
    out+= [json.loads(l)['seconds'] for l in p.stdout.splitlines() if '"restore"' in l]
print('n',len(out),'min',min(out),'max',max(out))
