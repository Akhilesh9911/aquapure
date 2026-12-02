import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { doc, updateDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, Field, SectionTitle, type IconName } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { formatAddress } from '@/lib/format';
import { useTheme } from '@/lib/theme';

export default function ProfileScreen() {
  const { colors, mode, setMode } = useTheme();
  const { profile, signOut, isDealer } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);
  if (!profile) return null;

  const save = async () => {
    if (name.trim().length < 2 || !/^\+\d{10,14}$/.test(phone.trim())) {
      return Alert.alert('Check your details', 'Enter your name and a mobile number with country code, e.g. +919876543210.');
    }
    setSaving(true);
    await updateDoc(doc(db, 'users', profile.uid), { name: name.trim(), phone: phone.trim() });
    setSaving(false);
    setEditing(false);
  };

  const shareReferral = () =>
    Share.share({
      message: `I buy my water purifier filters and service from AquaPure. Download the app and enter my referral code ${profile.referralCode} when you sign up.`,
    });

  const item = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable onPress={onPress} style={[styles.item, { borderColor: colors.border }]}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={{ flex: 1, color: colors.text, fontSize: 15 }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Card style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: isDealer ? colors.dealerSoft : colors.primarySoft }]}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: isDealer ? colors.dealer : colors.primary }}>
            {profile.name.slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: colors.text }]}>{profile.name}</Text>
          <Text style={{ color: colors.muted }}>{profile.email}</Text>
          <Text style={{ color: colors.muted }}>{profile.phone}</Text>
          <View style={{ marginTop: 6 }}>
            <Badge label={isDealer ? `Dealer · ${profile.businessName}` : 'Customer'} tone={isDealer ? 'primary' : 'info'} />
          </View>
        </View>
        <Pressable onPress={() => setEditing((e) => !e)} hitSlop={10}>
          <Ionicons name={editing ? 'close' : 'create-outline'} size={22} color={colors.primary} />
        </Pressable>
      </Card>

      {editing && (
        <Card style={{ marginTop: 12 }}>
          <Field label="Name" value={name} onChangeText={setName} />
          <Field label="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Button title="Save changes" onPress={save} loading={saving} />
        </Card>
      )}

      {profile.address && (
        <>
          <SectionTitle>Saved address</SectionTitle>
          <Card>
            <Text style={{ color: colors.text, lineHeight: 20 }}>{formatAddress(profile.address)}</Text>
          </Card>
        </>
      )}

      {!isDealer && profile.referralCode && (
        <>
          <SectionTitle>Refer a friend</SectionTitle>
          <Card style={styles.referral}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 13 }}>Your referral code</Text>
              <Text style={[styles.code, { color: colors.primary }]}>{profile.referralCode}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Share it with friends who need clean water</Text>
            </View>
            <Button title="Share" icon="share-social-outline" onPress={shareReferral} style={{ minHeight: 42 }} />
          </Card>
        </>
      )}

      <SectionTitle>Appearance</SectionTitle>
      <View style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {(['system', 'light', 'dark'] as const).map((m) => (
          <Pressable key={m} onPress={() => setMode(m)} style={[styles.segmentItem, mode === m && { backgroundColor: colors.primary }]}>
            <Ionicons name={m === 'system' ? 'phone-portrait-outline' : m === 'light' ? 'sunny-outline' : 'moon-outline'} size={16} color={mode === m ? '#fff' : colors.text} />
            <Text style={{ color: mode === m ? '#fff' : colors.text, fontWeight: '600', textTransform: 'capitalize' }}>{m}</Text>
          </Pressable>
        ))}
      </View>

      <SectionTitle>Account</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {item('receipt-outline', 'My orders', () => router.navigate('/orders'))}
        {!isDealer && item('construct-outline', 'Service bookings', () => router.navigate('/service'))}
        {item('notifications-outline', 'Notifications', () => router.push('/notifications'))}
        {item('help-circle-outline', 'Help & support', () => Alert.alert('Support', 'Call 1800-000-2782 or email support@aquapure.demo'))}
      </Card>

      <Button title="Sign out" variant="danger" icon="log-out-outline" onPress={signOut} style={{ marginTop: 24 }} />
      <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 16, fontSize: 12 }}>AquaPure v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 19, fontWeight: '800' },
  referral: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  code: { fontSize: 24, fontWeight: '900', letterSpacing: 2, marginVertical: 2 },
  segment: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4 },
  segmentItem: { flex: 1, flexDirection: 'row', gap: 6, paddingVertical: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
});
