"""Probe: the portal helper with a remembered permission. JSON lines on stdin."""
import gi,json,os,sys,time,uuid
gi.require_version('Gst','1.0'); gi.require_version('GstApp','1.0')
from gi.repository import Gio,GLib,Gst,GstApp
os.umask(0o077); Gst.init(None); T0=time.time()
out,tokfile,mode=sys.argv[1],sys.argv[2],int(sys.argv[3])
bus=Gio.bus_get_sync(Gio.BusType.SESSION,None)
P='org.freedesktop.portal.Desktop'; O='/org/freedesktop/portal/desktop'; RD='org.freedesktop.portal.RemoteDesktop'; SC='org.freedesktop.portal.ScreenCast'
V=GLib.Variant; resp={}; ctx=GLib.MainContext.default(); st={'closed':False}
def rep(**k): print(json.dumps({'t':round(time.time()-T0,2),**k},ensure_ascii=False),flush=True)
bus.signal_subscribe(P,'org.freedesktop.portal.Request','Response',None,None,0,lambda c,s,p,i,g,a:resp.__setitem__(p,a.unpack()))
def closed(*a): st['closed']=True; rep(status='CLOSED by desktop')
bus.signal_subscribe(P,'org.freedesktop.portal.Session','Closed',None,None,0,closed)
def req(i,m,sig,vals,opt,limit=60):
    opt={**opt,'handle_token':V('s','t'+uuid.uuid4().hex)}
    p=bus.call_sync(P,O,i,m,V(sig,(*vals,opt)),None,0,15000,None).unpack()[0]; end=time.time()+limit
    while p not in resp:
        ctx.iteration(False); time.sleep(.01)
        if time.time()>end: raise TimeoutError('prompt not answered')
    code,r=resp.pop(p)
    if code: raise RuntimeError(f'{m} response {code}')
    return r
sess=req(RD,'CreateSession','(a{sv})',(),{'session_handle_token':V('s','s'+uuid.uuid4().hex)})['session_handle']
o={'types':V('u',3),'persist_mode':V('u',mode)}
tok=open(tokfile).read() if os.path.exists(tokfile) else None
if tok: o['restore_token']=V('s',tok)
req(RD,'SelectDevices','(oa{sv})',(sess,),o)
req(SC,'SelectSources','(oa{sv})',(sess,),{'types':V('u',1),'multiple':V('b',True),'cursor_mode':V('u',2)})
bus.call_sync(P,O,'org.freedesktop.portal.Clipboard','RequestClipboard',V('(oa{sv})',(sess,{})),None,0,5000,None)
rep(status='start requested',sent_token=bool(tok)); t=time.time()
r=req(RD,'Start','(osa{sv})',(sess,''),{})
new=r.get('restore_token'); rep(status='started',waited=round(time.time()-t,2),devices=r['devices'],streams=r['streams'],clipboard=r.get('clipboard_enabled'),got_token=bool(new),token_changed=new!=tok)
if new: open(tokfile,'w').write(new)
elif os.path.exists(tokfile): os.remove(tokfile)
node,meta=r['streams'][0]
rp,fds=bus.call_with_unix_fd_list_sync(P,O,SC,'OpenPipeWireRemote',V('(oa{sv})',(sess,{})),None,0,15000,None,None); fd=fds.get(rp.unpack()[0])
pl=Gst.parse_launch(f'pipewiresrc fd={fd} path={node} always-copy=true ! videoconvert ! video/x-raw,format=RGB ! appsink name=a max-buffers=1 drop=true sync=false'); sink=pl.get_by_name('a'); pl.set_state(Gst.State.PLAYING)
last={'s':None}
def shot():
    for _ in range(40):
        s=sink.try_pull_sample(50*Gst.MSECOND)
        ctx.iteration(False)
        if s: last['s']=s
        elif last['s']: break
    s=last['s']
    if not s: raise RuntimeError('no frame')
    c=s.get_caps().get_structure(0); w,h=c.get_value('width'),c.get_value('height'); b=s.get_buffer(); ok,m=b.map(Gst.MapFlags.READ)
    from PIL import Image
    stride=(w*3+3)//4*4; Image.frombytes('RGB',(w,h),bytes(m.data),'raw','RGB',stride).save(out); b.unmap(m); return w,h
def n(m,sig,*a): bus.call_sync(P,O,RD,m,V(sig,(sess,{},*a)),None,0,5000,None)
def key(sym,s): n('NotifyKeyboardKeysym','(oa{sv}iu)',sym,s)
CL='org.freedesktop.portal.Clipboard'; clip={'mine':None,'theirs':None}
def onowner(c,s_,p,i,g,a):
    o=a.unpack()[1]; clip['theirs']=o
def ontransfer(c,s_,p,i,g,a):
    _,mime,serial=a.unpack(); d=(clip['mine'] or '').encode()
    rp,f=bus.call_with_unix_fd_list_sync(P,O,CL,'SelectionWrite',V('(ou)',(sess,serial)),None,0,5000,None,None); h=f.get(rp.unpack()[0]); os.write(h,d); os.close(h)
    bus.call_sync(P,O,CL,'SelectionWriteDone',V('(oub)',(sess,serial,True)),None,0,5000,None); rep(clipboard_sent=len(d),mime=mime)
bus.signal_subscribe(P,CL,'SelectionOwnerChanged',None,None,0,onowner); bus.signal_subscribe(P,CL,'SelectionTransfer',None,None,0,ontransfer)
MT=['text/plain;charset=utf-8','text/plain','UTF8_STRING']
def setclip(t): clip['mine']=t; bus.call_sync(P,O,CL,'SetSelection',V('(oa{sv})',(sess,{'mime_types':V('as',MT)})),None,0,5000,None)
def spin(s):
    e=time.time()+s
    while time.time()<e: ctx.iteration(False); time.sleep(.01)
def readclip():
    rp,f=bus.call_with_unix_fd_list_sync(P,O,CL,'SelectionRead',V('(os)',(sess,MT[0])),None,0,5000,None,None); h=f.get(rp.unpack()[0]); os.set_blocking(h,False); d=b''; e=time.time()+2
    while time.time()<e:
        ctx.iteration(False)
        try: x=os.read(h,65536)
        except BlockingIOError: time.sleep(.01); continue
        if not x: break
        d+=x
    os.close(h); return d.decode()
for line in sys.stdin:
    c=json.loads(line); ctx.iteration(False); t=time.time()
    try:
        a=c['a']; x=None
        if a=='shot': x=shot()
        elif a=='click': n('NotifyPointerMotionAbsolute','(oa{sv}udd)',node,c['x'],c['y']); time.sleep(.05); n('NotifyPointerButton','(oa{sv}iu)',272,1); n('NotifyPointerButton','(oa{sv}iu)',272,0)
        elif a=='type':
            for ch in c['text']:
                o=ord(ch); s=o if o<256 else 0x01000000+o; key(s,1); key(s,0); time.sleep(c.get('delay',.01))
        elif a=='scroll': n('NotifyPointerMotionAbsolute','(oa{sv}udd)',node,c['x'],c['y']); n('NotifyPointerAxisDiscrete','(oa{sv}ui)',0,c['steps'])
        elif a=='combo':
            for s in c['syms']: key(s,1)
            for s in reversed(c['syms']): key(s,0)
        elif a=='move': n('NotifyPointerMotionAbsolute','(oa{sv}udd)',node,c['x'],c['y'])
        elif a=='rawclick': n('NotifyPointerButton','(oa{sv}iu)',272,1); time.sleep(c.get('hold',0)); n('NotifyPointerButton','(oa{sv}iu)',272,0)
        elif a=='readclip': spin(.3); x={'owner':str(clip['theirs']),'text':readclip()}
        elif a=='setclip': setclip(c['text']); spin(.2)
        elif a=='sleep':
            e=time.time()+c['s']
            while time.time()<e: ctx.iteration(False); time.sleep(.02)
        rep(done=a,ms=round((time.time()-t)*1000),result=x,closed=st['closed'])
    except Exception as e: rep(error=str(e),action=c['a'],closed=st['closed'])
