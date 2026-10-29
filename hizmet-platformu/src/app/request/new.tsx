import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/ui';
import { getService } from '../../data/mock';
import { useApp } from '../../store/AppContext';
import { colors, radius, spacing } from '../../theme';

const districts = ['Kadıköy', 'Beşiktaş', 'Şişli', 'Üsküdar', 'Ataşehir', 'Bakırköy', 'Sarıyer', 'Maltepe', 'Beylikdüzü'];

function upcomingDays(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return {
      value: d.toISOString().slice(0, 10),
      day: d.toLocaleDateString('tr-TR', { weekday: 'short' }),
      date: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
    };
  });
}

export default function NewRequestScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const service = getService(serviceId);
  const { createRequest, setRole } = useApp();
  const days = useMemo(() => upcomingDays(10), []);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [district, setDistrict] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');

  if (!service) return <Text style={{ padding: spacing.lg }}>Hizmet bulunamadı.</Text>;

  const questionCount = service.questions.length;
  const totalSteps = questionCount + 1;
  const isDetailsStep = step === questionCount;
  const question = service.questions[step];
  const canContinue = isDetailsStep ? Boolean(district && date) : Boolean(answers[question.id]);

  const submit = () => {
    const id = createRequest({ serviceId: service.id, answers, note: note.trim(), city: 'İstanbul', district, date });
    setRole('customer');
    router.dismissAll();
    router.push(`/request/${id}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${((step + 1) / totalSteps) * 100}%` }]} />
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
          <Text style={styles.serviceName}>{service.name}</Text>
          <Text style={styles.stepLabel}>
            Adım {step + 1} / {totalSteps}
          </Text>

          {!isDetailsStep ? (
            <>
              <Text style={styles.question}>{question.label}</Text>
              {question.options.map((opt) => {
                const selected = answers[question.id] === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setAnswers((a) => ({ ...a, [question.id]: opt }))}
                    style={[styles.option, selected && styles.optionSelected]}>
                    <Ionicons
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={22}
                      color={selected ? colors.primary : colors.textMuted}
                    />
                    <Text style={styles.optionText}>{opt}</Text>
                  </Pressable>
                );
              })}
            </>
          ) : (
            <>
              <Text style={styles.question}>Hizmet nerede verilecek?</Text>
              <View style={styles.chips}>
                {districts.map((d) => (
                  <Chip key={d} label={d} selected={district === d} onPress={() => setDistrict(d)} />
                ))}
              </View>

              <Text style={[styles.question, { marginTop: spacing.xl }]}>Ne zaman?</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                {days.map((d) => {
                  const selected = date === d.value;
                  return (
                    <Pressable key={d.value} onPress={() => setDate(d.value)} style={[styles.day, selected && styles.optionSelected]}>
                      <Text style={[styles.dayName, selected && { color: colors.primaryDark }]}>{d.day}</Text>
                      <Text style={styles.dayDate}>{d.date}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.question, { marginTop: spacing.xl }]}>Eklemek istediğin bir not var mı?</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Örn. evde kedi var, otopark mevcut…"
                placeholderTextColor={colors.textMuted}
                multiline
                style={styles.textArea}
              />
            </>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 && <Button title="Geri" variant="outline" onPress={() => setStep((s) => s - 1)} style={{ flex: 1 }} />}
          <Button
            title={isDetailsStep ? 'Talebi Gönder' : 'Devam'}
            disabled={!canContinue}
            onPress={isDetailsStep ? submit : () => setStep((s) => s + 1)}
            style={{ flex: 2 }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.optionSelected]}>
      <Text style={{ color: selected ? colors.primaryDark : colors.text, fontWeight: selected ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  progressTrack: { height: 4, backgroundColor: colors.border },
  progressFill: { height: 4, backgroundColor: colors.primary },
  serviceName: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  stepLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  question: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionText: { fontSize: 16, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  day: {
    width: 68,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dayName: { fontSize: 12, color: colors.textMuted, fontWeight: '600', textTransform: 'capitalize' },
  dayDate: { fontSize: 14, color: colors.text, fontWeight: '700', marginTop: 2 },
  textArea: {
    minHeight: 100,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: 'top',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
