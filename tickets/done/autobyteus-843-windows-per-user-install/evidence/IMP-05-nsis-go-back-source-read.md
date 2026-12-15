# IMP-05 — the go-back from a page creator, read in the NSIS 3.04 source (not run)

- What: why `SendMessage $HWNDPARENT 0x408 -1 0` followed by `Abort` in a `Page custom` creator lands on the previous page once.
- Source read: NSIS 3.04 (electron-builder ships NSIS 3.0.4.1), `Source/exehead/Ui.c` and `Source/script.cpp`, fetched with `curl -sL https://sources.debian.org/data/main/n/nsis/3.04-1/Source/exehead/Ui.c` (and `.../script.cpp`) on 2026-12-15 into a scratch folder and read; nothing was executed.
- Environment: macOS 26.5.2, read-only.

## The lines that decide it (`Ui.c`, `DialogProc`)

```c
static int m_page=-1,m_retcode,m_delta;                       // l.57: shared by every call of DialogProc
...
if (uMsg == WM_INITDIALOG || uMsg == WM_NOTIFY_OUTER_NEXT) {  // l.495: 0x408 is WM_NOTIFY_OUTER_NEXT
  ...
  m_delta = (int) wParam;                                      // l.513: 1 = next, -1 = back
  this_page=g_pages+m_page;
  if (m_page>=0) {
    if (m_delta==1) if (ExecuteCodeSegment(this_page->leavefunc,NULL)) {...}   // l.537: a leave function only when going forward
    // if the last page was a custom page, wait for it to finish by itself. ...
    if (!this_page->dlg_id) return 0;                          // l.546: a custom page has no dialog id
  }
nextPage:
  m_page+=m_delta;                                             // l.552
  this_page+=m_delta;
  ...
  // custom page or user used abort in prefunc
  if (ExecuteCodeSegment(this_page->prefunc, NULL) || !this_page->dlg_id) {   // l.611: the creator is the prefunc
    goto nextPage;                                             // l.612: Abort goes on in the direction m_delta now holds
  }
```

`script.cpp` l.995-1010: for `Page custom`, the creator function is stored as `prefunc`; no `dlg_id` is set.

## What follows for `abtFolderCheck`

1. The person clicks Install on the folder page: `m_delta = 1`, `m_page` becomes the check page, its creator runs (inside the first `DialogProc` call).
2. On refusal the creator sends 0x408 with -1. That nested `DialogProc` call sets `m_delta = -1`, finds the current page is a custom page (`dlg_id == 0`) and **returns at l.546**: it changes no page.
3. The creator ends with `Abort`. The first call takes `goto nextPage` with `m_delta` now -1: `m_page` goes back by one, to the folder page, which is shown again.
4. On success the creator only calls `Abort` with `m_delta` still 1: the page is skipped forward to the install page.

So the `Abort` must be the creator's last statement (nothing after it, as the design says), and the message must be sent while the check page is the current page, which it is inside its own creator. This is a reading of the source, not a run: AC-2 on the Windows runner is the proof.
