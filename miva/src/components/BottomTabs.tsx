import type { BottomTabBarProps } from 'expo-router/tabs';
import { ChartColumn, House, PiggyBank, User } from './icons';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, elevation, fonts, radius, sizes, spacing } from '../theme/tokens';
import { useI18n } from '../i18n';
import type { Strings } from '../i18n/strings';
import { Text } from './Text';

const meta: Record<string, { label: keyof Strings['tabs']; icon: LucideIcon }> = {
  index: { label: 'home', icon: House },
  stats: { label: 'stats', icon: ChartColumn },
  savings: { label: 'savings', icon: PiggyBank },
  profile: { label: 'profile', icon: User },
};

export function BottomTabs({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { s } = useI18n();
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
              accessibilityLabel={s.tabs[m.label]}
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
              <Icon size={sizes.tabIcon} strokeWidth={sizes.iconStroke} color={tint} />
              <Text variant="caption" style={{ color: tint, fontFamily: focused ? fonts.semibold : fonts.medium, fontSize: 11, lineHeight: 14 }}>{s.tabs[m.label]}</Text>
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
