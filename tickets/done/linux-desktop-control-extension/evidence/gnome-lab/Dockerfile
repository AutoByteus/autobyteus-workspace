FROM ubuntu:26.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends gnome-shell xdg-desktop-portal xdg-desktop-portal-gnome xdg-desktop-portal-gtk pipewire wireplumber gstreamer1.0-pipewire gstreamer1.0-plugins-base gstreamer1.0-plugins-good python3-gi python3-dbus gir1.2-gtk-4.0 gir1.2-gtk-3.0 gir1.2-gst-plugins-base-1.0 gir1.2-atspi-2.0 at-spi2-core dbus dbus-x11 dbus-user-session systemd systemd-sysv libgl1-mesa-dri mesa-utils fonts-dejavu-core gnome-session-common adwaita-icon-theme xterm wl-clipboard procps python3-pil && apt-get clean
RUN useradd -m -u 1500 tester
RUN apt-get install -y --no-install-recommends python3-dbusmock gnome-text-editor fonts-noto-cjk gir1.2-gtk4layershell-1.0 || apt-get install -y --no-install-recommends python3-dbusmock gnome-text-editor
