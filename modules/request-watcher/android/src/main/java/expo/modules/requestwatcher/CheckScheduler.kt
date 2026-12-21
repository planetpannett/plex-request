package expo.modules.requestwatcher

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock

/**
 * Schedules the next background check with AlarmManager. "Allow while idle"
 * alarms still fire when the phone is asleep (Android may space them out to
 * roughly every 9-15 minutes in deep sleep).
 */
object CheckScheduler {
  private const val INSTANT_MS = 60_000L
  private const val SAVER_MS = 15 * 60_000L

  private fun pendingIntent(context: Context): PendingIntent {
    val intent = Intent(context, CheckAlarmReceiver::class.java)
    return PendingIntent.getBroadcast(
      context, 4711, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun canUseExact(context: Context): Boolean {
    val am = context.getSystemService(AlarmManager::class.java) ?: return false
    return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
  }

  /** Schedules (or cancels) the next check to match the saved settings. */
  fun schedule(context: Context) {
    val ctx = context.applicationContext
    val am = ctx.getSystemService(AlarmManager::class.java) ?: return
    val prefs = WatcherPrefs(ctx)
    val pi = pendingIntent(ctx)
    if (!prefs.enabled || prefs.serverUrl.isEmpty()) {
      am.cancel(pi)
      return
    }
    val instant = prefs.mode != "saver"
    val at = SystemClock.elapsedRealtime() + if (instant) INSTANT_MS else SAVER_MS
    try {
      if (instant && canUseExact(ctx)) {
        am.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi)
      } else {
        am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi)
      }
    } catch (e: SecurityException) {
      am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi)
    }
  }

  fun cancel(context: Context) {
    val ctx = context.applicationContext
    ctx.getSystemService(AlarmManager::class.java)?.cancel(pendingIntent(ctx))
  }
}
