# Evidence: probe runs

`runs.txt`: one line per run, in order: label, exit code, seconds. The base runs have plain labels; `o-*` are the other fixture probes checked for the same gap. Labels ending in `-p`, `-p1`… and `ext-full` are temporary copies with only the change that the notes name; the copies are removed.

| Label | Probe |
| --- | --- |
| `nav`, `mention`, `sysinst`, `sibling`, `dock`, `codexfail`, `notice`, `teamdetail`, `fresh`, `existing`, `menusup`, `interrupt`, `diagram` | The named probe at the base |
| `headerlinks`, `fullmode` | Google Chrome 159, base |
| `hl-cft`, `fm-cft` | Chromium 145 (allows full screen), base |
| `hl-p1` to `hl-p8` | Header and links: older SDK; full-screen stand-in at once (`p2` to `p4`) and a frame later (`p5` on); measurements for P-3 and D-4. All reach the closing check from `p5` on |
| `fm-p1`, `fm-p2` | Full mode with the FM-01 text: real full screen, stand-in |
| `dz-p`, `dz-p1` to `dz-p3`, `dz-q` | Diagram with the focus wait of BR-008; BR-002 then fails warm |
| `int-p`, `not-p` | The refused request's address |
| `pdf-p` | `search-pdf-preview` with its folder created |
| `extpage` | `extensions-page` without its required argument |
| `ext-d`, `ext-d2`, `ext-full` | `extensions-page`: measurements for D-5 and P-4; then the full run |
