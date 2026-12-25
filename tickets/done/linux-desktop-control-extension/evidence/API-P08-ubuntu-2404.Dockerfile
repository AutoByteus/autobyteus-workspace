# The test desktop of Desktop Control's live tests: a headless GNOME on Wayland with its portals, nothing of the host's.
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    gnome-shell gnome-session-common xdg-desktop-portal xdg-desktop-portal-gnome xdg-desktop-portal-gtk \
    pipewire wireplumber gstreamer1.0-pipewire gstreamer1.0-plugins-base gstreamer1.0-plugins-good \
    python3-gi python3-dbus python3-dbusmock gir1.2-gtk-4.0 gir1.2-gst-plugins-base-1.0 \
    dbus dbus-x11 dbus-user-session systemd libgl1-mesa-dri fonts-dejavu-core adwaita-icon-theme wl-clipboard procps \
  && apt-get clean
RUN useradd -m -u 1500 tester
