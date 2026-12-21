set -x
P=dev.seerr.mobileapp
adb install -r plex-request-v0.12.0.apk
adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER $P
adb shell cmd package resolve-activity --brief -c android.intent.category.LEANBACK_LAUNCHER $P
adb shell dumpsys package $P | grep -A3 -i "android.intent.action.MAIN" | head -20
adb logcat -c
adb shell monkey -p $P 1
sleep 30
adb shell pidof $P || echo "APP NOT RUNNING"
adb logcat -d -b crash > crash.txt
adb logcat -d > logcat.txt
adb exec-out screencap -p > screen.png
echo "===== CRASH BUFFER ====="; cat crash.txt
echo "===== APP LOG ====="
PIDS=$(grep -o "Start proc [0-9]*:$P" logcat.txt | grep -o "[0-9]*" | tr '\n' '|' | sed 's/|$//')
echo "pids: $PIDS"
grep -E "AndroidRuntime|ReactNativeJS|$P|FATAL|libc  " logcat.txt | grep -v "^.*keystore" | tail -200
