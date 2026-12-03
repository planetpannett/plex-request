import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_SERVERS_KEY = 'recent-servers';
const MAX_RECENT = 5;

export interface RecentServer {
  url: string;
  /** The server's application title, e.g. "Seerr" (if known) */
  name?: string;
  lastUsed: number;
}

export async function getRecentServers(): Promise<RecentServer[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_SERVERS_KEY);
    const list = raw ? (JSON.parse(raw) as RecentServer[]) : [];
    return Array.isArray(list)
      ? list
          .filter((s) => s && typeof s.url === 'string')
          .sort((a, b) => b.lastUsed - a.lastUsed)
      : [];
  } catch {
    return [];
  }
}

async function save(list: RecentServer[]) {
  await AsyncStorage.setItem(
    RECENT_SERVERS_KEY,
    JSON.stringify(list.slice(0, MAX_RECENT))
  );
}

const sameUrl = (a: string, b: string) =>
  a.replace(/\/+$/, '').toLowerCase() === b.replace(/\/+$/, '').toLowerCase();

/** Adds or moves a server to the top of the Recent list. */
export async function addRecentServer(url: string, name?: string) {
  const list = await getRecentServers();
  const existing = list.find((s) => sameUrl(s.url, url));
  const others = list.filter((s) => !sameUrl(s.url, url));
  await save([
    { url, name: name || existing?.name, lastUsed: Date.now() },
    ...others,
  ]);
}

export async function removeRecentServer(url: string) {
  const list = await getRecentServers();
  await save(list.filter((s) => !sameUrl(s.url, url)));
  return getRecentServers();
}
