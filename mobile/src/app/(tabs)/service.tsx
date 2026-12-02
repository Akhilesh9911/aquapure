import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { collection, doc, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, Empty, FadeIn, Loading } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { db } from '@/lib/firebase';
import { SERVICE_STATUS, SERVICE_TYPES } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { ServiceRequest } from '@/lib/types';

export default function ServiceScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: requests, loading } = useLiveQuery<ServiceRequest>(
    user ? query(collection(db, 'serviceRequests'), where('userId', '==', user.uid), orderBy('createdAt', 'desc')) : null,
    [user?.uid],
  );

  const cancel = (r: ServiceRequest) =>
    Alert.alert('Cancel this booking?', `${r.ticketNumber} on ${r.preferredDate}`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: () => updateDoc(doc(db, 'serviceRequests', r.id), { status: 'cancelled', updatedAt: serverTimestamp() }),
      },
    ]);

  const header = (
    <View>
      <Card style={[styles.cta, { backgroundColor: colors.primary, borderColor: colors.primary }]} onPress={() => router.push('/service/new')}>
        <View style={{ flex: 1 }}>
          <Text style={styles.ctaTitle}>Book a technician</Text>
          <Text style={styles.ctaSub}>Installation, repair, filter change, AMC or a free water test</Text>
        </View>
        <Ionicons name="arrow-forward-circle" size={40} color="#fff" />
      </Card>
      <View style={styles.types}>
        {SERVICE_TYPES.map((t) => (
          <Pressable key={t.value} style={styles.type} onPress={() => router.push({ pathname: '/service/new', params: { type: t.value } })}>
            <View style={[styles.typeIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name={t.icon as never} size={22} color={colors.primary} />
            </View>
            <Text style={{ color: colors.text, fontSize: 11, fontWeight: '600', textAlign: 'center' }}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
      {requests.length > 0 && <Text style={[styles.heading, { color: colors.text }]}>Your bookings</Text>}
    </View>
  );

  if (loading) return <Loading />;

  return (
    <FlatList
      data={requests}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={header}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListEmptyComponent={<Empty icon="calendar-outline" title="No bookings yet" subtitle="Book a visit and track the technician's progress here." />}
      renderItem={({ item, index }) => {
        const s = SERVICE_STATUS[item.status];
        const type = SERVICE_TYPES.find((t) => t.value === item.type);
        return (
          <FadeIn delay={Math.min(index, 6) * 50}>
            <Card>
              <View style={styles.row}>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{type?.label ?? item.type}</Text>
                <Badge label={s.label} tone={s.tone} />
              </View>
              <Text style={{ color: colors.muted, marginTop: 4 }}>{item.ticketNumber} · {item.productName}</Text>
              <View style={[styles.row, { marginTop: 10, justifyContent: 'flex-start', gap: 6 }]}>
                <Ionicons name="calendar-outline" size={15} color={colors.primary} />
                <Text style={{ color: colors.text }}>{item.preferredDate} · {item.timeSlot}</Text>
              </View>
              {item.technician ? (
                <View style={[styles.row, { marginTop: 6, justifyContent: 'flex-start', gap: 6 }]}>
                  <Ionicons name="person-circle-outline" size={15} color={colors.primary} />
                  <Text style={{ color: colors.text }}>Technician: {item.technician}</Text>
                </View>
              ) : null}
              {item.adminNote ? <Text style={{ color: colors.muted, marginTop: 6, fontStyle: 'italic' }}>“{item.adminNote}”</Text> : null}
              {item.status === 'open' && <Button title="Cancel booking" variant="danger" onPress={() => cancel(item)} style={{ marginTop: 12, minHeight: 40 }} />}
            </Card>
          </FadeIn>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  cta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ctaTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  ctaSub: { color: 'rgba(255,255,255,0.9)', marginTop: 4, lineHeight: 19 },
  types: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  type: { width: '19%', alignItems: 'center', gap: 6 },
  typeIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
