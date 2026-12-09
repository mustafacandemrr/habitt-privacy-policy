import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { CategoryId } from '../data/types';
import { useI18n } from '../i18n';
import { colors, elevation, radius, sizes, spacing } from '../theme/tokens';
import { categoryVisual } from './categories';
import { Text } from './Text';

/** 4-column category tiles with a check badge on the selected one (Kategori Seç). */
export function CategoryGrid({ items, value, onChange }: { items: CategoryId[]; value: CategoryId; onChange: (c: CategoryId) => void }) {
  const { s } = useI18n();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs }}>
      {items.map((c) => {
        const v = categoryVisual[c];
        const t = colors.tone[v.tone];
        const selected = c === value;
        const Icon = v.icon;
        return (
          <View key={c} style={{ width: '25%', padding: spacing.xs }}>
            <Pressable
              onPress={() => onChange(c)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={s.categories[c]}
              style={[
                {
                  minHeight: 92,
                  borderRadius: radius.control + 6,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs + 2,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: 2,
                  backgroundColor: selected ? t.bg : colors.surface,
                  borderWidth: 1.5,
                  borderColor: selected ? colors.accent : colors.surfaceBorder,
                },
                elevation,
              ]}
            >
              <Icon size={28} strokeWidth={sizes.iconStroke} color={t.fg} />
              <Text variant="caption" numberOfLines={2} style={{ textAlign: 'center', color: colors.text, lineHeight: 17, fontSize: 13 }}>{s.categories[c]}</Text>
              {selected ? (
                <View style={{ position: 'absolute', top: -6, right: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={13} strokeWidth={3} color={colors.onAccent} />
                </View>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
