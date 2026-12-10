import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { GoalIcon } from '../data/types';
import { useI18n } from '../i18n';
import { colors, radius, sizes, spacing } from '../theme/tokens';
import { goalVisual } from './GoalRow';

const ICONS = Object.keys(goalVisual) as GoalIcon[];

/** Row of tinted goal icons with a pink check on the selected one (New Goal / Edit Goal "Icon"). */
export function GoalIconPicker({ value, onChange }: { value: GoalIcon; onChange: (v: GoalIcon) => void }) {
  const { s } = useI18n();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={s.goalForm.icon} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {ICONS.map((key) => {
        const v = goalVisual[key];
        const sel = key === value;
        const t = colors.tone[v.tone];
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: sel }}
            accessibilityLabel={s.goalForm.icons[key]}
            style={{ width: 52, height: 52, borderRadius: radius.control + 4, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: sel ? colors.accent : colors.surfaceBorder }}
          >
            <v.icon size={24} strokeWidth={sizes.iconStroke} color={t.fg} />
            {sel ? (
              <View style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface }}>
                <Check size={11} strokeWidth={3} color={colors.onAccent} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
