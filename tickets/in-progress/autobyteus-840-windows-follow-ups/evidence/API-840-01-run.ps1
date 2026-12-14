$env:ELECTRON_RUN_AS_NODE='1'
$d = 'D:\autobyteus-test\clean792\840'
try { & 'D:\Program Files\AutoByteus\AutoByteus.exe' "$d\test-840.js" 'D:\Program Files\AutoByteus\resources\app.asar\dist\electron\windows\wslHost.js' 2>&1 | Out-File -Encoding utf8 "$d\out.log" }
finally { & "$env:SystemRoot\System32\shutdown.exe" /a 2>&1 | Out-File -Append -Encoding utf8 "$d\out.log" }
'done' | Out-File "$d\done.txt"
