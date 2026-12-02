import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { doc } from 'firebase/firestore';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Card, Empty, FadeIn, Loading, Row, SectionTitle } from '@/components/ui';
import { useLiveDoc } from '@/hooks/useLiveQuery';
import { db } from '@/lib/firebase';
import { formatAddress, formatDate, inr, ORDER_FLOW, ORDER_STATUS } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { Order } from '@/lib/types';

export default function OrderScreen() {
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const { colors } = useTheme();
  // Live: status changes made in the admin panel appear here instantly.
  const { data: order, loading } = useLiveDoc<Order>(id ? doc(db, 'orders', id) : null, [id]);

  if (loading) return <Loading />;
  if (!order) return <Empty icon="alert-circle-outline" title="Order not found" />;

  const s = ORDER_STATUS[order.status];
  const step = ORDER_FLOW.indexOf(order.status);
  const historyAt = (status: string) => order.statusHistory.find((h) => h.status === status)?.at;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {placed === '1' && (
        <FadeIn>
          <View style={[styles.success, { backgroundColor: colors.success + '18' }]}>
            <Ionicons name="checkmark-circle" size={44} color={colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }}>Order placed!</Text>
              <Text style={{ color: colors.muted, marginTop: 2 }}>We've sent a confirmation by email & SMS. You'll get a notification at every step.</Text>
            </View>
          </View>
        </FadeIn>
      )}

      <Card>
        <View style={styles.row}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17 }}>{order.orderNumber}</Text>
          <Badge label={s.label} tone={s.tone} />
        </View>
        <Text style={{ color: colors.muted, marginTop: 4 }}>
          {formatDate(order.createdAt)} · {order.role === 'dealer' ? 'Wholesale order' : 'Retail order'}
        </Text>

        {order.status !== 'cancelled' && order.status !== 'pending_payment' && (
          <View style={styles.timeline}>
            {ORDER_FLOW.map((st, i) => {
              const done = i <= step;
              const at = historyAt(st);
              return (
                <View key={st} style={styles.tlRow}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={[styles.dot, { backgroundColor: done ? colors.success : colors.border }]}>
                      {done && <Ionicons name="checkmark" size={12} color="#fff" />}
                    </View>
                    {i < ORDER_FLOW.length - 1 && <View style={[styles.line, { backgroundColor: i < step ? colors.success : colors.border }]} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 14 }}>
                    <Text style={{ color: done ? colors.text : colors.muted, fontWeight: done ? '700' : '500' }}>{ORDER_STATUS[st].label}</Text>
                    {at ? <Text style={{ color: colors.muted, fontSize: 12 }}>{formatDate(at)}</Text> : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
        {order.status === 'cancelled' && (
          <Text style={{ color: colors.danger, marginTop: 10 }}>{order.statusHistory.at(-1)?.note ?? 'This order was cancelled.'}</Text>
        )}
      </Card>

      <SectionTitle>{`Items (${order.itemCount})`}</SectionTitle>
      <Card style={{ gap: 12 }}>
        {order.items.map((item) => (
          <View key={item.productId} style={styles.item}>
            <Image source={item.imageUrl} style={styles.image} contentFit="contain" />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={2} style={{ color: colors.text, fontWeight: '600' }}>{item.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>{inr(item.unitPrice)} × {item.qty}</Text>
            </View>
            <Text style={{ color: colors.text, fontWeight: '700' }}>{inr(item.lineTotal)}</Text>
          </View>
        ))}
      </Card>

      <SectionTitle>Payment</SectionTitle>
      <Card>
        <Row label="Subtotal" value={inr(order.subtotal)} />
        <Row label="Delivery" value={order.shipping ? inr(order.shipping) : 'Free'} />
        <Row label="Total" value={inr(order.total)} bold />
        <View style={[styles.payRow, { borderColor: colors.border }]}>
          <Ionicons name={order.payment.method === 'cod' ? 'cash-outline' : 'card-outline'} size={18} color={colors.primary} />
          <Text style={{ color: colors.text, flex: 1 }}>
            {order.payment.method === 'cod' ? 'Cash on delivery' : order.payment.status === 'paid' ? `Paid via Razorpay · ${order.payment.razorpayPaymentId ?? ''}` : 'Online payment ' + order.payment.status}
          </Text>
        </View>
      </Card>

      <SectionTitle>Delivery address</SectionTitle>
      <Card>
        <Text style={{ color: colors.text, lineHeight: 20 }}>{formatAddress(order.address)}</Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  success: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 16, borderRadius: 18, marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeline: { marginTop: 18 },
  tlRow: { flexDirection: 'row', gap: 12 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, minHeight: 18 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  image: { width: 56, height: 56, borderRadius: 10, backgroundColor: '#fff' },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 10, paddingTop: 10 },
});
