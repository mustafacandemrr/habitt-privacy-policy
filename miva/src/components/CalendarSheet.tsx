import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useI18n } from '../i18n';
import { formatMonth, startOfDay } from '../lib/format';
import { colors, fonts, radius, sizes, spacing } from '../theme/tokens';
import { Sheet } from './Sheet';
import { Text } from './Text';

/**
 * Month grid date picker. `range="past"` (transactions): future days are disabled.
 * `range="future"` (goal target dates): today and earlier are disabled.
 */
export function CalendarSheet({ visible, value, onClose, onSelect, title, range = 'past' }: { visible: boolean; value: Date; onClose: () => void; onSelect: (d: Date) => void; title: string; range?: 'past' | 'future' }) {
  const { locale, lang, s } = useI18n();
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const today = startOfDay(new Date());
  const weekStart = lang === 'tr' ? 1 : 0;

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const lead = (first.getDay() - weekStart + 7) % 7;
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  }, [month, weekStart]);

  const weekdays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(new Date(2024, 0, 7 + ((i + weekStart) % 7)))),
    [locale, weekStart],
  );
  const canNext = range === 'future' || new Date(month.getFullYear(), month.getMonth() + 1, 1) <= today;
  const canPrev = range === 'past' || month > new Date(today.getFullYear(), today.getMonth(), 1);
  const step = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm }}>
        <Pressable disabled={!canPrev} onPress={() => step(-1)} accessibilityRole="button" accessibilityLabel={s.history.prevMonth} style={{ width: sizes.minTouch, height: sizes.minTouch, alignItems: 'center', justifyContent: 'center', opacity: canPrev ? 1 : 0.3 }}>
          <ChevronLeft size={22} strokeWidth={sizes.iconStroke} color={colors.text} />
        </Pressable>
        <Text variant="bodyStrong">{formatMonth(month, locale)}</Text>
        <Pressable disabled={!canNext} onPress={() => step(1)} accessibilityRole="button" accessibilityLabel={s.history.nextMonth} style={{ width: sizes.minTouch, height: sizes.minTouch, alignItems: 'center', justifyContent: 'center', opacity: canNext ? 1 : 0.3 }}>
          <ChevronRight size={22} strokeWidth={sizes.iconStroke} color={colors.text} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {weekdays.map((w, i) => (
          <Text key={i} variant="caption" style={{ width: `${100 / 7}%`, textAlign: 'center' }}>{w}</Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.xs }}>
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={{ width: `${100 / 7}%`, height: sizes.minTouch }} />;
          const future = range === 'past' ? d > today : d <= today;
          const sel = startOfDay(value).getTime() === d.getTime();
          return (
            <View key={d.toISOString()} style={{ width: `${100 / 7}%`, height: sizes.minTouch, alignItems: 'center', justifyContent: 'center' }}>
              <Pressable
                disabled={future}
                onPress={() => onSelect(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: sel, disabled: future }}
                accessibilityLabel={new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(d)}
                style={{ width: 38, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? colors.accent : 'transparent' }}
              >
                <Text variant="body" style={{ color: sel ? colors.onAccent : future ? colors.progressTrack : colors.text, fontFamily: sel ? fonts.bold : fonts.medium }}>{d.getDate()}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}
