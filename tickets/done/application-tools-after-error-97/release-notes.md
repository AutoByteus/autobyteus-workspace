# Application tools stay usable after an error

## Fixes

- An installed application's own tools keep working after an error in its run. Before, one error, in a team even a short loss of connection that mended by itself, made AutoByteus refuse every application tool of that run.
- An error a runtime recovers from within a turn is no longer reported to the application as a failed run.
- A run that failed and then works again counts as attached again, without any step from you. Applications do not need an update, and runs already marked as failed work again.
- An AutoByteus agent whose turn stops on an internal error (for example its memory file cannot be written) now shows a failed turn and answers your next message. Before, it stayed "working" and answered nothing more.

## For application authors

- `RUN_FAILED` now means a real failure. The binding status `FAILED` is not the run's end: it becomes `ATTACHED` again when the run works again, without an event.
