"""Full-screen test-owned window. Writes its state and events to the given file; closes itself after 45 s."""
import gi,json,sys
gi.require_version('Gtk','4.0')
from gi.repository import Gtk,GLib
f=open(sys.argv[1],'a',buffering=1)
def log(**k): f.write(json.dumps(k)+'\n')
def act(app):
    w=Gtk.ApplicationWindow(application=app,title='AutoByteus test window'); b=Gtk.Box(orientation=1,spacing=30); b.set_valign(3); w.set_child(b)
    b.append(Gtk.Label(label='AutoByteus test window. Click this text once to start the check,\nthen leave the mouse and keyboard alone for about 6 seconds. The window closes itself.'))
    btn=Gtk.Button(label='TEST BUTTON'); btn.set_size_request(400,120); btn.set_halign(3); b.append(btn); btn.connect('clicked',lambda *_:log(event='clicked'))
    e=Gtk.Entry(); e.set_size_request(600,60); e.set_halign(3); b.append(e); e.connect('changed',lambda x:log(event='text',value=x.get_text()))
    def state(*_):
        r={}
        for n,x in(('button',btn),('entry',e)):
            ok,q=x.compute_bounds(w); r[n]=[q.origin.x+q.size.width/2,q.origin.y+q.size.height/2]
        log(event='state',active=w.is_active(),fullscreen=w.is_fullscreen(),size=[w.get_width(),w.get_height()],**r); return True
    w.connect('notify::is-active',state); w.fullscreen(); w.present(); GLib.timeout_add(200,state); GLib.timeout_add_seconds(75,app.quit)
a=Gtk.Application(application_id='com.autobyteus.test.window',flags=32); a.connect('activate',act); a.run([])
