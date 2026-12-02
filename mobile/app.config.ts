/// <reference types="node" />
import fs from 'node:fs';
import type { ExpoConfig } from 'expo/config';

// google-services.json (downloaded from Firebase console) enables native FCM push tokens.
// It is optional so the project still runs in Expo Go / CI without it.
const googleServicesFile = fs.existsSync('./google-services.json') ? './google-services.json' : undefined;

const config: ExpoConfig = {
  name: 'AquaPure',
  slug: 'aquapure',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'aquapure',
  userInterfaceStyle: 'automatic',
  android: {
    package: 'com.aquapure.store',
    googleServicesFile,
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'POST_NOTIFICATIONS'],
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-image',
    ['expo-notifications', { color: '#0B6BCB' }],
    ['expo-location', { locationWhenInUsePermission: 'AquaPure uses your location to fill in your delivery address.' }],
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: '#0B6BCB' }],
  ],
  experiments: { typedRoutes: false },
  extra: { eas: { projectId: "af5fea2e-f58c-49c3-a73c-ba9f0485ecc7" } },
};

export default config;
