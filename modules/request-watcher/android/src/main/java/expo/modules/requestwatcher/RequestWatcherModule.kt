package expo.modules.requestwatcher

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class RequestWatcherModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("No React context")

  override fun definition() = ModuleDefinition {
    Name("RequestWatcher")

    /** Saves the settings and (re)schedules the background checks. */
    Function("configure") { config: Map<String, Any?> ->
      val prefs = WatcherPrefs(context)
      (config["serverUrl"] as? String)?.let { prefs.serverUrl = it }
      (config["enabled"] as? Boolean)?.let { prefs.enabled = it }
      (config["notifyNew"] as? Boolean)?.let { prefs.notifyNew = it }
      (config["pendingOnly"] as? Boolean)?.let { prefs.pendingOnly = it }
      (config["notifyStatus"] as? Boolean)?.let { prefs.notifyStatus = it }
      (config["mode"] as? String)?.let { prefs.mode = it }
      CheckScheduler.schedule(context)
    }

    /** Forget what has been seen (next check primes without notifying). */
    Function("resetState") {
      WatcherPrefs(context).resetState()
    }

    /** Forget only the approved/declined tracking. */
    Function("resetStatusState") {
      WatcherPrefs(context).statusMap = null
    }

    AsyncFunction("checkNow") {
      RequestChecker.check(context)
    }

    Function("getStatus") {
      val prefs = WatcherPrefs(context)
      val pm = context.getSystemService(PowerManager::class.java)
      mapOf(
        "enabled" to prefs.enabled,
        "mode" to prefs.mode,
        "lastCheck" to prefs.lastCheck.toDouble(),
        "lastCheckText" to RequestChecker.formatTime(prefs.lastCheck),
        "lastResult" to prefs.lastResult,
        "exactAlarms" to CheckScheduler.canUseExact(context),
        "batteryUnrestricted" to (pm?.isIgnoringBatteryOptimizations(context.packageName) ?: false)
      )
    }

    /** Opens the app's system settings page (Battery -> Unrestricted). */
    Function("openBatterySettings") {
      val ctx = context
      val intent = try {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${ctx.packageName}"))
      } catch (e: Exception) {
        Intent(Settings.ACTION_SETTINGS)
      }
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(intent)
    }

    /** Android 12 only: exact alarm permission page. */
    Function("openExactAlarmSettings") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${context.packageName}"))
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
    }
  }
}
