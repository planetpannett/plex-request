#!/usr/bin/env bash
# Installs the APK on the emulator, opens Plex Request and fails if it crashes.
set -u
APK="$1"
P=dev.seerr.mobileapp
adb install -r "$APK" || exit 1
adb logcat -c
adb shell monkey -p "$P" 1 >/dev/null
sleep 30
adb logcat -d -b crash > crash.txt
adb logcat -d > logcat.txt
adb exec-out screencap -p > screen.png
if ! adb shell pidof "$P" >/dev/null || grep -q "Process: $P" crash.txt; then
  echo "::error::Plex Request crashed or closed on launch"
  cat crash.txt
  grep -E "ReactNativeJS|AndroidRuntime" logcat.txt | tail -80
  exit 1
fi
echo "Plex Request opened and is still running after 30 seconds."
grep -E "ReactNativeJS.*(Error|error)" logcat.txt | tail -20 || true
