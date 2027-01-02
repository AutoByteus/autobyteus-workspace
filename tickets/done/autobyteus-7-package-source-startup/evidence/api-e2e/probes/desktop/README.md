# Desktop journey scripts (API-21 to API-26)

Replace <worktree>, <scratch> and <home>. Own display: `Xvnc :87 -SecurityTypes None -rfbport=-1 -rfbunixpath <scratch>/desk/x/rfb.sock -nolisten tcp`.
Order: instance.sh start --app <extracted app>/autobyteus --data-root <dir> -> drive.sh <controlPort> -> step.sh <case> <<'JS' ... JS.
The steps each journey ran, with their output, are in ../../API-2x-steps.log.
