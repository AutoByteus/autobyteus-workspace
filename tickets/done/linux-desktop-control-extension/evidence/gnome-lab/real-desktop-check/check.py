"""AB60 check on the real desktop. Usage: check.py ask|again|forget DIR
Captures a frame and sends input ONLY while the test window is full screen and active. Never touches the clipboard."""
import gi,json,os,subprocess,sys,time,uuid
gi.require_version('Gst','1.0'); gi.require_version('GstApp','1.0')
from gi.repository import Gio,GLib,Gst,GstApp
os.umask(0o077); Gst.init(None); step,D=sys.argv[1],sys.argv[2]; tokf=D+'/token'; T0=time.time()
def rep(**k): print(json.dumps({'t':round(time.time()-T0,2),**k}),flush=True)
bus=Gio.bus_get_sync(Gio.BusType.SESSION,None); V=GLib.Variant; ctx=GLib.MainContext.default()
P='org.freedesktop.portal.Desktop'; O='/org/freedesktop/portal/desktop'; RD='org.freedesktop.portal.RemoteDesktop'; SC='org.freedesktop.portal.ScreenCast'
tok=open(tokf).read() if os.path.exists(tokf) else None
if step=='forget':
    if tok: bus.call_sync('org.freedesktop.impl.portal.PermissionStore','/org/freedesktop/impl/portal/PermissionStore','org.freedesktop.impl.portal.PermissionStore','Delete',V('(ss)',('remote-desktop',tok)),None,0,5000,None); os.remove(tokf)
    rep(forgotten=bool(tok)); sys.exit()
resp={}; st={'closed':False}
bus.signal_subscribe(P,'org.freedesktop.portal.Request','Response',None,None,0,lambda c,s,p,i,g,a:resp.__setitem__(p,a.unpack()))
def spin(s):
    e=time.time()+s
    while time.time()<e: ctx.iteration(False); time.sleep(.01)
def req(i,m,sig,vals,opt,limit):
    p=bus.call_sync(P,O,i,m,V(sig,(*vals,{**opt,'handle_token':V('s','t'+uuid.uuid4().hex)})),None,0,15000,None).unpack()[0]; end=time.time()+limit
    while p not in resp:
        spin(.05)
        if time.time()>end: sys.exit('no answer to the permission prompt in time; nothing was done')
    code,r=resp.pop(p)
    if code: sys.exit(f'permission not given ({m}, {code}); nothing was done')
    return r
sess=req(RD,'CreateSession','(a{sv})',(),{'session_handle_token':V('s','s'+uuid.uuid4().hex)},15)['session_handle']
def closed(*a): st['closed']=True; rep(status='session closed by the desktop')
bus.signal_subscribe(P,'org.freedesktop.portal.Session','Closed',sess,None,0,closed)
o={'types':V('u',3),'persist_mode':V('u',2)}
if step=='again':
    if not tok: sys.exit('no remembered permission')
    o['restore_token']=V('s',tok)
req(RD,'SelectDevices','(oa{sv})',(sess,),o,15); req(SC,'SelectSources','(oa{sv})',(sess,),{'types':V('u',1),'cursor_mode':V('u',2)},15)
rep(status='asking',remembered=step=='again'); t=time.time(); r=req(RD,'Start','(osa{sv})',(sess,''),{},170 if step=='ask' else 15)
rep(status='started',waited=round(time.time()-t,2),devices=r['devices'],screens=[s[1].get('size') for s in r['streams']],remember=bool(r.get('restore_token')))
if r.get('restore_token'): open(tokf,'w').write(r['restore_token'])
end=lambda:st['closed'] or bus.call_sync(P,sess,'org.freedesktop.portal.Session','Close',None,None,0,5000,None)
if r['devices']!=3: end(); sys.exit('"Allow Remote Interaction" was off: seeing works, control was not allowed')
node,meta=r['streams'][0]; ev=f'{D}/events-{step}.jsonl'; open(ev,'w').close()
win=subprocess.Popen([sys.executable,os.path.dirname(os.path.abspath(__file__))+'/window.py',ev])
events=lambda:[json.loads(l) for l in open(ev)]
def ready():
    s=[e for e in events() if e['event']=='state']; return s[-1] if s and s[-1]['active'] and s[-1]['fullscreen'] and s[-1]['size'][0]>=meta['size'][0]-2 and s[-1]['size'][1]>=meta['size'][1]-2 else None
def guard():
    s=ready()
    if not s: win.terminate(); end(); sys.exit('stopped: the test window was not in front, so nothing was sent or captured')
    return s
def n(m,sig,*a): guard(); bus.call_sync(P,O,RD,m,V(sig,(sess,{},*a)),None,0,5000,None)
def move(x,y): n('NotifyPointerMotionAbsolute','(oa{sv}udd)',node,x,y)
def click(p):
    move(p[0]-3,p[1]); spin(.15); move(*p); spin(.1); n('NotifyPointerButton','(oa{sv}iu)',272,1); n('NotifyPointerButton','(oa{sv}iu)',272,0); spin(.4)
def key(s): n('NotifyKeyboardKeysym','(oa{sv}iu)',s,1); n('NotifyKeyboardKeysym','(oa{sv}iu)',s,0); spin(.03)
rep(status='test window open: waiting for your click on it (60 s)')
for _ in range(600):
    spin(.1)
    if ready(): break
spin(1); s=guard(); move(5,s['size'][1]/2); spin(.3); key(65505); spin(.3)
click(s['button']); click(s['entry'])
for ch in 'Hello from an agent': key(ord(ch))
spin(.5); guard()
rp,fds=bus.call_with_unix_fd_list_sync(P,O,SC,'OpenPipeWireRemote',V('(oa{sv})',(sess,{})),None,0,15000,None,None); fd=fds.get(rp.unpack()[0])
pl=Gst.parse_launch(f'pipewiresrc fd={fd} path={node} always-copy=true num-buffers=1 ! videoconvert ! pngenc ! filesink location={D}/shot-{step}.png'); pl.set_state(Gst.State.PLAYING); spin(2); guard(); pl.set_state(Gst.State.NULL)
e=events(); rep(clicks=sum(x['event']=='clicked' for x in e),text=([x['value'] for x in e if x['event']=='text'] or [None])[-1],screenshot_bytes=os.path.getsize(f'{D}/shot-{step}.png'))
win.terminate(); win.wait()
if step=='again':
    rep(status='waiting up to 60 s for you to stop it: orange button in the top bar, or lock the screen'); e=time.time()+60
    while time.time()<e and not st['closed']: spin(.1)
    rep(stopped_by_user_or_lock=st['closed'])
if not st['closed']: end()
rep(status='finished')
