import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import RequestWatcher from '@app/modules/request-watcher';
import { Platform } from 'react-native';

/**
 * Local request notifications - no third-party push service involved; the
 * phone talks straight to the Seerr server with the app's own login.
 *
 * What gets notified:
 *  - New requests from other people (for admins / request managers)
 *  - Your own requests being approved or declined
 *
 * How often it checks:
 *  - every minute while the app is open
 *  - "Instant" mode: every minute in the background too, using an Android
 *    foreground service (Android shows a small permanent notification for it)
 *  - "Battery saver" mode: Android's job scheduler, about every 15 minutes at
 *    best, and Android/Samsung may delay it much longer
 */

export const REQUEST_CHECK_TASK = 'seerr-new-request-check';
export const REQUEST_CHANNEL_ID = 'new-requests';
export const STATUS_CHANNEL_ID = 'request-updates';

const ENABLED_KEY = 'request-notifications-enabled';
const LAST_ID_KEY = 'request-notifications-last-id';
const PENDING_ONLY_KEY = 'request-notifications-pending-only';
const NOTIFY_NEW_KEY = 'request-notifications-new';
const NOTIFY_STATUS_KEY = 'request-notifications-status';
const MODE_KEY = 'request-notifications-mode';
const STATUS_MAP_KEY = 'request-notifications-status-map';

const STATUS_PENDING = 1;
const STATUS_APPROVED = 2;
const STATUS_DECLINED = 3;
const MAX_NOTIFICATIONS_PER_CHECK = 5;

export const isSupported = !Platform.isTV && Platform.OS !== 'web';
/**
 * On Android all checking is done by the native RequestWatcher module
 * (alarm-driven, works with the app closed). React Native pauses JavaScript
 * timers/network callbacks in the background, so a JS loop can't do it.
 */
const native = isSupported && Platform.OS === 'android' ? RequestWatcher : null;
export const instantSupported = !!native;

export type CheckMode = 'instant' | 'saver';

interface RequestUser {
  id: number;
  displayName?: string;
  username?: string;
  plexUsername?: string;
  jellyfinUsername?: string;
  email?: string;
}

interface RequestSummary {
  id: number;
  status: number;
  type: 'movie' | 'tv';
  is4k?: boolean;
  media?: { tmdbId?: number };
  requestedBy?: RequestUser;
  modifiedBy?: RequestUser | null;
  seasons?: { seasonNumber: number }[];
}

export interface RequestNotificationPrefs {
  enabled: boolean;
  notifyNew: boolean;
  pendingOnly: boolean;
  notifyStatus: boolean;
  mode: CheckMode;
}

export async function getPrefs(): Promise<RequestNotificationPrefs> {
  const [enabled, pendingOnly, notifyNew, notifyStatus, mode] =
    await Promise.all([
      AsyncStorage.getItem(ENABLED_KEY),
      AsyncStorage.getItem(PENDING_ONLY_KEY),
      AsyncStorage.getItem(NOTIFY_NEW_KEY),
      AsyncStorage.getItem(NOTIFY_STATUS_KEY),
      AsyncStorage.getItem(MODE_KEY),
    ]);
  return {
    enabled: enabled === 'true',
    pendingOnly: pendingOnly === 'true',
    notifyNew: notifyNew !== 'false', // default on
    notifyStatus: notifyStatus !== 'false', // default on
    mode: mode === 'saver' || !instantSupported ? 'saver' : 'instant',
  };
}

const setFlag = (key: string, value: boolean) =>
  AsyncStorage.setItem(key, value ? 'true' : 'false');

export async function setPendingOnly(value: boolean) {
  await setFlag(PENDING_ONLY_KEY, value);
  await syncBackgroundChecking();
}
export async function setNotifyNew(value: boolean) {
  await setFlag(NOTIFY_NEW_KEY, value);
  await syncBackgroundChecking();
}
export async function setNotifyStatus(value: boolean) {
  await setFlag(NOTIFY_STATUS_KEY, value);
  // Start fresh so switching it back on doesn't replay old approvals
  if (value) {
    await AsyncStorage.removeItem(STATUS_MAP_KEY);
    native?.resetStatusState();
  }
  await syncBackgroundChecking();
}

export async function setMode(mode: CheckMode) {
  await AsyncStorage.setItem(MODE_KEY, mode);
  await syncBackgroundChecking();
}

/** Show notifications as banners even while the app is in the foreground. */
export function configureNotificationHandler() {
  if (!isSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REQUEST_CHANNEL_ID, {
    name: 'New requests',
    description: 'Alerts when someone requests a movie or series',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#f0b429',
  });
  await Notifications.setNotificationChannelAsync(STATUS_CHANNEL_ID, {
    name: 'Request updates',
    description: 'Alerts when your requests are approved or declined',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#22c55e',
  });
}

/**
 * Turn notifications on: asks for permission, primes the "already seen"
 * markers (so you aren't flooded with old requests) and starts background
 * checking. Returns false if permission was refused.
 */
export async function enableRequestNotifications(): Promise<boolean> {
  if (!isSupported) return false;
  await ensureChannels();

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return false;

  await AsyncStorage.setItem(ENABLED_KEY, 'true');
  await AsyncStorage.multiRemove([LAST_ID_KEY, STATUS_MAP_KEY]);
  native?.resetState();
  await syncBackgroundChecking();
  await checkForUpdates(); // primes the markers, notifies nothing
  return true;
}

export async function disableRequestNotifications() {
  await AsyncStorage.setItem(ENABLED_KEY, 'false');
  await AsyncStorage.multiRemove([LAST_ID_KEY, STATUS_MAP_KEY]);
  if (native) {
    native.configure({ enabled: false });
    native.resetState();
  }
  if (!isSupported) return;
  try {
    if (await TaskManager.isTaskRegisteredAsync(REQUEST_CHECK_TASK)) {
      await BackgroundTask.unregisterTaskAsync(REQUEST_CHECK_TASK);
    }
  } catch {
    /* empty */
  }
}

// ---------------------------------------------------------------- scheduling

async function registerSaverTask() {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    if (!(await TaskManager.isTaskRegisteredAsync(REQUEST_CHECK_TASK))) {
      await BackgroundTask.registerTaskAsync(REQUEST_CHECK_TASK, {
        minimumInterval: 15, // minutes; the OS may run it less often
      });
    }
  } catch {
    /* empty */
  }
}

async function unregisterSaverTask() {
  try {
    if (await TaskManager.isTaskRegisteredAsync(REQUEST_CHECK_TASK)) {
      await BackgroundTask.unregisterTaskAsync(REQUEST_CHECK_TASK);
    }
  } catch {
    /* empty */
  }
}

/** Pushes the saved settings to the background checker and (re)schedules it. */
export async function syncBackgroundChecking() {
  if (!isSupported) return;
  const [prefs, serverUrl] = await Promise.all([
    getPrefs(),
    AsyncStorage.getItem('server-url'),
  ]);
  if (native) {
    native.configure({
      serverUrl: serverUrl ?? '',
      enabled: prefs.enabled,
      notifyNew: prefs.notifyNew,
      pendingOnly: prefs.pendingOnly,
      notifyStatus: prefs.notifyStatus,
      mode: prefs.mode,
    });
    // The native checker replaces the older JS background job
    await unregisterSaverTask();
    return;
  }
  if (prefs.enabled) await registerSaverTask();
  else await unregisterSaverTask();
}

/** Kept for compatibility; the native checker has no separate service. */
export const isInstantRunning = () => false;

export interface CheckerStatus {
  lastCheckText: string;
  lastResult: string;
  exactAlarms: boolean;
  batteryUnrestricted: boolean;
}

/** Last background check details (Android only). */
export function getCheckerStatus(): CheckerStatus | null {
  try {
    return native ? native.getStatus() : null;
  } catch {
    return null;
  }
}

export function openBatterySettings() {
  native?.openBatterySettings();
}

export function openExactAlarmSettings() {
  native?.openExactAlarmSettings();
}

// ---------------------------------------------------------------- checking

function displayName(user?: RequestUser | null): string {
  if (!user) return 'Someone';
  return (
    user.displayName ||
    user.username ||
    user.plexUsername ||
    user.jellyfinUsername ||
    user.email ||
    'Someone'
  );
}

async function fetchTitle(
  serverUrl: string,
  request: RequestSummary
): Promise<string | undefined> {
  const tmdbId = request.media?.tmdbId;
  if (!tmdbId) return undefined;
  try {
    const res = await axios.get(
      `${serverUrl}/api/v1/${request.type === 'movie' ? 'movie' : 'tv'}/${tmdbId}`,
      { timeout: 15000 }
    );
    const data = res.data as {
      title?: string;
      name?: string;
      releaseDate?: string;
      firstAirDate?: string;
    };
    const title = data.title || data.name;
    const year = (data.releaseDate || data.firstAirDate || '').slice(0, 4);
    return title ? (year ? `${title} (${year})` : title) : undefined;
  } catch {
    return undefined;
  }
}

const mediaUrl = (request: RequestSummary) =>
  request.media?.tmdbId
    ? `/${request.type === 'movie' ? 'movie' : 'tv'}/${request.media.tmdbId}`
    : '/requests';

const seasonsText = (request: RequestSummary) =>
  request.type === 'tv' && request.seasons?.length
    ? ` · ${request.seasons.length === 1 ? `Season ${request.seasons[0].seasonNumber}` : `${request.seasons.length} seasons`}`
    : '';

async function notifyNewRequests(
  serverUrl: string,
  me: RequestUser,
  prefs: RequestNotificationPrefs
) {
  const res = await axios.get(
    `${serverUrl}/api/v1/request?take=20&skip=0&filter=all&sort=added&sortDirection=desc`,
    { withCredentials: true, timeout: 15000 }
  );
  const requests = (res.data?.results ?? []) as RequestSummary[];
  const newestId = requests.reduce((max, r) => Math.max(max, r.id), 0);
  const lastIdRaw = await AsyncStorage.getItem(LAST_ID_KEY);
  const lastId = lastIdRaw ? Number(lastIdRaw) : null;

  if (lastId === null || Number.isNaN(lastId)) {
    await AsyncStorage.setItem(LAST_ID_KEY, String(newestId));
    return;
  }
  if (newestId > lastId) {
    await AsyncStorage.setItem(LAST_ID_KEY, String(newestId));
  }

  const fresh = requests
    .filter((r) => r.id > lastId)
    .filter((r) => r.requestedBy?.id !== me.id) // skip your own requests
    .filter((r) => !prefs.pendingOnly || r.status === STATUS_PENDING)
    .sort((a, b) => a.id - b.id);
  if (fresh.length === 0) return;

  if (fresh.length > MAX_NOTIFICATIONS_PER_CHECK) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${fresh.length} new requests`,
        body: 'Tap to review them in Plex Request',
        data: { url: '/requests' },
      },
      trigger: { channelId: REQUEST_CHANNEL_ID },
    });
    return;
  }

  for (const request of fresh) {
    const title =
      (await fetchTitle(serverUrl, request)) ??
      (request.type === 'movie' ? 'a movie' : 'a series');
    await Notifications.scheduleNotificationAsync({
      content: {
        title:
          request.status === STATUS_PENDING
            ? 'New request awaiting approval'
            : 'New request',
        body: `${displayName(request.requestedBy)} requested ${title}${request.is4k ? ' in 4K' : ''}${seasonsText(request)}`,
        data: { url: mediaUrl(request) },
      },
      trigger: { channelId: REQUEST_CHANNEL_ID },
    });
  }
}

/** Your own requests going from pending to approved / declined. */
async function notifyStatusChanges(serverUrl: string, me: RequestUser) {
  const res = await axios.get(
    `${serverUrl}/api/v1/request?take=30&skip=0&filter=all&sort=modified&sortDirection=desc&requestedBy=${me.id}`,
    { withCredentials: true, timeout: 15000 }
  );
  const requests = (res.data?.results ?? []) as RequestSummary[];

  const raw = await AsyncStorage.getItem(STATUS_MAP_KEY);
  const primed = raw !== null;
  let known: Record<string, number> = {};
  try {
    known = raw ? JSON.parse(raw) : {};
  } catch {
    known = {};
  }

  const changed: RequestSummary[] = [];
  for (const r of requests) {
    const prev = known[String(r.id)];
    const decided = r.status === STATUS_APPROVED || r.status === STATUS_DECLINED;
    if (primed && decided) {
      const wasPending = prev === STATUS_PENDING;
      // Created and decided between two checks - only if someone else did it
      const unseenButDecidedByOther =
        prev === undefined && !!r.modifiedBy && r.modifiedBy.id !== me.id;
      if (wasPending || unseenButDecidedByOther) changed.push(r);
    }
  }

  // Remember the latest status of recent requests (bounded size)
  const next: Record<string, number> = { ...known };
  for (const r of requests) next[String(r.id)] = r.status;
  const trimmed = Object.fromEntries(
    Object.entries(next)
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .slice(0, 150)
  );
  await AsyncStorage.setItem(STATUS_MAP_KEY, JSON.stringify(trimmed));

  for (const request of changed.slice(0, MAX_NOTIFICATIONS_PER_CHECK)) {
    const title =
      (await fetchTitle(serverUrl, request)) ??
      (request.type === 'movie' ? 'Your movie request' : 'Your series request');
    const approved = request.status === STATUS_APPROVED;
    const by =
      request.modifiedBy && request.modifiedBy.id !== me.id
        ? ` by ${displayName(request.modifiedBy)}`
        : '';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: approved ? 'Request approved ✅' : 'Request declined',
        body: `${title}${seasonsText(request)} was ${approved ? 'approved' : 'declined'}${by}`,
        data: { url: mediaUrl(request) },
      },
      trigger: { channelId: STATUS_CHANNEL_ID },
    });
  }
}

let running: Promise<number> | null = null;

/**
 * Checks the server once. Safe to call from several places at once (app timer,
 * instant service, scheduled job) - overlapping calls share one check, so the
 * same request is never notified twice.
 */
export function checkForUpdates(): Promise<number> {
  if (native) {
    return syncBackgroundChecking()
      .then(() => native.checkNow())
      .then((result) => (result.startsWith('OK') ? 1 : 0))
      .catch(() => 0);
  }
  if (!running) {
    running = doCheck().finally(() => {
      running = null;
    });
  }
  return running;
}

/** @deprecated kept for older callers */
export const checkForNewRequests = checkForUpdates;

async function doCheck(): Promise<number> {
  if (!isSupported) return 0;
  const [serverUrl, prefs] = await Promise.all([
    AsyncStorage.getItem('server-url'),
    getPrefs(),
  ]);
  if (!serverUrl || !prefs.enabled) return 0;

  let me: RequestUser;
  try {
    const meRes = await axios.get(`${serverUrl}/api/v1/auth/me`, {
      withCredentials: true,
      timeout: 15000,
    });
    me = meRes.data;
    if (!me?.id) return 0;
  } catch {
    return 0; // server unreachable or logged out; try again next time
  }

  await ensureChannels().catch(() => undefined);
  if (prefs.notifyNew) {
    await notifyNewRequests(serverUrl, me, prefs).catch(() => undefined);
  }
  if (prefs.notifyStatus) {
    await notifyStatusChanges(serverUrl, me).catch(() => undefined);
  }
  return 1;
}

// Must be defined at module scope so the OS can run it while the app is closed.
if (isSupported) {
  TaskManager.defineTask(REQUEST_CHECK_TASK, async () => {
    try {
      await checkForUpdates();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}
