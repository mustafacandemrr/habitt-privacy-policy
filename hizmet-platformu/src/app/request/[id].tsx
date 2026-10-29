import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, EmptyState, SectionTitle, Stars, StatusBadge } from '../../components/ui';
import { currentProviderId, getProvider, getService } from '../../data/mock';
import type { Quote } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { colors, formatDate, formatPrice, spacing } from '../../theme';

function confirm(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Onayla', onPress: onConfirm },
  ]);
}

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { requests, role, quotesFor, acceptQuote, cancelRequest, completeRequest, openConversation } = useApp();
  const request = requests.find((r) => r.id === id);

  if (!request) return <EmptyState icon="alert-circle-outline" title="Talep bulunamadı" text="Bu talep silinmiş olabilir." />;

  const service = getService(request.serviceId)!;
  const quotes = quotesFor(request.id);
  const isProviderView = role === 'provider';
  const myQuote = quotes.find((q) => q.providerId === currentProviderId);
  const hiredQuote = quotes.find((q) => q.id === request.hiredQuoteId);

  const message = (providerId: string) => router.push(`/chat/${openConversation(providerId, request.id)}`);

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48 }}>
      <Stack.Screen options={{ title: service.name }} />

      <Card>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{service.name}</Text>
          <StatusBadge status={request.status} />
        </View>
        <Detail icon="location-outline" text={`${request.district}, ${request.city}`} />
        <Detail icon="calendar-outline" text={formatDate(request.date)} />
        {isProviderView && <Detail icon="person-outline" text={request.customerName} />}
        <View style={styles.divider} />
        {service.questions.map((q) => (
          <View key={q.id} style={styles.answer}>
            <Text style={styles.answerLabel}>{q.label}</Text>
            <Text style={styles.answerValue}>{request.answers[q.id] ?? '—'}</Text>
          </View>
        ))}
        {request.note ? (
          <View style={styles.answer}>
            <Text style={styles.answerLabel}>Not</Text>
            <Text style={styles.answerValue}>{request.note}</Text>
          </View>
        ) : null}
      </Card>

      {isProviderView ? (
        <>
          <SectionTitle>Teklifin</SectionTitle>
          {myQuote ? (
            <Card>
              <Text style={styles.price}>{formatPrice(myQuote.price)}</Text>
              <Text style={styles.body}>{myQuote.message}</Text>
            </Card>
          ) : (
            <Text style={styles.muted}>
              Bu talebe henüz teklif vermedin. Şu ana kadar {quotes.length} teklif verildi.
            </Text>
          )}
          {request.status === 'open' && (
            <Button
              title={myQuote ? 'Teklifi Güncelle' : 'Teklif Ver'}
              onPress={() => router.push(`/quote/${request.id}`)}
              style={{ marginTop: spacing.lg }}
            />
          )}
        </>
      ) : (
        <>
          {hiredQuote && (
            <>
              <SectionTitle>Anlaştığın hizmet veren</SectionTitle>
              <QuoteCard quote={hiredQuote} highlighted onMessage={() => message(hiredQuote.providerId)} />
              {request.status === 'hired' && (
                <Button
                  title="İş Tamamlandı"
                  onPress={() => confirm('İş tamamlandı mı?', 'Talep tamamlandı olarak işaretlenecek.', () => completeRequest(request.id))}
                  style={{ marginTop: spacing.md }}
                />
              )}
            </>
          )}

          {request.status === 'open' && (
            <>
              <SectionTitle>Gelen Teklifler ({quotes.length})</SectionTitle>
              {quotes.length === 0 ? (
                <Card style={{ alignItems: 'center', gap: spacing.sm }}>
                  <Ionicons name="hourglass-outline" size={32} color={colors.accent} />
                  <Text style={styles.body}>Talebin hizmet verenlere iletildi. Teklifler birazdan burada görünecek.</Text>
                </Card>
              ) : (
                quotes.map((q, i) => (
                  <QuoteCard
                    key={q.id}
                    quote={q}
                    cheapest={i === 0 && quotes.length > 1}
                    onMessage={() => message(q.providerId)}
                    onAccept={() =>
                      confirm(
                        'Teklifi kabul et',
                        `${getProvider(q.providerId)?.name} ile ${formatPrice(q.price)} karşılığında anlaşmak istiyor musun?`,
                        () => acceptQuote(q.id),
                      )
                    }
                  />
                ))
              )}
              <Button
                title="Talebi İptal Et"
                variant="danger"
                onPress={() => confirm('Talebi iptal et', 'Bu talep iptal edilecek.', () => cancelRequest(request.id))}
                style={{ marginTop: spacing.xl }}
              />
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

function Detail({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.detail}>
      <Ionicons name={icon} size={16} color={colors.textMuted} />
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

function QuoteCard({
  quote,
  cheapest,
  highlighted,
  onAccept,
  onMessage,
}: {
  quote: Quote;
  cheapest?: boolean;
  highlighted?: boolean;
  onAccept?: () => void;
  onMessage: () => void;
}) {
  const provider = getProvider(quote.providerId);
  if (!provider) return null;
  return (
    <Card style={[{ marginBottom: spacing.md }, highlighted && { borderColor: colors.primary, borderWidth: 2 }]}>
      {cheapest && (
        <View style={styles.cheapest}>
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>EN UYGUN FİYAT</Text>
        </View>
      )}
      <Pressable style={styles.providerRow} onPress={() => router.push(`/provider/${provider.id}`)}>
        <Avatar name={provider.name} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.providerName}>{provider.name}</Text>
            {provider.verified && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Stars rating={provider.rating} size={12} />
            <Text style={styles.muted}>
              {provider.rating.toFixed(1)} ({provider.reviews.length} yorum)
            </Text>
          </View>
        </View>
        <Text style={styles.price}>{formatPrice(quote.price)}</Text>
      </Pressable>
      <Text style={[styles.body, { marginTop: spacing.md }]}>{quote.message}</Text>
      <View style={styles.actions}>
        <Button title="Mesaj" variant="outline" onPress={onMessage} style={{ flex: 1, paddingVertical: 10 }} />
        {onAccept && <Button title="Kabul Et" onPress={onAccept} style={{ flex: 1, paddingVertical: 10 }} />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.md },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, flex: 1 },
  detail: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 6 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  answer: { marginBottom: spacing.sm },
  answerLabel: { fontSize: 12, color: colors.textMuted },
  answerValue: { fontSize: 15, color: colors.text, fontWeight: '600', marginTop: 2 },
  body: { fontSize: 14, color: colors.text, lineHeight: 20, flexShrink: 1 },
  muted: { fontSize: 12, color: colors.textMuted },
  price: { fontSize: 18, fontWeight: '800', color: colors.primaryDark },
  providerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  providerName: { fontSize: 16, fontWeight: '700', color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  cheapest: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: spacing.md,
  },
});
