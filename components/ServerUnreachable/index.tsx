import LogoStacked from '@app/assets/images/logo_stacked.png';
import Button from '@app/components/Common/Button';
import ThemedText from '@app/components/Common/ThemedText';
import { ArrowPath, ArrowRightOnRectangle } from '@nandorojo/heroicons/24/outline';
import { ExclamationTriangle } from '@nandorojo/heroicons/24/solid';
import { Image } from 'expo-image';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';

interface ServerUnreachableProps {
  serverUrl: string;
  errorDescription?: string | null;
  retrying: boolean;
  attempts: number;
  onRetry: () => void;
  onLogout: () => void;
}

/**
 * Shown on start-up when the saved server can't be reached. Keeps the saved
 * server and login so "Try again" picks up where you left off; "Log out"
 * (after confirming) forgets them and goes back to the server address screen.
 */
export default function ServerUnreachable({
  serverUrl,
  errorDescription,
  retrying,
  attempts,
  onRetry,
  onLogout,
}: ServerUnreachableProps) {
  const dimensions = useWindowDimensions();

  const confirmLogout = () => {
    Alert.alert(
      'Log out?',
      `You'll be signed out and will need to enter the server address and log in again.\n\n${serverUrl}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: onLogout },
      ],
      { cancelable: true }
    );
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-900"
      contentContainerClassName="flex-grow justify-center px-4 py-10"
    >
      <View className="items-center">
        <Image
          style={{ width: '100%', height: dimensions.height * 0.2 }}
          contentFit="contain"
          source={LogoStacked}
        />
      </View>

      <View className="mt-8 w-full rounded-lg bg-gray-800/80 px-8 py-8 sm:mx-auto sm:max-w-md">
        <View className="flex flex-row items-center gap-3">
          <ExclamationTriangle width={28} height={28} color="#facc15" />
          <ThemedText className="flex-1 text-2xl font-bold text-white">
            Can&apos;t reach your server
          </ThemedText>
        </View>

        <ThemedText className="mt-4 text-base text-gray-300">
          Plex Request couldn&apos;t connect to:
        </ThemedText>
        <ThemedText className="mt-1 text-base font-bold text-indigo-300">
          {serverUrl}
        </ThemedText>

        <ThemedText className="mt-4 text-sm text-gray-400">
          Check your Wi-Fi or mobile data, and turn on your VPN if you&apos;re away
          from home. Your login is kept, so you won&apos;t need to sign in again.
        </ThemedText>

        {!!errorDescription && (
          <ThemedText className="mt-3 text-xs text-red-400">
            {attempts > 1 ? `Still unreachable (attempt ${attempts}): ` : ''}
            {errorDescription}
          </ThemedText>
        )}

        <View className="mt-8 flex flex-col gap-3">
          <Button
            buttonType="primary"
            disabled={retrying}
            onClick={onRetry}
            forceClassName="flex w-full flex-row items-center justify-center gap-2 rounded-md border border-indigo-500 bg-indigo-600/80 px-4 py-3 disabled:opacity-50"
          >
            {retrying ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <ArrowPath width={20} height={20} color="#ffffff" />
            )}
            <ThemedText className="text-base font-bold text-white">
              {retrying ? 'Connecting...' : 'Try again'}
            </ThemedText>
          </Button>

          <Button
            buttonType="ghost"
            disabled={retrying}
            onClick={confirmLogout}
            forceClassName="flex w-full flex-row items-center justify-center gap-2 rounded-md border border-gray-600 bg-gray-800/80 px-4 py-3 disabled:opacity-50"
          >
            <ArrowRightOnRectangle width={20} height={20} color="#f87171" />
            <ThemedText className="text-base text-red-300">Log out</ThemedText>
          </Button>
        </View>
      </View>
    </ScrollView>
  );
}
