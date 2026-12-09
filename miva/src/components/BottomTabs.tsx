import type { BottomTabBarProps } from 'expo-router/tabs';
import { ChartColumn, House, PiggyBank, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, elevation, fonts, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

const meta: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Home', icon: House },
  stats: { label: 'Stats', icon: ChartColumn },
  savings: { label: 'Savings', icon: PiggyBank },
  profile: { label: 'Profile', icon: User },
};

export function BottomTabs({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingBottom: Math.max(insets.bottom, spacing.md) }} pointerEvents="box-none">
      <View
        accessibilityRole="tablist"
        style={[
          {
            flexDirection: 'row',
            height: sizes.tabBarHeight,
            padding: spacing.xs + 2,
            borderRadius: radius.pill,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.surfaceBorder,
          },
          elevation,
        ]}
      >
        {state.routes.map((route, i) => {
          const m = meta[route.name];
          if (!m) return null;
          const focused = state.index === i;
          const Icon = m.icon;
          const tint = focused ? colors.accentText : colors.muted;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={m.label}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                borderRadius: radius.pill,
                backgroundColor: focused ? colors.tabActiveBg : 'transparent',
              }}
            >
              <Icon size={24} strokeWidth={sizes.iconStroke} color={tint} />
              <Text variant="caption" style={{ color: tint, fontFamily: focused ? fonts.semibold : fonts.medium, lineHeight: 16 }}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Space the scroll content must leave for the floating tab bar. */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return sizes.tabBarHeight + Math.max(insets.bottom, spacing.md) + spacing.lg;
}
