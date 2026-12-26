# Prototype results, 2026-12-26 (Node 22.23.2, scratch copy of a7fef927d4)

## The released code (v1.5.21-beta.14) with an entry that has `requires`: lists, installs, updates, installs again
```
 ✓ tests/unit/extensions/proto-older.test.ts (1 test) 89ms
      Tests  1 passed (1)
```

## The prototype: real ExtensionManager, test-signed catalog. Columns: an extension without the field | Desktop Control in the list | Install | how often the version was read
```
GNOME 50.1 Wayland: notInstalled | notInstalled  | installs -> installed | version read 1x
GNOME 48.0 Wayland: notInstalled | notInstalled  | installs -> installed | version read 1x
GNOME 46.0 Wayland: notInstalled | notAvailableHere desktop | EXTENSION_NOT_AVAILABLE: Desktop Control works on GNOME 48 or newer with Wayland. This computer runs GNOME 46.0 with Wayland. | version read 1x
GNOME 50.1 X11: notInstalled | notAvailableHere desktop | EXTENSION_NOT_AVAILABLE: Desktop Control works on GNOME 48 or newer with Wayland. This computer runs GNOME 50.1 with X11. | version read 1x
KDE Wayland: notInstalled | notAvailableHere desktop | EXTENSION_NOT_AVAILABLE: Desktop Control works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland. | version read 0x
Budgie Wayland: notInstalled | notAvailableHere desktop | EXTENSION_NOT_AVAILABLE: Desktop Control works on GNOME 48 or newer with Wayland. This computer runs Budgie with Wayland. | version read 6x
no desktop: notInstalled | notAvailableHere desktop | EXTENSION_NOT_AVAILABLE: Desktop Control works on GNOME 48 or newer with Wayland. AutoByteus runs here without a desktop. | version read 0x
container: notInstalled | notAvailableHere container | EXTENSION_NOT_AVAILABLE: Desktop Control works for AutoByteus running directly on a computer, not in a container. | version read 0x
macOS: notInstalled | notInstalled  | installs -> installed | version read 0x
no field, KDE: notInstalled | notInstalled  | installs -> installed | version read 0x
unknown key: notInstalled | notAvailableHere newerAutoByteus | EXTENSION_NOT_AVAILABLE: Desktop Control 1.0.0 needs a newer AutoByteus. | version read 1x
not an object: notInstalled | notAvailableHere newerAutoByteus | EXTENSION_NOT_AVAILABLE: Desktop Control 1.0.0 needs a newer AutoByteus. | version read 1x
unknown KDE form, on KDE: notInstalled | notAvailableHere newerAutoByteus | EXTENSION_NOT_AVAILABLE: Desktop Control 1.0.0 needs a newer AutoByteus. | version read 0x
unknown KDE form, on GNOME: notInstalled | notInstalled  | installs -> installed | version read 1x
empty list: notInstalled | notAvailableHere newerAutoByteus | EXTENSION_NOT_AVAILABLE: Desktop Control 1.0.0 needs a newer AutoByteus. | version read 1x
 ✓ tests/unit/extensions/extension-manager.test.ts (42 tests) 1916ms
 ✓ tests/unit/extensions/proto-new.test.ts (1 test) 193ms
 ✓ tests/unit/extensions/extension-availability.test.ts (12 tests) 8ms
      Tests  55 passed (55)
```

The count holds only for a stand-in that answers at once; see `architecture-review/results.md`. "AutoByteus runs here
without a desktop." became "AutoByteus does not see a desktop here." in SR-003.

## The desktop reader with the real `gnome-shell`

| Where | Variables | Read | Time |
| --- | --- | --- | --- |
| This host, clean environment without a display | `ubuntu:GNOME`, `wayland` | GNOME 50.1, Wayland: fits | 24 ms |
| This host | none | no desktop | 0 ms |
| Container with GNOME 50 (`desktop-control-live`) | `ubuntu:GNOME`, `wayland` | GNOME 50.1, Wayland: fits | 32 ms |
| Container Ubuntu 24.04, `gnome-shell` installed | `ubuntu:GNOME`, `wayland` | GNOME 46.0, Wayland: does not fit | 25 ms |
| Same | `ubuntu:GNOME`, `x11` | GNOME 46.0, X11: does not fit | 28 ms |
| Same | `KDE`, `wayland` | KDE: does not fit | 0 ms |

Session files in Ubuntu 26.04's packages: KDE `DesktopNames=KDE` (plasma-session-wayland 6.6.7), Budgie `DesktopNames=Budgie` (budgie-core 10.10.2).
