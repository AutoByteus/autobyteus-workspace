"""TEST HARNESS, container only: click points on the test desktop (answers the test desktop's own prompt)."""
import sys,time
from gi.repository import Gio,GLib
b=Gio.bus_get_sync(Gio.BusType.SESSION,None); N='org.gnome.Mutter.RemoteDesktop'; C='org.gnome.Mutter.ScreenCast'; got=[]
def c(n,p,i,m,sig=None,*a): return b.call_sync(n,p,i,m,GLib.Variant(sig,a) if sig else None,None,0,5000,None)
s=c(N,'/org/gnome/Mutter/RemoteDesktop',N,'CreateSession').unpack()[0]; S=N+'.Session'
i=b.call_sync(N,s,'org.freedesktop.DBus.Properties','Get',GLib.Variant('(ss)',(S,'SessionId')),None,0,5000,None).unpack()[0]
cs=c(C,'/org/gnome/Mutter/ScreenCast',C,'CreateSession','(a{sv})',{'remote-desktop-session-id':GLib.Variant('s',i)}).unpack()[0]
st=c(C,cs,C+'.Session','RecordMonitor','(sa{sv})','',{}).unpack()[0]
c(N,s,S,'Start'); time.sleep(1)
c(N,s,S,'NotifyPointerMotionAbsolute','(sdd)',st,600.0,430.0); time.sleep(.5)
for a in sys.argv[1:]:
    x,y=map(float,a.split(',')); c(N,s,S,'NotifyPointerMotionAbsolute','(sdd)',st,x,y); time.sleep(.4)
    c(N,s,S,'NotifyPointerButton','(ib)',272,True); time.sleep(.05); c(N,s,S,'NotifyPointerButton','(ib)',272,False); time.sleep(.5)
c(N,s,S,'Stop')
