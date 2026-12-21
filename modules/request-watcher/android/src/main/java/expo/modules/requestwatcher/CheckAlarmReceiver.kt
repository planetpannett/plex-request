package expo.modules.requestwatcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Fired by the alarm: runs one check off the main thread, then schedules the next. */
class CheckAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val pending = goAsync()
    val app = context.applicationContext
    Thread {
      try {
        // Schedule the next one first so a slow/failed check never breaks the chain
        CheckScheduler.schedule(app)
        RequestChecker.check(app)
      } finally {
        pending.finish()
      }
    }.start()
  }
}
