"""TEST HARNESS, container only: picture of the test desktop."""
import sys,time,gi
gi.require_version('Gst','1.0'); gi.require_version('GstApp','1.0')
from gi.repository import Gio,GLib,Gst,GstApp
gi.require_version('GdkPixbuf','2.0')
from gi.repository import GdkPixbuf
Gst.init(None); b=Gio.bus_get_sync(Gio.BusType.SESSION,None); N='org.gnome.Mutter.ScreenCast'; got=[]
b.signal_subscribe(N,N+'.Stream','PipeWireStreamAdded',None,None,0,lambda c,s,p,i,g,a:got.append(a.unpack()[0]))
def c(p,i,m,sig=None,*a): return b.call_sync(N,p,i,m,GLib.Variant(sig,a) if sig else None,None,0,5000,None)
s=c('/org/gnome/Mutter/ScreenCast',N,'CreateSession','(a{sv})',{}).unpack()[0]
c(s,N+'.Session','RecordMonitor','(sa{sv})','',{'cursor-mode':GLib.Variant('u',1)}); c(s,N+'.Session','Start')
while not got: GLib.MainContext.default().iteration(False); time.sleep(.01)
pl=Gst.parse_launch(f'pipewiresrc path={got[0]} always-copy=true ! videoconvert ! video/x-raw,format=RGB ! appsink name=a sync=false'); k=pl.get_by_name('a'); pl.set_state(3 and Gst.State.PLAYING)
x=k.try_pull_sample(5*Gst.SECOND); st=x.get_caps().get_structure(0); w,h=st.get_value('width'),st.get_value('height'); ok,m=x.get_buffer().map(Gst.MapFlags.READ)
GdkPixbuf.Pixbuf.new_from_bytes(GLib.Bytes.new(bytes(m.data)),GdkPixbuf.Colorspace.RGB,False,8,w,h,(w*3+3)//4*4).savev(sys.argv[1],'png',[],[])
