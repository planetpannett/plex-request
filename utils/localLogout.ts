import { disableRequestNotifications } from '@app/utils/requestNotifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { mutate } from 'swr';

export const LAST_SERVER_URL_KEY = 'last-server-url';

/** Clears the native cookie jar (the Seerr session cookie lives there). */
function clearCookies(): Promise<void> {
  return new Promise((resolve) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('react-native/Libraries/Network/RCTNetworking');
      const networking = mod?.default ?? mod;
      if (networking?.clearCookies) {
        networking.clearCookies(() => resolve());
        return;
      }
    } catch {
      /* empty */
    }
    resolve();
  });
}

/**
 * Logs out even when the server can't be reached: tells the server if it can,
 * then forgets the session, the saved server and the notification settings on
 * this device. The address is remembered only to pre-fill the setup screen.
 */
export async function localLogout(serverUrl: string) {
  try {
    await axios.post(`${serverUrl}/api/v1/auth/logout`, undefined, {
      timeout: 3000,
    });
  } catch {
    /* server unreachable - carry on and log out locally */
  }
  await clearCookies();
  await disableRequestNotifications().catch(() => undefined);
  await AsyncStorage.setItem(LAST_SERVER_URL_KEY, serverUrl);
  await AsyncStorage.removeItem('server-url');
  await mutate(() => true, undefined, { revalidate: false });
}
