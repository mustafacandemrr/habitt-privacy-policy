import { Pressable, View } from 'react-native';
import { colors, elevation, fonts, radius, sizes, type Tone } from '../theme/tokens';
import { Text } from './Text';

export type Segment<T extends string> = { value: T; label: string; tone?: Tone };

/** Pill track with a white/tinted active pill (references: Gelir/Gider, Tümü/Giderler/Gelirler). */
export function SegmentedControl<T extends string>({ segments, value, onChange, label }: { segments: Segment<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: colors.segmentTrack, borderRadius: radius.pill, padding: 4 }}>
      {segments.map((seg) => {
        const active = seg.value === value;
        const tone = seg.tone ? colors.tone[seg.tone] : null;
        return (
          <Pressable
            key={seg.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={seg.label}
            onPress={() => onChange(seg.value)}
            style={[
              { flex: 1, minHeight: sizes.minTouch - 4, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
              active && { backgroundColor: tone ? tone.bg : colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder },
              active && elevation,
            ]}
          >
            <Text variant="body" style={{ fontFamily: active ? fonts.semibold : fonts.medium, color: active ? (tone ? tone.fg : colors.accentText) : colors.muted }}>
              {seg.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
