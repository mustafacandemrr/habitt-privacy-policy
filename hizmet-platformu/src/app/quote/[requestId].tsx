import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { Button, Card } from '../../components/ui';
import { currentProviderId, getService } from '../../data/mock';
import { useApp } from '../../store/AppContext';
import { colors, formatPrice, radius, spacing } from '../../theme';

export default function QuoteScreen() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const { requests, quotesFor, sendQuote } = useApp();
  const request = requests.find((r) => r.id === requestId);
  const existing = request ? quotesFor(request.id).find((q) => q.providerId === currentProviderId) : undefined;

  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [message, setMessage] = useState(existing?.message ?? '');

  if (!request) return null;
  const service = getService(request.serviceId)!;
  const amount = Number(price.replace(/\D/g, ''));
  const valid = amount > 0 && message.trim().length >= 10;

  const submit = () => {
    sendQuote(request.id, amount, message.trim());
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={styles.service}>{service.name}</Text>
          <Text style={styles.muted}>
            {request.customerName} · {request.district}
          </Text>
          <Text style={[styles.muted, { marginTop: spacing.sm }]}>
            Bu hizmet için ortalama fiyat: {formatPrice(service.avgPrice[0])} – {formatPrice(service.avgPrice[1])}
          </Text>
        </Card>

        <Text style={styles.label}>Fiyat (₺)</Text>
        <TextInput
          value={price}
          onChangeText={(t) => setPrice(t.replace(/\D/g, ''))}
          keyboardType="number-pad"
          placeholder="Örn. 1500"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.label}>Müşteriye mesajın</Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          multiline
          placeholder="Hizmetin kapsamını, süreyi ve neden seni seçmeleri gerektiğini anlat…"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { minHeight: 120, textAlignVertical: 'top' }]}
        />
        <Text style={styles.muted}>En az 10 karakter.</Text>

        <Button title={existing ? 'Teklifi Güncelle' : 'Teklifi Gönder'} onPress={submit} disabled={!valid} style={{ marginTop: spacing.xl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  service: { fontSize: 18, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: spacing.xl, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
  },
});
