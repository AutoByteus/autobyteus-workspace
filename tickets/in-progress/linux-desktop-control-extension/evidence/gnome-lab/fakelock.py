"""LAB ONLY: stands in for GNOME's lock service (absent without a login manager). SIGUSR1 locks, SIGUSR2 unlocks; locking also inhibits remote access as main.js:150 does."""
import signal
from gi.repository import Gio,GLib
b=Gio.bus_get_sync(Gio.BusType.SESSION,None); on=[False]
X='<node><interface name="org.gnome.ScreenSaver"><method name="GetActive"><arg type="b" direction="out"/></method></interface></node>'
b.register_object('/org/gnome/ScreenSaver',Gio.DBusNodeInfo.new_for_xml(X).interfaces[0],lambda c,s,p,i,m,a,inv:inv.return_value(GLib.Variant('(b)',(on[0],))),None,None)
def ev(js): print(b.call_sync('org.gnome.Shell','/org/gnome/Shell','org.gnome.Shell','Eval',GLib.Variant('(s)',(js,)),None,0,5000,None).unpack(),flush=True)
def put(v): on[0]=v; ev('global.backend.get_remote_access_controller().%sinhibit_remote_access()'%('' if v else 'un')); return True
GLib.unix_signal_add(0,signal.SIGUSR1,put,True); GLib.unix_signal_add(0,signal.SIGUSR2,put,False)
Gio.bus_own_name_on_connection(b,'org.gnome.Shell.ScreenShield',0,lambda *a:print('own',flush=True),lambda *a:print('lost',flush=True)); GLib.MainLoop().run()
