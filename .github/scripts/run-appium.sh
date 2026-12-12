#!/usr/bin/env bash
set -euo pipefail

# This script runs from tests/appium on an already booted emulator.
: "${APP_PATH:?APP_PATH must point to an existing StockPilot APK}"
mkdir -p device-diagnostics
trap 'adb logcat -d -v threadtime > device-diagnostics/logcat.txt 2>&1 || true; adb shell dumpsys activity activities > device-diagnostics/activity.txt 2>&1 || true' EXIT

adb logcat -c
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell wm size 720x1280
adb shell wm density 320
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 0
adb shell settings put secure show_ime_with_hard_keyboard 0
adb install -r "$APP_PATH"
adb shell dumpsys package com.stockpilot.b2b > device-diagnostics/package.txt
if grep -q 'DEBUGGABLE' device-diagnostics/package.txt; then
  echo '::error::Release validation requires a non-debuggable APK.'
  exit 1
fi

# Reconnect the CI emulator's Wi-Fi, then wait for Android to validate the network.
adb shell svc wifi disable
adb shell svc wifi enable
adb shell svc data enable
node ../mobilewright/scripts/check-network.mjs

# The APK is installed once above; each test clears app data itself.
unset APP_PATH
export ANDROID_SERIAL="$(adb get-serialno)"
case "${TEST_SUITE:-regression}" in
  smoke) npm run test:smoke ;;
  regression) npm test ;;
  *) echo '::error::Unknown test suite.'; exit 1 ;;
esac
