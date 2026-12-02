import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AuthHero } from '@/components/AuthHero';
import { Button, Field } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/context/AuthContext';
import { useTheme } from '@/lib/theme';

export default function LoginScreen() {
  const { colors } = useTheme();
  const { signIn, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email || !password) return setError('Enter your email and password.');
    setBusy(true);
    setError('');
    try {
      await signIn(email, password);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email) return setError('Enter your email first, then tap "Forgot password".');
    try {
      await resetPassword(email);
      Alert.alert('Check your inbox', `We sent a password reset link to ${email}.`);
    } catch (e) {
      setError(authErrorMessage(e));
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <AuthHero title="Welcome back" subtitle="Pure water, delivered and serviced at your door." />
        <View style={styles.form}>
          <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
          <Field label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="••••••••" onSubmitEditing={submit} />
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
          <Button title="Sign in" onPress={submit} loading={busy} />
          <Button title="Forgot password?" variant="ghost" onPress={forgot} style={{ marginTop: 4 }} />
          <View style={styles.footer}>
            <Text style={{ color: colors.muted }}>New to AquaPure? </Text>
            <Link href="/signup" style={{ color: colors.primary, fontWeight: '700' }}>Create account</Link>
          </View>
          <View style={[styles.dealerHint, { backgroundColor: colors.dealerSoft }]}>
            <Text style={{ color: colors.dealer, fontWeight: '700' }}>Are you a dealer?</Text>
            <Text style={{ color: colors.text, marginTop: 2, fontSize: 13 }}>
              Sign in with your dealer account to see wholesale prices, or{' '}
              <Link href={{ pathname: '/signup', params: { role: 'dealer' } }} style={{ color: colors.dealer, fontWeight: '700' }}>apply as a dealer</Link>.
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  form: { padding: 24 },
  error: { marginBottom: 12, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  dealerHint: { marginTop: 24, padding: 14, borderRadius: 14 },
});
