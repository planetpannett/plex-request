import useRequestCounts from '@app/hooks/useRequestCounts';
import { router } from 'expo-router';
import { Platform, Pressable, Text, View } from 'react-native';

interface CounterProps {
  value: number;
  label: string;
  filter: string;
  colors: { bg: string; border: string; value: string; label: string };
}

function Counter({ value, label, filter, colors }: CounterProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}`}
      onPress={() => router.push(`/requests?filter=${filter}`)}
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 12,
        minHeight: 64,
      }}
    >
      <Text style={{ color: colors.value, fontSize: 22, fontWeight: '800' }}>
        {value}
      </Text>
      <Text style={{ color: colors.label, fontSize: 12, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Home header: heading plus "Need approval / Downloading / Ready" counters. */
export default function RequestCounters() {
  const { counts } = useRequestCounts();

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 14 }}>
      {!Platform.isTV && (
        <Text
          style={{
            color: '#eeeeee',
            fontSize: 26,
            lineHeight: 32,
            fontWeight: '800',
            letterSpacing: -0.4,
          }}
        >
          What do you want to watch?
        </Text>
      )}
      {counts && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Counter
            value={counts.pending}
            label="Need approval"
            filter="pending"
            colors={{
              bg: '#2e1a12',
              border: '#6b3420',
              value: '#ff7a45',
              label: '#ffc7b0',
            }}
          />
          <Counter
            value={counts.processing}
            label="Downloading"
            filter="processing"
            colors={{
              bg: '#1f1f1f',
              border: '#2e2e2e',
              value: '#e5a00d',
              label: '#cccccc',
            }}
          />
          <Counter
            value={counts.available}
            label="Ready to watch"
            filter="available"
            colors={{
              bg: '#0f2419',
              border: '#1d4a31',
              value: '#2ecc71',
              label: '#a9e6c3',
            }}
          />
        </View>
      )}
    </View>
  );
}
