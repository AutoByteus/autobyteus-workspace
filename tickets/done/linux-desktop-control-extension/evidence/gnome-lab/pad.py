"""Test-owned full-screen window that logs exact pointer clicks."""
import gi; gi.require_version('Gtk','4.0')
from gi.repository import Gtk
def act(a):
    w=Gtk.ApplicationWindow(application=a,title='PAD'); d=Gtk.DrawingArea(); g=Gtk.GestureClick(); 
    g.connect('pressed',lambda g,n,x,y:print('click',n,round(x,1),round(y,1),'of',d.get_width(),d.get_height(),flush=True)); d.add_controller(g); w.set_child(d); w.fullscreen(); w.present()
a=Gtk.Application(application_id='lab.pad'); a.connect('activate',act); a.run()
