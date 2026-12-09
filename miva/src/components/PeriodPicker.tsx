import { ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { PERIODS, type Period } from '../data/summary';
import { useI18n } from '../i18n';
import { colors, elevation, fonts, radius, sizes, spacing } from '../theme/tokens';
import { OptionList, Sheet } from './Sheet';
import { Text } from './Text';

/** Centered pill "This Month ⌄" that opens a period sheet (Stats references). */
export function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const { s } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ alignItems: 'center' }}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${s.stats.period}: ${s.periods[value]}`}
        style={({ pressed }) => [
          { minHeight: sizes.minTouch - 4, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, opacity: pressed ? 0.8 : 1 },
          elevation,
        ]}
      >
        <Text variant="bodyStrong" style={{ fontFamily: fonts.semibold }}>{s.periods[value]}</Text>
        <ChevronDown size={18} strokeWidth={sizes.iconStroke} color={colors.text} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={s.stats.period}>
        <OptionList
          options={PERIODS.map((p) => ({ value: p, label: s.periods[p] }))}
          value={value}
          onSelect={(p) => {
            onChange(p);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}
