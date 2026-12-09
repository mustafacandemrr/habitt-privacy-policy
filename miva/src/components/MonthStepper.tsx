import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useI18n } from '../i18n';
import { formatMonth } from '../lib/format';
import { colors, elevation, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/** ‹ 📅 Aralık 2026 › — next is disabled past the current month. */
export function MonthStepper({ month, onChange }: { month: Date; onChange: (d: Date) => void }) {
  const { locale, s } = useI18n();
  const now = new Date();
  const canNext = month.getFullYear() < now.getFullYear() || (month.getFullYear() === now.getFullYear() && month.getMonth() < now.getMonth());
  const step = (n: number) => onChange(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const btn = { width: sizes.minTouch, height: sizes.minTouch, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.surfaceBorder, paddingHorizontal: spacing.xs }, elevation]}>
      <Pressable onPress={() => step(-1)} accessibilityRole="button" accessibilityLabel={s.history.prevMonth} style={btn}>
        <ChevronLeft size={22} strokeWidth={sizes.iconStroke} color={colors.text} />
      </Pressable>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
        <CalendarDays size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
        <Text variant="title" accessibilityRole="header">{formatMonth(month, locale)}</Text>
      </View>
      <Pressable disabled={!canNext} onPress={() => step(1)} accessibilityRole="button" accessibilityLabel={s.history.nextMonth} accessibilityState={{ disabled: !canNext }} style={[btn, { opacity: canNext ? 1 : 0.3 }]}>
        <ChevronRight size={22} strokeWidth={sizes.iconStroke} color={colors.text} />
      </Pressable>
    </View>
  );
}
