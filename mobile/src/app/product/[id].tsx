import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Lightbox } from '@/components/Lightbox';
import { Badge, Button, Empty, FadeIn, QtyStepper } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { CATEGORY_LABELS, discountPct, inr } from '@/lib/format';
import { useTheme } from '@/lib/theme';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { isDealer } = useAuth();
  const { byId } = useCatalog();
  const cart = useCart();
  const [zoom, setZoom] = useState(false);
  const product = byId[id];

  if (!product) return <Empty icon="alert-circle-outline" title="Product not found" />;

  const qty = cart.qtyOf(product.id);
  const off = discountPct(product.unitPrice, product.mrp);
  const accent = isDealer ? colors.dealer : colors.primary;
  const lowStock = product.stock > 0 && product.stock <= 10;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: CATEGORY_LABELS[product.category] }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Pressable onPress={() => setZoom(true)} style={styles.imageWrap}>
          <Image source={product.imageUrl} style={styles.image} contentFit="contain" transition={300} />
          <View style={styles.zoomHint}>
            <Ionicons name="expand-outline" size={14} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Tap to zoom</Text>
          </View>
        </Pressable>

        <FadeIn style={styles.body}>
          <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 13 }}>{product.brand}</Text>
          <Text style={[styles.name, { color: colors.text }]}>{product.name}</Text>
          <View style={styles.ratingRow}>
            <View style={[styles.rating, { backgroundColor: colors.success }]}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{product.rating.toFixed(1)}</Text>
              <Ionicons name="star" size={11} color="#fff" />
            </View>
            <Text style={{ color: colors.muted }}>{product.reviews.toLocaleString('en-IN')} ratings</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: accent }]}>{inr(product.unitPrice)}</Text>
            {product.mrp > product.unitPrice && <Text style={[styles.mrp, { color: colors.muted }]}>{inr(product.mrp)}</Text>}
            {off > 0 && <Text style={{ color: colors.success, fontWeight: '800' }}>{off}% off</Text>}
          </View>
          {isDealer ? (
            <View style={[styles.dealerBox, { backgroundColor: colors.dealerSoft }]}>
              <Ionicons name="pricetags-outline" size={18} color={colors.dealer} />
              <Text style={{ color: colors.dealer, fontWeight: '600', flex: 1 }}>
                Wholesale price · retail {inr(product.price)} · minimum order {product.minQty} units
              </Text>
            </View>
          ) : (
            <Text style={{ color: colors.muted, marginTop: 4 }}>Inclusive of all taxes</Text>
          )}

          <View style={styles.badges}>
            <Badge label={`${product.warrantyMonths} months warranty`} tone="info" />
            {product.stock <= 0 ? <Badge label="Out of stock" tone="danger" /> : lowStock ? <Badge label={`Only ${product.stock} left`} tone="warning" /> : <Badge label="In stock" tone="success" />}
            {product.category === 'purifier' && <Badge label="Free installation" tone="primary" />}
          </View>

          <Text style={[styles.heading, { color: colors.text }]}>About this product</Text>
          <Text style={{ color: colors.muted, lineHeight: 22, fontSize: 15 }}>{product.description}</Text>

          <Text style={[styles.heading, { color: colors.text }]}>Highlights</Text>
          {product.features.map((f) => (
            <View key={f} style={styles.feature}>
              <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
              <Text style={{ color: colors.text, flex: 1, lineHeight: 21 }}>{f}</Text>
            </View>
          ))}

          {product.category === 'purifier' && !isDealer && (
            <Pressable onPress={() => router.push({ pathname: '/service/new', params: { type: 'installation', product: product.name } })} style={[styles.serviceLink, { borderColor: colors.border }]}>
              <Ionicons name="construct-outline" size={20} color={colors.primary} />
              <Text style={{ color: colors.text, flex: 1 }}>Already own one? Book installation or service</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          )}
        </FadeIn>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {qty > 0 ? (
          <>
            <QtyStepper value={qty} step={product.minQty} min={product.minQty} onChange={(v) => cart.setQty(product.id, v)} />
            <Button title={`Go to cart · ${inr(cart.total)}`} onPress={() => router.navigate('/cart')} color={accent} style={{ flex: 1 }} />
          </>
        ) : (
          <Button
            title={product.stock <= 0 ? 'Out of stock' : isDealer ? `Add ${product.minQty} to bulk cart` : 'Add to cart'}
            icon="cart-outline"
            disabled={product.stock <= 0}
            onPress={() => cart.add(product.id)}
            color={accent}
            style={{ flex: 1 }}
          />
        )}
      </View>

      <Lightbox uri={product.imageUrl} title={product.name} visible={zoom} onClose={() => setZoom(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  imageWrap: { backgroundColor: '#fff', aspectRatio: 1.1, padding: 20 },
  image: { flex: 1 },
  zoomHint: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  body: { padding: 18 },
  name: { fontSize: 22, fontWeight: '800', marginTop: 2, lineHeight: 28 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 14 },
  price: { fontSize: 28, fontWeight: '900' },
  mrp: { fontSize: 16, textDecorationLine: 'line-through' },
  dealerBox: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: 12, marginTop: 10 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  heading: { fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 8 },
  feature: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  serviceLink: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderWidth: 1, borderRadius: 14, marginTop: 18 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, paddingBottom: 24, borderTopWidth: StyleSheet.hairlineWidth },
});
