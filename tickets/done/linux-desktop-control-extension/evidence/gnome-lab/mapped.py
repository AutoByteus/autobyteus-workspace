"""Finds the target's button in a small picture by its label row is not needed: takes picture x,y, maps picture->screen like the server part, clicks. argv: tokfile maxSide px py"""
import json,subprocess,sys
tok,side,px,py=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4])
p=subprocess.Popen(['/usr/bin/python3','-I','/share/desktop_session.py'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
def ask(c): p.stdin.write(json.dumps(c)+'\n'); return json.loads(p.stdout.readline())
s=ask({'restoreToken':open(tok).read(),'promptSeconds':3}); open(tok,'w').write(s['restoreToken'])
v=ask({'id':1,'do':'view','path':'/tmp/m.png','maxSide':side}); k=s['screen'][0]/v['width']
print('screen',s['screen'],'picture',v['width'],v['height'],'click',px*k,py*k)
print(ask({'id':2,'do':'click','x':px*k,'y':py*k,'button':272,'count':1})); print(ask({'id':3,'do':'end'}))
