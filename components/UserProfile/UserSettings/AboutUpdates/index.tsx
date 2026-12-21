import AppLogo from '@app/components/Common/AppLogo';
import {
  checkForAppUpdate,
  currentVersion,
  getAutoCheck,
  getLastCheck,
  RELEASES_URL,
  setAutoCheck,
  UPSTREAM_VERSION,
  type UpdateCheckResult,
} from '@app/utils/appUpdates';
import {
  ArrowDownTray,
  ArrowPath,
  ArrowTopRightOnSquare,
  Check,
} from '@nandorojo/heroicons/24/outline';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  Switch,
  Text,
  View,
} from 'react-native';

const card = {
  backgroundColor: '#1f1f1f',
  borderColor: '#2e2e2e',
  borderWidth: 1,
  borderRadius: 16,
  padding: 18,
} as const;

function formatChecked(ms: number | null) {
  if (!ms) return 'never';
  const d = new Date(ms);
  const sameDay = new Date().toDateString() === d.toDateString();
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return sameDay ? `today at ${time}` : `${d.toLocaleDateString()} ${time}`;
}

/** Settings › About & updates (Plex Request) */
const AboutUpdates = () => {
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [auto, setAuto] = useState(true);
  const [lastCheck, setLastCheck] = useState<number | null>(null);

  useEffect(() => {
    getAutoCheck().then(setAuto);
    getLastCheck().then(setLastCheck);
  }, []);

  const check = async () => {
    setChecking(true);
    const r = await checkForAppUpdate();
    setResult(r);
    setLastCheck(await getLastCheck());
    setChecking(false);
  };

  const toggleAuto = (value: boolean) => {
    setAuto(value);
    setAutoCheck(value);
  };

  const available = result?.status === 'available' ? result.release : null;

  return (
    <View style={{ paddingHorizontal: 16, gap: 18, paddingBottom: 24 }}>
      <View
        style={[card, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            backgroundColor: '#282828',
            borderWidth: 1,
            borderColor: '#3a3a3a',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppLogo size={38} ringColor="#282828" />
        </View>
        <View style={{ gap: 3, flex: 1 }}>
          <Text style={{ color: '#eeeeee', fontSize: 17, fontWeight: '800' }}>
            Plex Request
          </Text>
          <Text style={{ color: '#b3b3b3', fontSize: 13 }}>
            Version {currentVersion()} · based on Seerr {UPSTREAM_VERSION}
          </Text>
        </View>
      </View>

      {available ? (
        <View
          style={[
            card,
            { backgroundColor: '#2e2410', borderColor: '#7a5a10', gap: 12 },
          ]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <Text style={{ color: '#ffd36b', fontSize: 16, fontWeight: '800' }}>
              Update available
            </Text>
            <View
              style={{
                backgroundColor: '#e5a00d',
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <Text
                style={{ color: '#141414', fontSize: 12, fontWeight: '800' }}
              >
                v{available.version}
              </Text>
            </View>
          </View>
          {available.notes.length > 0 && (
            <View style={{ gap: 4 }}>
              <Text style={{ color: '#cccccc', fontSize: 13 }}>
                What&apos;s new
              </Text>
              {available.notes.map((line, i) => (
                <Text
                  key={i}
                  style={{ color: '#dddddd', fontSize: 13, lineHeight: 20 }}
                >
                  • {line}
                </Text>
              ))}
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Linking.openURL(available.apkUrl ?? available.pageUrl)
            }
            style={{
              minHeight: 50,
              borderRadius: 14,
              backgroundColor: '#e5a00d',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <ArrowDownTray color="#141414" width={18} height={18} />
            <Text style={{ color: '#141414', fontSize: 15, fontWeight: '800' }}>
              Download update
            </Text>
          </Pressable>
          <Text style={{ color: '#b3b3b3', fontSize: 12, textAlign: 'center' }}>
            {available.apkUrl
              ? 'Downloads the APK from GitHub – open it to install over this version.'
              : 'Opens the release on GitHub.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setResult(null)}
            style={{
              minHeight: 44,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#444444',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#eeeeee', fontSize: 14, fontWeight: '700' }}>
              Later
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={[card, { gap: 14 }]}>
          {result?.status === 'error' ? (
            <Text style={{ color: '#ff8a8a', fontSize: 14, fontWeight: '700' }}>
              {result.message}
            </Text>
          ) : result?.status === 'latest' ? (
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <Check color="#2ecc71" width={22} height={22} />
              <Text
                style={{ color: '#eeeeee', fontSize: 15, fontWeight: '700' }}
              >
                You&apos;re on the latest version
              </Text>
            </View>
          ) : null}
          <Text style={{ color: '#9a9a9a', fontSize: 13 }}>
            Last checked {formatChecked(lastCheck)}
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={checking}
            onPress={check}
            style={{
              minHeight: 50,
              borderRadius: 14,
              backgroundColor: '#e5a00d',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              opacity: checking ? 0.7 : 1,
            }}
          >
            {checking ? (
              <ActivityIndicator color="#141414" />
            ) : (
              <ArrowPath color="#141414" width={18} height={18} />
            )}
            <Text style={{ color: '#141414', fontSize: 15, fontWeight: '800' }}>
              {checking ? 'Checking…' : 'Check for updates'}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={[card, { padding: 0 }]}>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: auto }}
          onPress={() => toggleAuto(!auto)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingHorizontal: 18,
            paddingVertical: 12,
            minHeight: 56,
          }}
        >
          <View style={{ gap: 2, flex: 1 }}>
            <Text style={{ color: '#eeeeee', fontSize: 14, fontWeight: '700' }}>
              Check automatically
            </Text>
            <Text style={{ color: '#9a9a9a', fontSize: 12 }}>
              Once a day, when you open the app
            </Text>
          </View>
          <Switch
            value={auto}
            onValueChange={toggleAuto}
            trackColor={{ false: '#444444', true: '#e5a00d' }}
            thumbColor="#eeeeee"
          />
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(RELEASES_URL)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 18,
            minHeight: 52,
            borderTopWidth: 1,
            borderTopColor: '#2e2e2e',
          }}
        >
          <Text style={{ color: '#eeeeee', fontSize: 14, fontWeight: '700' }}>
            View all releases on GitHub
          </Text>
          <ArrowTopRightOnSquare color="#a3a3a3" width={18} height={18} />
        </Pressable>
      </View>
    </View>
  );
};

export default AboutUpdates;
