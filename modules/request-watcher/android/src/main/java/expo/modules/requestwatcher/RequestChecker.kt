package expo.modules.requestwatcher

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.webkit.CookieManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Talks to the Seerr server and posts notifications. Pure native code, so it
 * works while the app is closed (React Native pauses JavaScript timers and
 * network callbacks in the background).
 */
object RequestChecker {
  private const val CHANNEL_NEW = "new-requests"
  private const val CHANNEL_STATUS = "request-updates"
  private const val STATUS_PENDING = 1
  private const val STATUS_APPROVED = 2
  private const val STATUS_DECLINED = 3
  private const val MAX_PER_CHECK = 5
  private const val TIMEOUT_MS = 10_000

  private val lock = Any()

  /** Runs one check. Returns a short human-readable result. Never throws. */
  fun check(context: Context): String = synchronized(lock) {
    val prefs = WatcherPrefs(context)
    val result = try {
      doCheck(context.applicationContext, prefs)
    } catch (e: Exception) {
      "Error: ${e.javaClass.simpleName}${e.message?.let { " - $it" } ?: ""}"
    }
    prefs.lastCheck = System.currentTimeMillis()
    prefs.lastResult = result
    result
  }

  private fun doCheck(context: Context, prefs: WatcherPrefs): String {
    if (!prefs.enabled) return "Notifications are off"
    val server = prefs.serverUrl.trimEnd('/')
    if (server.isEmpty()) return "No server set"

    val me = try {
      JSONObject(get(server, "/api/v1/auth/me"))
    } catch (e: HttpError) {
      return if (e.code == 401 || e.code == 403) "Not logged in (${e.code})" else "Server error ${e.code}"
    } catch (e: Exception) {
      return "Server unreachable: ${e.javaClass.simpleName}"
    }
    val myId = me.optInt("id", -1)
    if (myId < 0) return "Not logged in"

    ensureChannels(context)
    var shown = 0
    if (prefs.notifyNew) shown += checkNewRequests(context, prefs, server, myId)
    if (prefs.notifyStatus) shown += checkStatusChanges(context, prefs, server, myId)
    return if (shown == 0) "OK - nothing new" else "OK - $shown notification(s)"
  }

  // ------------------------------------------------------------ new requests

  private fun checkNewRequests(context: Context, prefs: WatcherPrefs, server: String, myId: Int): Int {
    val results = JSONObject(
      get(server, "/api/v1/request?take=20&skip=0&filter=all&sort=added&sortDirection=desc")
    ).optJSONArray("results") ?: JSONArray()

    var newestId = 0L
    for (i in 0 until results.length()) {
      newestId = maxOf(newestId, results.getJSONObject(i).optLong("id"))
    }
    val lastId = prefs.lastId
    if (lastId < 0) {
      prefs.lastId = newestId // first run: remember, don't notify old ones
      return 0
    }
    if (newestId > lastId) prefs.lastId = newestId

    val fresh = mutableListOf<JSONObject>()
    for (i in 0 until results.length()) {
      val r = results.getJSONObject(i)
      if (r.optLong("id") <= lastId) continue
      if (r.optJSONObject("requestedBy")?.optInt("id") == myId) continue
      if (prefs.pendingOnly && r.optInt("status") != STATUS_PENDING) continue
      fresh.add(r)
    }
    if (fresh.isEmpty()) return 0
    fresh.sortBy { it.optLong("id") }

    if (fresh.size > MAX_PER_CHECK) {
      notify(context, CHANNEL_NEW, 100_000, "${fresh.size} new requests",
        "Tap to review them in Plex Request", "seerr://requests")
      return 1
    }
    for (r in fresh) {
      val title = fetchTitle(server, r) ?: if (r.optString("type") == "movie") "a movie" else "a series"
      val pending = r.optInt("status") == STATUS_PENDING
      val fourK = if (r.optBoolean("is4k")) " in 4K" else ""
      notify(
        context, CHANNEL_NEW, 100_000 + r.optInt("id"),
        if (pending) "New request awaiting approval" else "New request",
        "${userName(r.optJSONObject("requestedBy"))} requested $title$fourK${seasons(r)}",
        mediaLink(r)
      )
    }
    return fresh.size
  }

  // ------------------------------------------------------- approved/declined

  private fun checkStatusChanges(context: Context, prefs: WatcherPrefs, server: String, myId: Int): Int {
    val results = JSONObject(
      get(server, "/api/v1/request?take=30&skip=0&filter=all&sort=modified&sortDirection=desc&requestedBy=$myId")
    ).optJSONArray("results") ?: JSONArray()

    val raw = prefs.statusMap
    val primed = raw != null
    val known = try { JSONObject(raw ?: "{}") } catch (e: Exception) { JSONObject() }

    val changed = mutableListOf<JSONObject>()
    for (i in 0 until results.length()) {
      val r = results.getJSONObject(i)
      val id = r.optLong("id").toString()
      val status = r.optInt("status")
      val decided = status == STATUS_APPROVED || status == STATUS_DECLINED
      if (primed && decided) {
        val prev = if (known.has(id)) known.optInt(id) else null
        val modifiedBy = r.optJSONObject("modifiedBy")
        val byOther = modifiedBy != null && modifiedBy.optInt("id", -1) != myId
        if (prev == STATUS_PENDING || (prev == null && byOther)) changed.add(r)
      }
      known.put(id, status)
    }
    // keep the newest 150 entries
    val ids = known.keys().asSequence().mapNotNull { it.toLongOrNull() }.sortedDescending().take(150).toSet()
    val trimmed = JSONObject()
    for (id in ids) trimmed.put(id.toString(), known.optInt(id.toString()))
    prefs.statusMap = trimmed.toString()

    for (r in changed.take(MAX_PER_CHECK)) {
      val approved = r.optInt("status") == STATUS_APPROVED
      val title = fetchTitle(server, r)
        ?: if (r.optString("type") == "movie") "Your movie request" else "Your series request"
      val modifiedBy = r.optJSONObject("modifiedBy")
      val by = if (modifiedBy != null && modifiedBy.optInt("id", -1) != myId) " by ${userName(modifiedBy)}" else ""
      notify(
        context, CHANNEL_STATUS, 200_000 + r.optInt("id"),
        if (approved) "Request approved \u2705" else "Request declined",
        "$title${seasons(r)} was ${if (approved) "approved" else "declined"}$by",
        mediaLink(r)
      )
    }
    return minOf(changed.size, MAX_PER_CHECK)
  }

  // ---------------------------------------------------------------- helpers

  private class HttpError(val code: Int) : Exception("HTTP $code")

  private fun get(server: String, path: String): String {
    val conn = URL(server + path).openConnection() as HttpURLConnection
    try {
      conn.connectTimeout = TIMEOUT_MS
      conn.readTimeout = TIMEOUT_MS
      conn.setRequestProperty("Accept", "application/json")
      // Same login session as the app (React Native keeps its cookies here)
      val cookies = try { CookieManager.getInstance().getCookie(server) } catch (e: Exception) { null }
      if (!cookies.isNullOrEmpty()) conn.setRequestProperty("Cookie", cookies)
      val code = conn.responseCode
      if (code !in 200..299) throw HttpError(code)
      return conn.inputStream.bufferedReader().use { it.readText() }
    } finally {
      conn.disconnect()
    }
  }

  private fun fetchTitle(server: String, r: JSONObject): String? {
    val tmdbId = r.optJSONObject("media")?.optInt("tmdbId", 0) ?: 0
    if (tmdbId <= 0) return null
    return try {
      val isMovie = r.optString("type") == "movie"
      val d = JSONObject(get(server, "/api/v1/${if (isMovie) "movie" else "tv"}/$tmdbId"))
      val title = (if (isMovie) d.optString("title") else d.optString("name")).ifEmpty { return null }
      val date = if (isMovie) d.optString("releaseDate") else d.optString("firstAirDate")
      if (date.length >= 4) "$title (${date.substring(0, 4)})" else title
    } catch (e: Exception) {
      null
    }
  }

  private fun userName(u: JSONObject?): String {
    if (u == null) return "Someone"
    for (key in listOf("displayName", "username", "plexUsername", "jellyfinUsername", "email")) {
      val v = u.optString(key)
      if (v.isNotEmpty() && v != "null") return v
    }
    return "Someone"
  }

  private fun seasons(r: JSONObject): String {
    if (r.optString("type") != "tv") return ""
    val s = r.optJSONArray("seasons") ?: return ""
    return when {
      s.length() == 0 -> ""
      s.length() == 1 -> " \u00b7 Season ${s.getJSONObject(0).optInt("seasonNumber")}"
      else -> " \u00b7 ${s.length()} seasons"
    }
  }

  private fun mediaLink(r: JSONObject): String {
    val tmdbId = r.optJSONObject("media")?.optInt("tmdbId", 0) ?: 0
    if (tmdbId <= 0) return "seerr://requests"
    return "seerr://${if (r.optString("type") == "movie") "movie" else "tv"}/$tmdbId"
  }

  private fun ensureChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = context.getSystemService(NotificationManager::class.java) ?: return
    if (nm.getNotificationChannel(CHANNEL_NEW) == null) {
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL_NEW, "New requests", NotificationManager.IMPORTANCE_HIGH).apply {
          description = "Alerts when someone requests a movie or series"
        }
      )
    }
    if (nm.getNotificationChannel(CHANNEL_STATUS) == null) {
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL_STATUS, "Request updates", NotificationManager.IMPORTANCE_HIGH).apply {
          description = "Alerts when your requests are approved or declined"
        }
      )
    }
  }

  private fun notify(context: Context, channel: String, id: Int, title: String, body: String, link: String) {
    if (Build.VERSION.SDK_INT >= 33 &&
      ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
    ) return

    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link)).apply {
      setPackage(context.packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    val pending = PendingIntent.getActivity(
      context, id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    var icon = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    if (icon == 0) icon = context.applicationInfo.icon

    val n = NotificationCompat.Builder(context, channel)
      .setSmallIcon(icon)
      .setColor(Color.parseColor("#e5a00d"))
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_MESSAGE)
      .setAutoCancel(true)
      .setContentIntent(pending)
      .build()
    try {
      NotificationManagerCompat.from(context).notify(id, n)
    } catch (e: SecurityException) {
      // notification permission revoked
    }
  }

  fun formatTime(ms: Long): String =
    if (ms <= 0) "never" else SimpleDateFormat("HH:mm:ss", Locale.UK).format(Date(ms))
}
