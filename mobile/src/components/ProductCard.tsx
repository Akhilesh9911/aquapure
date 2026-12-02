import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { discountPct, inr } from '@/lib/format';
import { radius, useTheme } from '@/lib/theme';
import type { PricedProduct } from '@/lib/types';
import { QtyStepper } from './ui';

export function ProductCard({ product, width }: { product: PricedProduct; width: number }) {
  const { colors } = useTheme();
  const { isDealer } = useAuth();
  const cart = useCart();
  const qty = cart.qtyOf(product.id);
  const off = discountPct(product.unitPrice, product.mrp);
  const outOfStock = product.stock <= 0;

  return (
    <Pressable
      onPress={() => router.push(`/product/${product.id}`)}
      style={({ pressed }) => [
        styles.card,
        { width, backgroundColor: colors.card, borderColor: colors.border, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: '#fff' }]}>
        <Image source={product.imageUrl} style={styles.image} contentFit="contain" transition={250} placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4' }} />
        {off > 0 && (
          <View style={[styles.offTag, { backgroundColor: isDealer ? colors.dealer : colors.success }]}>
            <Text style={styles.offText}>{off}% OFF</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text numberOfLines={2} style={[styles.name, { color: colors.text }]}>{product.name}</Text>
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={12} color="#F5A524" />
          <Text style={[styles.rating, { color: colors.muted }]}>{product.rating.toFixed(1)} · {product.brand}</Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: isDealer ? colors.dealer : colors.text }]}>{inr(product.unitPrice)}</Text>
          {product.mrp > product.unitPrice && <Text style={[styles.mrp, { color: colors.muted }]}>{inr(product.mrp)}</Text>}
        </View>
        {isDealer && <Text style={[styles.minQty, { color: colors.dealer }]}>Wholesale · min {product.minQty}</Text>}
        <View style={{ marginTop: 8 }}>
          {outOfStock ? (
            <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 13 }}>Out of stock</Text>
          ) : qty > 0 ? (
            <QtyStepper value={qty} step={product.minQty} min={product.minQty} onChange={(v) => cart.setQty(product.id, v)} />
          ) : (
            <Pressable
              onPress={() => cart.add(product.id)}
              style={[styles.addBtn, { backgroundColor: isDealer ? colors.dealerSoft : colors.primarySoft }]}
            >
              <Ionicons name="cart-outline" size={15} color={isDealer ? colors.dealer : colors.primary} />
              <Text style={{ color: isDealer ? colors.dealer : colors.primary, fontWeight: '700', fontSize: 13 }}>
                {isDealer ? `Add ${product.minQty}` : 'Add'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', marginBottom: 14 },
  imageWrap: { aspectRatio: 1, padding: 8 },
  image: { flex: 1 },
  offTag: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  offText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  body: { padding: 12, paddingTop: 10 },
  name: { fontSize: 14, fontWeight: '700', minHeight: 38, lineHeight: 19 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  rating: { fontSize: 12 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 6 },
  price: { fontSize: 17, fontWeight: '800' },
  mrp: { fontSize: 12, textDecorationLine: 'line-through' },
  minQty: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 10 },
});
