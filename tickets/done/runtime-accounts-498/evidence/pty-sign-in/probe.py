# Runs one vendor login command in a PTY with an empty home, prints the screen, then stops it. Nobody signs in.
# The browser is blocked: a stand-in `open` (first on PATH) only notes the page's address, without its query.
import os,pty,select,time,re,sys,tempfile,signal,shutil,fcntl,termios,struct
NAME,VAR,ARGV=sys.argv[1],sys.argv[2],sys.argv[3:]
d=tempfile.mkdtemp(prefix="acct498-pty-"); log=os.path.join(d,"open.log")
env=dict(os.environ); env[VAR]=d; env["PATH"]="/tmp/acct498-pty/bin:"+env["PATH"]; env["BROWSER"]="/tmp/acct498-pty/bin/open"; env["OPEN_LOG"]=log; env["TERM"]="xterm-256color"
signal.alarm(25)
pid,fd=pty.fork()
if pid==0:
    os.chdir(d); os.execvpe(ARGV[0],ARGV,env)
fcntl.ioctl(fd,termios.TIOCSWINSZ,struct.pack("HHHH",30,110,0,0))
out=b""; end=time.time()+10
while time.time()<end:
    if select.select([fd],[],[],0.3)[0]:
        try: b=os.read(fd,65536)
        except OSError: break
        if not b: break
        out+=b
alive=os.waitpid(pid,os.WNOHANG)[0]==0
if alive: os.kill(pid,signal.SIGKILL)
os.close(fd)  # a child on macOS can wait for its terminal to drain; close it before reaping
stop=time.time()+5
while alive and time.time()<stop and os.waitpid(pid,os.WNOHANG)[0]==0: time.sleep(0.1)
s=re.sub(rb"\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(\x07|\x1b\\)|\x1b[=>()][0-9A-B]?",b"",out).decode("utf8","replace").replace("\r","\n")
s=re.sub(r"(https?://[^\s/?]+/[^\s?]*)\?\S+(\n[^\s]{40,})*",r"\1?<query hidden>",s)
print("##",NAME,"| waiting for the user after 10 s:",alive); seen=set()
for l in s.split("\n"):
    l=l.rstrip()
    if l.strip() and l not in seen: seen.add(l); print("  |",l[:150])
print("  >",open(log).read().strip() if os.path.exists(log) else "no browser call")
shutil.rmtree(d,ignore_errors=True)
