package expo.modules.requestwatcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Restarts the checks after a reboot or an app update - no need to open the app. */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    when (intent?.action) {
      Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED ->
        CheckScheduler.schedule(context.applicationContext)
    }
  }
}
