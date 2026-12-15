import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/** Bottom sheet used for pickers. Closes on backdrop tap and Android back. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.scrim }} />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.card + 4,
            borderTopRightRadius: radius.card + 4,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.lg),
            maxHeight: '85%',
            width: '100%',
            maxWidth: sizes.maxContent,
            alignSelf: 'center',
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.progressTrack, marginBottom: spacing.md }} />
          <Text variant="title" accessibilityRole="header" style={{ textAlign: 'center', marginBottom: spacing.md }}>{title}</Text>
          <ScrollView>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function OptionList<T extends string>({ options, value, onSelect }: { options: { value: T; label: string }[]; value?: T; onSelect: (v: T) => void }) {
  return (
    <View style={{ gap: spacing.sm }}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onSelect(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: sel }}
            accessibilityLabel={o.label}
            style={{ minHeight: sizes.inputHeight + 4, borderRadius: radius.control + 6, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: sel ? colors.accent : colors.surfaceBorder, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center' }}
          >
            <Text variant="bodyStrong" style={{ flex: 1 }}>{o.label}</Text>
            {sel ? (
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                <Check size={14} strokeWidth={3} color={colors.onAccent} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
