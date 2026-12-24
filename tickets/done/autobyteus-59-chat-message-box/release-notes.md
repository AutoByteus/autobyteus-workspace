## Fixed

- The message box in an application's built-in chat no longer shows a scrollbar while what you
  typed fits, also on scaled screens and when zoomed. It still grows line by line, and scrolls only
  when the text passes its largest height.

## Good to know

- An application shows the fix once its publisher rebuilds it with application SDK 0.6.1 or later.
  Applications already installed keep the old message box until then.
- Checked on Linux in Chrome and in Safari's engine. Not run on a physical scaled screen, macOS,
  Windows or a real iPhone.
- On the phone web app, a send that is refused after you left the application still comes back into
  a one-line box with a scrollbar until your next key press, as before.
