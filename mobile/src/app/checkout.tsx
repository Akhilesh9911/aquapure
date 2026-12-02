import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { doc, updateDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AddressPicker } from '@/components/AddressPicker';
import { RazorpayCheckout, type RazorpayResult } from '@/components/RazorpayCheckout';
import { Button, Card, Field, Row, SectionTitle } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { api } from '@/lib/api';
import { db } from '@/lib/firebase';
import { inr } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { Address, CheckoutResponse } from '@/lib/types';

type PayMethod = 'razorpay' | 'cod';

export default function CheckoutScreen() {
  const { colors } = useTheme();
  const { profile, isDealer } = useAuth();
  const cart = useCart();
  const [address, setAddress] = useState<Address>(profile?.address ?? { line1: '', line2: '', city: profile?.city ?? '', state: '', pincode: '' });
  const [method, setMethod] = useState<PayMethod>('razorpay');
  const [mapOpen, setMapOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [payment, setPayment] = useState<CheckoutResponse | null>(null);
  const accent = isDealer ? colors.dealer : colors.primary;
  const set = (key: keyof Address) => (v: string) => setAddress((a) => ({ ...a, [key]: v }));

  const finish = (orderId: string) => {
    cart.clear();
    router.dismissAll();
    router.push({ pathname: '/order/[id]', params: { id: orderId, placed: '1' } });
  };

  const placeOrder = async () => {
    if (!address.line1.trim() || !address.city.trim() || !address.state.trim() || !/^\d{6}$/.test(address.pincode.trim())) {
      return Alert.alert('Address incomplete', 'Please fill in address, city, state and a 6-digit pincode, or pick your location on the map.');
    }
    if (profile) updateDoc(doc(db, 'users', profile.uid), { address }).catch(() => {});

    setPlacing(true);
    try {
      const res = await api.checkout({
        items: cart.lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
        address,
        paymentMethod: method,
      });
      if (res.razorpay) setPayment(res);
      else finish(res.orderId);
    } catch (e) {
      Alert.alert('Could not place order', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  const onPaymentResult = async (result: RazorpayResult) => {
    const order = payment;
    setPayment(null);
    if (!order) return;
    if (result.type === 'success') {
      setPlacing(true);
      try {
        const { type: _type, ...signature } = result;
        await api.verifyPayment({ orderId: order.orderId, ...signature });
        finish(order.orderId);
      } catch (e) {
        Alert.alert('Payment verification failed', e instanceof Error ? e.message : 'If money was deducted it will be refunded.');
      } finally {
        setPlacing(false);
      }
    } else {
      api.paymentFailed(order.orderId, result.type === 'failed' ? result.reason : 'Checkout closed').catch(() => {});
      Alert.alert(result.type === 'failed' ? 'Payment failed' : 'Payment cancelled', result.type === 'failed' ? result.reason : 'Your cart is saved. You can try again any time.');
    }
  };

  const methodOption = (value: PayMethod, title: string, subtitle: string, icon: 'card-outline' | 'cash-outline') => (
    <Pressable
      onPress={() => setMethod(value)}
      style={[styles.method, { borderColor: method === value ? accent : colors.border, backgroundColor: method === value ? accent + '12' : colors.card }]}
    >
      <Ionicons name={icon} size={22} color={accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{subtitle}</Text>
      </View>
      <Ionicons name={method === value ? 'radio-button-on' : 'radio-button-off'} size={22} color={method === value ? accent : colors.muted} />
    </Pressable>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <SectionTitle right={<Button title="Pick on map" icon="map-outline" variant="ghost" onPress={() => setMapOpen(true)} style={{ minHeight: 36, paddingHorizontal: 4 }} color={accent} />}>
          Delivery address
        </SectionTitle>
        <Card>
          {address.lat ? (
            <View style={[styles.pinned, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="location" size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Pinned on map · {address.lat.toFixed(4)}, {address.lng?.toFixed(4)}</Text>
            </View>
          ) : null}
          <Field label="House / flat, street" value={address.line1} onChangeText={set('line1')} placeholder="12B, Lake View Apartments, MG Road" />
          <Field label="Landmark (optional)" value={address.line2} onChangeText={set('line2')} />
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}><Field label="City" value={address.city} onChangeText={set('city')} /></View>
            <View style={{ flex: 1 }}><Field label="Pincode" value={address.pincode} onChangeText={set('pincode')} keyboardType="number-pad" maxLength={6} /></View>
          </View>
          <Field label="State" value={address.state} onChangeText={set('state')} />
        </Card>

        <SectionTitle>Payment</SectionTitle>
        <View style={{ gap: 10 }}>
          {methodOption('razorpay', 'Pay online', 'UPI, cards, netbanking via Razorpay (test mode)', 'card-outline')}
          {methodOption('cod', 'Cash on delivery', isDealer ? 'Pay on delivery of the consignment' : 'Pay when your order arrives', 'cash-outline')}
        </View>

        <SectionTitle>Order summary</SectionTitle>
        <Card>
          {cart.lines.map((l) => (
            <Row key={l.product.id} label={`${l.product.name} × ${l.qty}`} value={inr(l.product.unitPrice * l.qty)} />
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Row label="Delivery" value={cart.shipping ? inr(cart.shipping) : 'Free'} />
          <Row label="Total payable" value={inr(cart.total)} bold />
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Final amount is confirmed by our server at checkout.</Text>
        </Card>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Button
          title={method === 'cod' ? `Place order · ${inr(cart.total)}` : `Pay ${inr(cart.total)}`}
          icon={method === 'cod' ? 'checkmark-circle-outline' : 'lock-closed-outline'}
          onPress={placeOrder}
          loading={placing}
          disabled={!cart.lines.length}
          color={accent}
        />
      </View>

      <AddressPicker
        visible={mapOpen}
        initial={address}
        onClose={() => setMapOpen(false)}
        onPick={(picked) => {
          setAddress((a) => ({ ...a, ...picked, line1: a.line1 || picked.line1 }));
          setMapOpen(false);
        }}
      />
      <RazorpayCheckout options={payment?.razorpay ?? null} onResult={onPaymentResult} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pinned: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderRadius: 10, marginBottom: 12 },
  twoCol: { flexDirection: 'row', gap: 12 },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1.5 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 8 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 24, borderTopWidth: StyleSheet.hairlineWidth },
});
