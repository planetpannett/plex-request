import Button from '@app/components/Common/Button';
import ThemedText from '@app/components/Common/ThemedText';
import { Permission, useUser } from '@app/hooks/useUser';
import {
  checkForUpdates,
  type CheckMode,
  disableRequestNotifications,
  enableRequestNotifications,
  type CheckerStatus,
  getCheckerStatus,
  getPrefs,
  instantSupported,
  openBatterySettings,
  openExactAlarmSettings,
  REQUEST_CHANNEL_ID,
  setMode,
  setNotifyNew,
  setNotifyStatus,
  setPendingOnly,
} from '@app/utils/requestNotifications';
import Checkbox from 'expo-checkbox';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast/headless';
import { Linking, Pressable, View } from 'react-native';

function CheckboxRow({
  value,
  onChange,
  label,
  tip,
  disabled,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
  tip: string;
  disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View className="form-row">
      <View className="form-input-area flex flex-row items-start">
        <View className="mt-1 flex h-5 flex-row items-center">
          <Checkbox
            value={value}
            disabled={disabled}
            onValueChange={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={focused ? { borderColor: '#e5a00d', borderWidth: 2 } : {}}
            color={focused ? '#f0b429' : value ? '#e5a00d' : '#ffffff'}
          />
        </View>
        <Pressable
          className="ml-3 flex-1"
          disabled={disabled}
          onPress={() => onChange(!value)}
        >
          <ThemedText className="text-sm font-bold leading-5 text-white">
            {label}
          </ThemedText>
          <ThemedText className="mt-1 text-sm text-gray-400">{tip}</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function ModeOption({
  selected,
  disabled,
  title,
  tip,
  onPress,
}: {
  selected: boolean;
  disabled?: boolean;
  title: string;
  tip: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      className={`mb-2 flex flex-row items-start gap-3 rounded-md border px-4 py-3 ${
        selected
          ? 'border-indigo-500 bg-indigo-600/20'
          : 'border-gray-600 bg-gray-800/60'
      } ${disabled ? 'opacity-50' : ''}`}
    >
      <View
        className={`mt-1 h-4 w-4 items-center justify-center rounded-full border-2 ${
          selected ? 'border-indigo-400' : 'border-gray-400'
        }`}
      >
        {selected && <View className="h-2 w-2 rounded-full bg-indigo-400" />}
      </View>
      <View className="flex-1">
        <ThemedText className="text-sm font-bold text-white">{title}</ThemedText>
        <ThemedText className="mt-1 text-sm text-gray-400">{tip}</ThemedText>
      </View>
    </Pressable>
  );
}

const UserNotificationsDevice = () => {
  const { hasPermission } = useUser();
  const canSeeAllRequests = hasPermission(
    [Permission.MANAGE_REQUESTS, Permission.REQUEST_VIEW],
    { type: 'or' }
  );
  const [loaded, setLoaded] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [notifyNew, setNotifyNewState] = useState(true);
  const [pendingOnly, setPendingOnlyState] = useState(false);
  const [notifyStatus, setNotifyStatusState] = useState(true);
  const [mode, setModeState] = useState<CheckMode>('instant');
  const [busy, setBusy] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [status, setStatus] = useState<CheckerStatus | null>(null);

  // Live status of the background checker (refreshes every few seconds)
  useEffect(() => {
    const refresh = () => setStatus(getCheckerStatus());
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([getPrefs(), Notifications.getPermissionsAsync()]).then(
      ([prefs, permission]) => {
        // If permission was revoked in Android settings, show it as off
        setEnabled(prefs.enabled && permission.status === 'granted');
        setNotifyNewState(prefs.notifyNew);
        setPendingOnlyState(prefs.pendingOnly);
        setNotifyStatusState(prefs.notifyStatus);
        setModeState(prefs.mode);
        setPermissionDenied(
          permission.status === 'denied' && !permission.canAskAgain
        );
        setLoaded(true);
      }
    );
  }, []);

  const toggle = async (value: boolean) => {
    setBusy(true);
    try {
      if (value) {
        const ok = await enableRequestNotifications();
        if (!ok) {
          setPermissionDenied(true);
          toast.error('Notification permission was not granted');
          return;
        }
        setPermissionDenied(false);
        setEnabled(true);
        toast.success('Notifications turned on');
      } else {
        await disableRequestNotifications();
        setEnabled(false);
        toast.success('Notifications turned off');
      }
    } finally {
      setBusy(false);
    }
  };

  const chooseMode = async (value: CheckMode) => {
    setModeState(value);
    setBusy(true);
    try {
      await setMode(value);
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test notification',
        body: 'Plex Request notifications are working on this phone',
        data: { url: '/requests' },
      },
      trigger: { channelId: REQUEST_CHANNEL_ID },
    });
    // Also do a real check straight away
    await checkForUpdates().catch(() => undefined);
    setStatus(getCheckerStatus());
  };

  if (!loaded) return null;

  return (
    <View className="section mt-0">
      <ThemedText className="mb-4 text-sm text-gray-400">
        Get notifications on this phone straight from your Seerr server. Your
        phone needs to be able to reach the server, so keep your VPN on when
        you are away from home.
      </ThemedText>

      <CheckboxRow
        value={enabled}
        disabled={busy}
        onChange={toggle}
        label="Turn on notifications"
        tip="Allows Plex Request to show notifications on this phone."
      />

      {canSeeAllRequests && (
        <>
          <CheckboxRow
            value={notifyNew}
            disabled={!enabled}
            onChange={async (v) => {
              setNotifyNewState(v);
              await setNotifyNew(v);
            }}
            label="New requests"
            tip="When someone else requests a movie or series."
          />
          <View className="ml-8">
            <CheckboxRow
              value={pendingOnly}
              disabled={!enabled || !notifyNew}
              onChange={async (v) => {
                setPendingOnlyState(v);
                await setPendingOnly(v);
              }}
              label="Only requests awaiting approval"
              tip="Skip requests that were approved automatically."
            />
          </View>
        </>
      )}

      <CheckboxRow
        value={notifyStatus}
        disabled={!enabled}
        onChange={async (v) => {
          setNotifyStatusState(v);
          await setNotifyStatus(v);
        }}
        label="My requests approved or declined"
        tip="When one of your requests is approved or declined by someone else."
      />

      {instantSupported && (
        <View className="form-row">
          <ThemedText className="mb-2 text-sm font-bold text-gray-300">
            Background checking
          </ThemedText>
          <ModeOption
            selected={mode === 'instant'}
            disabled={!enabled || busy}
            title="Instant (recommended)"
            tip="Checks about every minute, even when the app is closed or the phone has restarted. When the phone has been idle for a while, Android may space checks out to every 10-15 minutes."
            onPress={() => chooseMode('instant')}
          />
          <ModeOption
            selected={mode === 'saver'}
            disabled={!enabled || busy}
            title="Battery saver"
            tip="Checks about every 15 minutes. Uses the least battery."
            onPress={() => chooseMode('saver')}
          />
          {status && enabled && (
            <View className="mt-2 rounded-md bg-gray-800/80 px-3 py-2">
              <ThemedText className="text-xs text-gray-300">
                Last check: {status.lastCheckText}
              </ThemedText>
              {!!status.lastResult && (
                <ThemedText
                  className={`text-xs ${
                    status.lastResult.startsWith('OK')
                      ? 'text-green-400'
                      : 'text-yellow-400'
                  }`}
                >
                  {status.lastResult}
                </ThemedText>
              )}
              <ThemedText
                className={`text-xs ${
                  status.batteryUnrestricted ? 'text-green-400' : 'text-yellow-400'
                }`}
              >
                Battery: {status.batteryUnrestricted ? 'Unrestricted' : 'Optimised (alerts may be delayed)'}
              </ThemedText>
              {!status.exactAlarms && (
                <ThemedText className="text-xs text-yellow-400">
                  Exact alarms are off - checks may be delayed.
                </ThemedText>
              )}
            </View>
          )}
          <ThemedText className="mt-2 text-xs text-gray-500">
            For reliable alerts on Samsung and other phones, open app settings,
            tap Battery and choose Unrestricted.
          </ThemedText>
          <Button
            buttonType="ghost"
            className="mt-2"
            onClick={() => openBatterySettings()}
          >
            <ThemedText>Open app settings (Battery)</ThemedText>
          </Button>
          {status && !status.exactAlarms && (
            <Button
              buttonType="ghost"
              className="mt-2"
              onClick={() => openExactAlarmSettings()}
            >
              <ThemedText>Allow exact alarms</ThemedText>
            </Button>
          )}
        </View>
      )}

      {permissionDenied && (
        <View className="form-row">
          <ThemedText className="text-sm text-red-400">
            Notifications are blocked for Plex Request in your phone settings.
          </ThemedText>
          <Button
            buttonType="ghost"
            className="mt-2"
            onClick={() => Linking.openSettings()}
          >
            <ThemedText>Open phone settings</ThemedText>
          </Button>
        </View>
      )}

      {enabled && (
        <View className="actions">
          <View className="flex flex-row justify-end">
            <Button buttonType="ghost" onClick={sendTest}>
              <ThemedText>Send test notification</ThemedText>
            </Button>
          </View>
        </View>
      )}
    </View>
  );
};

export default UserNotificationsDevice;
