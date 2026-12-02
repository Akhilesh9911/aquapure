import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AddressPicker } from '@/components/AddressPicker';
import { Button, Card, Field, SectionTitle } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { db } from '@/lib/firebase';
import { formatAddress, referenceNumber, SERVICE_TYPES, TIME_SLOTS } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { Address, ServiceType } from '@/lib/types';

/** Next 7 days starting tomorrow, as YYYY-MM-DD plus a short label. */
function upcomingDays() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { iso, day: d.toLocaleDateString('en-IN', { weekday: 'short' }), date: d.getDate() };
  });
}

export default function NewServiceScreen() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const params = useLocalSearchParams<{ type?: ServiceType; product?: string }>();
  const days = useMemo(upcomingDays, []);
  const [type, setType] = useState<ServiceType>(params.type ?? 'installation');
  const [productName, setProductName] = useState(params.product ?? '');
  const [date, setDate] = useState(days[0].iso);
  const [slot, setSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [address, setAddress] = useState<Address | undefined>(profile?.address);
  const [mapOpen, setMapOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!profile) return;
    if (!productName.trim()) return Alert.alert('Which product?', 'Tell us the purifier model or product name.');
    if (!address?.line1) return Alert.alert('Add an address', 'Pick the visit location on the map.');
    setBusy(true);
    try {
      const ticketNumber = referenceNumber('SR');
      const ref = await addDoc(collection(db, 'serviceRequests'), {
        ticketNumber,
        userId: profile.uid,
        userName: profile.name,
        userPhone: profile.phone,
        type,
        productName: productName.trim(),
        preferredDate: date,
        timeSlot: slot,
        address,
        notes: notes.trim(),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      api.serviceCreated(ref.id).catch(() => {}); // confirmation push/SMS, best effort
      Alert.alert('Booking confirmed', `Ticket ${ticketNumber}. We'll assign a technician and notify you.`);
      router.back();
    } catch (e) {
      Alert.alert('Could not book', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const pill = (active: boolean) => [styles.pill, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : colors.card }];

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <SectionTitle>Service type</SectionTitle>
        <View style={styles.grid}>
          {SERVICE_TYPES.map((t) => (
            <Pressable key={t.value} onPress={() => setType(t.value)} style={[styles.type, { borderColor: type === t.value ? colors.primary : colors.border, backgroundColor: type === t.value ? colors.primarySoft : colors.card }]}>
              <Ionicons name={t.icon as never} size={22} color={colors.primary} />
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13 }}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        <SectionTitle>Product</SectionTitle>
        <Field label="Model / product name" value={productName} onChangeText={setProductName} placeholder="e.g. AquaPure RO+UV Elite 9L" icon="water-outline" />

        <SectionTitle>Preferred date</SectionTitle>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {days.map((d) => (
            <Pressable key={d.iso} onPress={() => setDate(d.iso)} style={[styles.day, ...pill(date === d.iso)]}>
              <Text style={{ color: date === d.iso ? '#fff' : colors.muted, fontSize: 12, fontWeight: '600' }}>{d.day}</Text>
              <Text style={{ color: date === d.iso ? '#fff' : colors.text, fontSize: 18, fontWeight: '800' }}>{d.date}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <SectionTitle>Time slot</SectionTitle>
        <View style={styles.slots}>
          {TIME_SLOTS.map((t) => (
            <Pressable key={t} onPress={() => setSlot(t)} style={pill(slot === t)}>
              <Text style={{ color: slot === t ? '#fff' : colors.text, fontWeight: '600' }}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <SectionTitle right={<Button title={address ? 'Change' : 'Pick on map'} variant="ghost" icon="map-outline" onPress={() => setMapOpen(true)} style={{ minHeight: 36, paddingHorizontal: 4 }} />}>
          Visit address
        </SectionTitle>
        <Card>
          <Text style={{ color: address ? colors.text : colors.muted, lineHeight: 20 }}>
            {address ? formatAddress(address) : 'No address yet. Tap "Pick on map".'}
          </Text>
        </Card>

        <SectionTitle>Notes</SectionTitle>
        <Field label="Describe the issue (optional)" value={notes} onChangeText={setNotes} multiline placeholder="e.g. Water tastes salty, leakage near tap" style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: 12, color: colors.text, flex: 1 }} />
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Button title="Confirm booking" icon="calendar-outline" onPress={submit} loading={busy} />
      </View>

      <AddressPicker
        visible={mapOpen}
        initial={address}
        onClose={() => setMapOpen(false)}
        onPick={(p) => {
          setAddress({ line2: '', ...p });
          setMapOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  type: { width: '31%', alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5 },
  pill: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  day: { alignItems: 'center', width: 58 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 24, borderTopWidth: StyleSheet.hairlineWidth },
});
