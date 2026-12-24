"""PROTOTYPE of the extension's session program (autobyteus-60 data contract). JSON lines on stdin and stdout.
One process is one portal session. It ends when stdin closes, on "end", or when the desktop closes the session."""
import json, os, sys, time, uuid
import gi
gi.require_version('Gst', '1.0'); gi.require_version('GdkPixbuf', '2.0')
from gi.repository import Gio, GLib, Gst, GdkPixbuf
os.umask(0o077); Gst.init(None)
P, O = 'org.freedesktop.portal.Desktop', '/org/freedesktop/portal/desktop'
RD, SC, CL = (f'org.freedesktop.portal.{n}' for n in ('RemoteDesktop', 'ScreenCast', 'Clipboard'))
V = GLib.Variant; bus = Gio.bus_get_sync(Gio.BusType.SESSION, None); ctx = GLib.MainContext.default()
responses, clip = {}, {'mine': None, 'offered': [], 'sent': 0}
TEXT = ['text/plain;charset=utf-8', 'text/plain', 'UTF8_STRING']; session = None; asked = None

def say(**value): print(json.dumps(value, ensure_ascii=False), flush=True)
def call(interface, method, signature, *args, path=O, timeout=5000):
    return bus.call_sync(P, path, interface, method, V(signature, args), None, 0, timeout, None)
def wait(seconds, until=lambda: False):
    end = time.monotonic() + seconds
    while time.monotonic() < end and not until():
        if not ctx.iteration(False): time.sleep(0.005)
    return until()
def locked():
    try: return bus.call_sync('org.gnome.ScreenSaver', '/org/gnome/ScreenSaver', 'org.gnome.ScreenSaver', 'GetActive', None, None, 0, 2000, None).unpack()[0]
    except GLib.Error: return False
STORE = ('org.freedesktop.impl.portal.PermissionStore', '/org/freedesktop/impl/portal/PermissionStore', 'org.freedesktop.impl.portal.PermissionStore')
def permission_exists(token):
    try: bus.call_sync(*STORE, 'Lookup', V('(ss)', ('remote-desktop', token)), None, 0, 2000, None); return True
    except GLib.Error as error:
        if 'NotFound' in error.message: return False
        raise
def desktop_runs(): return bus.call_sync('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', 'NameHasOwner', V('(s)', ('org.gnome.Shell',)), None, 0, 2000, None).unpack()[0]
def fail(message):
    wait(0.3)  # a close that is already on its way wins: the user's stop is never reported as a failure
    finish('failed', message)
def finish(reason, message='', **more):
    global session
    try: say(event='ended', reason=reason, message=message, **more)
    except OSError: os.dup2(os.open(os.devnull, os.O_WRONLY), 1)  # the parent is gone: still close the session
    if session:
        s, session = session, None
        try: bus.call_sync(P, s, 'org.freedesktop.portal.Session', 'Close', None, None, 0, 2000, None)
        except GLib.Error: pass
    sys.exit(0)
def on_closed(*_):
    global session
    session = None
    wait(1.0, lambda: locked() or not desktop_runs())
    finish('failed', 'the desktop session ended') if not desktop_runs() else finish('locked' if locked() else 'stopped')
bus.signal_subscribe(P, 'org.freedesktop.portal.Request', 'Response', None, None, 0, lambda c, s, p, i, g, a: responses.__setitem__(p, a.unpack()))

def request(interface, method, signature, values, options, seconds):
    global asked
    options['handle_token'] = V('s', 'ab' + uuid.uuid4().hex)
    asked = call(interface, method, signature, *values, options, timeout=15000).unpack()[0]
    wait(seconds, lambda: asked in responses)
    if asked not in responses:
        try: bus.call_sync(P, asked, 'org.freedesktop.portal.Request', 'Close', None, None, 0, 2000, None)
        except GLib.Error: pass
        finish('noAnswer')
    code, result = responses.pop(asked)
    if code: finish('cancelled')
    return result

def start(token, seconds):
    global session, node, screen, announced, fd
    if locked(): finish('locked')
    if token and not permission_exists(token): finish('notAllowed')
    session = request(RD, 'CreateSession', '(a{sv})', (), {'session_handle_token': V('s', 'ab' + uuid.uuid4().hex)}, 15)['session_handle']
    bus.signal_subscribe(P, 'org.freedesktop.portal.Session', 'Closed', session, None, 0, on_closed)
    options = {'types': V('u', 3), 'persist_mode': V('u', 2)}
    if token: options['restore_token'] = V('s', token)
    request(RD, 'SelectDevices', '(oa{sv})', (session,), options, 15)
    request(SC, 'SelectSources', '(oa{sv})', (session,), {'types': V('u', 1), 'cursor_mode': V('u', 2)}, 15)
    call(CL, 'RequestClipboard', '(oa{sv})', session, {})
    result = request(RD, 'Start', '(osa{sv})', (session, ''), {}, seconds)
    if not result.get('streams'): finish('screenGone')  # GNOME empties the stored permission without a window: it never works again
    turn_on = [n for n, ok in (('interaction', result.get('devices', 0) & 3 == 3), ('clipboard', result.get('clipboard_enabled', False)), ('remember', bool(result.get('restore_token')))) if not ok]
    if turn_on: finish('incomplete', turnOn=turn_on, token='yes' if result.get('restore_token') else 'none')
    node, meta = result['streams'][0]; screen = announced = meta['size']
    bus.signal_subscribe(P, CL, 'SelectionOwnerChanged', None, None, 0, lambda c, s, p, i, g, a: clip.update(offered=a.unpack()[1].get('mime_types', []), own=a.unpack()[1].get('session_is_owner', False)))
    bus.signal_subscribe(P, CL, 'SelectionTransfer', None, None, 0, on_transfer)
    reply, fds = bus.call_with_unix_fd_list_sync(P, O, SC, 'OpenPipeWireRemote', V('(oa{sv})', (session, {})), None, 0, 15000, None, None)
    fd = fds.get(reply.unpack()[0])
    # GNOME creates the pointer and keyboard with their first event, which is lost: a small move and a Shift tap first.
    move(screen[0] / 2 - 1, screen[1] / 2); key(0xffe1); wait(0.4); move(screen[0] / 2, screen[1] / 2); wait(0.1)
    screen = frame()[1]  # positions are in the picture's own pixels; the announced size is the scaled one
    say(event='started', restoreToken=result.get('restore_token'), screen=list(screen), clipboard=result.get('clipboard_enabled', False))

def notify(method, signature, *args): call(RD, method, signature, session, {}, *args)
def move(x, y):
    # The portal refuses absolute positions beyond the announced (scaled) size although it takes real pixels: go the rest relatively.
    ax, ay = min(x, announced[0] - 1), min(y, announced[1] - 1)
    notify('NotifyPointerMotionAbsolute', '(oa{sv}udd)', node, float(ax), float(ay))
    if (ax, ay) != (x, y):
        scale = screen[0] / announced[0]; notify('NotifyPointerMotion', '(oa{sv}dd)', (x - ax) / scale, (y - ay) / scale)
def button(code, state): notify('NotifyPointerButton', '(oa{sv}iu)', code, state)
def key(sym, states=(1, 0)):
    for state in states: notify('NotifyKeyboardKeysym', '(oa{sv}iu)', sym, state)
def chord(syms):
    for s in syms: key(s, (1,))
    for s in reversed(syms): key(s, (0,))

def frame():
    pipe = Gst.parse_launch(f'pipewiresrc fd={os.dup(fd)} path={node} always-copy=true num-buffers=1 ! videoconvert ! video/x-raw,format=RGB ! fakesink name=sink enable-last-sample=true sync=false')
    pipe.set_state(Gst.State.PLAYING)
    message = pipe.get_bus().timed_pop_filtered(5 * Gst.SECOND, Gst.MessageType.EOS | Gst.MessageType.ERROR)
    sample = pipe.get_by_name('sink').get_property('last-sample'); pipe.set_state(Gst.State.NULL)
    if not sample: raise RuntimeError('no picture arrived' + (': ' + message.parse_error()[0].message if message and message.type == Gst.MessageType.ERROR else ' eos' if message else ' timeout'))
    caps = sample.get_caps().get_structure(0); return sample, (caps.get_value('width'), caps.get_value('height'))
def view(command):
    sample, size = frame(); scale = min(1.0, command['maxSide'] / max(size)); w, h = round(size[0] * scale), round(size[1] * scale)
    data = sample.get_buffer(); raw = data.extract_dup(0, data.get_size()); stride = (size[0] * 3 + 3) // 4 * 4
    picture = GdkPixbuf.Pixbuf.new_from_bytes(GLib.Bytes.new(raw), GdkPixbuf.Colorspace.RGB, False, 8, *size, stride)
    if (w, h) != size: picture = picture.scale_simple(w, h, GdkPixbuf.InterpType.BILINEAR)
    picture.savev(command['path'], 'png', [], [])
    return {'width': w, 'height': h, 'screen': list(size)}
def on_transfer(c, s, p, i, g, a):
    _, mime, serial = a.unpack()
    reply, fds = bus.call_with_unix_fd_list_sync(P, O, CL, 'SelectionWrite', V('(ou)', (session, serial)), None, 0, 5000, None, None)
    out = fds.get(reply.unpack()[0]); os.write(out, (clip['mine'] or '').encode()); os.close(out)
    call(CL, 'SelectionWriteDone', '(oub)', session, serial, True); clip['sent'] += 1
def offer(text): clip['mine'] = text; call(CL, 'SetSelection', '(oa{sv})', session, {'mime_types': V('as', TEXT)})
def read_clipboard():
    mime = next((m for m in TEXT if m in clip['offered']), None)
    if not mime or clip.get('own'): return None
    reply, fds = bus.call_with_unix_fd_list_sync(P, O, CL, 'SelectionRead', V('(os)', (session, mime)), None, 0, 5000, None, None)
    source = fds.get(reply.unpack()[0]); os.set_blocking(source, False); data = b''; end = time.monotonic() + 2
    while time.monotonic() < end:
        ctx.iteration(False)
        try: part = os.read(source, 65536)
        except BlockingIOError: time.sleep(0.005); continue
        if not part: break
        data += part
    os.close(source); return data.decode(errors='replace')
def type_text(command):
    before = read_clipboard(); offer(command['text']); wait(0.3); count = clip['sent']
    chord([0xffe3, ord('v')]); taken = wait(2.0, lambda: clip['sent'] > count); wait(0.2)
    offer(before if before is not None else ''); wait(0.3)
    return {'taken': taken, 'restored': before is not None}
def click(c):
    move(c['x'] - 1, c['y']); wait(0.03); move(c['x'], c['y']); wait(0.05)
    for _ in range(c['count']): button(c['button'], 1); wait(0.02); button(c['button'], 0); wait(0.05)
def drag(c):
    move(c['x'], c['y']); wait(0.05); button(272, 1); wait(0.1)
    for n in range(1, 11): move(c['x'] + (c['toX'] - c['x']) * n / 10, c['y'] + (c['toY'] - c['y']) * n / 10); wait(0.02)
    wait(0.1); button(272, 0)
def scroll(c): move(c['x'], c['y']); wait(0.05); notify('NotifyPointerAxisDiscrete', '(oa{sv}ui)', c['axis'], c['steps'])
DO = {'view': view, 'click': click, 'drag': drag, 'scroll': scroll, 'type': type_text, 'keys': lambda c: chord(c['keysyms'])}

def on_input(source, condition):
    line = sys.stdin.readline()
    if not line: finish('parentGone')
    command = json.loads(line)
    if command['do'] == 'end': finish('ended')
    try: say(id=command['id'], ok=True, **(DO[command['do']](command) or {}))
    except (GLib.Error, RuntimeError) as error: fail(str(error))
    return True
first = json.loads(sys.stdin.readline())
try: start(first.get('restoreToken'), first['promptSeconds'])
except (GLib.Error, RuntimeError) as error: fail(str(error))
GLib.io_add_watch(sys.stdin, GLib.IOCondition.IN | GLib.IOCondition.HUP, on_input); GLib.MainLoop().run()
