"""Test desktop only: a second monitor for as long as this program runs (plugging one in, then pulling it out).
It asks the headless Mutter for a virtual monitor and reads its stream, which is what makes the monitor exist."""
import gi

gi.require_version('Gst', '1.0')
from gi.repository import Gio, GLib, Gst  # noqa: E402

Gst.init(None)
bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)
NAME = 'org.gnome.Mutter.ScreenCast'


def call(path, interface, method, signature=None, *values):
    arguments = GLib.Variant(signature, values) if signature else None
    return bus.call_sync(NAME, path, interface, method, arguments, None, 0, 5000, None)


session = call('/org/gnome/Mutter/ScreenCast', NAME, 'CreateSession', '(a{sv})', {}).unpack()[0]
stream = call(session, NAME + '.Session', 'RecordVirtual', '(a{sv})', {'is-platform': GLib.Variant('b', True)}).unpack()[0]
pipelines = []


def added(_bus, _sender, _path, _interface, _signal, parameters):
    pipeline = Gst.parse_launch(f'pipewiresrc path={parameters.unpack()[0]} ! video/x-raw,width=1920,height=1080 ! fakesink sync=false')
    pipeline.set_state(Gst.State.PLAYING)
    pipelines.append(pipeline)
    print('monitor stream started', flush=True)


bus.signal_subscribe(NAME, NAME + '.Stream', 'PipeWireStreamAdded', stream, None, 0, added)
call(session, NAME + '.Session', 'Start')
GLib.MainLoop().run()
