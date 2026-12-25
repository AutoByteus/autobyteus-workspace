import os,time,shutil,subprocess,sys
from gi.repository import Gio,GLib
ID='com.autobyteus.DesktopControl'
D=os.path.expanduser('~/.local/share/applications'); F=f'{D}/{ID}.desktop'
C='[Desktop Entry]\nType=Application\nName=AutoByteus Desktop Control\nNoDisplay=true\n'
addr=os.environ['DBUS_SESSION_BUS_ADDRESS']
def conn(): return Gio.DBusConnection.new_for_address_sync(addr,Gio.DBusConnectionFlags.AUTHENTICATION_CLIENT|Gio.DBusConnectionFlags.MESSAGE_BUS_CONNECTION,None,None)
def reg(c):
    try: c.call_sync('org.freedesktop.portal.Desktop','/org/freedesktop/portal/desktop','org.freedesktop.host.portal.Registry','Register',GLib.Variant('(sa{sv})',(ID,{})),None,0,5000,None); return True
    except GLib.Error as e: return False
def write():
    os.makedirs(D,exist_ok=True); t=f'{F}.{os.getpid()}.tmp'
    open(t,'w').write(C); os.rename(t,F)
def trial(delay,folder):
    if folder: shutil.rmtree(D,ignore_errors=True)
    elif os.path.exists(F): os.remove(F)
    time.sleep(1.2)
    assert not reg(conn())       # the portal has read the folder without the file
    c=conn(); write(); time.sleep(delay); return reg(c)
n=int(sys.argv[1])
for folder in (False,True):
    for d in (0,.02,.05,.1,.15,.2,.3,.5,1.0):
        r=[trial(d,folder) for _ in range(n)]
        print('folder new' if folder else 'file only ',f'{d*1000:5.0f} ms', f'{sum(r)}/{n}',flush=True)
