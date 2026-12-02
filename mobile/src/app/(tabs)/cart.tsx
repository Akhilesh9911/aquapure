import { Image } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Empty, QtyStepper, Row } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { inr } from '@/lib/format';
import { useTheme } from '@/lib/theme';

export default function CartScreen() {
  const { colors } = useTheme();
  const { isDealer } = useAuth();
  const cart = useCart();
  const accent = isDealer ? colors.dealer : colors.primary;

  if (!cart.lines.length) {
    return (
      <Empty
        icon="cart-outline"
        title="Your cart is empty"
        subtitle={isDealer ? 'Add products in bulk from the wholesale catalogue.' : 'Browse purifiers, filters and spares to get started.'}
        action={<Button title="Start shopping" onPress={() => router.navigate('/')} color={accent} />}
      />
    );
  }

  const toFreeShipping = 999 - cart.subtotal;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={cart.lines}
        keyExtractor={(l) => l.product.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          !isDealer && toFreeShipping > 0 ? (
            <View style={[styles.notice, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primary, fontWeight: '600' }}>Add {inr(toFreeShipping)} more for free delivery</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item: { product, qty } }) => (
          <Card style={styles.line} onPress={() => router.push(`/product/${product.id}`)}>
            <Image source={product.imageUrl} style={styles.image} contentFit="contain" />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={2} style={[styles.name, { color: colors.text }]}>{product.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
                {inr(product.unitPrice)} each{isDealer ? ` · min ${product.minQty}` : ''}
              </Text>
              <View style={styles.lineBottom}>
                <QtyStepper value={qty} step={product.minQty} min={product.minQty} onChange={(v) => cart.setQty(product.id, v)} />
                <Text style={[styles.lineTotal, { color: colors.text }]}>{inr(product.unitPrice * qty)}</Text>
              </View>
            </View>
          </Card>
        )}
        ListFooterComponent={
          <Card style={{ marginTop: 4 }}>
            <Row label={`Subtotal (${cart.count} items)`} value={inr(cart.subtotal)} />
            <Row label="Delivery" value={cart.shipping ? inr(cart.shipping) : 'Free'} />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Row label="Total" value={inr(cart.total)} bold />
          </Card>
        }
      />
      <View style={[styles.footer, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Total</Text>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{inr(cart.total)}</Text>
        </View>
        <Button title="Checkout" icon="arrow-forward" onPress={() => router.push('/checkout')} color={accent} style={{ flex: 1.3 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { padding: 12, borderRadius: 12, marginBottom: 4 },
  line: { flexDirection: 'row', gap: 12, padding: 12 },
  image: { width: 76, height: 76, borderRadius: 12, backgroundColor: '#fff' },
  name: { fontSize: 14, fontWeight: '700' },
  lineBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  lineTotal: { fontSize: 15, fontWeight: '800' },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 8 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
});
