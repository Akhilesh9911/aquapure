import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductCard } from '@/components/ProductCard';
import { Chip, Empty, FadeIn, Loading } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCatalog } from '@/context/CatalogContext';
import { CATEGORY_LABELS } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { Category } from '@/lib/types';

const CATEGORIES: (Category | 'all')[] = ['all', 'purifier', 'dispenser', 'pump', 'filter', 'spare'];
type Sort = 'popular' | 'price_asc' | 'price_desc';

export default function ShopScreen() {
  const { colors } = useTheme();
  const { profile, isDealer } = useAuth();
  const { products, loading, error } = useCatalog();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('popular');
  const cardWidth = (width - 16 * 2 - 12) / 2;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter(
      (p) => (category === 'all' || p.category === category) && (!q || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)),
    );
    if (sort === 'price_asc') return [...list].sort((a, b) => a.unitPrice - b.unitPrice);
    if (sort === 'price_desc') return [...list].sort((a, b) => b.unitPrice - a.unitPrice);
    return [...list].sort((a, b) => b.rating * Math.log(b.reviews + 2) - a.rating * Math.log(a.reviews + 2));
  }, [products, category, search, sort]);

  const nextSort: Record<Sort, Sort> = { popular: 'price_asc', price_asc: 'price_desc', price_desc: 'popular' };
  const sortLabel: Record<Sort, string> = { popular: 'Popular', price_asc: 'Price ↑', price_desc: 'Price ↓' };
  const gradient: [string, string] = isDealer ? ['#5B34C4', '#8B5CF6'] : ['#0B6BCB', '#00A6A6'];

  const header = (
    <View>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 16 }]}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Hi {profile?.name?.split(' ')[0] ?? 'there'} 👋</Text>
            <Text style={styles.heroTitle}>{isDealer ? `${profile?.businessName || 'Dealer'} · Wholesale` : 'Pure water starts here'}</Text>
          </View>
          <Pressable onPress={() => router.push('/notifications')} style={styles.bell} hitSlop={8}>
            <Ionicons name="notifications-outline" size={22} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color="#5B6B80" />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search purifiers, filters, pumps…" placeholderTextColor="#8796A8" style={styles.searchInput} />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#8796A8" />
            </Pressable>
          ) : null}
        </View>
        {isDealer ? (
          <Text style={styles.banner}>Wholesale prices applied · Free shipping on all bulk orders</Text>
        ) : (
          <Text style={styles.banner}>Free delivery over ₹999 · Free installation on purifiers</Text>
        )}
      </LinearGradient>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c === 'all' ? 'All' : CATEGORY_LABELS[c]} active={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      <View style={styles.listHeader}>
        <Text style={{ color: colors.muted, fontWeight: '600' }}>{visible.length} products</Text>
        <Pressable onPress={() => setSort(nextSort[sort])} style={styles.sortBtn} hitSlop={8}>
          <Ionicons name="swap-vertical" size={16} color={colors.primary} />
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{sortLabel[sort]}</Text>
        </Pressable>
      </View>
    </View>
  );

  if (loading) return <Loading />;

  return (
    <FlatList
      data={visible}
      keyExtractor={(p) => p.id}
      numColumns={2}
      ListHeaderComponent={header}
      columnWrapperStyle={{ paddingHorizontal: 16, justifyContent: 'space-between' }}
      contentContainerStyle={{ paddingBottom: 24 }}
      renderItem={({ item, index }) => (
        <FadeIn delay={Math.min(index, 8) * 40}>
          <ProductCard product={item} width={cardWidth} />
        </FadeIn>
      )}
      ListEmptyComponent={
        <Empty
          icon={error ? 'cloud-offline-outline' : 'search-outline'}
          title={error ? 'Could not load products' : 'No products found'}
          subtitle={error ?? 'Try a different search or category.'}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 16, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  hello: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '600' },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  bell: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 12, marginTop: 16, gap: 8 },
  searchInput: { flex: 1, height: 46, fontSize: 15, color: '#0E1B2C' },
  banner: { color: '#fff', fontSize: 12, fontWeight: '600', marginTop: 12, opacity: 0.95 },
  chips: { paddingHorizontal: 16, paddingVertical: 14 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 10 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
