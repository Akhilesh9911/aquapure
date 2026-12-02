import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { collection, doc, limit, orderBy, query, updateDoc } from 'firebase/firestore';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Card, Empty, Loading, type IconName } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import { db } from '@/lib/firebase';
import { formatDate } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { AppNotification } from '@/lib/types';

const ICONS: Record<AppNotification['type'], IconName> = {
  order: 'cube-outline',
  service: 'construct-outline',
  dealer: 'briefcase-outline',
  promo: 'pricetag-outline',
};

/** In-app inbox. The server writes an entry here for every push it sends. */
export default function NotificationsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data, loading } = useLiveQuery<AppNotification>(
    user ? query(collection(db, 'users', user.uid, 'notifications'), orderBy('createdAt', 'desc'), limit(50)) : null,
    [user?.uid],
  );

  if (loading) return <Loading />;
  if (!data.length) return <Empty icon="notifications-off-outline" title="No notifications yet" subtitle="Order and service updates will appear here." />;

  const open = (n: AppNotification) => {
    if (!n.read && user) updateDoc(doc(db, 'users', user.uid, 'notifications', n.id), { read: true }).catch(() => {});
    if (n.type === 'order' && n.refId) router.push(`/order/${n.refId}`);
    else if (n.type === 'service') router.navigate('/service');
  };

  return (
    <FlatList
      data={data}
      keyExtractor={(n) => n.id}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      renderItem={({ item }) => (
        <Card onPress={() => open(item)} style={[styles.item, !item.read && { borderColor: colors.primary }]}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name={ICONS[item.type] ?? 'notifications-outline'} size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: item.read ? '600' : '800' }}>{item.title}</Text>
            <Text style={{ color: colors.muted, marginTop: 2, lineHeight: 19 }}>{item.body}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>{formatDate(item.createdAt)}</Text>
          </View>
          {!item.read && <View style={[styles.unread, { backgroundColor: colors.primary }]} />}
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  unread: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
});
