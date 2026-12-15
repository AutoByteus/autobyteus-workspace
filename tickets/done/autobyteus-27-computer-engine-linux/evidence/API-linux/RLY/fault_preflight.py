from pathlib import Path,PurePosixPath
from types import SimpleNamespace as NS
from io import StringIO
import ast,datetime,time,os
root=Path.cwd()
gs=Path("guard.py").read_text(); cs=Path("controls.py").read_text()
for n,s in [("guard",gs),("controls",cs),("monitor",Path("monitor.py").read_text())]:compile(s,n,"exec")
assert Path("control").read_bytes()==bytes(4096)
# Exercise definitions in isolated namespace with synthetic pid namespace, filesystem, waits and signals.
arguments={};missing=set()
qa={47,48,55}
class Fake(PurePosixPath):
 def stat(self):
  if self.name=="exe" and self.parent.name.isdigit() and int(self.parent.name) in qa:return NS(st_uid=1000,st_dev=2082,st_ino=1311693)
  return NS(st_uid=1000,st_dev=2065,st_ino=102)
 def resolve(self,strict=True):return self
 def read_bytes(self):return arguments.get(int(self.parent.name),b"qemu\0"+bytes(T)+b"/abc123/vm/c8ce75/c/boot.img\0")
 def exists(self):return False
 def is_dir(self):return self.name not in missing
 def open(self,*a):return StringIO()
A=Fake("/home/ryan-ai/hdd_drive/ab27")
T=A/"w/autobyteus-server-ts/tests/.tmp"
def definitions(src):
 body=[i for i in ast.parse(src).body if isinstance(i,ast.FunctionDef)]
 return compile(ast.Module(body=body,type_ignores=[]),"actual","exec")
prior=definitions("def describe(pid,h):\n global instance\n if done(h):return\n d=Path('/proc')/str(pid)\n try:\n  if not scopeof(pid):return\n  st=status(pid)\n  if st[0]=='Z':return\n  b=int(st[19])\n  if not ancestry(pid):\n   if done(h):return\n   if not ancestry(pid) and not done(h):raise ValueError('unverified ancestry '+str(pid))\n  must(d.stat().st_uid==uid and b>=v[4+C],'process birth')\n  exe=os.readlink(d/'exe')\n  must(exe.startswith(('/usr/bin/','/usr/lib/','/home/ryan-ai/.nvm/versions/node/v22.23.2/bin/',str(W)+'/',str(run)+'/')),'unrecognized executable '+str(pid)+' '+os.path.basename(exe))\n  xi=ident(d/'exe');name=os.path.basename(exe)\n  if name.startswith('qemu-system'):\n   args=(d/'cmdline').read_bytes().split(b'\\0')\n   candidates=[arg for arg in args if bytes(T)+b'/' in arg and b'/vm/c8ce75/c/' in arg]\n   must(name=='qemu-system-x86_64' and candidates,'unverified QEMU')\n   leaf=candidates[0].split(bytes(T)+b'/')[1].split(b'/')[0].decode('ascii')\n   root=T/leaf;ins=root/'vm/c8ce75/c'\n   must(len(leaf)==6 and leaf.isalnum() and len(bytes(root))<=69 and ins.resolve(strict=True)==ins and ins.stat().st_uid==uid,'unverified instance')\n   key=(leaf,ident(ins))\n   if instance is None:instance=key\n   must(instance==key,'instance changed')\n  if done(h):return\n  if not scopeof(pid) or birth(pid)!=b:return\n  return (b,int(st[1]),int(st[2]),int(st[3]),name,xi)\n except (FileNotFoundError,ProcessLookupError):\n  # Native exits can race stat reads. A still-live inaccessible target is never signalled.\n  if not done(h) and pid in memberlist():\n   try:\n    if status(pid)[0] not in ('X','Z') and not done(h):\n     event('transient',pid)\n     if now()-died.setdefault(pid,now())>200000000:trip(role,'unverified active target '+str(pid))\n   except (FileNotFoundError,ProcessLookupError):pass\n  return")
guarddefs=definitions(gs);ctldefs=definitions(cs)
def trial(role):
 stamp=time.monotonic_ns
 v=memoryview(bytearray(4096)).cast("Q")
 v[1],v[2],v[3],v[7]=41,42,43,9
 table={};dead=set();closed=[];signals=[];logs=[];pending=set();absent=set()
 def record(p,parent=43,born=11,exe="/usr/bin/python3.14"):
  table[p]=[parent,born,exe]
 def status(p):return ["S",str(table[p][0]),str(p),str(p)]+["0"]*15+[str(table[p][1])]
 def readlink(f):
  p=int(f.parent.name)
  if p in pending:raise FileNotFoundError
  return table[p][2]
 def openfd(p):
  if p in absent:raise ProcessLookupError
  return p+100
 def done(h):return h in dead
 def log(*a):logs.append(a)
 def tick(*a):
  if 502 in dead:raise AssertionError("extra tick")
  dead.add(502);dead.update({p+100 for p in table});table.clear()
  v[22]=stamp()
 def arm():return (3-role,501,502)
 ns=dict(Path=Fake,A=A,T=T,W=A/"w",run=A/"api",uid=1000,fac=Fake("/fixture"),role=role,r="synthetic",datetime=datetime,time=time,now=stamp,v=v,mempage=bytearray(4096),
         os=NS(path=os.path,pidfd_open=openfd,readlink=readlink,close=closed.append,waitpid=lambda p,j:(p,0),waitstatus_to_exitcode=lambda raw:raw),
         signal=NS(SIGTERM=15,pidfd_send_signal=lambda h,what:signals.append((h,what))))
 for s in cs.splitlines():
  if s.startswith(("P,G,C,O=","BASE,PREP,")):exec(s,ns)
 exec(ctldefs,ns)
 exec(next(line for line in gs.splitlines() if line.startswith("pool=")),ns)
 exec(guarddefs,ns)
 ns.update(status=status,scopeof=lambda p:p==43 or p in table,birth=lambda p:9 if p==43 else table[p][1],
           memberlist=lambda:set(table)|({41,43} if 502 not in dead else {41}),done=done,arm=arm,
           tick=tick,log=log,stats=lambda:(23000000000,0,16106127360))
 scan=ns["scan"];stop=ns["shutdown"];pool=ns["pool"];died=ns["died"]
 assert type(died) is dict and type(ns["sent"]) is set
 scan();assert not pool
 record(44);scan();assert 44 in pool
 scan();assert len(ns["events"])==1
 record(45,44);pending.add(45);scan();assert 45 in died and 45 not in pool
 pending.clear();scan();assert 45 not in died and pool[45][1][1]==44
 record(46);absent.add(46);scan();assert 46 not in pool;del table[46]
 table[45][0]=43;dead.add(144);del table[44];scan()
 assert 44 not in pool and 144 in closed and pool[45][1][1]==43
 table[45][1]+=1
 try:scan()
 except ValueError as e:assert "birth mismatch" in str(e)
 else:raise AssertionError("replacement")
 stop();assert not signals
 table[45][0]=1;stop();assert not signals
 table[45][0]=43;table[45][1]-=1
 for exe in ["/usr/bin/bash","/usr/bin/dash","/usr/bin/env","/usr/bin/ssh","/usr/bin/qemu-img","/usr/bin/findmnt","/usr/bin/ps","/home/ryan-ai/.nvm/versions/node/v22.23.2/bin/node",str(A/"w/node_modules/.pnpm/esbuild/bin/esbuild"),str(T/"abc123/extensions/computer-engine/data/lima/bin/limactl"),str(T/"abc123/extensions/computer-engine/data/docker/docker")]:
  table[45][2]=exe;scan();assert pool[45][1][4]==os.path.basename(exe)
 # Isolated probe with a live synthetic pinned private Lima owner; no real QEMU execution.
 table[45][2]=str(T/"abc123/extensions/computer-engine/data/lima/bin/limactl")
 record(55,45,20,"/usr/bin/qemu-system-x86_64")
 oldns=ns.copy();exec(prior,oldns)
 for vec,kind in [("-M none -accel help","accel"),("-M none -netdev help","netdev"),("-machine help","machine"),("-cpu help -machine q35","cpu"),("--version","version")]:
  arguments[55]=b"qemu\0"+vec.encode().replace(b" ",b"\0")+b"\0"
  try:oldns["describe"](55,155)
  except RuntimeError as err:assert str(err)=="unverified QEMU"
  else:raise AssertionError("prior unexpectedly accepted helper")
  scan();assert pool[55][1][4]=="lima-cap-"+kind and ns["generation"]==0 and ns["instance"] is None
  table[55][1]+=1;dead.add(155);del table[55];scan();dead.remove(155)
  record(55,45,20,"/usr/bin/qemu-system-x86_64")
 def rejected():
  try:scan()
  except (RuntimeError,ValueError):return
  raise AssertionError("negative input enrolled")
 arguments[55]=b"qemu\0--version\0extra\0";rejected()
 arguments[55]=b"qemu\0-unknown\0";rejected()
 arguments[55]=b"qemu\0";rejected()
 arguments[55]=b"qemu\0--version\0"
 missing.add("c");rejected();missing.clear()
 table[45][2]="/usr/bin/python3.14";rejected()
 table[45][2]=str(T/"abc123/extensions/computer-engine/data/lima/bin/limactl")
 table[55][0]=1;rejected();table[55][0]=45
 table[55][2]="/usr/lib/qemu-system-x86_64";rejected();table[55][2]="/usr/bin/qemu-system-x86_64"
 scan();assert pool[55][1][4]=="lima-cap-version"
 stop();assert set(signals)=={(145,15),(155,15)}
 dead.add(155);del table[55];scan();signals.clear();ns["sent"].clear()
 print("role",role,"PASS five verified helpers separately tracked, previous refusal on all five, zero guests, extra/unknown/missing/foreign/wrong executable refused, positive TERM")
 # DEC-030 actual role tested with synthetic paths, handles and effects only.
 node="/home/ryan-ai/.nvm/versions/node/v22.23.2/bin/node"
 qexe="/usr/bin/qemu-system-x86_64"
 app=str(A/"w/autobyteus-server-ts")
 proper=str(T/"abc123")
 cwd=[app];folder=[proper];child=[qexe,"--version"]
 owner=[node,"--import",str(A/"api/observe.mjs"),app+"/dist/app.js","--host","127.0.0.1","--port","34561","--data-dir",proper]
 xyz=Fake.stat
 def fsstat(self):
  if str(self)==node or (self.name=="exe" and self.parent.name=="45" and table[45][2]==node):return NS(st_uid=1000,st_dev=2082,st_ino=3541943,st_nlink=1)
  if str(self)==qexe:return NS(st_uid=0,st_dev=2082,st_ino=1311693,st_nlink=1)
  if self.name=="app.js":return NS(st_uid=1000,st_dev=2065,st_ino=27559438,st_nlink=1)
  if self.name=="observe.mjs":return NS(st_uid=1000,st_dev=2065,st_ino=786448,st_nlink=1)
  x=xyz(self);x.st_nlink=1;return x
 def argof(self):
  if self.parent.name in ("45","56"):
   return ("\0".join(owner if self.parent.name=="45" else child)+"\0").encode()
  return orig(self)
 orig=Fake.read_bytes
 Fake.read_bytes=argof;Fake.stat=fsstat
 Fake.is_file=lambda self:True
 Fake.read_text=lambda self:folder[0]
 ns["json"]=NS(loads=lambda s:{"data":s})
 ns["os"].readlink=lambda p:cwd[0] if p.name=="cwd" else readlink(p)
 table[45][2]=node;scan()
 qa.add(56)
 record(56,45,20,qexe)
 prev=ns.copy();exec(guarddefs,prev);prev["done"]=done
 exec(definitions("def helper_role(pid,h,parent,b,args):\n roles={(b'-M',b'none',b'-accel',b'help'):'accel',(b'-M',b'none',b'-netdev',b'help'):'netdev',(b'-machine',b'help'):'machine',(b'-cpu',b'help',b'-machine',b'q35'):'cpu',(b'--version',):'version'}\n tag=roles.get(tuple(args))\n if not tag:\n  must(b'help' not in args and b'--version' not in args,'unverified QEMU arguments')\n  return None\n must(parent>1 and parent in memberlist() and parent not in (v[C],v[P],v[G]),'helper missing Lima parent')\n ph=os.pidfd_open(parent)\n try:\n  pd=Path('/proc')/str(parent)\n  pb=birth(parent)\n  must(not done(ph) and scopeof(parent) and ancestry(parent) and pd.stat().st_uid==uid and v[4+C]<=pb<=b,'helper parent identity')\n  exe=Path(os.readlink(pd/'exe'))\n  must(exe.is_relative_to(T),'helper outside private tree')\n  leaf=exe.relative_to(T).parts[0]\n  data=T/leaf;ins=data/'vm/c8ce75/c'\n  must(len(leaf)==6 and leaf.isalnum() and len(bytes(data))<=69 and exe==data/'extensions/computer-engine/data/lima/bin/limactl','helper not private Lima')\n  must(ins.is_dir(),'helper instance absent')\n  must(exe.resolve(strict=True)==exe and exe.stat().st_uid==uid and ident(exe)==ident(pd/'exe') and ins.resolve(strict=True)==ins and ins.stat().st_uid==uid,'helper instance identity')\n  must(instance is None or instance==(leaf,ident(ins)),'helper wrong instance')\n  if done(h):return 'lima-cap-exited'\n  must(not done(ph) and int(status(pid)[1])==parent and birth(parent)==pb and scopeof(parent) and ident(exe)==ident(pd/'exe'),'helper parent changed')\n  return 'lima-cap-'+tag\n finally:os.close(ph)\n"),prev)
 try:prev["describe"](56,156)
 except RuntimeError as err:assert str(err)=="helper outside private tree"
 else:raise AssertionError("prior version helper")
 missing.add("c")
 scan();assert pool[56][1][4]=="server-qemu-version" and ns["generation"]==0 and ns["instance"] is None
 missing.clear()
 scan();assert pool[56][1][4]=="server-qemu-version"
 for obj,idx,bad in [(owner,0,"/usr/bin/node"),(owner,1,"--eval"),(owner,2,"/wrong.mjs"),(owner,3,app+"/other.js"),(owner,5,"0.0.0.0"),(owner,7,"29695"),(owner,7,"34333"),(owner,9,str(T/"abcdef")),(folder,0,str(T/"abcdef")),(cwd,0,"/"),(child,1,"--help"),(child,0,"qemu"),(table[56],2,"/usr/lib/qemu-system-x86_64"),(table[45],2,"/usr/bin/node"),(table[45],1,13),(table[45],0,1),(table[56],0,43)]:
  saved=obj[idx];obj[idx]=bad;rejected();obj[idx]=saved
 child.append("x");rejected();child.pop()
 child[:]=[qexe,"-machine","help"];rejected();child[:]=[qexe,"--version"]
 owner.append("foreign");rejected();owner.pop()
 dead.add(145)
 # Do not signal on an ambiguous parent; test shutdown before erasing the tracked holder.
 stop();assert not signals
 dead.remove(145)
 stop();assert set(signals)=={(145,15),(156,15)}
 dead.add(156);del table[56];scan();signals.clear();ns["sent"].clear()
 table[45][2]=str(T/"abc123/extensions/computer-engine/data/lima/bin/limactl");scan()
 Fake.stat=xyz;Fake.read_bytes=orig
 print("role",role,"PASS old parent refusal vs direct exact version before/after instance, zero guest count, binary/cwd/script/role/argv/data/generation/parent/lineage denials, positive and unsafe TERM paths")
 for p in [47,48]:
  record(p,45,p,"/usr/bin/qemu-system-x86_64");scan()
  assert pool[p][1][4]=="qemu-system-x86_64"
  dead.add(p+100);del table[p];scan()
 assert ns["generation"]==2
 stop();stop();assert signals==[(145,15)]
 dead.add(145);table.clear();scan();assert not pool
 print("role",role,"PASS enrollment, empty/unchanged, transient setdefault/pop, disappearance, adoption, birth mismatch, ambiguous refusal, selected executables, QEMU instance/session restart, one TERM, dead cleanup")
 import re
 ms=Path("monitor.py").read_text()
 assert all(x not in ms+gs for x in ["256000000","time.time()>=","stopAt_B","time reserve","strftime(","time bound"])
 assert "if a<2500000000:trip" in gs and "av>=vm+5000000000" in gs
 assert "av>=vm+5_000_000_000" in ms and "now-wait_start>=120" in ms and "now-install>=300" in ms
 assert "3000000000" in gs and "5000000000" in gs and "22000000000" in gs
 obs=dict(re=re,run=A/"api",pending={},case="API-13",O=4,trip=ns["trip"])
 for line in ms.splitlines():
  if line.startswith(("watch=re.compile","ansi=re.compile","storage=re.compile")):exec(line,obs)
 body=[f for f in ast.parse(ms).body if isinstance(f,ast.FunctionDef) and f.name in ("record","redact","cease","log_fault")]
 exec(compile(ast.Module(body=body,type_ignores=[]),"observer","exec"),obs)
 obs["excused"]=lambda kind,detail:False
 memory_gate=next(l.strip() for l in ms.splitlines() if l.strip().startswith("if av<2500000000:cease"))
 fault={"unit":b"[FAILED] Failed to start systemd-networkd-wait-online.service\n","io":b"Input/output error\n","timeout":b"timed out after 4000 ms\n"}
 healthy=("baseline","primary","guard","peak","clean")
 for kind in (*healthy,"peer","error","memory","watch-low","stale","disk","unexpected",*fault.keys()):
  logs.clear();signals.clear();dead.clear();ns["sent"].clear()
  for i in range(8,60):v[i]=0
  ns["mempage"][:]=bytes(4096)
  v[48+(3-role)]=stamp()
  for i in (1,2,3):v[32+i]=stamp()
  v[ns["SWAP"]]=5066752;v[ns["START"]]=stamp()-360*60*10**9
  av,sw={"baseline":(23253917696,5066752),"primary":(23272120320,266629120),"guard":(23287750656,271671296),"peak":(22645587968,308531200)}.get(kind,(23000000000,308531200))
  ns["stats"]=lambda:(1 if kind=="memory" else av,sw,16106127360)
  ns["time"]=NS(time=lambda:2000000000.0,monotonic_ns=stamp)
  if kind in healthy:v[21]=stamp()
  elif kind=="error":record(51,1)
  elif kind=="unexpected":record(51,43,17,"/foreign/tool")
  else:record(50)
  if kind=="peer":dead.add(501)
  if kind=="disk":v[ns["MAXB"]]=22000000000
  if kind=="stale":v[ns["METER"]]=stamp()-6000000000
  obs.update(av=1 if kind=="watch-low" else av,cur=sw,swap=5066752)
  try:
   exec(memory_gate,obs)
   if kind in fault:obs["record"](Fake("serial.log"),fault[kind],kind)
   assert kind not in fault and kind!="watch-low"
  except SystemExit as err:
   assert err.code==90 and (kind in fault or kind=="watch-low") and v[12]
  rc=ns["watch"]()
  assert logs[-1][0]=="TERMINAL" and v[22] and rc==(0 if kind in healthy else 90)
  if kind in healthy:assert not signals and not ns["failed"]()
  elif kind in ("error","unexpected"):assert not signals and logs[0][0]=="STOP" and ("ancestry" if kind=="error" else "unrecognized executable") in str(logs[0])
  else:assert signals==[(150,15)] and logs[0][0]=="STOP" and not v[20]
 print("role",role,"PASS 11h swap replay 5066752 -> 266629120,271671296,308531200 with 360min elapsed after old UTC deadline, no abort; pressure both paths, stale, peer, disk, unexpected role, ancestry, service, I/O and timeout still STOP, verified TERM only, terminal reaped")
for role in (1,2):trial(role)
assert Path("control").read_bytes()==bytes(4096)
print("PASS synthetic only; no scope, signal, real target, runner, guest, network or altered live control");