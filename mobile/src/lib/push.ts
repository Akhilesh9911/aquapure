import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { doc, updateDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { db } from './firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Registers this device for Firebase Cloud Messaging and stores the native FCM token on the
 * user's profile. The server (Vercel) sends pushes to it with firebase-admin.
 * Requires google-services.json in the build; silently does nothing in Expo Go / emulators without it.
 */
export async function registerForPush(uid: string): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Orders & service updates',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: '#0B6BCB',
      });
    }
    if (!Device.isDevice) return null;

    const existing = await Notifications.getPermissionsAsync();
    const status = existing.granted ? existing.status : (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;

    const { data: token } = await Notifications.getDevicePushTokenAsync();
    if (typeof token === 'string' && token) {
      await updateDoc(doc(db, 'users', uid), { fcmToken: token });
      return token;
    }
  } catch (error) {
    console.warn('[push] registration skipped:', error);
  }
  return null;
}
