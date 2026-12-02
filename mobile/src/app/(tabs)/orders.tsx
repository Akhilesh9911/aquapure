import { router } from 'expo-router';
import { collection, orderBy, query, where } from 'firebase/firestore';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, Empty, FadeIn, Loading } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { db } from '@/lib/firebase';
import { formatDate, inr, ORDER_STATUS } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { Order } from '@/lib/types';

export default function OrdersScreen() {
  const { colors } = useTheme();
  const { user, isDealer } = useAuth();
  const { data: orders, loading, error } = useLiveQuery<Order>(
    user ? query(collection(db, 'orders'), where('userId', '==', user.uid), orderBy('createdAt', 'desc')) : null,
    [user?.uid],
  );

  if (loading) return <Loading />;
  if (!orders.length) {
    return (
      <Empty
        icon={error ? 'cloud-offline-outline' : 'receipt-outline'}
        title={error ? 'Could not load orders' : 'No orders yet'}
        subtitle={error ?? (isDealer ? 'Your bulk orders will appear here.' : 'Orders you place will show up here with live status updates.')}
        action={!error && <Button title="Browse products" onPress={() => router.navigate('/')} />}
      />
    );
  }

  return (
    <FlatList
      data={orders}
      keyExtractor={(o) => o.id}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      renderItem={({ item, index }) => {
        const s = ORDER_STATUS[item.status];
        return (
          <FadeIn delay={Math.min(index, 6) * 50}>
            <Card onPress={() => router.push(`/order/${item.id}`)}>
              <View style={styles.top}>
                <Text style={[styles.number, { color: colors.text }]}>{item.orderNumber}</Text>
                <Badge label={s.label} tone={s.tone} />
              </View>
              <Text numberOfLines={1} style={{ color: colors.muted, marginTop: 6 }}>
                {item.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
              </Text>
              <View style={styles.bottom}>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{formatDate(item.createdAt)} · {item.payment.method === 'cod' ? 'COD' : 'Paid online'}</Text>
                <Text style={[styles.total, { color: colors.text }]}>{inr(item.total)}</Text>
              </View>
            </Card>
          </FadeIn>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  number: { fontSize: 15, fontWeight: '800' },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  total: { fontSize: 16, fontWeight: '800' },
});
