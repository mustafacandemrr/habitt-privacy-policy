import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { RequestCard } from '../../components/RequestCard';
import { Button, EmptyState } from '../../components/ui';
import { useApp } from '../../store/AppContext';
import { colors, spacing } from '../../theme';

export default function RequestsScreen() {
  const { role, myRequests, jobFeed, quotesFor } = useApp();

  if (role === 'provider') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.intro}>Hizmet verdiğin alanlarda açık talepler. Teklif vererek iş kazan.</Text>
        {jobFeed.length === 0 ? (
          <EmptyState icon="briefcase-outline" title="Şu an açık iş yok" text="Yeni talepler geldiğinde burada görünecek." />
        ) : (
          jobFeed.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              showCustomer
              quoteCount={quotesFor(r.id).length}
              onPress={() => router.push(`/request/${r.id}`)}
            />
          ))
        )}
      </ScrollView>
    );
  }

  const active = myRequests.filter((r) => r.status === 'open' || r.status === 'hired');
  const past = myRequests.filter((r) => r.status === 'completed' || r.status === 'cancelled');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {myRequests.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="Henüz talebin yok"
          text="Keşfet sekmesinden bir hizmet seçerek ilk talebini oluştur."
        />
      ) : (
        <>
          {active.length > 0 && <Text style={styles.heading}>Aktif</Text>}
          {active.map((r) => (
            <RequestCard key={r.id} request={r} quoteCount={quotesFor(r.id).length} onPress={() => router.push(`/request/${r.id}`)} />
          ))}
          {past.length > 0 && <Text style={styles.heading}>Geçmiş</Text>}
          {past.map((r) => (
            <RequestCard key={r.id} request={r} onPress={() => router.push(`/request/${r.id}`)} />
          ))}
        </>
      )}
      <Button title="Yeni Talep Oluştur" onPress={() => router.push('/')} variant="outline" style={{ marginTop: spacing.lg }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: 40 },
  intro: { color: colors.textMuted, marginBottom: spacing.lg },
  heading: { fontSize: 15, fontWeight: '700', color: colors.textMuted, marginBottom: spacing.sm, marginTop: spacing.sm },
});
