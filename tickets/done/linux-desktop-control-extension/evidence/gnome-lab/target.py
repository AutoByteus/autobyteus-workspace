import gi,json
gi.require_version('Gtk','4.0'); gi.require_version('Gdk','4.0')
from gi.repository import Gtk,Gdk,GLib
def log(**k): open('/tmp/target.log','a').write(json.dumps(k,ensure_ascii=False)+'\n')
def act(app):
    w=Gtk.ApplicationWindow(application=app,title='AB60 TEST TARGET'); w.maximize()
    b=Gtk.Box(orientation=1,spacing=20); w.set_child(b)
    btn=Gtk.Button(label='TARGET BUTTON'); btn.set_size_request(300,100); btn.set_halign(3); b.append(btn)
    btn.connect('clicked',lambda *_:log(event='clicked'))
    e=Gtk.Entry(); e.set_halign(3); e.set_size_request(600,60); b.append(e)
    e.connect('changed',lambda x:log(event='text',value=x.get_text()))
    s=Gtk.ScrolledWindow(); s.set_vexpand(True); t=Gtk.Label(label='\n'.join(f'line {i}' for i in range(200))); s.set_child(t); b.append(s)
    s.get_vadjustment().connect('value-changed',lambda a:log(event='scroll',value=a.get_value()))
    w.present()
    def pos():
        for n,x in(('button',btn),('entry',e),('scroll',s)):
            ok,r=x.compute_bounds(w); log(event='bounds',name=n,x=r.origin.x+r.size.width/2,y=r.origin.y+r.size.height/2)
        return False
    GLib.timeout_add(1500,pos)
a=Gtk.Application(application_id='test.ab60.target'); a.connect('activate',act); a.run()
