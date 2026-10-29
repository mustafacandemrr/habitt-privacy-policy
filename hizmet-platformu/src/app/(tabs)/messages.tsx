import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Card, EmptyState } from '../../components/ui';
import { getProvider, getService } from '../../data/mock';
import { useApp } from '../../store/AppContext';
import { colors, spacing } from '../../theme';

export default function MessagesScreen() {
  const { conversations, requests } = useApp();

  if (conversations.length === 0) {
    return <EmptyState icon="chatbubbles-outline" title="Mesaj yok" text="Bir teklif üzerinden hizmet verenle mesajlaşabilirsin." />;
  }

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
      {conversations.map((c) => {
        const provider = getProvider(c.providerId);
        const request = requests.find((r) => r.id === c.requestId);
        const last = c.messages[c.messages.length - 1];
        return (
          <Card key={c.id} style={styles.row} onPress={() => router.push(`/chat/${c.id}`)}>
            <Avatar name={provider?.name ?? '?'} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{provider?.name}</Text>
              <Text style={styles.service}>{request && getService(request.serviceId)?.name}</Text>
              <Text style={styles.preview} numberOfLines={1}>
                {last ? `${last.fromMe ? 'Sen: ' : ''}${last.text}` : 'Sohbeti başlat'}
              </Text>
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  service: { fontSize: 12, color: colors.primaryDark, fontWeight: '600' },
  preview: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
});
