import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useTheme } from '@/lib/theme';
import type { IconName } from '@/components/ui';

export default function TabsLayout() {
  const { colors } = useTheme();
  const { isDealer } = useAuth();
  const { count } = useCart();
  const accent = isDealer ? colors.dealer : colors.primary;

  const icon = (name: IconName) =>
    function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
      return <Ionicons name={(focused ? name : `${name}-outline`) as IconName} size={23} color={color as string} />;
    };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 62, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontWeight: '600', fontSize: 11 },
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: isDealer ? 'Wholesale' : 'Shop', headerShown: false, tabBarIcon: icon('storefront') }} />
      <Tabs.Screen
        name="cart"
        options={{ title: isDealer ? 'Bulk cart' : 'Cart', tabBarIcon: icon('cart'), tabBarBadge: count > 0 ? count : undefined, tabBarBadgeStyle: { backgroundColor: accent } }}
      />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: icon('receipt') }} />
      {/* Service booking is a customer feature; hidden for dealers. */}
      <Tabs.Screen name="service" options={{ title: 'Service', tabBarIcon: icon('construct'), href: isDealer ? null : undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
