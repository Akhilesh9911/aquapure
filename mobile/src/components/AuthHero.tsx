import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

export function AuthHero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <LinearGradient colors={['#0B6BCB', '#00A6A6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={styles.logo}>
        <Ionicons name="water" size={30} color="#0B6BCB" />
      </View>
      <Text style={styles.brand}>AquaPure</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: 72, paddingBottom: 40, paddingHorizontal: 24, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  logo: { width: 56, height: 56, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  brand: { color: 'rgba(255,255,255,0.85)', fontWeight: '800', letterSpacing: 1, marginTop: 14, fontSize: 13, textTransform: 'uppercase' },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 4 },
  subtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 15, marginTop: 6, lineHeight: 21 },
});
