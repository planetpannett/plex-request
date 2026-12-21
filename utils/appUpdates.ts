import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * "Check for updates": reads the latest release of the public GitHub repo and
 * compares it with this build's version (app.json "version").
 */

export const GITHUB_REPO = 'planetpannett/plex-request';
export const RELEASES_URL = `https://github.com/${GITHUB_REPO}/releases`;
/** The Seerr mobile app version this build of Plex Request is based on */
export const UPSTREAM_VERSION = '0.12.0';

const AUTO_KEY = 'app-update-auto-check';
const LAST_CHECK_KEY = 'app-update-last-check';
const NOTIFIED_KEY = 'app-update-notified-version';
const UPDATE_CHANNEL_ID = 'app-updates';
const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReleaseInfo {
  version: string;
  name: string;
  /** Release notes as plain lines (markdown bullets/headings stripped) */
  notes: string[];
  /** Direct link to the release's .apk, if it has one */
  apkUrl?: string;
  /** The release page on GitHub */
  pageUrl: string;
}

export type UpdateCheckResult =
  | { status: 'latest'; release: ReleaseInfo | null }
  | { status: 'available'; release: ReleaseInfo }
  | { status: 'error'; message: string };

export function currentVersion(): string {
  return Constants.expoConfig?.version ?? '0.0.0';
}

/** Compares "1.2.3" style versions (a leading "v" is ignored). */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split(/[.+-]/)
      .slice(0, 3)
      .map((n) => parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

function notesToLines(body: string | null | undefined): string[] {
  if (!body) return [];
  return body
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s*#+\s*/, '')
        .replace(/^\s*[-*+]\s+/, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\[(.+?)\]\(.+?\)/g, '$1')
        .replace(/`/g, '')
        .trim()
    )
    .filter((line) => line.length > 0)
    .slice(0, 12);
}

export async function fetchLatestRelease(): Promise<ReleaseInfo | null> {
  try {
    const res = await axios.get(
      `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
      {
        timeout: 10000,
        headers: { Accept: 'application/vnd.github+json' },
        // GitHub's API, not the Seerr server: never send the Seerr session
        withCredentials: false,
      }
    );
    const data = res.data as {
      tag_name: string;
      name?: string;
      body?: string;
      html_url: string;
      assets?: { name: string; browser_download_url: string }[];
    };
    const apk = data.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'));
    return {
      version: data.tag_name.replace(/^v/i, ''),
      name: data.name || data.tag_name,
      notes: notesToLines(data.body),
      apkUrl: apk?.browser_download_url,
      pageUrl: data.html_url,
    };
  } catch (e) {
    // 404 = the repo has no releases yet
    if (axios.isAxiosError(e) && e.response?.status === 404) return null;
    throw e;
  }
}

export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  try {
    const release = await fetchLatestRelease();
    await AsyncStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
    if (release && compareVersions(release.version, currentVersion()) > 0) {
      return { status: 'available', release };
    }
    return { status: 'latest', release };
  } catch (e) {
    return {
      status: 'error',
      message: axios.isAxiosError(e)
        ? e.response
          ? `GitHub returned ${e.response.status}`
          : 'Could not reach GitHub'
        : 'Could not check for updates',
    };
  }
}

export async function getAutoCheck(): Promise<boolean> {
  return (await AsyncStorage.getItem(AUTO_KEY)) !== 'false'; // default on
}

export async function setAutoCheck(value: boolean) {
  await AsyncStorage.setItem(AUTO_KEY, value ? 'true' : 'false');
}

export async function getLastCheck(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(LAST_CHECK_KEY);
  return raw ? Number(raw) : null;
}

/**
 * Once a day, when the app opens: if a newer release exists, show one phone
 * notification for it (tapping it opens Settings).
 */
export async function autoCheckForAppUpdate() {
  if (Platform.OS !== 'android' || Platform.isTV) return;
  if (!(await getAutoCheck())) return;
  const last = await getLastCheck();
  if (last && Date.now() - last < DAY_MS) return;

  const result = await checkForAppUpdate();
  if (result.status !== 'available') return;
  if ((await AsyncStorage.getItem(NOTIFIED_KEY)) === result.release.version) {
    return;
  }
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;

  await Notifications.setNotificationChannelAsync(UPDATE_CHANNEL_ID, {
    name: 'App updates',
    description: 'When a new version of Plex Request is available',
    importance: AndroidImportance.DEFAULT,
  });
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Plex Request update available',
      body: `Version ${result.release.version} is ready to download`,
      data: { url: '/profile/settings' },
    },
    trigger: { channelId: UPDATE_CHANNEL_ID },
  });
  await AsyncStorage.setItem(NOTIFIED_KEY, result.release.version);
}
