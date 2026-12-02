import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useTheme } from '@/lib/theme';
import type { Address } from '@/lib/types';
import { Button } from './ui';

type PickedAddress = Pick<Address, 'line1' | 'city' | 'state' | 'pincode' | 'lat' | 'lng'>;

const DEFAULT_CENTER = { lat: 19.076, lng: 72.8777 }; // Mumbai

/** OpenStreetMap (Leaflet) map — free, no API key or credit card, unlike Google Maps. */
const mapHtml = (lat: number, lng: number) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{margin:0;height:100%}</style></head><body><div id="map"></div><script>
const map = L.map('map',{zoomControl:false}).setView([${lat}, ${lng}], 15);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
const marker = L.marker([${lat}, ${lng}],{draggable:true}).addTo(map);
const send = (p) => window.ReactNativeWebView.postMessage(JSON.stringify({lat:p.lat,lng:p.lng}));
marker.on('dragend', () => send(marker.getLatLng()));
map.on('click', (e) => { marker.setLatLng(e.latlng); send(e.latlng); });
</script></body></html>`;

/** Reverse geocode with Nominatim (OpenStreetMap). Their usage policy requires a User-Agent. */
async function reverseGeocode(lat: number, lng: number): Promise<PickedAddress> {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`, {
    headers: { 'User-Agent': 'AquaPure/1.0 (assignment demo)', 'Accept-Language': 'en' },
  });
  const data = await res.json();
  const a = data.address ?? {};
  const line1 = [a.house_number, a.road ?? a.neighbourhood, a.suburb].filter(Boolean).join(', ');
  return {
    line1: line1 || String(data.display_name ?? '').split(',').slice(0, 2).join(','),
    city: a.city ?? a.town ?? a.village ?? a.county ?? '',
    state: a.state ?? '',
    pincode: a.postcode ?? '',
    lat,
    lng,
  };
}

export function AddressPicker({ visible, initial, onClose, onPick }: {
  visible: boolean;
  initial?: { lat?: number; lng?: number };
  onClose: () => void;
  onPick: (address: PickedAddress) => void;
}) {
  const { colors } = useTheme();
  const start = initial?.lat && initial?.lng ? { lat: initial.lat, lng: initial.lng } : DEFAULT_CENTER;
  const [point, setPoint] = useState(start);
  // Changing the center re-renders the map there (used by "my location").
  const [center, setCenter] = useState(start);
  const html = useMemo(() => mapHtml(center.lat, center.lng), [center]);
  const [preview, setPreview] = useState<PickedAddress | null>(null);
  const [busy, setBusy] = useState(false);

  const lookup = async (lat: number, lng: number) => {
    setPoint({ lat, lng });
    setBusy(true);
    try {
      setPreview(await reverseGeocode(lat, lng));
    } catch {
      setPreview({ line1: '', city: '', state: '', pincode: '', lat, lng });
    } finally {
      setBusy(false);
    }
  };

  const onMessage = (e: WebViewMessageEvent) => {
    const { lat, lng } = JSON.parse(e.nativeEvent.data);
    lookup(lat, lng);
  };

  const useMyLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Location permission needed', 'You can still tap the map to drop a pin.');
    setBusy(true);
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude: lat, longitude: lng } = pos.coords;
      setCenter({ lat, lng });
      await lookup(lat, lng);
    } catch {
      setBusy(false);
      Alert.alert('Could not get your location', 'Tap the map to drop a pin instead.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>Pin your delivery location</Text>
        </View>
        <View style={{ flex: 1 }}>
          <WebView source={{ html, baseUrl: 'https://aquapure.app' }} onMessage={onMessage} originWhitelist={['*']} />
          <Pressable onPress={useMyLocation} style={[styles.locate, { backgroundColor: colors.card }]}>
            <Ionicons name="locate" size={22} color={colors.primary} />
          </Pressable>
        </View>
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={{ color: preview ? colors.text : colors.muted, fontSize: 14, lineHeight: 20 }}>
              {preview ? [preview.line1, preview.city, preview.state, preview.pincode].filter(Boolean).join(', ') : 'Tap the map or drag the pin. Use the locate button for your current position.'}
            </Text>
          )}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
            {point.lat.toFixed(5)}, {point.lng.toFixed(5)} · © OpenStreetMap contributors
          </Text>
          <Button
            title="Use this location"
            icon="checkmark"
            disabled={!preview || busy}
            onPress={() => preview && onPick(preview)}
            style={{ marginTop: 12 }}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  title: { fontSize: 17, fontWeight: '800' },
  locate: { position: 'absolute', right: 16, bottom: 16, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6 },
  sheet: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
});
