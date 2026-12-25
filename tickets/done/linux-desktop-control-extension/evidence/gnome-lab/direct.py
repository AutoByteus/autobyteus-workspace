"""TEST HARNESS, container only: does Mutter's own API accept any caller, without a prompt?"""
import sys,time
from gi.repository import Gio,GLib
b=Gio.bus_get_sync(Gio.BusType.SESSION,None); N='org.gnome.Mutter.RemoteDesktop'
def c(p,i,m,sig=None,*a): return b.call_sync(N,p,i,m,GLib.Variant(sig,a) if sig else None,None,0,5000,None)
s=c('/org/gnome/Mutter/RemoteDesktop',N,'CreateSession').unpack()[0]; S=N+'.Session'
c(s,S,'Start'); print('direct session started without a prompt',s)
def key(k):
    c(s,S,'NotifyKeyboardKeycode','(ub)',k,True); time.sleep(.03); c(s,S,'NotifyKeyboardKeycode','(ub)',k,False); time.sleep(.25)
for k in sys.argv[1:]: key(int(k))
c(s,S,'Stop')
