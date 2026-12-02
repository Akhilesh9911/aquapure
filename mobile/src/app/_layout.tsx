import { router, SplashScreen, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { CatalogProvider } from '@/context/CatalogContext';
import { isFirebaseConfigured } from '@/lib/firebase';
import { ThemeProvider, useTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Sends users to the right area: auth screens, dealer approval wait, or the store. */
function useRouteGuard() {
  const { user, profile, loading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;
    SplashScreen.hideAsync().catch(() => {});
    const area = segments[0];
    const inAuth = area === '(auth)';

    if (!user) {
      if (!inAuth) router.replace('/login');
      return;
    }
    if (!profile) return; // profile doc is being created right after sign-up

    const blocked = profile.role === 'admin' || (profile.role === 'dealer' && profile.dealerStatus !== 'approved');
    if (blocked) {
      if (area !== 'account-status') router.replace('/account-status');
    } else if (inAuth || area === 'account-status') {
      router.replace('/');
    }
  }, [user, profile, loading, segments]);
}

/** Tapping a push notification opens the related order or service ticket. */
function useNotificationRouting() {
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { type?: string; refId?: string };
      if (data?.type === 'order' && data.refId) router.push(`/order/${data.refId}`);
      else if (data?.type === 'service') router.push('/service');
      else router.push('/notifications');
    });
    return () => sub.remove();
  }, []);
}

function AppStack() {
  const { colors, isDark } = useTheme();
  useRouteGuard();
  useNotificationRouting();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="account-status" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: '' }} />
        <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
        <Stack.Screen name="order/[id]" options={{ title: 'Order details' }} />
        <Stack.Screen name="service/new" options={{ title: 'Book a service', presentation: 'modal' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      </Stack>
    </>
  );
}

function MissingConfig() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', marginBottom: 8 }}>Firebase is not configured</Text>
      <Text style={{ textAlign: 'center', color: '#5B6B80' }}>
        Copy mobile/.env.example to mobile/.env and fill in your Firebase web config, then restart Expo.
      </Text>
    </View>
  );
}

export default function RootLayout() {
  if (!isFirebaseConfigured) {
    SplashScreen.hideAsync().catch(() => {});
    return <MissingConfig />;
  }
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <CatalogProvider>
            <CartProvider>
              <AppStack />
            </CartProvider>
          </CatalogProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
