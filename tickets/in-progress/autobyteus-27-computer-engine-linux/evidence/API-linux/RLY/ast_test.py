import ast,ctypes,yaml,textwrap
from pathlib import Path
for f in ["controls.py","guard.py","monitor.py"]:
 s=Path(f).read_text()
 compile(s,f,"exec")
 assert "killpg(" not in s and "os.kill(" not in s
 if f=="monitor.py":
  for line in s.splitlines():
   if line.startswith(("guest=","guest2=","guest3=")):compile(ast.literal_eval(line.split("=",1)[1]),"observation","exec")
  assert "guest unit/query failure" in s and "engine-response failure" in s and "[FAILED]" in s and "failure marker" in s
print("syntax and two observers, image/unit/failure checks present, no PID-only or group signals")
def subset(a,b):return compile(textwrap.dedent("\n".join(s.splitlines()[a-1:b])),"inert","exec")
src=subset(505,517)
def stop(reason):raise RuntimeError(reason)
x={"v":[0],"MAXB":0,"now":0,"cur":1,"av":2,"last":0,"peak":0,"observed":set(),"start":0,"note":lambda *args:None,"cease":stop}
def run(n,items):
 x["v"][0]=n;x["now"]+=1;x["active"]=lambda:[(i,"qemu-system") for i in items]
 exec(src,x)
 assert x["sample"]==(n,2,1) and x["peak"]==n and x["observed"]==set(items)
for n,ids in [(1,[]),(2,[]),(3,[1]),(4,[1]),(5,[]),(6,[2]),(7,[2])]:run(n,ids)
for n,ids,why in [(22000000000,[2],"physical reserve reached"),(22000000000,[2,3],"multiple guests")]:
 try:run(n,ids);raise AssertionError
 except RuntimeError as err:assert str(err)==why
class File:
 def __truediv__(self,f):return self
 def exists(self):return True
class Job:
 def wait(self):return result
x.update(REQUIRED=('boot-final',),boot_final=lambda:None,job=Job(),collect_observer=lambda:None,observer=None,run=File(),case="",active=lambda:[])
for result in [0,1]:
 try:
  exec(subset(519,526),x)
  assert result==0 and not x["left"]
 except RuntimeError as err:assert result==1 and str(err)=="test exit 1"
print("PASS inert monitor AST: first and unchanged empty, changed and unchanged guest, restart, updated size each, tripwire, multiple guest, clean and nonzero exit")
with Path("control").open("xb") as f:f.write(bytes(4096));