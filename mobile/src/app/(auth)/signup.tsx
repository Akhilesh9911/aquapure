import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AuthHero } from '@/components/AuthHero';
import { Button, Field } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/context/AuthContext';
import { useTheme } from '@/lib/theme';

type Role = 'customer' | 'dealer';

/** Normalises Indian numbers to +91XXXXXXXXXX; leaves other country codes alone. */
function normalisePhone(raw: string) {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  const d = digits.replace(/^0+/, '');
  return d.length === 10 ? `+91${d}` : d.length === 12 && d.startsWith('91') ? `+${d}` : digits;
}

export default function SignupScreen() {
  const { colors } = useTheme();
  const { signUp } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  const [role, setRole] = useState<Role>(params.role === 'dealer' ? 'dealer' : 'customer');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', businessName: '', gstin: '', city: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form | 'general', string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const isDealer = role === 'dealer';
  const accent = isDealer ? colors.dealer : colors.primary;

  const submit = async () => {
    const phone = normalisePhone(form.phone);
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email.';
    if (!/^\+\d{10,14}$/.test(phone)) next.phone = 'Enter a valid mobile number.';
    if (form.password.length < 6) next.password = 'At least 6 characters.';
    if (isDealer && form.businessName.trim().length < 2) next.businessName = 'Enter your business name.';
    if (isDealer && form.city.trim().length < 2) next.city = 'Enter your city.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await signUp({ ...form, phone, role });
    } catch (e) {
      setErrors({ general: authErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <AuthHero
          title={isDealer ? 'Become a dealer' : 'Create your account'}
          subtitle={isDealer ? 'Wholesale prices and bulk ordering after a quick approval.' : 'Shop purifiers, book service and track orders.'}
        />
        <View style={styles.form}>
          <View style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {(['customer', 'dealer'] as Role[]).map((r) => (
              <Pressable
                key={r}
                onPress={() => setRole(r)}
                style={[styles.segmentItem, role === r && { backgroundColor: r === 'dealer' ? colors.dealer : colors.primary }]}
              >
                <Text style={{ color: role === r ? '#fff' : colors.text, fontWeight: '700' }}>{r === 'customer' ? 'Customer' : 'Dealer'}</Text>
              </Pressable>
            ))}
          </View>

          <Field label="Full name" icon="person-outline" value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
          <Field label="Email" icon="mail-outline" value={form.email} onChangeText={set('email')} error={errors.email} autoCapitalize="none" keyboardType="email-address" />
          <Field label="Mobile number" icon="call-outline" value={form.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" placeholder="+91 98765 43210" />
          <Field label="Password" icon="lock-closed-outline" value={form.password} onChangeText={set('password')} error={errors.password} secureTextEntry />
          {isDealer && (
            <>
              <Field label="Business name" icon="business-outline" value={form.businessName} onChangeText={set('businessName')} error={errors.businessName} />
              <Field label="City" icon="location-outline" value={form.city} onChangeText={set('city')} error={errors.city} />
              <Field label="GSTIN (optional)" icon="document-text-outline" value={form.gstin} onChangeText={set('gstin')} autoCapitalize="characters" />
            </>
          )}
          {errors.general ? <Text style={{ color: colors.danger, marginBottom: 12, fontWeight: '600' }}>{errors.general}</Text> : null}
          <Button title={isDealer ? 'Submit dealer application' : 'Create account'} onPress={submit} loading={busy} color={accent} />
          <View style={styles.footer}>
            <Text style={{ color: colors.muted }}>Already have an account? </Text>
            <Link href="/login" style={{ color: accent, fontWeight: '700' }}>Sign in</Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  form: { padding: 24 },
  segment: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, marginBottom: 20 },
  segmentItem: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
});
