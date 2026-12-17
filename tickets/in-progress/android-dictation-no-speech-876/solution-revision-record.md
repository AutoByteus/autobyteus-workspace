# Solution Revision Record: autobyteus-876

## Revision Index

| Revision | Phase | Trigger | Prior status | Current status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline after the investigation | N/A | Approved | UC-001…006, REQ-001…006, AC-001…007, DEC-001, DEC-002 | Cause isolated; requirements approved within the direction |

## Revision Entries

### SR-001: "No speech detected" is the transcription server's level gate, plus silenced-microphone detection

- **Classification:** Initial Baseline.
- **Trigger:** Task autobyteus-876 (High), with the founder's comment of 2026-12-17.
- **Evidence:**
  - The real route is confirmed read-only: phone → `docker-8001` → Voice Input 2.0.1 Other server → this Mac's shared Built-in server.
  - The Mac's metadata log shows 5 s recordings answered `ok` at the time of the notices.
  - The runtime's whole-clip RMS < 120 gate judges CDD-level Android speech "silent" (Measured, `gate.py`).
  - The model transcribes that speech correctly when the gate lets it through (Measured, `model.py`).
  - Without a filter the model invents text on noise. Its `no_speech_prob`/`compression_ratio` separate speech from every noise tested, where a level threshold does not (Measured, `segments.py`).
- **Intended behavior changed:** Yes.
  - Normal Android speech is transcribed (REQ-001).
  - A silenced microphone is reported as unavailable (REQ-003).
  - The metadata log distinguishes outcomes (REQ-004).
- **Preserved:** the no-speech outcome for real silence (REQ-002), the 848/853 contracts, the texts and drafts (REQ-006).
- **Approval:** Solution Designer within the direction (the founder approved the investigation and the fix); the founder is informed in the conversation of 2026-12-17. Baseline: requirements-doc SR-001.
- **Design:** next. Release is DEC-002, Needs user at delivery.
- **Remaining gaps:**
  - physical Android coverage (DEC-001);
  - the faster-whisper (Linux) behavior, to verify in design.
