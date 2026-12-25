#!/bin/bash
# Builds the two test apps into the given folder with the SDK's build tools. Nothing is installed.
set -euo pipefail
out="${1:?usage: build.sh <output folder>}"
here="$(cd "$(dirname "$0")" && pwd)"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
mkdir -p "$out"
[[ -f "$out/test.keystore" ]] || keytool -genkeypair -keystore "$out/test.keystore" -storepass testtest -keypass testtest \
  -alias test -keyalg RSA -keysize 2048 -validity 30 -dname "CN=test" >/dev/null 2>&1
for app in vpnmaker viewer; do
  work="$out/$app"
  mkdir -p "$work/classes" "$work/dex"
  javac -nowarn --release 17 -classpath "$platform" -d "$work/classes" $(find "$here/$app/src" -name '*.java')
  "$tools/d8" --min-api 26 --lib "$platform" --output "$work/dex" $(find "$work/classes" -name '*.class')
  "$tools/aapt2" link --manifest "$here/$app/AndroidManifest.xml" -I "$platform" -o "$work/unsigned.apk"
  (cd "$work/dex" && zip -q "$work/unsigned.apk" classes.dex)
  "$tools/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
  "$tools/apksigner" sign --ks "$out/test.keystore" --ks-pass pass:testtest --out "$out/$app.apk" "$work/aligned.apk"
  echo "built $out/$app.apk"
done
