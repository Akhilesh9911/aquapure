import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/lib/theme';

/** Shown to dealers awaiting approval (or rejected) and to admin accounts. Updates live. */
export default function AccountStatusScreen() {
  const { colors } = useTheme();
  const { profile, signOut } = useAuth();

  const content =
    profile?.role === 'admin'
      ? { icon: 'desktop-outline' as const, tone: colors.primary, title: 'Admin account', body: 'Admin tools live in the AquaPure web admin panel. Sign in there to manage orders, dealers and the service desk.' }
      : profile?.dealerStatus === 'rejected'
        ? { icon: 'close-circle-outline' as const, tone: colors.danger, title: 'Application not approved', body: 'Unfortunately we could not approve your dealer application. Contact support@aquapure.demo for details.' }
        : { icon: 'hourglass-outline' as const, tone: colors.dealer, title: 'Application under review', body: 'Thanks for applying as an AquaPure dealer. Our team reviews applications within 24 hours. This screen updates automatically once you are approved.' };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.icon, { backgroundColor: content.tone + '1F' }]}>
        <Ionicons name={content.icon} size={44} color={content.tone} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{content.title}</Text>
      <Text style={[styles.body, { color: colors.muted }]}>{content.body}</Text>
      {profile?.role === 'dealer' && (
        <Card style={{ alignSelf: 'stretch', marginTop: 24 }}>
          <Text style={{ color: colors.muted, fontSize: 13 }}>Business</Text>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{profile.businessName || '—'}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 10 }}>Contact</Text>
          <Text style={{ color: colors.text }}>{profile.name} · {profile.phone}</Text>
          <Text style={{ color: colors.text }}>{profile.email}</Text>
        </Card>
      )}
      <Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={signOut} style={{ alignSelf: 'stretch', marginTop: 24 }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  icon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  body: { fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 22 },
});
