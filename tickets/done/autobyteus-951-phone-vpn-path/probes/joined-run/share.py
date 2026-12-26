# share.py <file>: shares the file's text to the AutoByteus app, without printing it.
import os, shlex, subprocess, sys
adb = os.path.expanduser("~/Library/Android/sdk/platform-tools/adb")
text = open(sys.argv[1]).read().strip()
cmd = "am start -W -n org.autobyteus.mobile/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT " + shlex.quote(text)
out = subprocess.run([adb, "-s", "emulator-5554", "shell", cmd], capture_output=True, text=True).stdout
print("shared:", "Status: ok" in out)
