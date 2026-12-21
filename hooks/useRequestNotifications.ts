import {
  checkForUpdates,
  isInstantRunning,
  isSupported,
  syncBackgroundChecking,
} from '@app/utils/requestNotifications';
import { autoCheckForAppUpdate } from '@app/utils/appUpdates';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

const FOREGROUND_INTERVAL_MS = 60 * 1000;

/**
 * While the app is open (and logged in) check for new requests every minute,
 * keep the background check registered, and open the right page when a
 * notification is tapped.
 */
export default function useRequestNotifications(loggedIn: boolean) {
  // Covers taps while the app is running, in the background, or fully closed
  const lastResponse = Notifications.useLastNotificationResponse();
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSupported || !loggedIn || !lastResponse) return;
    const id = lastResponse.notification.request.identifier;
    if (handledRef.current === id) return;
    handledRef.current = id;
    const url = lastResponse.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) {
      router.push(url as never);
    }
  }, [lastResponse, loggedIn]);

  useEffect(() => {
    if (!isSupported || !loggedIn) return;

    const tick = () => {
      // The instant service already checks every minute
      if (AppState.currentState === 'active' && !isInstantRunning()) {
        checkForUpdates().catch(() => undefined);
      }
    };

    // checkForUpdates() does nothing unless notifications are switched on,
    // so the timer can run unconditionally and pick up a toggle immediately.
    // (Re)start background checking - Android only allows the instant
    // service to start while the app is open, so do it on every launch
    syncBackgroundChecking().catch(() => undefined);
    // Plex Request update check: at most once a day, when the app opens
    autoCheckForAppUpdate().catch(() => undefined);
    tick();
    const timer = setInterval(tick, FOREGROUND_INTERVAL_MS);

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncBackgroundChecking().catch(() => undefined);
        tick();
      }
    });

    return () => {
      clearInterval(timer);
      appStateSub.remove();
    };
  }, [loggedIn]);
}
