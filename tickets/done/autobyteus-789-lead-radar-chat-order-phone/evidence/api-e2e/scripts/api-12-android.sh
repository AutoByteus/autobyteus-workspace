#!/bin/bash
set -eu
export ANDROID_HOME="$HOME/Library/Android/sdk"
R=/private/tmp/api789
port=5622
export ANDROID_SERIAL=emulator-$port
avd=api789_test35
adb(){ "$ANDROID_HOME/platform-tools/adb" -s "$ANDROID_SERIAL" "$@"; }
case "$1" in
build)
  cd autobyteus-android && ./gradlew --no-daemon --max-workers=1 :app:assembleDebug ;;
create)
  echo 'no' | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd --name "$avd" -k 'system-images;android-35;google_apis_playstore;arm64-v8a' -d pixel_7
  exec "$ANDROID_HOME/emulator/emulator" -avd "$avd" -port "$port" -no-window -no-snapshot -no-boot-anim -no-audio -cores 2 ;;
install)
  adb wait-for-device
  test "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1
  adb shell wm density 480
  adb shell wm size 1170x2532
  adb shell settings put system screen_off_timeout 3600000
  adb shell input keyevent 82
  adb install -r autobyteus-android/app/build/outputs/apk/debug/app-debug.apk ;;
remove)
  test "$(adb emu avd name | head -1 | tr -d '\r')" = "$avd" && adb emu kill ;;
delete)
  "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" delete avd -n "$avd" ;;
esac
