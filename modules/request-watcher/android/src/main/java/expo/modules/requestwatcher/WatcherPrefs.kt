package expo.modules.requestwatcher

import android.content.Context
import android.content.SharedPreferences

/** Settings (written from the app) and checker state, kept natively so the
 *  checks work while the app's JavaScript isn't running. */
class WatcherPrefs(context: Context) {
  private val prefs: SharedPreferences =
    context.applicationContext.getSharedPreferences(NAME, Context.MODE_PRIVATE)

  var serverUrl: String
    get() = prefs.getString("serverUrl", "") ?: ""
    set(v) = prefs.edit().putString("serverUrl", v).apply()

  var enabled: Boolean
    get() = prefs.getBoolean("enabled", false)
    set(v) = prefs.edit().putBoolean("enabled", v).apply()

  var notifyNew: Boolean
    get() = prefs.getBoolean("notifyNew", true)
    set(v) = prefs.edit().putBoolean("notifyNew", v).apply()

  var pendingOnly: Boolean
    get() = prefs.getBoolean("pendingOnly", false)
    set(v) = prefs.edit().putBoolean("pendingOnly", v).apply()

  var notifyStatus: Boolean
    get() = prefs.getBoolean("notifyStatus", true)
    set(v) = prefs.edit().putBoolean("notifyStatus", v).apply()

  /** "instant" (every minute) or "saver" (about every 15 minutes) */
  var mode: String
    get() = prefs.getString("mode", "instant") ?: "instant"
    set(v) = prefs.edit().putString("mode", v).apply()

  /** Newest request id already seen; -1 = not primed yet */
  var lastId: Long
    get() = prefs.getLong("lastId", -1L)
    set(v) = prefs.edit().putLong("lastId", v).apply()

  /** JSON object {requestId: status} of your own recent requests; null = not primed */
  var statusMap: String?
    get() = prefs.getString("statusMap", null)
    set(v) = prefs.edit().putString("statusMap", v).apply()

  var lastCheck: Long
    get() = prefs.getLong("lastCheck", 0L)
    set(v) = prefs.edit().putLong("lastCheck", v).apply()

  var lastResult: String
    get() = prefs.getString("lastResult", "") ?: ""
    set(v) = prefs.edit().putString("lastResult", v).apply()

  fun resetState() {
    prefs.edit().remove("lastId").remove("statusMap").apply()
  }

  companion object {
    const val NAME = "seerr_request_watcher"
  }
}
