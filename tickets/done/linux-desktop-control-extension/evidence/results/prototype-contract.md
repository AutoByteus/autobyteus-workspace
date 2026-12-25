# Contract prototype results (2026-12-24, test desktop, GNOME Shell 50.1)
Programs: `../gnome-lab/desktop_session.py` (the session program), driven by `drive.py`/`mapped.py`; `pad.py` logs exact clicks; `fakelock.py` stands in for the lock.
| Check | Result |
| --- | --- |
| Main flow after approval: picture, 2 clicks, typed text, scroll | One click logged once; `Grüße 你好 ^`~@€ zwei` exact; scrolled. Picture in 0.06 s; a new session ready in 0.65 to 0.8 s including the warm-up |
| P1 prompt not answered in time | After the 12 s limit the request is withdrawn and the window closes; reason `noAnswer` |
| P2 clipboard | "users own text" copied, agent typed "agent secret", session ended; a later paste gave "users own text" |
| P3 lock during a session, simulated (lock service answers active + GNOME Shell's own inhibit call) | Session closes, reason `locked`; a start while locked is refused in 0.11 s; after unlock it starts without a prompt |
| P3 top-bar stop | Reason `stopped`. First attempt called a lock `stopped` because the lock service was not allowed to auto-start: it must be |
| P4 scaling, screen 2560x1600 | FIRST FAILED: at 1.25 a click at (200,100) landed at (160,80). GNOME takes positions in the frame's real pixels, announces the scaled size, and the portal refuses positions beyond the announced size ("Invalid position"). With frame size from the picture itself and the rest of the way by relative motion: 4 of 4 points exact at scales 1, 1.25 and 2 |
| P5 German layout by key symbols | `^` and backquote dropped, all others arrive; by paste all arrive |
| P6 helper's end | Closed stdin: ends. Parent killed: FIRST FAILED (reporting to the broken pipe raised, session stayed open); fixed, ends |
| Paste with no text field focused | `taken: false` after 2 s, so it can be refused instead of reported done |
| Input and GNOME's idle time | Input resets it (4382 ms to 323 ms), so the screen does not lock while an agent acts |
| SR-003: remember off / clipboard off / all three off | `incomplete` with exactly those names; a token only when remember was on |
| SR-003: permission deleted, then a tool's start | `permissionGone` (printed as `notAllowed` by the prototype) in 0.1 s, no window |
| SR-003: restore time | 0.011 to 0.018 s idle, 0.028 to 0.104 s under load (10 runs each) |
| SR-003: stop while a command is about to fail | `stopped` |
| SR-003: permission store halted | `failed` after 2 s |
| SR-003: helper killed | Sessions 1 → 0 within 0.5 s |
| SR-003: GNOME Shell ended | `failed`, "the desktop session ended" |
| SR-003: shared screen gone | Session: no picture, `failed`. Next start: no window, no stream, store entry emptied, `screenGone` also after the screen is back |

Not run: a real lock with a login manager; several screens; the parent as Node (Python driver used, same pipes).
Test desktop variants: scaling with `--virtual-monitor 2560x1600` and `gdctl set … --scale`; the lock with `gnome-shell --unsafe-mode`, both in `start.sh`. `up.sh` mounts the folder with the programs at `/share`; adapt its path.
