"""TEST HARNESS, container only: stands in for a plugged-in keyboard (a session that keeps one)."""
import time
from gi.repository import Gio,GLib
b=Gio.bus_get_sync(Gio.BusType.SESSION,None); N='org.gnome.Mutter.RemoteDesktop'
def c(p,i,m,sig=None,*a): return b.call_sync(N,p,i,m,GLib.Variant(sig,a) if sig else None,None,0,5000,None)
s=c('/org/gnome/Mutter/RemoteDesktop',N,'CreateSession').unpack()[0]; S=N+'.Session'; c(s,S,'Start')
for v in(True,False): c(s,S,'NotifyKeyboardKeycode','(ub)',42,v); time.sleep(.1)
time.sleep(100000)
