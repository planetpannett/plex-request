import useRequestCounts from '@app/hooks/useRequestCounts';
import {
  Film,
  Home,
  QueueList,
  Tv,
} from '@nandorojo/heroicons/24/outline';
import {
  Film as FilmFilled,
  Home as HomeFilled,
  QueueList as QueueListFilled,
  Tv as TvFilled,
} from '@nandorojo/heroicons/24/solid';
import { router, usePathname } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, TVFocusGuideView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Taller than upstream's 56 to fit the text labels under the icons
export const BOTTOM_NAVIGATION_HEIGHT = 64;
const IOS_BOTTOM_INSET_OVERLAP = 30;

export const getBottomNavigationInset = (bottomInset: number) =>
  Platform.OS === 'ios'
    ? Math.max(bottomInset - IOS_BOTTOM_INSET_OVERLAP, 0)
    : bottomInset;

const tintColor = '#e5a00d';
const inactiveColor = '#a3a3a3';
const focusColor = '#ffffff';

interface NavigationItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ color: string; width: number; height: number }>;
  activeIcon: React.ComponentType<{
    color: string;
    width: number;
    height: number;
  }>;
}

const navigationItems: NavigationItem[] = [
  {
    path: '/',
    label: 'Home',
    icon: Home,
    activeIcon: HomeFilled,
  },
  {
    path: '/discover/movies',
    label: 'Movies',
    icon: Film,
    activeIcon: FilmFilled,
  },
  {
    path: '/discover/tv',
    label: 'TV Shows',
    icon: Tv,
    activeIcon: TvFilled,
  },
  {
    path: '/requests',
    label: 'Requests',
    icon: QueueList,
    activeIcon: QueueListFilled,
  },
];

export default function BottomNavigation() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const bottomInset = getBottomNavigationInset(insets.bottom);
  const [isFocused, setIsFocused] = useState<null | string>(null);
  const { counts } = useRequestCounts();
  const pending = counts?.pending ?? 0;

  return (
    <TVFocusGuideView autoFocus>
      <View
        className="flex-row border-t border-gray-700 bg-gray-800"
        style={{
          paddingBottom: bottomInset,
          height: BOTTOM_NAVIGATION_HEIGHT + bottomInset,
        }}
      >
        {navigationItems.map((item) => {
          const active = pathname === item.path;
          const IconComponent = active ? item.activeIcon : item.icon;
          const iconColor =
            isFocused === item.path
              ? focusColor
              : active
                ? tintColor
                : inactiveColor;
          const showBadge = item.path === '/requests' && pending > 0;

          return (
            <Pressable
              key={item.path}
              accessibilityRole="button"
              accessibilityLabel={
                showBadge ? `${item.label}, ${pending} need approval` : item.label
              }
              onPress={() => {
                if (pathname !== item.path) {
                  if (router.canDismiss()) {
                    router.dismissTo(item.path);
                  } else {
                    router.push(item.path);
                  }
                }
              }}
              className="flex-1 items-center justify-center"
              onFocus={() => setIsFocused(item.path)}
              onBlur={() => setIsFocused(null)}
            >
              <View className="items-center" style={{ gap: 3 }}>
                <View>
                  <IconComponent color={iconColor} width={24} height={24} />
                  {showBadge && (
                    <View
                      style={{
                        position: 'absolute',
                        top: -6,
                        right: -12,
                        minWidth: 18,
                        height: 18,
                        paddingHorizontal: 4,
                        borderRadius: 9,
                        backgroundColor: '#ff7a45',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        style={{
                          color: '#141414',
                          fontSize: 11,
                          fontWeight: '800',
                        }}
                      >
                        {pending > 99 ? '99+' : pending}
                      </Text>
                    </View>
                  )}
                </View>
                {!Platform.isTV && (
                  <Text
                    style={{
                      color: iconColor,
                      fontSize: 11,
                      fontWeight: active ? '700' : '600',
                    }}
                  >
                    {item.label}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </TVFocusGuideView>
  );
}
