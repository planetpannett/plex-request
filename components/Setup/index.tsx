import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import LogoStacked from '@app/assets/images/logo_stacked.png';
import Button from '@app/components/Common/Button';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import { setServerUrl } from '@app/store/appSettingsSlice';
import { LAST_SERVER_URL_KEY } from '@app/utils/localLogout';
import {
  addRecentServer,
  getRecentServers,
  removeRecentServer,
  type RecentServer,
} from '@app/utils/recentServers';
import { setSettings } from '@app/store/serverSettingsSlice';
import {
  ConnectionErrorType,
  getServerSettings,
  minimumServerVersion,
  ServerConnectionError,
} from '@app/utils/serverSettings';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Clock, ServerStack, XMark } from '@nandorojo/heroicons/24/outline';
import {
  Pressable,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';

export default function Setup() {
  const dimensions = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const serverUrl = useServerUrl();
  const dispatch = useDispatch();
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<ConnectionErrorType | null>(null);
  const [errorDescription, setErrorDescription] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [inputUrl, setInputUrl] = useState<string>('');
  const [recent, setRecent] = useState<RecentServer[]>([]);
  const settings = useSettings();

  const checkServer = useCallback(
    async (url: string) => {
      if (!url) return;
      setLoading(true);
      try {
        url = url.trim();
        // "seerr.example.com" -> "https://seerr.example.com"
        if (!/^https?:\/\//i.test(url)) {
          url = `https://${url}`;
          setInputUrl(url);
        }
        if (url.endsWith('/')) {
          url = url.slice(0, -1);
        }
        const serverSettings = await getServerSettings(url);
        await AsyncStorage.setItem('server-url', url);
        await addRecentServer(url, serverSettings.applicationTitle);
        dispatch(setServerUrl(url));
        dispatch(setSettings(serverSettings));
        setError(null);
      } catch (e) {
        if (e instanceof ServerConnectionError) {
          setError(e.type);
        } else {
          setError(ConnectionErrorType.SERVER_NOT_REACHABLE);
        }
        setErrorDescription(e.message);
        setInitialized(true);
        setLoading(false);
      }
    },
    [dispatch]
  );

  useEffect(() => {
    if (serverUrl) {
      setInputUrl(serverUrl);
      checkServer(serverUrl);
    } else {
      setInitialized(true);
    }
  }, [serverUrl, checkServer]);

  useEffect(() => {
    (async () => {
      const url =
        (await AsyncStorage.getItem('server-url')) ||
        (await AsyncStorage.getItem(LAST_SERVER_URL_KEY));
      if (url) {
        setInputUrl(url);
      }
      // First run after updating: seed Recent with the server already in use
      let list = await getRecentServers();
      if (list.length === 0 && url) {
        await addRecentServer(url);
        list = await getRecentServers();
      }
      setRecent(list);
    })();
  }, []);

  const forgetServer = async (url: string) => {
    setRecent(await removeRecentServer(url));
  };

  useEffect(() => {
    if (serverUrl && settings.currentSettings) {
      router.replace('/login');
    }
  }, [serverUrl, settings.currentSettings]);

  if (!initialized) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1 }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 24,
      }}
      showsVerticalScrollIndicator
    >
      <View className="relative z-40 flex flex-col items-center px-4 sm:mx-auto sm:w-full sm:max-w-md">
        <View className="tv:bg-reg-500 relative w-full max-w-full">
          <Image
            style={{
              width: '100%',
              height: dimensions.height * 0.25,
            }}
            contentFit="contain"
            source={LogoStacked}
          />
        </View>
      </View>
      <View className="relative z-50 mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <ThemedText className="px-4 text-center text-3xl font-bold">
          Enter the server address to continue.
        </ThemedText>
        <View className="mt-8 w-full bg-gray-800/50 px-8 py-8 sm:rounded-lg">
          <View className="">
            <ThemedText className="mb-1 text-lg font-bold text-white">
              Server address
            </ThemedText>
            <TextInput
              value={inputUrl}
              onChangeText={setInputUrl}
              placeholder="https://example.com"
              keyboardType="url"
              autoCapitalize="none"
              autoComplete="url"
              autoCorrect={false}
            />
            {error === ConnectionErrorType.SERVER_NOT_REACHABLE && (
              <ThemedText className="mt-1.5 text-red-500">
                Unable to connect to server
              </ThemedText>
            )}
            {error === ConnectionErrorType.SERVER_NOT_INITIALIZED && (
              <ThemedText className="mt-1.5 text-red-500">
                Server not initialized
              </ThemedText>
            )}
            {error === ConnectionErrorType.SERVER_NOT_SEERR && (
              <ThemedText className="mt-1.5 text-red-500">
                Specified server is not a Seerr server
              </ThemedText>
            )}
            {error === ConnectionErrorType.SERVER_NOT_UPTODATE && (
              <ThemedText className="mt-1.5 text-red-500">
                Server is not up-to-date. Minimum version required:{' '}
                {minimumServerVersion}
              </ThemedText>
            )}
            {errorDescription && (
              <ThemedText className="mt-1 text-xs text-red-500">
                {errorDescription}
              </ThemedText>
            )}
          </View>
          <View className="mt-5 flex border-t border-gray-700 pt-4">
            <Button
              onClick={() => checkServer(inputUrl)}
              className="self-end"
              disabled={loading}
            >
              {loading ? 'Connecting...' : 'Connect'}
            </Button>
          </View>
        </View>
        {recent.length > 0 && (
          <View className="mt-5 w-full px-4 sm:px-0">
            <View className="mb-2 flex flex-row items-center gap-2 px-1">
              <Clock width={18} height={18} color="#a3a3a3" />
              <ThemedText className="text-sm font-bold uppercase tracking-wider text-gray-400">
                Recent
              </ThemedText>
            </View>
            <View className="overflow-hidden rounded-lg bg-gray-800/50">
              {recent.map((server, index) => (
                <View
                  key={server.url}
                  className={`flex flex-row items-center ${
                    index > 0 ? 'border-t border-gray-700' : ''
                  }`}
                >
                  <Pressable
                    className="flex flex-1 flex-row items-center gap-3 px-4 py-3 active:bg-gray-700/60"
                    disabled={loading}
                    onPress={() => {
                      setInputUrl(server.url);
                      checkServer(server.url);
                    }}
                  >
                    <ServerStack width={22} height={22} color="#f7c443" />
                    <View className="flex-1">
                      {!!server.name && (
                        <ThemedText className="text-base font-bold text-white">
                          {server.name}
                        </ThemedText>
                      )}
                      <ThemedText
                        className={
                          server.name
                            ? 'text-sm text-gray-400'
                            : 'text-base text-white'
                        }
                        numberOfLines={1}
                      >
                        {server.url.replace(/^https?:\/\//, '')}
                      </ThemedText>
                    </View>
                  </Pressable>
                  <Pressable
                    className="px-4 py-3"
                    hitSlop={8}
                    disabled={loading}
                    accessibilityLabel={`Remove ${server.url} from recent servers`}
                    onPress={() => forgetServer(server.url)}
                  >
                    <XMark width={18} height={18} color="#8a8a8a" />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    </KeyboardAwareScrollView>
  );
}
