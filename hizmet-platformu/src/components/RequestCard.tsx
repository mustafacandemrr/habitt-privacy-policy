import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { getCategory, getService } from '../data/mock';
import type { ServiceRequest } from '../data/types';
import { colors, formatDate } from '../theme';
import { Card, StatusBadge } from './ui';

export function RequestCard({
  request,
  quoteCount,
  onPress,
  showCustomer,
}: {
  request: ServiceRequest;
  quoteCount?: number;
  onPress: () => void;
  showCustomer?: boolean;
}) {
  const service = getService(request.serviceId);
  const category = service && getCategory(service.categoryId);
  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: `${category?.color ?? colors.primary}22` }]}>
          <Ionicons name={category?.icon ?? 'briefcase-outline'} size={22} color={category?.color ?? colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{service?.name}</Text>
          <Text style={styles.meta}>
            {showCustomer ? `${request.customerName} · ` : ''}
            {request.district}, {request.city} · {formatDate(request.date)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </View>
      <View style={[styles.row, { marginTop: 12, justifyContent: 'space-between' }]}>
        <StatusBadge status={request.status} />
        {quoteCount !== undefined && (
          <Text style={styles.quotes}>
            <Ionicons name="pricetags-outline" size={13} /> {quoteCount} teklif
          </Text>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  quotes: { fontSize: 13, color: colors.primaryDark, fontWeight: '600' },
});
